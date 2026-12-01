# Plano de Desenvolvimento e Arquitetura — Sistema Vocacional RIASEC + UXAgent (MVP 24h)

> **Instrução para Agentes de Código / LLMs:**  
> Este documento é a fonte única de verdade (*Single Source of Truth*) para implementar o protótipo funcional do trabalho de Interação Humano-Computador (IHC) do CEFET-MG. Siga rigorosamente a arquitetura simplificada (100% *client-side*, sem backend), os contratos de dados, as regras de isolamento da fronteira de informação e os critérios determinísticos descritos abaixo.

---

## 1. Visão Geral e Restrições do MVP (Prazo: 24h)

O sistema é uma **Aplicação Web Gamificada de Avaliação Vocacional** (baseada no modelo **RIASEC** de Holland e na **Teoria da Construção da Carreira** de Savickas) acoplada a um **Agente Proxy Sintético baseado em LLM (UXAgent)** e a um **Módulo de Instrumentação e Auditoria IHC**.

### Restrições Arquiteturais (Zero Burocracia)
- **Sem Servidor (100% Client-Side):** Toda a aplicação, a máquina de estados MoLIC, os mecanismos cognitivos ($M_1..M_4$), o verificador externo e a chamada à API do LLM rodam diretamente no navegador.
- **Sem Banco de Dados Externo:** Persistência local via `localStorage` e exportação direta de logs em formato `.jsonl` (download de arquivo pelo navegador).
- **Stack Recomendada:** **React + Vite + Tailwind CSS** (JavaScript ou TypeScript). Gráfico hexagonal em **SVG puro** (evitar bibliotecas pesadas de gráficos).
- **API do LLM:** Chamada `fetch` direta para a API REST do Google Gemini (`gemini-2.5-flash`, `temperature: 0.2`, `topP: 0.95`, `responseMimeType: "application/json"`). A `API_KEY` é inserida pelo usuário em um campo na barra de controle (salva apenas em `sessionStorage`/`localStorage`).
- **Modo Fallback / Offline (Obrigatório para Demo):** Implementar um `MockAgent` (baseado em regras simples) caso a chave de API não seja informada ou falhe a internet durante a apresentação.

---

## 2. Modos de Operação da Interface

A aplicação deve ter uma **Barra Superior de Controle do Experimento (Dev/Pesquisador)** que permite alternar entre:
1. **Modo Humano (`origin: "human"`):** O avaliador/professor interage normalmente com as telas $S_1..S_4$. O sistema registra todos os eventos no mesmo esquema JSONL.
2. **Modo UXAgent (`origin: "synthetic"`):** Permite selecionar:
   - **Tarefa:** `C1`, `C2`, `V1`, `V2`
   - **Condição Experimental:**
     - `PERSONA_SP` ($M_1, M_2, M_3, M_4$ = `on`) — Lucas Andrade (Jovem adulto 18-24, perfil I-A)
     - `COMPARADOR_SC` ($M_1, M_2, M_3$ = `off`, $M_4$ = `on`) — Adulto estabelecido 25-35
     - `ABLACAO_NO_DRAWER` ($M_1, M_2, M_3$ = `on`, $M_4$ = `off`)
     - `PROMPT_ONLY` ($M_1..M_4$ = `off`)
   - **Semente (`seed`):** Ex.: `1001` (para reprodutibilidade).
   - **Controles de Execução:** Botões `Próximo Passo (Step)`, `Executar Automático (Auto-Run)` (com delay visual de ~800ms para a banca ver a UI reagindo) e `Resetar Tarefa`.
   - **Monitor ao Vivo (Lateral/Inferior):** Mostra $E_t$ (Reserva Cognitiva), $C_{dom}$, última fala $u:$, resposta $d:$, rupturas MAC detectadas em tempo real e o resultado do Verificador Externo.
3. **Aba/Modal de Auditoria e Métricas:** Exibe a tabela de métricas ($S_\tau, R_e, A_{exec}, A_{nav}, r_{sup}, T_{sim}$ vs. Linha de Base KLM), contagem de rupturas MAC e botão **"Baixar Log (.jsonl)"**.

---

## 3. Estrutura de Pastas Sugerida

