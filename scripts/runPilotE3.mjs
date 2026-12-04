/**
 * Script de Execucao do Piloto Real de Calibracao E3 (C1 e C2 exclusivamente)
 * Mantem V1 e V2 estritamente intocadas durante a calibracao.
 * Gera logs .jsonl, prompts/contextos capturados, dicionario e Tabela IV calculada em ./pilot_e3_output/.
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

import { TASKS_DATA, countWords } from '../src/data/tasksData.js';
import { createInitialSessionState, stepMolicMachine } from '../src/engine/molicMachine.js';
import { buildObservation, assertInformationBoundary } from '../src/engine/observationTranslator.js';
import { decideWithMockAgent, SYSTEM_PROMPT_LUCAS } from '../src/engine/llmAgent.js';
import {
  UNIFIED_KLM_BASELINES,
  MAC_10_TAGS,
  evaluateObservableMac10,
  computeSessionMetrics,
} from '../src/engine/verifierAndMac.js';

const FORBIDDEN_KEYS_COUNT = 21;
const OUT_DIR = path.resolve(process.cwd(), 'pilot_e3_output');
fs.mkdirSync(OUT_DIR, { recursive: true });

function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}
function sampleStd(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length - 1));
}
function wilsonCI(k, n, z = 1.959963984540054) {
  const p = k / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, center - half), Math.min(1, center + half)];
}

const RUN_MATRIX = [
  { taskId: 'C1', conditionId: 'COMPARADOR_SC', n: 30, file: 'C1_SC.jsonl' },
  { taskId: 'C1', conditionId: 'PERSONA_SP', n: 30, file: 'C1_SP.jsonl' },
  { taskId: 'C2', conditionId: 'COMPARADOR_SC', n: 30, file: 'C2_SC.jsonl' },
  { taskId: 'C2', conditionId: 'PERSONA_SP', n: 30, file: 'C2_SP.jsonl' },
  { taskId: 'C2', conditionId: 'ABLACAO_NO_DRAWER', n: 15, file: 'C2_ABLACAO_M4off.jsonl' },
];

const capturedPrompts = [];
const allSummaries = [];
let totalLeakChecks = 0;

for (const batch of RUN_MATRIX) {
  assert(
    batch.taskId === 'C1' || batch.taskId === 'C2',
    'V1 e V2 estritamente vedadas no piloto de calibracao E3!'
  );
  const lines = [];
  const sessions = [];

  for (let i = 0; i < batch.n; i += 1) {
    const seed = 1001 + i;
    const { state: initState, rng } = createInitialSessionState({
      taskId: batch.taskId,
      conditionId: batch.conditionId,
      origin: 'synthetic',
      seed,
    });

    let state = initState;
    let memory = {};
    let safety = 0;
    const sessionEntries = [];

    while (!state.terminated && safety < 240) {
      const obs = buildObservation(state);
      assertInformationBoundary(obs);
      totalLeakChecks += 1;

      const dec = decideWithMockAgent(obs, memory);
      memory = dec.nextMemory;
      const res = stepMolicMachine(state, dec.utterance, rng, { apiLatencyMs: 0 });

      if (res.logEntry) {
        sessionEntries.push(res.logEntry);

        if (
          seed === 1001 &&
          (batch.conditionId === 'PERSONA_SP' || batch.conditionId === 'COMPARADOR_SC')
        ) {
          if (
            res.logEntry.step_index === 1 ||
            res.logEntry.blocked_by_barrier ||
            res.logEntry.was_truncated ||
            res.logEntry.was_jargon_masked ||
            res.logEntry.terminated
          ) {
            capturedPrompts.push({
              task_id: batch.taskId,
              condition_id: batch.conditionId,
              seed,
              step_index: res.logEntry.step_index,
              system_prompt: SYSTEM_PROMPT_LUCAS,
              user_task_instruction: TASKS_DATA[batch.taskId].description,
              observation_ot: obs,
              chosen_utterance: dec.utterance,
            });
          }
        }
      }
      state = res.nextState;
      safety += 1;
    }

    const macEval = evaluateObservableMac10(sessionEntries);
    sessionEntries.forEach((entry, idx) => {
      entry.mac_observable_10 = macEval.perStepTags[idx];
      lines.push(JSON.stringify(entry));
    });

    sessions.push(computeSessionMetrics(state, 0));
  }

  fs.writeFileSync(path.join(OUT_DIR, batch.file), `${lines.join('\n')}\n`, 'utf-8');

  const n = sessions.length;
  const kSucc = sessions.filter((s) => s.S_tau === 1).length;
  const [ciLow, ciHigh] = wilsonCI(kSucc, n);
  const resArr = sessions.map((s) => s.R_e);
  const aExecArr = sessions.map((s) => s.A_exec);
  const aNavArr = sessions.map((s) => s.A_nav);
  const uSupArr = sessions.map((s) => s.U_sup);
  const uExpArr = sessions.map((s) => s.U_exp);
  const rSupArr = sessions.filter((s) => typeof s.r_sup === 'number').map((s) => s.r_sup);
  const tSimArr = sessions.map((s) => s.T_sim_s);
  const tHesArr = sessions.map((s) => s.T_hes_s);

  const slips = sessions.reduce((a, s) => a + s.E_slip, 0);
  const lapses = sessions.reduce((a, s) => a + s.E_lapse, 0);
  const mists = sessions.reduce((a, s) => a + s.E_mist, 0);
  const errTot = slips + lapses + mists;

  const macTotals = Object.fromEntries(MAC_10_TAGS.map((k) => [k, 0]));
  for (const s of sessions) {
    for (const k of MAC_10_TAGS) macTotals[k] += s.macCounts[k] || 0;
  }

  allSummaries.push({
    taskId: batch.taskId,
    conditionId: batch.conditionId,
    file: batch.file,
    n,
    total_events: lines.length,
    klm_ref: UNIFIED_KLM_BASELINES[batch.taskId],
    S_tau: {
      k: kSucc,
      n,
      pct: Number(((kSucc / n) * 100).toFixed(1)),
      wilson_ci95_pct: [Number((ciLow * 100).toFixed(1)), Number((ciHigh * 100).toFixed(1))],
    },
    R_e: {
      mean: Number(mean(resArr).toFixed(3)),
      sd: Number(sampleStd(resArr).toFixed(3)),
      errors_per_session: Number((errTot / n).toFixed(2)),
      reason_counts: { slip: slips, lapse: lapses, mistake: mists, total: errTot },
    },
    A_exec: {
      mean: Number(mean(aExecArr).toFixed(2)),
      sd: Number(sampleStd(aExecArr).toFixed(2)),
      delta_esp: Number((mean(aExecArr) - UNIFIED_KLM_BASELINES[batch.taskId].A_esp).toFixed(2)),
      delta_sup: Number((mean(aExecArr) - UNIFIED_KLM_BASELINES[batch.taskId].A_sup).toFixed(2)),
    },
    A_nav: {
      mean: Number(mean(aNavArr).toFixed(2)),
      sd: Number(sampleStd(aNavArr).toFixed(2)),
    },
    support: {
      U_sup_mean: Number(mean(uSupArr).toFixed(2)),
      r_sup_pct: rSupArr.length > 0 ? Number((mean(rSupArr) * 100).toFixed(1)) : 'ND',
      U_exp_mean: Number(mean(uExpArr).toFixed(2)),
      U_exp_sd: Number(sampleStd(uExpArr).toFixed(2)),
    },
    timing: {
      T_sim_mean_s: Number(mean(tSimArr).toFixed(2)),
      T_sim_sd_s: Number(sampleStd(tSimArr).toFixed(2)),
      T_hes_mean_s: Number(mean(tHesArr).toFixed(2)),
      L_sys_ms: 0,
    },
    mac_totals: macTotals,
  });
}

fs.writeFileSync(
  path.join(OUT_DIR, 'tabela_iv_calculada.json'),
  JSON.stringify(
    {
      generated_at: new Date().toISOString(),
      frozen_validation_tasks_untouched: ['V1', 'V2'],
      forbidden_keys_count: FORBIDDEN_KEYS_COUNT,
      leak_assertions_passed: totalLeakChecks,
      word_helper_ok: countWords('ok') === 1,
      summaries: allSummaries,
    },
    null,
    2
  ),
  'utf-8'
);

fs.writeFileSync(
  path.join(OUT_DIR, 'prompts_e_contextos_e3.json'),
  JSON.stringify(
    {
      total_captured: capturedPrompts.length,
      system_prompt_lucas: SYSTEM_PROMPT_LUCAS,
      samples: capturedPrompts,
    },
    null,
    2
  ),
  'utf-8'
);

console.log(`PILOT E3 COMPLETE: ${totalLeakChecks} leak checks passed (0 leaks).`);
for (const s of allSummaries) {
  console.log(
    `${s.taskId} | ${s.conditionId} (n=${s.n}): S=${s.S_tau.pct}% Re=${s.R_e.mean}+/-${s.R_e.sd} A=${s.A_exec.mean}+/-${s.A_exec.sd} Anav=${s.A_nav.mean} Usup=${s.support.U_sup_mean} rsup=${s.support.r_sup_pct} Uexp=${s.support.U_exp_mean} Tsim=${s.timing.T_sim_mean_s}s MAC=${JSON.stringify(s.mac_totals)}`
  );
}
