import React from 'react';
import { Compass, Sparkles, ShieldCheck, AlertCircle, Play } from 'lucide-react';

export default function ScreenS1Onboarding({ state, onDispatch }) {
  const selectedMode = state.flags.selected_mode;
  const rulesChecked = state.flags.rules_checked;
  const isBlockedAlert = state.lastDesignerUtterance === 'd:AlertaMarcarRegras';
  const lastTarget = state.lastTarget;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 rounded-2xl p-7 text-white shadow-lg">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2.5 bg-white/15 rounded-xl backdrop-blur-sm">
            <Compass className="w-7 h-7 text-indigo-100" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Cena MoLIC: SCENE_S1_ONBOARD
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              Jornada de Construção Vocacional (RIASEC)
            </h1>
          </div>
        </div>
        <p className="text-indigo-100 text-sm leading-relaxed max-w-2xl">
          Explore interesses ocupacionais inspirados no modelo hexagonal de Holland e na
          Teoria da Construção de Carreira de Savickas. Avalie atividades reais sem respostas
          certas ou erradas — busque refletir genuinamente suas afinidades.
        </p>
      </div>

      {/* Mode Selection Card */}
      <div
        id="SELECT_MODE"
        data-component-id="SELECT_MODE"
        className={`bg-white rounded-2xl border p-6 shadow-sm transition-all ${
          lastTarget === 'SELECT_MODE'
            ? 'ring-2 ring-indigo-500 border-indigo-400'
            : 'border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            1. Escolha a Modalidade da Avaliação
          </h2>
          <span className="text-xs font-mono text-slate-400">SELECT_MODE</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:SelecionarModo',
                target: 'SELECT_MODE',
                value: 'RAPIDA',
              })
            }
            className={`text-left p-4 rounded-xl border-2 transition-all ${
              selectedMode === 'RAPIDA'
                ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                : 'border-slate-200 hover:border-indigo-300 bg-slate-50/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-slate-900">Trilha Rápida</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  selectedMode === 'RAPIDA'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                ~5 min
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Triagem ágil com cartões essenciais para mapear seus polos dominantes de interesse.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onDispatch({
                u_id: 'u:SelecionarModo',
                target: 'SELECT_MODE',
                value: 'COMPLETA',
              })
            }
            className={`text-left p-4 rounded-xl border-2 transition-all ${
              selectedMode === 'COMPLETA'
                ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                : 'border-slate-200 hover:border-indigo-300 bg-slate-50/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-slate-900">Jornada Completa</span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  selectedMode === 'COMPLETA'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                Recomendada
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Inclui cartões RIASEC, matriz de dilema de carreira e diagnóstico hexagonal completo.
            </p>
          </button>
        </div>
      </div>

      {/* Rules Checkbox + Start Action */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div
          className={`p-4 rounded-xl border transition-all ${
            lastTarget === 'CHK_ACK_RULES'
              ? 'ring-2 ring-indigo-500 border-indigo-300 bg-indigo-50/40'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <label
            htmlFor="CHK_ACK_RULES"
            className="flex items-start gap-3 cursor-pointer select-none"
          >
            <input
              id="CHK_ACK_RULES"
              type="checkbox"
              checked={rulesChecked}
              onChange={(e) =>
                onDispatch({
                  u_id: 'u:MarcarCienciaRegras',
                  target: 'CHK_ACK_RULES',
                  value: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  2. Ciência das orientações de resposta
                </span>
                <span className="text-xs font-mono text-slate-400">CHK_ACK_RULES</span>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Compreendo que posso consultar o glossário (<strong>?</strong>) em termos técnicos,
                expandir textos longos e marcar cartões com dúvida para revisão antes da entrega final.
              </p>
            </div>
          </label>
        </div>

        {/* CE Barrier Alert */}
        {isBlockedAlert && (
          <div
            role="alert"
            className="flex items-center gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <span className="font-semibold">Barreira CE (d:AlertaMarcarRegras): </span>
              Confirme a ciência das orientações marcando a caixa acima antes de iniciar a avaliação.
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500">
            {selectedMode === null
              ? 'Barreira PA ativa: selecione uma modalidade para habilitar o botão Iniciar.'
              : `Modalidade selecionada: ${selectedMode}`}
          </span>

          <button
            id="BTN_START_ASSESSMENT"
            type="button"
            disabled={selectedMode === null}
            onClick={() =>
              onDispatch({
                u_id: 'u:IniciarAvaliacao',
                target: 'BTN_START_ASSESSMENT',
                value: null,
              })
            }
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all ${
              selectedMode === null
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
            } ${lastTarget === 'BTN_START_ASSESSMENT' ? 'ring-4 ring-indigo-300' : ''}`}
          >
            <Play className="w-4 h-4" />
            Iniciar Avaliação
          </button>
        </div>
      </div>
    </div>
  );
}
