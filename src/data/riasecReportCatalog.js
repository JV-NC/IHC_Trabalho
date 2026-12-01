/**
 * Comprehensive RIASEC Diagnostic Catalog (Holland Codes + Savickas Career Construction)
 * Generates rich, personalized Portuguese explanations, Holland Hexagon congruence analysis,
 * work environment fit, and tailored Brazilian career/degree recommendations for any 3-letter RIASEC code.
 */

export const DIMENSION_PROFILES = {
  R: {
    code: 'R',
    name: 'Realista',
    archetypeNoun: 'Realizador Prático',
    adjective: 'Pragmático e Técnico',
    colorHex: '#0284c7',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
    barClass: 'bg-sky-600',
    coreDrive:
      'transformar ideias em resultados concretos, palpáveis e funcionais por meio de ferramentas, máquinas, sistemas físicos ou contato direto com o mundo material e natural',
    executionStyle:
      'abordagem objetiva, mão na massa, foco em eficiência operacional, destreza técnica e soluções testáveis na prática',
    complementNote:
      'adiciona senso de realidade, viabilidade técnica e capacidade de execução material aos seus projetos',
    lowScoreMeaning:
      'baixa atração por trabalhos puramente manuais, operação física de máquinas pesadas ou rotinas fabris/operacionais de campo',
    idealEnvironments: [
      'Laboratórios de prototipagem física, engenharia aplicada, robótica ou campo aberto',
      'Ambientes com entregas tangíveis, metas técnicas claras e autonomia prática',
    ],
    frictionEnvironments: [
      'Reuniões longas sem aplicação prática ou discussões excessivamente burocráticas',
      'Ambientes corporativos fechados baseados apenas em política interpessoal ou vendas por pressão',
    ],
    baseCareers: [
      'Engenharia Mecânica, Mecatrônica e Controle e Automação',
      'Engenharia Civil, Elétrica e Energias Renováveis',
      'Agronomia, Engenharia Florestal e Geologia',
      'Robótica Aplicada, Fabricação Digital e Manutenção Aeronáutica',
    ],
  },

  I: {
    code: 'I',
    name: 'Investigativo',
    archetypeNoun: 'Explorador Analítico',
    adjective: 'Científico e Investigativo',
    colorHex: '#4f46e5',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    barClass: 'bg-indigo-600',
    coreDrive:
      'compreender profundamente como os fenômenos funcionam, investigar causas complexas, formular hipóteses originais e resolver problemas intelectuais desafiadores com base em dados e evidências',
    executionStyle:
      'pensamento crítico rigoroso, curiosidade epistemológica, modelagem analítica, pesquisa independente e aprendizado contínuo',
    complementNote:
      'agrega profundidade analítica, fundamentação científica e capacidade de diagnóstico de problemas complexos',
    lowScoreMeaning:
      'menor interesse por pesquisa teórica prolongada, abstrações matemáticas densas ou investigação laboratorial isolada',
    idealEnvironments: [
      'Centros de P&D, universidades, laboratórios de ciência de dados, IA, tecnologia ou saúde investigativa',
      'Equipes que valorizam autonomia intelectual, questionamento fundamentado e inovação baseada em evidências',
    ],
    frictionEnvironments: [
      'Rotinas administrativas mecânicas e repetitivas sem espaço para questionar ou otimizar',
      'Vendas agressivas por script, telemarketing ou persuasão comercial superficial sob pressão',
    ],
    baseCareers: [
      'Ciência da Computação, Ciência de Dados e Inteligência Artificial',
      'Física, Matemática Aplicada, Estatística e Bioinformática',
      'Biomedicina, Biotecnologia, Farmácia-Bioquímica e Medicina Investigativa',
      'Pesquisa Acadêmica, Economia Quantitativa e Neurociências',
    ],
  },

  A: {
    code: 'A',
    name: 'Artístico',
    archetypeNoun: 'Criador Autoral',
    adjective: 'Criativo e Expressivo',
    colorHex: '#9333ea',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-300',
    barClass: 'bg-purple-600',
    coreDrive:
      'conceber ideias originais, expressar subjetividade, experimentar novas linguagens estéticas e projetar experiências visuais, sonoras, narrativas ou interativas fora de padrões engessados',
    executionStyle:
      'imaginação divergente, sensibilidade estética, prototipação autoral, intuição criativa e aversão à padronização rígida',
    complementNote:
      'traz visão estética, originalidade conceitual, empatia de design e inovação de linguagem ao trabalho',
    lowScoreMeaning:
      'preferência por critérios objetivos e estruturados em vez de atividades abertas de expressão artística ou estética subjetiva',
    idealEnvironments: [
      'Estúdios de design (UX/UI, produto, audiovisual), arquitetura, games, cultura e inovação criativa',
      'Ambientes flexíveis que premiam autoria, experimentação estética e liberdade conceitual',
    ],
    frictionEnvironments: [
      'Escritórios altamente burocráticos com regras rígidas, carimbos e planilhas repetitivas',
      'Processos engessados que punem a originalidade e exigem repetição mecânica diária',
    ],
    baseCareers: [
      'Design Digital (UX/UI), Design Gráfico e Design de Produto',
      'Arquitetura e Urbanismo, Cinema e Audiovisual e Animação',
      'Desenvolvimento de Jogos Digitais, Direção de Arte e Produção Musical',
      'Letras, Jornalismo Cultural, Escrita Criativa e Artes Visuais',
    ],
  },

  S: {
    code: 'S',
    name: 'Social',
    archetypeNoun: 'Facilitador Humano',
    adjective: 'Empático e Cooperativo',
    colorHex: '#059669',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    barClass: 'bg-emerald-600',
    coreDrive:
      'promover o desenvolvimento humano, ensinar, acolher, orientar, cuidar da saúde integral e gerar impacto positivo direto na vida de indivíduos e comunidades',
    executionStyle:
      'escuta ativa, comunicação empática, cooperação em equipe multiprofissional, mediação construtiva e vocação pedagógica',
    complementNote:
      'humaniza decisões técnicas, fortalece o trabalho colaborativo e orienta soluções para o bem-estar real das pessoas',
    lowScoreMeaning:
      'preferência por trabalhar com dados, sistemas, ideias ou objetos em vez de atendimento emocional/pedagógico intenso o dia todo',
    idealEnvironments: [
      'Instituições de ensino, saúde, psicologia, impacto social, desenvolvimento humano e pesquisa centrada nas pessoas',
      'Culturas colaborativas pautadas por ética do cuidado, diálogo horizontal e propósito coletivo',
    ],
    frictionEnvironments: [
      'Ambientes hipercompetitivos e individualistas focados apenas em métricas frias de lucro',
      'Trabalho totalmente isolado com máquinas ou planilhas sem interação humana significativa',
    ],
    baseCareers: [
      'Psicologia, Orientação Profissional e Terapia Ocupacional',
      'Medicina Clínica, Enfermagem, Fisioterapia e Nutrição',
      'Pedagogia, Licenciaturas, Educação Especial e Fonoaudiologia',
      'Serviço Social, Gestão de Pessoas Humanizada e Saúde Coletiva',
    ],
  },

  E: {
    code: 'E',
    name: 'Empreendedor',
    archetypeNoun: 'Estrategista de Impacto',
    adjective: 'Líder e Persuasivo',
    colorHex: '#ea580c',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
    barClass: 'bg-orange-600',
    coreDrive:
      'mobilizar pessoas e recursos, liderar iniciativas ambiciosas, negociar acordos estratégicos, assumir riscos calculados e gerar crescimento econômico ou institucional',
    executionStyle:
      'visão estratégica de mercado, articulação interpessoal, tomada rápida de decisão, persuasão e orientação por metas',
    complementNote:
      'adiciona capacidade de liderança, viabilização de projetos, comunicação persuasiva e visão de negócios',
    lowScoreMeaning:
      'rejeição a vendas sob pressão, competição comercial agressiva, persuasão forçada ou disputas de poder corporativo',
    idealEnvironments: [
      'Startups em expansão, direção de negócios, consultoria estratégica, advocacia empresarial e liderança de produto',
      'Contextos dinâmicos com autonomia decisória, negociação de alto nível e reconhecimento por resultados',
    ],
    frictionEnvironments: [
      'Rotinas laboratoriais lentas e solitárias sem poder de decisão prática',
      'Funções puramente operacionais subordinadas a microgerenciamento burocrático sem autonomia',
    ],
    baseCareers: [
      'Administração de Empresas, Empreendedorismo e Gestão de Negócios',
      'Direito Empresarial, Relações Internacionais e Ciência Política',
      'Marketing Estratégico, Gestão de Produtos (Product Management) e Vendas B2B',
      'Economia Aplicada a Mercados, Comércio Exterior e Consultoria Executiva',
    ],
  },

  C: {
    code: 'C',
    name: 'Convencional',
    archetypeNoun: 'Arquiteto da Organização',
    adjective: 'Estruturado e Preciso',
    colorHex: '#475569',
    badgeClass: 'bg-slate-200 text-slate-900 border-slate-400',
    barClass: 'bg-slate-700',
    coreDrive:
      'garantir ordem, confiabilidade, exatidão numérica, governança documental e funcionamento previsível de sistemas financeiros, administrativos e regulatórios',
    executionStyle:
      'atenção minuciosa aos detalhes, organização sistemática, conformidade normativa, planejamento metódico e controle de qualidade',
    complementNote:
      'assegura organização metodológica, confiabilidade de registros, cumprimento de prazos e governança estruturada',
    lowScoreMeaning:
      'forte aversão a rotinas burocráticas repetitivas, planilhas padronizadas, regras engessadas e trabalhos cartoriais previsíveis',
    idealEnvironments: [
      'Instituições financeiras, auditoria, controladoria, atuária, compliance, governança de dados e gestão orçamentária',
      'Ambientes bem estruturados com regras claras, estabilidade, processos definidos e valorização da precisão',
    ],
    frictionEnvironments: [
      'Caos organizacional constante, falta de processos mínimos ou ambiguidade crônica de papéis',
      'Atividades que exigem improvisação artística constante sem critérios claros de avaliação',
    ],
    baseCareers: [
      'Ciências Contábeis, Ciências Atuariais e Controladoria Financeira',
      'Gestão Financeira, Auditoria, Compliance e Gestão Tributária',
      'Engenharia de Produção (Qualidade/Processos) e Logística Integrada',
      'Administração Pública, Arquivologia e Governança de Dados Corporativos',
    ],
  },
};

