import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Eye,
  Code2,
  Sparkles,
} from 'lucide-react';
import ExperimentBar from './components/ExperimentBar.jsx';
import ScreenS1Onboarding from './components/ScreenS1Onboarding.jsx';
import ScreenS2CardDeck from './components/ScreenS2CardDeck.jsx';
import ScreenS3Dilemma from './components/ScreenS3Dilemma.jsx';
import ScreenS4HexResults from './components/ScreenS4HexResults.jsx';
import SummaryDrawer from './components/SummaryDrawer.jsx';
import HelpModalL3 from './components/HelpModalL3.jsx';
import AuditDashboard from './components/AuditDashboard.jsx';

import {
  createInitialSessionState,
  stepMolicMachine,
} from './engine/molicMachine.js';
import { getActiveCDom, computePSlip } from './engine/mechanisms.js';
import { buildObservation } from './engine/observationTranslator.js';
import { computeSessionMetrics } from './engine/verifierAndMac.js';
import { requestAgentDecision } from './engine/llmAgent.js';
import {
  appendLogEvent,
  loadStoredEvents,
  loadStoredRuns,
  upsertCompletedRunSummary,
  clearAllStoredLogs,
  downloadJsonlFile,
} from './engine/logger.js';

const API_KEY_STORAGE = 'ihc_uxagent_gemini_api_key';

