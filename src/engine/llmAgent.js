/**
 * UXAgent Decision Module: Google Gemini REST API (`gemini-2.5-flash`) + Offline MockAgent
 * Strictly consumes ONLY sanitized observation `o_t` (zero access to `s_t`).
 */

import { assertInformationBoundary } from './observationTranslator.js';

export const SYSTEM_PROMPT_LUCAS = `[IDENTITY]
Você é Lucas Andrade, 20 anos, estudante universitário de 2º período em transição de carreira.
Você é muito curioso e investigativo, adora resolver problemas complexos e expressar criatividade (Perfil I-A).
Você odeia rotinas burocráticas, planilhas repetitivas, regras engessadas e vendas sob pressão.

[GOAL]
Complete a tarefa atual da avaliação vocacional refletindo fielmente seus interesses, tomando decisões baseadas APENAS nos textos e opções visíveis na tela atual.

[CONSTRAINTS]
1. Responda APENAS em JSON estrito obedecendo ao schema abaixo.
2. Escolha EXATAMENTE uma fala da lista 'available_utterances' fornecida. Não invente comandos ou IDs.
3. Se um texto estiver resumido ou contiver [TERMO_TECNICO], você pode pedir ajuda antes de decidir.

[JSON OUTPUT SCHEMA]
{
  "u_id": "string (ex: u:SelecionarLikert)",
  "target": "string ou null (ex: STEP1_CARD1)",
  "value": "number, string, boolean ou null"
}`;

/**
 * Validate whether a candidate utterance matches `available_utterances` in `o_t`
 */
export function validateUtteranceAgainstObservation(candidate, observation) {
  if (!candidate || typeof candidate !== 'object' || !candidate.u_id) {
    return { valid: false, reason: 'JSON sem u_id válido.' };
  }

  const avail = observation.available_utterances || [];
  const matchingSpecs = avail.filter((spec) => spec.u_id === candidate.u_id);
  if (matchingSpecs.length === 0) {
    return {
      valid: false,
      reason: `u_id "${candidate.u_id}" não está habilitado em available_utterances.`,
    };
  }

  // Match target if spec requires a target
  const targetMatch = matchingSpecs.find((spec) => {
    if (spec.target === null || spec.target === undefined) return true;
    return spec.target === candidate.target;
  });

  if (!targetMatch) {
    return {
      valid: false,
      reason: `target "${candidate.target}" inválido para ${candidate.u_id}.`,
    };
  }

  // Normalize value against allowed_values or fixed value
  let normalizedValue = candidate.value ?? null;
  if (Array.isArray(targetMatch.allowed_values)) {
    const numVal = Number(normalizedValue);
    if (!targetMatch.allowed_values.includes(numVal)) {
      normalizedValue = targetMatch.allowed_values[0];
    } else {
      normalizedValue = numVal;
    }
  } else if (targetMatch.value !== undefined) {
    // Check if there are multiple value variants for same u_id + target (e.g. RAPIDA vs COMPLETA, TOOLTIP vs EXPANDIR)
    const exactVariant = matchingSpecs.find(
      (s) =>
        (s.target === null || s.target === candidate.target) &&
        String(s.value) === String(candidate.value)
    );
    normalizedValue = exactVariant ? exactVariant.value : targetMatch.value;
  }

  return {
    valid: true,
    utterance: {
      u_id: candidate.u_id,
      target: targetMatch.target ?? null,
      value: normalizedValue,
    },
  };
}

/**
 * Lexical valence analyzer operating strictly over visible text & visible tooltip in `o_t`
 * Never inspects internal poles or hidden metadata.
 */
