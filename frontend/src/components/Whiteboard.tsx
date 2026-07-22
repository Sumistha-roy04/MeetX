import React, { useRef, useState, useEffect } from 'react';
import { Socket } from 'socket.io-client';
import { Square, Circle, Minus, Edit3, Trash2, Undo, Redo, Download, Play } from 'lucide-react';

interface WhiteboardProps {
  socket: Socket | null;
  roomId: string;
}

export default function Whiteboard({ socket, roomId }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pen' | 'line' | 'rect' | 'circle'>('pen');
  const [color, setColor] = useState('#8b5cf6');
  const [thickness, setThickness] = useState(3);
  const [drawing, setDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions
    canvas.width = canvas.parentElement?.clientWidth || 800;
    canvas.height = canvas.parentElement?.clientHeight || 500;

    // Reset background to dark transparent
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Socket listeners for collaborative drawing
    if (socket) {
      socket.on('draw', ({ x1, y1, x2, y2, color, thickness, tool, isDrawEnd }) => {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (tool === 'pen') {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        } else if (isDrawEnd) {
          // If shape finished drawing, draw shape on final state
          ctx.beginPath();
          if (tool === 'line') {
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
          } else if (tool === 'rect') {
            ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
          } else if (tool === 'circle') {
            const radius = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
            ctx.arc(x1, y1, radius, 0, 2 * Math.PI);
          }
          ctx.stroke();
          saveState();
        }
      });

      socket.on('clear-board', () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setUndoStack([]);
        setRedoStack([]);
      });
    }

    return () => {
      if (socket) {
        socket.off('draw');
        socket.off('clear-board');
      }
    };
  }, [socket]);

  const saveState = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const dataUrl = canvas.toDataURL();
      setUndoStack(prev => [...prev, dataUrl]);
      setRedoStack([]); // Clear redo
    }
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDrawing(true);
    setStartPos({ x, y });

    const ctx = canvas.getContext('2d');
    if (ctx && tool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;

    if (tool === 'pen') {
      ctx.lineTo(x, y);
      ctx.stroke();

      // Emit drawing stream to peers
      socket?.emit('draw', {
        x1: startPos.x,
        y1: startPos.y,
        x2: x,
        y2: y,
        color,
        thickness,
        tool: 'pen'
      });
      setStartPos({ x, y });
    }
  };

  const endDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    setDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;

    if (tool !== 'pen') {
      ctx.beginPath();
      if (tool === 'line') {
        ctx.moveTo(startPos.x, startPos.y);
        ctx.lineTo(x, y);
      } else if (tool === 'rect') {
        ctx.strokeRect(startPos.x, startPos.y, x - startPos.x, y - startPos.y);
      } else if (tool === 'circle') {
        const radius = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2));
        ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI);
      }
      ctx.stroke();

      // Emit final shape drawn
      socket?.emit('draw', {
        x1: startPos.x,
        y1: startPos.y,
        x2: x,
        y2: y,
        color,
        thickness,
        tool,
        isDrawEnd: true
      });
    }

    saveState();
  };

  const clearBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      socket?.emit('clear-board');
      setUndoStack([]);
      setRedoStack([]);
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previous = undoStack[undoStack.length - 2];
    setRedoStack(prev => [...prev, undoStack[undoStack.length - 1]]);
    setUndoStack(prev => prev.slice(0, -1));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (previous) {
      const img = new Image();
      img.src = previous;
      img.onload = () => {
        ctx.drawImage(img, 0, 0);
      };
    }
  };

  const downloadBoard = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const link = document.createElement('a');
      link.download = 'meetx-whiteboard.png';
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-900 border border-white/5 rounded-2xl overflow-hidden relative">
      {/* Tool Palette Panel */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-950/60 border-b border-white/5 z-10">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTool('pen')}
            className={`p-2 rounded-lg transition-all ${tool === 'pen' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'}`}
            title="Pen Tool"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTool('line')}
            className={`p-2 rounded-lg transition-all ${tool === 'line' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'}`}
            title="Line Tool"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTool('rect')}
            className={`p-2 rounded-lg transition-all ${tool === 'rect' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'}`}
            title="Rectangle"
          >
            <Square className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTool('circle')}
            className={`p-2 rounded-lg transition-all ${tool === 'circle' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:bg-slate-800'}`}
            title="Circle"
          >
            <Circle className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-7 h-7 rounded cursor-pointer border-none bg-transparent"
            title="Color Picker"
          />
          <input
            type="range"
            min="1"
            max="12"
            value={thickness}
            onChange={(e) => setThickness(Number(e.target.value))}
            className="w-16 accent-purple-600 h-1.5 rounded-full"
            title="Thickness"
          />
        </div>

        <div className="flex items-center gap-1">
          <button onClick={handleUndo} className="p-2 rounded-lg text-slate-400 hover:bg-slate-800" title="Undo">
            <Undo className="w-4 h-4" />
          </button>
          <button onClick={clearBoard} className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10" title="Clear Canvas">
            <Trash2 className="w-4 h-4" />
          </button>
          <button onClick={downloadBoard} className="p-2 rounded-lg text-slate-400 hover:bg-slate-800" title="Download Image">
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 relative bg-slate-950/20">
        <canvas
          ref={canvasRef}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={() => setDrawing(false)}
          className="absolute inset-0 cursor-crosshair w-full h-full"
        />
      </div>
    </div>
  );
}
