import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { VideoScene } from '../data/curriculum';

interface AnimatedVideoPlayerProps {
  title: string;
  scenes: VideoScene[];
  onWatchedComplete?: () => void;
}

export const AnimatedVideoPlayer: React.FC<AnimatedVideoPlayerProps> = ({
  title,
  scenes,
  onWatchedComplete,
}) => {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(0);
  const sceneIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const speedRef = useRef(1);
  const completedSentRef = useRef(false);

  sceneIndexRef.current = sceneIndex;
  isPlayingRef.current = isPlaying;
  speedRef.current = speed;

  const currentScene = scenes[sceneIndex] ?? scenes[0];

  // Reset when title/chapter changes
  useEffect(() => {
    setSceneIndex(0);
    setProgress(0);
    progressRef.current = 0;
    setIsPlaying(false);
    completedSentRef.current = false;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [title]);

  // Speech synthesis narration when voiceEnabled & isPlaying
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (isPlaying && voiceEnabled && currentScene) {
      const utter = new SpeechSynthesisUtterance(`${currentScene.title}. ${currentScene.narration}`);
      utter.lang = 'id-ID';
      utter.rate = speed;
      window.speechSynthesis.speak(utter);
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [sceneIndex, isPlaying, voiceEnabled, currentScene, speed]);

  // Helper to draw Ruangguru-style Animated Tutor Avatar
  const drawTutorCharacter = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tSec: number,
    speaking: boolean
  ) => {
    const bob = speaking ? Math.sin(tSec * 5) * 3 : Math.sin(tSec * 2) * 1.5;
    const armWave = speaking ? Math.sin(tSec * 4) * 0.22 : 0;

    ctx.save();
    ctx.translate(x, y + bob);

    // Subtle platform spotlight
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 74, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pointer arm pointing toward whiteboard
    ctx.save();
    ctx.translate(22, 18);
    ctx.rotate(-0.45 + armWave);
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(38, -14);
    ctx.stroke();
    // Pointer stick
    ctx.strokeStyle = '#FCD34D';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, -13);
    ctx.lineTo(74, -28);
    ctx.stroke();
    ctx.restore();

    // Torso / Lab Coat (Blue Academic Blazer)
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.roundRect(-28, 6, 56, 62, 16);
    ctx.fill();
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 2;
    ctx.stroke();

    // White collar & tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(0, 26);
    ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(0, -18, 22, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -24, 23, Math.PI, Math.PI * 2);
    ctx.fill();

    // Glasses (academic tutor signature)
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -24, 11, 8);
    ctx.strokeRect(3, -24, 11, 8);
    ctx.beginPath();
    ctx.moveTo(-3, -20);
    ctx.lineTo(3, -20);
    ctx.stroke();

    // Eyes (blinking occasionally)
    const blink = Math.sin(tSec * 1.4) > 0.96;
    ctx.fillStyle = '#0F172A';
    if (blink) {
      ctx.fillRect(-11, -20, 5, 1.5);
      ctx.fillRect(6, -20, 5, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(-8.5, -20, 2, 0, Math.PI * 2);
      ctx.arc(8.5, -20, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated Mouth
    ctx.fillStyle = '#991B1B';
    if (speaking) {
      const openH = 2 + Math.abs(Math.sin(tSec * 11)) * 4;
      ctx.beginPath();
      ctx.ellipse(0, -8, 5, openH, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -10, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    // Speaking wave indicator beside head
    if (speaking) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const alpha = 0.35 + 0.5 * Math.abs(Math.sin(tSec * 6 - i * 0.8));
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
        ctx.beginPath();
        ctx.arc(28, -14, 7 + i * 6, -0.5, 0.5);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // Single stable 60fps requestAnimationFrame loop (zero teardown per frame!)
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();
    let uiSyncAccum = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const activeIdx = sceneIndexRef.current;
      const activeScene = scenes[activeIdx] ?? scenes[0];

      if (isPlayingRef.current && activeScene) {
        const dur = activeScene.durationSec || 10;
        const nextProg = progressRef.current + (dt * speedRef.current / dur) * 100;
        if (nextProg >= 100) {
          if (activeIdx < scenes.length - 1) {
            progressRef.current = 0;
            sceneIndexRef.current = activeIdx + 1;
            setSceneIndex(activeIdx + 1);
            setProgress(0);
          } else {
            progressRef.current = 100;
            isPlayingRef.current = false;
            setProgress(100);
            setIsPlaying(false);
            if (!completedSentRef.current) {
              completedSentRef.current = true;
              onWatchedComplete?.();
            }
          }
        } else {
          progressRef.current = nextProg;
          uiSyncAccum += dt;
          if (uiSyncAccum >= 0.08) {
            uiSyncAccum = 0;
            setProgress(nextProg);
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas && activeScene) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const tNorm = Math.max(0, Math.min(1, progressRef.current / 100));
          const tSec = now / 1000;

          ctx.clearRect(0, 0, w, h);

          // Classroom Studio Gradient Backdrop
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, '#0B132B');
          bg.addColorStop(1, '#1E3A8A');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Digital Whiteboard Frame (Ruangguru Explainer Board)
          const boardX = 165;
          const boardY = 22;
          const boardW = w - boardX - 24;
          const boardH = h - 44;

          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.roundRect(boardX, boardY, boardW, boardH, 16);
          ctx.fill();
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Subtle Whiteboard Grid
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
          ctx.lineWidth = 1;
          for (let gx = boardX + 36; gx < boardX + boardW; gx += 36) {
            ctx.beginPath();
            ctx.moveTo(gx, boardY + 10);
            ctx.lineTo(gx, boardY + boardH - 10);
            ctx.stroke();
          }

          // Animated Tutor Character on the Left
          drawTutorCharacter(ctx, 84, h * 0.62, tSec, isPlayingRef.current);

          // Tutor Nameplate
          ctx.fillStyle = 'rgba(30, 58, 138, 0.9)';
          ctx.beginPath();
          ctx.roundRect(22, h - 54, 124, 30, 8);
          ctx.fill();
          ctx.fillStyle = '#E0F2FE';
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Tutor IMPULSIA', 84, h - 35);
          ctx.textAlign = 'left';

          // Whiteboard Title + Equation Chalk Reveal
          ctx.fillStyle = '#7DD3FC';
          ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(`Segmen ${activeIdx + 1}/${scenes.length}: ${activeScene.title}`, boardX + 22, boardY + 30);

          // Progressive Step Box (top right of whiteboard)
          const eqAlpha = Math.min(1, tNorm * 3.5 + 0.35);
          ctx.save();
          ctx.globalAlpha = eqAlpha;
          ctx.fillStyle = 'rgba(37, 99, 235, 0.28)';
          ctx.strokeStyle = '#60A5FA';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(boardX + boardW - 275, boardY + 14, 255, 42, 10);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '600 13px "IBM Plex Mono", monospace';
          ctx.fillText(activeScene.keyEquation, boardX + boardW - 262, boardY + 40);
          ctx.restore();

          // Visual Animation Stage Inside Whiteboard
          const trackY = boardY + boardH - 64;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(boardX + 26, trackY);
          ctx.lineTo(boardX + boardW - 26, trackY);
          ctx.stroke();

          const mode = activeScene.visualMode;

          if (mode === 'momentum') {
            // Two objects comparing m*v + vector arrows
            const x1 = boardX + 46 + tNorm * (boardW - 230);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(x1, trackY - 30, 44, 30);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            ctx.fillText('Sepeda (m kecil)', x1, trackY - 38);

            // Longer vector for heavy truck
            const x2 = boardX + 46 + tNorm * (boardW - 270);
            ctx.fillStyle = '#2563EB';
            ctx.fillRect(x2, trackY - 102, 86, 48);
            ctx.fillStyle = '#BAE6FD';
            ctx.fillText('Truk (m = 4×) ⇒ p = 4× lebih besar', x2, trackY - 110);

            // Step-by-step callout on whiteboard
            if (tNorm > 0.25) {
              ctx.fillStyle = '#FCD34D';
              ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
              ctx.fillText('1) Kanan (+) dan Kiri (-) menentukan arah vektor p', boardX + 26, boardY + 62);
            }
            if (tNorm > 0.55) {
              ctx.fillStyle = '#86EFAC';
              ctx.fillText('2) Momentum besar = lebih sukar dihentikan!', boardX + 26, boardY + 82);
            }
          } else if (mode === 'impulse') {
            // Ball hitting airbag + real-time F-t graph drawn on right half of whiteboard
            const bounce = Math.abs(Math.sin(tNorm * Math.PI));
            const wallX = boardX + 340;
            const ballX = boardX + 60 + (1 - bounce) * 215;

            // Airbag pad
            const compress = tNorm > 0.35 && tNorm < 0.65 ? Math.sin(((tNorm - 0.35) / 0.3) * Math.PI) * 18 : 0;
            ctx.fillStyle = 'rgba(56, 189, 248, 0.3)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.fillRect(wallX - 30 + compress, trackY - 82, 30 - compress, 82);
            ctx.strokeRect(wallX - 30 + compress, trackY - 82, 30 - compress, 82);

            ctx.fillStyle = '#60A5FA';
            ctx.beginPath();
            ctx.arc(ballX, trackY - 22, 22, 0, Math.PI * 2);
            ctx.fill();

            // Live F-t curve box on right side
            const gx = boardX + 390;
            const gy = boardY + 75;
            const gw = boardW - 420;
            const gh = 135;
            ctx.strokeStyle = '#64748B';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(gx, gy);
            ctx.lineTo(gx, gy + gh);
            ctx.lineTo(gx + gw, gy + gh);
            ctx.stroke();

            ctx.fillStyle = '#94A3B8';
            ctx.font = '500 11px "IBM Plex Mono", monospace';
            ctx.fillText('Grafik Gaya (F) vs Waktu (t)', gx + 8, gy + 14);

            // Draw shaded triangle F-t curve progressively
            const curveProg = Math.min(1, tNorm * 1.3);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(gx + 15, gy + gh);
            if (curveProg < 0.5) {
              const px = gx + 15 + curveProg * 2 * (gw * 0.4);
              const py = gy + gh - curveProg * 2 * (gh * 0.68);
              ctx.lineTo(px, py);
              ctx.lineTo(px, gy + gh);
            } else {
              const px = gx + 15 + gw * 0.4 + (curveProg - 0.5) * 2 * (gw * 0.4);
              const py = gy + gh - (1 - (curveProg - 0.5) * 2) * (gh * 0.68);
              ctx.lineTo(gx + 15 + gw * 0.4, gy + gh - gh * 0.68);
              ctx.lineTo(px, py);
              ctx.lineTo(px, gy + gh);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FCD34D';
            ctx.fillText('Luas Kurva = Impuls (I = Δp)', gx + 12, gy + gh - 12);
          } else if (mode === 'conservation') {
            // Rocket Launch + Recoil Physics on Whiteboard
            const cx = boardX + boardW * 0.36;
            const rocketY = trackY - 40 - tNorm * 125;

            // Exhaust flame & gas particles moving down
            for (let i = 0; i < 6; i++) {
              const py = rocketY + 34 + ((tSec * 90 + i * 16) % 55);
              const px = cx + Math.sin(i * 2.1 + tSec * 10) * 8;
              ctx.fillStyle = i % 2 === 0 ? '#F59E0B' : '#38BDF8';
              ctx.beginPath();
              ctx.arc(px, py, 4.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Rocket body
            ctx.fillStyle = '#2563EB';
            ctx.beginPath();
            ctx.moveTo(cx, rocketY - 34);
            ctx.lineTo(cx + 16, rocketY + 26);
            ctx.lineTo(cx - 16, rocketY + 26);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#BAE6FD';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Momentum balance equation reveal on right side of whiteboard
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText('p_roket (+) ke atas', cx + 38, rocketY + 4);
            ctx.fillStyle = '#FCD34D';
            ctx.fillText('p_gas (-) ke bawah', cx + 38, Math.min(trackY - 12, rocketY + 54));

            if (tNorm > 0.35) {
              ctx.fillStyle = '#86EFAC';
              ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
              ctx.fillText('Gaya Internal Aksi-Reaksi: F₁₂ = -F₂₁', boardX + 26, boardY + 64);
            }
          } else {
            // Chapter 4: Collision Theory (3-stage / bounce comparison)
            const meetT = 0.42;
            const center = boardX + boardW * 0.46;
            let x1 = 0;
            let x2 = 0;
            let impactFlash = 0;

            if (tNorm < meetT) {
              const r = tNorm / meetT;
              x1 = boardX + 55 + r * (center - boardX - 80);
              x2 = boardX + boardW - 75 - r * (boardX + boardW - 75 - center - 25);
            } else {
              const r = (tNorm - meetT) / (1 - meetT);
              if (r < 0.16) impactFlash = 1 - r / 0.16;
              // Scene 0 shows e=1 rebound, Scene 1 shows bouncing ball h1->h2
              if (activeIdx === 0) {
                x1 = center - 25 - r * 145;
                x2 = center + 25 + r * 145;
              } else {
                x1 = center - 22 - r * 40;
                x2 = center + 22 + r * 40;
              }
            }

            if (activeIdx === 1) {
              // Bouncing ball height h1 -> h2 demo
              const hMax = 140;
              const phase = tNorm * 2.2;
              let yBall = trackY - 18;
              if (phase < 1) {
                yBall = trackY - 18 - (1 - phase * phase) * hMax;
              } else {
                const u = Math.min(1, (phase - 1) / 1.2);
                const h2 = hMax * 0.56;
                yBall = trackY - 18 - h2 * 4 * u * (1 - u);
              }
              const bx = boardX + 120 + tNorm * 280;
              ctx.strokeStyle = 'rgba(148,163,184,0.4)';
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.moveTo(boardX + 60, trackY - 18 - hMax);
              ctx.lineTo(boardX + boardW - 60, trackY - 18 - hMax);
              ctx.moveTo(boardX + 60, trackY - 18 - hMax * 0.56);
              ctx.lineTo(boardX + boardW - 60, trackY - 18 - hMax * 0.56);
              ctx.stroke();
              ctx.setLineDash([]);

              ctx.fillStyle = '#38BDF8';
              ctx.beginPath();
              ctx.arc(bx, yBall, 18, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#E0F2FE';
              ctx.font = '600 11px "IBM Plex Mono", monospace';
              ctx.fillText('h₁ = 100 cm', boardX + 62, trackY - 24 - hMax);
              ctx.fillText('h₂ = 56 cm  ⇒  e = √(h₂/h₁) ≈ 0.75', boardX + 210, trackY - 24 - hMax * 0.56);
            } else {
              // Collision flash & deformation
              if (impactFlash > 0) {
                ctx.strokeStyle = `rgba(251, 191, 36, ${impactFlash})`;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(center, trackY - 24, 28 + (1 - impactFlash) * 28, 0, Math.PI * 2);
                ctx.stroke();
              }

              const squashX = impactFlash > 0 ? 1 - impactFlash * 0.16 : 1;
              const squashY = impactFlash > 0 ? 1 + impactFlash * 0.14 : 1;

              ctx.save();
              ctx.translate(x1, trackY - 24);
              ctx.scale(squashX, squashY);
              ctx.fillStyle = '#38BDF8';
              ctx.beginPath();
              ctx.arc(0, 0, 24, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              ctx.save();
              ctx.translate(x2, trackY - 24);
              ctx.scale(squashX, squashY);
              ctx.fillStyle = '#F59E0B';
              ctx.beginPath();
              ctx.arc(0, 0, 24, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              ctx.fillStyle = '#FCD34D';
              ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
              ctx.fillText('e = 1 (Lenting Sempurna) · 0 < e < 1 (Sebagian) · e = 0 (Menyatu)', boardX + 26, boardY + 64);
            }
          }
        }
      }

      animId = requestAnimationFrame(drawFrame);
    };

    animId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(animId);
  }, [scenes, onWatchedComplete]);

  const jumpToScene = (idx: number) => {
    setSceneIndex(idx);
    sceneIndexRef.current = idx;
    setProgress(0);
    progressRef.current = 0;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-blue-700">Video Penjelasan Animasi Tutor</p>
          <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {([0.75, 1, 1.25] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-semibold ${
                  speed === sp ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              voiceEnabled
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {voiceEnabled ? 'Narasi Suara Aktif' : 'Aktifkan Narasi Suara'}
          </button>
        </div>
      </div>

      {/* Animated Whiteboard + Tutor Viewport */}
      <div className="relative bg-slate-950">
        <canvas ref={canvasRef} width={960} height={360} className="w-full h-72 sm:h-[340px] object-contain block mx-auto" />
        {/* Synchronized Subtitle Bar */}
        <div className="px-5 py-3 bg-slate-900/95 border-t border-slate-800 text-center">
          <p className="text-xs sm:text-sm text-sky-100 font-medium">{currentScene?.caption}</p>
        </div>
      </div>

      {/* Controls & Progress */}
      <div className="p-5 bg-slate-50 border-t border-slate-200 space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => sceneIndex > 0 && jumpToScene(sceneIndex - 1)}
            disabled={sceneIndex === 0}
            aria-label="Segmen sebelumnya"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-100"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (progress >= 100 && sceneIndex === scenes.length - 1) {
                jumpToScene(0);
              }
              setIsPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Jeda Penjelasan' : 'Putar Animasi Guru'}
          </button>

          <button
            type="button"
            onClick={() => sceneIndex < scenes.length - 1 && jumpToScene(sceneIndex + 1)}
            disabled={sceneIndex >= scenes.length - 1}
            aria-label="Segmen berikutnya"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 hover:bg-slate-100"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              jumpToScene(0);
            }}
            aria-label="Ulangi video"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <div className="flex-1 flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(progress)}
              onChange={(e) => {
                const val = Number(e.target.value);
                progressRef.current = val;
                setProgress(val);
              }}
              aria-label="Garis waktu video"
              className="w-full accent-blue-700"
            />
            <span className="font-mono text-xs text-slate-600 tabular-nums w-10 text-right">
              {Math.round(progress)}%
            </span>
          </div>
        </div>

        {/* Script / Narration Transcript */}
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs font-semibold text-slate-500 mb-1">Penjelasan Tutor</p>
          <p className="text-sm text-slate-700 leading-relaxed">{currentScene?.narration}</p>
        </div>

        {/* Segment Jump Tabs */}
        <div className="flex flex-wrap gap-2">
          {scenes.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => jumpToScene(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                idx === sceneIndex
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              {idx + 1}. {sc.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