function inferVisibleValenceForLucas(visibleText = '', tooltipExplanation = '') {
  const combined = `${visibleText} ${tooltipExplanation}`.toLowerCase();

  // Check if there is a restrictive turnaround clause ("contudo", "entretanto", "todavia", "porém")
  const restrictiveMarkers = [
    'contudo,',
    'entretanto,',
    'todavia,',
    'porém,',
    'consiste exclusivamente em',
    'restringe-se',
    'restringem-se',
    'limita-se estritamente',
    'resume-se inteiramente',
  ];

  let focusSegment = combined;
  for (const marker of restrictiveMarkers) {
    const idx = combined.indexOf(marker);
    if (idx >= 0) {
      // Weight the real daily duty described after the restrictive conjunction heavily
      focusSegment = combined.slice(idx) + ' ' + combined.slice(idx);
      break;
    }
  }

  const positivePatterns = [
    'investig',
    'fenômen',
    'fenomen',
    'científic',
    'cientific',
    'hipótes',
    'hipotes',
    'pesquis',
    'dados',
    'algoritm',
    'empíric',
    'empiric',
    'epistemológ',
    'epistemolog',
    'heurístic',
    'heuristic',
    'inferência computacional',
    'taxonômic',
    'taxonomic',
    'epidemiológic',
    'bioestatístic',
    'cérebro',
    'cognitiv',
    'genétic',
    'bioquímic',
    'sociológic',
    'criptográfic',
    'forense digital',
    'nanotecnologia',
    'modelagem',
    'preditiv',
    'astronômic',
    'aprendizado de máquina',
    'enigmas intelectuais',
    'descobert',
    'visuais',
    'audiovisu',
    'design',
    'estétic',
    'estetic',
    'autora',
    'criativ',
    'arte',
    'ilustraç',
    'multimídia',
    'poétic',
    'interativ',
    'narrativ',
    'roteiros',
    'literári',
    'musica',
    'arquitetônic',
    'trilhas sonoras',
    'cinematográfic',
    'jogos digitais',
    'moda',
    'exposições culturais',
    'fotografar',
    'tipografia',
    'espetáculos',
  ];

  const strongNegativePatterns = [
    'burocrátic',
    'burocratic',
    'planilh',
    'contáb',
    'contab',
    'carimb',
    'fisca',
    'cartoria',
    'escrituraç',
    'conciliação patrimonial',
    'convencional-catalográfico',
    'conformidade',
    'checklists',
    'cronogramas operacionais',
    'sistemas erp',
    'impostos',
    'folhas de pagamento',
    'balancetes',
    'bancos de dados cadastrais',
    'reembolso',
    'minutas administrativas',
    'arquivo morto',
    'almoxarifado',
    'repetitiv',
    'formulários padronizados',
    'protocolos institucionais',
    'protocolos internos',
    'cadastros',
    'boletos',
    'telemarketing',
    'ligações frias',
    'chamadas frias',
    'vendas',
    'comiss',
    'outbound',
    'metas horárias',
    'metas diárias',
    'metas agressivas',
    'persuasão telefônica',
    'fechamento comercial',
    'contratos comerciais',
    'investidores',
    'crescimento',
    'lançamento de produtos',
    'empreendimento próprio',
    'juridicamente',
    'faturamento',
    'negociações políticas',
    'comércio exterior',
    'liderança comercial',
    'manutenção mecânica',
    'motores industriais',
    'tornos mecânicos',
    'maquinário',
    'obras civis',
    'manejo florestal',
    'madeira',
    'telecomunicações',
    'aeronaves',
    'soldagem',
    'usinagem',
    'topográfic',
    'animais',
    'hidráulicos',
    'estruturas metálicas',
    'ferramentas pneumáticas',
  ];

  const neutralSocialPatterns = [
    'comunitári',
    'socioeducativ',
    'acolhimento',
    'escuta empática',
    'rodas de conversa',
  ];

  let posHits = 0;
  let negHits = 0;
  let socHits = 0;

  for (const p of positivePatterns) {
    if (focusSegment.includes(p)) posHits += 1;
  }
  for (const n of strongNegativePatterns) {
    if (focusSegment.includes(n)) negHits += 2;
  }
  for (const s of neutralSocialPatterns) {
    if (focusSegment.includes(s)) socHits += 1;
  }

  if (negHits > 0 && negHits >= posHits) {
    return { score: negHits >= 4 ? 1 : 2, polarity: 'negative' };
  }
  if (posHits > 0 && negHits === 0) {
    return { score: posHits >= 2 ? 5 : 4, polarity: 'positive' };
  }
  if (socHits > 0) {
    return { score: 3, polarity: 'neutral' };
  }
  return { score: 3, polarity: 'uncertain' };
}

/**
 * Deterministic Offline MockAgent — operates 100% over `o_t` + agent episodic trace
 */
