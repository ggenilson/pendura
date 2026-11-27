# Pendura

App móvel (Expo + React Native + TypeScript) para alunos que aprendem a conduzir com tutor em Portugal.

**Lê `PENDURA.md` antes de qualquer tarefa.** É a especificação completa: funcionalidades, design, stack, modelo de dados e fases.

## Regras
- Texto da app em **português de Portugal** (nunca pt-BR) e **inglês**, com troca de idioma no perfil. Todas as strings em `apps/mobile/src/i18n/locales/{pt-PT,en}.json` (mesmas chaves — há um teste que o garante); conteúdo do plano em `content/stages.ts` + `stages.en.ts`. Sem emojis no UI; ícones Lucide.
- Design de qualidade premium (secção 6 do PENDURA.md): tema escuro, tokens definidos, animações com Reanimated, haptics.
- Segurança: nenhuma interação com o carro em movimento (> 5 km/h) além de "Marcar erro" e "Terminar".
- Nunca pôr segredos no repo ou no cliente. Chamadas à IA só via Supabase Edge Function.
- Mapas só com OpenStreetMap/MapLibre (nunca Google 3D Tiles/Street View).
- Não inventar regras de trânsito, critérios do exame nem locais reais: usa `TODO(instrutor)` ou placeholders.
- Construir por fases (secção 14). Antes de dar uma fase por concluída: `npm run check` (tsc, lint, testes) e `apps/mobile/.maestro/run-all.sh` a passar no simulador.
- Arquitetura como o kickin-mobile-app: `src/app` só rotas (re-export de `src/features`), dados em `repositories/` → `models/`, UI partilhada em `components/kit`.
