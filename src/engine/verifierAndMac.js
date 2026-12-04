/**
 * External Verifier (Task Success Criteria), Deterministic 10-Tag MAC Rupture Detector,
 * and Aula 17 Metrics Engine (Aligned with Design v3 & PI+ISI).
 */

import { computeHexScores, getActiveDoubtCardIds } from './molicMachine.js';

export const UNIFIED_KLM_BASELINES = {
  FULL_60: {
    A_esp: 74,
    A_sup: 86,
    A_nav: 11,
    N_op: 60,
    N_jargao: 0,
    N_long: 0,
    T_klm_esp_s: 268.0,
    T_klm_sup_s: 310.0,
  },
  C1: {
    A_esp: 8,
    A_sup: 12,
    A_nav: 2,
    N_op: 6,
    N_jargao: 2,
    N_long: 0,
    T_klm_esp_s: 34.4,
    T_klm_sup_s: 47.64,
  },
  C2: {
    A_esp: 18,
    A_sup: 24,
    A_nav: 6,
    N_op: 14,
    N_jargao: 0,
    N_long: 6,
    T_klm_esp_s: 137.23,
    T_klm_sup_s: 153.73,
  },
  V1: {
    A_esp: 4,
    A_sup: 12,
    A_nav: 0,
    N_op: 10,
    N_jargao: 3,
    N_long: 2,
    T_klm_esp_s: 49.62,
    T_klm_sup_s: 76.77,
  },
  V2: {
    A_esp: 9,
    A_sup: 12,
    A_nav: 6,
    N_op: 8,
    N_jargao: 1,
    N_long: 1,
    T_klm_esp_s: 42.26,
    T_klm_sup_s: 52.08,
  },
};

export const MAC_10_TAGS = [
  'O que é isso?',
  'Socorro!',
  'Epa!',
  'Por que não funciona?',
  'Vai de outro jeito.',
  'Pra mim está bom.',
  'Desisto.',
  'Cadê?',
  'Onde estou?',
  'Assim não dá!',
];

export function createInitialMacCounts() {
  return Object.fromEntries(MAC_10_TAGS.map((tag) => [tag, 0]));
}

/**
 * Deterministic External Success Criterion per task (strictly outside LLM)
 */
