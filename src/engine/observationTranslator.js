/**
 * Observation Translator (s_t -> o_t) with Sign Parity & Strict Information Boundary
 * Section 4.1 & 4.2 of plano_de_desenvolvimento_e_arquitetura_uxagent.md
 */

import { renderVisibleItemText } from './mechanisms.js';
import {
  computeHexScores,
  getEffectiveTotalSteps,
  getStepSummaryList,
  getValidUtterances,
} from './molicMachine.js';
import { RIASEC_LABELS } from '../data/personaConfig.js';

const FORBIDDEN_KEYS = new Set([
  'E_t',
  'E0',
  'theta',
  'alpha',
  'theta_sat',
  'k_trunc',
  'kappa_wm',
  'p0',
  'beta',
  'tau_amb',
  'gamma_sup',
  'delta_jump',
  'tau_hes',
  'polo_riasec',
  'jargon_score',
  'jargon_term',
  'is_inverted',
  'expected_likert',
  'is_target_ia',
  'klm',
  'anomalousCardIds',
]);

/**
 * Runtime assertion ensuring zero leakage of internal parameters or hidden labels in o_t
 */
export function assertInformationBoundary(obj, path = 'o_t') {
  if (!obj || typeof obj !== 'object') return true;
  for (const [key, val] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`Violação da Fronteira de Informação detectada em ${path}.${key}`);
    }
    if (val && typeof val === 'object') {
      assertInformationBoundary(val, `${path}.${key}`);
    }
  }
  return true;
}

export const L3_HELP_TOPICS = [
  {
    id: 'L3_MODELO',
    title: '1. Como funciona o perfil vocacional RIASEC?',
    body: 'As cartas avaliam 6 dimensoes de interesse (Realista, Investigativo, Artistico, Social, Empreendedor e Convencional) em etapas curtas, sem rotulos ocultos.',
  },
  {
    id: 'L3_ESCALA_SUPORTE',
    title: '2. Escala Likert (1..5), Glossario (?) e Ler mais',
    body: 'Use 1 (Detesto) a 5 (Adoro). Se houver termo tecnico destacado, clique em "?" (TOOLTIP) para traducao cotidiana; se o enunciado estiver resumido, clique em "Ler mais" (EXPANDIR).',
  },
  {
    id: 'L3_DUVIDA_GAVETA',
    title: '3. Marcacao de Duvida e Gaveta Lateral Resumo',
    body: 'Marque "Duvida" em qualquer cartao incerto para seguir em frente e utilize o botao "Resumo" (SummaryDrawer) para saltar diretamente a etapas com pendencias.',
  },
  {
    id: 'L3_DILEMA_EMPATE',
    title: '4. Dilema 7->3 e Desempate no Grafico Hexagonal',
    body: 'No Dilema, aloque exatamente 3 trilhas prioritarias (Slots 1 a 3). No Radar final, caso haja empate tecnico, inspecione os polos em conflito e revise os cartoes pela Gaveta antes de finalizar.',
  },
];

/**
 * Translate internal state s_t into sanitized observation o_t for LLM / UI parity
 */
