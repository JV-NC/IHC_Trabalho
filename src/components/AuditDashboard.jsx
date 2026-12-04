import React from 'react';
import {
  X,
  Download,
  Trash2,
  CheckCircle2,
  XCircle,
  BarChart3,
  AlertTriangle,
  FileJson,
} from 'lucide-react';
import { computeSessionMetrics } from '../engine/verifierAndMac.js';

const MAC_CATEGORIES = [
  {
    key: 'O que é isso?',
    desc: 'Acionamento explícito de suporte semântico/expansão (TOOLTIP, EXPANDIR ou Hex).',
  },
  {
    key: 'Socorro!',
    desc: 'Abertura explícita da ajuda geral procedimental (Camada L3 / u:AbrirAjudaGeral).',
  },
  {
    key: 'Epa!',
    desc: 'Autocorreção observável em até 2 passos no mesmo alvo ou LimparSlots.',
  },
  {
    key: 'Por que não funciona?',
    desc: 'Tentativa de ação bloqueada por barreiras CE/PA da máquina MoLIC.',
  },
  {
    key: 'Vai de outro jeito.',
    desc: 'Navegação sequencial custosa (>=2 RetrocederEtapa seguidos quando |Δstep|>=2).',
  },
  {
    key: 'Pra mim está bom.',
    desc: 'Conclusão normal da tarefa com falha no verificador externo (external_success=false).',
  },
  {
    key: 'Desisto.',
    desc: 'Abandono explícito da tarefa ou atingimento do teto máximo A_max.',
  },
  {
    key: 'Cadê?',
    desc: 'Abertura da gaveta Resumo seguida imediatamente por fechamento sem salto.',
  },
  {
    key: 'Onde estou?',
    desc: 'Abertura da gaveta Resumo logo após mudança de etapa sem interação nos cartões.',
  },
  {
    key: 'Assim não dá!',
    desc: 'Limpeza de slots ou >=3 alterações Likert consecutivas na mesma etapa.',
  },
];

