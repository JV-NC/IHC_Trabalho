/**
 * Smoke Test Suite (Etapa 6)
 * Validates word counts, Information Boundary, MoLIC transitions, MAC ruptures,
 * External Verifier (C1, C2, V1, V2), and JSONL schema across conditions.
 */

import { TASKS_DATA, countWords } from '../src/data/tasksData.js';
import { buildRiasecDiagnosticReport } from '../src/data/riasecReportCatalog.js';
import {
  computeHexScores,
  createInitialSessionState,
  stepMolicMachine,
} from '../src/engine/molicMachine.js';
import {
  buildObservation,
  assertInformationBoundary,
} from '../src/engine/observationTranslator.js';
import { computeSessionMetrics } from '../src/engine/verifierAndMac.js';
import { decideWithMockAgent } from '../src/engine/llmAgent.js';
import { serializeEventsToJsonl } from '../src/engine/logger.js';

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

// 1. Validate Task Data Word Counts & FULL_60 Balance
console.log('=== 1. Validando Bateria Completa (60 Questões) e Contagem de Palavras ===');
const poleCounts60 = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
let total60Count = 0;
for (let s = 1; s <= 10; s += 1) {
  const cards = TASKS_DATA.FULL_60.steps[s] || [];
  assert(cards.length === 6, `FULL_60 Etapa ${s} deve ter 6 questões`);
  for (const c of cards) {
    total60Count += 1;
    poleCounts60[c.polo_riasec] += 1;
  }
}
console.log(`  FULL_60 Total: ${total60Count} questões | Distribuição:`, poleCounts60);
assert(total60Count === 60, 'FULL_60 deve ter exatamente 60 questões');
for (const p of ['R', 'I', 'A', 'S', 'E', 'C']) {
  assert(poleCounts60[p] === 10, `FULL_60 Polo ${p} deve ter exatamente 10 questões`);
}

for (const card of TASKS_DATA.C1.steps[1]) {
  const w = countWords(card.text);
  assert(w <= 22, `C1 ${card.id} excedeu 22 palavras (${w})`);
}

for (const card of TASKS_DATA.C2.steps[3]) {
  const w = countWords(card.text);
  assert(w >= 52 && w <= 64, `C2 ${card.id} fora do intervalo 52..64 palavras (${w})`);
}

// 2. Run all 5 scenarios (FULL_60 + C1, C2, V1, V2) across all 4 experimental conditions
console.log('\n=== 2. Executando Simulações UXAgent (5 Cenários x 4 Condições, seed=1001) ===');
const tasks = ['FULL_60', 'C1', 'C2', 'V1', 'V2'];
const conditions = [
  'PERSONA_SP',
  'COMPARADOR_SC',
  'ABLACAO_NO_DRAWER',
  'PROMPT_ONLY',
];

const allSampleEvents = [];
const summaryRows = [];

for (const taskId of tasks) {
  for (const conditionId of conditions) {
    const { state: initState, rng } = createInitialSessionState({
      taskId,
      conditionId,
      origin: 'synthetic',
      seed: 1001,
    });

    let state = initState;
    let memory = {};
    let safety = 0;

    while (!state.terminated && safety < 260) {
      const obs = buildObservation(state);
      assertInformationBoundary(obs);
      const decision = decideWithMockAgent(obs, memory);
      memory = decision.nextMemory;
      const res = stepMolicMachine(state, decision.utterance, rng);
      state = res.nextState;
      if (res.logEntry && (taskId === 'C1' || taskId === 'C2')) {
        allSampleEvents.push(res.logEntry);
      }
      safety += 1;
    }

    if (taskId === 'FULL_60' && conditionId === 'PERSONA_SP') {
      const hex = computeHexScores(state);
      const diag = buildRiasecDiagnosticReport(
        hex.scores,
        hex.answeredCardCount,
        hex.cardCountByPole
      );
      console.log(
        `  [Diagnóstico 60q Gerado] Código Holland: ${diag.hollandCode} | Arquétipo: ${diag.archetypeTitle} | Carreiras: ${diag.recommendedCareers.length}`
      );
      assert(diag.hollandCode.length === 3, 'Código Holland deve ter 3 letras');
      assert(diag.summaryParagraphs.length === 3, 'Relatório deve ter 3 parágrafos explicativos');
      assert(diag.recommendedCareers.length >= 5, 'Relatório deve sugerir >=5 carreiras');
    }

    const metrics = computeSessionMetrics(state);
    summaryRows.push({
      Tarefa: metrics.taskId,
      Condicao: metrics.conditionId,
      S_tau: metrics.S_tau,
      R_e: metrics.R_e,
      A_exec: `${metrics.A_exec} (KLM:${metrics.A_klm_esp})`,
      A_nav: `${metrics.A_nav} (KLM:${metrics.A_nav_klm})`,
      r_sup: metrics.r_sup,
      T_sim_s: `${metrics.T_sim_s}s`,
      E_final: metrics.E_final,
      OQueEIsso: metrics.macCounts['O que é isso?'],
      Epa: metrics.macCounts['Epa!'],
      VaiOutroJeito: metrics.macCounts['Vai de outro jeito.'],
      PorQueNaoFunc: metrics.macCounts['Por que não funciona?'],
    });
  }
}

