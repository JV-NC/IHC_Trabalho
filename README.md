# Sistema Vocacional RIASEC + UXAgent (Auditoria IHC — CEFET-MG)

Aplicação web *100% client-side* em JavaScript/React para avaliação vocacional gamificada (**RIASEC** de Holland e **Construção da Carreira** de Savickas), acoplada ao agente proxy sintético **UXAgent** (`gemini-2.5-flash` + `MockAgent` determinístico offline) e ao módulo de instrumentação alinhado ao **Design v3**, à **Aula 17** e ao **PI+ISI**.

---

## Como Executar

```bash
# 1. Instalar dependências (Node.js >= 18)
npm install

# 2. Iniciar servidor de desenvolvimento (Vite)
npm run dev

# 3. Executar suíte determinística de testes de fumaça (FULL_60 + C1, C2, V1, V2 x 4 condições)
npm run smoke

# 4. Executar piloto real de calibração E3 (ESTRITAMENTE em C1 e C2, mantendo V1 e V2 congeladas)
npm run pilot:e3

# 5. Gerar build de produção
npm run build
```

---

## Arquitetura, Fronteira de Informação e Camadas de Ajuda

* **Paridade de Signos & Fronteira Rígida (`src/engine/observationTranslator.js`):** Converte `s_t` em observação `o_t` visível, aplicando `assertInformationBoundary(o_t)` contra **21 chaves vedadas** (`FORBIDDEN_KEYS`: `E_t`, `theta`, `polo_riasec`, `is_inverted`, `expected_likert`, `is_target_ia`, `klm`, `anomalousCardIds`, etc.).
* **Máquina de Estados MoLIC (`src/engine/molicMachine.js`):** Controla o espaço estrito de falas `available_utterances` (`U_valid(s_t)`), barreiras mutuamente excludentes **PA** / **CE** e retorno direto das camadas ubíquas (`SummaryDrawer` + Modal `L3`).
* **Sistema de Ajuda em 3 Camadas (`L1`..`L3`):**
  * **L1:** Legendas locais Likert (`1..5`), barra de progresso e badges (`DOUBT`, `INCOMPLETE`, `TIE`).
  * **L2:** Glossário sob demanda `?` (`u:PedirAjuda('TOOLTIP')`) e expansão de enunciado truncado `"Ler mais"` (`u:PedirAjuda('EXPANDIR')`).
  * **L3 (`src/components/HelpModalL3.jsx`):** Modal ubíquo de Ajuda Geral em 4 tópicos (`u:AbrirAjudaGeral` $\leftrightarrow$ `u:FecharAjudaGeral`) com paridade textual em `o_t`.
* **Mecanismos Comportamentais Fora do Prompt (`src/engine/mechanisms.js`):** Parametrização determinística por `seed` (`1001..1030`) para `M1` (fadiga/truncamento), `M2` (deslizes/lapsos), `M3` (opacidade lexical) e `M4` (gaveta lateral).

---

## Métricas (Aula 17) e Regras MAC Puramente Observáveis (`src/engine/verifierAndMac.js`)

* **Bloco 1 & 2 (Dicionário Operacional):**
  * **Eficácia ($S_\tau$):** Verificada externamente ao LLM pelo estado final da interface (`evaluateExternalSuccess`).
  * **Segurança ($R_e$):** $(E_{\text{slip}} + E_{\text{lapse}} + E_{\text{mist}}) / N_{\text{op}}(\tau)$.
  * **Eficiência ($A_{\text{exec}}, A_{\text{nav}}$)** vs. linha de base **KLM unificada** ($H=0{,}40\text{ s}$, $C_{\text{novo}}=2{,}75\text{ s}$, $C_{\text{mesmo}}=1{,}65\text{ s}$, $L(W)=W/4{,}5\text{ s}$).
  * **Suporte ($U_{\text{sup}}, r_{\text{sup}}, U_{\text{exp}}$):** $r_{\text{sup}} = U_{\text{sup,únicos}} / N_{\text{jargão}}$ (`'ND'` quando $N_{\text{jargão}} = 0$ em `C2`), medindo expansões separadamente em $U_{\text{exp}}$.
  * **Tempo Comportamental ($T_{\text{sim}}$) vs. Latência Técnica ($L_{\text{sys}}$):** Mantidos estritamente separados (`api_latency_ms` isolado de `t_sim_ms`).
  * **Satisfação Subjetiva:** Explicitamente **excluída** para agentes proxy (autorrelato de LLM vedado pela Aula 17).
* **Bloco 3 (10 Etiquetas MAC Observáveis):** *"O que é isso?"*, *"Socorro!"*, *"Epa!"*, *"Por que não funciona?"*, *"Vai de outro jeito."*, *"Pra mim está bom."*, *"Desisto."*, *"Cadê?"*, *"Onde estou?"* e *"Assim não dá!"*, avaliadas apenas sobre eventos observáveis do log `.jsonl`.

---

## Modos e Condições Experimentais

1. **Modo Humano (`origin: "human"`):** Execução interativa completa em `S1..S4`, `SummaryDrawer` e `HelpModalL3`.
2. **Modo UXAgent (`origin: "synthetic"`):**
   * **Conjunto de Calibração:** `C1` e `C2` (usados no piloto `npm run pilot:e3`).
   * **Conjunto Congelado de Validação:** `V1` e `V2` (reservados e não utilizados para ajuste de parâmetros na calibração).
   * **Condições:** `PERSONA_SP` ($M_1..M_4=\text{on}$), `COMPARADOR_SC` ($M_1..M_3=\text{off}, M_4=\text{on}, \tau_{\text{hes}}=0$), `ABLACAO_NO_DRAWER` ($M_4=\text{off}$) e `PROMPT_ONLY`.
   * **LLM Online / Offline:** Informe uma `API_KEY` do Google Gemini na barra superior para usar `gemini-2.5-flash` ou deixe em branco para usar o `MockAgent` determinístico.
