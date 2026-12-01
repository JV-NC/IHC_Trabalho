import React from 'react';
import {
  Compass,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  Play,
  CheckCircle2,
  Clock,
  BarChart2,
} from 'lucide-react';

const RIASEC_PILLS = [
  { code: 'R', name: 'Realista', color: 'bg-sky-500/20 text-sky-100 border-sky-400/30' },
  { code: 'I', name: 'Investigativo', color: 'bg-indigo-400/25 text-indigo-100 border-indigo-300/30' },
  { code: 'A', name: 'Artístico', color: 'bg-purple-400/25 text-purple-100 border-purple-300/30' },
  { code: 'S', name: 'Social', color: 'bg-emerald-400/25 text-emerald-100 border-emerald-300/30' },
  { code: 'E', name: 'Empreendedor', color: 'bg-orange-400/25 text-orange-100 border-orange-300/30' },
  { code: 'C', name: 'Convencional', color: 'bg-slate-400/25 text-slate-100 border-slate-300/30' },
];

export default function ScreenS1Onboarding({ state, onDispatch }) {
  const selectedMode = state.flags.selected_mode;
  const rulesChecked = state.flags.rules_checked;
  const isBlockedAlert = state.lastDesignerUtterance === 'd:AlertaMarcarRegras';
  const lastTarget = state.lastTarget;
  const isFull60 = state.taskId === 'FULL_60';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Hero Product Header */}
      <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-violet-900 rounded-2xl p-7 text-white shadow-lg space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-white/15 rounded-2xl backdrop-blur-sm shrink-0">
            <Compass className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Teste Vocacional Baseado na Teoria de John Holland
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
              Descubra Seu Padrão Vocacional RIASEC
            </h1>
          </div>
        </div>

        <p className="text-indigo-100 text-sm leading-relaxed">
          Avalie seu grau de afinidade com atividades reais do mundo do trabalho. Ao final,
          mapeamos suas <strong>6 dimensões ocupacionais</strong>, revelamos seu{' '}
          <strong>Código Holland de 3 letras</strong> com <strong>Gráfico de Radar</strong> e
          apresentamos carreiras, áreas e ambientes de trabalho alinhados ao seu perfil.
        </p>

        {/* 6 RIASEC Dimension Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {RIASEC_PILLS.map((p) => (
            <span
              key={p.code}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${p.color}`}
            >
              <strong>{p.code}</strong> • {p.name}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs text-indigo-100">
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
            <Clock className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{isFull60 ? '60 questões (~8 minutos)' : 'Bateria experimental calibrada'}</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
            <BarChart2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Gráfico de Radar + Código 3 Letras</span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
            <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Relatório de Carreiras Aplicável</span>
          </div>
        </div>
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
          <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            1. Escolha o Formato da Bateria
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
                value: 'COMPLETA',
              })
            }
            className={`text-left p-4 rounded-xl border-2 transition-all ${
              selectedMode === 'COMPLETA'
                ? 'border-indigo-600 bg-indigo-50/70 shadow-sm'
                : 'border-slate-200 hover:border-indigo-300 bg-slate-50/40'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-slate-900">
                {isFull60 ? 'Bateria Completa (60 Perguntas)' : 'Jornada Completa'}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  selectedMode === 'COMPLETA'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                Recomendada
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isFull60
                ? 'Padrão clássico com 60 atividades (10 por polo RIASEC em 10 etapas de 6 itens) para máxima precisão no Gráfico de Radar.'
                : 'Inclui avaliação completa dos itens vocacionais e diagnóstico estruturado.'}
            </p>
          </button>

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
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-bold text-slate-900">
                {isFull60 ? 'Versão Expressa (18 Perguntas)' : 'Trilha Rápida'}
              </span>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                  selectedMode === 'RAPIDA'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
              >
                ~3 min
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isFull60
                ? 'Triagem concisa com 18 atividades balanceadas (3 etapas de 6 itens) gerando Radar e Código Holland.'
                : 'Triagem ágil com cartões essenciais para mapear seus polos dominantes.'}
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
                <span className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  2. Como responder com precisão
                </span>
                <span className="text-xs font-mono text-slate-400">CHK_ACK_RULES</span>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Responda pensando no quanto você <strong>gostaria de realizar</strong> cada
                atividade (e não apenas em remuneração). Você pode consultar explicações
                práticas em <strong>Explicar Termos</strong> e marcar itens com dúvida para revisar antes de concluir.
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
              <span className="font-semibold">Atenção: </span>
              Marque a caixa de ciência das orientações acima para iniciar o teste vocacional.
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-500">
            {selectedMode === null
              ? 'Selecione um formato acima para habilitar o início.'
              : isFull60
              ? `Formato selecionado: ${
                  selectedMode === 'COMPLETA' ? '60 Perguntas (10 etapas)' : '18 Perguntas (3 etapas)'
                }`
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
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all ${
              selectedMode === null
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md hover:shadow-lg'
            } ${lastTarget === 'BTN_START_ASSESSMENT' ? 'ring-4 ring-indigo-300' : ''}`}
          >
            <Play className="w-4 h-4" />
            Começar Teste Vocacional
          </button>
        </div>
      </div>
    </div>
  );
}