console.table(summaryRows);

// Verify key IHC hypotheses from the development plan:
const findRow = (t, c) =>
  summaryRows.find((r) => r.Tarefa === t && r.Condicao === c);

assert(
  findRow('FULL_60', 'PERSONA_SP').S_tau === 1 &&
    findRow('FULL_60', 'COMPARADOR_SC').S_tau === 1,
  'FULL_60 (60 perguntas) deve atingir sucesso externo e traçar perfil I-A em PERSONA_SP e COMPARADOR_SC'
);
assert(
  findRow('C1', 'PERSONA_SP').S_tau === 1 &&
    findRow('C1', 'COMPARADOR_SC').S_tau === 1,
  'C1 deve concluir com sucesso em PERSONA_SP e COMPARADOR_SC'
);
assert(
  findRow('C1', 'PERSONA_SP').OQueEIsso > findRow('C1', 'COMPARADOR_SC').OQueEIsso,
  'PERSONA_SP em C1 deve acionar mais suporte ("O que é isso?") que COMPARADOR_SC'
);
assert(
  findRow('C2', 'ABLACAO_NO_DRAWER').VaiOutroJeito >= 1,
  'ABLACAO_NO_DRAWER em C2 deve registrar ruptura MAC "Vai de outro jeito."'
);
assert(
  findRow('V2', 'ABLACAO_NO_DRAWER').VaiOutroJeito >= 1,
  'ABLACAO_NO_DRAWER em V2 deve registrar ruptura MAC "Vai de outro jeito."'
);
assert(
  findRow('V1', 'PERSONA_SP').S_tau === 1 &&
    findRow('V2', 'PERSONA_SP').S_tau === 1,
  'V1 e V2 devem atingir sucesso externo em PERSONA_SP'
);

// 3. Validate JSONL Serialization Schema
const jsonlSample = serializeEventsToJsonl(allSampleEvents);
const lines = jsonlSample.trim().split('\n');
assert(lines.length > 20, 'JSONL deve conter todas as transições de C1 e C2');
const parsedFirst = JSON.parse(lines[0]);
const requiredFields = [
  'timestamp',
  'session_id',
  'origin',
  'task_id',
  'condition_id',
  'seed',
  'step_index',
  'scene_before',
  'scene_after',
  'E_before',
  'E_after',
  'u_intended',
  'u_executed',
  'd_response',
  't_klm_ms',
  't_hes_ms',
  't_sim_ms',
  'mac_ruptures',
  'external_success',
];
for (const f of requiredFields) {
  assert(f in parsedFirst, `Campo obrigatório ausente no JSONL: ${f}`);
}

console.log(
  `\n=== 3. Esquema JSONL Validado (${lines.length} linhas geradas com sucesso) ===`
);
console.log('Exemplo de linha JSONL:\n', lines[0]);
console.log('\nSMOKE TEST CONCLUÍDO COM 100% DE SUCESSO!');
