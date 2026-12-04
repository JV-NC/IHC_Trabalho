/**
 * Cognitive Mechanisms Engine (M1, M2, M3, M4) & Simulated KLM Timing
 * Implements Section 4.2 and Section 4.3 equations strictly.
 */

import { TRIANGULAR_PRIORS, EXPERIMENTAL_CONDITIONS } from '../data/personaConfig.js';
import { countWords } from '../data/tasksData.js';
import { sampleTriangular, sampleBernoulli } from './prng.js';

/**
 * Sample parameter vector theta_r at session initialization from seed
 */
export function sampleThetaParameters(rng, conditionId) {
  const cond = EXPERIMENTAL_CONDITIONS[conditionId] || EXPERIMENTAL_CONDITIONS.PERSONA_SP;
  const theta = {};

  for (const [key, spec] of Object.entries(TRIANGULAR_PRIORS)) {
    const raw = sampleTriangular(rng, spec.min, spec.mode, spec.max);
    theta[key] = spec.round ? Math.round(raw) : Number(raw.toFixed(4));
  }

  if (cond.isComparator) {
    theta.tau_hes = 0;
  }

  return theta;
}

/**
 * Check if an item's visible text should be truncated under M1
 * Condition: M1 active && E_t < theta_sat && !expanded && W_t > k_trunc
 */
export function checkM1Truncation(itemState, itemDef, E_t, theta, mechanisms) {
  if (!mechanisms.M1) return false;
  if (itemState.expanded) return false;
  const totalWords = countWords(itemDef.text);
  return E_t < theta.theta_sat && totalWords > theta.k_trunc;
}

/**
 * Check if an item's technical jargon should be masked under M3
 * Condition: M3 active && jargon_score >= tau_amb && !tooltip_read
 */
export function checkM3JargonMask(itemState, itemDef, theta, mechanisms) {
  if (!mechanisms.M3) return false;
  if (itemState.tooltip_read) return false;
  return itemDef.jargon_score >= theta.tau_amb && Boolean(itemDef.jargon_term);
}

/**
 * Build visible text with Sign Parity (M1 truncation + M3 jargon masking)
 */
export function renderVisibleItemText(itemState, itemDef, E_t, theta, mechanisms) {
  let visible = itemDef.text;
  const jargonMasked = checkM3JargonMask(itemState, itemDef, theta, mechanisms);
  const isTruncated = checkM1Truncation(itemState, itemDef, E_t, theta, mechanisms);

  if (isTruncated) {
    const words = visible.trim().split(/\s+/);
    visible =
      words.slice(0, theta.k_trunc).join(' ') +
      ` ... [Texto resumido - acione u:PedirAjuda(EXPANDIR, ${itemDef.id})]`;
  }

  if (jargonMasked && itemDef.jargon_term) {
    const maskToken = `[TERMO_TECNICO - use u:PedirAjuda(TOOLTIP, ${itemDef.id})]`;
    if (visible.includes(itemDef.jargon_term)) {
      visible = visible.replace(itemDef.jargon_term, maskToken);
    } else {
      visible = `${visible} ${maskToken}`;
    }
  }

  return {
    visibleText: visible,
    isTruncated,
    jargonMasked,
  };
}

/**
 * Apply Cognitive Reserve Decay (M1) — applied 1x per newly processed words of an item (W_ref = 30):
 * E_{t+1} = max(0, E_t - alpha_r * (W_{proc,t} / 30) * (1 - gamma_{sup,r} * I[tooltip_read(i)]))
 */
export function applyCognitiveDecayForItem(E_t, itemState, itemDef, theta, mechanisms) {
  if (!mechanisms.M1) {
    return { nextE: E_t, wordsProcessedNow: 0 };
  }

  const totalWords = countWords(itemDef.text);
  const isTrunc = checkM1Truncation(itemState, itemDef, E_t, theta, mechanisms);
  const readableWordsNow = isTrunc ? Math.min(totalWords, theta.k_trunc) : totalWords;
  const alreadyProcessed = itemState.words_processed || 0;
  const deltaWords = Math.max(0, readableWordsNow - alreadyProcessed);

  if (deltaWords <= 0) {
    return { nextE: E_t, wordsProcessedNow: 0 };
  }

  const tooltipIndicator = itemState.tooltip_read ? 1 : 0;
  const attenuation = 1 - theta.gamma_sup * tooltipIndicator;
  const drop = theta.alpha * (deltaWords / 30) * attenuation;
  const nextE = Number(Math.max(0, E_t - drop).toFixed(4));

  return {
    nextE,
    wordsProcessedNow: deltaWords,
    updatedTotalWordsProcessed: alreadyProcessed + deltaWords,
  };
}

/**
 * Compute M2 Slip / Lapse probability when C_dom > kappa_wm:
 * p_slip(E_t, C_dom) = min(0.45, p0 + beta * (1 - E_t) * max(0, C_dom - kappa_wm))
 */
export function computePSlip(E_t, C_dom, theta, mechanisms) {
  if (!mechanisms.M2) return 0;
  if (C_dom <= theta.kappa_wm) return 0;
  const excess = Math.max(0, C_dom - theta.kappa_wm);
  const p = Math.min(0.45, theta.p0 + theta.beta * (1 - E_t) * excess);
  return Number(p.toFixed(4));
}

/**
 * Potentially perturb a synthetic agent's selection action via M2
 */
