/**
 * MoLIC State Machine (S1..S4 + Ubiquitous Summary Drawer)
 * Implements U_valid(s_t), PA/CE barriers, designer utterances (d:), and state transitions.
 */

import { TASKS_DATA } from '../data/tasksData.js';
import { EXPERIMENTAL_CONDITIONS } from '../data/personaConfig.js';
import { createPRNG } from './prng.js';
import {
  sampleThetaParameters,
  applyCognitiveDecayForItem,
  maybeApplyM2Perturbation,
  computeSimulatedStepTimeMs,
  checkM1Truncation,
  checkM3JargonMask,
} from './mechanisms.js';
import {
  createInitialMacCounts,
  evaluateExternalSuccess,
  detectMacRupturesForTransition,
} from './verifierAndMac.js';

export function getEffectiveTotalSteps(state) {
  return state.activeTotalSteps || state.taskSpec.totalSteps || 1;
}

export function computeHexScores(state) {
  const base = state.taskSpec.baseScores || { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  const scores = { ...base };
  const cardCountByPole = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  let answeredCardCount = 0;
  const maxStep = getEffectiveTotalSteps(state);

  for (const [stepKey, stepCards] of Object.entries(state.taskSpec.steps || {})) {
    if (Number(stepKey) > maxStep) continue;
    for (const cardDef of stepCards) {
      const cState = state.cardStates[cardDef.id];
      if (cState && typeof cState.likert === 'number') {
        scores[cardDef.polo_riasec] = (scores[cardDef.polo_riasec] || 0) + cState.likert;
        cardCountByPole[cardDef.polo_riasec] =
          (cardCountByPole[cardDef.polo_riasec] || 0) + 1;
        answeredCardCount += 1;
      }
    }
  }

  const values = Object.values(scores);
  const maxScore = values.length > 0 ? Math.max(...values) : 0;
  const topPoles = Object.keys(scores).filter((p) => scores[p] === maxScore && maxScore > 0);
  // In FULL_60 human mode, two co-dominant poles (e.g. I=45, A=45) are valid co-leaders and shouldn't trap the user unless in V2 tie task
  const tieDetected =
    state.taskId === 'FULL_60' ? false : topPoles.length >= 2;

  return {
    scores,
    maxScore,
    topPoles,
    coLeaderTie: topPoles.length >= 2,
    tieDetected,
    cardCountByPole,
    answeredCardCount,
  };
}

export function getUnansweredCountInStep(state, stepNumber) {
  const cards = state.taskSpec.steps[stepNumber] || [];
  return cards.filter((c) => state.cardStates[c.id]?.likert === null).length;
}

export function getActiveDoubtCardIds(state) {
  const ids = [];
  const maxStep = getEffectiveTotalSteps(state);
  for (const [stepKey, stepCards] of Object.entries(state.taskSpec.steps || {})) {
    if (Number(stepKey) > maxStep) continue;
    for (const c of stepCards) {
      if (state.cardStates[c.id]?.flag_doubt) {
        ids.push(c.id);
      }
    }
  }
  return ids;
}

export function getStepSummaryList(state) {
  const hex = computeHexScores(state);
  const maxStep = getEffectiveTotalSteps(state);
  const stepNums = Object.keys(state.taskSpec.steps || {})
    .map(Number)
    .filter((n) => n <= maxStep)
    .sort((a, b) => a - b);

  return stepNums.map((stepNum) => {
    const cards = state.taskSpec.steps[stepNum] || [];
    const unanswered = cards.filter((c) => state.cardStates[c.id]?.likert === null).length;
    const hasDoubt = cards.some((c) => state.cardStates[c.id]?.flag_doubt);
    const badges = [];
    if (unanswered > 0) badges.push('INCOMPLETE');
    if (hasDoubt) badges.push('DOUBT');

    // TIE badge: highlights steps where high ratings (>=4) contribute to poles within technical tie margin (<=4 pts of top)
    const closeTopPoles = Object.keys(hex.scores).filter(
      (p) => hex.maxScore > 0 && hex.maxScore - hex.scores[p] <= 4 && p !== 'I'
    );
    if (hex.tieDetected || closeTopPoles.length > 0) {
      const targetPoles = hex.tieDetected ? hex.topPoles : closeTopPoles;
      const contributesHighToSecondPole = cards.some((c) => {
        const st = state.cardStates[c.id];
        return (
          st &&
          st.likert >= 4 &&
          targetPoles.includes(c.polo_riasec) &&
          c.polo_riasec !== 'I'
        );
      });
      if (contributesHighToSecondPole) {
        badges.push('TIE');
      }
    }

    return {
      step: stepNum,
      totalCards: cards.length,
      answeredCards: cards.length - unanswered,
      badges,
    };
  });
}

export function createInitialSessionState({
  taskId = 'C1',
  conditionId = 'PERSONA_SP',
  origin = 'synthetic',
  seed = 1001,
}) {
  const taskSpec = TASKS_DATA[taskId] || TASKS_DATA.C1;
  const condition =
    EXPERIMENTAL_CONDITIONS[conditionId] || EXPERIMENTAL_CONDITIONS.PERSONA_SP;
  const mechanisms =
    origin === 'human'
      ? { M1: true, M2: false, M3: false, M4: true }
      : { ...condition.mechanisms };

  const rng = createPRNG(seed);
  const theta = sampleThetaParameters(rng, condition.id);

  const cardStates = {};
  for (const stepCards of Object.values(taskSpec.steps || {})) {
    for (const c of stepCards) {
      cardStates[c.id] = {
        id: c.id,
        likert: c.initial_likert ?? null,
        initial_likert: c.initial_likert ?? null,
        flag_doubt: Boolean(c.initial_doubt),
        expanded: false,
        tooltip_open: false,
        tooltip_read: false,
        words_processed: 0,
      };
    }
  }

  const candidateStates = {};
  for (const cand of taskSpec.candidates || []) {
    candidateStates[cand.id] = {
      id: cand.id,
      expanded: false,
      tooltip_open: false,
      tooltip_read: false,
      words_processed: 0,
    };
  }

  const state = {
    sessionId: `${taskId}_${condition.id}_s${seed}_${Date.now()}`,
    taskId: taskSpec.id,
    taskSpec,
    conditionId: condition.id,
    origin,
    seed: Number(seed) || 1001,
    mechanisms,
    theta,
    scene: taskSpec.initialScene,
    currentStep: taskSpec.initialStep || 1,
    activeTotalSteps: taskSpec.totalSteps || 1,
    drawerOpen: false,
    helpModalOpen: false,
    E_t: taskSpec.E0,
    flags: { ...taskSpec.initialFlags },
    cardStates,
    candidateStates,
    dilemmaSlots: { 1: null, 2: null, 3: null },
    inspectedHexPoles: [],
    activeHexInspection: null,
    lastDesignerUtterance: 'd:CenaInicial Pronta',
    lastUserUtterance: null,
    lastTarget: null,
    stepCount: 0,
    navCount: 0,
    supCount: 0,
    consecutiveBackSteps: 0,
    stepBeforeBackChain: null,
    simTimeTotalMs: 0,
    terminated: false,
    abandoned: false,
    terminationReason: null,
    history: [],
    macCounts: createInitialMacCounts(),
  };

  // Apply initial reading load on initial visible scene items ONLY if entering fresh S2/S3?
  // Note: E0 in Section 6 (1.00, 0.64, 0.50, 0.48) already specifies exact starting E_0 at scene entry!
  state.verification = evaluateExternalSuccess(state);
  return { state, rng };
}

/**
 * Compute valid utterances U_valid(s_t) respecting MoLIC scenes, PA barriers, and M4 ablation
 */
export function getValidUtterances(state) {
  if (state.terminated) return [];

  // Ubiquitous General Help Modal (Layer L3)
  if (state.helpModalOpen) {
    return [
      {
        u_id: 'u:FecharAjudaGeral',
        target: 'MODAL_HELP_L3',
        value: null,
        description: 'Fechar o guia de ajuda geral (Camada L3)',
      },
    ];
  }

  // Ubiquitous Summary Drawer overlay (SCENE_S3_DRAWER)
  if (state.drawerOpen) {
    const list = [];
    if (state.mechanisms.M4) {
      const maxStep = getEffectiveTotalSteps(state);
      const stepNums = Object.keys(state.taskSpec.steps || {})
        .map(Number)
        .filter((n) => n <= maxStep)
        .sort((a, b) => a - b);
      for (const k of stepNums) {
        list.push({
          u_id: 'u:SaltarParaEtapa',
          target: null,
          value: k,
          description: `Saltar diretamente para a Etapa ${k}`,
        });
      }
    }
    list.push({
      u_id: 'u:FecharResumo',
      target: null,
      value: null,
      description: 'Fechar a Gaveta Lateral de Resumo',
    });
    return list;
  }

  const utterances = [];

  if (state.scene === 'SCENE_S1_ONBOARD') {
    utterances.push(
      {
        u_id: 'u:SelecionarModo',
        target: 'SELECT_MODE',
        value: 'RAPIDA',
        description: 'Selecionar modalidade Rápida',
      },
      {
        u_id: 'u:SelecionarModo',
        target: 'SELECT_MODE',
        value: 'COMPLETA',
        description: 'Selecionar modalidade Completa',
      },
      {
        u_id: 'u:MarcarCienciaRegras',
        target: 'CHK_ACK_RULES',
        value: true,
        description: 'Confirmar ciência das regras da avaliação',
      }
    );
    // PA barrier: BTN_START_ASSESSMENT disabled without mode selected
    if (state.flags.selected_mode !== null) {
      utterances.push({
        u_id: 'u:IniciarAvaliacao',
        target: 'BTN_START_ASSESSMENT',
        value: null,
        description: 'Iniciar a avaliação vocacional',
      });
    }
    utterances.push({
      u_id: 'u:AbrirAjudaGeral',
      target: 'BTN_GLOBAL_HELP',
      value: null,
      description: 'Abrir guia de ajuda geral (Camada L3: método, escala, revisão e dilema)',
    });
    return utterances;
  }

  if (state.scene === 'SCENE_S2_STEP') {
    const cards = state.taskSpec.steps[state.currentStep] || [];
    for (const cDef of cards) {
      const cState = state.cardStates[cDef.id];
      const isTrunc = checkM1Truncation(
        cState,
        cDef,
        state.E_t,
        state.theta,
        state.mechanisms
      );

      if (cState.likert === null) {
        utterances.push({
          u_id: 'u:SelecionarLikert',
          target: cDef.id,
          allowed_values: [1, 2, 3, 4, 5],
          description: `Avaliar ${cDef.id} na escala Likert de 1 (Detesto) a 5 (Adoro)`,
        });
      } else {
        utterances.push({
          u_id: 'u:AlterarLikert',
          target: cDef.id,
          allowed_values: [1, 2, 3, 4, 5],
          description: `Alterar nota Likert atual (${cState.likert}) de ${cDef.id}`,
        });
      }

      if (!cState.tooltip_open) {
        utterances.push({
          u_id: 'u:PedirAjuda',
          target: cDef.id,
          value: 'TOOLTIP',
          description: `Abrir glossário/explicação de termos para ${cDef.id}`,
        });
      } else {
        utterances.push({
          u_id: 'u:FecharTooltip',
          target: cDef.id,
          value: null,
          description: `Fechar tooltip aberto de ${cDef.id}`,
        });
      }

      if (isTrunc) {
        utterances.push({
          u_id: 'u:PedirAjuda',
          target: cDef.id,
          value: 'EXPANDIR',
          description: `Expandir e ler o texto completo de ${cDef.id}`,
        });
      }

      utterances.push({
        u_id: 'u:MarcarDuvida',
        target: cDef.id,
        value: !cState.flag_doubt,
        description: cState.flag_doubt
          ? `Remover marcação de dúvida em ${cDef.id}`
          : `Marcar dúvida para revisão posterior em ${cDef.id}`,
      });
    }

    if (state.currentStep > 1) {
      utterances.push({
        u_id: 'u:RetrocederEtapa',
        target: 'BTN_PREV_STEP',
        value: null,
        description: `Voltar para a Etapa ${state.currentStep - 1}`,
      });
    }

    const effTotalSteps = getEffectiveTotalSteps(state);
    utterances.push(
      {
        u_id: 'u:AvancarEtapa',
        target: 'BTN_NEXT_STEP',
        value: null,
        description:
          state.currentStep < effTotalSteps
            ? `Avançar para a Etapa ${state.currentStep + 1}`
            : 'Concluir questionário e ver Diagnóstico RIASEC',
      },
      {
        u_id: 'u:AbrirResumo',
        target: 'DRAWER_SUMMARY',
        value: null,
        description: 'Abrir Gaveta Lateral de Resumo das etapas',
      },
      {
        u_id: 'u:AbrirAjudaGeral',
        target: 'BTN_GLOBAL_HELP',
        value: null,
        description: 'Abrir guia de ajuda geral (Camada L3: método, escala, revisão e dilema)',
      },
      {
        u_id: 'u:AbandonarTarefa',
        target: null,
        value: null,
        description: 'Desistir e encerrar a tarefa atual',
      }
    );

    return utterances;
  }

  if (state.scene === 'SCENE_S3_DILEMMA') {
    const allocatedIds = new Set(Object.values(state.dilemmaSlots).filter(Boolean));
    const emptySlots = [1, 2, 3].filter((s) => !state.dilemmaSlots[s]);

    for (const cand of state.taskSpec.candidates || []) {
      const cState = state.candidateStates[cand.id];
      const isTrunc = checkM1Truncation(
        cState,
        cand,
        state.E_t,
        state.theta,
        state.mechanisms
      );

      if (!cState.tooltip_open) {
        utterances.push({
          u_id: 'u:PedirAjuda',
          target: cand.id,
          value: 'TOOLTIP',
          description: `Consultar explicação técnica de ${cand.id}`,
        });
      } else {
        utterances.push({
          u_id: 'u:FecharTooltip',
          target: cand.id,
          value: null,
          description: `Fechar explicação de ${cand.id}`,
        });
      }

      if (isTrunc) {
        utterances.push({
          u_id: 'u:PedirAjuda',
          target: cand.id,
          value: 'EXPANDIR',
          description: `Expandir descrição completa de ${cand.id}`,
        });
      }

      // PA barrier: already allocated candidate is disabled
      if (!allocatedIds.has(cand.id) && emptySlots.length > 0) {
        utterances.push({
          u_id: 'u:AlocarSlot',
          target: cand.id,
          allowed_values: emptySlots,
          description: `Alocar ${cand.id} em um dos slots de prioridade disponíveis (${emptySlots.join(', ')})`,
        });
      }
    }

    if (allocatedIds.size > 0) {
      utterances.push({
        u_id: 'u:LimparSlots',
        target: 'BTN_CLEAR_SLOTS',
        value: null,
        description: 'Limpar todos os 3 slots do dilema para realocar',
      });
    }

    utterances.push(
      {
        u_id: 'u:SubmeterDilema',
        target: 'BTN_SUBMIT_DILEMMA',
        value: null,
        description: 'Confirmar e submeter as 3 escolhas do Dilema de Carreira',
      },
      {
        u_id: 'u:AbrirAjudaGeral',
        target: 'BTN_GLOBAL_HELP',
        value: null,
        description: 'Abrir guia de ajuda geral (Camada L3: método, escala, revisão e dilema)',
      },
      {
        u_id: 'u:AbandonarTarefa',
        target: null,
        value: null,
        description: 'Desistir e encerrar a tarefa atual',
      }
    );

    return utterances;
  }

  if (state.scene === 'SCENE_S4_HEX') {
    const hex = computeHexScores(state);
    for (const polo of ['R', 'I', 'A', 'S', 'E', 'C']) {
      utterances.push({
        u_id: 'u:InspecionarNoHex',
        target: `HEX_NODE_${polo}`,
        value: polo,
        description: `Inspecionar pontuação e detalhes do polo ${polo} no gráfico hexagonal`,
      });
    }

    utterances.push({
      u_id: 'u:AbrirResumo',
      target: 'BTN_OPEN_SUMMARY_DRAWER',
      value: null,
      description: 'Abrir Gaveta Lateral de Resumo para revisar etapas e alertas de empate',
    });

    const effTotalSteps = getEffectiveTotalSteps(state);
    if (effTotalSteps > 0) {
      utterances.push({
        u_id: 'u:RetrocederEtapa',
        target: 'BTN_PREV_STEP',
        value: null,
        description: `Voltar sequencialmente para a Etapa ${effTotalSteps}`,
      });
    }

    // PA barrier: BTN_FINISH_ASSESSMENT disabled while tie_detected == true
    if (!hex.tieDetected) {
      utterances.push({
        u_id: 'u:FinalizarAvaliacao',
        target: 'BTN_FINISH_ASSESSMENT',
        value: null,
        description: 'Finalizar oficialmente a avaliação vocacional com perfil desimpedido',
      });
    }

    utterances.push({
      u_id: 'u:AbrirAjudaGeral',
      target: 'BTN_GLOBAL_HELP',
      value: null,
      description: 'Abrir guia de ajuda geral (Camada L3: método, escala, revisão e dilema)',
    });

    utterances.push({
      u_id: 'u:AbandonarTarefa',
      target: null,
      value: null,
      description: 'Desistir e encerrar a tarefa atual',
    });

    return utterances;
  }

  return utterances;
}

function findItemDefAndState(state, targetId) {
  if (!targetId) return { itemDef: null, itemState: null, kind: null };
  for (const stepCards of Object.values(state.taskSpec.steps || {})) {
    const found = stepCards.find((c) => c.id === targetId);
    if (found) {
      return { itemDef: found, itemState: state.cardStates[found.id], kind: 'card' };
    }
  }
  const cand = (state.taskSpec.candidates || []).find((c) => c.id === targetId);
  if (cand) {
    return { itemDef: cand, itemState: state.candidateStates[cand.id], kind: 'candidate' };
  }
  return { itemDef: null, itemState: null, kind: null };
}

/**
 * Execute a single MoLIC transition given a raw user/agent utterance
 */
export function stepMolicMachine(prevState, rawUtterance, rng, meta = {}) {
  if (prevState.terminated) {
    return { nextState: prevState, logEntry: null };
  }

  // Deep clone mutable parts
  const state = {
    ...prevState,
    flags: { ...prevState.flags },
    cardStates: Object.fromEntries(
      Object.entries(prevState.cardStates).map(([k, v]) => [k, { ...v }])
    ),
    candidateStates: Object.fromEntries(
      Object.entries(prevState.candidateStates).map(([k, v]) => [k, { ...v }])
    ),
    dilemmaSlots: { ...prevState.dilemmaSlots },
    inspectedHexPoles: [...prevState.inspectedHexPoles],
    history: [...prevState.history],
    macCounts: { ...prevState.macCounts },
  };

  const E_before = state.E_t;
  const sceneBefore = state.helpModalOpen
    ? 'SCENE_HELP_L3'
    : state.drawerOpen
    ? 'SCENE_S3_DRAWER'
    : state.scene;
  const stepBefore = state.currentStep;

  // Apply M2 Slip/Lapse perturbation if applicable
  const m2Result = maybeApplyM2Perturbation(rawUtterance, state, rng);
  const u = m2Result.effectiveUtterance;

  const { itemDef, itemState: itemStateBefore } = findItemDefAndState(state, u.target);
  const snapshotItemBefore = itemStateBefore ? { ...itemStateBefore } : null;
  const wasTruncatedBefore =
    itemDef && snapshotItemBefore
      ? checkM1Truncation(
          snapshotItemBefore,
          itemDef,
          E_before,
          state.theta,
          state.mechanisms
        )
      : false;
  const wasJargonMaskedBefore =
    itemDef && snapshotItemBefore
      ? checkM3JargonMask(snapshotItemBefore, itemDef, state.theta, state.mechanisms)
      : false;

  // Compute simulated KLM + Hesitation time
  const timing = computeSimulatedStepTimeMs(
    u,
    state.lastTarget,
    state,
    itemDef,
    snapshotItemBefore
  );

  let designerResponse = 'd:OK';
  let blockedByBarrier = false;
  let isNavAction = false;
  let isSupAction = false;

  // Process cognitive decay when interacting with / reading a card or candidate
  const applyDecayIfItem = (targetId) => {
    const { itemDef: def, itemState: st } = findItemDefAndState(state, targetId);
    if (def && st) {
      const decay = applyCognitiveDecayForItem(
        state.E_t,
        st,
        def,
        state.theta,
        state.mechanisms
      );
      state.E_t = decay.nextE;
      if (decay.updatedTotalWordsProcessed !== undefined) {
        st.words_processed = decay.updatedTotalWordsProcessed;
      }
    }
  };

  switch (u.u_id) {
    case 'u:SelecionarModo': {
      const val = u.value === 'RAPIDA' ? 'RAPIDA' : 'COMPLETA';
      state.flags.selected_mode = val;
      if (state.taskId === 'FULL_60') {
        state.activeTotalSteps = val === 'RAPIDA' ? 3 : 10;
      }
      designerResponse = `d:ModoSelecionado(${val})`;
      break;
    }

    case 'u:MarcarCienciaRegras': {
      state.flags.rules_checked = Boolean(u.value ?? true);
      designerResponse = `d:CienciaRegras(${state.flags.rules_checked})`;
      break;
    }

    case 'u:IniciarAvaliacao': {
      if (!state.flags.selected_mode) {
        blockedByBarrier = true;
        designerResponse = 'd:BloquearSemModo';
      } else if (!state.flags.rules_checked) {
        blockedByBarrier = true;
        designerResponse = 'd:AlertaMarcarRegras';
      } else {
        state.flags.assessment_started = true;
        state.scene = 'SCENE_S2_STEP';
        state.currentStep = 1;
        isNavAction = true;
        designerResponse = 'd:ExibirEtapa(1)';
      }
      break;
    }

    case 'u:PedirAjuda': {
      isSupAction = true;
      const helpType = String(u.value || u.target_type || 'TOOLTIP').toUpperCase();
      const { itemDef: def, itemState: st } = findItemDefAndState(state, u.target);
      if (!def || !st) {
        designerResponse = 'd:ItemNaoEncontrado';
      } else if (helpType === 'TOOLTIP') {
        st.tooltip_open = true;
        st.tooltip_read = true;
        applyDecayIfItem(def.id);
        designerResponse = `d:ExibirTooltip(${def.id})`;
      } else if (helpType === 'EXPANDIR') {
        st.expanded = true;
        applyDecayIfItem(def.id);
        designerResponse = `d:TextoExpandido(${def.id})`;
      }
      break;
    }

    case 'u:FecharTooltip': {
      isSupAction = true;
      const { itemState: st } = findItemDefAndState(state, u.target);
      if (st) {
        st.tooltip_open = false;
        designerResponse = `d:TooltipFechado(${u.target})`;
      }
      break;
    }

    case 'u:AbrirAjudaGeral': {
      isSupAction = true;
      state.helpModalOpen = true;
      designerResponse = 'd:AjudaGeralAberta(L3)';
      break;
    }

    case 'u:FecharAjudaGeral': {
      isSupAction = true;
      state.helpModalOpen = false;
      designerResponse = 'd:AjudaGeralFechada(L3)';
      break;
    }

    case 'u:SelecionarLikert':
    case 'u:AlterarLikert': {
      const { itemDef: def, itemState: st } = findItemDefAndState(state, u.target);
      const val = Math.min(5, Math.max(1, Math.round(Number(u.value) || 3)));
      if (def && st) {
        applyDecayIfItem(def.id);
        st.likert = val;
        designerResponse = `d:LikertRegistrado(${def.id}, ${val})`;
      } else {
        designerResponse = 'd:AlvoLikertInvalido';
      }
      break;
    }

    case 'u:MarcarDuvida': {
      const { itemDef: def, itemState: st } = findItemDefAndState(state, u.target);
      if (def && st) {
        st.flag_doubt = typeof u.value === 'boolean' ? u.value : !st.flag_doubt;
        designerResponse = `d:DuvidaAtualizada(${def.id}, ${st.flag_doubt})`;
      }
      break;
    }

    case 'u:AvancarEtapa': {
      isNavAction = true;
      const effTotalSteps = getEffectiveTotalSteps(state);
      const unansweredHere = getUnansweredCountInStep(state, state.currentStep);
      const isLastStep = state.currentStep >= effTotalSteps;
      const activeDoubts = getActiveDoubtCardIds(state);

      if (unansweredHere > 0) {
        blockedByBarrier = true;
        designerResponse = `d:BloquearAvancoIncompleto(faltam=${unansweredHere}, etapa=${state.currentStep})`;
      } else if (isLastStep && activeDoubts.length > 0) {
        blockedByBarrier = true;
        designerResponse = `d:BloquearAvancoIncompleto(duvidas_ativas=${activeDoubts.join(',')})`;
      } else if (!isLastStep) {
        state.currentStep += 1;
        designerResponse = `d:ExibirEtapa(${state.currentStep})`;
      } else {
        // End of card steps block
        if (state.taskId === 'C1') {
          state.flags.step_1_submitted = true;
          state.terminated = true;
          state.terminationReason = 'SUBMITTED_STEP_1';
          designerResponse = 'd:Etapa1SubmetidaSucesso';
        } else if (state.taskId === 'C2') {
          state.flags.block_submitted = true;
          state.terminated = true;
          state.terminationReason = 'SUBMITTED_BLOCK';
          designerResponse = 'd:BlocoSubmetidoSucesso';
        } else if (state.taskSpec.nextSceneAfterSteps === 'SCENE_S4_HEX') {
          state.scene = 'SCENE_S4_HEX';
          designerResponse = 'd:ExibirResultadoHexagonal';
        } else {
          state.scene = 'SCENE_S3_DILEMMA';
          designerResponse = 'd:ExibirDilemaCarreira';
        }
      }
      break;
    }

    case 'u:RetrocederEtapa': {
      isNavAction = true;
      const effTotalSteps = getEffectiveTotalSteps(state);
      if (state.scene === 'SCENE_S4_HEX' && effTotalSteps > 0) {
        if (state.consecutiveBackSteps === 0) {
          state.stepBeforeBackChain = effTotalSteps + 1;
        }
        state.scene = 'SCENE_S2_STEP';
        state.currentStep = effTotalSteps;
        state.consecutiveBackSteps += 1;
        designerResponse = `d:RetornarEtapa(${state.currentStep})`;
      } else if (state.scene === 'SCENE_S2_STEP' && state.currentStep > 1) {
        if (state.consecutiveBackSteps === 0) {
          state.stepBeforeBackChain = state.currentStep;
        }
        state.currentStep -= 1;
        state.consecutiveBackSteps += 1;
        designerResponse = `d:RetornarEtapa(${state.currentStep})`;
      } else {
        blockedByBarrier = true;
        designerResponse = 'd:RetrocessoIndisponivel';
      }
      break;
    }

    case 'u:AbrirResumo': {
      isNavAction = true;
      state.drawerOpen = true;
      designerResponse = 'd:ResumoAberto';
      break;
    }

    case 'u:FecharResumo': {
      isNavAction = true;
      state.drawerOpen = false;
      designerResponse = 'd:ResumoFechado';
      break;
    }

    case 'u:SaltarParaEtapa': {
      isNavAction = true;
      if (!state.mechanisms.M4) {
        blockedByBarrier = true;
        designerResponse = 'd:AtalhoDesabilitadoM4Off';
      } else {
        const targetStep = Number(u.value || u.target) || 1;
        if (state.taskSpec.steps[targetStep]) {
          state.drawerOpen = false;
          state.scene = 'SCENE_S2_STEP';
          state.currentStep = targetStep;
          designerResponse = `d:SaltoDiretoEtapa(${targetStep})`;
        } else {
          designerResponse = 'd:EtapaInexistente';
        }
      }
      break;
    }

    case 'u:AlocarSlot': {
      const candId = u.target;
      const { itemDef: candDef, itemState: candSt } = findItemDefAndState(state, candId);
      const alreadyInSlot = Object.values(state.dilemmaSlots).includes(candId);

      if (!candDef || !candSt) {
        designerResponse = 'd:CandidatoInvalido';
      } else if (alreadyInSlot) {
        blockedByBarrier = true;
        designerResponse = `d:CandidatoJaAlocado(${candId})`;
      } else {
        let slotNum = Number(u.value);
        if (![1, 2, 3].includes(slotNum) || state.dilemmaSlots[slotNum]) {
          slotNum = [1, 2, 3].find((s) => !state.dilemmaSlots[s]) || 1;
        }
        applyDecayIfItem(candId);
        state.dilemmaSlots[slotNum] = candId;
        designerResponse = `d:SlotAlocado(slot=${slotNum}, cand=${candId})`;
      }
      break;
    }

    case 'u:LimparSlots': {
      state.dilemmaSlots = { 1: null, 2: null, 3: null };
      designerResponse = 'd:SlotsLimpos';
      break;
    }

    case 'u:SubmeterDilema': {
      const filledCount = Object.values(state.dilemmaSlots).filter(Boolean).length;
      if (filledCount < 3) {
        blockedByBarrier = true;
        designerResponse = `d:ExigirTresSlots(preenchidos=${filledCount})`;
      } else {
        state.flags.dilemma_submitted = true;
        if (state.taskId === 'V1') {
          state.terminated = true;
          state.terminationReason = 'SUBMITTED_DILEMMA';
        } else {
          state.scene = 'SCENE_S4_HEX';
        }
        designerResponse = 'd:DilemaSubmetidoSucesso';
      }
      break;
    }

    case 'u:InspecionarNoHex': {
      isSupAction = true;
      const polo = String(u.value || u.target || '').replace('HEX_NODE_', '').toUpperCase();
      if (['R', 'I', 'A', 'S', 'E', 'C'].includes(polo)) {
        state.activeHexInspection = polo;
        if (!state.inspectedHexPoles.includes(polo)) {
          state.inspectedHexPoles.push(polo);
        }
        designerResponse = `d:DetalhesPoloHex(${polo})`;
      }
      break;
    }

    case 'u:FinalizarAvaliacao': {
      const hex = computeHexScores(state);
      if (hex.tieDetected) {
        blockedByBarrier = true;
        designerResponse = `d:BloquearFinalizacaoEmpate(${hex.topPoles.join('=')})`;
      } else {
        state.flags.assessment_finished = true;
        state.terminated = true;
        state.terminationReason = 'FINISHED_ASSESSMENT';
        designerResponse = 'd:AvaliacaoFinalizadaSucesso';
      }
      break;
    }

    case 'u:AbandonarTarefa': {
      state.abandoned = true;
      state.terminated = true;
      state.terminationReason = 'USER_ABANDONED';
      designerResponse = 'd:TarefaAbandonada';
      break;
    }

    default: {
      designerResponse = `d:FalaDesconhecida(${u.u_id})`;
    }
  }

  if (u.u_id !== 'u:RetrocederEtapa') {
    state.consecutiveBackSteps = 0;
    state.stepBeforeBackChain = null;
  }

  state.stepCount += 1;
  if (isNavAction) state.navCount += 1;
  if (isSupAction) state.supCount += 1;
  state.simTimeTotalMs += timing.t_sim_ms;
  state.lastDesignerUtterance = designerResponse;
  state.lastUserUtterance = u;
  if (u.target) state.lastTarget = u.target;

  // Enforce A_max ceiling
  let hitMaxActions = false;
  if (!state.terminated && state.stepCount >= state.taskSpec.klm.A_max) {
    state.terminated = true;
    state.abandoned = true;
    state.terminationReason = 'MAX_ACTIONS_REACHED';
    hitMaxActions = true;
  }

  // Compute external success BEFORE MAC evaluation so "Pra mim esta bom." sees true final outcome
  state.verification = evaluateExternalSuccess(state);

  // Deterministic observable MAC rupture detection (10 tags)
  const macTriggered = detectMacRupturesForTransition({
    stateAfter: state,
    utterance: u,
    blockedByBarrier,
    hitMaxActions,
  });

  for (const r of macTriggered) {
    state.macCounts[r.category] = (state.macCounts[r.category] || 0) + 1;
  }

  const logEntry = {
    timestamp: new Date().toISOString(),
    session_id: state.sessionId,
    origin: state.origin,
    task_id: state.taskId,
    condition_id: state.conditionId,
    seed: state.seed,
    step_index: state.stepCount,
    scene_before: sceneBefore,
    scene_after: state.helpModalOpen
      ? 'SCENE_HELP_L3'
      : state.drawerOpen
      ? 'SCENE_S3_DRAWER'
      : state.scene,
    step_before: stepBefore,
    step_after: state.currentStep,
    E_before: E_before,
    E_after: state.E_t,
    u_intended: rawUtterance,
    u_executed: u,
    m2_injected: m2Result.m2Injected,
    p_slip: m2Result.pSlip,
    d_response: designerResponse,
    blocked_by_barrier: blockedByBarrier,
    was_truncated: wasTruncatedBefore,
    was_jargon_masked: wasJargonMaskedBefore,
    t_klm_ms: timing.t_klm_ms,
    t_hes_ms: timing.t_hes_ms,
    t_sim_ms: timing.t_sim_ms,
    t_sim_cumulative_ms: state.simTimeTotalMs,
    api_latency_ms: Number(meta.apiLatencyMs || 0),
    mac_ruptures: macTriggered.map((m) => m.category),
    mac_error_tags: macTriggered.map((m) => m.errorTag).filter(Boolean),
    terminated: state.terminated,
    external_success: state.verification.success,
  };

  state.history.push(logEntry);

  return { nextState: state, logEntry };
}