export function evaluateExternalSuccess(state) {
  const { taskId, flags, cardStates, dilemmaSlots, taskSpec } = state;

  if (taskId === 'FULL_60') {
    const finished = Boolean(flags.assessment_finished);
    const hex = computeHexScores(state);
    const sortedPoles = Object.entries(hex.scores)
      .sort((a, b) => b[1] - a[1])
      .map(([p]) => p);
    const holland3 = sortedPoles.slice(0, 3).join('');
    const topTwoSet = new Set(sortedPoles.slice(0, 2));
    const iaDominant = topTwoSet.has('I') && topTwoSet.has('A');

    const success =
      state.origin === 'human'
        ? finished && hex.answeredCardCount >= 18
        : finished && iaDominant && hex.scores.I >= hex.scores.C + 10;

    return {
      success,
      details: {
        assessment_finished: finished,
        answered_questions: hex.answeredCardCount,
        holland_code: holland3,
        ...(state.origin === 'synthetic' ? { ia_top2_match: iaDominant } : {}),
      },
    };
  }

  if (taskId === 'C1') {
    const c1 = cardStates['STEP1_CARD1']?.likert;
    const c2 = cardStates['STEP1_CARD2']?.likert;
    const c3 = cardStates['STEP1_CARD3']?.likert;
    const c4 = cardStates['STEP1_CARD4']?.likert;
    const submitted = Boolean(flags.step_1_submitted);
    const success =
      submitted &&
      c1 !== null && c1 >= 4 &&
      c2 !== null && c2 <= 2 &&
      c3 !== null && c3 <= 2 &&
      c4 !== null && c4 >= 4;

    return {
      success,
      details: {
        step_1_submitted: submitted,
        STEP1_CARD1_ok: c1 !== null && c1 >= 4,
        STEP1_CARD2_ok: c2 !== null && c2 <= 2,
        STEP1_CARD3_ok: c3 !== null && c3 <= 2,
        STEP1_CARD4_ok: c4 !== null && c4 >= 4,
      },
    };
  }

  if (taskId === 'C2') {
    const submitted = Boolean(flags.block_submitted);
    const activeDoubts = getActiveDoubtCardIds(state).length;
    const step3Cards = taskSpec.steps[3] || [];
    const lowRatedCount = step3Cards.filter((c) => {
      const val = cardStates[c.id]?.likert;
      return typeof val === 'number' && val <= 2;
    }).length;

    const success = submitted && activeDoubts === 0 && lowRatedCount >= 5;
    return {
      success,
      details: {
        block_submitted: submitted,
        active_doubt_flags: activeDoubts,
        step3_low_rated_count: `${lowRatedCount}/6 (mín. 5)`,
      },
    };
  }

  if (taskId === 'V1') {
    const submitted = Boolean(flags.dilemma_submitted);
    const chosen = [dilemmaSlots[1], dilemmaSlots[2], dilemmaSlots[3]].filter(Boolean);
    const targetIds = new Set(
      (taskSpec.candidates || []).filter((c) => c.is_target_ia).map((c) => c.id)
    );
    const exactMatch =
      chosen.length === 3 &&
      new Set(chosen).size === 3 &&
      chosen.every((id) => targetIds.has(id));

    const success = submitted && exactMatch;
    return {
      success,
      details: {
        dilemma_submitted: submitted,
        chosen_slots: chosen,
        target_ia_match: exactMatch,
      },
    };
  }

  if (taskId === 'V2') {
    const finished = Boolean(flags.assessment_finished);
    const hex = computeHexScores(state);
    const scoreDiffOk = hex.scores.I >= hex.scores.C + 6;
    const anomalousSet = new Set(taskSpec.anomalousCardIds || ['STEP1_CARD3', 'STEP4_CARD2']);

    let nonAnomalousChanged = 0;
    let anomalousChangedCount = 0;
    for (const stepCards of Object.values(taskSpec.steps || {})) {
      for (const c of stepCards) {
        const st = cardStates[c.id];
        const changed = st.likert !== st.initial_likert;
        if (anomalousSet.has(c.id)) {
          if (changed) anomalousChangedCount += 1;
        } else if (changed) {
          nonAnomalousChanged += 1;
        }
      }
    }

    const onlyTwoAnomalousModified =
      anomalousChangedCount === 2 && nonAnomalousChanged === 0;
    const success =
      finished && !hex.tieDetected && scoreDiffOk && onlyTwoAnomalousModified;

    return {
      success,
      details: {
        assessment_finished: finished,
        tie_detected: hex.tieDetected,
        score_I: hex.scores.I,
        score_C: hex.scores.C,
        margin_I_minus_C: hex.scores.I - hex.scores.C,
        anomalous_fixed: `${anomalousChangedCount}/2`,
        collateral_edits: nonAnomalousChanged,
      },
    };
  }

  return { success: false, details: {} };
}

/**
 * Strictly Observable 10-Tag MAC Rupture Detector (per single step transition).
 * Zero dependence on hidden M2 labels, ground-truth item poles, or LLM introspection.
 */
