import React from 'react';
import {
  Hexagon,
  AlertOctagon,
  CheckCircle2,
  LayoutList,
  ArrowLeft,
  Info,
  Award,
  BookOpen,
  Briefcase,
  Sparkles,
  ThumbsUp,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { computeHexScores, getEffectiveTotalSteps } from '../engine/molicMachine.js';
import { RIASEC_LABELS } from '../data/personaConfig.js';
import {
  buildRiasecDiagnosticReport,
  DIMENSION_PROFILES,
} from '../data/riasecReportCatalog.js';

const POLES_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];

function polarPoint(cx, cy, radius, index) {
  const angleRad = ((-90 + index * 60) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

export default function ScreenS4HexResults({ state, onDispatch }) {
  const hex = computeHexScores(state);
  const effTotalSteps = getEffectiveTotalSteps(state);
  const report = buildRiasecDiagnosticReport(
    hex.scores,
    hex.answeredCardCount,
    hex.cardCountByPole
  );

  // Map pole -> pct & rank
  const pctByPole = {};
  const rankByPole = {};
  report.ordered.forEach((item, idx) => {
    pctByPole[item.pole] = item.pct;
    rankByPole[item.pole] = idx + 1;
  });

  // For V2 (which uses raw baseScores + 5 steps), keep polygon proportional to raw if cardCount is small,
  // while on FULL_60 use normalized 0..100% radar scale
  const usePctRadar = state.taskId === 'FULL_60';
  const maxRawScale = Math.max(28, hex.maxScore + 4);

  const cx = 210;
  const cy = 205;
  const outerR = 132;

  const dataPolygonPoints = POLES_ORDER.map((polo, idx) => {
    const ratio = usePctRadar
      ? Math.max(0.08, (pctByPole[polo] || 0) / 100)
      : Math.max(0.08, (hex.scores[polo] || 0) / maxRawScale);
    const pt = polarPoint(cx, cy, ratio * outerR, idx);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const inspectedPole = state.activeHexInspection;

  return (
    <div className="max-w-5xl mx-auto space-y-6 print:space-y-4">
      {/* 1. Tie Alert Banner (when tie_detected is active, e.g., Task V2) */}
      {hex.tieDetected && (
        <div
          id="ALERT_TIE_BANNER"
          role="alert"
          className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-5 shadow-sm flex flex-wrap items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3 max-w-2xl">
            <AlertOctagon className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="text-xs font-mono font-bold uppercase text-amber-700">
                ALERT_TIE_BANNER — Barreira PA Ativa
              </span>
              <h3 className="text-base font-bold text-amber-950">
                Empate Técnico Detectado nos Polos Dominantes (
                {hex.topPoles.map((p) => `${p} = ${hex.scores[p]}`).join(' vs ')})
              </h3>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                A finalização está bloqueada enquanto houver empate no topo do hexágono. Abra a{' '}
                <strong>Gaveta de Resumo</strong> para localizar etapas com badge{' '}
                <code className="px-1 py-0.5 bg-amber-200/70 rounded font-mono">TIE</code> e
                verifique se algum cartão resumido ou com jargão técnico recebeu nota alta por engano.
              </p>
            </div>
          </div>

          <button
            id="BTN_OPEN_SUMMARY_DRAWER"
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:AbrirResumo',
                target: 'BTN_OPEN_SUMMARY_DRAWER',
                value: null,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <LayoutList className="w-4 h-4" />
            Abrir Gaveta de Resumo
          </button>
        </div>
      )}

      {/* 2. Hero Card: 3-Letter Holland Code & Archetype Identity */}
      <div
        id={!hex.tieDetected ? 'ALERT_TIE_BANNER' : undefined}
        className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900 text-white rounded-2xl p-6 sm:p-7 shadow-lg relative overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-indigo-100 text-xs font-semibold backdrop-blur-sm">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              Diagnóstico Vocacional RIASEC • {hex.answeredCardCount} Questões Analisadas
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {report.archetypeTitle}
            </h1>

            <p className="text-indigo-100 text-sm leading-relaxed">
              Combinação predominante:{' '}
              <strong className="text-white">
                {report.primary.profile.name} ({report.primary.pct}%)
              </strong>{' '}
              •{' '}
              <strong className="text-white">
                {report.secondary.profile.name} ({report.secondary.pct}%)
              </strong>{' '}
              •{' '}
              <strong className="text-white">
                {report.tertiary.profile.name} ({report.tertiary.pct}%)
              </strong>
            </p>
          </div>

          {/* 3-Letter Holland Code Badge */}
          <div className="bg-white/10 border border-white/25 backdrop-blur-md rounded-2xl px-6 py-4 text-center shrink-0">
            <span className="text-[11px] uppercase tracking-widest text-indigo-200 font-semibold block mb-1">
              Seu Código Holland
            </span>
            <div className="text-4xl font-black tracking-[0.2em] text-amber-300 font-mono pl-2">
              {report.hollandCode}
            </div>
            <span className="text-[11px] text-indigo-100 mt-1 block">
              Padrão de 3 Letras
            </span>
          </div>
        </div>

        {/* Action Strip inside Hero */}
        <div className="mt-6 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            {!hex.tieDetected && (
              <button
                id="BTN_OPEN_SUMMARY_DRAWER"
                type="button"
                onClick={() =>
                  onDispatch({
                    u_id: 'u:AbrirResumo',
                    target: 'BTN_OPEN_SUMMARY_DRAWER',
                    value: null,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
              >
                <LayoutList className="w-3.5 h-3.5" />
                Revisar Respostas por Etapa
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {effTotalSteps > 0 && (
              <button
                id="BTN_PREV_STEP"
                type="button"
                onClick={() =>
                  onDispatch({
                    u_id: 'u:RetrocederEtapa',
                    target: 'BTN_PREV_STEP',
                    value: null,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 text-xs font-semibold transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar p/ Etapa {effTotalSteps}
              </button>
            )}

            <button
              id="BTN_FINISH_ASSESSMENT"
              type="button"
              disabled={hex.tieDetected || state.flags.assessment_finished}
              onClick={() =>
                onDispatch({
                  u_id: 'u:FinalizarAvaliacao',
                  target: 'BTN_FINISH_ASSESSMENT',
                  value: null,
                })
              }
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                hex.tieDetected
                  ? 'bg-slate-600/50 text-slate-300 cursor-not-allowed'
                  : state.flags.assessment_finished
                  ? 'bg-emerald-500 text-white cursor-default'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {state.flags.assessment_finished
                ? 'Diagnóstico Confirmado!'
                : 'Confirmar e Finalizar Avaliação'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Radar Chart + 6-Dimension Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pure SVG Radar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Hexagon className="w-4 h-4 text-indigo-600" />
              Gráfico de Radar RIASEC
            </span>
            <span className="text-xs font-mono text-slate-400">
              {usePctRadar ? 'Escala de Afinidade (0% – 100%)' : 'Pontuação Hexagonal'}
            </span>
          </div>

          <svg
            viewBox="0 0 420 410"
            className="w-full max-w-[400px] h-auto select-none"
            aria-label="Gráfico de Radar RIASEC"
          >
            <defs>
              <radialGradient id="riasecRadarGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.18" />
              </radialGradient>
            </defs>

            {/* 5 Concentric Radar Rings (20%, 40%, 60%, 80%, 100%) */}
            {[0.2, 0.4, 0.6, 0.8, 1.0].map((level) => {
              const pts = POLES_ORDER.map((_, idx) => {
                const pt = polarPoint(cx, cy, outerR * level, idx);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(' ');
              return (
                <g key={level}>
                  <polygon
                    points={pts}
                    fill={level === 1.0 ? 'rgba(248, 250, 252, 0.5)' : 'none'}
                    stroke={level === 1.0 ? '#cbd5e1' : '#e2e8f0'}
                    strokeWidth={level === 1.0 ? '1.6' : '1.1'}
                    strokeDasharray={level < 1.0 ? '3 3' : undefined}
                  />
                  {usePctRadar && (
                    <text
                      x={cx + 5}
                      y={cy - outerR * level + 10}
                      className="text-[9px] fill-slate-400 font-mono"
                    >
                      {Math.round(level * 100)}%
                    </text>
                  )}
                </g>
              );
            })}

            {/* Radial Axes */}
            {POLES_ORDER.map((polo, idx) => {
              const pt = polarPoint(cx, cy, outerR, idx);
              return (
                <line
                  key={polo}
                  x1={cx}
                  y1={cy}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#cbd5e1"
                  strokeWidth="1.2"
                />
              );
            })}

            {/* Radar Polygon */}
            <polygon
              points={dataPolygonPoints}
              fill={hex.tieDetected ? 'rgba(245, 158, 11, 0.28)' : 'url(#riasecRadarGrad)'}
              stroke={hex.tieDetected ? '#d97706' : '#4f46e5'}
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Interactive Vertex Nodes */}
            {POLES_ORDER.map((polo, idx) => {
              const rawVal = hex.scores[polo] || 0;
              const pctVal = pctByPole[polo] || 0;
              const ratio = usePctRadar
                ? Math.max(0.08, pctVal / 100)
                : Math.max(0.08, rawVal / maxRawScale);
              const dataPt = polarPoint(cx, cy, ratio * outerR, idx);
              const labelPt = polarPoint(cx, cy, outerR + 40, idx);
              const isTiedTop = hex.tieDetected && hex.topPoles.includes(polo);
              const isInspected = inspectedPole === polo;
              const isTop3 = rankByPole[polo] <= 3;

              return (
                <g
                  key={polo}
                  id={`HEX_NODE_${polo}`}
                  onClick={() =>
                    onDispatch({
                      u_id: 'u:InspecionarNoHex',
                      target: `HEX_NODE_${polo}`,
                      value: polo,
                    })
                  }
                  className="cursor-pointer"
                >
                  <circle
                    cx={dataPt.x}
                    cy={dataPt.y}
                    r={isInspected ? 8.5 : 6.5}
                    fill={
                      isTiedTop
                        ? '#d97706'
                        : isTop3
                        ? '#4f46e5'
                        : '#64748b'
                    }
                    stroke="#ffffff"
                    strokeWidth="2.2"
                  />
                  <rect
                    x={labelPt.x - 36}
                    y={labelPt.y - 22}
                    width="72"
                    height="44"
                    rx="11"
                    fill={
                      isInspected
                        ? '#4f46e5'
                        : isTiedTop
                        ? '#fef3c7'
                        : isTop3
                        ? '#eef2ff'
                        : '#f8fafc'
                    }
                    stroke={
                      isInspected
                        ? '#4338ca'
                        : isTiedTop
                        ? '#f59e0b'
                        : isTop3
                        ? '#a5b4fc'
                        : '#cbd5e1'
                    }
                    strokeWidth="1.6"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y - 7}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className={`text-[11px] font-bold ${
                      isInspected ? 'fill-white' : 'fill-slate-900'
                    }`}
                  >
                    {polo} • {RIASEC_LABELS[polo]?.name.slice(0, 6)}.
                  </text>
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 9}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className={`text-[10px] font-mono font-semibold ${
                      isInspected ? 'fill-indigo-100' : 'fill-indigo-700'
                    }`}
                  >
                    {usePctRadar ? `${pctVal}% (${rawVal}p)` : `${rawVal} pts`}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="text-xs text-slate-500 text-center mt-1">
            Clique em qualquer dimensão do radar para inspecionar suas características específicas.
          </p>
        </div>

        {/* Right: 6 Dimensions Ranked Bars */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">
              Perfil Detalhado por Dimensão (Ranking)
            </h3>

            <div className="space-y-2.5">
              {report.ordered.map((item, idx) => {
                const { pole, raw, pct, profile } = item;
                const rankLabel =
                  idx === 0
                    ? '1º Dominante'
                    : idx === 1
                    ? '2º Secundário'
                    : idx === 2
                    ? '3º Complementar'
                    : `${idx + 1}º`;

                return (
                  <button
                    key={pole}
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:InspecionarNoHex',
                        target: `HEX_NODE_${pole}`,
                        value: pole,
                      })
                    }
                    className={`w-full text-left p-3 rounded-xl border transition-all ${
                      inspectedPole === pole
                        ? 'border-indigo-500 bg-indigo-50/60 shadow-xs'
                        : idx < 3
                        ? 'border-indigo-100 bg-indigo-50/25 hover:border-indigo-300'
                        : 'border-slate-100 bg-slate-50/60 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border ${profile.badgeClass}`}
                        >
                          {rankLabel}
                        </span>
                        <span className="font-bold text-slate-900">
                          {pole} — {profile.name}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-800">
                        {pct}% <span className="text-slate-400 font-normal">({raw}p)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${profile.barClass}`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {inspectedPole && (
            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Dimensão {inspectedPole} — {DIMENSION_PROFILES[inspectedPole]?.name} (
                  {DIMENSION_PROFILES[inspectedPole]?.adjective})
                </div>
                <p className="mt-1 text-indigo-900 leading-relaxed">
                  Motivação típica: {DIMENSION_PROFILES[inspectedPole]?.coreDrive}.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Comprehensive Explanatory Text Box about User's RIASEC Pattern */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Interpretação do Seu Padrão RIASEC ({report.hollandCodeSpaced})
              </h2>
              <p className="text-xs text-slate-500">
                Análise integrada baseada nos Códigos de Holland e na Construção de Carreira (Savickas)
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold">
            Arquétipo: {report.archetypeTitle}
          </span>
        </div>

        {/* Multi-paragraph Personalized Explanation Box */}
        <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 space-y-3.5 text-sm text-slate-700 leading-relaxed">
          {report.summaryParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        {/* Holland Hexagon Congruence Callout */}
        <div className="p-4 rounded-xl bg-violet-50/70 border border-violet-200 flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
          <div className="text-xs text-violet-950 space-y-1">
            <div className="font-bold text-sm">{report.congruenceLabel}</div>
            <p className="leading-relaxed text-violet-900">
              {report.congruenceExplanation}
            </p>
          </div>
        </div>

        {/* Recommended Careers + Ideal vs Friction Environments */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
          {/* Compatible Careers & Degrees */}
          <div className="md:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              Carreiras, Áreas e Cursos Compatíveis com {report.hollandCode}
            </h3>
            <ul className="space-y-2">
              {report.recommendedCareers.map((career, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100"
                >
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="font-medium leading-relaxed">{career}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Ideal vs Friction Work Contexts */}
          <div className="md:col-span-5 space-y-4">
            <div className="bg-emerald-50/60 rounded-xl border border-emerald-200 p-4 space-y-2">
              <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                <ThumbsUp className="w-4 h-4 text-emerald-600" />
                Ambientes onde você prospera
              </h4>
              <ul className="space-y-1.5 text-xs text-emerald-950 list-disc pl-4 leading-relaxed">
                {report.idealEnvironments.map((env, i) => (
                  <li key={i}>{env}</li>
                ))}
              </ul>
            </div>

            <div className="bg-rose-50/60 rounded-xl border border-rose-200 p-4 space-y-2">
              <h4 className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Pontos de atenção (possível desgaste)
              </h4>
              <ul className="space-y-1.5 text-xs text-rose-950 list-disc pl-4 leading-relaxed">
                {report.frictionEnvironments.map((env, i) => (
                  <li key={i}>{env}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
