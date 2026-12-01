/**
 * External Verifier (Task Success Criteria) & Deterministic MAC Rupture Detector
 * Implements Sections 6 and 7 of plano_de_desenvolvimento_e_arquitetura_uxagent.md
 */

import { computeHexScores, getActiveDoubtCardIds } from './molicMachine.js';

/**
 * Check if a selection action is incoherent with Lucas Andrade's I-A profile
 */
function isCoherentWithIAProfile(itemDef, selectedValue, utteranceId) {
  if (!itemDef) return true;
  if (utteranceId === 'u:AlocarSlot') {
    return Boolean(itemDef.is_target_ia);
  }
  if (utteranceId === 'u:SelecionarLikert' || utteranceId === 'u:AlterarLikert') {
    const [minExp, maxExp] = itemDef.expected_likert || [1, 5];
    // High rating (>=3 or >=4) on C/E/R item where expected <=2, or low rating (<=3) on I/A item where expected >=4
    if (maxExp <= 2) return selectedValue <= 2;
    if (minExp >= 4) return selectedValue >= 4;
    return selectedValue >= minExp && selectedValue <= maxExp;
  }
  return true;
}

/**
 * Deterministic External Success Criterion per task (Section 6)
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

    // In Human Mode, completing the assessment and generating a valid Holland code is 100% success.
    // In Synthetic Mode (Lucas Andrade I-A), success also checks that I and A emerged as top-2 poles.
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
 * Deterministic MAC Rupture Detector (Section 7 — strictly boolean rules over transition)
 */
export function detectMacRupturesForTransition({
  stateAfter,
  utterance,
  m2Injected,
  itemDef,
  wasTruncatedBefore,
  wasJargonMaskedBefore,
  blockedByBarrier,
  hitMaxActions,
}) {
  const ruptures = [];

  // 1. "O que é isso?": u_id === 'u:PedirAjuda' (TOOLTIP or EXPANDIR)
  if (utterance.u_id === 'u:PedirAjuda') {
    ruptures.push({
      category: 'O que é isso?',
      errorTag: `HELP_${utterance.value || 'INFO'}`,
    });
  }

  // 2. "Epa!": u:AlterarLikert(i) or u:LimparSlots in t+1 or t+2 after SLIP_ADJACENT or incoherent rating
  if (utterance.u_id === 'u:AlterarLikert' || utterance.u_id === 'u:LimparSlots') {
    const recent = stateAfter.history.slice(-2);
    const hadRecentSlipOrMistake = recent.some((entry) => {
      if (entry.m2_injected === 'ERR_SLIP_ADJACENT') {
        return utterance.u_id === 'u:LimparSlots' || entry.u_executed?.target === utterance.target;
      }
      if (
        utterance.u_id === 'u:AlterarLikert' &&
        entry.u_executed?.target === utterance.target &&
        (entry.u_executed?.u_id === 'u:SelecionarLikert' ||
          entry.u_executed?.u_id === 'u:AlterarLikert')
      ) {
        return true;
      }
      if (
        utterance.u_id === 'u:LimparSlots' &&
        entry.u_executed?.u_id === 'u:AlocarSlot'
      ) {
        return true;
      }
      return false;
    });

    if (hadRecentSlipOrMistake) {
      ruptures.push({
        category: 'Epa!',
        errorTag: 'SELF_CORRECTION_SLIP',
      });
    }
  }

  // 3. "Para mim está bom.": Incoherent selection while truncated (!expanded) or jargon_masked (!tooltip_read)
  if (
    utterance.u_id === 'u:SelecionarLikert' ||
    utterance.u_id === 'u:AlterarLikert' ||
    utterance.u_id === 'u:AlocarSlot'
  ) {
    const coherent = isCoherentWithIAProfile(itemDef, utterance.value, utterance.u_id);
    if (!coherent) {
      if (wasTruncatedBefore) {
        ruptures.push({
          category: 'Para mim está bom.',
          errorTag: 'ERR_MISTAKE_TRUNCATED',
        });
      } else if (wasJargonMaskedBefore) {
        ruptures.push({
          category: 'Para mim está bom.',
          errorTag: 'ERR_MISTAKE_SEMANTIC',
        });
      }
    }
  }

  // 4. "Por que não funciona?": Action blocked by CE/PA barrier
  if (blockedByBarrier) {
    ruptures.push({
      category: 'Por que não funciona?',
      errorTag: 'BARRIER_CE_PA_BLOCK',
    });
  }

  // 5. "Vai de outro jeito.": |Delta step| >= 2 and >= 2 consecutive u:RetrocederEtapa events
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

  // 6. "Desisto.": u:AbandonarTarefa or A_exec >= A_max
  if (utterance.u_id === 'u:AbandonarTarefa' || hitMaxActions) {
    ruptures.push({
      category: 'Desisto.',
      errorTag: hitMaxActions ? 'CEILING_A_MAX_REACHED' : 'EXPLICIT_ABANDON',
    });
  }

  return ruptures;
}

/**
 * Compute consolidated session IHC metrics (S_tau, R_e, A_exec, A_nav, r_sup, T_sim vs KLM)
 */
export function computeSessionMetrics(state) {
  const klm = state.taskSpec.klm;
  const S_tau = state.verification?.success ? 1 : 0;
  const A_exec = state.stepCount;
  const A_nav = state.navCount;
  const A_sup = state.supCount;

  // Relative efficiency R_e = S_tau * min(1, A_esp / max(1, A_exec))
  const R_e = A_exec > 0 ? Number(((S_tau ? 1 : 0) * (klm.A_esp / A_exec)).toFixed(3)) : 0;
  // Support usage ratio r_sup = A_sup / max(1, N_op)
  const r_sup = Number((A_sup / Math.max(1, klm.N_op)).toFixed(3));
  const T_sim_s = Number((state.simTimeTotalMs / 1000).toFixed(2));
  const T_klm_s = Number((klm.T_klm_esp_ms / 1000).toFixed(2));
  const totalRuptures = Object.values(state.macCounts).reduce((a, b) => a + b, 0);

  return {
    sessionId: state.sessionId,
    origin: state.origin,
    taskId: state.taskId,
    conditionId: state.conditionId,
    seed: state.seed,
    terminated: state.terminated,
    S_tau,
    R_e,
    A_exec,
    A_klm_esp: klm.A_esp,
    A_klm_sup: klm.A_sup,
    A_nav,
    A_nav_klm: klm.A_nav,
    A_sup,
    r_sup,
    T_sim_s,
    T_klm_s,
    E_final: state.E_t,
    totalRuptures,
    macCounts: { ...state.macCounts },
  };
}