export function buildObservation(state) {
  const validUtterances = getValidUtterances(state);
  const stepSummary = getStepSummaryList(state);

  const observation = {
    scene: state.helpModalOpen
      ? 'SCENE_HELP_L3'
      : state.drawerOpen
      ? 'SCENE_S3_DRAWER'
      : state.scene,
    underlying_scene: state.scene,
    system_feedback: state.lastDesignerUtterance,
    drawer_open: state.drawerOpen,
    help_modal_open: Boolean(state.helpModalOpen),
    screen_content: {},
    available_utterances: validUtterances,
  };

  if (state.helpModalOpen) {
    observation.screen_content = {
      component_id: 'MODAL_HELP_L3',
      title: 'Ajuda Geral e Guia de Interacao (Camada L3)',
      topics: L3_HELP_TOPICS,
      hint: 'Consulte o topico necessario e acione u:FecharAjudaGeral para retornar a tarefa exatamente de onde parou.',
    };
  } else if (state.drawerOpen) {
    observation.screen_content = {
      component_id: 'DRAWER_SUMMARY',
      title: 'Resumo de Progresso e Alertas das Etapas',
      steps_overview: stepSummary.map((s) => ({
        step: s.step,
        progress: `${s.answeredCards}/${s.totalCards} respondidos`,
        badges: s.badges,
        direct_jump_enabled: Boolean(state.mechanisms.M4),
      })),
      hint: state.mechanisms.M4
        ? 'Use u:SaltarParaEtapa(step) para ir direto a qualquer etapa com alerta DOUBT, INCOMPLETE ou TIE.'
        : 'Atalhos de salto direto indisponíveis nesta versão; feche o resumo e navegue pelas etapas.',
    };
  } else if (state.scene === 'SCENE_S1_ONBOARD') {
    observation.screen_content = {
      title: 'Bem-vindo à Avaliação Vocacional Interativa',
      selected_mode: state.flags.selected_mode,
      rules_acknowledged: state.flags.rules_checked,
      start_button_enabled: state.flags.selected_mode !== null,
      instructions:
        'Selecione uma modalidade (RAPIDA ou COMPLETA), marque ciência das regras e inicie a avaliação.',
    };
  } else if (state.scene === 'SCENE_S2_STEP') {
    const effTotalSteps = getEffectiveTotalSteps(state);
    const stepCards = state.taskSpec.steps[state.currentStep] || [];
    const activeDoubtsCount = stepSummary.reduce(
      (acc, s) => acc + (s.badges.includes('DOUBT') ? 1 : 0),
      0
    );

    observation.screen_content = {
      progress_bar: `Etapa ${state.currentStep} de ${effTotalSteps}`,
      current_step: state.currentStep,
      total_steps: effTotalSteps,
      global_alerts:
        activeDoubtsCount > 0
          ? `Há ${activeDoubtsCount} etapa(s) com dúvida marcada (consulte u:AbrirResumo para revisar antes de finalizar o bloco).`
          : 'Nenhuma dúvida pendente.',
      cards: stepCards.map((cDef) => {
        const cState = state.cardStates[cDef.id];
        const rendered = renderVisibleItemText(
          cState,
          cDef,
          state.E_t,
          state.theta,
          state.mechanisms
        );
        const cardObs = {
          id: cDef.id,
          visible_text: rendered.visibleText,
          selected_likert: cState.likert,
          likert_scale_legend: '1=Detesto, 2=Não gosto, 3=Neutro, 4=Gosto, 5=Adoro',
          doubt_flagged: cState.flag_doubt,
          can_expand_more: rendered.isTruncated,
        };
        // Tooltip content ONLY injected after explicit u:PedirAjuda(TOOLTIP, id)
        if (cState.tooltip_open || cState.tooltip_read) {
          cardObs.tooltip_explanation = cDef.tooltip;
          cardObs.tooltip_is_open = cState.tooltip_open;
        }
        return cardObs;
      }),
    };
  } else if (state.scene === 'SCENE_S3_DILEMMA') {
    const candidates = state.taskSpec.candidates || [];
    const allocatedIds = new Set(Object.values(state.dilemmaSlots).filter(Boolean));

    observation.screen_content = {
      title: 'Matriz de Dilema de Carreira — Escolha 3 Trilhas Prioritárias',
      rank_slots: {
        SLOT_1: state.dilemmaSlots[1],
        SLOT_2: state.dilemmaSlots[2],
        SLOT_3: state.dilemmaSlots[3],
      },
      candidates: candidates.map((cand) => {
        const cState = state.candidateStates[cand.id];
        const rendered = renderVisibleItemText(
          cState,
          cand,
          state.E_t,
          state.theta,
          state.mechanisms
        );
        const candObs = {
          id: cand.id,
          title: cand.title,
          visible_text: rendered.visibleText,
          already_allocated: allocatedIds.has(cand.id),
          can_expand_more: rendered.isTruncated,
        };
        if (cState.tooltip_open || cState.tooltip_read) {
          candObs.tooltip_explanation = cand.tooltip;
          candObs.tooltip_is_open = cState.tooltip_open;
        }
        return candObs;
      }),
    };
  } else if (state.scene === 'SCENE_S4_HEX') {
    const hex = computeHexScores(state);
    let inspectedDetails = null;
    if (state.activeHexInspection) {
      const p = state.activeHexInspection;
      inspectedDetails = {
        pole: p,
        name: RIASEC_LABELS[p]?.name,
        description: RIASEC_LABELS[p]?.desc,
        current_score: hex.scores[p],
      };
    }

    observation.screen_content = {
      title: 'Resultado Vocacional — Perfil Hexagonal RIASEC',
      hex_scores: hex.scores,
      tie_detected: hex.tieDetected,
      alert_tie_banner: hex.tieDetected
        ? `ALERTA DE EMPATE TÉCNICO (${hex.topPoles
            .map((p) => `${p}=${hex.scores[p]}`)
            .join(' vs ')}): O botão Finalizar está bloqueado. Revise suas respostas nas etapas anteriores (abra o Resumo em u:AbrirResumo para localizar etapas com badge TIE e verificar se algum cartão truncado ou com termo técnico recebeu nota alta por engano).`
        : 'Perfil principal definido sem empates! Você já pode acionar u:FinalizarAvaliacao.',
      inspected_node: inspectedDetails,
      finish_button_enabled: !hex.tieDetected,
    };
  }

  assertInformationBoundary(observation);
  return observation;
}
