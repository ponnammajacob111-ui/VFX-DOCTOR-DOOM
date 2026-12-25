import { useEffect, useRef, useState, PointerEvent } from 'react';
import { Game } from './game/Game';

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<Game>();
  const [playing, setPlaying] = useState(false);
  const [fps, setFps] = useState(0);
  const [error, setError] = useState('');
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    try { game.current = new Game(canvas.current!, setFps); }
    catch { setError('This browser could not start WebGL. Try an updated Chrome.'); }
    return () => game.current?.dispose();
  }, []);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect(), max = r.width / 2;
    let x = (e.clientX - r.left - max) / max, y = (e.clientY - r.top - max) / max;
    const len = Math.max(1, Math.hypot(x, y)); x /= len; y /= len;
    game.current?.input.setStick(x, y);
    setKnob({ x: x * 40, y: y * 40 });
  };
  const release = () => { game.current?.input.setStick(0, 0); setKnob({ x: 0, y: 0 }); };

  return (
    <>
      <canvas ref={canvas} />
      {!playing ? (
        <main className="menu">
          <h1>VFX<br />Doom City</h1>
          <p>Day 1: explore the city on foot.</p>
          {error ? <p role="alert">{error}</p> :
            <button onClick={() => { setPlaying(true); game.current?.play(); }}>PLAY</button>}
        </main>
      ) : (
        <>
          <div className="fps">{fps} FPS</div>
          <div className="help">WASD or arrows to walk. Drag to look.</div>
          <div className="stick" aria-label="Movement joystick"
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
            onPointerMove={move} onLostPointerCapture={release}>
            <i style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
          </div>
        </>
      )}
    </>
  );
}
