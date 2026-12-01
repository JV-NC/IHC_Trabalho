/**
 * Persona Configuration & Triangular Distribution Ranges
 * Single Source of Truth from plano_de_desenvolvimento_e_arquitetura_uxagent.md
 */

export const LUCAS_PERSONA = {
  id: 'LUCAS_ANDRADE',
  name: 'Lucas Andrade',
  age: 20,
  summary: 'Estudante universitário de 2º período em transição de carreira (18-24 anos).',
  profileCode: 'I-A',
  riasecTarget: {
    I: 5, // Investigativo (Alto)
    A: 5, // Artístico (Alto)
    S: 3, // Social (Neutro)
    R: 2, // Realista (Baixo)
    E: 2, // Empreendedor / Vendas sob pressão (Baixo)
    C: 1, // Convencional / Rotina burocrática (Muito Baixo)
  },
};

export const EXPERIMENTAL_CONDITIONS = {
  PERSONA_SP: {
    id: 'PERSONA_SP',
    label: 'PERSONA_SP — Lucas Andrade (M1..M4 = ON)',
    shortLabel: 'PERSONA_SP',
    description: 'Jovem adulto 18-24 (Perfil I-A) com todos os mecanismos cognitivos e gaveta ativos.',
    mechanisms: { M1: true, M2: true, M3: true, M4: true },
    isComparator: false,
  },
  COMPARADOR_SC: {
    id: 'COMPARADOR_SC',
    label: 'COMPARADOR_SC — Adulto 25-35 (M1..M3 = OFF, M4 = ON)',
    shortLabel: 'COMPARADOR_SC',
    description: 'Comparador adulto estabelecido sem saturação/deslize/barreira de jargão e sem hesitação extra.',
    mechanisms: { M1: false, M2: false, M3: false, M4: true },
    isComparator: true,
  },
  ABLACAO_NO_DRAWER: {
    id: 'ABLACAO_NO_DRAWER',
    label: 'ABLACAO_NO_DRAWER — Sem Gaveta M4 (M1..M3 = ON, M4 = OFF)',
    shortLabel: 'ABLACAO_NO_DRAWER',
    description: 'Ablação de cognição distribuída: desativa salto direto na Gaveta Lateral de Resumo.',
    mechanisms: { M1: true, M2: true, M3: true, M4: false },
    isComparator: false,
  },
  PROMPT_ONLY: {
    id: 'PROMPT_ONLY',
    label: 'PROMPT_ONLY — LLM Puro (M1..M4 = OFF)',
    shortLabel: 'PROMPT_ONLY',
    description: 'Linha de base apenas com prompt de persona, sem mecanismos cognitivos externos nem gaveta de salto.',
    mechanisms: { M1: false, M2: false, M3: false, M4: false },
    isComparator: false,
  },
};

export const TRIANGULAR_PRIORS = {
  alpha: { min: 0.015, mode: 0.045, max: 0.090, round: false },
  theta_sat: { min: 0.35, mode: 0.55, max: 0.75, round: false },
  k_trunc: { min: 18, mode: 28, max: 45, round: true },
  kappa_wm: { min: 3, mode: 4, max: 6, round: true },
  p0: { min: 0.01, mode: 0.03, max: 0.08, round: false },
  beta: { min: 0.01, mode: 0.04, max: 0.10, round: false },
  tau_amb: { min: 0.40, mode: 0.65, max: 0.85, round: false },
  gamma_sup: { min: 0.20, mode: 0.50, max: 0.80, round: false },
  delta_jump: { min: 1, mode: 2, max: 4, round: true },
  tau_hes: { min: 0.40, mode: 0.85, max: 1.60, round: false },
};

export const RIASEC_LABELS = {
  R: { name: 'Realista', desc: 'Atividades práticas, mecânicas, ferramentas e operação física.' },
  I: { name: 'Investigativo', desc: 'Pesquisa científica, análise de fenômenos complexos e dados.' },
  A: { name: 'Artístico', desc: 'Criação estética, expressão audiovisual, design e originalidade.' },
  S: { name: 'Social', desc: 'Acolhimento, ensino, mediação humana e bem-estar coletivo.' },
  E: { name: 'Empreendedor', desc: 'Persuasão comercial, metas competitivas, vendas e negociação.' },
  C: { name: 'Convencional', desc: 'Rotinas administrativas padronizadas, planilhas e conformidade.' },
};
