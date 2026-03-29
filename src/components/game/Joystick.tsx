import React, { useRef, useCallback, useEffect, useState } from 'react';

interface JoystickProps {
  onMove: (dx: number, dy: number) => void;
  disabled?: boolean;
}

const RADIUS = 50;

const Joystick: React.FC<JoystickProps> = ({ onMove, disabled }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const handleMove = useCallback((clientX: number, clientY: number) => {
    if (disabled || !baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / RADIUS, dy / RADIUS);
  }, [onMove, disabled]);

  const handleEnd = useCallback(() => {
    setKnob({ x: 0, y: 0 });
    setActive(false);
    onMove(0, 0);
  }, [onMove]);

  useEffect(() => {
    const el = baseRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      setActive(true);
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    const onTouchMoveList = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    const onTouchEndList = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      handleEnd();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMoveList, { passive: false });
    el.addEventListener('touchend', onTouchEndList, { passive: false });
    el.addEventListener('touchcancel', handleEnd);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMoveList);
      el.removeEventListener('touchend', onTouchEndList);
      el.removeEventListener('touchcancel', handleEnd);
    };
  }, [handleMove, handleEnd]);

  return (
    <div
      ref={baseRef}
      className="fixed z-50 rounded-full touch-none select-none"
      style={{
        bottom: 30,
        right: 30,
        width: RADIUS * 2 + 20,
        height: RADIUS * 2 + 20,
        background: 'hsl(230,30%,10%,0.7)',
        border: '2px solid hsl(190,100%,50%,0.4)',
        boxShadow: '0 0 20px hsl(190,100%,50%,0.2)',
      }}
    >
      {/* Knob */}
      <div
        className="absolute rounded-full"
        style={{
          width: 44,
          height: 44,
          left: '50%',
          top: '50%',
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          background: 'linear-gradient(135deg, hsl(190,100%,50%), hsl(270,80%,60%))',
          boxShadow: active
            ? '0 0 15px hsl(190,100%,50%,0.8), 0 0 30px hsl(190,100%,50%,0.4)'
            : '0 0 10px hsl(190,100%,50%,0.4)',
          transition: active ? 'none' : 'transform 0.15s ease-out',
        }}
      />
    </div>
  );
};

export default Joystick;