export default function AuditDashboard({
  isOpen,
  onClose,
  currentState,
  completedRuns,
  storedEvents,
  onDownloadCurrentJsonl,
  onDownloadAllJsonl,
  onClearLogs,
}) {
  if (!isOpen) return null;

  const currentMetrics = computeSessionMetrics(currentState);
  const runsToDisplay = [
    currentMetrics,
    ...completedRuns.filter((r) => r.sessionId !== currentMetrics.sessionId).reverse(),
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-base font-bold">
                Painel de Instrumentação, Métricas KLM e Rupturas MAC
              </h2>
              <p className="text-xs text-slate-400">
                Auditoria determinística em tempo real • Esquema unificado Humano & UXAgent (.jsonl)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDownloadCurrentJsonl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              <FileJson className="w-3.5 h-3.5" />
              Baixar Sessão Atual (.jsonl)
            </button>

            <button
              type="button"
              onClick={onDownloadAllJsonl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar Histórico Completo ({storedEvents.length} eventos)
            </button>

            <button
              type="button"
              onClick={onClearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 text-xs font-semibold text-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar Logs
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Norma Aula 17 (Dicionário Operacional):</strong> Métricas objetivas derivadas dos logs{' '}
              <code>.jsonl</code>. <strong>Satisfação subjetiva excluída no agente proxy</strong> (autorrelato do LLM inválido).
            </span>
            <span className="font-mono text-indigo-700">L_sys separado de T_sim</span>
          </div>

          {/* 1. Quantitative Metrics vs KLM Baseline Table */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800">
              1. Métricas Comportamentais vs. Linha de Base Analítica KLM
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 font-semibold">
                    <th className="py-2.5 px-3">Sessão / Origem</th>
                    <th className="py-2.5 px-3">Tarefa</th>
                    <th className="py-2.5 px-3">Condição</th>
                    <th className="py-2.5 px-3">Seed</th>
                    <th className="py-2.5 px-3 text-center">Sucesso (S_τ)</th>
                    <th className="py-2.5 px-3 text-right">Taxa Erros (R_e)</th>
                    <th className="py-2.5 px-3 text-right">A_exec (vs KLM)</th>
                    <th className="py-2.5 px-3 text-right">A_nav (KLM)</th>
                    <th className="py-2.5 px-3 text-right">r_sup / U_exp</th>
                    <th className="py-2.5 px-3 text-right">T_sim (vs KLM)</th>
                    <th className="py-2.5 px-3 text-right">L_sys (ms)</th>
                    <th className="py-2.5 px-3 text-right">E_final</th>
                    <th className="py-2.5 px-3 text-right">MAC (10)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {runsToDisplay.map((m, i) => (
                    <tr
                      key={m.sessionId}
                      className={i === 0 ? 'bg-indigo-50/50 font-medium' : 'hover:bg-slate-50'}
                    >
                      <td className="py-2.5 px-3 font-mono text-[11px]">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded mr-1.5 text-[10px] font-bold ${
                            m.origin === 'human'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {m.origin === 'human' ? 'HUMAN' : 'SYNTH'}
                        </span>
                        {i === 0 ? '(Atual)' : m.sessionId.slice(-8)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{m.taskId}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{m.conditionId}</td>
                      <td className="py-2.5 px-3 font-mono">{m.seed}</td>
                      <td className="py-2.5 px-3 text-center">
                        {m.S_tau === 1 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> 1
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500 font-semibold">
                            <XCircle className="w-3.5 h-3.5 text-rose-500" /> 0
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{m.R_e}</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        <strong>{m.A_exec}</strong>{' '}
                        <span className="text-slate-400">
                          ({m.A_klm_esp}/{m.A_klm_sup})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        <strong>{m.A_nav}</strong>{' '}
                        <span className="text-slate-400">({m.A_nav_klm})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {m.r_sup === 'ND' ? 'ND' : `${Math.round(Number(m.r_sup) * 100)}%`}{' '}
                        <span className="text-slate-400">/ {m.U_exp ?? 0}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        <strong>{m.T_sim_s}s</strong>{' '}
                        <span className="text-slate-400">({m.T_klm_s}s)</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                        {m.L_sys_ms ?? 0}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{m.E_final}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">
                        {m.totalRuptures}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 2. MAC Ruptures Breakdown for Current Session */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              2. Contagem Determinística de Rupturas MAC (Sessão Atual)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MAC_CATEGORIES.map((cat) => {
                const count = currentState.macCounts[cat.key] || 0;
                return (
                  <div
                    key={cat.key}
                    className={`p-3.5 rounded-xl border ${
                      count > 0
                        ? 'border-amber-300 bg-amber-50/50'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900">"{cat.key}"</span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-xs font-bold ${
                          count > 0
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{cat.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Recent Transition Log Stream */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800">
              3. Trilha de Eventos da Sessão Atual ({currentState.history.length} passos)
            </h3>
            <div className="bg-slate-950 text-slate-200 rounded-xl p-4 font-mono text-[11px] max-h-64 overflow-y-auto space-y-1.5">
              {currentState.history.length === 0 ? (
                <div className="text-slate-500 italic">
                  Nenhuma ação registrada nesta sessão ainda. Interaja com a tela ou clique em Step / Auto-Run.
                </div>
              ) : (
                currentState.history.map((ev) => (
                  <div
                    key={ev.step_index}
                    className="border-b border-slate-800/80 pb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1"
                  >
                    <span className="text-slate-500">#{ev.step_index}</span>
                    <span className="text-indigo-300 font-semibold">
                      {ev.u_executed.u_id}
                      {ev.u_executed.target ? `(${ev.u_executed.target}` : '('}
                      {ev.u_executed.value !== null && ev.u_executed.value !== undefined
                        ? `${ev.u_executed.target ? ', ' : ''}${ev.u_executed.value})`
                        : ')'}
                    </span>
                    <span className="text-emerald-300">→ {ev.d_response}</span>
                    <span className="text-slate-400">
                      E_t: {ev.E_before}→{ev.E_after}
                    </span>
                    <span className="text-slate-400">t_sim: {ev.t_sim_ms}ms</span>
                    {ev.m2_injected && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-900 text-rose-200 font-bold">
                        M2:{ev.m2_injected}
                      </span>
                    )}
                    {ev.mac_ruptures.map((r, idx) => (
                      <span
                        key={idx}
                        className="px-1.5 py-0.5 rounded bg-amber-800/80 text-amber-200"
                      >
                        MAC: "{r}"
                      </span>
                    ))}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
