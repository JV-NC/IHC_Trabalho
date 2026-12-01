import React from 'react';
import {
  Briefcase,
  HelpCircle,
  ChevronDown,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  X,
  PlusCircle,
} from 'lucide-react';
import { renderVisibleItemText } from '../engine/mechanisms.js';

export default function ScreenS3Dilemma({ state, onDispatch }) {
  const candidates = state.taskSpec.candidates || [];
  const slots = state.dilemmaSlots;
  const allocatedIds = new Set(Object.values(slots).filter(Boolean));
  const filledCount = allocatedIds.size;
  const emptySlots = [1, 2, 3].filter((s) => !slots[s]);
  const isBlocked = String(state.lastDesignerUtterance || '').startsWith(
    'd:ExigirTresSlots'
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header + 3 Priority Slots */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-xs font-mono font-semibold text-indigo-600 uppercase">
              Cena MoLIC: SCENE_S3_DILEMMA
            </span>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 mt-0.5">
              <Briefcase className="w-5 h-5 text-indigo-600" />
              Matriz de Dilema de Carreira (7 Trilhas → 3 Escolhas)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Selecione exatamente 3 trilhas ocupacionais que você priorizaria vivenciar nos
              próximos meses. Leia atentamente as descrições completas e consulte o glossário se houver jargões.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="BTN_CLEAR_SLOTS"
              type="button"
              disabled={filledCount === 0}
              onClick={() =>
                onDispatch({
                  u_id: 'u:LimparSlots',
                  target: 'BTN_CLEAR_SLOTS',
                  value: null,
                })
              }
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                filledCount === 0
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar Slots
            </button>

            <button
              id="BTN_SUBMIT_DILEMMA"
              type="button"
              onClick={() =>
                onDispatch({
                  u_id: 'u:SubmeterDilema',
                  target: 'BTN_SUBMIT_DILEMMA',
                  value: null,
                })
              }
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
            >
              <CheckCircle2 className="w-4 h-4" />
              Submeter Dilema ({filledCount}/3)
            </button>
          </div>
        </div>

        {/* CE Barrier Alert */}
        {isBlocked && (
          <div
            role="alert"
            className="flex items-center gap-3 p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Barreira CE ({state.lastDesignerUtterance}):</strong> Preencha todos os 3
              slots prioritários antes de submeter o dilema de carreira.
            </span>
          </div>
        )}

        {/* 3 Priority Rank Slots */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[1, 2, 3].map((slotNum) => {
            const candId = slots[slotNum];
            const candObj = candidates.find((c) => c.id === candId);
            return (
              <div
                key={slotNum}
                id={`RANK_SLOT_${slotNum}`}
                data-component-id={`RANK_SLOT[${slotNum}]`}
                className={`p-4 rounded-xl border-2 border-dashed transition-all ${
                  candObj
                    ? 'border-indigo-500 bg-indigo-50/60 border-solid'
                    : 'border-slate-300 bg-slate-50/70'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                    Slot Prioritário #{slotNum}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    RANK_SLOT[{slotNum}]
                  </span>
                </div>
                {candObj ? (
                  <div>
                    <span className="font-mono text-xs font-bold text-indigo-900">
                      {candObj.id}
                    </span>
                    <p className="text-xs font-medium text-slate-800 line-clamp-1 mt-0.5">
                      {candObj.title}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Aguardando alocação...</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 7 Candidate Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {candidates.map((cand, idx) => {
          const cState = state.candidateStates[cand.id];
          const isAllocated = allocatedIds.has(cand.id);
          const rendered = renderVisibleItemText(
            cState,
            cand,
            state.E_t,
            state.theta,
            state.mechanisms
          );
          const isLastTarget = state.lastTarget === cand.id;
          const nextAvailableSlot = emptySlots[0] || null;

          return (
            <div
              key={cand.id}
              id={`CANDIDATE_CARD_${cand.id}`}
              data-component-id={`CANDIDATE_CARD[${idx + 1}]`}
              className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col justify-between transition-all ${
                isLastTarget
                  ? 'ring-2 ring-indigo-500 border-indigo-400'
                  : isAllocated
                  ? 'border-emerald-400 bg-emerald-50/20 opacity-80'
                  : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-xs font-bold">
                      {cand.id}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{cand.title}</h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: cState.tooltip_open ? 'u:FecharTooltip' : 'u:PedirAjuda',
                        target: cand.id,
                        value: cState.tooltip_open ? null : 'TOOLTIP',
                      })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      cState.tooltip_open
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Glossário
                  </button>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed mb-3">
                  {rendered.visibleText}
                </p>

                {rendered.isTruncated && (
                  <button
                    type="button"
                    onClick={() =>
                      onDispatch({
                        u_id: 'u:PedirAjuda',
                        target: cand.id,
                        value: 'EXPANDIR',
                      })
                    }
                    className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2.5 py-1 rounded-lg"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    Ler mais (Expandir)
                  </button>
                )}

                {cState.tooltip_open && (
                  <div className="mb-3 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start justify-between gap-2">
                    <div>
                      <strong className="text-indigo-700 block">Explicação Prática:</strong>
                      {cand.tooltip}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onDispatch({
                          u_id: 'u:FecharTooltip',
                          target: cand.id,
                          value: null,
                        })
                      }
                      className="text-indigo-500 hover:text-indigo-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {isAllocated ? (
                  <span className="text-xs font-semibold text-emerald-700">
                    Alocado no Slot #{[1, 2, 3].find((s) => slots[s] === cand.id)} (PA Ativa)
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[1, 2, 3].map((slotNum) => {
                      const occupied = Boolean(slots[slotNum]);
                      return (
                        <button
                          key={slotNum}
                          type="button"
                          disabled={occupied}
                          onClick={() =>
                            onDispatch({
                              u_id: 'u:AlocarSlot',
                              target: cand.id,
                              value: slotNum,
                            })
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            occupied
                              ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                              : nextAvailableSlot === slotNum
                              ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                          }`}
                        >
                          <PlusCircle className="w-3 h-3" />
                          Slot {slotNum}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