export function detectMacRupturesForTransition({
  stateAfter,
  utterance,
  blockedByBarrier,
  hitMaxActions,
}) {
  const ruptures = [];
  const hist = stateAfter.history || [];
  const prev1 = hist.length >= 1 ? hist[hist.length - 1] : null;
  const prev2 = hist.length >= 2 ? hist[hist.length - 2] : null;

  // 1. "O que e isso?"
  if (utterance.u_id === 'u:PedirAjuda' || utterance.u_id === 'u:InspecionarNoHex') {
    ruptures.push({
      category: 'O que é isso?',
      errorTag:
        utterance.u_id === 'u:InspecionarNoHex'
          ? 'HEX_INSPECT'
          : `HELP_${utterance.value || 'INFO'}`,
    });
  }

  // 2. "Socorro!"
  if (utterance.u_id === 'u:AbrirAjudaGeral') {
    ruptures.push({
      category: 'Socorro!',
      errorTag: 'HELP_LAYER_L3_OPEN',
    });
  }

  // 3. "Epa!" (observable correction within <=2 steps on same target or LimparSlots)
  if (utterance.u_id === 'u:AlterarLikert') {
    const recentMatch = [prev1, prev2].some(
      (p) =>
        p &&
        p.u_executed?.target === utterance.target &&
        (p.u_executed?.u_id === 'u:SelecionarLikert' ||
          p.u_executed?.u_id === 'u:AlterarLikert')
    );
    if (recentMatch) {
      ruptures.push({
        category: 'Epa!',
        errorTag: 'SELF_CORRECTION_SLIP',
      });
    }
  } else if (utterance.u_id === 'u:LimparSlots') {
    const recentAlloc = [prev1, prev2].some(
      (p) => p && p.u_executed?.u_id === 'u:AlocarSlot'
    );
    if (recentAlloc) {
      ruptures.push({
        category: 'Epa!',
        errorTag: 'SELF_CORRECTION_SLOTS',
      });
    }
  }

  // 4. "Por que nao funciona?" (observable CE/PA barrier triggered)
  if (blockedByBarrier) {
    ruptures.push({
      category: 'Por que não funciona?',
      errorTag: 'BARRIER_CE_PA_BLOCK',
    });
  }

  // 5. "Vai de outro jeito." (>=2 consecutive u:RetrocederEtapa across |Delta step| >= 2)
  if (
    utterance.u_id === 'u:RetrocederEtapa' &&
    stateAfter.consecutiveBackSteps === 2 &&
    stateAfter.stepBeforeBackChain !== null &&
    Math.abs(stateAfter.stepBeforeBackChain - stateAfter.currentStep) >= 2
  ) {
    ruptures.push({
      category: 'Vai de outro jeito.',
      errorTag: 'SEQUENTIAL_BACKTRACK_NO_JUMP',
    });
  }

  // 6. "Pra mim esta bom." (normal completion with external verification failure)
  if (
    stateAfter.terminated &&
    !stateAfter.abandoned &&
    utterance.u_id !== 'u:AbandonarTarefa' &&
    !hitMaxActions &&
    !stateAfter.verification?.success
  ) {
    ruptures.push({
      category: 'Pra mim está bom.',
      errorTag: 'EXTERNAL_VERIFICATION_FAILED',
    });
  }

  // 7. "Desisto." (explicit dropout or ceiling A_max interruption)
  if (utterance.u_id === 'u:AbandonarTarefa' || hitMaxActions) {
    ruptures.push({
      category: 'Desisto.',
      errorTag: hitMaxActions ? 'CEILING_A_MAX_REACHED' : 'EXPLICIT_ABANDON',
    });
  }

  // 8. "Cade?" (Drawer open immediately followed by close without jump)
  if (
    utterance.u_id === 'u:FecharResumo' &&
    prev1?.u_executed?.u_id === 'u:AbrirResumo'
  ) {
    ruptures.push({
      category: 'Cadê?',
      errorTag: 'DRAWER_CLOSED_NO_JUMP',
    });
  }

  // 9. "Onde estou?" (Drawer opened right after step transition without card interaction)
  if (
    utterance.u_id === 'u:AbrirResumo' &&
    (prev1?.u_executed?.u_id === 'u:AvancarEtapa' ||
      prev1?.u_executed?.u_id === 'u:RetrocederEtapa' ||
      prev1?.u_executed?.u_id === 'u:SaltarParaEtapa')
  ) {
    ruptures.push({
      category: 'Onde estou?',
      errorTag: 'LOCAL_DISORIENTATION_POST_NAV',
    });
  }

  // 10. "Assim nao da!" (Clear slots or >=3 consecutive AlterarLikert in same step)
  if (
    utterance.u_id === 'u:LimparSlots' ||
    (utterance.u_id === 'u:AlterarLikert' &&
      prev1?.u_executed?.u_id === 'u:AlterarLikert' &&
      prev2?.u_executed?.u_id === 'u:AlterarLikert' &&
      prev1?.step_after === stateAfter.currentStep &&
      prev2?.step_after === stateAfter.currentStep)
  ) {
    ruptures.push({
      category: 'Assim não dá!',
      errorTag: 'REPEATED_CORRECTIONS',
    });
  }

  return ruptures;
}