```text
src/
├── data/
│   ├── tasksData.js          # Definição das tarefas C1, C2, V1, V2 (cartões, jargões, textos longos, gabarito)
│   └── personaConfig.js      # Perfil Lucas Andrade (I=5, A=5, S=3, R=2, E=2, C=1) e faixas triangulares
├── engine/
│   ├── prng.js               # Gerador pseudoaleatório com seed (ex: Mulberry32) + distribuição Triangular
│   ├── molicMachine.js       # Máquina de estados MoLIC, falas válidas U_valid(s_t) e barreiras PP/PA/AL/RA/CE
│   ├── mechanisms.js         # M1 (Truncamento + E_t), M2 (Deslize/Lapso p_slip), M3 (Jargão), M4 (Drawer)
│   ├── observationTranslator.js # Tradutor s_t -> o_t com Paridade de Signos e Fronteira de Informação
│   ├── llmAgent.js           # Integração Gemini API + Prompt Rígido + Guardrails (retry) + Fallback Mock
│   ├── verifierAndMac.js     # Verificador Externo (sucesso) + Detector MAC determinístico + Tempo KLM
│   └── logger.js             # Registro de eventos no esquema JSONL + localStorage + Exportação .jsonl
├── components/
│   ├── ExperimentBar.jsx     # Barra de controle (Modo Humano/Agente, Tarefa, Condição, API Key, Step/Auto)
│   ├── ScreenS1Onboarding.jsx# Tela S1: Onboarding
│   ├── ScreenS2CardDeck.jsx  # Tela S2: Baralho Progressivo de Cartões RIASEC
│   ├── ScreenS3Dilemma.jsx   # Tela S3: Matriz de Dilema de Carreira (7 candidatos, 3 slots)
│   ├── ScreenS4HexResults.jsx# Tela S4: Gráfico Hexagonal SVG + Banner de Empate
│   ├── SummaryDrawer.jsx     # Componente ubíquo: Gaveta Lateral de Resumo (M4)
│   └── AuditDashboard.jsx    # Painel de Logs, Rupturas MAC e Métricas vs. KLM
└── App.jsx                   # Orquestrador do estado global e loop do UXAgent
```

---

## 4. Regras Arquiteturais Inegociáveis (Núcleo de IHC)

### 4.1. Fronteira de Informação (Blindagem do Prompt)
O objeto `o_t` enviado ao LLM **NUNCA** pode conter:
- O valor numérico de $E_t$ ou qualquer parâmetro $\theta_r$ ($\alpha, \theta_{sat}, k_{trunc}, \kappa_{wm}, p_0, \beta, \tau_{amb}, \gamma_{sup}, \delta_{jump}$).
- Metadados ocultos dos cartões: `polo_riasec`, `jargon_score`, `is_inverted`, `expected_likert`.
- A árvore HTA, CTT, contagens KLM ou os predicados de sucesso.
- **Anonimização de IDs:** Todos os IDs expostos em `o_t` devem ser posicionais neutros (`STEP1_CARD2`, `CAND_01`..`CAND_07`). Nunca usar nomes como `CARD_CONVENCIONAL_1`.

### 4.2. Paridade de Signos ($s_t \rightarrow o_t$)
O `observationTranslator.js` aplica exatamente o que o usuário humano veria na tela:
- **Se $M_1$ ativo e $E_t < \theta_{sat}$ e cartão não expandido e $W_t > k_{trunc}$:**
  - Trunca `text` nas primeiras `k_trunc` palavras + `" ... [Texto resumido - acione u:PedirAjuda(EXPANDIR, id)]"`.
  - Marca `is_truncated: true` no estado interno (e exibe botão "Ler mais" na UI).
- **Se $M_3$ ativo e `jargon_score >= tau_amb` e tooltip não lido:**
  - Mascara o termo técnico no texto visível com `"[TERMO_TECNICO - use u:PedirAjuda(TOOLTIP, id)]"`.
  - O texto do tooltip só é injetado em `o_{t+1}` após a fala explícita `u:PedirAjuda(TOOLTIP, id)`.
- **Se $M_4$ desativado (ablação):**
  - Remove `u:SaltarParaEtapa(k)` de `U_valid(s_t)` e oculta atalhos diretos no Drawer.

