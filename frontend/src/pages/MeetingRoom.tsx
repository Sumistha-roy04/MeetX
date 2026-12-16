import React, { useState, useEffect, useRef } from 'react';
import { Page, UserSession } from '../App';
import { Socket, io } from 'socket.io-client';
import {
  Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, MessageSquare,
  Edit, HelpCircle, Monitor, Users, Smile, Hand, Play, RotateCcw, Home, MessageSquareQuote, CheckCircle, ShieldCheck, ArrowLeft,
  Pin, PinOff, Clipboard, Maximize, Minimize, Clock, X, Settings
} from 'lucide-react';
import { copyLink } from '../lib/clipboard';
import ChatPanel from '../components/ChatPanel';
import Whiteboard from '../components/Whiteboard';
import DeviceSettings from '../components/DeviceSettings';
import {
  DeviceLists, DevicePrefs, groupDevices, loadDevicePrefs, saveDevicePrefs, resolveDeviceId,
  needsDeviceSwitch, trackInfo, describeTrack, supportsSpeakerSelection, replaceTrackOnPeers
} from '../lib/devices';
import { BACKEND_URL, fetchIceServers, buildMeetingLink } from '../lib/config';

interface MeetingRoomProps {
  meetingCode: string;
  user: UserSession | null;
  isGuest: boolean;
  guestName: string;
  setGuestName: (name: string) => void;
  setIsGuest: (val: boolean) => void;
  navigateTo: (page: Page) => void;
  notify: (text: string, type?: 'info' | 'success' | 'warn') => void;
  theme: 'dark' | 'light';
}

// 720p/30fps with echo cancellation keeps calls sharp without
// overloading the upload when several people are in the room.
const VIDEO_CONSTRAINTS: MediaTrackConstraints = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
const AUDIO_CONSTRAINTS: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

const EMPTY_DEVICES: DeviceLists = {
  mics: [], speakers: [], cameras: [],
  defaultLabel: { mic: '', speaker: '', camera: '' },
  defaultMicGroupId: ''
};

type SinkElement = HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> };

// Plays one person's voice. Kept separate from the video tile so you still
// hear people who turned their camera off, and so we can pick the speaker.
function RemoteAudio({ stream, sinkId }: { stream: MediaStream; sinkId: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !stream) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    el.play().catch(err => console.warn('Remote audio autoplay blocked:', err));
  }, [stream]);

  useEffect(() => {
    const el = audioRef.current as SinkElement | null;
    if (!el?.setSinkId) return;
    el.setSinkId(sinkId).catch(err => console.warn('Could not switch speaker:', err));
  }, [sinkId]);

  return <audio ref={audioRef} autoPlay />;
}

function RemoteVideo({ stream, className }: { stream: MediaStream; className?: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !stream) return;

    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }

    let isSubscribed = true;
    videoEl.play().catch(err => {
      if (isSubscribed) {
        console.warn("Autoplay failed, user gesture required or track loading:", err);
      }
    });

    return () => {
      isSubscribed = false;
    };
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className={className}
    />
  );
}