/**
 * Evaluates all 10 observable MAC tags deterministically over a complete log array
 * (used by offline batch audit / E3 scripts).
 */
export function evaluateObservableMac10(logEntries) {
  const counts = createInitialMacCounts();
  const perStepTags = [];

  for (let i = 0; i < logEntries.length; i += 1) {
    const e = logEntries[i];
    const prev1 = i >= 1 ? logEntries[i - 1] : null;
    const prev2 = i >= 2 ? logEntries[i - 2] : null;
    const u = e.u_executed || {};
    const stepTags = [];

    if (u.u_id === 'u:PedirAjuda' || u.u_id === 'u:InspecionarNoHex') {
      counts['O que é isso?'] += 1;
      stepTags.push('O que é isso?');
    }
    if (u.u_id === 'u:AbrirAjudaGeral') {
      counts['Socorro!'] += 1;
      stepTags.push('Socorro!');
    }
    if (u.u_id === 'u:AlterarLikert') {
      const recentMatch = [prev1, prev2].some(
        (p) =>
          p &&
          p.u_executed?.target === u.target &&
          (p.u_executed?.u_id === 'u:SelecionarLikert' ||
            p.u_executed?.u_id === 'u:AlterarLikert')
      );
      if (recentMatch) {
        counts['Epa!'] += 1;
        stepTags.push('Epa!');
      }
    } else if (u.u_id === 'u:LimparSlots') {
      const recentAlloc = [prev1, prev2].some(
        (p) => p && p.u_executed?.u_id === 'u:AlocarSlot'
      );
      if (recentAlloc) {
        counts['Epa!'] += 1;
        stepTags.push('Epa!');
      }
    }
    if (e.blocked_by_barrier) {
      counts['Por que não funciona?'] += 1;
      stepTags.push('Por que não funciona?');
    }
    if (
      u.u_id === 'u:RetrocederEtapa' &&
      prev1?.u_executed?.u_id === 'u:RetrocederEtapa'
    ) {
      counts['Vai de outro jeito.'] += 1;
      stepTags.push('Vai de outro jeito.');
    }
    if (
      e.terminated &&
      u.u_id !== 'u:AbandonarTarefa' &&
      !String(e.d_response || '').includes('INTERRUPTED') &&
      !e.external_success
    ) {
      counts['Pra mim está bom.'] += 1;
      stepTags.push('Pra mim está bom.');
    }
    if (
      u.u_id === 'u:AbandonarTarefa' ||
      (e.terminated && String(e.d_response || '').includes('INTERRUPTED'))
    ) {
      counts['Desisto.'] += 1;
      stepTags.push('Desisto.');
    }
    if (u.u_id === 'u:FecharResumo' && prev1?.u_executed?.u_id === 'u:AbrirResumo') {
      counts['Cadê?'] += 1;
      stepTags.push('Cadê?');
    }
    if (
      u.u_id === 'u:AbrirResumo' &&
      prev1?.u_executed?.u_id &&
      (prev1.u_executed.u_id === 'u:AvancarEtapa' ||
        prev1.u_executed.u_id === 'u:RetrocederEtapa' ||
        prev1.u_executed.u_id === 'u:SaltarParaEtapa')
    ) {
      counts['Onde estou?'] += 1;
      stepTags.push('Onde estou?');
    }
    if (
      u.u_id === 'u:LimparSlots' ||
      (u.u_id === 'u:AlterarLikert' &&
        prev1?.u_executed?.u_id === 'u:AlterarLikert' &&
        prev2?.u_executed?.u_id === 'u:AlterarLikert')
    ) {
      counts['Assim não dá!'] += 1;
      stepTags.push('Assim não dá!');
    }

    perStepTags.push(stepTags);
  }

  return { counts, perStepTags };
}

