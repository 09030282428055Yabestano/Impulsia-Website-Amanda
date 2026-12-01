import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

interface ConceptAnimationCardProps {
  chapterId: number;
  subModuleId: string;
}

export const ConceptAnimationCard: React.FC<ConceptAnimationCardProps> = ({
  chapterId,
  subModuleId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [param, setParam] = useState<number>(chapterId === 4 ? 0.75 : chapterId === 2 ? 0.6 : 3);
  const timeRef = useRef(0);

  useEffect(() => {
    timeRef.current = 0;
    setPlaying(true);
    setParam(chapterId === 4 ? 0.75 : chapterId === 2 ? 0.6 : 3);
  }, [chapterId, subModuleId]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing) {
        timeRef.current += dt;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const t = timeRef.current;

          ctx.clearRect(0, 0, w, h);
          const bg = ctx.createLinearGradient(0, 0, w, h);
          bg.addColorStop(0, '#0F172A');
          bg.addColorStop(1, '#1E3A8A');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Grid lines
          ctx.strokeStyle = 'rgba(148,163,184,0.12)';
          ctx.lineWidth = 1;
          for (let x = 28; x < w; x += 28) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
            ctx.stroke();
          }

          if (chapterId === 1) {
            // Animated vector momentum visual: p = m * v
            const floorY = h - 38;
            ctx.strokeStyle = '#60A5FA';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(20, floorY);
            ctx.lineTo(w - 20, floorY);
            ctx.stroke();

            const mass = Math.max(1, param);
            const cycle = (t * 0.45) % 1;
            const cartX = 40 + cycle * (w - 150);
            const boxW = 36 + mass * 7;
            const boxH = 26 + mass * 4;

            ctx.fillStyle = '#2563EB';
            ctx.fillRect(cartX, floorY - boxH, boxW, boxH);
            ctx.strokeStyle = '#93C5FD';
            ctx.lineWidth = 2;
            ctx.strokeRect(cartX, floorY - boxH, boxW, boxH);

            // Momentum vector arrow proportional to mass
            const arrowLen = 28 + mass * 16;
            const ay = floorY - boxH / 2;
            ctx.strokeStyle = '#38BDF8';
            ctx.fillStyle = '#38BDF8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cartX + boxW + 4, ay);
            ctx.lineTo(cartX + boxW + arrowLen, ay);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cartX + boxW + arrowLen, ay);
            ctx.lineTo(cartX + boxW + arrowLen - 8, ay - 5);
            ctx.lineTo(cartX + boxW + arrowLen - 8, ay + 5);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText(`m = ${mass.toFixed(1)} kg · v = +4 m/s`, 20, 26);
            ctx.fillStyle = '#7DD3FC';
            ctx.fillText(`p = ${(mass * 4).toFixed(1)} kg·m/s (arah +)`, 20, 44);
          } else if (chapterId === 2) {
            // Animated impulse cushion visual: bigger dt -> lower peak F
            const cushion = Math.max(0.2, Math.min(1, param));
            const wallX = w - 58;
            const floorY = h - 34;
            const cycle = (t * 0.5) % 1;
            const impactStart = 0.55;
            const cushionW = 12 + cushion * 36;

            ctx.fillStyle = '#475569';
            ctx.fillRect(wallX, 34, 18, floorY - 34);

            // Deformable airbag / pad
            let compress = 0;
            let ballX = 48 + (cycle / impactStart) * (wallX - cushionW - 72);
            if (cycle >= impactStart) {
              const local = (cycle - impactStart) / (1 - impactStart);
              compress = Math.sin(local * Math.PI) * cushionW * 0.65;
              ballX = wallX - cushionW + compress - 22;
            }

            ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.fillRect(wallX - cushionW + compress, floorY - 76, cushionW - compress, 76);
            ctx.strokeRect(wallX - cushionW + compress, floorY - 76, cushionW - compress, 76);

            ctx.fillStyle = '#60A5FA';
            ctx.beginPath();
            ctx.arc(ballX, floorY - 22, 22, 0, Math.PI * 2);
            ctx.fill();

            const dtMs = Math.round(15 + cushion * 120);
            const forceVal = Math.round(4800 / dtMs);
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText(`Selang Kontak Δt = ${dtMs} ms`, 20, 26);
            ctx.fillStyle = forceVal > 120 ? '#FCA5A5' : '#86EFAC';
            ctx.fillText(`Gaya Rata-rata F = ${forceVal} N (I = Δp konstan)`, 20, 44);
          } else if (chapterId === 3) {
            // Animated conservation recoil: two carts pushing off center
            const floorY = h - 38;
            ctx.strokeStyle = '#60A5FA';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(20, floorY);
            ctx.lineTo(w - 20, floorY);
            ctx.stroke();

            const mRatio = Math.max(1, param); // m2 = mRatio * m1
            const cycle = (t * 0.4) % 1;
            const cx = w / 2;
            const d1 = cycle * 110;
            const d2 = (cycle * 110) / mRatio;

            // Left cart (lighter)
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(cx - 38 - d1, floorY - 34, 34, 34);
            // Right cart (heavier)
            const w2 = 34 + mRatio * 8;
            ctx.fillStyle = '#2563EB';
            ctx.fillRect(cx + 4 + d2, floorY - 40, w2, 40);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText(`m₁ = 1 kg · m₂ = ${mRatio.toFixed(1)} kg`, 20, 26);
            ctx.fillStyle = '#7DD3FC';
            ctx.fillText('Σp_awal = 0  ⇒  p₁\' + p₂\' = 0 (berlawanan arah)', 20, 44);
          } else {
            // Chapter 4: Bouncing ball restitution h2 / h1 = e^2
            const eVal = Math.max(0.1, Math.min(1, param));
            const floorY = h - 32;
            ctx.strokeStyle = '#60A5FA';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(20, floorY);
            ctx.lineTo(w - 20, floorY);
            ctx.stroke();

            const hMax = floorY - 58;
            const period = 2.4;
            const phase = t % period;
            let heightNorm = 0;
            let bounceNum = 0;
            if (phase < 1.0) {
              heightNorm = 1 - phase * phase;
              bounceNum = 0;
            } else if (phase < 1.8) {
              const u = (phase - 1.0) / 0.8;
              const peak = eVal * eVal;
              heightNorm = peak * 4 * u * (1 - u);
              bounceNum = 1;
            } else {
              const u = (phase - 1.8) / 0.6;
              const peak = Math.pow(eVal, 4);
              heightNorm = peak * 4 * u * (1 - u);
              bounceNum = 2;
            }

            const y = floorY - 16 - heightNorm * hMax;
            const x = 110 + (phase / period) * (w - 200);

            // Height reference markers
            ctx.strokeStyle = 'rgba(148,163,184,0.3)';
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(60, floorY - 16 - hMax);
            ctx.lineTo(w - 40, floorY - 16 - hMax);
            ctx.moveTo(60, floorY - 16 - hMax * eVal * eVal);
            ctx.lineTo(w - 40, floorY - 16 - hMax * eVal * eVal);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = bounceNum === 0 ? '#38BDF8' : '#2563EB';
            ctx.beginPath();
            ctx.arc(x, y, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#BAE6FD';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.fillText(`e = ${eVal.toFixed(2)}  ⇒  h₂/h₁ = ${(eVal * eVal * 100).toFixed(0)}%`, 20, 26);
            ctx.fillStyle = '#7DD3FC';
            ctx.fillText(
              eVal >= 0.98 ? 'Lenting Sempurna' : eVal <= 0.15 ? 'Hampir Tidak Lenting' : 'Lenting Sebagian',
              20,
              44
            );
          }
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [chapterId, playing, param]);

  const sliderLabel =
    chapterId === 1
      ? `Ubah Massa Benda: ${param.toFixed(1)} kg`
      : chapterId === 2
      ? `Ketebalan Bantalan (Δt): ${Math.round(param * 100)}%`
      : chapterId === 3
      ? `Rasio Massa m₂ / m₁: ${param.toFixed(1)}×`
      : `Koefisien Restitusi (e): ${param.toFixed(2)}`;

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-sky-300">Animasi Konsep Interaktif · Bab {chapterId}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            aria-label={playing ? 'Jeda animasi' : 'Putar animasi'}
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              timeRef.current = 0;
              setPlaying(true);
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            aria-label="Ulangi animasi"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <canvas ref={canvasRef} width={460} height={210} className="w-full h-48 block" />

      <div className="px-4 py-3 bg-slate-900 border-t border-slate-800">
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 mb-1">
          <span>{sliderLabel}</span>
        </div>
        <input
          type="range"
          min={chapterId === 2 || chapterId === 4 ? 0.15 : 1}
          max={chapterId === 2 || chapterId === 4 ? 1 : 5}
          step={chapterId === 2 || chapterId === 4 ? 0.05 : 0.5}
          value={param}
          onChange={(e) => setParam(Number(e.target.value))}
          className="w-full accent-sky-400"
        />
      </div>
    </div>
  );
};