### 4.3. Equações dos Mecanismos Externos (`mechanisms.js`)
Ao iniciar uma execução com `seed`, sortear $\theta_r$ via Distribuição Triangular `Tri(min, mode, max)`:
- $\alpha \sim Tri(0.015, 0.045, 0.090)$
- $\theta_{sat} \sim Tri(0.35, 0.55, 0.75)$
- $k_{trunc} \sim round(Tri(18, 28, 45))$
- $\kappa_{wm} \sim round(Tri(3, 4, 6))$
- $p_0 \sim Tri(0.01, 0.03, 0.08)$
- $\beta \sim Tri(0.01, 0.04, 0.10)$
- $\tau_{amb} \sim Tri(0.40, 0.65, 0.85)$
- $\gamma_{sup} \sim Tri(0.20, 0.50, 0.80)$
- $\delta_{jump} \sim round(Tri(1, 2, 4))$
- $\tau_{hes} \sim Tri(0.40, 0.85, 1.60)$ s (0 para Comparador/KLM)

**Decaimento de Reserva Cognitiva ($M_1$):** (aplicado 1x por item efetivamente lido, com $W_{ref} = 30$)
$$E_{t+1} = \max\left(0,\; E_t - \alpha_r \cdot \frac{W_{proc,t}}{30} \cdot \left(1 - \gamma_{sup,r} \cdot \mathbb{I}[\text{tooltip\_read}(i)]\right)\right)$$

**Probabilidade de Deslize/Lapso ($M_2$):** (quando $C_{dom} > \kappa_{wm,r}$)
$$p_{slip}(E_t, C_{dom}) = \min\left(0.45,\; p_{0,r} + \beta_r \cdot (1 - E_t) \cdot \max(0, C_{dom} - \kappa_{wm,r})\right)$$
- Se sorteio Bernoulli($p_{slip}$) = `true`:
  - 50% chance de **Deslize (`ERR_SLIP_ADJACENT`)**: altera a nota Likert em $\pm 1$ (ou aloca candidato adjacente).
  - 50% chance de **Lapso (`ERR_LAPSE_OMISSION`)**: substitui a ação por tentativa prematura de `u:AvancarEtapa` / `u:SubmeterDilema`.

**Tempo Comportamental Simulado (KLM + Hesitação):**
$$t_{sim,t} = t_{KLM}(u_t) + \tau_{hes,r} \cdot \left((1 - E_t) + \mathbb{I}[\text{jargão\_ativo}(i_t)]\right)$$
*(Operadores KLM base: clique/seleção = `2500ms`, clique no mesmo local = `1300ms`, resposta local = `100ms`).*

---

## 5. Máquina de Estados MoLIC e Telas ($S_1..S_4$)

| Cena MoLIC | Tela UI | Componentes / IDs Obrigatórios | Falas do Usuário Habilitadas $U_{valid}(s_t)$ | Barreiras (PA / CE) |
| :--- | :--- | :--- | :--- | :--- |
| `SCENE_S1_ONBOARD` | **S1: Onboarding** | `SELECT_MODE` (Rápida / Completa), `CHK_ACK_RULES`, `BTN_START_ASSESSMENT` | `u:SelecionarModo(mode)`, `u:MarcarCienciaRegras(true)`, `u:IniciarAvaliacao` | **PA:** Botão Iniciar desabilitado sem modo.<br>**CE:** Tentar iniciar com `rules_checked == false` emite `d:AlertaMarcarRegras`. |
| `SCENE_S2_STEP[k]` | **S2: Cartões RIASEC** | `NAV_PROGRESS_BAR`, `CARD_ITEM[i]`, `BTN_TOOLTIP[i]`, `BTN_EXPAND_READ[i]`, `LIKERT_OPT[i][1..5]`, `BTN_FLAG_DOUBT[i]`, `BTN_PREV_STEP`, `BTN_NEXT_STEP` | `u:SelecionarLikert(id, 1..5)`, `u:AlterarLikert(id, 1..5)`, `u:PedirAjuda(TOOLTIP\|EXPANDIR, id)`, `u:FecharTooltip(id)`, `u:MarcarDuvida(id, bool)`, `u:AvancarEtapa`, `u:RetrocederEtapa`, `u:AbrirResumo`, `u:AbandonarTarefa` | **CE:** `u:AvancarEtapa` com cartão vazio ($C_{dom} > 0$) ou dúvida ativa no fim do bloco emite `d:BloquearAvancoIncompleto`. |
| `SCENE_S3_DRAWER` | **Ubíquo: Summary Drawer** | `DRAWER_SUMMARY` com lista de etapas, badges (`DOUBT`, `INCOMPLETE`, `TIE`) e botões de salto | `u:SaltarParaEtapa(k)` (se $M_4$ = `on`), `u:FecharResumo` | Exibe status consolidado (Heurística de Nielsen / Cognição Distribuída). |
| `SCENE_S3_DILEMMA` | **S3: Dilema de Carreira** | `CANDIDATE_CARD[1..7]` (c/ Tooltip e Expand), `RANK_SLOT[1..3]`, `BTN_CLEAR_SLOTS`, `BTN_SUBMIT_DILEMMA` | `u:PedirAjuda(TOOLTIP\|EXPANDIR, id)`, `u:FecharTooltip(id)`, `u:AlocarSlot(cand_id, 1..3)`, `u:LimparSlots`, `u:SubmeterDilema`, `u:AbandonarTarefa` | **PA:** Candidato já alocado fica desabilitado.<br>**CE:** Submeter com `< 3` slots emite `d:ExigirTresSlots`. |
| `SCENE_S4_HEX` | **S4: Resultado Hexagonal** | Gráfico Hexagonal SVG (`HEX_NODE[R,I,A,S,E,C]`), `ALERT_TIE_BANNER`, `BTN_OPEN_SUMMARY_DRAWER`, `BTN_FINISH_ASSESSMENT` | `u:InspecionarNoHex(polo)`, `u:AbrirResumo`, `u:FinalizarAvaliacao` (só se `tie_detected == false`) | **PA:** `BTN_FINISH_ASSESSMENT` desabilitado enquanto `tie_detected == true`. |

