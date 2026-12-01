/**
 * Complete 60-Question Vocational Battery (10 items per RIASEC dimension: R, I, A, S, E, C)
 * Structured into 10 progressive stages of 6 items each (STEP1_CARD1..STEP10_CARD6),
 * inspired by testevocacionalriasec.com.br and the O*NET Interest Profiler 60-item standard.
 *
 * All IDs are strictly neutral/positional (`STEPk_CARDm`) to preserve the Information Boundary.
 */

const RAW_STAGE_ITEMS = [
  // ================= ETAPA 1 (Questões 1 a 6) =================
  [
    {
      polo: 'R',
      text: 'Montar, testar e calibrar equipamentos eletrônicos, sensores ou protótipos robóticos em bancada técnica.',
      tooltip: 'Envolve trabalho prático ("mão na massa") com circuitos, instrumentos de medição e hardware físico.',
      expected: [1, 2],
    },
    {
      polo: 'I',
      text: 'Investigar fenômenos científicos complexos, formular hipóteses e analisar dados experimentais para descobrir padrões.',
      tooltip: 'Atividade típica de pesquisa acadêmica, ciência de dados, biotecnologia e P&D.',
      expected: [4, 5],
    },
    {
      polo: 'A',
      text: 'Criar conceitos visuais originais, identidades estéticas, ilustrações ou narrativas audiovisuais autorais.',
      tooltip: 'Envolve direção de arte, design gráfico, cinema, animação e expressão estética livre.',
      expected: [4, 5],
    },
    {
      polo: 'S',
      text: 'Orientar estudantes ou grupos comunitários em oficinas educativas, promovendo escuta ativa e acolhimento.',
      tooltip: 'Foco no desenvolvimento humano, ensino, pedagogia, psicologia escolar e impacto social direto.',
      expected: [2, 4],
    },
    {
      polo: 'E',
      text: 'Negociar contratos comerciais, liderar pitches de negócios e persuadir investidores ou clientes estratégicos.',
      tooltip: 'Atividade voltada à liderança executiva, vendas consultivas, captação de recursos e metas de mercado.',
      expected: [1, 2],
    },
    {
      polo: 'C',
      text: 'Organizar planilhas orçamentárias detalhadas, conferir lançamentos contábeis e padronizar arquivos administrativos.',
      tooltip: 'Rotina estruturada de controle financeiro, auditoria documental, precisão numérica e conformidade.',
      expected: [1, 2],
    },
  ],

  // ================= ETAPA 2 (Questões 7 a 12) =================
  [
    {
      polo: 'I',
      text: 'Desenvolver algoritmos computacionais ou modelos matemáticos para solucionar problemas lógicos em aberto.',
      tooltip: 'Comum em computação científica, inteligência artificial, física aplicada e modelagem quantitativa.',
      expected: [4, 5],
    },
    {
      polo: 'A',
      text: 'Escrever roteiros criativos, ensaios literários, letras musicais ou conteúdos narrativos para mídias digitais.',
      tooltip: 'Trabalho autoral com linguagem escrita, storytelling, jornalismo cultural e produção editorial.',
      expected: [4, 5],
    },
    {
      polo: 'R',
      text: 'Operar maquinário pesado, realizar manutenção mecânica de motores ou supervisionar obras civis em campo.',
      tooltip: 'Trabalho operacional e técnico em engenharia de campo, indústria mecânica ou construção civil.',
      expected: [1, 2],
    },
    {
      polo: 'C',
      jargon_score: 0.82,
      jargon_term: 'Escrituração Fiscal e Conciliação Patrimonial',
      text: 'Executar rotinas periódicas de Escrituração Fiscal e Conciliação Patrimonial segundo normas regulatórias vigentes.',
      tooltip: 'Registrar notas fiscais, cruzar saldos bancários em sistemas contábeis e cumprir obrigações tributárias fixas.',
      expected: [1, 2],
    },
    {
      polo: 'S',
      text: 'Prestar atendimento de reabilitação, cuidado em saúde ou apoio emocional a pacientes e familiares.',
      tooltip: 'Presente em enfermagem, fisioterapia, terapia ocupacional, psicologia clínica e medicina de família.',
      expected: [2, 4],
    },
    {
      polo: 'E',
      text: 'Coordenar equipes comerciais orientadas por metas agressivas de crescimento, participação de mercado e receita.',
      tooltip: 'Gestão comercial competitiva, expansão de vendas, varejo e direção de novos negócios.',
      expected: [1, 2],
    },
  ],

  // ================= ETAPA 3 (Questões 13 a 18) =================
  [
    {
      polo: 'A',
      text: 'Projetar interfaces digitais interativas (UX/UI), cenografias imersivas ou ambientes arquitetônicos inovadores.',
      tooltip: 'Une sensibilidade estética, experiência do usuário, arquitetura de ambientes e prototipação criativa.',
      expected: [4, 5],
    },
    {
      polo: 'S',
      text: 'Mediar conflitos interpessoais em organizações, facilitando o diálogo empático e o bem-estar no trabalho.',
      tooltip: 'Atuação em gestão de pessoas humanizada, mediação, psicologia organizacional e clima institucional.',
      expected: [2, 4],
    },
    {
      polo: 'I',
      jargon_score: 0.80,
      jargon_term: 'Investigação Epidemiológica e Bioestatística',
      text: 'Conduzir estudos longitudinais de Investigação Epidemiológica e Bioestatística em centros de pesquisa.',
      tooltip: 'Analisar dados de saúde populacional, investigar causas de doenças e validar evidências científicas.',
      expected: [4, 5],
    },
    {
      polo: 'E',
      text: 'Estruturar campanhas de lançamento de produtos, definir posicionamento competitivo e gerenciar orçamento de marca.',
      tooltip: 'Atuação estratégica em marketing de produto, gestão de marcas (branding comercial) e negócios.',
      expected: [1, 2],
    },
    {
      polo: 'R',
      text: 'Planejar manejo florestal, cultivo agronômico ou monitoramento técnico de fauna e recursos hídricos ao ar livre.',
      tooltip: 'Atividades práticas em contato direto com natureza, agronomia, engenharia florestal e geologia.',
      expected: [1, 3],
    },
    {
      polo: 'C',
      text: 'Catalogar acervos documentais, manter cadastros corporativos livres de erros e controlar protocolos internos.',
      tooltip: 'Foco em organização sistemática, arquivologia, secretaria executiva e gestão documental.',
      expected: [1, 2],
    },
  ],

  // ================= ETAPA 4 (Questões 19 a 24) =================
  [
    {
      polo: 'C',
      text: 'Auditar relatórios de conformidade (compliance), verificar checklists normativos e validar contratos padronizados.',
      tooltip: 'Garante aderência estrita a regulamentos internos, normas ISO, controladoria e prevenção de riscos formais.',
      expected: [1, 2],
    },
    {
      polo: 'E',
      text: 'Fundar um empreendimento próprio, assumir riscos calculados de mercado e tomar decisões executivas rápidas.',
      tooltip: 'Empreendedorismo, liderança de startups, gestão empresarial e tomada de decisão sob incerteza financeira.',
      expected: [1, 3],
    },
    {
      polo: 'S',
      text: 'Desenvolver programas de inclusão social, acessibilidade e capacitação profissional para populações vulneráveis.',
      tooltip: 'Serviço social, políticas públicas educacionais, terceiro setor (ONGs) e direitos humanos.',
      expected: [3, 4],
    },
    {
      polo: 'R',
      text: 'Construir peças em madeira, metal ou impressão 3D industrial, ajustando medidas físicas com precisão mecânica.',
      tooltip: 'Prototipagem física, desenho industrial técnico, marcenaria fina e fabricação digital.',
      expected: [1, 3],
    },
    {
      polo: 'I',
      text: 'Estudar o funcionamento do cérebro humano, processos cognitivos, genética ou reações bioquímicas em laboratório.',
      tooltip: 'Pesquisa em neurociências, biomedicina, bioquímica, farmacologia e ciências biológicas.',
      expected: [4, 5],
    },
    {
      polo: 'A',
      text: 'Compor trilhas sonoras, produzir áudio experimental, dirigir fotografia ou editar obras cinematográficas.',
      tooltip: 'Produção musical, engenharia de som criativa, direção audiovisual e artes performáticas.',
      expected: [4, 5],
    },
  ],

  // ================= ETAPA 5 (Questões 25 a 30) =================
  [
    {
      polo: 'S',
      text: 'Ministrar aulas dinâmicas, explicar conceitos difíceis de forma acessível e acompanhar a evolução de alunos.',
      tooltip: 'Docência no ensino médio/superior, mentoria educacional, treinamentos e divulgação pedagógica.',
      expected: [2, 4],
    },
    {
      polo: 'I',
      text: 'Analisar causas econômicas, históricas ou sociológicas profundas por trás de transformações globais complexas.',
      tooltip: 'Pesquisa teórica e analítica em economia, ciência política, relações internacionais e ciências sociais.',
      expected: [4, 5],
    },
    {
      polo: 'C',
      is_inverted: true,
      // 55 words: contextual long item for M1 parity
      text: 'Integrar o escritório administrativo de um grande museu internacional de arte moderna e inovação tecnológica reconhecido mundialmente; contudo, na rotina diária real sua função consiste exclusivamente em digitar notas fiscais repetitivas, conferir planilhas fixas de almoxarifado e arquivar formulários contábeis padronizados seguindo protocolos burocráticos rígidos durante todo o expediente.',
      tooltip: 'Apesar do vínculo institucional com um museu, o cargo é 100% administrativo, repetitivo e contábil.',
      expected: [1, 2],
    },
    {
      polo: 'A',
      text: 'Desenvolver jogos digitais independentes, mundos virtuais 3D, personagens originais e mecânicas expressivas.',
      tooltip: 'Game design, arte 3D, narrativa interativa e entretenimento digital autoral.',
      expected: [4, 5],
    },
    {
      polo: 'R',
      text: 'Instalar e configurar redes físicas de telecomunicações, servidores de infraestrutura ou sistemas de energia solar.',
      tooltip: 'Engenharia elétrica prática, eletrotécnica, infraestrutura de redes e sistemas energéticos.',
      expected: [1, 2],
    },
    {
      polo: 'E',
      text: 'Representar juridicamente interesses empresariais em negociações complexas, fusões ou disputas societárias.',
      tooltip: 'Advocacia corporativa, negociação estratégica, consultoria empresarial e relações governamentais.',
      expected: [1, 2],
    },
  ],

  // ================= ETAPA 6 (Questões 31 a 36) =================
  [
    {
      polo: 'E',
      is_inverted: true,
      // 56 words: contextual long item for M1 parity
      text: 'Participar de uma empresa de tecnologia educacional e inteligência artificial admirada por transformar escolas brasileiras; entretanto, suas atribuições diárias restringem-se integralmente a realizar chamadas frias de telemarketing comercial, cumprir metas horárias agressivas de fechamento por comissão e pressionar clientes indecisos seguindo roteiros rígidos de persuasão telefônica.',
      tooltip: 'Apesar do setor de tecnologia educacional, a função diária é exclusivamente venda ativa sob alta pressão.',
      expected: [1, 2],
    },
    {
      polo: 'R',
      text: 'Realizar inspeções técnicas de segurança estrutural, qualidade industrial ou manutenção de aeronaves e veículos.',
      tooltip: 'Engenharia mecânica/aeronáutica, segurança do trabalho técnico e controle físico de qualidade.',
      expected: [1, 2],
    },
    {
      polo: 'A',
      text: 'Experimentar moda autoral, design têxtil, joalheria contemporânea ou curadoria de exposições culturais.',
      tooltip: 'Design de moda, artes visuais, museologia criativa e produção cultural independente.',
      expected: [4, 5],
    },
    {
      polo: 'C',
      text: 'Gerenciar cronogramas operacionais fixos, controlar estoques logísticos em sistemas ERP e emitir relatórios diários.',
      tooltip: 'Administração de operações padronizadas, logística documental, suprimentos e controle de processos.',
      expected: [1, 2],
    },
    {
      polo: 'I',
      text: 'Investigar vulnerabilidades criptográficas, forense digital ou arquiteturas avançadas de sistemas distribuídos.',
      tooltip: 'Pesquisa em cibersegurança, ciência da computação aprofundada e engenharia de software analítica.',
      expected: [4, 5],
    },
    {
      polo: 'S',
      text: 'Aconselhar jovens e adultos em escolhas de vida, autoconhecimento, saúde mental e projetos de carreira.',
      tooltip: 'Orientação profissional, psicologia clínica/vocacional, mentoria de carreira e desenvolvimento humano.',
      expected: [3, 4],
    },
  ],

  // ================= ETAPA 7 (Questões 37 a 42) =================
  [
    {
      polo: 'I',
      text: 'Pesquisar novos materiais sustentáveis, nanotecnologia, energias limpas ou modelagem climática ambiental.',
      tooltip: 'Pesquisa científica aplicada à sustentabilidade, engenharia química/materiais e ciências atmosféricas.',
      expected: [4, 5],
    },
    {
      polo: 'C',
      text: 'Calcular impostos, estruturar folhas de pagamento, conferir balancetes mensais e organizar declarações fiscais.',
      tooltip: 'Ciências contábeis, departamento pessoal, gestão tributária e controladoria financeira.',
      expected: [1, 2],
    },
    {
      polo: 'R',
      text: 'Trabalhar em laboratórios de fabricação mecânica, soldagem especializada, usinagem CNC ou automação industrial.',
      tooltip: 'Mecatrônica industrial, operação de máquinas CNC, ferramentaria e processos fabris.',
      expected: [1, 2],
    },
    {
      polo: 'S',
      text: 'Coordenar ações humanitárias, projetos voluntários de saúde coletiva ou redes comunitárias de apoio mútuo.',
      tooltip: 'Saúde coletiva, gestão social participativa, extensão comunitária e cooperação humana.',
      expected: [3, 4],
    },
    {
      polo: 'A',
      text: 'Conceber campanhas artísticas conceituais, direção criativa de marca ou instalações multimídia interativas.',
      tooltip: 'Direção de criação, publicidade criativa, arte-tecnologia e design de experiências.',
      expected: [4, 5],
    },
    {
      polo: 'E',
      text: 'Gerenciar carteiras de clientes corporativos de alto valor, buscando bater recordes trimestrais de faturamento.',
      tooltip: 'Executivo de contas (Key Account), vendas B2B, área comercial bancária e expansão de receita.',
      expected: [1, 2],
    },
  ],

  // ================= ETAPA 8 (Questões 43 a 48) =================
  [
    {
      polo: 'A',
      text: 'Fotografar ensaios documentais ou artísticos, explorar estética visual urbana e editar portfólios autorais.',
      tooltip: 'Fotografia autoral, artes plásticas, direção de imagem e expressão visual contemporânea.',
      expected: [4, 5],
    },
    {
      polo: 'E',
      text: 'Liderar negociações políticas ou institucionais, articular alianças estratégicas e falar em público para grandes plateias.',
      tooltip: 'Liderança institucional, relações públicas executivas, gestão pública eletiva e representação comercial.',
      expected: [1, 2],
    },
    {
      polo: 'C',
      text: 'Administrar bancos de dados cadastrais, higienizar tabelas padronizadas e garantir integridade de registros formais.',
      tooltip: 'Governança operacional de cadastros, administração burocrática de sistemas e backoffice bancário.',
      expected: [1, 2],
    },
    {
      polo: 'I',
      text: 'Ler artigos científicos internacionais, revisar evidências empíricas e redigir pareceres técnicos fundamentados.',
      tooltip: 'Carreira acadêmica, pesquisa clínica, consultoria científica especializada e ciência aberta.',
      expected: [4, 5],
    },
    {
      polo: 'S',
      text: 'Trabalhar com educação infantil, alfabetização, fonoaudiologia ou acompanhamento pedagógico individualizado.',
      tooltip: 'Pedagogia, psicopedagogia, fonoaudiologia e cuidado dedicado ao aprendizado humano.',
      expected: [2, 4],
    },
    {
      polo: 'R',
      text: 'Conduzir levantamentos topográficos com drones, georreferenciamento em campo ou operações náuticas e logísticas.',
      tooltip: 'Engenharia cartográfica, agrimensura, operação técnica de drones e atividades práticas externas.',
      expected: [1, 3],
    },
  ],

  // ================= ETAPA 9 (Questões 49 a 54) =================
  [
    {
      polo: 'R',
      text: 'Cuidar clinicamente de animais de grande ou pequeno porte em campo, fazendas ou centros de manejo silvestre.',
      tooltip: 'Medicina veterinária prática, zootecnia e conservação de fauna em campo.',
      expected: [1, 3],
    },
    {
      polo: 'S',
      text: 'Promover oficinas de saúde preventiva, nutrição comunitária, esporte educativo e qualidade de vida em grupo.',
      tooltip: 'Educação física voltada à saúde, nutrição social, promoção de bem-estar e trabalho coletivo.',
      expected: [2, 4],
    },
    {
      polo: 'E',
      text: 'Dirigir operações de comércio exterior, corretora de investimentos comerciais ou franquias em expansão.',
      tooltip: 'Negócios internacionais, corretagem financeira comercial, franchising e gestão voltada ao lucro.',
      expected: [1, 2],
    },
    {
      polo: 'I',
      text: 'Construir protótipos de análise preditiva, simulações astronômicas ou diagnósticos baseados em aprendizado de máquina.',
      tooltip: 'Ciência de dados avançada, astrofísica, bioinformática e modelagem estatística.',
      expected: [4, 5],
    },
    {
      polo: 'C',
      text: 'Revisar minutas administrativas, numerar processos oficiais, controlar prazos cartoriais e arquivar certidões.',
      tooltip: 'Rotina cartorial, apoio jurídico-administrativo formal, secretariado técnico e expediente público.',
      expected: [1, 2],
    },
    {
      polo: 'A',
      text: 'Reinventar embalagens, mobiliário autoral, tipografia experimental ou objetos do cotidiano com originalidade estética.',
      tooltip: 'Design de produto autoral, desenho de mobiliário, tipografia e inovação estética.',
      expected: [4, 5],
    },
  ],

  // ================= ETAPA 10 (Questões 55 a 60) =================
  [
    {
      polo: 'C',
      text: 'Monitorar indicadores de auditoria interna, conferir notas de reembolso corporativo e validar regras orçamentárias.',
      tooltip: 'Controladoria interna, tesouraria operacional, auditoria contábil e conformidade financeira.',
      expected: [1, 2],
    },
    {
      polo: 'A',
      text: 'Atuar na direção criativa de espetáculos culturais, podcasts narrativos, documentários independentes ou artes cênicas.',
      tooltip: 'Artes cênicas, produção audiovisual autoral, mídia sonora e direção artística.',
      expected: [4, 5],
    },
    {
      polo: 'I',
      text: 'Investigar causas raiz de falhas complexas, testar teorias contraintuitivas e aprofundar-se em enigmas intelectuais.',
      tooltip: 'Essência do perfil Investigativo: curiosidade epistemológica, pensamento crítico e resolução analítica.',
      expected: [4, 5],
    },
    {
      polo: 'E',
      text: 'Competir por metas de liderança comercial, negociar prazos e margens com fornecedores e comandar unidades de negócio.',
      tooltip: 'Direção executiva de negócios, compras estratégicas, gestão comercial e liderança competitiva.',
      expected: [1, 2],
    },
    {
      polo: 'S',
      text: 'Atuar em equipes multiprofissionais de acolhimento hospitalar, psicologia comunitária ou assistência estudantil.',
      tooltip: 'Cuidado integral centrado na pessoa, empatia clínica e suporte psicossocial.',
      expected: [2, 4],
    },
    {
      polo: 'R',
      text: 'Restaurar mecanismos físicos antigos, montar sistemas hidráulicos/elétricos ou operar equipamentos de precisão.',
      tooltip: 'Habilidade manual técnica, mecânica fina, instrumentação física e restauração prática.',
      expected: [1, 2],
    },
  ],
];

export function buildFull60StepsMap(maxStages = 10) {
  const steps = {};
  const limit = Math.min(maxStages, RAW_STAGE_ITEMS.length);

  for (let sIdx = 0; sIdx < limit; sIdx += 1) {
    const stepNumber = sIdx + 1;
    const rawList = RAW_STAGE_ITEMS[sIdx];
    steps[stepNumber] = rawList.map((item, cIdx) => ({
      id: `STEP${stepNumber}_CARD${cIdx + 1}`,
      globalIndex: sIdx * 6 + cIdx + 1,
      step: stepNumber,
      polo_riasec: item.polo,
      jargon_score: item.jargon_score ?? 0.15,
      jargon_term: item.jargon_term ?? null,
      tooltip: item.tooltip,
      is_inverted: Boolean(item.is_inverted),
      expected_likert: item.expected,
      initial_likert: null,
      initial_doubt: false,
      text: item.text,
    }));
  }

  return steps;
}
