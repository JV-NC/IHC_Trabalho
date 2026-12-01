import React, { useEffect } from 'react';
import {
  HelpCircle,
  ChevronDown,
  Flag,
  ArrowLeft,
  ArrowRight,
  LayoutList,
  AlertTriangle,
  X,
} from 'lucide-react';
import { renderVisibleItemText } from '../engine/mechanisms.js';
import {
  getActiveDoubtCardIds,
  getEffectiveTotalSteps,
  getUnansweredCountInStep,
} from '../engine/molicMachine.js';

const LIKERT_OPTIONS = [
  {
    value: 1,
    label: 'Não gosto nada',
    color: 'hover:border-rose-400',
    active: 'bg-rose-600 text-white border-rose-600',
  },
  {
    value: 2,
    label: 'Não gosto',
    color: 'hover:border-orange-400',
    active: 'bg-orange-500 text-white border-orange-500',
  },
  {
    value: 3,
    label: 'Neutro',
    color: 'hover:border-slate-400',
    active: 'bg-slate-600 text-white border-slate-600',
  },
  {
    value: 4,
    label: 'Gosto',
    color: 'hover:border-sky-400',
    active: 'bg-sky-600 text-white border-sky-600',
  },
  {
    value: 5,
    label: 'Gosto muito',
    color: 'hover:border-emerald-400',
    active: 'bg-emerald-600 text-white border-emerald-600',
  },
];

