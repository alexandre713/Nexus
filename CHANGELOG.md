# Changelog

Todas as alterações notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/spec/v2.0.0.html).

## [2.9.1] - 2025-03-05

### Corrigido
- **[CRÍTICO]** Cálculo de saldo em `OscView.tsx`: Corrigida falha na fórmula de saldo consolidado que não subtraía as devoluções ao erário. O valor exibido agora reflete fielmente a disponibilidade financeira real da OSC.
- **[CRÍTICO]** Auditoria em `useAnalytics.ts`: Resolvido problema onde a detecção de glosas críticas falhava ao encontrar valores `null`. Adicionada a proteção `d.glosa_valor || 0` para garantir que anomalias sejam detectadas corretamente.
- **[MÉDIO]** Precisão em `formatters.ts`: A função `roundFinancial` foi refatorada para utilizar `toFixed` seguido de `parseFloat`. Esta mudança resolve o acúmulo de erros de centavos (padrão IEEE 754) em cálculos financeiros encadeados.
- **[MÉDIO]** Consistência entre Componentes: Centralizada a função `safeSum` em `utils/formatters.ts` e eliminadas as implementações duplicadas em múltiplos arquivos que apresentavam comportamentos divergentes.

### Removido
- Arquivo `AppContext.tsx` duplicado na raiz do projeto para simplificar a estrutura de diretórios e evitar conflitos de estado. O sistema utiliza agora exclusivamente o provedor em `context/AppContext.tsx`.

---
*Nota: Esta versão é essencial para municípios que utilizam a exportação do relatório RP-10 para o Tribunal de Contas, garantindo a exatidão dos saldos para o próximo período.*