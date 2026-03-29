import React from 'react';

interface FinalPopupProps {
  onAccept: () => void;
}

const FinalPopup: React.FC<FinalPopupProps> = ({ onAccept }) => {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: 'hsl(230,25%,3%,0.9)', backdropFilter: 'blur(10px)' }}>
      <div className="w-full max-w-md rounded-2xl p-6 relative overflow-hidden"
        style={{
          background: 'rgba(10, 15, 30, 0.6)',
          backdropFilter: 'blur(16px)',
          border: '1px solid hsl(190,100%,50%,0.4)',
          boxShadow: '0 0 60px hsl(190,100%,50%,0.2), 0 0 100px hsl(270,80%,60%,0.15), inset 0 0 30px hsl(190,100%,50%,0.05)',
          animation: 'scale-in 0.25s ease-out',
        }}>
        {/* Glass gloss */}
        <div className="absolute top-0 left-0 right-0 h-[45%] pointer-events-none rounded-t-2xl"
          style={{ background: 'linear-gradient(180deg, hsl(0,0%,100%,0.06), transparent)' }} />
        <div className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{ boxShadow: 'inset 0 0 20px hsl(270,80%,60%,0.08)' }} />

        <h2 className="font-display text-xl font-bold tracking-wider mb-4 text-glow-cyan text-center relative z-10"
          style={{ color: 'hsl(190,100%,70%)' }}>
          🎉 Final Instructions
        </h2>
        <div className="space-y-3 mb-6 font-body text-sm relative z-10" style={{ color: 'hsl(190,40%,70%)' }}>
          <p>Congratulations! You have explored all 8 events of <strong style={{ color: 'hsl(190,100%,70%)' }}>AETHRYX 2K26</strong>.</p>
          <p>Please review the following before proceeding:</p>
          <ul className="space-y-1 pl-3">
            <li>▸ Carry your college ID at all times</li>
            <li>▸ Report to respective venues 15 minutes early</li>
            <li>▸ Follow the code of conduct</li>
            <li>▸ Have fun and network with fellow innovators!</li>
          </ul>
          <p style={{ color: 'hsl(270,80%,70%)' }}>
            A portal will appear — step into it to register for the events.
          </p>
        </div>
        <button onClick={onAccept}
          className="w-full font-display text-sm tracking-wider py-3.5 rounded-lg font-bold transition-all hover:scale-[1.02] active:scale-95 relative z-10"
          style={{
            background: 'linear-gradient(135deg, hsl(190,100%,45%), hsl(270,80%,55%))',
            color: 'hsl(230,25%,5%)',
            animation: 'btn-pulse 2s ease-in-out infinite',
          }}>
          ACCEPT & PROCEED
        </button>
      </div>
    </div>
  );
};

export default FinalPopup;
