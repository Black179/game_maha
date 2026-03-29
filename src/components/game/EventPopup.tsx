import React from 'react';
import { GameEvent } from '@/data/events';

interface EventPopupProps {
  event: GameEvent;
  isViewed: boolean;
  onMarkViewed: () => void;
  onNextEvent: () => void;
  onClose: () => void;
  hasNext: boolean;
}

const EventPopup: React.FC<EventPopupProps> = ({ event, isViewed, onMarkViewed, onNextEvent, onClose, hasNext }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'hsl(230,25%,3%,0.85)', backdropFilter: 'blur(10px)' }}>
      <div className="w-full max-w-md rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'rgba(10, 15, 30, 0.6)',
          backdropFilter: 'blur(16px)',
          border: '1px solid hsl(190,100%,50%,0.35)',
          boxShadow: '0 0 40px hsl(190,100%,50%,0.15), 0 0 80px hsl(270,80%,60%,0.1), inset 0 0 30px hsl(190,100%,50%,0.05)',
          animation: 'scale-in 0.25s ease-out',
        }}>
        
        {/* Glass gloss reflection */}
        <div className="absolute top-0 left-0 right-0 h-[45%] pointer-events-none rounded-t-2xl"
          style={{ background: 'linear-gradient(180deg, hsl(0,0%,100%,0.06), transparent)' }} />

        {/* Inner glow border */}
        <div className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{ boxShadow: 'inset 0 0 20px hsl(270,80%,60%,0.08)' }} />

        {/* Close */}
        <button onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full text-lg font-bold transition-all duration-200 hover:scale-110"
          style={{ color: 'hsl(190,60%,60%)', background: 'hsl(230,20%,15%,0.8)', backdropFilter: 'blur(4px)' }}>
          ×
        </button>

        {/* Title */}
        <h2 className="font-display text-xl font-bold tracking-wider mb-3 text-glow-cyan relative z-10"
          style={{ color: 'hsl(190,100%,70%)' }}>
          {event.name}
        </h2>

        {/* Description */}
        <p className="font-body text-sm mb-4 relative z-10" style={{ color: 'hsl(190,40%,70%)' }}>
          {event.description}
        </p>

        {/* Rules */}
        <div className="mb-5 rounded-lg p-3 relative z-10" style={{ background: 'hsl(230,20%,8%,0.6)', backdropFilter: 'blur(4px)' }}>
          <h3 className="font-display text-xs tracking-wider mb-2" style={{ color: 'hsl(270,80%,70%)' }}>
            RULES
          </h3>
          <ul className="space-y-1">
            {event.rules.map((rule, i) => (
              <li key={i} className="font-body text-xs" style={{ color: 'hsl(190,40%,60%)' }}>
                ▸ {rule}
              </li>
            ))}
          </ul>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 relative z-10">
          {!isViewed ? (
            <button onClick={onMarkViewed}
              className="flex-1 font-display text-xs tracking-wider py-3 rounded-lg font-bold transition-all duration-200 hover:scale-[1.03] active:scale-95"
              style={{
                background: 'linear-gradient(135deg, hsl(190,100%,45%), hsl(270,80%,55%))',
                color: 'hsl(230,25%,5%)',
                boxShadow: '0 0 15px hsl(190,100%,50%,0.4)',
                animation: 'btn-pulse 2s ease-in-out infinite',
              }}>
              MARK AS VIEWED
            </button>
          ) : (
            <div className="flex-1 font-display text-xs tracking-wider py-3 rounded-lg font-bold text-center"
              style={{ background: 'hsl(150,60%,25%,0.7)', color: 'hsl(150,80%,70%)', backdropFilter: 'blur(4px)' }}>
              ✔ VIEWED
            </div>
          )}
          {hasNext && isViewed && (
            <button onClick={onNextEvent}
              className="flex-1 font-display text-xs tracking-wider py-3 rounded-lg font-bold transition-all duration-200 hover:scale-[1.03] active:scale-95"
              style={{
                background: 'hsl(270,60%,35%,0.7)',
                color: 'hsl(270,80%,85%)',
                border: '1px solid hsl(270,80%,50%,0.4)',
                backdropFilter: 'blur(4px)',
              }}>
              NEXT EVENT →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventPopup;
