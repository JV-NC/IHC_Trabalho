import React, { useState } from 'react';
import {
  Bot,
  User,
  StepForward,
  Play,
  Pause,
  RotateCcw,
  KeyRound,
  BarChart3,
  Download,
  Eye,
  EyeOff,
  Gauge,
  PanelRightClose,
  PanelRightOpen,
  HelpCircle,
} from 'lucide-react';
import { TASKS_DATA } from '../data/tasksData.js';
import { EXPERIMENTAL_CONDITIONS } from '../data/personaConfig.js';

export default function ExperimentBar({
  origin,
  onChangeOrigin,
  taskId,
  onChangeTask,
  conditionId,
  onChangeCondition,
  seed,
  onChangeSeed,
  apiKey,
  onChangeApiKey,
  autoRunDelayMs,
  onChangeAutoRunDelay,
  showLiveMonitor,
  onToggleLiveMonitor,
  isAutoRunning,
  isStepBusy,
  isTerminated,
  onStepAgent,
  onToggleAutoRun,
  onResetSession,
  onOpenHelpL3,
  onOpenAudit,
  onDownloadJsonl,
  totalLoggedEvents,
}) {
  const [showKey, setShowKey] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-slate-100 border-b border-slate-800 shadow-md print:hidden">
      <div className="max-w-[1440px] mx-auto px-4 py-2.5 space-y-2">
        {/* Row 1: Brand + Mode Toggle + Audit & Export */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-600 text-[11px] font-mono font-bold tracking-wider">
                RIASEC • IHC
              </span>
              <span className="font-bold text-sm tracking-tight text-white">
                Plataforma Vocacional RIASEC + UXAgent
              </span>
            </div>

            {/* Mode Switcher: Human vs UXAgent */}
            <div className="inline-flex rounded-xl bg-slate-800 p-1 border border-slate-700">
              <button
                type="button"
                onClick={() => onChangeOrigin('human')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  origin === 'human'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                Modo Usuário (Humano)
              </button>
              <button
                type="button"
                onClick={() => onChangeOrigin('synthetic')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  origin === 'synthetic'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="w-3.5 h-3.5" />
                Modo UXAgent
              </button>
            </div>
          </div>

          {/* Right Controls: Monitor Toggle + API Key + Audit Modal + Export JSONL */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleLiveMonitor}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-300 transition-colors"
              title="Exibir ou ocultar o painel lateral de telemetria IHC"
            >
              {showLiveMonitor ? (
                <PanelRightClose className="w-3.5 h-3.5 text-indigo-400" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5 text-indigo-400" />
              )}
              {showLiveMonitor ? 'Ocultar Telemetria' : 'Ver Telemetria IHC'}
            </button>

            {origin === 'synthetic' && (
              <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1 gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => onChangeApiKey(e.target.value)}
                  placeholder="Gemini API Key (vazio = Mock)"
                  className="bg-transparent text-xs text-slate-100 placeholder-slate-400 focus:outline-none w-44"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="text-slate-400 hover:text-slate-200"
                  title={showKey ? 'Ocultar chave' : 'Mostrar chave'}
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    apiKey.trim()
                      ? 'bg-emerald-900/70 text-emerald-300 border border-emerald-700'
                      : 'bg-amber-900/60 text-amber-300 border border-amber-700'
                  }`}
                >
                  {apiKey.trim() ? 'GEMINI-2.5' : 'MOCK'}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={isTerminated}
              onClick={onOpenHelpL3}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                isTerminated
                  ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-sky-300'
              }`}
              title="Abrir guia de ajuda procedimental (Camada L3 / u:AbrirAjudaGeral)"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Ajuda (L3)
            </button>

            <button
              type="button"
              onClick={onOpenAudit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-indigo-300 transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              Auditoria ({totalLoggedEvents})
            </button>

            <button
              type="button"
              onClick={onDownloadJsonl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              .jsonl
            </button>
          </div>
        </div>

        {/* Row 2: Evaluation Battery / Task + Experimental Condition + Step/Auto/Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-800/90">
          <div className="flex flex-wrap items-center gap-2">
            {/* Task Selector */}
            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="font-semibold text-slate-400">Avaliação / Cenário:</span>
              <select
                value={taskId}
                onChange={(e) => onChangeTask(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-medium focus:outline-none focus:border-indigo-500"
              >
                {Object.values(TASKS_DATA).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.shortTitle}
                  </option>
                ))}
              </select>
            </label>

            {origin === 'synthetic' && (
              <>
                {/* Condition Selector */}
                <label className="flex items-center gap-1.5 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Condição:</span>
                  <select
                    value={conditionId}
                    onChange={(e) => onChangeCondition(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white font-medium focus:outline-none focus:border-indigo-500"
                  >
                    {Object.values(EXPERIMENTAL_CONDITIONS).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Seed Input */}
                <label className="flex items-center gap-1.5 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Seed:</span>
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => onChangeSeed(Number(e.target.value) || 1001)}
                    className="w-20 bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
                  />
                </label>

                {/* Speed Selector */}
                <label className="flex items-center gap-1 text-xs text-slate-300">
                  <Gauge className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={autoRunDelayMs}
                    onChange={(e) => onChangeAutoRunDelay(Number(e.target.value))}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono focus:outline-none"
                  >
                    <option value={800}>800ms (Demo)</option>
                    <option value={140}>140ms (Turbo 60q)</option>
                  </select>
                </label>
              </>
            )}
          </div>

          {/* Execution Buttons */}
          <div className="flex items-center gap-2">
            {origin === 'synthetic' && (
              <>
                <button
                  type="button"
                  disabled={isTerminated || isAutoRunning || isStepBusy}
                  onClick={onStepAgent}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isTerminated || isAutoRunning || isStepBusy
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                  }`}
                >
                  <StepForward className="w-3.5 h-3.5" />
                  {isStepBusy ? 'Pensando...' : 'Step'}
                </button>

                <button
                  type="button"
                  disabled={isTerminated && !isAutoRunning}
                  onClick={onToggleAutoRun}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isAutoRunning
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : isTerminated
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-violet-600 hover:bg-violet-500 text-white shadow-sm'
                  }`}
                >
                  {isAutoRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Auto-Run
                    </>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onResetSession}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