export default function ScreenS2CardDeck({ state, onDispatch }) {
  const stepNum = state.currentStep;
  const totalSteps = getEffectiveTotalSteps(state);
  const cards = state.taskSpec.steps[stepNum] || [];
  const unansweredHere = getUnansweredCountInStep(state, stepNum);
  const activeDoubts = getActiveDoubtCardIds(state);

  // Count total questions & answered across active steps
  let totalQuestionsCount = 0;
  let totalAnsweredCount = 0;
  let offsetBeforeThisStep = 0;

  for (let s = 1; s <= totalSteps; s += 1) {
    const stepList = state.taskSpec.steps[s] || [];
    totalQuestionsCount += stepList.length;
    if (s < stepNum) offsetBeforeThisStep += stepList.length;
    for (const c of stepList) {
      if (state.cardStates[c.id]?.likert !== null) {
        totalAnsweredCount += 1;
      }
    }
  }

  const progressPct = Math.round(
    (totalAnsweredCount / Math.max(1, totalQuestionsCount)) * 100
  );
  const isBlocked = String(state.lastDesignerUtterance || '').startsWith(
    'd:BloquearAvancoIncompleto'
  );

  useEffect(() => {
    if (state.origin === 'human') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [stepNum, state.origin]);

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top Navigation & Progress Bar */}
      <div
        id="NAV_PROGRESS_BAR"
        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4 sticky top-[88px] z-20"
      >
        <div className="space-y-1.5 flex-1 min-w-[230px]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>
              Etapa <strong className="text-indigo-700">{stepNum}</strong> de {totalSteps} •{' '}
              <span className="text-slate-500 font-normal">
                {totalAnsweredCount}/{totalQuestionsCount} questões respondidas
              </span>
            </span>
            <span className="font-mono text-indigo-700 font-bold">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-600 to-violet-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeDoubts.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
              <Flag className="w-3.5 h-3.5" />
              {activeDoubts.length} dúvida(s)
            </span>
          )}
          <button
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:AbrirResumo',
                target: 'DRAWER_SUMMARY',
                value: null,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
          >
            <LayoutList className="w-4 h-4 text-indigo-600" />
            Mapa de Etapas
          </button>
        </div>
      </div>

      {/* CE Barrier Banner if blocked */}
      {isBlocked && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm shadow-sm"
        >
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">Atenção antes de prosseguir</div>
            <p className="text-xs text-rose-800">
              {unansweredHere > 0
                ? `Responda todas as atividades desta etapa antes de avançar (faltam ${unansweredHere}).`
                : `Você chegou ao final e possui dúvida(s) pendente(s) em: ${activeDoubts.join(
                    ', '
                  )}. Abra o Mapa de Etapas para revisar e remover a marcação de dúvida antes de ver seu resultado.`}
            </p>
          </div>
        </div>
      )}

      {/* Progressive Card Deck */}
      <div className="space-y-4">
        {cards.map((cardDef, idx) => {
          const cState = state.cardStates[cardDef.id];
          const rendered = renderVisibleItemText(
            cState,
            cardDef,
            state.E_t,
            state.theta,
            state.mechanisms
          );
          const isLastTarget = state.lastTarget === cardDef.id;
          const hasHighJargon = cardDef.jargon_score >= 0.65;
          const questionNumber = cardDef.globalIndex || offsetBeforeThisStep + idx + 1;

          return (
            <div
              key={cardDef.id}
              id={`CARD_ITEM_${cardDef.id}`}
              data-component-id={`CARD_ITEM[${idx + 1}]`}
              className={`bg-white rounded-2xl border p-5 shadow-sm transition-all ${
                isLastTarget
                  ? 'ring-2 ring-indigo-500 border-indigo-400'
                  : cState.flag_doubt
                  ? 'border-amber-400 bg-amber-50/20'
                  : cState.likert !== null
                  ? 'border-emerald-200/80'
                  : 'border-slate-200'
              }`}
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 font-bold text-xs">
                    Questão {questionNumber} de {totalQuestionsCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-mono text-[11px]">
                    {cardDef.id}
                  </span>
                  {rendered.isTruncated && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 font-medium">
                      Texto Resumido
                    </span>
                  )}
                  {rendered.jargonMasked && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-medium">
                      Termo Técnico
                    </span>
                  )}
                </div>

                {/* Help & Doubt Controls */}
                <div className="flex items-center gap-2">
                  <button
                    id={`BTN_TOOLTIP_${cardDef.id}`}
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: cState.tooltip_open ? 'u:FecharTooltip' : 'u:PedirAjuda',
                        target: cardDef.id,
                        value: cState.tooltip_open ? null : 'TOOLTIP',
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      cState.tooltip_open
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : hasHighJargon && !cState.tooltip_read
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {cState.tooltip_open ? 'Ocultar Exemplo' : 'Explicar Termos'}
                  </button>

                  <button
                    id={`BTN_FLAG_DOUBT_${cardDef.id}`}
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:MarcarDuvida',
                        target: cardDef.id,
                        value: !cState.flag_doubt,
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      cState.flag_doubt
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:border-amber-300'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {cState.flag_doubt ? 'Com Dúvida' : 'Dúvida'}
                  </button>
                </div>
              </div>

              {/* Card Activity Text */}
              <p className="text-slate-800 text-[15px] font-medium leading-relaxed mb-3">
                {rendered.visibleText}
              </p>

              {/* Progressive Disclosure Expand Button (M1) */}
              {rendered.isTruncated && (
                <div className="mb-3">
                  <button
                    id={`BTN_EXPAND_READ_${cardDef.id}`}
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:PedirAjuda',
                        target: cardDef.id,
                        value: 'EXPANDIR',
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Ler descrição completa
                  </button>
                </div>
              )}

              {/* Contextual Tooltip Box (M3) */}
              {cState.tooltip_open && (
                <div className="mb-4 p-3.5 rounded-xl bg-indigo-50/90 border border-indigo-200 text-indigo-950 text-xs flex items-start justify-between gap-3">
                  <div>
                    <span className="font-semibold text-indigo-700 block mb-0.5">
                      Contexto Prático no Mercado de Trabalho:
                    </span>
                    {cardDef.tooltip}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:FecharTooltip',
                        target: cardDef.id,
                        value: null,
                      })
                    }
                    className="text-indigo-500 hover:text-indigo-800 p-0.5"
                    title="Fechar explicação"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* 5-Point Likert Scale */}
              <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-100">
                {LIKERT_OPTIONS.map((opt) => {
                  const selected = cState.likert === opt.value;
                  const utteranceId =
                    cState.likert === null ? 'u:SelecionarLikert' : 'u:AlterarLikert';
                  return (
                    <button
                      key={opt.value}
                      id={`LIKERT_OPT_${cardDef.id}_${opt.value}`}
                      type="button"
                      onClick={() =>
                        onDispatch({
                          u_id: utteranceId,
                          target: cardDef.id,
                          value: opt.value,
                        })
                      }
                      className={`py-2.5 px-2 rounded-xl border text-center transition-all ${
                        selected
                          ? `${opt.active} shadow-sm font-semibold scale-[1.01]`
                          : `bg-slate-50/70 text-slate-700 border-slate-200 ${opt.color}`
                      }`}
                    >
                      <div className="text-sm font-bold">{opt.value}</div>
                      <div className="text-[11px] leading-tight hidden sm:block mt-0.5">
                        {opt.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Step Navigation */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
        <div>
          {stepNum > 1 ? (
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
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Etapa Anterior
            </button>
          ) : (
            <span className="text-xs text-slate-400 pl-2">Etapa 1 de {totalSteps}</span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 hidden sm:inline">
            {unansweredHere > 0
              ? `Faltam ${unansweredHere} resposta(s) nesta página`
              : 'Página completa!'}
          </span>
          <button
            id="BTN_NEXT_STEP"
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:AvancarEtapa',
                target: 'BTN_NEXT_STEP',
                value: null,
              })
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all"
          >
            {stepNum < totalSteps
              ? `Ir para Etapa ${stepNum + 1}`
              : state.taskSpec.nextSceneAfterSteps === 'SCENE_S4_HEX'
              ? 'Ver Meu Padrão RIASEC e Radar'
              : 'Concluir Bloco'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