export function maybeApplyM2Perturbation(utterance, state, rng) {
  if (state.origin !== 'synthetic' || !state.mechanisms.M2) {
    return { effectiveUtterance: utterance, m2Injected: null, pSlip: 0 };
  }

  const isLikertAction =
    utterance.u_id === 'u:SelecionarLikert' || utterance.u_id === 'u:AlterarLikert';
  const isSlotAction = utterance.u_id === 'u:AlocarSlot';

  if (!isLikertAction && !isSlotAction) {
    return { effectiveUtterance: utterance, m2Injected: null, pSlip: 0 };
  }

  const cDom = getActiveCDom(state);
  const pSlip = computePSlip(state.E_t, cDom, state.theta, state.mechanisms);

  if (!sampleBernoulli(rng, pSlip)) {
    return { effectiveUtterance: utterance, m2Injected: null, pSlip };
  }

  // 50% SLIP_ADJACENT vs 50% LAPSE_OMISSION
  const isSlip = rng() < 0.5;

  if (isSlip) {
    if (isLikertAction) {
      const origVal = Number(utterance.value) || 3;
      let delta = rng() < 0.5 ? -1 : 1;
      let nextVal = origVal + delta;
      if (nextVal < 1) nextVal = 2;
      if (nextVal > 5) nextVal = 4;
      return {
        effectiveUtterance: { ...utterance, value: nextVal },
        m2Injected: 'ERR_SLIP_ADJACENT',
        intendedUtterance: utterance,
        pSlip,
      };
    }

    if (isSlotAction) {
      const candidates = state.taskSpec.candidates || [];
      const idx = candidates.findIndex((c) => c.id === utterance.target);
      const allocated = new Set(Object.values(state.dilemmaSlots).filter(Boolean));
      const neighbors = [idx - 1, idx + 1]
        .filter((i) => i >= 0 && i < candidates.length)
        .map((i) => candidates[i].id)
        .filter((cid) => !allocated.has(cid));

      if (neighbors.length > 0) {
        const picked = neighbors[Math.floor(rng() * neighbors.length)];
        return {
          effectiveUtterance: { ...utterance, target: picked },
          m2Injected: 'ERR_SLIP_ADJACENT',
          intendedUtterance: utterance,
          pSlip,
        };
      }
    }
  }

  // ERR_LAPSE_OMISSION: premature submission attempt
  if (state.scene === 'SCENE_S2_STEP') {
    return {
      effectiveUtterance: { u_id: 'u:AvancarEtapa', target: null, value: null },
      m2Injected: 'ERR_LAPSE_OMISSION',
      intendedUtterance: utterance,
      pSlip,
    };
  }

  if (state.scene === 'SCENE_S3_DILEMMA') {
    return {
      effectiveUtterance: { u_id: 'u:SubmeterDilema', target: null, value: null },
      m2Injected: 'ERR_LAPSE_OMISSION',
      intendedUtterance: utterance,
      pSlip,
    };
  }

  return { effectiveUtterance: utterance, m2Injected: null, pSlip };
}

/**
 * Active simultaneous items in DOM (C_dom) for current scene
 */
export function getActiveCDom(state) {
  if (state.scene === 'SCENE_S2_STEP') {
    const stepCards = state.taskSpec.steps[state.currentStep] || [];
    return stepCards.length;
  }
  if (state.scene === 'SCENE_S3_DILEMMA') {
    return (state.taskSpec.candidates || []).length;
  }
  return 0;
}

/**
 * Simulated Behavioral Time (Unified KLM + Hesitation) in ms:
 * t_{sim,t} = t_{KLM,v2}(u_t) + 1000 * tau_{hes,r} * ((1 - E_t) + I[jargao_ativo(i_t)])
 * Operators (Card et al., 1980; MacKenzie, 2013):
 *   H = 400ms (step 0), C_new = M(1350)+P(1100)+BB(200)+R(100) = 2750ms,
 *   C_same = M(1350)+BB(200)+R(100) = 1650ms, L(W) = (W / 4.5) * 1000 ms
 */
export function computeSimulatedStepTimeMs(utterance, prevTarget, state, itemDef, itemStateBefore) {
  const homingMs = state.stepCount === 0 ? 400 : 0;
  const sameLocation = Boolean(
    utterance.target && prevTarget && utterance.target === prevTarget
  );
  const cmdMs = sameLocation ? 1650 : 2750;

  let newWordsRead = 0;
  if (itemDef) {
    const uId = utterance.u_id;
    const val = String(utterance.value || '').toUpperCase();
    if (uId === 'u:PedirAjuda' && val === 'TOOLTIP') {
      newWordsRead = countWords(itemDef.tooltip || '');
    } else if (uId === 'u:PedirAjuda' && val === 'EXPANDIR') {
      const total = countWords(itemDef.text || '');
      const processed = itemStateBefore?.words_processed || 0;
      newWordsRead = Math.max(0, total - processed);
    } else if (!itemStateBefore || (itemStateBefore.words_processed || 0) === 0) {
      const isTrunc = checkM1Truncation(
        itemStateBefore || {},
        itemDef,
        state.E_t,
        state.theta,
        state.mechanisms
      );
      const total = countWords(itemDef.text || '');
      newWordsRead = isTrunc ? Math.min(total, state.theta.k_trunc) : total;
    }
  }
  const readMs = Math.round((newWordsRead / 4.5) * 1000);

  let jargonActiveIndicator = 0;
  if (itemDef && itemStateBefore) {
    if (
      itemDef.jargon_score >= state.theta.tau_amb &&
      !itemStateBefore.tooltip_read
    ) {
      jargonActiveIndicator = 1;
    }
  }

  const hesitationSec =
    state.theta.tau_hes * ((1 - state.E_t) + jargonActiveIndicator);
  const t_klm_ms = homingMs + cmdMs + readMs;
  const t_hes_ms = Math.round(hesitationSec * 1000);
  const totalMs = Math.round(t_klm_ms + t_hes_ms);

  return {
    t_klm_ms,
    t_hes_ms,
    t_sim_ms: totalMs,
  };
}