export default function MeetingRoom({
  meetingCode, user, isGuest, guestName, setGuestName, setIsGuest, navigateTo, notify, theme
}: MeetingRoomProps) {
  const getBtnClass = (isActive: boolean, activeColor: 'blue' | 'purple' | 'indigo') => {
    if (isActive) {
      if (activeColor === 'blue') return 'bg-blue-500/15 border-blue-500/40 text-blue-500 dark:text-blue-400';
      if (activeColor === 'purple') return 'bg-purple-500/15 border-purple-500/40 text-purple-500 dark:text-purple-400';
      return 'bg-indigo-500/15 border-indigo-500/40 text-indigo-500 dark:text-indigo-400';
    }
    return theme === 'dark'
      ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-400'
      : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-650';
  };
  const [roomState, setRoomState] = useState<'preview' | 'active' | 'left'>('preview');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  // Refs mirror the state so socket handlers always read the latest value.
  const camOnRef = useRef(true);
  const micOnRef = useRef(true);
  const [fullscreenId, setFullscreenId] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [activeTab, setActiveTab] = useState<'none' | 'chat' | 'whiteboard' | 'people'>('none');
  const [joinedAt, setJoinedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [peers, setPeers] = useState<{ socketId: string; userId: string; userName: string; handRaised: boolean; stream?: MediaStream; camOn?: boolean; micOn?: boolean }[]>([]);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  
  // Audio/Video elements
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const pcsRef = useRef<{ [socketId: string]: RTCPeerConnection }>({});
  const candidatesQueueRef = useRef<{ [socketId: string]: RTCIceCandidateInit[] }>({});
  const remoteStreamsRef = useRef<{ [socketId: string]: MediaStream }>({});
  const screenStreamRef = useRef<MediaStream | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>([]);

  // Captions Speech Recognition
  const [captionsOn, setCaptionsOn] = useState(false);
  const [activeCaptions, setActiveCaptions] = useState<{ userName: string; text: string }[]>([]);
  const recognitionRef = useRef<any>(null);
  const captionsOnRef = useRef(false);

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [reactions, setReactions] = useState<{ id: string; userName: string; reaction: string; style: React.CSSProperties }[]>([]);

  const [showTestModal, setShowTestModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const showTestModalRef = useRef(false);
  showTestModalRef.current = showTestModal;

  // Microphone / speaker / camera selection
  const [devices, setDevices] = useState<DeviceLists>(EMPTY_DEVICES);
  const devicesRef = useRef<DeviceLists>(EMPTY_DEVICES);
  const [devicePrefs, setDevicePrefs] = useState<DevicePrefs>(() => loadDevicePrefs());
  const devicePrefsRef = useRef<DevicePrefs>(devicePrefs);
  const [, setMediaVersion] = useState(0); // re-render "Now using" after a switch
  const deviceQueueRef = useRef<Promise<unknown>>(Promise.resolve());
  const roomStateRef = useRef<'preview' | 'active' | 'left'>('preview');
  const speakerSupported = supportsSpeakerSelection();
  const [micVolume, setMicVolume] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const microphoneRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const volumeIntervalRef = useRef<number | null>(null);

  // Stable ref callback: React re-runs a new ref function on every render, and re-setting
  // srcObject (even to the same stream) restarts the video, which shows as a blink.
  const setLocalVideoRef = React.useCallback((el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStreamRef.current && el.srcObject !== localStreamRef.current) {
      el.srcObject = localStreamRef.current;
    }
  }, []);

  // Participant details
  const myName = user?.name || guestName || 'Guest Participant';
  const myId = user?.id || 'guest_' + Math.random().toString(36).substr(2, 5);

  // Initialize preview stream on load/rejoin
  useEffect(() => {
    roomStateRef.current = roomState;
    if (roomState === 'preview') {
      initMedia();
    } else if (roomState === 'left') {
      stopMedia();
    }
  }, [roomState]);

  // Clean up media on unmount
  useEffect(() => {
    return () => {
      stopMedia();
    };
  }, []);

  const initMedia = async () => {
    try {
      if (localStreamRef.current) {
        stopMedia();
      }
      // Always capture both camera and mic (if available) and just disable the
      // tracks that are switched off. If we skipped the camera here, the call
      // would have no video track and turning the camera on later would never
      // reach the other people in the call.
      let stream: MediaStream | null = null;
      // Start on the devices picked in settings, if they are still plugged in.
      const micId = resolveDeviceId(devicesRef.current.mics, devicePrefsRef.current.mic) || devicePrefsRef.current.mic;
      const camId = resolveDeviceId(devicesRef.current.cameras, devicePrefsRef.current.camera) || devicePrefsRef.current.camera;
      const video: MediaTrackConstraints = { ...VIDEO_CONSTRAINTS, ...(camId ? { deviceId: { ideal: camId } } : {}) };
      const audio: MediaTrackConstraints = { ...AUDIO_CONSTRAINTS, ...(micId ? { deviceId: { ideal: micId } } : {}) };
      const attempts: MediaStreamConstraints[] = [
        { video, audio },
        { video: false, audio },
        { video, audio: false }
      ];
      let lastError: unknown = null;
      for (const constraints of attempts) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastError = err;
        }
      }
      if (!stream) throw lastError;
      stream.getVideoTracks().forEach(track => { track.enabled = camOn; });
      stream.getAudioTracks().forEach(track => { track.enabled = micOn; watchTrack(track); });
      stream.getVideoTracks().forEach(track => watchTrack(track));
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      // Device names are only readable after permission, so list them now.
      refreshDevices();
      return stream;
    } catch (err) {
      console.warn('Media devices error:', err);
      return null;
    }
  };

  const stopMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        track.onended = null;
        track.onmute = null;
        track.stop();
      });
      localStreamRef.current = null;
    }
  };

  // ---------------- Device switching (mic / camera / speaker) ----------------

  const hasLeft = () => roomStateRef.current === 'left';

  const refreshDevices = async (): Promise<DeviceLists> => {
    if (!navigator.mediaDevices?.enumerateDevices) return devicesRef.current;
    try {
      const lists = groupDevices(await navigator.mediaDevices.enumerateDevices());
      devicesRef.current = lists;
      setDevices(lists);
      return lists;
    } catch (err) {
      console.warn('Could not list media devices:', err);
      return devicesRef.current;
    }
  };

  // Run device switches one at a time; devicechange often fires several times in a row.
  const queueDeviceTask = (task: () => Promise<unknown>) => {
    const next = deviceQueueRef.current.then(task, task).catch(err => console.warn('Device switch failed:', err));
    deviceQueueRef.current = next;
    return next;
  };

  // When a Bluetooth headset turns off, its track ends. When it switches
  // profile, the track can go silent ("muted") for good. Either way, open the
  // mic or camera again instead of sending nothing.
  const watchTrack = (track: MediaStreamTrack) => {
    let muteTimer: number | null = null;
    track.onended = () => {
      if (localStreamRef.current?.getTracks().includes(track)) {
        console.warn(`[Media] ${track.kind} track ended, reopening device`);
        queueDeviceTask(() => checkDevices(true));
      }
    };
    track.onmute = () => {
      if (muteTimer) window.clearTimeout(muteTimer);
      muteTimer = window.setTimeout(() => {
        if (track.muted && track.readyState === 'live' && localStreamRef.current?.getTracks().includes(track)) {
          console.warn(`[Media] ${track.kind} track stuck muted, reopening device`);
          queueDeviceTask(() => switchDevice(track.kind === 'audio' ? 'audio' : 'video', true));
        }
      }, 2500);
    };
    track.onunmute = () => { if (muteTimer) window.clearTimeout(muteTimer); };
  };

  // Send a fresh offer to peers that just started sending a kind of media.
  const renegotiate = (pcs: RTCPeerConnection[]) => {
    const socket = socketRef.current;
    if (!socket) return;
    Object.entries(pcsRef.current).forEach(([peerSocketId, pc]) => {
      if (!pcs.includes(pc)) return;
      pc.createOffer()
        .then(offer => pc.setLocalDescription(offer).then(() => offer))
        .then(offer => socket.emit('sending-signal', { userToSignal: peerSocketId, signal: offer, callerId: socket.id, callerName: myName }))
        .catch(err => console.warn('[WebRTC] Renegotiation failed:', err));
    });
  };

  // Open the chosen mic or camera and put it on the call without reconnecting.
  const switchDevice = async (kind: 'audio' | 'video', silent = false) => {
    if (roomStateRef.current === 'left') return;
    const lists = devicesRef.current;
    const prefs = devicePrefsRef.current;
    const options = kind === 'audio' ? lists.mics : lists.cameras;
    const deviceId = resolveDeviceId(options, kind === 'audio' ? prefs.mic : prefs.camera);
    const base = kind === 'audio' ? AUDIO_CONSTRAINTS : VIDEO_CONSTRAINTS;
    const withDevice: MediaTrackConstraints = { ...base, ...(deviceId ? { deviceId: { exact: deviceId } } : {}) };

    let newStream: MediaStream;
    try {
      newStream = await navigator.mediaDevices.getUserMedia({ [kind]: withDevice });
    } catch (err) {
      if (!deviceId) throw err;
      // The chosen device is busy or gone: fall back to the system default.
      newStream = await navigator.mediaDevices.getUserMedia({ [kind]: base });
    }
    const track = kind === 'audio' ? newStream.getAudioTracks()[0] : newStream.getVideoTracks()[0];
    if (!track) return;
    if (hasLeft()) { track.stop(); return; }
    track.enabled = kind === 'audio' ? micOnRef.current : camOnRef.current;
    watchTrack(track);

    let stream = localStreamRef.current;
    if (stream) {
      const old = kind === 'audio' ? stream.getAudioTracks() : stream.getVideoTracks();
      old.forEach(t => {
        t.onended = null;
        t.onmute = null;
        stream!.removeTrack(t);
        t.stop();
      });
      stream.addTrack(track);
    } else {
      stream = newStream;
      localStreamRef.current = stream;
    }

    // While presenting, the screen stays on the call; the new camera is used when sharing stops.
    if (!(kind === 'video' && screenStreamRef.current)) {
      const needOffer = await replaceTrackOnPeers(Object.values(pcsRef.current), kind, track, stream);
      renegotiate(needOffer);
    }
    if (localVideoRef.current && !screenStreamRef.current && localVideoRef.current.srcObject !== stream) {
      localVideoRef.current.srcObject = stream;
    }
    if (kind === 'audio' && showTestModalRef.current) {
      stopVolumeAnalysis();
      startVolumeAnalysis();
    }
    setMediaVersion(v => v + 1);

    if (!silent) {
      const name = describeTrack(trackInfo(track), options, kind === 'audio' ? lists.defaultLabel.mic : lists.defaultLabel.camera);
      if (name) notify(`${kind === 'audio' ? 'Microphone' : 'Camera'}: ${name}`, 'info');
    }
    refreshDevices();
  };

  // Called when devices are plugged in or out, or a track ends.
  const checkDevices = async (trackEnded = false) => {
    if (roomStateRef.current === 'left' || !localStreamRef.current) return;
    const lists = await refreshDevices();
    const prefs = devicePrefsRef.current;
    const stream = localStreamRef.current;
    if (!stream) return;

    const mic = stream.getAudioTracks()[0];
    // Only reopen the mic if we had one (no surprise permission prompts).
    if (mic && lists.mics.length > 0 && needsDeviceSwitch(trackInfo(mic), lists.mics, prefs.mic, lists.defaultMicGroupId)) {
      await switchDevice('audio');
    }

    const cam = stream.getVideoTracks()[0];
    if (cam && lists.cameras.length > 0 && needsDeviceSwitch(trackInfo(cam), lists.cameras, prefs.camera)) {
      await switchDevice('video', !trackEnded);
    }

    // The chosen speaker was unplugged: go back to the system speaker.
    if (prefs.speaker && !lists.speakers.some(s => s.deviceId === prefs.speaker)) {
      notify('Speaker disconnected. Using the system speaker.', 'info');
    }
  };

  useEffect(() => {
    const md = navigator.mediaDevices;
    if (!md?.addEventListener) return;
    let timer: number | null = null;
    const onChange = () => {
      if (timer) window.clearTimeout(timer);
      // Bluetooth devices often appear in steps (speaker first, mic a moment later).
      timer = window.setTimeout(() => queueDeviceTask(() => checkDevices()), 700);
    };
    md.addEventListener('devicechange', onChange);
    return () => {
      md.removeEventListener('devicechange', onChange);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const changeDevice = (kind: keyof DevicePrefs, deviceId: string) => {
    const next = { ...devicePrefsRef.current, [kind]: deviceId };
    devicePrefsRef.current = next;
    setDevicePrefs(next);
    saveDevicePrefs(next);
    if (kind === 'mic') queueDeviceTask(() => switchDevice('audio'));
    if (kind === 'camera') queueDeviceTask(() => switchDevice('video'));
  };

  // Speaker actually in use: the chosen one if still plugged in, else system default ('').
  const speakerId = resolveDeviceId(devices.speakers, devicePrefs.speaker) || '';
  const currentMic = localStreamRef.current?.getAudioTracks()[0];
  const currentCam = localStreamRef.current?.getVideoTracks()[0];
  const devicesInUse = {
    mic: describeTrack(trackInfo(currentMic), devices.mics, devices.defaultLabel.mic),
    camera: describeTrack(trackInfo(currentCam), devices.cameras, devices.defaultLabel.camera),
    speaker: speakerId
      ? devices.speakers.find(s => s.deviceId === speakerId)?.label || ''
      : devices.defaultLabel.speaker,
  };

  const createPeerConnection = (peerSocketId: string, userName: string, isInitiator: boolean, socket: any) => {
    // Close any stale connection to the same peer before creating a new one.
    if (pcsRef.current[peerSocketId]) {
      pcsRef.current[peerSocketId].close();
    }

    // STUN + TURN servers come from the backend (/api/ice-servers). Without a
    // TURN relay, people on different networks connect but see no video.
    const pc = new RTCPeerConnection({ iceServers: iceServersRef.current });

    pcsRef.current[peerSocketId] = pc;

    const localStream = localStreamRef.current;
    if (localStream) {
      localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
      });
    }
    // Make sure we can always receive audio and video, even if this device has
    // no camera/mic (or permission was denied).
    if (isInitiator) {
      (['audio', 'video'] as const).forEach(kind => {
        if (!localStream || localStream.getTracks().every(t => t.kind !== kind)) {
          pc.addTransceiver(kind, { direction: 'recvonly' });
        }
      });
    }
    // Cap video bitrate per person so a call with several people stays smooth
    // instead of lagging on a normal home or mobile upload.
    pc.getSenders().forEach(sender => {
      if (sender.track?.kind !== 'video') return;
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
      params.encodings[0].maxBitrate = 1_200_000;
      params.degradationPreference = 'maintain-framerate';
      sender.setParameters(params).catch(() => { /* not supported before negotiation in some browsers */ });
    });

    // If we are presenting, send the screen instead of the camera.
    const screenTrack = screenStreamRef.current?.getVideoTracks()[0];
    if (screenTrack) {
      const videoSender = pc.getSenders().find(sender => sender.track?.kind === 'video');
      videoSender?.replaceTrack(screenTrack).catch(err => console.warn(err));
    }

    pc.oniceconnectionstatechange = () => {
      console.log(`[WebRTC] ICE connection state for ${userName}:`, pc.iceConnectionState);
      // Only the side that made the original offer restarts ICE, so both sides
      // don't send competing offers at the same time.
      if (pc.iceConnectionState === 'failed' && isInitiator && pcsRef.current[peerSocketId] === pc) {
        console.warn(`[WebRTC] ICE connection for ${userName} failed. Attempting ICE restart...`);
        pc.restartIce();
        pc.createOffer({ iceRestart: true })
          .then(offer => pc.setLocalDescription(offer).then(() => offer))
          .then(offer => {
            socket.emit('sending-signal', {
              userToSignal: peerSocketId,
              signal: offer,
              callerId: socket.id,
              callerName: myName
            });
          })
          .catch(err => console.error(`[WebRTC] ICE restart failed for ${userName}:`, err));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', {
          target: peerSocketId,
          candidate: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      // Use the browser's stream for this peer when it gives one, otherwise
      // collect the tracks into a single MediaStream ourselves.
      if (event.streams[0]) {
        remoteStreamsRef.current[peerSocketId] = event.streams[0];
      } else if (!remoteStreamsRef.current[peerSocketId]) {
        remoteStreamsRef.current[peerSocketId] = new MediaStream();
      }
      const remoteStream = remoteStreamsRef.current[peerSocketId];

      // Add track if it's not already added
      const trackExists = remoteStream.getTracks().some(t => t.id === event.track.id);
      if (!trackExists) {
        remoteStream.addTrack(event.track);
      }

      setPeers(prev => {
        const existingPeer = prev.find(p => p.socketId === peerSocketId);

        if (existingPeer) {
          // Return new peer object reference but reuse the exact same remoteStream reference
          return prev.map(p => p.socketId === peerSocketId ? { ...p, stream: remoteStream, trackCount: remoteStream.getTracks().length } : p);
        }

        return [
          ...prev,
          {
            socketId: peerSocketId,
            userId: '',
            userName,
            handRaised: false,
            stream: remoteStream
          }
        ];
      });
    };

    if (isInitiator) {
      pc.createOffer()
        .then(offer => pc.setLocalDescription(offer).then(() => offer))
        .then(offer => {
          socket.emit('sending-signal', {
            userToSignal: peerSocketId,
            signal: offer,
            callerId: socket.id,
            callerName: myName
          });
        })
        .catch(err => console.error('Error creating offer:', err));
    }

    return pc;
  };

  // Socket and WebRTC Signalling setup (runs when entering active call)
  const handleJoinCall = async () => {
    if (!user && !guestName.trim()) {
      notify('Please enter a display name to join', 'warn');
      return;
    }
    if (!user) {
      try { localStorage.setItem('meetx_guest_name', guestName.trim()); } catch { /* ignore */ }
    }

    // Ensure media stream is fully initialized before joining the socket room.
    // Without a camera/mic we still join so the user can see and hear others.
    const [stream, iceServers] = await Promise.all([initMedia(), fetchIceServers()]);
    iceServersRef.current = iceServers;
    if (!stream) {
      notify('No camera or microphone access. You can still watch and listen.', 'warn');
    }

    setRoomState('active');
    setJoinedAt(Date.now());
    notify(`Joined meeting room: ${meetingCode}`, 'success');

    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket] Connected/Reconnected with ID:', socket.id);
      // After a reconnect we get a new socket id, so the old peer connections
      // are useless. Drop them; everyone reconnects through 'all-users'.
      Object.values(pcsRef.current).forEach(pc => pc.close());
      pcsRef.current = {};
      candidatesQueueRef.current = {};
      remoteStreamsRef.current = {};
      setPeers([]);
      socket.emit('join-room', {
        roomId: meetingCode,
        userId: myId,
        userName: myName
      });
      socket.emit('media-state', { camOn: camOnRef.current, micOn: micOnRef.current });
    });

    socket.on('disconnect', (reason) => {
      console.warn('[Socket] Disconnected:', reason);
      notify('Connection lost. Attempting to reconnect...', 'warn');
    });

    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error);
    });

    socket.on('all-users', (users: any) => {
      setPeers(users.map((u: any) => ({ ...u, handRaised: false })));
      users.forEach((user: any) => {
        createPeerConnection(user.socketId, user.userName, true, socket);
      });
    });

    socket.on('user-connected', ({ socketId, userId, userName }) => {
      setPeers(prev => prev.some(p => p.socketId === socketId)
        ? prev
        : [...prev, { socketId, userId, userName, handRaised: false }]);
      // Let the newcomer know our current camera/mic state.
      socket.emit('media-state', { camOn: camOnRef.current, micOn: micOnRef.current });
      notify(`${userName} joined the meeting`, 'info');
    });

    socket.on('user-joined', ({ signal, callerId, callerName }) => {
      // Reuse the existing connection for renegotiation / ICE restarts instead
      // of throwing it away and losing the remote video.
      const existing = pcsRef.current[callerId];
      const pc = existing && existing.connectionState !== 'closed'
        ? existing
        : createPeerConnection(callerId, callerName, false, socket);
      pc.setRemoteDescription(signal)
        .then(() => {
          // Add queued candidates once remote description is set
          const queue = candidatesQueueRef.current[callerId];
          if (queue) {
            queue.forEach(candidate => {
              pc.addIceCandidate(candidate)
                .catch(err => console.error('Error adding queued candidate:', err));
            });
            delete candidatesQueueRef.current[callerId];
          }
          return pc.createAnswer();
        })
        .then(answer => pc.setLocalDescription(answer).then(() => answer))
        .then(answer => {
          socket.emit('returning-signal', {
            signal: answer,
            callerId
          });
        })
        .catch(err => console.error('Error handling user-joined offer:', err));
    });

    socket.on('receiving-returned-signal', ({ signal, id }) => {
      const pc = pcsRef.current[id];
      if (pc) {
        pc.setRemoteDescription(signal)
          .then(() => {
            // Add queued candidates once remote description is set
            const queue = candidatesQueueRef.current[id];
            if (queue) {
              queue.forEach(candidate => {
                pc.addIceCandidate(candidate)
                  .catch(err => console.error('Error adding queued candidate:', err));
              });
              delete candidatesQueueRef.current[id];
            }
          })
          .catch(err => console.error('Error setting remote answer:', err));
      }
    });

    socket.on('ice-candidate', ({ sender, candidate }) => {
      const pc = pcsRef.current[sender];
      if (pc && pc.remoteDescription) {
        pc.addIceCandidate(candidate)
          .catch(err => console.error('Error adding ICE candidate:', err));
      } else {
        if (!candidatesQueueRef.current[sender]) {
          candidatesQueueRef.current[sender] = [];
        }
        candidatesQueueRef.current[sender].push(candidate);
      }
    });

    socket.on('user-disconnected', (socketId) => {
      if (pcsRef.current[socketId]) {
        pcsRef.current[socketId].close();
        delete pcsRef.current[socketId];
      }
      if (candidatesQueueRef.current[socketId]) {
        delete candidatesQueueRef.current[socketId];
      }
      delete remoteStreamsRef.current[socketId];
      setPeers(prev => {
        const user = prev.find(p => p.socketId === socketId);
        if (user) {
          notify(`${user.userName} left the meeting`, 'info');
        }
        return prev.filter(p => p.socketId !== socketId);
      });
    });

    // Tell everyone whether our camera and mic are on, so they can show an
    // avatar / muted icon instead of a black tile.
    socket.on('media-state', ({ socketId, camOn: peerCam, micOn: peerMic }) => {
      setPeers(prev => prev.map(p => p.socketId === socketId ? { ...p, camOn: peerCam, micOn: peerMic } : p));
    });

    socket.on('user-hand-toggled', ({ socketId, isRaised }) => {
      setPeers(prev => prev.map(p => p.socketId === socketId ? { ...p, handRaised: isRaised } : p));
    });

    socket.on('speech-caption', ({ userName, text }) => {
      setActiveCaptions(prev => {
        const filtered = prev.filter(c => c.userName !== userName);
        return [...filtered, { userName, text }].slice(-3);
      });
      setTimeout(() => {
        setActiveCaptions(prev => prev.filter(c => c.text !== text));
      }, 5000);
    });

    socket.on('receive-reaction', ({ userName, reaction }) => {
      triggerLocalReaction(userName, reaction);
    });
  };

  const handleLeaveCall = () => {
    // Stop screen share if active
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }
    setPresenting(false);

    // Stop speech recognition if active
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setCaptionsOn(false);
    captionsOnRef.current = false;
    setActiveCaptions([]);

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    
    // Clean up all peer connections
    Object.keys(pcsRef.current).forEach(socketId => {
      pcsRef.current[socketId].close();
    });
    pcsRef.current = {};
    candidatesQueueRef.current = {};
    remoteStreamsRef.current = {};

    setPeers([]);
    stopMedia();
    setRoomState('left');
    notify('You left the meeting room', 'info');
  };

  const handleRejoin = () => {
    setRoomState('preview');
  };

  const toggleMic = () => {
    const nextState = !micOn;
    setMicOn(nextState);
    micOnRef.current = nextState;
    socketRef.current?.emit('media-state', { camOn: camOnRef.current, micOn: nextState });
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = nextState;
      });
    }
    notify(nextState ? 'Microphone unmuted' : 'Microphone muted', 'info');
  };

  const toggleCam = () => {
    const nextState = !camOn;
    setCamOn(nextState);
    camOnRef.current = nextState;
    socketRef.current?.emit('media-state', { camOn: nextState, micOn: micOnRef.current });
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = nextState;
      });
    }
    notify(nextState ? 'Camera turned on' : 'Camera turned off', 'info');
  };

  const toggleHandRaise = () => {
    const nextState = !handRaised;
    setHandRaised(nextState);
    socketRef.current?.emit('toggle-hand', nextState);
    notify(nextState ? 'You raised your hand' : 'You lowered your hand', 'info');
  };

  const stopScreenShare = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
    }

    setPresenting(false);
    notify('Stopped presenting screen', 'info');

    // Restore camera tracks on peer connections
    const cameraVideoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (cameraVideoTrack) {
      Object.values(pcsRef.current).forEach(pc => {
        const sender = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) {
          sender.replaceTrack(cameraVideoTrack).catch(err => console.warn(err));
        }
      });
    }

    // Restore local video element
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  };

  const toggleScreenShare = async () => {
    if (presenting) {
      stopScreenShare();
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true
        });
        screenStreamRef.current = stream;
        setPresenting(true);
        notify('You are now presenting your screen', 'success');

        const screenVideoTrack = stream.getVideoTracks()[0];
        screenVideoTrack.onended = () => {
          stopScreenShare();
        };

        // Replace track on all active peer connections
        Object.values(pcsRef.current).forEach(pc => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenVideoTrack).catch(err => console.warn(err));
          }
        });

        // Show locally
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn('Screen share failed:', err);
        notify('Screen sharing cancelled or failed', 'warn');
      }
    }
  };

  const toggleCaptions = () => {
    const nextState = !captionsOn;
    setCaptionsOn(nextState);
    captionsOnRef.current = nextState;

    if (nextState) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        notify('Speech Recognition not supported in this browser.', 'warn');
        setCaptionsOn(false);
        captionsOnRef.current = false;
        return;
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const text = finalTranscript || interimTranscript;
        if (text.trim()) {
          // Display locally
          setActiveCaptions(prev => {
            const filtered = prev.filter(c => c.userName !== myName);
            return [...filtered, { userName: myName, text }].slice(-3);
          });

          // Broadcast to other peers
          socketRef.current?.emit('speech-caption', {
            roomId: meetingCode,
            userName: myName,
            text
          });
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
      };

      recognition.onend = () => {
        if (captionsOnRef.current && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error('Failed to restart speech recognition:', e);
          }
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        notify('Captions turned on', 'success');
      } catch (err) {
        console.error(err);
      }
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      setActiveCaptions([]);
      notify('Captions turned off', 'info');
    }
  };

  const triggerLocalReaction = (userName: string, emoji: string) => {
    const id = Math.random().toString();
    const randomX = Math.floor(Math.random() * 50) + 25; // 25% to 75% screen width
    const randomDuration = Math.random() * 1.5 + 2; // 2s to 3.5s animation duration
    const style: React.CSSProperties = {
      left: `${randomX}%`,
      animationDuration: `${randomDuration}s`,
    };
    setReactions(prev => [...prev, { id, userName, reaction: emoji, style }]);
    setTimeout(() => {
      setReactions(prev => prev.filter(r => r.id !== id));
    }, 4000);
  };

  const handleSendReaction = (emoji: string) => {
    socketRef.current?.emit('send-reaction', emoji);
    triggerLocalReaction(myName, emoji);
  };

  const startVolumeAnalysis = () => {
    if (!localStreamRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioCtx();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      
      const microphone = audioContext.createMediaStreamSource(localStreamRef.current);
      microphone.connect(analyser);
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      microphoneRef.current = microphone;

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        setMicVolume(Math.min(100, Math.round((average / 128) * 100)));
        volumeIntervalRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();
    } catch (err) {
      console.warn("Failed to initialize audio analyser:", err);
    }
  };

  const stopVolumeAnalysis = () => {
    if (volumeIntervalRef.current) {
      cancelAnimationFrame(volumeIntervalRef.current);
      volumeIntervalRef.current = null;
    }
    if (microphoneRef.current) {
      microphoneRef.current.disconnect();
      microphoneRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setMicVolume(0);
  };

  const playTestSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      // Play the test sound on the chosen speaker where the browser allows it.
      const sinkCtx = ctx as AudioContext & { setSinkId?: (id: string) => Promise<void> };
      if (speakerId && sinkCtx.setSinkId) sinkCtx.setSinkId(speakerId).catch(() => {});
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.frequency.setValueAtTime(440, ctx.currentTime);
      osc2.frequency.setValueAtTime(554.37, ctx.currentTime);
      
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      
      osc1.start(ctx.currentTime);
      osc2.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.8);
      osc2.stop(ctx.currentTime + 0.8);
      
      notify('Test sound played successfully!', 'success');
    } catch (e) {
      notify('Sound play error', 'warn');
    }
  };

  const renderParticipantVideo = (id: string, name: string, isLocal: boolean, stream: MediaStream | null, isCamOn: boolean, isMicOn: boolean, isHandRaised: boolean) => {
    const isPinned = pinnedId === id;
    return (
      <div
        data-tile-id={id}
        onDoubleClick={() => setPinnedId(isPinned ? null : id)}
        className={`relative w-full h-full rounded-2xl overflow-hidden bg-slate-900 border group shadow-lg transition-all ${isHandRaised ? 'speaking-indicator' : 'border-white/5'}`}
      >
        {/* Stream Video or Avatar */}
        {isCamOn && (stream || isLocal) ? (
          isLocal ? (
            <video
              ref={setLocalVideoRef}
              autoPlay
              playsInline
              muted
              className={`absolute inset-0 w-full h-full object-cover ${presenting ? '' : 'scale-x-[-1]'}`}
            />
          ) : (
            <RemoteVideo
              key={stream ? `${id}_${stream.getTracks().length}` : id}
              stream={stream!}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )
        ) : (
          <div className="absolute inset-0 bg-slate-950 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-purple-600/10 text-purple-400 flex items-center justify-center font-bold text-xl uppercase">
              {name.slice(0, 2)}
            </div>
          </div>
        )}

        {/* Info overlay */}
        <div className="absolute bottom-3 left-3 bg-black/60 px-2.5 py-1 rounded-lg text-[10px] text-white flex items-center gap-1.5 backdrop-blur-sm">
          <span>{name} {isLocal && '(You)'}</span>
          {isMicOn ? <Mic className="w-3 h-3 text-purple-400" /> : <MicOff className="w-3 h-3 text-rose-400" />}
        </div>

        {/* Hand Raised Icon */}
        {isHandRaised && (
          <div className="absolute top-3 right-3 bg-purple-600 p-1.5 rounded-lg text-white">
            <Hand className="w-3.5 h-3.5" />
          </div>
        )}

        {/* Hoverable Pin Action Button */}
        <button
          onClick={() => setPinnedId(isPinned ? null : id)}
          className={`absolute top-3 left-3 p-1.5 rounded-lg bg-black/60 text-white transition-all hover:bg-black/80 ${isPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
          title={isPinned ? "Unpin participant" : "Pin participant to screen"}
        >
          {isPinned ? <PinOff className="w-3.5 h-3.5 text-purple-400" /> : <Pin className="w-3.5 h-3.5" />}
        </button>

        {/* Fullscreen button: makes this person's video fill the screen */}
        <button
          onClick={(e) => { e.stopPropagation(); toggleTileFullscreen(id); }}
          className={`absolute top-3 left-12 p-1.5 rounded-lg bg-black/60 text-white transition-all hover:bg-black/80 ${fullscreenId === id ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
          title={fullscreenId === id ? 'Exit full screen' : 'Full screen'}
        >
          {fullscreenId === id ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
        </button>
      </div>
    );
  };

  const toggleTileFullscreen = (id: string) => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    const tile = document.querySelector<HTMLElement>(`[data-tile-id="${CSS.escape(id)}"]`);
    tile?.requestFullscreen?.().catch(err => console.warn('Fullscreen failed:', err));
  };

  useEffect(() => {
    const onChange = () => {
      const el = document.fullscreenElement as HTMLElement | null;
      setFullscreenId(el?.dataset.tileId ?? null);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const renderScreenShareTemplate = () => {
    const isPinned = pinnedId === 'screenshare';
    return (
      <div className="relative w-full h-full rounded-2xl overflow-hidden bg-slate-900 border border-blue-500/30 group shadow-lg">
        <div className="absolute inset-0 bg-slate-950/95 flex flex-col items-center justify-center text-center p-6 space-y-3">
          <div className="p-4 rounded-full bg-blue-500/10 text-blue-400">
            <Monitor className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-white">You are presenting</p>
            <p className="text-xs text-slate-500">Your screen stream is synchronized and visible to all participants</p>
          </div>
          <button
            onClick={toggleScreenShare}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition-all"
          >
            Stop presenting
          </button>
        </div>

        {/* Hoverable Pin Action Button */}
        <button
          onClick={() => setPinnedId(isPinned ? null : 'screenshare')}
          className={`absolute top-3 left-3 p-1.5 rounded-lg bg-black/60 text-white transition-all hover:bg-black/80 ${isPinned ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
          title={isPinned ? "Unpin presentation" : "Pin presentation to screen"}
        >
          {isPinned ? <PinOff className="w-3.5 h-3.5 text-purple-400" /> : <Pin className="w-3.5 h-3.5" />}
        </button>
      </div>
    );
  };

  const sidebarOpen = activeTab !== 'none';

  // Meeting timer: tick once a second while in the call.
  useEffect(() => {
    if (roomState !== 'active') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [roomState]);
  const elapsed = joinedAt ? Math.max(0, Math.floor((now - joinedAt) / 1000)) : 0;
  const elapsedLabel = `${elapsed >= 3600 ? Math.floor(elapsed / 3600) + ':' : ''}${String(Math.floor(elapsed / 60) % 60).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;

  // Keyboard shortcuts: Ctrl/Cmd+D toggles the mic, Ctrl/Cmd+E toggles the camera.
  const shortcutRef = useRef({ mic: toggleMic, cam: toggleCam });
  shortcutRef.current = { mic: toggleMic, cam: toggleCam };
  useEffect(() => {
    if (roomState !== 'active') return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const key = e.key.toLowerCase();
      if (key === 'd') { e.preventDefault(); shortcutRef.current.mic(); }
      if (key === 'e') { e.preventDefault(); shortcutRef.current.cam(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [roomState]);

  const copyMeetingLink = async () => {
    const ok = await copyLink(buildMeetingLink(meetingCode));
    notify(ok ? 'Meeting link copied' : 'Copy failed. Please copy the link manually.', ok ? 'success' : 'warn');
  };

  // Grid sizing: pick columns from the number of tiles and cap the width so every tile fits on screen.
  const tileCount = 1 + peers.length + (presenting ? 1 : 0);
  const gridCols = tileCount <= 1 ? 1 : tileCount <= 4 ? 2 : tileCount <= 9 ? 3 : 4;
  const gridRows = Math.ceil(tileCount / gridCols);

  return (
    <div className={`h-screen w-full flex flex-col ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'} overflow-hidden font-sans`}>
      
      {/* ---------------- PREVIEW / PRE-JOINING SCREEN ---------------- */}
      {roomState === 'preview' && (
        <div className="flex-1 flex flex-col justify-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          {/* Header & Back Action */}
          <div className="flex justify-between items-center mb-12">
            <div className="flex items-center gap-2 text-left">
              <div className="p-2 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-xl">
                <VideoIcon className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">MeetX</span>
            </div>
            
            <button
              onClick={() => {
                stopMedia();
                navigateTo(user ? 'dashboard' : 'landing');
              }}
              className={`flex items-center gap-1.5 text-xs font-bold transition-colors border px-3.5 py-2 rounded-xl ${
                theme === 'dark' ? 'text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border-white/5' : 'text-slate-650 hover:text-slate-900 bg-white hover:bg-slate-100 border-slate-200 shadow-sm'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to home</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Preview Box */}
            <div className="lg:col-span-7 flex flex-col items-center">
              <div className={`relative w-full aspect-video rounded-3xl border overflow-hidden shadow-2xl flex items-center justify-center ${
                theme === 'dark' ? 'border-white/5 bg-slate-900/60' : 'border-slate-200 bg-white shadow'
              }`}>
                {camOn ? (
                  <video
                    ref={setLocalVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="absolute inset-0 w-full h-full object-cover rounded-3xl scale-x-[-1]"
                  />
                ) : (
                  <div className={`w-24 h-24 rounded-full flex items-center justify-center font-bold text-3xl uppercase ${
                    theme === 'dark' ? 'bg-purple-600/10 text-purple-400' : 'bg-purple-500/10 text-purple-600'
                  }`}>
                    {myName.slice(0, 2)}
                  </div>
                )}

                {/* Overlap Text */}
                <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none">
                  <div className="flex justify-between items-center">
                    <span className="bg-black/50 px-3 py-1.5 rounded-full text-xs font-bold text-slate-300">
                      Waiting Room | MeetX
                    </span>
                  </div>
                  <div className="text-center space-y-1">
                    <span className="text-sm font-semibold text-white/90">{myName}</span>
                    <p className="text-[11px] text-slate-400">Waiting for the host to start the meeting...</p>
                  </div>
                </div>

                {/* Local Mic/Cam toggle floats on preview */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-3.5 bg-black/65 px-4 py-2.5 rounded-2xl border border-white/5 backdrop-blur-md">
                  <button
                    onClick={toggleMic}
                    className={`p-2.5 rounded-xl border transition-all ${
                      micOn ? 'bg-slate-800 hover:bg-slate-700 border-white/10 text-white' : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={toggleCam}
                    className={`p-2.5 rounded-xl border transition-all ${
                      camOn ? 'bg-slate-800 hover:bg-slate-700 border-white/10 text-white' : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-500/30 text-rose-400'
                    }`}
                  >
                    {camOn ? <VideoIcon className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Join Actions Panel */}
            <div className="lg:col-span-5 text-left">
              <div className={`p-8 rounded-3xl border backdrop-blur-xl shadow-2xl space-y-6 ${
                theme === 'dark' ? 'border-white/5 bg-slate-900/40' : 'border-slate-200 bg-white'
              }`}>
                <div className="space-y-1">
                  <h2 className={`text-3xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Ready to join?</h2>
                  <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Meeting code: <span className="font-semibold text-purple-600 dark:text-purple-400">{meetingCode}</span></p>
                </div>

                {/* Number of participants present count box */}
                <div className={`p-3.5 rounded-2xl border flex items-center gap-2.5 ${
                  theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-50 border-slate-200/80 shadow-sm'
                }`}>
                  <Users className="w-5 h-5 text-blue-500" />
                  <div className="text-left">
                    <p className={`text-xs font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                      {peers.length === 0 ? 'No one else is here' : `${peers.length} other participant(s) in this room`}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {peers.length === 0 ? 'You are the first to join' : peers.map(p => p.userName).join(', ')}
                    </p>
                  </div>
                </div>

                {/* Display Name Input for Guests */}
                {!user && (
                  <div className="space-y-2">
                    <label className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Your Name</label>
                    <input
                      type="text"
                      placeholder="Enter guest name"
                      autoFocus
                      value={guestName}
                      onChange={(e) => { setGuestName(e.target.value); setIsGuest(true); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleJoinCall(); }}
                      className={`w-full px-4 py-2.5 rounded-xl border text-sm font-semibold outline-none focus:ring-2 focus:ring-purple-500/50 ${
                        theme === 'dark' ? 'border-slate-800 bg-slate-950 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                      }`}
                    />
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleJoinCall}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-900/25 transition-all hover:scale-105 active:scale-95"
                  >
                    Join now
                  </button>
                  <button
                    onClick={toggleScreenShare}
                    className={`w-full py-3 border text-sm font-bold rounded-xl transition-all ${
                      theme === 'dark' ? 'border-slate-800 bg-slate-950/60 hover:bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Monitor className="w-4 h-4 inline mr-2" />
                    <span>Present</span>
                  </button>
                </div>


                {/* Devices working check */}
                <div className={`p-3.5 rounded-2xl border flex justify-between items-center ${
                  theme === 'dark' ? 'bg-slate-950/60 border-white/5' : 'bg-slate-100 border-slate-200/80 shadow-sm'
                }`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    <span className={`text-xs font-semibold ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>Devices working properly</span>
                  </div>
                  <button
                    onClick={() => {
                      setShowTestModal(true);
                      startVolumeAnalysis();
                    }}
                    className={`text-[10px] font-bold hover:underline ${theme === 'dark' ? 'text-purple-400' : 'text-purple-650'}`}
                  >
                    Check audio & video
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- ACTIVE ROOM / CALL GRID SCREEN ---------------- */}
      {roomState === 'active' && (
        <div className="flex-1 flex overflow-hidden relative">
          {/* Everyone's voice, always playing even when their camera is off */}
          <div className="hidden" aria-hidden="true">
            {peers.map(peer => peer.stream && (
              <RemoteAudio key={peer.socketId} stream={peer.stream} sinkId={speakerId} />
            ))}
          </div>
          {/* Main call grid space */}
          <div className="flex-1 flex flex-col justify-between p-4 relative overflow-hidden">
            {/* Video Container (Grid or Pinned View) */}
            {/* Top bar: meeting code, timer, people */}
            <div className={`flex items-center justify-between gap-3 px-1 pb-2 text-xs font-semibold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate font-bold tracking-wider">{meetingCode}</span>
                <button onClick={copyMeetingLink} title="Copy meeting link" aria-label="Copy meeting link" className={`p-1.5 rounded-lg transition-colors ${theme === 'dark' ? 'bg-slate-800/80 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200'}`}>
                  <Clipboard className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${theme === 'dark' ? 'bg-slate-800/80' : 'bg-slate-100'}`} title="Time in meeting">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                  <Clock className="w-3.5 h-3.5" />
                  <span className="tabular-nums">{elapsedLabel}</span>
                </span>
                <button onClick={() => setActiveTab(activeTab === 'people' ? 'none' : 'people')} title="People in this meeting" className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full transition-colors ${activeTab === 'people' ? 'bg-blue-600 text-white' : (theme === 'dark' ? 'bg-slate-800/80 hover:bg-slate-700' : 'bg-slate-100 hover:bg-slate-200')}`}>
                  <Users className="w-3.5 h-3.5" />
                  <span>{1 + peers.length}</span>
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center w-full my-2 overflow-y-auto">
              {pinnedId ? (
                /* Focused/Filmstrip Layout */
                <div className="flex flex-col gap-4 w-full h-full justify-center items-center">
                  {/* Large Pinned Viewport */}
                  <div className="w-full flex-1 max-h-[62vh] aspect-video">
                    {pinnedId === 'local' && renderParticipantVideo('local', myName, true, localStreamRef.current, camOn, micOn, handRaised)}
                    {pinnedId === 'screenshare' && renderScreenShareTemplate()}
                    {pinnedId !== 'local' && pinnedId !== 'screenshare' && (() => {
                      const peer = peers.find(p => p.socketId === pinnedId);
                      return peer ? renderParticipantVideo(peer.socketId, peer.userName, false, peer.stream || null, peer.camOn !== false, peer.micOn !== false, peer.handRaised) : null;
                    })()}
                  </div>

                  {/* Filmstrip Scrollbar of other participants */}
                  <div className="flex gap-3 overflow-x-auto w-full py-1.5 justify-start sm:justify-center">
                    {pinnedId !== 'local' && (
                      <div className="w-40 sm:w-48 aspect-video flex-shrink-0">
                        {renderParticipantVideo('local', myName, true, localStreamRef.current, camOn, micOn, handRaised)}
                      </div>
                    )}
                    {peers.map(peer => pinnedId !== peer.socketId && (
                      <div key={peer.socketId} className="w-40 sm:w-48 aspect-video flex-shrink-0">
                        {renderParticipantVideo(peer.socketId, peer.userName, false, peer.stream || null, peer.camOn !== false, peer.micOn !== false, peer.handRaised)}
                      </div>
                    ))}
                    {presenting && pinnedId !== 'screenshare' && (
                      <div className="w-40 sm:w-48 aspect-video flex-shrink-0">
                        {renderScreenShareTemplate()}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* Default Balanced Grid Layout */
                <div
                  className={`grid gap-2 sm:gap-3 w-full mx-auto ${tileCount <= 3 ? 'grid-cols-1' : 'grid-cols-2'} md:grid-cols-[repeat(var(--cols),minmax(0,1fr))]`}
                  style={{ ['--cols' as any]: gridCols, maxWidth: `calc((100vh - 230px) / ${gridRows} * 16 / 9 * ${gridCols})` }}
                >
                  {/* Local participant */}
                  <div className="aspect-video">
                    {renderParticipantVideo('local', myName, true, localStreamRef.current, camOn, micOn, handRaised)}
                  </div>
                  {/* Remote participants */}
                  {peers.map(peer => (
                    <div key={peer.socketId} className="aspect-video">
                      {renderParticipantVideo(peer.socketId, peer.userName, false, peer.stream || null, peer.camOn !== false, peer.micOn !== false, peer.handRaised)}
                    </div>
                  ))}
                  {/* Screen share */}
                  {presenting && (
                    <div className="aspect-video">
                      {renderScreenShareTemplate()}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Floating Emoji Reactions Layer */}
            <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden">
              {reactions.map((r) => (
                <div
                  key={r.id}
                  style={r.style}
                  className="absolute bottom-28 flex flex-col items-center gap-1 animate-emojiRise text-center select-none"
                >
                  <span className="text-4xl filter drop-shadow-md">{r.reaction}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-black/80 text-[8px] font-bold text-white/90 uppercase tracking-wider backdrop-blur-sm truncate max-w-[80px]">
                    {r.userName}
                  </span>
                </div>
              ))}
            </div>

            {/* Floating Emoji Selector Bar */}
            {showEmojiPicker && (
              <div className={`absolute bottom-28 md:bottom-24 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 sm:gap-2 p-2 sm:p-2.5 rounded-2xl border shadow-2xl backdrop-blur-md overflow-x-auto max-w-[92vw] sm:max-w-none ${
                theme === 'dark' ? 'bg-slate-900/95 border-white/10' : 'bg-white/95 border-slate-200 shadow-xl'
              }`}>
                {['💖', '👍', '🎉', '👏', '😂', '😮', '😢', '🤔', '👎'].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => {
                      handleSendReaction(emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="w-10 h-10 flex items-center justify-center text-2xl hover:scale-125 transition-transform rounded-xl hover:bg-white/10 dark:hover:bg-slate-800"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Captions Overlay */}
            {activeCaptions.length > 0 && (
              <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20 flex flex-col gap-2 items-center w-full max-w-xl px-4 pointer-events-none">
                {activeCaptions.map((cap, i) => (
                  <div key={i} className="bg-black/75 px-4.5 py-2 rounded-xl text-xs sm:text-sm text-white font-medium text-center shadow-lg border border-white/5 backdrop-blur-md max-w-full">
                    <span className="text-purple-400 font-bold uppercase tracking-wider text-[10px] mr-1.5">{cap.userName}:</span>
                    <span>{cap.text}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Bottom Controls Bar */}
            <div className={`flex flex-col md:flex-row items-center justify-between p-3 md:p-4 rounded-2xl md:rounded-3xl border max-w-4xl mx-auto w-full backdrop-blur-md gap-3 md:gap-4 ${
              theme === 'dark' ? 'bg-slate-900/80 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-lg'
            }`}>
              {/* Utility / Feature row (Visible on mobile above the call controls, desktop wraps inline) */}
              <div className={`flex md:order-3 items-center justify-between md:justify-end gap-2 w-full md:w-auto border-b pb-2.5 md:pb-0 md:border-b-0 ${
                theme === 'dark' ? 'border-white/5' : 'border-slate-100'
              }`}>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab(activeTab === 'chat' ? 'none' : 'chat')}
                    className={`p-2 rounded-xl border transition-all ${getBtnClass(activeTab === 'chat', 'blue')}`}
                    title="Chat sidebar"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setActiveTab(activeTab === 'whiteboard' ? 'none' : 'whiteboard')}
                    className={`p-2 rounded-xl border transition-all ${getBtnClass(activeTab === 'whiteboard', 'purple')}`}
                    title="Whiteboard sidebar"
                  >
                    <Edit className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setActiveTab(activeTab === 'people' ? 'none' : 'people')}
                    className={`p-2 rounded-xl border transition-all ${getBtnClass(activeTab === 'people', 'indigo')}`}
                    title="People"
                  >
                    <Users className="w-4 h-4" />
                  </button>
                </div>

                {/* Additional features that normally sit in center row on desktop, shown next to utility buttons on mobile */}
                <div className="flex md:hidden items-center gap-2">
                  <button
                    onClick={toggleCaptions}
                    className={`p-2 rounded-xl border transition-all ${
                      captionsOn ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'border-white/5 bg-slate-800 hover:bg-slate-700 text-slate-400' : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600')
                    }`}
                    title="Captions"
                  >
                    <MessageSquareQuote className="w-4 h-4" />
                  </button>

                  <button
                    onClick={toggleHandRaise}
                    className={`p-2 rounded-xl border transition-all ${
                      handRaised ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600')
                    }`}
                    title="Raise Hand"
                  >
                    <Hand className="w-4 h-4" />
                  </button>

                  <button
                    onClick={toggleScreenShare}
                    className={`p-2 rounded-xl border transition-all ${
                      presenting ? 'bg-blue-600 border-blue-500 text-white' : (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600')
                    }`}
                    title="Share Screen"
                  >
                    <Monitor className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className={`p-2 rounded-xl border transition-all ${
                      showEmojiPicker ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'border-white/5 bg-slate-800 hover:bg-slate-700 text-slate-400' : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600')
                    }`}
                    title="Send emoji reaction"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Main Call controls (Mic, Cam, Hangup) */}
              <div className="flex md:order-2 items-center justify-center gap-3 w-full md:w-auto">
                <button
                  onClick={toggleMic}
                  className={`p-3 md:p-3.5 rounded-full md:rounded-2xl border transition-all flex-1 md:flex-none flex justify-center items-center ${
                    micOn ? (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-white' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700') : 'bg-rose-500/20 hover:bg-rose-500 border-rose-500/30 text-rose-400'
                  }`}
                  title={micOn ? 'Mute Microphone' : 'Unmute Microphone'}
                >
                  {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                </button>

                <button
                  onClick={toggleCam}
                  className={`p-3 md:p-3.5 rounded-full md:rounded-2xl border transition-all flex-1 md:flex-none flex justify-center items-center ${
                    camOn ? (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-white' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700') : 'bg-rose-500/20 hover:bg-rose-500 border-rose-500/30 text-rose-400'
                  }`}
                  title={camOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {camOn ? <VideoIcon className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                </button>

                {/* Desktop-only secondary buttons */}
                <button
                  onClick={toggleCaptions}
                  className={`hidden md:block p-3 rounded-2xl border transition-all ${
                    captionsOn ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'border-white/5 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-655')
                  }`}
                  title="Captions"
                >
                  <MessageSquareQuote className="w-5 h-5" />
                </button>

                <button
                  onClick={toggleHandRaise}
                  className={`hidden md:block p-3 rounded-2xl border transition-all ${
                    handRaised ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-655')
                  }`}
                  title="Raise Hand"
                >
                  <Hand className="w-5 h-5" />
                </button>

                <button
                  onClick={toggleScreenShare}
                  className={`hidden md:block p-3 rounded-2xl border transition-all ${
                    presenting ? 'bg-blue-600 border-blue-500 text-white' : (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-655')
                  }`}
                  title="Share Screen"
                >
                  <Monitor className="w-5 h-5" />
                </button>

                <button
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className={`hidden md:block p-3 rounded-2xl border transition-all ${
                    showEmojiPicker ? 'bg-purple-600 border-purple-500 text-white' : (theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-655')
                  }`}
                  title="Send emoji reaction"
                >
                  <Smile className="w-5 h-5" />
                </button>

                <button
                  onClick={() => { refreshDevices(); setShowSettings(true); }}
                  className={`p-3 md:p-3.5 rounded-full md:rounded-2xl border transition-all flex-1 md:flex-none flex justify-center items-center ${
                    theme === 'dark' ? 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-655'
                  }`}
                  title="Settings: microphone, speaker and camera"
                  aria-label="Audio and video settings"
                >
                  <Settings className="w-5 h-5" />
                </button>

                <button
                  onClick={handleLeaveCall}
                  className="p-3 md:p-3.5 rounded-full md:rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-all flex-1 md:flex-none flex items-center justify-center gap-1.5"
                  title="End Call"
                >
                  <PhoneOff className="w-5 h-5" />
                  <span className="text-xs hidden md:inline">End Call</span>
                </button>
              </div>

            </div>
          </div>

          {/* Sidebar Drawer */}
          {sidebarOpen && (
            <div className={`h-full flex-shrink-0 border-l shadow-2xl absolute inset-y-0 right-0 z-40 max-w-[90vw] md:relative md:max-w-none ${theme === 'dark' ? 'border-white/5' : 'border-slate-200'}`}>
              <button
                onClick={() => setActiveTab('none')}
                aria-label="Close panel"
                className={`md:hidden absolute top-3 right-3 z-10 p-1.5 rounded-lg ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
              >
                <X className="w-4 h-4" />
              </button>
              {activeTab === 'chat' && (
                <ChatPanel socket={socketRef.current} roomId={meetingCode} userName={myName} userId={myId} theme={theme} />
              )}
              {activeTab === 'people' && (
                <div className={`w-72 h-full p-4 border-l overflow-y-auto ${theme === 'dark' ? 'bg-slate-900 border-white/5' : 'bg-white border-slate-200'}`}>
                  <h3 className={`text-sm font-bold mb-3 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>People ({1 + peers.length})</h3>
                  <ul className="space-y-1">
                    {[{ socketId: 'local', userName: `${myName} (You)`, micOn, camOn, handRaised }, ...peers.map(p => ({ socketId: p.socketId, userName: p.userName, micOn: p.micOn !== false, camOn: p.camOn !== false, handRaised: p.handRaised }))].map(p => (
                      <li key={p.socketId} className={`flex items-center gap-3 px-2 py-2 rounded-lg ${theme === 'dark' ? 'hover:bg-slate-800' : 'hover:bg-slate-50'}`}>
                        <span className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-bold flex items-center justify-center">
                          {(p.userName || '?').trim().charAt(0).toUpperCase()}
                        </span>
                        <span className={`flex-1 min-w-0 truncate text-sm font-medium ${theme === 'dark' ? 'text-slate-200' : 'text-slate-700'}`}>{p.userName}</span>
                        {p.handRaised && <Hand className="w-4 h-4 text-amber-400" />}
                        {p.camOn ? <VideoIcon className="w-4 h-4 text-slate-400" /> : <VideoOff className="w-4 h-4 text-rose-400" />}
                        {p.micOn ? <Mic className="w-4 h-4 text-slate-400" /> : <MicOff className="w-4 h-4 text-rose-400" />}
                        <button title="Pin" aria-label={`Pin ${p.userName}`} onClick={() => setPinnedId(pinnedId === p.socketId ? null : p.socketId)} className={`p-1 rounded ${pinnedId === p.socketId ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}>
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button onClick={copyMeetingLink} className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold">
                    <Clipboard className="w-4 h-4" /> Copy invite link
                  </button>
                  <p className={`mt-4 text-[11px] leading-relaxed ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Shortcuts: Ctrl+D mute or unmute, Ctrl+E camera on or off.</p>
                </div>
              )}
              {activeTab === 'whiteboard' && (
                <div className={`w-80 h-full p-4 border-l ${theme === 'dark' ? 'bg-slate-900 border-white/5' : 'bg-white border-slate-200'}`}>
                  <Whiteboard socket={socketRef.current} roomId={meetingCode} />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ---------------- LEFT MEETING ROOM SCREEN ---------------- */}
      {roomState === 'left' && (
        <div className="flex-1 flex flex-col justify-center items-center max-w-md mx-auto text-center space-y-8 px-4">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-gradient-to-tr from-blue-600 to-purple-600 rounded-2xl text-white">
              <VideoIcon className="w-8 h-8" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className={`text-4xl font-extrabold tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>You left the meeting</h2>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Your meeting ended.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full">
            <button
              onClick={handleRejoin}
              className="py-4 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-2xl shadow-lg shadow-blue-900/25 transition-all hover:scale-105 flex flex-col items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Rejoin</span>
              <span className="text-[10px] text-blue-200 font-normal">Get back to the conversation</span>
            </button>

            <button
              onClick={() => navigateTo('dashboard')}
              className={`py-4 border text-sm font-bold rounded-2xl transition-all flex flex-col items-center justify-center gap-2 ${
                theme === 'dark' ? 'border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300' : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700 shadow-sm'
              }`}
            >
              <Home className="w-5 h-5" />
              <span>Return to home</span>
              <span className={`text-[10px] font-normal ${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>Go to your dashboard</span>
            </button>
          </div>

          <div className={`pt-6 border-t w-full flex items-center justify-center gap-6 text-xs font-semibold ${theme === 'dark' ? 'border-white/5 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
            <button onClick={() => notify('Thank you for your feedback!', 'success')} className="hover:underline flex items-center gap-1.5">
              <Smile className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>Give feedback</span>
            </button>
            <span className={theme === 'dark' ? 'text-slate-850' : 'text-slate-300'}>|</span>
            <button onClick={handleRejoin} className="hover:underline flex items-center gap-1.5">
              <VideoIcon className="w-4 h-4 text-blue-400" />
              <span>Check audio and video</span>
            </button>
          </div>

          <div className="pt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>Secure end-to-end communication</span>
          </div>
        </div>
      )}

      {/* ---------------- AUDIO & VIDEO DIAGNOSTICS TEST MODAL ---------------- */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className={`p-6 rounded-3xl border w-full max-w-md text-left space-y-6 shadow-2xl ${
            theme === 'dark' ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Audio & Video Test</h3>
              <button
                onClick={() => {
                  stopVolumeAnalysis();
                  setShowTestModal(false);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <span className="text-xl font-bold">&times;</span>
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Verify your devices are working correctly before joining the conversation.
            </p>

            {/* Video Feed Check */}
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-white/5">
              {camOn && localStreamRef.current ? (
                <video
                  ref={(el) => {
                    if (el && localStreamRef.current && el.srcObject !== localStreamRef.current) el.srcObject = localStreamRef.current;
                  }}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 font-semibold">
                  Camera is turned off
                </div>
              )}
            </div>

            {/* Audio Microphone Volume Indicator */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span>Microphone Volume Level</span>
                <span className="text-purple-400">{micVolume}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-950 border border-white/5 overflow-hidden">
                <div
                  style={{ width: `${micVolume}%` }}
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-600 transition-all duration-75"
                />
              </div>
              <p className="text-[10px] text-slate-500">Speak into your microphone to verify the volume meter jumps.</p>
            </div>

            {/* Speaker Sound Check */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="text-xs font-bold">Speaker Sound Check</h4>
                  <p className="text-[10px] text-slate-500">Play a test sound to verify your speakers work.</p>
                </div>
                <button
                  onClick={playTestSound}
                  className="bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Play Sound</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-white/5">
              <DeviceSettings devices={devices} prefs={devicePrefs} inUse={devicesInUse} speakerSupported={speakerSupported} onChange={changeDevice} theme={theme} />
            </div>

            <button
              onClick={() => {
                stopVolumeAnalysis();
                setShowTestModal(false);
              }}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ---------------- IN-CALL DEVICE SETTINGS ---------------- */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn" onClick={() => setShowSettings(false)}>
          <div
            role="dialog"
            aria-label="Audio and video settings"
            onClick={e => e.stopPropagation()}
            className={`p-6 rounded-3xl border w-full max-w-md text-left space-y-5 shadow-2xl ${
              theme === 'dark' ? 'bg-slate-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Settings</h3>
              <button onClick={() => setShowSettings(false)} aria-label="Close settings" className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <DeviceSettings devices={devices} prefs={devicePrefs} inUse={devicesInUse} speakerSupported={speakerSupported} onChange={changeDevice} theme={theme} />
            <div className="flex gap-2">
              <button onClick={playTestSound} className="flex-1 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 border-purple-500/40 text-purple-400 hover:bg-purple-500/10">
                <Play className="w-3.5 h-3.5" /> Test speaker
              </button>
              <button onClick={() => setShowSettings(false)} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl">
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
