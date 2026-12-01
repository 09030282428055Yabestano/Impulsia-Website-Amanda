import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Compass, GitBranch, Target } from 'lucide-react';
import { CAPAIAN_PEMBELAJARAN, CHAPTERS, CONCEPT_MAP_NODES, KKTP_RUBRIC } from '../data/curriculum';

interface CurriculumAndConceptMapProps {
  onSelectChapter: (chapterId: number) => void;
  onBackDashboard: () => void;
  onGoQuestionnaire: () => void;
}

export const CurriculumAndConceptMap: React.FC<CurriculumAndConceptMapProps> = ({
  onSelectChapter,
  onBackDashboard,
  onGoQuestionnaire,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('momentum');
  const activeNode = CONCEPT_MAP_NODES.find((n) => n.id === selectedNodeId) ?? CONCEPT_MAP_NODES[0];

  return (
    <div className="space-y-8">
      {/* Header & Top Navigation Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700">{CAPAIAN_PEMBELAJARAN.kode} · Panduan Kurikulum</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Capaian Pembelajaran, KKTP, &amp; Peta Konsep
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Sebelumnya
          </button>
          <button
            type="button"
            onClick={onGoQuestionnaire}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            Selanjutnya: Kuisioner Gaya Belajar
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Capaian Pembelajaran & Tujuan Pembelajaran */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-blue-700 mb-3">
            <Compass className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-slate-900">Capaian Pembelajaran (CP)</h2>
          </div>
          <p className="text-sm font-semibold text-slate-800">{CAPAIAN_PEMBELAJARAN.judul}</p>
          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{CAPAIAN_PEMBELAJARAN.deskripsi}</p>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-3">Ringkasan Tujuan Per Bab</h3>
            <div className="space-y-3">
              {CHAPTERS.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChapter(ch.id)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-colors flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-blue-700">{ch.code} · {ch.estimatedMinutes} menit</p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">{ch.title}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center gap-2.5 text-blue-700 mb-4">
            <Target className="w-5 h-5" />
            <h2 className="font-display text-lg font-bold text-slate-900">Tujuan Pembelajaran (TP)</h2>
          </div>
          <ul className="space-y-3">
            {CAPAIAN_PEMBELAJARAN.tujuanUmum.map((tp, idx) => (
              <li key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md tabular-nums shrink-0">
                  TP {idx + 1}
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">{tp}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Interactive Concept Map (Peta Konsep) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 text-blue-700">
              <GitBranch className="w-5 h-5" />
              <h2 className="font-display text-lg font-bold text-slate-900">Peta Konsep Interaktif</h2>
            </div>
            <p className="text-sm text-slate-600 mt-1">
              Klik simpul konsep di bawah untuk meninjau persamaan kunci, hubungan antarbesaran, dan langsung menuju ruang belajarnya.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 relative bg-slate-50 border border-slate-200 rounded-xl p-6 min-h-[340px] flex flex-col justify-between overflow-hidden">
            {/* SVG Connector Lines */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <line x1="25" y1="28" x2="75" y2="28" stroke="#93C5FD" strokeWidth="0.6" strokeDasharray="2 1.5" />
              <line x1="25" y1="28" x2="25" y2="74" stroke="#3B82F6" strokeWidth="0.7" />
              <line x1="75" y1="28" x2="75" y2="74" stroke="#3B82F6" strokeWidth="0.7" />
              <line x1="25" y1="74" x2="75" y2="74" stroke="#0284C7" strokeWidth="0.7" />
              <line x1="25" y1="28" x2="75" y2="74" stroke="#CBD5E1" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
            </svg>

            {/* Top Row Nodes */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CONCEPT_MAP_NODES.slice(0, 2).map((node) => {
                const active = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                        : 'bg-white text-slate-900 border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <p className={`text-xs font-medium ${active ? 'text-blue-100' : 'text-blue-700'}`}>
                      Bab {node.chapterId} · {node.unit}
                    </p>
                    <p className="mt-1 font-display text-base font-bold">{node.title}</p>
                    <p className={`mt-1.5 font-mono text-sm ${active ? 'text-white' : 'text-slate-700'}`}>
                      {node.formula}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Center Connector Label */}
            <div className="relative z-10 my-4 text-center">
              <span className="inline-block px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-600">
                Teorema Impuls–Momentum: I = Δp &amp; Kekekalan Σp
              </span>
            </div>

            {/* Bottom Row Nodes */}
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CONCEPT_MAP_NODES.slice(2, 4).map((node) => {
                const active = node.id === selectedNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setSelectedNodeId(node.id)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                        : 'bg-white text-slate-900 border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <p className={`text-xs font-medium ${active ? 'text-blue-100' : 'text-blue-700'}`}>
                      Bab {node.chapterId} · {node.unit}
                    </p>
                    <p className="mt-1 font-display text-base font-bold">{node.title}</p>
                    <p className={`mt-1.5 font-mono text-sm ${active ? 'text-white' : 'text-slate-700'}`}>
                      {node.formula}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Panel for Selected Concept Node */}
          <div className="lg:col-span-4 bg-slate-900 text-white rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-sky-300">Detail Simpul · Bab {activeNode.chapterId}</p>
              <h3 className="mt-1.5 font-display text-xl font-bold">{activeNode.title}</h3>
              <div className="mt-4 p-3.5 rounded-xl bg-slate-800 border border-slate-700">
                <p className="text-xs text-slate-400">Persamaan Utama</p>
                <p className="mt-1 font-mono text-lg font-semibold text-sky-300">{activeNode.formula}</p>
                <p className="mt-1 text-xs text-slate-300">Satuan / Kondisi: {activeNode.unit}</p>
              </div>
              <p className="mt-4 text-sm text-slate-200 leading-relaxed">{activeNode.relation}</p>
            </div>

            <button
              type="button"
              onClick={() => onSelectChapter(activeNode.chapterId)}
              className="mt-6 w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Buka Ruang Belajar Bab {activeNode.chapterId}
            </button>
          </div>
        </div>
      </section>

      {/* KKTP Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center gap-2.5 text-blue-700 mb-2">
          <CheckCircle2 className="w-5 h-5" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Kriteria Ketercapaian Tujuan Pembelajaran (KKTP)
          </h2>
        </div>
        <p className="text-sm text-slate-600 mb-5">
          Batas ketuntasan minimal pada platform IMPULSIA adalah skor <span className="font-mono font-semibold text-slate-900">75</span> pada evaluasi Posttest Esai dan Kuis Interaktif.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 pr-4">Rentang Nilai</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Status Kelulusan</th>
                <th className="py-3 pl-4">Deskripsi Ketercapaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {KKTP_RUBRIC.map((row) => (
                <tr key={row.interval} className="hover:bg-slate-50/80">
                  <td className="py-3.5 pr-4 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {row.interval}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">{row.kategori}</td>
                  <td className="py-3.5 px-4 font-medium text-blue-700 whitespace-nowrap">{row.status}</td>
                  <td className="py-3.5 pl-4 text-slate-600 leading-relaxed">{row.indikator}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Next / Back Bar */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onBackDashboard}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dashboard
        </button>
        <button
          type="button"
          onClick={onGoQuestionnaire}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-sm font-semibold text-white transition-colors"
        >
          Lanjut ke Kuisioner Gaya Belajar
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
