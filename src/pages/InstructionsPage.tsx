import { useNavigate } from 'react-router-dom';
import { Gamepad2, Eye, CheckCircle, Target } from 'lucide-react';
import { useMemo } from 'react';

const sections = [
  {
    icon: Gamepad2,
    title: 'MOVEMENT',
    items: ['Arrow keys / WASD (desktop)', 'Virtual joystick (mobile)'],
  },
  {
    icon: Eye,
    title: 'INTERACTION',
    items: ['Move near a building', 'Tap the VIEW button that appears'],
  },
  {
    icon: CheckCircle,
    title: 'PROGRESSION',
    items: ['Click MARK AS VIEWED for each event', 'Use NEXT EVENT to auto-navigate'],
  },
  {
    icon: Target,
    title: 'GOAL',
    items: ['Visit all 8 event buildings', 'Reach the final portal to complete'],
  },
];

const InstructionsPage = () => {
  const navigate = useNavigate();

  const particles = useMemo(() =>
    Array.from({ length: 15 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 2 + 1,
      delay: Math.random() * 5,
      duration: Math.random() * 4 + 4,
      color: i % 3 === 0 ? 'hsl(190,100%,60%)' : i % 3 === 1 ? 'hsl(270,80%,65%)' : 'hsl(0,0%,80%)',
    })), []);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-10 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, hsl(230,25%,3%) 0%, hsl(225,40%,8%) 100%)' }}>
      
      {/* Neon grid background */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: `
          linear-gradient(hsl(190,100%,50%,0.03) 1px, transparent 1px),
          linear-gradient(90deg, hsl(190,100%,50%,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
      }} />

      {/* Animated scan line */}
      <div className="absolute left-0 right-0 h-[1px] pointer-events-none" style={{
        background: 'linear-gradient(90deg, transparent, hsl(190,100%,50%,0.15), transparent)',
        animation: 'grid-scan 4s linear infinite',
        top: 0,
      }} />

      {/* Glow line */}
      <div className="absolute pointer-events-none" style={{
        width: '200px',
        height: '1px',
        background: 'linear-gradient(90deg, transparent, hsl(270,80%,60%,0.4), transparent)',
        animation: 'glow-line 8s linear infinite',
        top: '30%',
      }} />

      {/* Floating particles */}
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full pointer-events-none" style={{
          left: `${p.left}%`,
          top: `${p.top}%`,
          width: p.size,
          height: p.size,
          backgroundColor: p.color,
          boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
          animation: `star-drift ${p.duration}s ${p.delay}s ease-in-out infinite`,
        }} />
      ))}

      <h1 className="relative z-10 font-display text-2xl md:text-4xl font-bold tracking-wider text-glow-cyan mb-8"
        style={{ color: 'hsl(190,100%,70%)' }}>
        HOW TO EXPLORE AETHRYX
      </h1>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl w-full mb-10">
        {sections.map((s, i) => (
          <div key={i} className="rounded-xl p-5 animate-fade-in relative overflow-hidden"
            style={{
              background: 'rgba(10, 15, 30, 0.55)',
              backdropFilter: 'blur(12px)',
              border: '1px solid hsl(190,100%,50%,0.25)',
              boxShadow: '0 0 20px hsl(190,100%,50%,0.08), inset 0 1px 0 hsl(0,0%,100%,0.05)',
              animationDelay: `${i * 0.1}s`,
              animationFillMode: 'both',
            }}>
            {/* Gloss top reflection */}
            <div className="absolute top-0 left-0 right-0 h-[40%] pointer-events-none rounded-t-xl"
              style={{ background: 'linear-gradient(180deg, hsl(0,0%,100%,0.04), transparent)' }} />
            <div className="flex items-center gap-3 mb-3">
              <s.icon className="w-5 h-5" style={{ color: 'hsl(190,100%,50%)' }} />
              <h2 className="font-display text-sm font-bold tracking-wider"
                style={{ color: 'hsl(270,80%,70%)' }}>
                {s.title}
              </h2>
            </div>
            <ul className="space-y-1.5">
              {s.items.map((item, j) => (
                <li key={j} className="font-body text-sm" style={{ color: 'hsl(190,60%,65%)' }}>
                  • {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <button
        onClick={() => navigate('/game')}
        className="relative z-10 font-display text-base md:text-lg tracking-widest px-8 py-3.5 rounded-lg font-bold transition-all duration-300 hover:scale-105 active:scale-95"
        style={{
          background: 'linear-gradient(135deg, hsl(190,100%,45%), hsl(270,80%,55%))',
          color: 'hsl(230,25%,5%)',
          boxShadow: '0 0 20px hsl(190,100%,50%,0.5), 0 0 40px hsl(270,80%,60%,0.3)',
          animation: 'btn-pulse 2s ease-in-out infinite',
        }}
      >
        START EXPLORING
      </button>
    </div>
  );
};

export default InstructionsPage;
