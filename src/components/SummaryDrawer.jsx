import React from 'react';
import { X, LayoutList, CornerDownRight, Lock } from 'lucide-react';
import { getStepSummaryList } from '../engine/molicMachine.js';

const BADGE_STYLES = {
  DOUBT: 'bg-amber-100 text-amber-800 border-amber-300',
  INCOMPLETE: 'bg-rose-100 text-rose-800 border-rose-300',
  TIE: 'bg-violet-100 text-violet-800 border-violet-300',
};

export default function SummaryDrawer({ state, onDispatch }) {
  if (!state.drawerOpen) return null;

  const stepsOverview = getStepSummaryList(state);
  const m4Enabled = Boolean(state.mechanisms.M4);

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div
        id="DRAWER_SUMMARY"
        data-component-id="DRAWER_SUMMARY"
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between p-6 overflow-y-auto"
      >
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[11px] font-mono font-bold uppercase text-indigo-600">
                SCENE_S3_DRAWER (M4 = {m4Enabled ? 'ON' : 'OFF'})
              </span>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <LayoutList className="w-5 h-5 text-indigo-600" />
                Gaveta de Resumo Consolidado
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Visibilidade do status do sistema e cognição distribuída entre etapas.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onDispatch({
                  u_id: 'u:FecharResumo',
                  target: null,
                  value: null,
                })
              }
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              title="Fechar Resumo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {!m4Enabled && (
            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-300 text-xs text-slate-700 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <strong>Ablação M4 Ativa:</strong> Os atalhos de salto direto (
                <code className="font-mono">u:SaltarParaEtapa</code>) estão ocultos. Feche o
                resumo e utilize a navegação sequencial entre etapas.
              </div>
            </div>
          )}

          <div className="space-y-3">
            {stepsOverview.map((item) => {
              const isCurrent =
                state.scene === 'SCENE_S2_STEP' && state.currentStep === item.step;
              return (
                <div
                  key={item.step}
                  className={`p-4 rounded-xl border transition-all ${
                    isCurrent
                      ? 'border-indigo-400 bg-indigo-50/40'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div>
                      <span className="text-sm font-bold text-slate-800">
                        Etapa {item.step}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        ({item.answeredCards}/{item.totalCards} respondidos)
                      </span>
                    </div>

                    {m4Enabled && (
                      <button
                        type="button"
                        onClick={() =>
                          onDispatch({
                            u_id: 'u:SaltarParaEtapa',
                            target: null,
                            value: item.step,
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
                      >
                        <CornerDownRight className="w-3.5 h-3.5" />
                        Saltar p/ Etapa {item.step}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {item.badges.length > 0 ? (
                      item.badges.map((badge) => (
                        <span
                          key={badge}
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                            BADGE_STYLES[badge] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {badge}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-medium">
                        OK — Sem pendências aparentes
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:FecharResumo',
                target: null,
                value: null,
              })
            }
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors"
          >
            Fechar Gaveta de Resumo (u:FecharResumo)
          </button>
        </div>
      </div>
    </div>
  );
}