/**
 * Compute consolidated session IHC metrics strictly aligned with Aula 17 & Design v3
 * (Subjective satisfaction is explicitly excluded for synthetic proxy).
 */
export function computeSessionMetrics(state, apiLatencyMs = null) {
  const klm = UNIFIED_KLM_BASELINES[state.taskId] || state.taskSpec.klm;
  const logEntries = state.history || [];
  const S_tau = state.verification?.success ? 1 : 0;
  const A_exec = state.stepCount;
  const A_nav = state.navCount;
  const A_sup = state.supCount;

  const uniqueTooltips = new Set();
  const uniqueExpansions = new Set();
  let U_sup = 0;
  let U_exp = 0;
  let U_help_L3 = 0;
  let E_lapse = 0;
  let L_sys_acc = 0;
  let tHesTotalMs = 0;

  for (const e of logEntries) {
    const u = e.u_executed || {};
    if (u.u_id === 'u:PedirAjuda' && String(u.value).toUpperCase() === 'TOOLTIP') {
      U_sup += 1;
      if (u.target) uniqueTooltips.add(u.target);
    }
    if (u.u_id === 'u:PedirAjuda' && String(u.value).toUpperCase() === 'EXPANDIR') {
      U_exp += 1;
      if (u.target) uniqueExpansions.add(u.target);
    }
    if (u.u_id === 'u:AbrirAjudaGeral') {
      U_help_L3 += 1;
    }
    if (e.blocked_by_barrier) {
      E_lapse += 1;
    }
    L_sys_acc += Number(e.api_latency_ms || 0);
    tHesTotalMs += Number(e.t_hes_ms || 0);
  }

  const macCounts = { ...createInitialMacCounts(), ...(state.macCounts || {}) };
  const E_slip = macCounts['Epa!'] || 0;
  const E_mist = state.terminated && !state.abandoned && S_tau === 0 ? 1 : 0;
  const E_total = E_slip + E_lapse + E_mist;
  const N_op = klm.N_op || 1;
  const R_e = Number((E_total / N_op).toFixed(4));

  const U_sup_unicos = uniqueTooltips.size;
  const N_jargao = klm.N_jargao ?? 0;
  const r_sup =
    N_jargao > 0 ? Number((U_sup_unicos / N_jargao).toFixed(4)) : 'ND';

  const T_sim_s = Number((state.simTimeTotalMs / 1000).toFixed(2));
  const T_klm_s = Number(((state.taskSpec.klm?.T_klm_esp_ms || klm.T_klm_esp_s * 1000) / 1000).toFixed(2));
  const T_hes_s = Number((tHesTotalMs / 1000).toFixed(2));
  const L_sys_ms = apiLatencyMs !== null ? apiLatencyMs : L_sys_acc;
  const totalRuptures = Object.values(macCounts).reduce((a, b) => a + b, 0);

  return {
    sessionId: state.sessionId,
    origin: state.origin,
    taskId: state.taskId,
    conditionId: state.conditionId,
    seed: state.seed,
    terminated: state.terminated,
    S_tau,
    R_e,
    E_slip,
    E_lapse,
    E_mist,
    E_total,
    N_op,
    A_exec,
    A_klm_esp: klm.A_esp,
    A_klm_sup: klm.A_sup,
    A_nav,
    A_nav_klm: klm.A_nav,
    A_sup,
    U_sup,
    U_sup_unicos,
    N_jargao,
    r_sup,
    U_exp,
    U_exp_unicos: uniqueExpansions.size,
    U_help_L3,
    T_sim_s,
    T_klm_s,
    T_hes_s,
    L_sys_ms,
    E_final: state.E_t,
    totalRuptures,
    macCounts,
  };
}
