import React, { useState, useEffect, useRef } from 'react';
import { Page, UserSession } from '../App';
import { Socket, io } from 'socket.io-client';
import {
  Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, MessageSquare,
  Edit, HelpCircle, Monitor, Users, Smile, Hand, Play, RotateCcw, Home, MessageSquareQuote, CheckCircle, ShieldCheck, ArrowLeft
} from 'lucide-react';
import ChatPanel from '../components/ChatPanel';
import Whiteboard from '../components/Whiteboard';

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

function RemoteVideo({ stream, className }: { stream: MediaStream; className?: string }) {
  const setVideoRef = (el: HTMLVideoElement | null) => {
    if (el && stream) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      el.play().catch(err => {
        console.warn("Autoplay failed, user gesture required or track loading:", err);
      });
    }
  };

  return (
    <video
      ref={setVideoRef}
      autoPlay
      playsInline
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
  const [presenting, setPresenting] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [activeTab, setActiveTab] = useState<'none' | 'chat' | 'whiteboard'>('none');
  const [peers, setPeers] = useState<{ socketId: string; userId: string; userName: string; handRaised: boolean; stream?: MediaStream }[]>([]);
  
  // Audio/Video elements
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const pcsRef = useRef<{ [socketId: string]: RTCPeerConnection }>({});
  const candidatesQueueRef = useRef<{ [socketId: string]: RTCIceCandidateInit[] }>({});
  const remoteStreamsRef = useRef<{ [socketId: string]: MediaStream }>({});
  const screenStreamRef = useRef<MediaStream | null>(null);

  // Captions Speech Recognition
  const [captionsOn, setCaptionsOn] = useState(false);
  const [activeCaptions, setActiveCaptions] = useState<{ userName: string; text: string }[]>([]);
  const recognitionRef = useRef<any>(null);
  const captionsOnRef = useRef(false);

  const setLocalVideoRef = (el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStreamRef.current) {
      el.srcObject = localStreamRef.current;
    }
  };

  // Participant details
  const myName = user?.name || guestName || 'Guest Participant';
  const myId = user?.id || 'guest_' + Math.random().toString(36).substr(2, 5);

  // Initialize preview stream on load/rejoin
  useEffect(() => {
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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: camOn,
        audio: micOn
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      return stream;
    } catch (err) {
      console.warn('Media devices error:', err);
      return null;
    }
  };

  const stopMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
  };

  const createPeerConnection = (peerSocketId: string, userName: string, isInitiator: boolean, socket: any) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' },
        // Public TURN relay servers to bypass firewalls and symmetric NATs (mobile/public networks)
        {
          urls: [
            'turn:openrelay.metered.ca:80',
            'turn:openrelay.metered.ca:443',
            'turn:openrelay.metered.ca:443?transport=tcp',
            'turns:openrelay.metered.ca:443',
            'turns:openrelay.metered.ca:443?transport=tcp'
          ],
          username: 'openrelayproject',
          credential: 'openrelayproject'
        },
        {
          urls: [
            'turn:turn.anyfirewall.com:3478?transport=udp',
            'turn:turn.anyfirewall.com:3478?transport=tcp',
            'turns:turn.anyfirewall.com:443?transport=tcp',
            'turns:turn.anyfirewall.com:443'
          ],
          username: 'anyfirewall',
          credential: 'anyfirewall'
        }
      ]
    });

    pcsRef.current[peerSocketId] = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.oniceconnectionstatechange = () => {
      console.log(`[WebRTC] ICE connection state for ${userName}:`, pc.iceConnectionState);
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
      // Retrieve or initialize the single persistent MediaStream instance for this peer
      if (!remoteStreamsRef.current[peerSocketId]) {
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
    if (isGuest && !guestName.trim()) {
      notify('Please enter a display name to join', 'warn');
      return;
    }

    // Ensure media stream is fully initialized before joining the socket room
    const stream = await initMedia();
    if (!stream) {
      notify('Failed to access camera or microphone', 'warn');
      return;
    }

    setRoomState('active');
    notify(`Joined meeting room: ${meetingCode}`, 'success');

    const socket = io('https://meetx-backend-k5px.onrender.com');
    socketRef.current = socket;

    socket.emit('join-room', {
      roomId: meetingCode,
      userId: myId,
      userName: myName
    });

    socket.on('all-users', (users: any) => {
      setPeers(users.map((u: any) => ({ ...u, handRaised: false })));
      users.forEach((user: any) => {
        createPeerConnection(user.socketId, user.userName, true, socket);
      });
    });

    socket.on('user-connected', ({ socketId, userId, userName }) => {
      setPeers(prev => [...prev, { socketId, userId, userName, handRaised: false }]);
      notify(`${userName} joined the meeting`, 'info');
    });

    socket.on('user-joined', ({ signal, callerId, callerName }) => {
      const pc = createPeerConnection(callerId, callerName, false, socket);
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
      setPeers(prev => {
        const user = prev.find(p => p.socketId === socketId);
        if (user) {
          notify(`${user.userName} left the meeting`, 'info');
        }
        return prev.filter(p => p.socketId !== socketId);
      });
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

  const sidebarOpen = activeTab !== 'none';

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

                {/* Display Name Input for Guests */}
                {!user && (
                  <div className="space-y-2">
                    <label className={`text-[10px] font-bold uppercase tracking-wider ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>Your Name</label>
                    <input
                      type="text"
                      placeholder="Enter guest name"
                      value={guestName}
                      onChange={(e) => { setGuestName(e.target.value); setIsGuest(true); }}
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
                  <button onClick={() => notify('Testing mic audio loop...', 'success')} className={`text-[10px] font-bold hover:underline ${theme === 'dark' ? 'text-purple-400' : 'text-purple-650'}`}>
                    Check audio
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- ACTIVE ROOM / CALL GRID SCREEN ---------------- */}
      {roomState === 'active' && (
        <div className="flex-1 flex overflow-hidden">
          {/* Main call grid space */}
          <div className="flex-1 flex flex-col justify-between p-4 relative overflow-hidden">
            {/* Header / Room label */}
            <div className="absolute top-4 left-4 z-10 flex items-center gap-2.5">
              <span className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold backdrop-blur-md ${
                theme === 'dark' ? 'bg-black/50 border-white/5 text-slate-300' : 'bg-white/80 border-slate-200 text-slate-700 shadow-sm'
              }`}>
                Weekly Sync • Q4 Strategy
              </span>
            </div>

            {/* Video Grid */}
            <div className="flex-1 flex items-center justify-center max-w-6xl mx-auto w-full my-2 sm:my-6 md:my-12 overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4 w-full">
                
                {/* Peer 4: Local camera (You) */}
                <div className={`relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border group shadow-lg transition-all ${handRaised ? 'speaking-indicator' : 'border-white/5'}`}>
                  {camOn ? (
                    <video
                      ref={setLocalVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`absolute inset-0 w-full h-full object-cover ${presenting ? '' : 'scale-x-[-1]'}`}
                    />
                  ) : (
                    <div className="absolute inset-0 bg-slate-950 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-purple-600/10 text-purple-400 flex items-center justify-center font-bold text-xl">
                        {myName.slice(0, 2).toUpperCase()}
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 bg-black/60 px-2.5 py-1 rounded-lg text-[10px] text-white flex items-center gap-1.5 backdrop-blur-sm">
                    <span>{myName} (You)</span>
                    {micOn ? <Mic className="w-3 h-3 text-purple-400" /> : <MicOff className="w-3 h-3 text-rose-400" />}
                  </div>
                  {handRaised && (
                    <div className="absolute top-3 right-3 bg-purple-600 p-1.5 rounded-lg text-white">
                      <Hand className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {/* Dynamically mapped remote peers */}
                {peers.map((peer) => (
                  <div
                    key={peer.socketId}
                    className={`relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border group shadow-lg transition-all ${
                      peer.handRaised ? 'speaking-indicator' : 'border-white/5'
                    }`}
                  >
                    {peer.stream ? (
                      <RemoteVideo
                        stream={peer.stream}
                        className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center text-slate-500">
                        <div className="text-center space-y-2">
                          <div className="w-16 h-16 rounded-full bg-blue-600/10 text-blue-400 flex items-center justify-center font-bold text-xl mx-auto uppercase">
                            {peer.userName.slice(0, 2)}
                          </div>
                          <p className="text-xs text-slate-400 font-semibold">{peer.userName}</p>
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-3 left-3 bg-black/60 px-2.5 py-1 rounded-lg text-[10px] text-white flex items-center gap-1.5 backdrop-blur-sm">
                      <span>{peer.userName}</span>
                      <Mic className="w-3 h-3 text-slate-400" />
                    </div>
                    {peer.handRaised && (
                      <div className="absolute top-3 right-3 bg-purple-600 p-1.5 rounded-lg text-white">
                        <Hand className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                ))}

                {/* Peer 5: Screen share presentation template */}
                {presenting && (
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-blue-500/30 group shadow-lg col-span-1 sm:col-span-2">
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
                  </div>
                )}
              </div>
            </div>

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
            <div className={`flex flex-col md:flex-row items-center justify-between p-3 md:p-4 rounded-2xl md:rounded-3xl border max-w-4xl mx-auto w-full backdrop-blur-md gap-3 md:gap-0 ${
              theme === 'dark' ? 'bg-slate-900/80 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-lg'
            }`}>
              {/* Left room details */}
              <div className={`hidden md:flex text-xs font-semibold items-center gap-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span className={theme === 'dark' ? 'text-slate-700' : 'text-slate-300'}>|</span>
                <span>{meetingCode}</span>
              </div>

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
            <div className={`h-full flex-shrink-0 animate-float border-l shadow-2xl relative ${theme === 'dark' ? 'border-white/5' : 'border-slate-200'}`}>
              {activeTab === 'chat' && (
                <ChatPanel socket={socketRef.current} roomId={meetingCode} userName={myName} userId={myId} theme={theme} />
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

    </div>
  );
}
