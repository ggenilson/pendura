# Pendura

App móvel (Expo + React Native + TypeScript) para alunos que aprendem a conduzir com tutor em Portugal.

**Lê `PENDURA.md` antes de qualquer tarefa.** É a especificação completa: funcionalidades, design, stack, modelo de dados e fases.

## Regras
- Todo o texto da app em **português de Portugal** (nunca pt-BR). Sem emojis no UI; ícones Lucide.
- Design de qualidade premium (secção 6 do PENDURA.md): tema escuro, tokens definidos, animações com Reanimated, haptics.
- Segurança: nenhuma interação com o carro em movimento (> 5 km/h) além de "Marcar erro" e "Terminar".
- Nunca pôr segredos no repo ou no cliente. Chamadas à IA só via Supabase Edge Function.
- Mapas só com OpenStreetMap/MapLibre (nunca Google 3D Tiles/Street View).
- Não inventar regras de trânsito, critérios do exame nem locais reais: usa `TODO(instrutor)` ou placeholders.
- Construir por fases (secção 14). Antes de dar uma fase por concluída: `tsc --noEmit`, lint e testes a passar.