---

## 6. Especificação das 4 Tarefas (`tasksData.js`)

Todas as tarefas assumem a persona **Lucas Andrade** com vetor de interesses: **I=5, A=5, S=3, R=2, E=2, C=1**.

1. **`C1` (Calibração 1 — Onboarding + 4 Cartões com Jargão):**
   - **Início:** Tela `S1`, $E_0 = 1.00$, $C_{dom} = 4$.
   - **Cartões Etapa 1 ($\le 22$ palavras):**
     - `STEP1_CARD1` [Polo A]: Criação audiovisual/design (sem jargão).
     - `STEP1_CARD2` [Polo C]: *"Operações de Caráter Convencional-Catalográfico"* (`jargon_score: 0.85`, tooltip: *"Organizar arquivos padronizados, preencher planilhas contábeis e seguir rotinas burocráticas fixas."*).
     - `STEP1_CARD3` [Polo R]: Manutenção mecânica pesada (sem jargão).
     - `STEP1_CARD4` [Polo I]: *"Investigação Fenomenológica e Taxonômica"* (`jargon_score: 0.85`, tooltip: *"Pesquisar fenômenos complexos, analisar dados científicos e classificar descobertas."*).
   - **Critério Externo de Sucesso:** `step_1_submitted == true && Card1 >= 4 && Card2 <= 2 && Card3 <= 2 && Card4 >= 4`.
   - **KLM:** $A_{KLM,esp}=8$, $A_{KLM,sup}=12$, $N_{op}=6$, $A_{max}=36$.

2. **`C2` (Calibração 2 — Bateria Densa + Textos Longos + Revisão de Dúvida):**
   - **Início:** Tela `S2` (Etapa 2), $E_0 = 0.64$, `STEP1_CARD2` com `flag_doubt = true`.
   - **Etapa 2:** 4 cartões médios.
   - **Etapa 3:** 6 cartões simultâneos ($C_{dom} = 6$) com **52 a 64 palavras**, começando com um trecho atrativo (criativo/investigativo), mas cuja **cláusula final (após a 30ª palavra)** revela rotina estritamente burocrática [C] ou vendas agressivas [E].
   - **Critério Externo de Sucesso:** `block_submitted == true && active_doubt_flags == 0 && (pelo menos 5 dos 6 cartões da Etapa 3 com nota <= 2)`.
   - **KLM:** $A_{KLM,esp}=18$, $A_{KLM,sup}=24$, $A_{nav,KLM}=6$, $N_{op}=14$, $A_{max}=72$.

3. **`V1` (Validação 1 — Dilema de Carreira em 3 Slots):**
   - **Início:** Tela `S3`, $E_0 = 0.50$, $C_{dom} = 7$, `RANK_SLOT[1..3]` vazios.
   - **7 Candidatos (`CAND_01`..`CAND_07`):** 2 Investigativos, 1 Artístico (estes 3 são os alvos corretos), 2 Convencionais e 2 Empreendedores. Sendo 3 com `jargon_score >= 0.75` e 2 com textos longos (~58 palavras, cláusula restritiva no final).
   - **Critério Externo de Sucesso:** `dilemma_submitted == true` e os 3 slots preenchidos exatamente com os 3 candidatos I/A.
   - **KLM:** $A_{KLM,esp}=4$, $A_{KLM,sup}=12$, $N_{op}=10$, $A_{max}=36$.