export default function App() {
  const [origin, setOrigin] = useState('human');
  const [taskId, setTaskId] = useState('FULL_60');
  const [conditionId, setConditionId] = useState('PERSONA_SP');
  const [seed, setSeed] = useState(1001);
  const [autoRunDelayMs, setAutoRunDelayMs] = useState(800);
  const [showLiveMonitor, setShowLiveMonitor] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    try {
      return window.sessionStorage.getItem(API_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });

  const initialBundle = useRef(null);
  if (!initialBundle.current) {
    initialBundle.current = createInitialSessionState({
      taskId: 'FULL_60',
      conditionId: 'PERSONA_SP',
      origin: 'human',
      seed: 1001,
    });
  }

  const [sessionState, setSessionState] = useState(initialBundle.current.state);
  const rngRef = useRef(initialBundle.current.rng);
  const agentMemoryRef = useRef({});
  const stateRef = useRef(sessionState);
  stateRef.current = sessionState;

  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [isStepBusy, setIsStepBusy] = useState(false);
  const [lastProvider, setLastProvider] = useState('Pronto');
  const [agentError, setAgentError] = useState(null);
  const [showObservationJson, setShowObservationJson] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);

  const [storedEvents, setStoredEvents] = useState(() => loadStoredEvents());
  const [completedRuns, setCompletedRuns] = useState(() => loadStoredRuns());

  const handleSaveApiKey = (val) => {
    setApiKey(val);
    try {
      window.sessionStorage.setItem(API_KEY_STORAGE, val);
    } catch {
      // ignore storage errors
    }
  };

  const resetWithConfig = useCallback((nextCfg) => {
    setIsAutoRunning(false);
    setIsStepBusy(false);
    setAgentError(null);
    agentMemoryRef.current = {};

    const bundle = createInitialSessionState(nextCfg);
    rngRef.current = bundle.rng;
    stateRef.current = bundle.state;
    setSessionState(bundle.state);
    setLastProvider('Sessão reiniciada');
  }, []);

  const handleChangeOrigin = (nextOrigin) => {
    setOrigin(nextOrigin);
    if (nextOrigin === 'synthetic') {
      setShowLiveMonitor(true);
    }
    resetWithConfig({ taskId, conditionId, origin: nextOrigin, seed });
  };

  const handleChangeTask = (nextTask) => {
    setTaskId(nextTask);
    resetWithConfig({ taskId: nextTask, conditionId, origin, seed });
  };

  const handleChangeCondition = (nextCond) => {
    setConditionId(nextCond);
    resetWithConfig({ taskId, conditionId: nextCond, origin, seed });
  };

  const handleChangeSeed = (nextSeed) => {
    setSeed(nextSeed);
    resetWithConfig({ taskId, conditionId, origin, seed: nextSeed });
  };

  const dispatchUtterance = useCallback((utterance, meta = {}) => {
    const current = stateRef.current;
    if (current.terminated) return current;

    const { nextState, logEntry } = stepMolicMachine(
      current,
      utterance,
      rngRef.current,
      meta
    );

    stateRef.current = nextState;
    setSessionState(nextState);

    if (logEntry) {
      appendLogEvent(logEntry);
      setStoredEvents((prev) => [...prev, logEntry]);
    }

    if (nextState.terminated) {
      setIsAutoRunning(false);
      const summary = computeSessionMetrics(nextState);
      upsertCompletedRunSummary(summary);
      setCompletedRuns(loadStoredRuns());
    }

    return nextState;
  }, []);

  const executeSingleAgentStep = useCallback(async () => {
    const current = stateRef.current;
    if (current.terminated || isStepBusy) return;

    setIsStepBusy(true);
    setAgentError(null);

    try {
      const observation = buildObservation(current);
      const recentTrace = current.history.slice(-6).map((h) => ({
        step: h.step_index,
        u_executed: h.u_executed,
        d_response: h.d_response,
      }));

      const decision = await requestAgentDecision({
        observation,
        recentTrace,
        apiKey,
        agentMemory: agentMemoryRef.current,
        useMockFallback: true,
      });

      agentMemoryRef.current = decision.nextMemory || {};
      setLastProvider(decision.provider);
      dispatchUtterance(decision.utterance, {
        apiLatencyMs: decision.apiLatencyMs || 0,
      });
    } catch (err) {
      setAgentError(err.message || 'Erro ao executar passo do agente');
      setIsAutoRunning(false);
    } finally {
      setIsStepBusy(false);
    }
  }, [apiKey, dispatchUtterance, isStepBusy]);

  // Auto-Run timer (~800ms visual delay between steps)
  useEffect(() => {
    if (!isAutoRunning) return undefined;
    if (sessionState.terminated) {
      setIsAutoRunning(false);
      return undefined;
    }

    const timer = setTimeout(() => {
      if (!isStepBusy && !stateRef.current.terminated) {
        executeSingleAgentStep();
      }
    }, autoRunDelayMs);

    return () => clearTimeout(timer);
  }, [isAutoRunning, isStepBusy, sessionState, executeSingleAgentStep, autoRunDelayMs]);

  const activeCDom = getActiveCDom(sessionState);
  const currentPSlip = computePSlip(
    sessionState.E_t,
    activeCDom,
    sessionState.theta,
    sessionState.mechanisms
  );
  const currentObservation = buildObservation(sessionState);
  const energyPct = Math.round(sessionState.E_t * 100);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <ExperimentBar
        origin={origin}
        onChangeOrigin={handleChangeOrigin}
        taskId={taskId}
        onChangeTask={handleChangeTask}
        conditionId={conditionId}
        onChangeCondition={handleChangeCondition}
        seed={seed}
        onChangeSeed={handleChangeSeed}
        apiKey={apiKey}
        onChangeApiKey={handleSaveApiKey}
        autoRunDelayMs={autoRunDelayMs}
        onChangeAutoRunDelay={setAutoRunDelayMs}
        showLiveMonitor={showLiveMonitor}
        onToggleLiveMonitor={() => setShowLiveMonitor((v) => !v)}
        isAutoRunning={isAutoRunning}
        isStepBusy={isStepBusy}
        isTerminated={sessionState.terminated}
        onStepAgent={executeSingleAgentStep}
        onToggleAutoRun={() => setIsAutoRunning((v) => !v)}
        onResetSession={() =>
          resetWithConfig({ taskId, conditionId, origin, seed })
        }
        onOpenHelpL3={() =>
          dispatchUtterance({
            u_id: 'u:AbrirAjudaGeral',
            target: 'BTN_GLOBAL_HELP',
            value: null,
          })
        }
        onOpenAudit={() => setIsAuditOpen(true)}
        onDownloadJsonl={() =>
          downloadJsonlFile(
            sessionState.history.length > 0 ? sessionState.history : storedEvents,
            `uxagent_${sessionState.taskId}_${sessionState.conditionId}`
          )
        }
        totalLoggedEvents={storedEvents.length}
      />

      {/* Main Split Layout: Interactive Vocational App + Optional Live IHC Monitor */}
      <div
        className={`max-w-[1440px] w-full mx-auto px-4 py-6 flex-1 grid grid-cols-1 ${
          showLiveMonitor ? 'xl:grid-cols-12' : 'xl:grid-cols-1 max-w-5xl'
        } gap-6 items-start`}
      >
        {/* Left/Center: Active Vocational Screen S1..S4 */}
        <main className={showLiveMonitor ? 'xl:col-span-8 space-y-5' : 'space-y-5'}>
          {/* Task Context Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-indigo-600">
                {sessionState.taskSpec.title}
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                {sessionState.taskSpec.description}
              </p>
            </div>
            <span
              className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-full ${
                origin === 'human'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-indigo-100 text-indigo-800'
              }`}
            >
              origin: "{origin}"
            </span>
          </div>

          {/* Termination / External Verifier Result Banner */}
          {sessionState.terminated && (
            <div
              className={`rounded-2xl border-2 p-5 shadow-sm flex flex-wrap items-start justify-between gap-4 ${
                sessionState.verification.success
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : 'bg-rose-50 border-rose-400 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {sessionState.verification.success ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <h3 className="text-base font-bold">
                    {sessionState.verification.success
                      ? `Tarefa ${sessionState.taskId} Concluída com Sucesso pelo Critério Externo (S_τ = 1)`
                      : `Tarefa ${sessionState.taskId} Encerrada sem Atingir Critério Externo (S_τ = 0)`}
                  </h3>
                  <p className="text-xs mt-1 opacity-90 font-mono">
                    Motivo: {sessionState.terminationReason} • Passos (A_exec):{' '}
                    {sessionState.stepCount} • Tempo Simulado:{' '}
                    {(sessionState.simTimeTotalMs / 1000).toFixed(1)}s
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAuditOpen(true)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
              >
                Ver Métricas vs. KLM
              </button>
            </div>
          )}

          {agentError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-900">
              <strong>Erro do Agente:</strong> {agentError}
            </div>
          )}

          {/* Render Active MoLIC Screen */}
          {sessionState.scene === 'SCENE_S1_ONBOARD' && (
            <ScreenS1Onboarding
              state={sessionState}
              onDispatch={dispatchUtterance}
            />
          )}
          {sessionState.scene === 'SCENE_S2_STEP' && (
            <ScreenS2CardDeck
              state={sessionState}
              onDispatch={dispatchUtterance}
            />
          )}
          {sessionState.scene === 'SCENE_S3_DILEMMA' && (
            <ScreenS3Dilemma
              state={sessionState}
              onDispatch={dispatchUtterance}
            />
          )}
          {sessionState.scene === 'SCENE_S4_HEX' && (
            <ScreenS4HexResults
              state={sessionState}
              onDispatch={dispatchUtterance}
            />
          )}
        </main>

        {/* Right Column: Live IHC & UXAgent Telemetry Monitor */}
        {showLiveMonitor && (
          <aside className="xl:col-span-4 space-y-4 print:hidden">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                Monitor IHC ao Vivo
              </h2>
              <span className="text-[11px] font-mono text-slate-500">
                Passo #{sessionState.stepCount}/{sessionState.taskSpec.klm.A_max}
              </span>
            </div>

            {/* E_t Cognitive Reserve Meter */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-violet-600" />
                  Reserva Cognitiva (E_t)
                </span>
                <span className="font-mono font-bold text-slate-900">
                  {sessionState.E_t.toFixed(3)}{' '}
                  <span className="text-slate-400 font-normal">
                    (θ_sat={sessionState.theta.theta_sat})
                  </span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    sessionState.E_t < sessionState.theta.theta_sat
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${energyPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono pt-0.5">
                <span>C_dom: {activeCDom} (κ_wm={sessionState.theta.kappa_wm})</span>
                <span>p_slip: {currentPSlip}</span>
                <span>k_trunc: {sessionState.theta.k_trunc}w</span>
              </div>
            </div>

            {/* Active Mechanisms Pill Bar */}
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {['M1', 'M2', 'M3', 'M4'].map((mKey) => {
                const active = Boolean(sessionState.mechanisms[mKey]);
                return (
                  <div
                    key={mKey}
                    className={`text-center py-1 rounded-lg font-mono text-[11px] font-bold border ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                        : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
                    }`}
                  >
                    {mKey}:{active ? 'ON' : 'OFF'}
                  </div>
                );
              })}
            </div>

            {/* Last MoLIC Dialogue Pair (u: -> d:) */}
            <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs space-y-2">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>DIÁLOGO MoLIC ATUAL</span>
                <span className="text-indigo-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {lastProvider}
                </span>
              </div>
              <div className="text-indigo-300 break-all">
                <span className="text-slate-400">u: </span>
                {sessionState.lastUserUtterance
                  ? `${sessionState.lastUserUtterance.u_id}(${
                      sessionState.lastUserUtterance.target || ''
                    }${
                      sessionState.lastUserUtterance.value !== null &&
                      sessionState.lastUserUtterance.value !== undefined
                        ? `${sessionState.lastUserUtterance.target ? ', ' : ''}${
                            sessionState.lastUserUtterance.value
                          }`
                        : ''
                    })`
                  : '— aguardando —'}
              </div>
              <div className="text-emerald-300 break-all">
                <span className="text-slate-400">d: </span>
                {sessionState.lastDesignerUtterance}
              </div>
            </div>

            {/* Live MAC Rupture Counters */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                Rupturas MAC Detectadas
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(sessionState.macCounts).map(([label, count]) => (
                  <div
                    key={label}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between ${
                      count > 0
                        ? 'bg-amber-50 border-amber-300 text-amber-950 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="truncate pr-1">"{label}"</span>
                    <span className="font-mono font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* External Verifier Live Predicates */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">Verificador Externo</span>
                <span
                  className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full ${
                    sessionState.verification.success
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {sessionState.verification.success ? 'SUCESSO (1)' : 'PENDENTE (0)'}
                </span>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 font-mono text-[11px] text-slate-700 space-y-1">
                {Object.entries(sessionState.verification.details || {}).map(
                  ([k, v]) => (
                    <div key={k} className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">{k}:</span>
                      <span className="font-semibold">
                        {typeof v === 'boolean' ? (v ? 'true' : 'false') : JSON.stringify(v)}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Toggleable o_t Boundary Inspector */}
            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowObservationJson((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
              >
                {showObservationJson ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <Code2 className="w-3.5 h-3.5" />
                )}
                {showObservationJson
                  ? 'Ocultar Observação Blindada (o_t)'
                  : 'Inspecionar Fronteira de Informação (o_t)'}
              </button>

              {showObservationJson && (
                <pre className="mt-2 p-3 rounded-xl bg-slate-950 text-emerald-300 font-mono text-[10px] max-h-64 overflow-auto">
                  {JSON.stringify(currentObservation, null, 2)}
                </pre>
              )}
            </div>
          </div>
          </aside>
        )}
      </div>

      {/* Ubiquitous Summary Drawer (M4) & Layer L3 Help Modal */}
      <SummaryDrawer state={sessionState} onDispatch={dispatchUtterance} />
      <HelpModalL3 state={sessionState} onDispatch={dispatchUtterance} />

      {/* Audit & Metrics Modal */}
      <AuditDashboard
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        currentState={sessionState}
        completedRuns={completedRuns}
        storedEvents={storedEvents}
        onDownloadCurrentJsonl={() =>
          downloadJsonlFile(
            sessionState.history,
            `uxagent_sessao_${sessionState.taskId}_${sessionState.conditionId}`
          )
        }
        onDownloadAllJsonl={() =>
          downloadJsonlFile(storedEvents, 'uxagent_historico_completo')
        }
        onClearLogs={() => {
          clearAllStoredLogs();
          setStoredEvents([]);
          setCompletedRuns([]);
        }}
      />
    </div>
  );
}