/**
 * Tailored interdisciplinary careers for specific Top-2 Holland dyads (unordered key sorted alphabetically)
 */
const DYAD_SYNERGY_CAREERS = {
  AI: [
    'Design de Experiência e Pesquisa de Usuário (UX Research & UI Design)',
    'Arquitetura Computacional, Design Generativo e Mídias Interativas',
    'Engenharia de Software Criativa, Jogos Digitais e Computação Gráfica',
    'Jornalismo de Dados, Visualização Científica e Comunicação da Ciência',
    'Pesquisa e Desenvolvimento de Produtos Inovadores (Design Industrial + P&D)',
  ],
  IR: [
    'Engenharia Mecatrônica, Robótica Autônoma e Engenharia Aeroespacial',
    'Engenharia da Computação, Sistemas Embarcados e IoT',
    'Geofísica, Engenharia Ambiental, Biotecnologia Industrial e Materiais',
    'Pesquisa Operacional, Automação Científica e Instrumentação Biomédica',
  ],
  IS: [
    'Psicologia Clínica/Cognitiva, Neuropsicologia e Pesquisa em Saúde Mental',
    'Medicina, Saúde Pública, Epidemiologia e Genética Médica',
    'Docência no Ensino Superior, Divulgação Científica e Tecnologia Educacional',
    'Pesquisa de Experiência Humana (IHC) e Ciências Sociais Aplicadas',
  ],
  EI: [
    'Gestão de Produtos de Tecnologia (Tech Product Management) e Startups DeepTech',
    'Economia Estratégica, Finanças Quantitativas e Inteligência de Mercado',
    'Consultoria Estratégica de Negócios e Direito Digital / Propriedade Intelectual',
    'Direção de Inovação Corporativa e Venture Capital em Ciência/Tecnologia',
  ],
  CI: [
    'Ciência de Dados Financeiros, Ciências Atuariais e Modelagem de Risco',
    'Engenharia de Dados, Cibersegurança, Forense Digital e Auditoria de Sistemas',
    'Econometria, Estatística Aplicada, Pesquisa Operacional e Qualidade',
    'Bioinformática Estrutural, Farmacovigilância e Pesquisa Clínica Regulatória',
  ],
  AR: [
    'Arquitetura e Urbanismo, Paisagismo e Design de Interiores Técnicos',
    'Design de Produto Físico, Desenho Industrial e Mobiliário Autoral',
    'Fabricação Digital, Impressão 3D Criativa, Cenografia e Luteria',
    'Engenharia Acústica, Direção de Fotografia e Efeitos Práticos Audiovisuais',
  ],
  AS: [
    'Arteterapia, Musicoterapia, Psicologia da Arte e Educação Criativa',
    'Comunicação Social, Produção Cultural, Museologia Educativa e Editorial',
    'Design de Serviços Públicos, Design Social e Acessibilidade Digital',
    'Licenciatura em Artes, Letras, Teatro, Cinema Educativo e Mídias Sociais',
  ],
  AE: [
    'Direção de Criação Publicitária, Branding Estratégico e Marketing Cultural',
    'Empreendedorismo Criativo, Produção Executiva de Cinema, Música e Eventos',
    'Gestão de Moda, Design Estratégico de Negócios e Economia Criativa',
    'Relações Públicas, Comunicação Corporativa e Gestão de Mídias Digitais',
  ],
  AC: [
    'Design Editorial, Editoração Técnica, Tipografia e Design Systems (UI)',
    'Arquitetura de Informação, Biblioteconomia Digital e Curadoria de Acervos',
    'Restauro e Conservação de Patrimônio Histórico e Produção Gráfica',
    'Revisão Textual Especializada, Tradução Técnica/Literária e Gestão Cultural',
  ],
  RS: [
    'Fisioterapia, Educação Física, Reabilitação Motora e Terapia Ocupacional',
    'Enfermagem de Emergência, Medicina Veterinária e Extensão Rural/Agroecologia',
    'Engenharia de Segurança do Trabalho, Ergonomia e Tecnologia Assistiva',
    'Gastronomia Funcional, Nutrição Esportiva e Ensino Técnico Profissionalizante',
  ],
  ER: [
    'Engenharia de Produção, Gestão de Obras Civis e Operações Industriais',
    'Gestão do Agronegócio, Logística Internacional e Cadeia de Suprimentos',
    'Empreendedorismo Industrial, Energia e Infraestrutura',
    'Gestão Ambiental Corporativa e Administração Hospitalar/Operacional',
  ],
  CR: [
    'Engenharia de Qualidade, Metrologia, Controle de Processos e Logística',
    'Perícia Técnica, Inspeção Regulatória, Agrimensura e Cadastro Territorial',
    'Infraestrutura de TI, Administração de Redes, Bancos de Dados e DevOps',
    'Planejamento e Controle da Produção (PCP) e Gestão Patrimonial',
  ],
  ES: [
    'Gestão de Pessoas (RH Estratégico), Liderança Educacional e Direção Escolar',
    'Direito Trabalhista/Direitos Humanos, Gestão Pública e Políticas Sociais',
    'Relações Institucionais, Gestão Hospitalar e Empreendedorismo Social',
    'Treinamento Corporativo, Comunicação Interna e Consultoria Organizacional',
  ],
  CS: [
    'Administração Escolar/Universitária, Secretaria Acadêmica e Gestão Pública',
    'Recursos Humanos (Departamento Pessoal, Benefícios e Conformidade Trabalhista)',
    'Gestão em Saúde, Regulação Sanitária, Biblioteconomia e Atendimento Cidadão',
    'Ouvidoria Institucional, Mediação Administrativa e Cooperativismo',
  ],
  CE: [
    'Gestão Financeira Corporativa, Mercado de Capitais, Bancos e Investimentos',
    'Direito Tributário/Empresarial, Controladoria Estratégica e Auditoria Externa',
    'Administração Empresarial, Governança Corporativa e Gestão Comercial Estruturada',
    'Comércio Exterior, Planejamento Orçamentário e Consultoria Tributária',
  ],
};

