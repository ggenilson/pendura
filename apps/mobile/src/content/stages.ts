import type { StageNumber } from '@pendura/shared';

import { currentLanguage } from '@/i18n';

import { STAGES_EN } from './stages.en';

/**
 * The staged practice plan (PENDURA.md §4.3). pt-PT here, English in stages.en.ts.
 *
 * TODO(instructor): DRAFT CONTENT. Every goal, tip, exercise, criterion and recommended session
 * count must be validated by a certified driving instructor before launch. Nothing here states
 * a traffic rule or an exam criterion as fact.
 */
export const CONTENT_VERSION = '2026-11-draft-1';

export interface Stage {
  id: StageNumber;
  title: string;
  /** One line under the title. */
  focus: string;
  goal: string;
  /** What the tutor should watch. */
  watch: string[];
  mistakes: string[];
  exercises: string[];
  /** When to move on. */
  advance: string;
  /** TODO(instructor): recommended number of sessions. */
  sessions: number;
  /** Plain-language tips for the tutor. */
  tutorTips: string[];
  /** Included in the free plan (§4.10). */
  free: boolean;
}

export const STAGES_PT: readonly Stage[] = [
  {
    id: 1,
    title: 'Conhecer o carro',
    focus: 'Posição, espelhos, pedais, arrancar e parar',
    goal: 'Sentir-te à vontade ao volante num sítio calmo, sem trânsito.',
    watch: [
      'Ajusta o banco, os espelhos e o cinto antes de ligar o carro',
      'Arranca e para sem solavancos',
      'Olha para a frente, não para os pés',
    ],
    mistakes: ['Esquecer os espelhos antes de arrancar', 'Travar de repente', 'Agarrar o volante com demasiada força'],
    exercises: [
      'Regular banco, volante e espelhos até ficar natural',
      'Arrancar e parar numa linha reta, num parque vazio',
      'Curvas largas a baixa velocidade',
    ],
    advance: '3 arranques e paragens suaves seguidos',
    sessions: 2,
    tutorTips: [
      'Escolhe um parque de estacionamento vazio, ao fim de semana de manhã.',
      'Fala devagar. Uma instrução de cada vez.',
      'Elogia o que correu bem antes de corrigir.',
    ],
    free: true,
  },
  {
    id: 2,
    title: 'Embraiagem e mudanças',
    focus: 'Ponto de embraiagem, mudanças e arranque em subida',
    goal: 'Controlar a embraiagem sem ir abaixo e trocar de mudança sem olhar.',
    watch: ['Encontra o ponto de embraiagem sem pressa', 'Troca de mudança no momento certo', 'Não descai nas subidas'],
    mistakes: ['Ir abaixo ao arrancar', 'Descair para trás numa subida', 'Olhar para a alavanca das mudanças'],
    exercises: [
      'Encontrar o ponto de embraiagem com o carro parado e em plano',
      'Subir e descer mudanças numa reta tranquila',
      'Arranque em subida suave, com o travão de mão',
    ],
    advance: 'Arranque em subida sem descair nem ir abaixo, 3 vezes',
    sessions: 3,
    tutorTips: [
      'Ir abaixo é normal. Diz "não faz mal, outra vez".',
      'Começa numa subida pouco inclinada e sem carros atrás.',
      'Em caixa automática, usa esta etapa para treinar o controlo do travão em subida.',
    ],
    free: true,
  },
  {
    id: 3,
    title: 'Ruas calmas',
    focus: 'Posição na via, velocidade, sinais e olhar longe',
    goal: 'Conduzir em ruas tranquilas sem precisares de ajuda.',
    watch: ['Mantém-se bem posicionado na via', 'Adapta a velocidade', 'Lê os sinais com antecedência'],
    mistakes: ['Encostar demasiado ao centro ou ao passeio', 'Olhar só para a frente do capô', 'Não reparar nos sinais'],
    exercises: [
      'Volta de 20 minutos num bairro residencial',
      'Dizer em voz alta os sinais que vês',
      'Parar e arrancar em cruzamentos tranquilos',
    ],
    advance: '20 minutos sem intervenção do tutor',
    sessions: 3,
    tutorTips: ['Avisa antes, não durante.', 'Escolhe o percurso antes de saírem.', 'Se estiveres nervoso, para o carro e respirem.'],
    free: true,
  },
  {
    id: 4,
    title: 'Cruzamentos e prioridade',
    focus: 'Prioridade, STOP, cedência de passagem e passadeiras',
    goal: 'Saber sempre quem passa primeiro e parar quando é para parar.',
    watch: ['Abranda antes do cruzamento', 'Para completamente no STOP', 'Dá passagem aos peões nas passadeiras'],
    mistakes: ['Não parar por completo no STOP', 'Avançar sem confirmar a prioridade', 'Ver a passadeira tarde demais'],
    exercises: [
      'Percurso com vários cruzamentos sem sinalização',
      'Paragens completas em STOP',
      'Aproximação a passadeiras com antecipação',
    ],
    advance: 'Zero erros graves de prioridade em 2 sessões',
    sessions: 3,
    tutorTips: [
      'TODO(instructor): confirmar a explicação das regras de prioridade a usar aqui.',
      'Pergunta antes do cruzamento: "quem passa primeiro?"',
    ],
    free: false,
  },
  {
    id: 5,
    title: 'Rotundas',
    focus: 'Escolha da via, pisca à saída e espelhos',
    goal: 'Entrar, circular e sair de rotundas com calma e sinalização correta.',
    watch: ['Escolhe a via conforme a saída', 'Sinaliza antes de sair', 'Verifica os espelhos antes de mudar de via'],
    mistakes: ['Esquecer o pisca à saída', 'Entrar sem olhar para a esquerda', 'Mudar de via dentro da rotunda sem verificar'],
    exercises: ['Rotundas pequenas primeiro', 'Depois rotundas com duas vias', '10 rotundas seguidas, com saídas diferentes'],
    advance: '10 rotundas seguidas sem erro grave',
    sessions: 3,
    tutorTips: [
      'TODO(instructor): confirmar as regras de escolha de via e sinalização em rotundas.',
      'Diz a saída com antecedência: "vamos sair na terceira".',
    ],
    free: false,
  },
  {
    id: 6,
    title: 'Estacionamento e manobras',
    focus: 'Paralelo, marcha-atrás, inversão de marcha e estacionamento em espinha',
    goal: 'Fazer cada manobra com calma e controlo, sem tocar no passeio.',
    watch: ['Faz a manobra devagar', 'Olha à volta antes e durante', 'Não toca no passeio'],
    mistakes: ['Manobrar depressa', 'Não olhar para trás em marcha-atrás', 'Tocar no passeio'],
    exercises: ['Estacionamento em paralelo', 'Marcha-atrás em linha reta', 'Inversão de marcha', 'Estacionamento em espinha'],
    advance: 'Cada manobra 3 vezes sem tocar no passeio',
    sessions: 3,
    tutorTips: ['Usa uma rua larga e calma.', 'Nas manobras, devagar é sempre melhor.'],
    free: false,
  },
  {
    id: 7,
    title: 'Trânsito na cidade',
    focus: 'Mudanças de via, semáforos, peões e ângulo morto',
    goal: 'Conduzir com trânsito real mantendo a calma e a atenção.',
    watch: ['Verifica o ângulo morto antes de mudar de via', 'Antecipa os semáforos', 'Repara nos peões'],
    mistakes: ['Mudar de via sem olhar para o ângulo morto', 'Travar tarde no semáforo amarelo', 'Distração com o trânsito'],
    exercises: ['30 minutos em zona urbana fora das horas de ponta', 'Mudanças de via com espelhos e ângulo morto'],
    advance: '30 minutos na cidade com 2 erros leves ou menos',
    sessions: 4,
    tutorTips: ['Evita as horas de ponta.', 'Se o trânsito apertar, segue para uma rua mais calma.'],
    free: false,
  },
  {
    id: 8,
    title: 'Preparação para o exame',
    focus: 'Zona do exame e simulados',
    goal: 'Chegar ao exame a conhecer a zona e com simulados sem erros graves.',
    watch: ['Conduz como no exame, sem ajuda', 'Mantém a calma quando erra'],
    mistakes: ['Nervosismo nos pontos difíceis da zona', 'Pressa no fim do percurso'],
    exercises: ['Percursos de treino na zona do exame', 'Simulados de 25 a 40 minutos'],
    advance: '2 simulados seguidos sem erros graves',
    sessions: 3,
    tutorTips: ['No simulado, não ajudes. Só marca os erros.', 'No fim, fala primeiro do que correu bem.'],
    free: false,
  },
];

/** The plan in the current language. Call it during render so a language change re-renders it. */
export const stages = (): readonly Stage[] => (currentLanguage() === 'en' ? STAGES_EN : STAGES_PT);

export const stageById = (id: number): Stage | undefined => stages().find((stage) => stage.id === id);

/** Pre-drive checklist (§4.5). */
export const PRE_DRIVE_CHECKLIST = ['phone', 'mirrors', 'seatbelt'] as const;
export type ChecklistItem = (typeof PRE_DRIVE_CHECKLIST)[number];
