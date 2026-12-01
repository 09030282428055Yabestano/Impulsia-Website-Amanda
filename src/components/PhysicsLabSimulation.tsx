import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Pause, Play, RotateCcw, StepForward } from 'lucide-react';

interface PhysicsLabSimulationProps {
  initialPreset?: {
    m1: number;
    v1: number;
    m2: number;
    v2: number;
    elasticity: number;
    focusLabel?: string;
  };
  onExperimentRecorded?: () => void;
}

const SCENARIO_PRESETS = [
  { label: 'Lenting Sempurna (e=1)', m1: 2.0, v1: 5.0, m2: 2.0, v2: -3.0, e: 1.0 },
  { label: 'Tidak Lenting (e=0)', m1: 3.0, v1: 5.0, m2: 3.0, v2: 0.0, e: 0.0 },
  { label: 'Truk vs Mobil Kecil', m1: 6.0, v1: 4.0, m2: 1.5, v2: -2.0, e: 0.85 },
  { label: 'Lenting Sebagian (e=0.6)', m1: 2.5, v1: 5.5, m2: 4.0, v2: -1.5, e: 0.6 },
];

export const PhysicsLabSimulation: React.FC<PhysicsLabSimulationProps> = ({
  initialPreset,
  onExperimentRecorded,
}) => {
  const [labMode, setLabMode] = useState<'interactive' | 'phet'>('interactive');

  const [m1, setM1] = useState(initialPreset?.m1 ?? 2.0);
  const [v1Init, setV1Init] = useState(initialPreset?.v1 ?? 4.0);
  const [m2, setM2] = useState(initialPreset?.m2 ?? 4.0);
  const [v2Init, setV2Init] = useState(initialPreset?.v2 ?? -1.5);
  const [elasticity, setElasticity] = useState(initialPreset?.elasticity ?? 1.0);
  const [slowMotion, setSlowMotion] = useState(false);
  const [showVectors, setShowVectors] = useState(true);
  const [showCenterOfMass, setShowCenterOfMass] = useState(true);
  const [running, setRunning] = useState(false);

  // Refs synced for smooth 60fps loop without teardown
  const paramsRef = useRef({ m1, m2, elasticity, slowMotion, showVectors, showCenterOfMass });
  paramsRef.current = { m1, m2, elasticity, slowMotion, showVectors, showCenterOfMass };
  const runningRef = useRef(false);
  runningRef.current = running;

  const initEk =
    0.5 * (initialPreset?.m1 ?? 2.0) * Math.pow(initialPreset?.v1 ?? 4.0, 2) +
    0.5 * (initialPreset?.m2 ?? 4.0) * Math.pow(initialPreset?.v2 ?? -1.5, 2);

  const stateRef = useRef({
    x1: 200,
    x2: 600,
    v1: initialPreset?.v1 ?? 4.0,
    v2: initialPreset?.v2 ?? -1.5,
    ekInitial: initEk,
    collided: false,
    stuck: false,
    impactTimer: 0,
    impactX: 400,
    impulseMag: 0,
    forcePeak: 0,
    elapsed: 0,
    trail1: [] as number[],
    trail2: [] as number[],
  });

  const [telemetry, setTelemetry] = useState({
    v1: initialPreset?.v1 ?? 4.0,
    v2: initialPreset?.v2 ?? -1.5,
    p1: (initialPreset?.m1 ?? 2.0) * (initialPreset?.v1 ?? 4.0),
    p2: (initialPreset?.m2 ?? 4.0) * (initialPreset?.v2 ?? -1.5),
    pTotal:
      (initialPreset?.m1 ?? 2.0) * (initialPreset?.v1 ?? 4.0) +
      (initialPreset?.m2 ?? 4.0) * (initialPreset?.v2 ?? -1.5),
    ekInitial: initEk,
    ekTotal: initEk,
    collided: false,
    stuck: false,
    impulseMag: 0,
    forcePeak: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recordedRef = useRef(false);

  const syncTelemetry = () => {
    const st = stateRef.current;
    const { m1: cm1, m2: cm2 } = paramsRef.current;
    const ekNow = 0.5 * cm1 * st.v1 * st.v1 + 0.5 * cm2 * st.v2 * st.v2;
    setTelemetry({
      v1: st.v1,
      v2: st.v2,
      p1: cm1 * st.v1,
      p2: cm2 * st.v2,
      pTotal: cm1 * st.v1 + cm2 * st.v2,
      ekInitial: st.ekInitial,
      ekTotal: ekNow,
      collided: st.collided,
      stuck: st.stuck,
      impulseMag: st.impulseMag,
      forcePeak: st.forcePeak,
    });
  };

  const resetSim = (customV1 = v1Init, customV2 = v2Init, customM1 = m1, customM2 = m2) => {
    setRunning(false);
    runningRef.current = false;
    const ek0 = 0.5 * customM1 * customV1 * customV1 + 0.5 * customM2 * customV2 * customV2;
    stateRef.current = {
      x1: 190,
      x2: 610,
      v1: customV1,
      v2: customV2,
      ekInitial: ek0,
      collided: false,
      stuck: false,
      impactTimer: 0,
      impactX: 400,
      impulseMag: 0,
      forcePeak: 0,
      elapsed: 0,
      trail1: [],
      trail2: [],
    };
    setTelemetry({
      v1: customV1,
      v2: customV2,
      p1: customM1 * customV1,
      p2: customM2 * customV2,
      pTotal: customM1 * customV1 + customM2 * customV2,
      ekInitial: ek0,
      ekTotal: ek0,
      collided: false,
      stuck: false,
      impulseMag: 0,
      forcePeak: 0,
    });
  };

  useEffect(() => {
    if (initialPreset) {
      recordedRef.current = false;
      setM1(initialPreset.m1);
      setV1Init(initialPreset.v1);
      setM2(initialPreset.m2);
      setV2Init(initialPreset.v2);
      setElasticity(initialPreset.elasticity);
      paramsRef.current = {
        ...paramsRef.current,
        m1: initialPreset.m1,
        m2: initialPreset.m2,
        elasticity: initialPreset.elasticity,
      };
      resetSim(initialPreset.v1, initialPreset.v2, initialPreset.m1, initialPreset.m2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPreset?.m1, initialPreset?.v1, initialPreset?.m2, initialPreset?.v2, initialPreset?.elasticity]);

  const stepPhysics = (dtSec: number) => {
    const st = stateRef.current;
    const { m1: cm1, m2: cm2, elasticity: e, slowMotion: slow } = paramsRef.current;
    const r1 = 22 + Math.min(18, cm1 * 2.2);
    const r2 = 22 + Math.min(18, cm2 * 2.2);
    const pxPerMeter = 38;
    const dt = dtSec * (slow ? 0.35 : 1.0);

    st.x1 += st.v1 * pxPerMeter * dt;
    st.x2 += st.v2 * pxPerMeter * dt;
    st.elapsed += dt;

    if (st.impactTimer > 0) {
      st.impactTimer = Math.max(0, st.impactTimer - dtSec);
    }

    // Motion trails
    if (Math.round(st.elapsed * 30) !== Math.round((st.elapsed - dt) * 30)) {
      st.trail1.push(st.x1);
      st.trail2.push(st.x2);
      if (st.trail1.length > 16) st.trail1.shift();
      if (st.trail2.length > 16) st.trail2.shift();
    }

    // Track boundary handling (keeps fused body intact when stuck === true!)
    if (st.stuck) {
      if (st.x1 - r1 < 24) {
        const shift = 24 + r1 - st.x1;
        st.x1 += shift;
        st.x2 += shift;
        st.v1 = Math.abs(st.v1);
        st.v2 = Math.abs(st.v2);
      } else if (st.x2 + r2 > 796) {
        const shift = st.x2 + r2 - 796;
        st.x1 -= shift;
        st.x2 -= shift;
        st.v1 = -Math.abs(st.v1);
        st.v2 = -Math.abs(st.v2);
      }
      return;
    }

    if (st.x1 - r1 < 24) {
      st.x1 = 24 + r1;
      st.v1 = Math.abs(st.v1);
    }
    if (st.x2 + r2 > 796) {
      st.x2 = 796 - r2;
      st.v2 = -Math.abs(st.v2);
    }

    // Two-sphere collision resolution
    const dist = st.x2 - st.x1;
    if (dist <= r1 + r2 && st.v1 - st.v2 > 0.001) {
      const u1 = st.v1;
      const u2 = st.v2;
      const v1Next = (cm1 * u1 + cm2 * u2 - cm2 * e * (u1 - u2)) / (cm1 + cm2);
      const v2Next = (cm1 * u1 + cm2 * u2 + cm1 * e * (u1 - u2)) / (cm1 + cm2);

      const impulse = Math.abs(cm1 * (v1Next - u1));
      st.v1 = v1Next;
      st.v2 = v2Next;
      st.collided = true;
      st.stuck = e === 0;
      st.impactTimer = 0.42;
      st.impactX = st.x1 + r1;
      st.impulseMag = impulse;
      st.forcePeak = impulse / 0.04;

      const overlap = r1 + r2 - dist;
      st.x1 -= overlap / 2;
      st.x2 += overlap / 2;

      if (!recordedRef.current) {
        recordedRef.current = true;
        onExperimentRecorded?.();
      }
    }
  };

  useEffect(() => {
    let animId = 0;
    let last = performance.now();
    let uiTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (runningRef.current) {
        stepPhysics(dt);
        uiTimer += dt;
        if (uiTimer >= 0.06) {
          uiTimer = 0;
          syncTelemetry();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const { m1: cm1, m2: cm2, elasticity: ce, showVectors: sv, showCenterOfMass: scom } =
            paramsRef.current;
          const st = stateRef.current;
          const r1 = 22 + Math.min(18, cm1 * 2.2);
          const r2 = 22 + Math.min(18, cm2 * 2.2);

          ctx.clearRect(0, 0, w, h);

          // Laboratory stage background
          const stageGrad = ctx.createLinearGradient(0, 0, 0, h);
          stageGrad.addColorStop(0, '#0B132B');
          stageGrad.addColorStop(1, '#0F172A');
          ctx.fillStyle = stageGrad;
          ctx.fillRect(0, 0, w, h);

          // Grid lines
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
          ctx.lineWidth = 1;
          for (let x = 24; x <= w - 24; x += 38) {
            ctx.beginPath();
            ctx.moveTo(x, 16);
            ctx.lineTo(x, 224);
            ctx.stroke();
          }

          // Air track
          const trackY = 198;
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(24, trackY, w - 48, 16);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2;
          ctx.strokeRect(24, trackY, w - 48, 16);

          // Track tick labels
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          for (let x = 40; x <= w - 40; x += 76) {
            ctx.fillText(`${Math.round((x - 40) / 38)} m`, x - 8, trackY + 30);
          }

          // Motion trails
          st.trail1.forEach((tx, idx) => {
            const alpha = ((idx + 1) / st.trail1.length) * 0.25;
            ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`;
            ctx.beginPath();
            ctx.arc(tx, trackY - r1, 4, 0, Math.PI * 2);
            ctx.fill();
          });
          st.trail2.forEach((tx, idx) => {
            const alpha = ((idx + 1) / st.trail2.length) * 0.25;
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
            ctx.beginPath();
            ctx.arc(tx, trackY - r2, 4, 0, Math.PI * 2);
            ctx.fill();
          });

          // Impact squash & shockwave animation
          const impactNorm = st.impactTimer / 0.42;
          const squashX = impactNorm > 0 ? 1 - Math.sin(impactNorm * Math.PI) * 0.16 : 1;
          const squashY = impactNorm > 0 ? 1 + Math.sin(impactNorm * Math.PI) * 0.14 : 1;

          if (impactNorm > 0) {
            // Expanding collision shockwave ring
            const ringR = 14 + (1 - impactNorm) * 58;
            ctx.strokeStyle =
              ce === 1
                ? `rgba(56, 189, 248, ${impactNorm})`
                : `rgba(251, 191, 36, ${impactNorm})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(st.impactX, trackY - (r1 + r2) * 0.5, ringR, 0, Math.PI * 2);
            ctx.stroke();

            // Action-Reaction Force Pair Arrows (F12 & F21)
            const fY = trackY - Math.min(r1, r2);
            ctx.strokeStyle = '#F59E0B';
            ctx.fillStyle = '#F59E0B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(st.impactX - 6, fY);
            ctx.lineTo(st.impactX - 44, fY);
            ctx.moveTo(st.impactX + 6, fY);
            ctx.lineTo(st.impactX + 44, fY);
            ctx.stroke();

            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.fillText('F₂₁', st.impactX - 52, fY - 8);
            ctx.fillText('F₁₂', st.impactX + 30, fY - 8);
          }

          // Mechanical coupler latch if stuck together (e = 0)
          if (st.stuck) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(st.x1 + r1 - 6, trackY - 26, st.x2 - st.x1 - r1 - r2 + 12, 10);
          }

          // Helper to draw shaded metallic physics sphere
          const drawSphere = (
            cx: number,
            cy: number,
            rad: number,
            cLight: string,
            cDark: string,
            strokeCol: string,
            label: string
          ) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(squashX, squashY);
            const grad = ctx.createRadialGradient(-rad * 0.3, -rad * 0.3, rad * 0.1, 0, 0, rad);
            grad.addColorStop(0, cLight);
            grad.addColorStop(1, cDark);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, rad, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = strokeCol;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '600 12px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(label, 0, 4);
            ctx.restore();
          };

          drawSphere(st.x1, trackY - r1, r1, '#60A5FA', '#1D4ED8', '#93C5FD', 'm₁');
          drawSphere(st.x2, trackY - r2, r2, '#38BDF8', '#0369A1', '#BAE6FD', 'm₂');

          // Center of Mass Marker
          if (scom) {
            const xCom = (cm1 * st.x1 + cm2 * st.x2) / (cm1 + cm2);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(xCom - 6, trackY - 7);
            ctx.lineTo(xCom + 6, trackY + 7);
            ctx.moveTo(xCom + 6, trackY - 7);
            ctx.lineTo(xCom - 6, trackY + 7);
            ctx.stroke();
            ctx.fillStyle = '#FCD34D';
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.fillText('Pusat Massa', xCom - 30, trackY + 42);
          }

          // Momentum & Velocity Vectors
          if (sv) {
            const drawArrow = (cx: number, cy: number, val: number, color: string, label: string) => {
              const len = Math.max(-120, Math.min(120, val * 5.2));
              if (Math.abs(len) < 4) return;
              ctx.strokeStyle = color;
              ctx.fillStyle = color;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(cx, cy);
              ctx.lineTo(cx + len, cy);
              ctx.stroke();
              const dir = len > 0 ? 1 : -1;
              ctx.beginPath();
              ctx.moveTo(cx + len, cy);
              ctx.lineTo(cx + len - dir * 8, cy - 5);
              ctx.lineTo(cx + len - dir * 8, cy + 5);
              ctx.closePath();
              ctx.fill();
              ctx.font = '600 11px "IBM Plex Mono", monospace';
              ctx.fillText(label, cx - 26, cy - 10);
            };
            drawArrow(st.x1, trackY - r1 * 2 - 18, cm1 * st.v1, '#60A5FA', `p₁=${(cm1 * st.v1).toFixed(1)}`);
            drawArrow(st.x2, trackY - r2 * 2 - 18, cm2 * st.v2, '#38BDF8', `p₂=${(cm2 * st.v2).toFixed(1)}`);
          }

          // Bottom Mini-Analytics Panel Inside Canvas: F(t) Impulse Curve & Ek Conservation
          const panelTop = 250;
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(24, panelTop, w - 48, 86);
          ctx.strokeStyle = '#1E293B';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(24, panelTop, w - 48, 86);

          // Left half: Live F(t) Impulse Pulse Graph
          const gx = 42;
          const gy = panelTop + 16;
          const gw = 330;
          const gh = 56;
          ctx.strokeStyle = '#475569';
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx, gy + gh);
          ctx.lineTo(gx + gw, gy + gh);
          ctx.stroke();
          ctx.fillStyle = '#94A3B8';
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          ctx.fillText(
            st.collided
              ? `Kurva Impuls F(t) · F_puncak ≈ ${st.forcePeak.toFixed(0)} N`
              : 'Kurva Impuls F(t) — menunggu tumbukan',
            gx + 8,
            gy + 10
          );

          if (st.collided) {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(gx + 50, gy + gh);
            ctx.quadraticCurveTo(gx + 145, gy + 12, gx + 170, gy + 14);
            ctx.quadraticCurveTo(gx + 195, gy + 12, gx + 280, gy + gh);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          // Right half: Kinetic Energy Conservation vs Thermal Loss
          const bx = 420;
          const by = panelTop + 18;
          const bw = 350;
          const ekNow = 0.5 * cm1 * st.v1 * st.v1 + 0.5 * cm2 * st.v2 * st.v2;
          const ek0 = Math.max(0.01, st.ekInitial);
          const ratio = Math.min(1, ekNow / ek0);
          const lossPct = Math.max(0, Math.round((1 - ratio) * 100));

          ctx.fillStyle = '#E2E8F0';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.fillText(
            `Energi Kinetik: ${(ratio * 100).toFixed(0)}% kekal · ${lossPct}% menjadi panas/deformasi`,
            bx,
            by + 8
          );

          ctx.fillStyle = '#1E293B';
          ctx.fillRect(bx, by + 20, bw, 18);
          ctx.fillStyle = lossPct === 0 ? '#10B981' : '#3B82F6';
          ctx.fillRect(bx, by + 20, bw * ratio, 18);
          if (lossPct > 0) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.65)';
            ctx.fillRect(bx + bw * ratio, by + 20, bw * (1 - ratio), 18);
          }
          ctx.strokeStyle = '#475569';
          ctx.strokeRect(bx, by + 20, bw, 18);
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const applyScenario = (sc: (typeof SCENARIO_PRESETS)[number]) => {
    setM1(sc.m1);
    setV1Init(sc.v1);
    setM2(sc.m2);
    setV2Init(sc.v2);
    setElasticity(sc.e);
    paramsRef.current = {
      ...paramsRef.current,
      m1: sc.m1,
      m2: sc.m2,
      elasticity: sc.e,
    };
    resetSim(sc.v1, sc.v2, sc.m1, sc.m2);
  };

  const collisionCategory =
    elasticity === 1
      ? 'Lenting Sempurna (e = 1,00)'
      : elasticity === 0
      ? 'Tidak Lenting Sama Sekali (e = 0,00)'
      : `Lenting Sebagian (e = ${elasticity.toFixed(2)})`;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">
            {initialPreset?.focusLabel || 'Laboratorium Virtual Tumbukan & Momentum'}
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Simulasi Interaktif Teori Tumbukan (PhET Collision Lab)
          </h3>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setLabMode('interactive')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              labMode === 'interactive'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lab Interaktif IMPULSIA
          </button>
          <button
            type="button"
            onClick={() => setLabMode('phet')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              labMode === 'phet'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Embed Resmi PhET Colorado
          </button>
        </div>
      </div>

      {labMode === 'phet' ? (
        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-blue-50 border border-blue-200">
            <p className="text-xs text-slate-700 leading-relaxed">
              Simulasi PhET Interactive Simulations (University of Colorado Boulder). Jika pratinjau terblokir jaringan sekolah, gunakan tombol buka langsung atau tab <strong>Lab Interaktif IMPULSIA</strong>.
            </p>
            <a
              href="https://phet.colorado.edu/sims/html/collision-lab/latest/collision-lab_in.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              Buka PhET di Tab Baru
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
            <iframe
              title="PhET Collision Lab Simulation"
              src="https://phet.colorado.edu/sims/html/collision-lab/latest/collision-lab_in.html"
              className="w-full h-[520px] border-0"
              allowFullScreen
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-5 sm:p-6 space-y-5 border-b lg:border-b-0 lg:border-r border-slate-200">
            {/* Quick Scenario Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">Uji Skenario:</span>
              {SCENARIO_PRESETS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => applyScenario(sc)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-medium text-slate-700 transition-colors"
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 relative">
              <canvas ref={canvasRef} width={820} height={350} className="w-full h-auto block" />
              <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  Status:{' '}
                  {telemetry.stuck
                    ? 'Menyatu Pasca-Tumbukan (e = 0)'
                    : telemetry.collided
                    ? 'Tumbukan Terjadi'
                    : running
                    ? 'Sedang Bergerak'
                    : 'Siap Diuji'}
                </span>
                <span className="font-mono text-sky-300">{collisionCategory}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {running ? 'Jeda Simulasi' : 'Jalankan Simulasi'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    runningRef.current = false;
                    stepPhysics(0.04);
                    syncTelemetry();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <StepForward className="w-4 h-4" />
                  Langkah
                </button>
                <button
                  type="button"
                  onClick={() => resetSim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={slowMotion}
                    onChange={(e) => setSlowMotion(e.target.checked)}
                    className="accent-blue-700"
                  />
                  Gerak Lambat
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showVectors}
                    onChange={(e) => setShowVectors(e.target.checked)}
                    className="accent-blue-700"
                  />
                  Vektor Momentum
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showCenterOfMass}
                    onChange={(e) => setShowCenterOfMass(e.target.checked)}
                    className="accent-blue-700"
                  />
                  Pusat Massa
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Kecepatan Benda 1 (v₁)</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {telemetry.v1.toFixed(2)} m/s
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Kecepatan Benda 2 (v₂)</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {telemetry.v2.toFixed(2)} m/s
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                <p className="text-xs text-blue-700 font-medium">Total Momentum (Σp)</p>
                <p className="mt-1 font-mono text-base font-bold text-blue-900 tabular-nums">
                  {telemetry.pTotal.toFixed(2)} kg·m/s
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Momentum p₁ / p₂</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {telemetry.p1.toFixed(1)} / {telemetry.p2.toFixed(1)} kg·m/s
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Energi Kinetik (Ek)</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {telemetry.ekTotal.toFixed(2)} J
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs text-slate-500">Impuls Tumbukan (|I|)</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                  {telemetry.impulseMag.toFixed(2)} N·s
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 p-5 sm:p-6 bg-slate-50 space-y-5">
            <div>
              <h4 className="font-display text-sm font-bold text-slate-900">Panel Parameter Eksperimen</h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Geser nilai di bawah untuk mengamati kekekalan momentum, kurva F–t, dan hilangnya energi kinetik.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Massa Benda 1 (m₁)</span>
                  <span className="font-mono text-blue-700 tabular-nums">{m1.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={m1}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setM1(val);
                    resetSim(v1Init, v2Init, val, m2);
                  }}
                  className="w-full accent-blue-700"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Kecepatan Awal 1 (v₁)</span>
                  <span className="font-mono text-blue-700 tabular-nums">{v1Init.toFixed(1)} m/s</span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={8}
                  step={0.5}
                  value={v1Init}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setV1Init(val);
                    resetSim(val, v2Init, m1, m2);
                  }}
                  className="w-full accent-blue-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Massa Benda 2 (m₂)</span>
                  <span className="font-mono text-sky-700 tabular-nums">{m2.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={m2}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setM2(val);
                    resetSim(v1Init, v2Init, m1, val);
                  }}
                  className="w-full accent-sky-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Kecepatan Awal 2 (v₂)</span>
                  <span className="font-mono text-sky-700 tabular-nums">{v2Init.toFixed(1)} m/s</span>
                </div>
                <input
                  type="range"
                  min={-8}
                  max={6}
                  step={0.5}
                  value={v2Init}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setV2Init(val);
                    resetSim(v1Init, val, m1, m2);
                  }}
                  className="w-full accent-sky-600"
                />
              </div>

              <div className="pt-3 border-t border-slate-200">
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Koefisien Restitusi / Elastisitas (e)</span>
                  <span className="font-mono text-blue-700 tabular-nums">{elasticity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={elasticity}
                  onChange={(e) => {
                    setElasticity(Number(e.target.value));
                    resetSim();
                  }}
                  className="w-full accent-blue-700"
                />
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setElasticity(1.0);
                      resetSim();
                    }}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-medium text-slate-700"
                  >
                    e = 1 (Lenting)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setElasticity(0.5);
                      resetSim();
                    }}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-medium text-slate-700"
                  >
                    e = 0.5 (Sebagian)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setElasticity(0.0);
                      resetSim();
                    }}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-[11px] font-medium text-slate-700"
                  >
                    e = 0 (Menyatu)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
