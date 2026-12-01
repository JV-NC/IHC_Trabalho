# Sistema Vocacional RIASEC + UXAgent (Auditoria IHC — CEFET-MG)

Aplicação web *100% client-side* de avaliação vocacional gamificada (modelo hexagonal **RIASEC** de Holland e **Construção da Carreira** de Savickas) acoplada ao agente proxy sintético **UXAgent** (`gemini-2.5-flash` + `MockAgent` determinístico offline) e módulo de instrumentação IHC (MoLIC, KLM e Método de Avaliação de Comunicabilidade — MAC).

## Como Executar

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (Vite)
npm run dev

# Executar suíte determinística de testes de fumaça (4 tarefas x 4 condições + validação JSONL)
npm run smoke

# Gerar build de produção
npm run build
```

## Modos de Operação

1. **Modo Humano (`origin: "human"`):** Permite vivenciar interativamente as cenas `S1` (Onboarding), `S2` (Baralho Progressivo RIASEC), `S3` (Matriz de Dilema de Carreira 7→3), `S4` (Gráfico Hexagonal SVG puro) e `SummaryDrawer`, registrando eventos no mesmo esquema `.jsonl`.
2. **Modo UXAgent (`origin: "synthetic"`):**
   - **Tarefas:** `C1`, `C2`, `V1`, `V2`
   - **Condições Experimentais:** `PERSONA_SP` ($M_1..M_4=\text{on}$), `COMPARADOR_SC` ($M_1..M_3=\text{off}, M_4=\text{on}$), `ABLACAO_NO_DRAWER` ($M_1..M_3=\text{on}, M_4=\text{off}$) e `PROMPT_ONLY` ($M_1..M_4=\text{off}$).
   - **LLM Online / Offline:** Insira uma `API_KEY` do Google Gemini na barra superior para usar `gemini-2.5-flash` ou deixe em branco para executar com o `MockAgent` determinístico offline.
   - **Auditoria e Logs:** Clique em **Auditoria & Métricas** para comparar os resultados com a linha de base KLM, inspecionar as 6 categorias de rupturas MAC e exportar os logs em `.jsonl`.
