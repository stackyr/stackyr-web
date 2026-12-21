import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Type } from 'lucide-react';

/**
 * Pure-JS Retina HTML5 Canvas Digital Signature Pad (Mouse + Touch + Stylus).
 * Supports both Freehand Drawing and Stylized Typed Signature.
 * Emits PNG data URL via onChange(dataUrl | '').
 */
export function SignaturePad({
  label = 'Signature',
  value = '',
  onChange,
  defaultName = '',
  height = 140,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);
  const [mode, setMode] = useState('draw'); // 'draw' | 'type'
  const [typedName, setTypedName] = useState(defaultName);

  // Resize canvas cleanly for crisp Retina lines without losing content on initial mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#140800';

    if (value && mode === 'draw') {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.clearRect(0, 0, rect.width, rect.height);
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDraw = (e) => {
    if (mode !== 'draw') return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPtRef.current = pt;
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = '#140800';
    ctx.fill();
  };

  const moveDraw = (e) => {
    if (!drawingRef.current || mode !== 'draw') return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getPoint(e);
    const prev = lastPtRef.current || pt;

    ctx.strokeStyle = '#140800';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    const canvas = canvasRef.current;
    if (canvas && onChange) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (onChange) onChange('');
  };

  const renderTypedSignature = (text) => {
    setTypedName(text);
    const cleaned = text.trim();
    if (!cleaned) {
      if (onChange) onChange('');
      return;
    }
    const off = document.createElement('canvas');
    off.width = 600;
    off.height = 180;
    const ctx = off.getContext('2d');
    ctx.clearRect(0, 0, off.width, off.height);
    ctx.fillStyle = '#140800';
    ctx.font = 'italic 58px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleaned, off.width / 2, off.height / 2 + 4);
    if (onChange) onChange(off.toDataURL('image/png'));
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-[var(--text)]">{label}</span>
        <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[var(--bg-elev)] border border-[var(--line)]">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
              mode === 'draw'
                ? 'bg-[#ff5a00] text-[#140800] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <PenTool className="w-3 h-3" />
            <span>Draw</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('type');
              if (typedName) renderTypedSignature(typedName);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] font-medium cursor-pointer transition-colors ${
              mode === 'type'
                ? 'bg-[#ff5a00] text-[#140800] font-semibold'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Type className="w-3 h-3" />
            <span>Type</span>
          </button>
        </div>
      </div>

      {mode === 'draw' ? (
        <div className="relative rounded-2xl border border-[#e2d2be] bg-[#fffaf2] overflow-hidden touch-none">
          <canvas
            ref={canvasRef}
            onMouseDown={startDraw}
            onMouseMove={moveDraw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={moveDraw}
            onTouchEnd={endDraw}
            style={{ width: '100%', height: `${height}px`, display: 'block', cursor: 'crosshair' }}
          />
          {!value && (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-[#a8998a]">
              Draw your signature here
            </span>
          )}
          <div className="pointer-events-none absolute bottom-5 left-5 right-5 border-b border-dashed border-[#d6c3ad]" />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={typedName}
            onChange={(e) => renderTypedSignature(e.target.value)}
            placeholder="Type your full name as signature"
            className="glass-input px-4 py-2.5 text-[14px]"
          />
          <div
            className="rounded-2xl border border-[#e2d2be] bg-[#fffaf2] flex items-center justify-center px-4 text-[#140800] italic font-serif text-[28px] sm:text-[32px] overflow-hidden"
            style={{ height: `${Math.max(84, height - 30)}px` }}
          >
            {typedName.trim() || (
              <span className="not-italic font-sans text-[13px] text-[#a8998a]">
                Preview appears here
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <span className="text-[11px] text-[var(--dim)]">
          {value ? 'Signature captured' : 'Required for signed PDF'}
        </span>
        {value && (
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 text-[12px] text-rose-400 hover:underline cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
}
