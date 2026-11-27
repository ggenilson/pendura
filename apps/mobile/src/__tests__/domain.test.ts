import { STAGE_COUNT } from '@pendura/shared';

import { STAGES_PT } from '@/content/stages';
import { STAGES_EN } from '@/content/stages.en';
import en from '@/i18n/locales/en.json';
import pt from '@/i18n/locales/pt-PT.json';
import { stageStatus } from '@/features/plan/stage-status';
import { i18n } from '@/i18n';
import { formatClock, formatDuration, formatKm } from '@/lib/format';
import type { Learner } from '@/models/learner';
import type { StageProgress } from '@/models/session';
import { examCenterRepository } from '@/repositories/exam-center-repository';

const learner = { currentStage: 3 } as Learner;

describe('stageStatus', () => {
  const progress: StageProgress[] = [
    { stage: 1, sessionsDone: 2, completedAt: '2026-11-01', unlockedAt: '2026-10-01' },
    { stage: 2, sessionsDone: 3, completedAt: '2026-11-10', unlockedAt: '2026-10-01' },
    { stage: 3, sessionsDone: 1, completedAt: null, unlockedAt: '2026-11-10' },
    { stage: 5, sessionsDone: 0, completedAt: null, unlockedAt: '2026-11-20' },
  ];

  it('derives done, current, open and locked', () => {
    expect(stageStatus({ learner, progress }, 1)).toBe('done');
    expect(stageStatus({ learner, progress }, 3)).toBe('current');
    expect(stageStatus({ learner, progress }, 5)).toBe('open');
    expect(stageStatus({ learner, progress }, 8)).toBe('locked');
  });
});

describe('stage content', () => {
  it.each([
    ['pt-PT', STAGES_PT],
    ['en', STAGES_EN],
  ])('%s has the 8 stages in order, the first 3 free', (_language, stages) => {
    expect(stages.map((s) => s.id)).toEqual(Array.from({ length: STAGE_COUNT }, (_, i) => i + 1));
    expect(stages.filter((s) => s.free).map((s) => s.id)).toEqual([1, 2, 3]);
    for (const stage of stages) {
      expect(stage.watch.length).toBeGreaterThan(0);
      expect(stage.advance.length).toBeGreaterThan(0);
    }
  });

  it('keeps both languages in step (same sessions, same list lengths)', () => {
    STAGES_PT.forEach((p, i) => {
      const e = STAGES_EN[i];
      expect(e.sessions).toBe(p.sessions);
      expect(e.watch).toHaveLength(p.watch.length);
      expect(e.exercises).toHaveLength(p.exercises.length);
    });
  });
});

describe('locales', () => {
  const keys = (obj: object, prefix = ''): string[] =>
    Object.entries(obj).flatMap(([k, v]) =>
      v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
    );

  it('English has exactly the Portuguese keys', () => {
    expect(keys(en).sort()).toEqual(keys(pt).sort());
  });
});

describe('format', () => {
  beforeEach(() => i18n.changeLanguage('pt-PT'));

  it('formats the live clock', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(727)).toBe('12:07');
    expect(formatClock(3727)).toBe('1:02:07');
  });

  it('formats durations and distances', () => {
    expect(formatDuration(42 * 60)).toBe('42 min');
    expect(formatDuration(65 * 60)).toBe('1 h 05');
    expect(formatKm(12.44)).toBe('12,4');
  });

  it('follows the language: English uses a decimal point', async () => {
    await i18n.changeLanguage('en');
    expect(formatKm(12.44)).toBe('12.4');
  });
});

describe('exam centres', () => {
  it('translates point copy with the language', async () => {
    await i18n.changeLanguage('en');
    expect(examCenterRepository.list()[0].points[0].tip).toMatch(/signal/i);
    await i18n.changeLanguage('pt-PT');
    expect(examCenterRepository.list()[0].points[0].tip).toMatch(/sinaliza/i);
  });

  it('parses the curated GeoJSON into points and routes', () => {
    const [center] = examCenterRepository.list();
    expect(center.placeholder).toBe(true);
    expect(center.points).toHaveLength(8);
    expect(center.routes).toHaveLength(2);
    for (const route of center.routes) {
      expect(route.path.length).toBe(route.pointIds.length);
      for (const id of route.pointIds) expect(center.points.some((p) => p.id === id)).toBe(true);
    }
  });
});