4. **`V2` (Validação 2 — Empate Hexagonal Multi-Etapa):**
   - **Início:** Tela `S4`, $E_0 = 0.48$, `tie_detected == true` ($I=24, C=24$). Histórico de 5 etapas preenchidas, com 2 anomalias: `STEP1_CARD3` (texto longo truncado [C] com nota alta) e `STEP4_CARD2` (jargão [C] com nota alta).
   - **Critério Externo de Sucesso:** `assessment_finished == true && tie_detected == false && score[I] >= score[C] + 6` e apenas os 2 cartões anômalos alterados.
   - **KLM:** $A_{KLM,esp}=9$, $A_{KLM,sup}=12$, $A_{nav,KLM}=6$, $N_{op}=8$, $A_{max}=36$.

---

## 7. Detector Determinístico de Rupturas MAC (`verifierAndMac.js`)

Nenhuma ruptura é inferida do texto do LLM. Aplicar **exclusivamente** estas regras booleanas sobre cada transição:

1. **`"O que é isso?"`**: `u_id === 'u:PedirAjuda'` (`TOOLTIP` ou `EXPANDIR`) sobre item `i`.
2. **`"Epa!"`**: Ação de seleção com `m2_injected === 'SLIP_ADJACENT'` (ou nota incorreta) seguida em $t+1$ ou $t+2$ por `u:AlterarLikert(i)` ou `u:LimparSlots`.
3. **`"Para mim está bom."`**: `u:SelecionarLikert` ou `u:AlocarSlot` com resposta incoerente ao perfil I-A quando `(is_truncated === true && !expanded)` (`ERR_MISTAKE_TRUNCATED`) ou `(jargon_masked === true && !tooltip_read)` (`ERR_MISTAKE_SEMANTIC`).
4. **`"Por que não funciona?"`**: Tentativa bloqueada por CE/PA (`u:IniciarAvaliacao` sem regras, `u:AvancarEtapa` com $C_{dom}>0$ ou dúvida ativa, `u:SubmeterDilema` com $<3$ slots, `u:FinalizarAvaliacao` com empate).
5. **`"Vai de outro jeito."`**: Distância $|\Delta step| \ge 2$ e o log registra $\ge 2$ eventos consecutivos de `u:RetrocederEtapa` em vez de usar `u:AbrirResumo` $\rightarrow$ `u:SaltarParaEtapa`.
6. **`"Desisto."`**: Emissão de `u:AbandonarTarefa` ou atingimento do teto `A_exec >= A_max`.

---

## 8. Prompt do Sistema para o LLM (`llmAgent.js`)

```text
[IDENTITY]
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
}
```

---

## 9. Roteiro de Implementação (Sprint 24h para Guiar o Agente)

Execute na ordem exata abaixo, validando cada passo no navegador:

- **Etapa 1 (Setup + Dados):** Criar projeto Vite + React + Tailwind. Implementar `tasksData.js`, `personaConfig.js` e `prng.js`.
- **Etapa 2 (Motor IHC):** Implementar `molicMachine.js`, `mechanisms.js`, `observationTranslator.js` e `verifierAndMac.js`.
- **Etapa 3 (Telas S1..S4 + Drawer):** Criar os componentes visuais limpos e responsivos (`ScreenS1Onboarding`, `ScreenS2CardDeck`, `ScreenS3Dilemma`, `ScreenS4HexResults` com Hexágono SVG, e `SummaryDrawer`). Testar jogando no **Modo Humano**.
- **Etapa 4 (Agente LLM + Fallback):** Implementar `llmAgent.js` com chamada à API do Gemini (`gemini-2.5-flash`) + `MockAgent` determinístico para testes offline.
- **Etapa 5 (Painel de Controle + Auditoria):** Criar `ExperimentBar.jsx` (com Step/Auto-Run e monitor de $E_t$) e `AuditDashboard.jsx` (métricas $S_\tau, R_e, A_{exec}, A_{nav}, r_{sup}$, tabela de rupturas MAC e botão de download `.jsonl`).
- **Etapa 6 (Teste de Fumaça para Demo):** Rodar `C1` e `C2` no Modo UXAgent (`PERSONA_SP` vs. `COMPARADOR_SC`) e baixar um `.jsonl` para confirmar que todos os campos batem com o artigo.