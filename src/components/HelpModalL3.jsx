import React from 'react';
import { HelpCircle, X, BookOpen } from 'lucide-react';
import { L3_HELP_TOPICS } from '../engine/observationTranslator.js';

export default function HelpModalL3({ state, onDispatch }) {
  if (!state.helpModalOpen) return null;

  const handleClose = () => {
    onDispatch({
      u_id: 'u:FecharAjudaGeral',
      target: 'MODAL_HELP_L3',
      value: null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-l3-title"
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 id="help-l3-title" className="text-base font-bold">
                Ajuda Geral e Guia de Interação (Camada L3)
              </h2>
              <p className="text-xs text-slate-400">
                Suporte procedimental sob demanda — retorno direto para{' '}
                <span className="font-mono text-indigo-300">{state.scene}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            title="Fechar ajuda (u:FecharAjudaGeral)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {L3_HELP_TOPICS.map((topic) => (
            <div
              key={topic.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600 shrink-0" />
                {topic.title}
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed">{topic.body}</p>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 font-mono">
            Camada L3 • Mesma informação visual e estrutural (o_t)
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm"
          >
            Entendi, voltar à tarefa
          </button>
        </div>
      </div>
    </div>
  );
}