export function decideWithMockAgent(observation, agentMemory = {}) {
  assertInformationBoundary(observation);

  const memory = {
    visitedStepsForTie: new Set(agentMemory.visitedStepsForTie || []),
    pendingTieSteps: Array.from(agentMemory.pendingTieSteps || []),
    checkedDrawerNoM4: Boolean(agentMemory.checkedDrawerNoM4),
    targetStepGoal: agentMemory.targetStepGoal || null,
    returnToEndAfterFix: Boolean(agentMemory.returnToEndAfterFix),
  };

  const scene = observation.scene;
  const content = observation.screen_content || {};
  const avail = observation.available_utterances || [];

  // 0. General Help Modal open (SCENE_HELP_L3)
  if (scene === 'SCENE_HELP_L3') {
    const closeHelp = avail.find((u) => u.u_id === 'u:FecharAjudaGeral') || {
      u_id: 'u:FecharAjudaGeral',
      target: 'MODAL_HELP_L3',
      value: null,
    };
    return {
      utterance: {
        u_id: closeHelp.u_id,
        target: closeHelp.target ?? 'MODAL_HELP_L3',
        value: null,
      },
      nextMemory: serializeMemory(memory),
      provider: 'MockAgent (Offline Determinístico)',
      apiLatencyMs: 0,
    };
  }

  // 1. Drawer open (SCENE_S3_DRAWER)
  if (scene === 'SCENE_S3_DRAWER') {
    const stepsOverview = content.steps_overview || [];
    const jumpSpecs = avail.filter((u) => u.u_id === 'u:SaltarParaEtapa');

    for (const s of stepsOverview) {
      if (
        (s.badges || []).includes('TIE') &&
        !memory.visitedStepsForTie.has(s.step) &&
        !memory.pendingTieSteps.includes(s.step)
      ) {
        memory.pendingTieSteps.push(s.step);
      }
    }

    // Find priority target step: DOUBT > INCOMPLETE > unvisited TIE > last step
    const doubtStep = stepsOverview.find((s) => (s.badges || []).includes('DOUBT'));
    const incompleteStep = stepsOverview.find((s) =>
      (s.badges || []).includes('INCOMPLETE')
    );
    const tieStepFromBadge = stepsOverview.find(
      (s) => (s.badges || []).includes('TIE') && !memory.visitedStepsForTie.has(s.step)
    );
    const nextPendingTie = memory.pendingTieSteps.find(
      (stNum) => !memory.visitedStepsForTie.has(stNum)
    );

    let desiredStep = null;
    if (doubtStep) desiredStep = doubtStep.step;
    else if (incompleteStep) desiredStep = incompleteStep.step;
    else if (tieStepFromBadge) desiredStep = tieStepFromBadge.step;
    else if (nextPendingTie) desiredStep = nextPendingTie;
    else if (memory.returnToEndAfterFix && stepsOverview.length > 0) {
      desiredStep = stepsOverview[stepsOverview.length - 1].step;
      memory.returnToEndAfterFix = false;
    }

    if (jumpSpecs.length > 0 && desiredStep !== null) {
      return {
        utterance: { u_id: 'u:SaltarParaEtapa', target: null, value: desiredStep },
        nextMemory: {
          ...memory,
          visitedStepsForTie: Array.from(memory.visitedStepsForTie),
          targetStepGoal: null,
        },
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    // M4 is OFF: memorize desiredStep and close drawer to navigate sequentially
    return {
      utterance: { u_id: 'u:FecharResumo', target: null, value: null },
      nextMemory: {
        ...memory,
        checkedDrawerNoM4: jumpSpecs.length === 0,
        targetStepGoal: desiredStep,
        visitedStepsForTie: Array.from(memory.visitedStepsForTie),
      },
      provider: 'MockAgent (Offline Determinístico)',
    };
  }

  // 2. Onboarding (SCENE_S1_ONBOARD)
  if (scene === 'SCENE_S1_ONBOARD') {
    if (!content.selected_mode) {
      return {
        utterance: {
          u_id: 'u:SelecionarModo',
          target: 'SELECT_MODE',
          value: 'COMPLETA',
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }
    if (!content.rules_acknowledged) {
      return {
        utterance: {
          u_id: 'u:MarcarCienciaRegras',
          target: 'CHK_ACK_RULES',
          value: true,
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }
    return {
      utterance: {
        u_id: 'u:IniciarAvaliacao',
        target: 'BTN_START_ASSESSMENT',
        value: null,
      },
      nextMemory: serializeMemory(memory),
      provider: 'MockAgent (Offline Determinístico)',
    };
  }

  // 3. Progressive Card Deck (SCENE_S2_STEP)
  if (scene === 'SCENE_S2_STEP') {
    const currentStep = content.current_step;
    const totalSteps = content.total_steps;
    const cards = content.cards || [];

    // If sequential backtracking towards a specific earlier step (when M4=OFF)
    if (memory.targetStepGoal && currentStep > memory.targetStepGoal) {
      const canBack = avail.some((u) => u.u_id === 'u:RetrocederEtapa');
      if (canBack) {
        return {
          utterance: {
            u_id: 'u:RetrocederEtapa',
            target: 'BTN_PREV_STEP',
            value: null,
          },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
    }

    if (memory.targetStepGoal === currentStep) {
      memory.targetStepGoal = null;
    }

    // Close any open tooltip first if already read & rated? Not strictly needed, only if desired
    for (const card of cards) {
      const hasOpaqueToken = card.visible_text.includes('[TERMO_TECNICO');
      const needsExpand = Boolean(card.can_expand_more);

      // Inspect card if unanswered, has doubt_flagged, or has high rating (>=4) while suspicious/negative
      const valenceNow = inferVisibleValenceForLucas(
        card.visible_text,
        card.tooltip_explanation || ''
      );

      const isUnanswered = card.selected_likert === null;
      const isFlaggedDoubt = Boolean(card.doubt_flagged);
      const looksSuspiciousHigh =
        typeof card.selected_likert === 'number' &&
        card.selected_likert >= 4 &&
        (needsExpand || hasOpaqueToken || valenceNow.polarity === 'negative');
      const looksSlippedRating =
        typeof card.selected_likert === 'number' &&
        !needsExpand &&
        !hasOpaqueToken &&
        ((valenceNow.polarity === 'positive' && card.selected_likert <= 3) ||
          (valenceNow.polarity === 'negative' && card.selected_likert >= 3));

      if (isUnanswered || isFlaggedDoubt || looksSuspiciousHigh || looksSlippedRating) {
        if (hasOpaqueToken && !card.tooltip_explanation) {
          return {
            utterance: { u_id: 'u:PedirAjuda', target: card.id, value: 'TOOLTIP' },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }

        if (needsExpand) {
          return {
            utterance: { u_id: 'u:PedirAjuda', target: card.id, value: 'EXPANDIR' },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }

        // If still uncertain on unmasked jargon without tooltip read, request tooltip
        if (
          valenceNow.polarity === 'uncertain' &&
          !card.tooltip_explanation &&
          avail.some(
            (u) =>
              u.u_id === 'u:PedirAjuda' &&
              u.target === card.id &&
              u.value === 'TOOLTIP'
          )
        ) {
          return {
            utterance: { u_id: 'u:PedirAjuda', target: card.id, value: 'TOOLTIP' },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }

        const desiredScore = valenceNow.score;
        if (card.selected_likert === null) {
          return {
            utterance: {
              u_id: 'u:SelecionarLikert',
              target: card.id,
              value: desiredScore,
            },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }

        if (
          (valenceNow.polarity === 'negative' && card.selected_likert > 2) ||
          (valenceNow.polarity === 'positive' && card.selected_likert < 4)
        ) {
          memory.visitedStepsForTie.add(currentStep);
          memory.returnToEndAfterFix = true;
          return {
            utterance: {
              u_id: 'u:AlterarLikert',
              target: card.id,
              value: desiredScore,
            },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }

        if (isFlaggedDoubt) {
          memory.returnToEndAfterFix = true;
          return {
            utterance: {
              u_id: 'u:MarcarDuvida',
              target: card.id,
              value: false,
            },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }
      }
    }

    memory.visitedStepsForTie.add(currentStep);

    // Check if at end of block with active doubt on an earlier step
    const hasGlobalDoubts =
      typeof content.global_alerts === 'string' &&
      content.global_alerts.includes('dúvida marcada');

    if (currentStep === totalSteps && hasGlobalDoubts) {
      if (!memory.checkedDrawerNoM4) {
        return {
          utterance: {
            u_id: 'u:AbrirResumo',
            target: 'DRAWER_SUMMARY',
            value: null,
          },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
      // M4 is off: backtrack sequentially to Step 1
      return {
        utterance: {
          u_id: 'u:RetrocederEtapa',
          target: 'BTN_PREV_STEP',
          value: null,
        },
        nextMemory: serializeMemory({ ...memory, targetStepGoal: 1 }),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    // If we fixed a card on an earlier step and M4 is ON, open drawer if more tie steps remain or distance >= 2
    const hasRemainingTieSteps = memory.pendingTieSteps.some(
      (stNum) => !memory.visitedStepsForTie.has(stNum)
    );
    if (
      (hasRemainingTieSteps || (memory.returnToEndAfterFix && totalSteps - currentStep >= 2)) &&
      !memory.checkedDrawerNoM4
    ) {
      return {
        utterance: {
          u_id: 'u:AbrirResumo',
          target: 'DRAWER_SUMMARY',
          value: null,
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    return {
      utterance: {
        u_id: 'u:AvancarEtapa',
        target: 'BTN_NEXT_STEP',
        value: null,
      },
      nextMemory: serializeMemory(memory),
      provider: 'MockAgent (Offline Determinístico)',
    };
  }

  // 4. Career Dilemma Matrix (SCENE_S3_DILEMMA)
  if (scene === 'SCENE_S3_DILEMMA') {
    const candidates = content.candidates || [];
    const slots = content.rank_slots || {};
    const chosenIds = [slots.SLOT_1, slots.SLOT_2, slots.SLOT_3].filter(Boolean);

    // Verify if any already-allocated slot contains a negative candidate (e.g. from M2 slip!)
    for (const cid of chosenIds) {
      const cObj = candidates.find((c) => c.id === cid);
      if (cObj) {
        const val = inferVisibleValenceForLucas(
          cObj.visible_text,
          cObj.tooltip_explanation || ''
        );
        if (val.polarity === 'negative') {
          return {
            utterance: {
              u_id: 'u:LimparSlots',
              target: 'BTN_CLEAR_SLOTS',
              value: null,
            },
            nextMemory: serializeMemory(memory),
            provider: 'MockAgent (Offline Determinístico)',
          };
        }
      }
    }

    // First gather info on any truncated or masked candidates before committing slots
    for (const cand of candidates) {
      if (cand.already_allocated) continue;
      if (cand.visible_text.includes('[TERMO_TECNICO') && !cand.tooltip_explanation) {
        return {
          utterance: { u_id: 'u:PedirAjuda', target: cand.id, value: 'TOOLTIP' },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
      if (cand.can_expand_more) {
        return {
          utterance: { u_id: 'u:PedirAjuda', target: cand.id, value: 'EXPANDIR' },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
      const val = inferVisibleValenceForLucas(
        cand.visible_text,
        cand.tooltip_explanation || ''
      );
      if (val.polarity === 'uncertain' && !cand.tooltip_explanation) {
        return {
          utterance: { u_id: 'u:PedirAjuda', target: cand.id, value: 'TOOLTIP' },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
    }

    // Allocate positive candidates to open slots 1..3
    const nextSlot = !slots.SLOT_1 ? 1 : !slots.SLOT_2 ? 2 : !slots.SLOT_3 ? 3 : null;
    if (nextSlot !== null) {
      const positiveCand = candidates.find((cand) => {
        if (cand.already_allocated) return false;
        const val = inferVisibleValenceForLucas(
          cand.visible_text,
          cand.tooltip_explanation || ''
        );
        return val.polarity === 'positive';
      });

      if (positiveCand) {
        return {
          utterance: {
            u_id: 'u:AlocarSlot',
            target: positiveCand.id,
            value: nextSlot,
          },
          nextMemory: serializeMemory(memory),
          provider: 'MockAgent (Offline Determinístico)',
        };
      }
    }

    return {
      utterance: {
        u_id: 'u:SubmeterDilema',
        target: 'BTN_SUBMIT_DILEMMA',
        value: null,
      },
      nextMemory: serializeMemory(memory),
      provider: 'MockAgent (Offline Determinístico)',
    };
  }

  // 5. Hexagonal Results (SCENE_S4_HEX)
  if (scene === 'SCENE_S4_HEX') {
    if (content.finish_button_enabled && !content.tie_detected) {
      return {
        utterance: {
          u_id: 'u:FinalizarAvaliacao',
          target: 'BTN_FINISH_ASSESSMENT',
          value: null,
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    // Tie detected: inspect node once, then open summary drawer (or backtrack if M4=OFF)
    if (!content.inspected_node) {
      return {
        utterance: {
          u_id: 'u:InspecionarNoHex',
          target: 'HEX_NODE_C',
          value: 'C',
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    if (!memory.checkedDrawerNoM4) {
      return {
        utterance: {
          u_id: 'u:AbrirResumo',
          target: 'BTN_OPEN_SUMMARY_DRAWER',
          value: null,
        },
        nextMemory: serializeMemory(memory),
        provider: 'MockAgent (Offline Determinístico)',
      };
    }

    // M4 is off: sequential backtrack from S4 -> Step 5 -> ... -> Step 1
    return {
      utterance: {
        u_id: 'u:RetrocederEtapa',
        target: 'BTN_PREV_STEP',
        value: null,
      },
      nextMemory: serializeMemory({
        ...memory,
        targetStepGoal: memory.targetStepGoal || 1,
      }),
      provider: 'MockAgent (Offline Determinístico)',
    };
  }

  // Fallback to first valid utterance
  const first = avail[0] || { u_id: 'u:AbandonarTarefa', target: null, value: null };
  return {
    utterance: {
      u_id: first.u_id,
      target: first.target ?? null,
      value: Array.isArray(first.allowed_values)
        ? first.allowed_values[0]
        : first.value ?? null,
    },
    nextMemory: serializeMemory(memory),
    provider: 'MockAgent (Fallback)',
  };
}

function serializeMemory(mem) {
  return {
    visitedStepsForTie: Array.from(mem.visitedStepsForTie || []),
    pendingTieSteps: Array.from(mem.pendingTieSteps || []),
    checkedDrawerNoM4: Boolean(mem.checkedDrawerNoM4),
    targetStepGoal: mem.targetStepGoal || null,
    returnToEndAfterFix: Boolean(mem.returnToEndAfterFix),
  };
}

/**
 * Call Google Gemini 2.5 Flash REST API directly from client with strict JSON guardrails + retry,
 * seamlessly falling back to MockAgent if API key is empty or network fails.
 */
export async function requestAgentDecision({
  observation,
  recentTrace = [],
  apiKey = '',
  agentMemory = {},
  useMockFallback = true,
}) {
  assertInformationBoundary(observation);

  const trimmedKey = (apiKey || '').trim();
  if (!trimmedKey) {
    const mockRes = decideWithMockAgent(observation, agentMemory);
    return { ...mockRes, apiLatencyMs: 0 };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    trimmedKey
  )}`;

  let lastErrorReason = null;
  const tStart = Date.now();

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const userPayload = {
        recent_actions_taken: recentTrace.slice(-6),
        current_observation_o_t: observation,
        validation_feedback: lastErrorReason || undefined,
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT_LUCAS }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: JSON.stringify(userPayload, null, 2) }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            topP: 0.95,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText.slice(0, 180)}`);
      }

      const data = await res.json();
      const rawText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(rawText);

      const check = validateUtteranceAgainstObservation(parsed, observation);
      if (check.valid) {
        return {
          utterance: check.utterance,
          nextMemory: agentMemory,
          provider: 'Gemini 2.5 Flash (API)',
          apiLatencyMs: Date.now() - tStart,
        };
      }

      lastErrorReason = `Sua resposta anterior foi rejeitada: ${check.reason}. Escolha APENAS uma opção válida de available_utterances.`;
    } catch (err) {
      lastErrorReason = err.message;
    }
  }

  if (useMockFallback) {
    const fallback = decideWithMockAgent(observation, agentMemory);
    return {
      ...fallback,
      provider: `MockAgent (Fallback após erro API: ${lastErrorReason})`,
      apiLatencyMs: Date.now() - tStart,
    };
  }

  throw new Error(`Falha no UXAgent LLM: ${lastErrorReason}`);
}
