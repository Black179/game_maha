import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';

const WelcomePage = () => {
  const navigate = useNavigate();

  const stars = useMemo(() =>
    Array.from({ length: 60 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 2.5 + 1,
      delay: Math.random() * 6,
      duration: Math.random() * 4 + 3,
      color: i % 4 === 0 ? 'hsl(190,100%,70%)' : i % 4 === 1 ? 'hsl(270,80%,70%)' : i % 4 === 2 ? 'hsl(320,80%,65%)' : 'hsl(0,0%,90%)',
    })), []);

  const particles = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 4 + 2,
      delay: Math.random() * 8,
      duration: Math.random() * 6 + 6,
      color: i % 3 === 0 ? 'hsl(190,100%,50%)' : i % 3 === 1 ? 'hsl(270,80%,60%)' : 'hsl(320,80%,55%)',
    })), []);

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
      style={{ background: 'linear-gradient(180deg, hsl(230,25%,3%) 0%, hsl(225,40%,8%) 40%, hsl(220,50%,12%) 100%)' }}>
      
      {/* Star particles */}
      {stars.map(s => (
        <div key={`star-${s.id}`} className="absolute rounded-full pointer-events-none"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            backgroundColor: s.color,
            boxShadow: `0 0 ${s.size * 2}px ${s.color}`,
            animation: `star-drift ${s.duration}s ${s.delay}s ease-in-out infinite`,
          }}
        />
      ))}

      {/* Rising particles */}
      {particles.map(p => (
        <div key={`p-${p.id}`} className="absolute rounded-full pointer-events-none"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animation: `particle-rise ${p.duration}s ${p.delay}s linear infinite`,
            opacity: 0,
          }}
        />
      ))}

      {/* Radial glow */}
      <div className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, hsl(190,100%,50%,0.08) 0%, transparent 70%)',
          top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 text-center px-6 animate-fade-in">
        <h1 className="font-display text-5xl md:text-7xl font-black tracking-wider text-glow-cyan mb-4"
          style={{ color: 'hsl(190,100%,70%)' }}>
          AETHRYX 2K26
        </h1>
        <p className="font-display text-sm md:text-base tracking-[0.3em] uppercase mb-2"
          style={{ color: 'hsl(270,80%,70%)' }}>
          Technical Symposium • Explore the Neon City
        </p>
        <p className="font-body text-lg md:text-xl mb-12"
          style={{ color: 'hsl(190,60%,60%)' }}>
          Welcome to the Future of Innovation
        </p>

        <button
          onClick={() => navigate('/instructions')}
          className="relative font-display text-lg md:text-xl tracking-widest px-10 py-4 rounded-lg font-bold transition-all duration-300 hover:scale-105 active:scale-95"
          style={{
            background: 'linear-gradient(135deg, hsl(190,100%,45%), hsl(270,80%,55%))',
            color: 'hsl(230,25%,5%)',
            boxShadow: '0 0 20px hsl(190,100%,50%,0.5), 0 0 50px hsl(270,80%,60%,0.3), inset 0 1px 0 hsl(0,0%,100%,0.2)',
            animation: 'btn-pulse 2s ease-in-out infinite',
          }}
        >
          ENTER CITY
        </button>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to top, hsl(230,25%,3%), transparent)' }}
      />
    </div>
  );
};

export default WelcomePage;
