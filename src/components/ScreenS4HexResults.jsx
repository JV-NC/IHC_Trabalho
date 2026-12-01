import React from 'react';
import {
  Hexagon,
  AlertOctagon,
  CheckCircle2,
  LayoutList,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { computeHexScores } from '../engine/molicMachine.js';
import { RIASEC_LABELS } from '../data/personaConfig.js';

const POLES_ORDER = ['R', 'I', 'A', 'S', 'E', 'C'];

function polarPoint(cx, cy, radius, index) {
  // Start at top (-90 deg) and go clockwise 60 deg per RIASEC vertex
  const angleRad = ((-90 + index * 60) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

export default function ScreenS4HexResults({ state, onDispatch }) {
  const hex = computeHexScores(state);
  const maxScale = Math.max(28, hex.maxScore + 4);
  const cx = 190;
  const cy = 190;
  const outerR = 128;

  const dataPolygonPoints = POLES_ORDER.map((polo, idx) => {
    const val = hex.scores[polo] || 0;
    const r = (Math.max(2, val) / maxScale) * outerR;
    const pt = polarPoint(cx, cy, r, idx);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  const inspectedPole = state.activeHexInspection;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Tie Alert Banner */}
      {hex.tieDetected ? (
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
      ) : (
        <div
          id="ALERT_TIE_BANNER"
          className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-emerald-950">
                Perfil Hexagonal Consistente — Polo Dominante:{' '}
                {hex.topPoles.map((p) => `${p} (${RIASEC_LABELS[p]?.name}: ${hex.scores[p]})`).join(', ')}
              </h3>
              <p className="text-xs text-emerald-800">
                Não há empates bloqueantes. Você já pode finalizar oficialmente sua avaliação.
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
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
          >
            <LayoutList className="w-4 h-4" />
            Ver Resumo
          </button>
        </div>
      )}

      {/* Main Content: Pure SVG Hexagon + Pole Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Hexagon className="w-4 h-4 text-indigo-600" />
              Gráfico Hexagonal RIASEC (SVG Puro)
            </span>
            <span className="text-xs font-mono text-slate-400">SCENE_S4_HEX</span>
          </div>

          <svg
            viewBox="0 0 380 380"
            className="w-full max-w-[370px] h-auto select-none"
            aria-label="Gráfico Hexagonal RIASEC"
          >
            {/* Concentric Hexagonal Grid Rings */}
            {[0.25, 0.5, 0.75, 1.0].map((level) => {
              const pts = POLES_ORDER.map((_, idx) => {
                const pt = polarPoint(cx, cy, outerR * level, idx);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(' ');
              return (
                <polygon
                  key={level}
                  points={pts}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="1.5"
                />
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
                  stroke="#e2e8f0"
                  strokeWidth="1.2"
                />
              );
            })}

            {/* RIASEC Score Polygon */}
            <polygon
              points={dataPolygonPoints}
              fill={hex.tieDetected ? 'rgba(245, 158, 11, 0.24)' : 'rgba(79, 70, 229, 0.24)'}
              stroke={hex.tieDetected ? '#d97706' : '#4f46e5'}
              strokeWidth="2.8"
            />

            {/* Clickable Nodes HEX_NODE[R,I,A,S,E,C] */}
            {POLES_ORDER.map((polo, idx) => {
              const val = hex.scores[polo] || 0;
              const r = (Math.max(2, val) / maxScale) * outerR;
              const dataPt = polarPoint(cx, cy, r, idx);
              const labelPt = polarPoint(cx, cy, outerR + 34, idx);
              const isTiedTop = hex.tieDetected && hex.topPoles.includes(polo);
              const isInspected = inspectedPole === polo;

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
                  className="cursor-pointer group"
                >
                  <circle
                    cx={dataPt.x}
                    cy={dataPt.y}
                    r={isInspected ? 8 : 6}
                    fill={isTiedTop ? '#d97706' : '#4f46e5'}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <circle
                    cx={labelPt.x}
                    cy={labelPt.y}
                    r="21"
                    fill={
                      isInspected
                        ? '#4f46e5'
                        : isTiedTop
                        ? '#fef3c7'
                        : '#f8fafc'
                    }
                    stroke={isTiedTop ? '#f59e0b' : '#cbd5e1'}
                    strokeWidth="2"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y - 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className={`text-xs font-bold ${
                      isInspected ? 'fill-white' : 'fill-slate-800'
                    }`}
                  >
                    {polo}
                  </text>
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 11}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className={`text-[10px] font-mono ${
                      isInspected ? 'fill-indigo-100' : 'fill-slate-500'
                    }`}
                  >
                    {val}
                  </text>
                </g>
              );
            })}
          </svg>

          <p className="text-xs text-slate-500 text-center mt-1">
            Clique em qualquer vértice (<code className="font-mono">HEX_NODE[R..C]</code>) para inspecionar sua pontuação detalhada.
          </p>
        </div>

        {/* Right Panel: Scores Breakdown & Finish Actions */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">
              Pontuações por Dimensão de Holland
            </h3>

            <div className="space-y-2.5">
              {POLES_ORDER.map((polo) => {
                const score = hex.scores[polo] || 0;
                const isTop = hex.topPoles.includes(polo);
                const pct = Math.min(100, Math.round((score / maxScale) * 100));
                return (
                  <button
                    key={polo}
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:InspecionarNoHex',
                        target: `HEX_NODE_${polo}`,
                        value: polo,
                      })
                    }
                    className={`w-full text-left p-2.5 rounded-xl border transition-all ${
                      inspectedPole === polo
                        ? 'border-indigo-500 bg-indigo-50/50'
                        : 'border-slate-100 hover:border-slate-300 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800">
                        {polo} — {RIASEC_LABELS[polo]?.name}
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {score} pts {isTop ? (hex.tieDetected ? '(EMPATE)' : '(TOPO)') : ''}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isTop && hex.tieDetected ? 'bg-amber-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {inspectedPole && (
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    Inspeção Ativa: Polo {inspectedPole} ({RIASEC_LABELS[inspectedPole]?.name})
                  </div>
                  <p className="mt-0.5 text-indigo-900">
                    {RIASEC_LABELS[inspectedPole]?.desc}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {state.taskSpec.totalSteps > 0 && (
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Voltar p/ Etapa {state.taskSpec.totalSteps}
              </button>
            )}

            <button
              id="BTN_FINISH_ASSESSMENT"
              type="button"
              disabled={hex.tieDetected}
              onClick={() =>
                onDispatch({
                  u_id: 'u:FinalizarAvaliacao',
                  target: 'BTN_FINISH_ASSESSMENT',
                  value: null,
                })
              }
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                hex.tieDetected
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              Finalizar Avaliação
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