const HEX_RING = ['R', 'I', 'A', 'S', 'E', 'C'];

function computeHexDistance(p1, p2) {
  const i1 = HEX_RING.indexOf(p1);
  const i2 = HEX_RING.indexOf(p2);
  if (i1 < 0 || i2 < 0) return 1;
  const diff = Math.abs(i1 - i2);
  return Math.min(diff, 6 - diff);
}

/**
 * Generate a complete, product-grade vocational report from the user's RIASEC scores
 */
export function buildRiasecDiagnosticReport(scores, answeredCardCount = 0, cardCountByPole = {}) {
  const ordered = HEX_RING.map((pole) => {
    const raw = scores[pole] || 0;
    const count = cardCountByPole[pole] || 0;
    // If cards were rated 1..5, normalize affinity percentage to 0..100%:
    // min possible = count * 1, max possible = count * 5
    let pct = 0;
    if (count > 0) {
      const minPossible = count * 1;
      const maxPossible = count * 5;
      pct = Math.round(
        Math.max(0, Math.min(100, ((raw - minPossible) / Math.max(1, maxPossible - minPossible)) * 100))
      );
    } else {
      // Fallback normalization against max raw score (e.g., when baseScores exist in V2)
      const maxVal = Math.max(24, ...Object.values(scores));
      pct = Math.round(Math.max(0, Math.min(100, (raw / maxVal) * 100)));
    }
    return {
      pole,
      raw,
      pct,
      profile: DIMENSION_PROFILES[pole],
    };
  }).sort((a, b) => b.raw - a.raw || b.pct - a.pct);

  const primary = ordered[0];
  const secondary = ordered[1];
  const tertiary = ordered[2];
  const lowest = ordered[ordered.length - 1];

  const hollandCode = `${primary.pole}${secondary.pole}${tertiary.pole}`;
  const dyadKey = [primary.pole, secondary.pole].sort().join('');
  const hexDist = computeHexDistance(primary.pole, secondary.pole);

  let congruenceLabel = 'Alta Consistência Hexagonal (Polos Adjacentes)';
  let congruenceExplanation = `No hexágono de John Holland, seus dois polos líderes (${primary.profile.name} e ${secondary.profile.name}) são vizinhos diretos. Isso indica um padrão vocacional altamente integrado: suas motivações principais se reforçam naturalmente no dia a dia profissional, facilitando encontrar carreiras que unam ambos os interesses sem conflito interno.`;

  if (hexDist === 2) {
    congruenceLabel = 'Consistência Moderada-Versátil (Polos Alternados)';
    congruenceExplanation = `No hexágono de Holland, seus dois polos mais fortes (${primary.profile.name} e ${secondary.profile.name}) estão a dois passos de distância. Isso revela um perfil interdisciplinar versátil, capaz de transitar entre duas lógicas distintas e se destacar em funções híbridas que conectam áreas diferentes.`;
  } else if (hexDist === 3) {
    congruenceLabel = 'Perfil Multipotencial Contrastante (Polos Opostos no Hexágono)';
    congruenceExplanation = `Curiosamente, seus dois polos dominantes (${primary.profile.name} e ${secondary.profile.name}) ocupam vértices opostos no hexágono de Holland! Pessoas com esse padrão raro costumam prosperar em papéis de ponte — liderando interfaces entre mundos muito diferentes — ou combinando carreira principal e projetos paralelos complementares.`;
  }

  const archetypeTitle = `${primary.profile.archetypeNoun} ${secondary.profile.adjective}`;

  const summaryParagraphs = [
    `Seu padrão vocacional predominante é representado pelo Código Holland ${hollandCode} (${primary.profile.name} • ${secondary.profile.name} • ${tertiary.profile.name}). No centro da sua identidade ocupacional está a dimensão ${primary.profile.name} (${primary.pct}% de afinidade), o que significa que sua principal fonte de energia profissional vem de ${primary.profile.coreDrive}.`,
    `Combinada ao seu segundo polo mais forte, ${secondary.profile.name} (${secondary.pct}%), sua atuação ganha uma marca própria: uma ${secondary.profile.executionStyle}. Já o terceiro vértice do seu código, ${tertiary.profile.name} (${tertiary.pct}%), funciona como diferencial adaptativo — ele ${tertiary.profile.complementNote}.`,
    `Na outra ponta do espectro, sua menor pontuação ocorreu no polo ${lowest.profile.name} (${lowest.pct}%), sinalizando ${lowest.profile.lowScoreMeaning}. Segundo a Teoria da Construção de Carreira de Mark Savickas, reconhecer tanto o que nos mobiliza quanto o que drena nossa vitalidade é essencial para construir uma trajetória autêntica e sustentável.`,
  ];

  const synergyCareers = DYAD_SYNERGY_CAREERS[dyadKey] || [];
  const recommendedCareers = [
    ...synergyCareers,
    ...primary.profile.baseCareers.slice(0, 2),
  ];

  return {
    hollandCode,
    hollandCodeSpaced: `${primary.pole} • ${secondary.pole} • ${tertiary.pole}`,
    archetypeTitle,
    ordered,
    primary,
    secondary,
    tertiary,
    lowest,
    congruenceLabel,
    congruenceExplanation,
    summaryParagraphs,
    recommendedCareers,
    idealEnvironments: [
      ...primary.profile.idealEnvironments,
      secondary.profile.idealEnvironments[0],
    ],
    frictionEnvironments: [
      ...primary.profile.frictionEnvironments.slice(0, 1),
      ...lowest.profile.idealEnvironments.slice(0, 1).map(
        (env) => `Excesso de exigência contínua em: ${env.toLowerCase()}`
      ),
    ],
    answeredCardCount,
  };
}
