import {
  computeReadiness,
  daysUntilExam,
  haversineMeters,
  isMoving,
  isPeakHour,
  minExamDate,
  mockOutcome,
  mockScore,
  pathLengthMeters,
  readinessBand,
  shouldRecommendAssessment,
  startingStageFor,
} from '../index';

describe('minExamDate', () => {
  it('adds 90 days to the IMT notification', () => {
    expect(minExamDate('2026-07-05')).toBe('2026-10-03');
  });

  it('crosses years and leap days', () => {
    expect(minExamDate('2027-12-15')).toBe('2028-03-14');
  });
});

describe('daysUntilExam', () => {
  it('is null without a notification date', () => {
    expect(daysUntilExam(null, '2026-11-27')).toBeNull();
  });

  it('counts the days left', () => {
    expect(daysUntilExam('2026-11-01', '2026-11-27')).toBe(64);
  });

  it('is 0 once the date has passed', () => {
    expect(daysUntilExam('2026-01-01', '2026-11-27')).toBe(0);
  });
});

describe('mock exam', () => {
  it('any serious mistake is a likely fail', () => {
    expect(mockOutcome({ minor: 0, serious: 1 })).toBe('likely_fail');
  });

  it('many minor mistakes put it at risk', () => {
    expect(mockOutcome({ minor: 5, serious: 0 })).toBe('at_risk');
    expect(mockOutcome({ minor: 2, serious: 0 })).toBe('likely_pass');
  });

  it('scores serious mistakes at most 40', () => {
    expect(mockScore({ minor: 0, serious: 0 })).toBe(100);
    expect(mockScore({ minor: 0, serious: 1 })).toBe(40);
    expect(mockScore({ minor: 20, serious: 0 })).toBe(0);
  });

  it('recommends the assessment test after a serious mistake in the last two', () => {
    expect(shouldRecommendAssessment([{ minor: 1, serious: 0 }, { minor: 0, serious: 1 }])).toBe(true);
    expect(shouldRecommendAssessment([{ minor: 1, serious: 0 }, { minor: 0, serious: 0 }, { minor: 0, serious: 3 }])).toBe(false);
    expect(shouldRecommendAssessment([])).toBe(false);
  });
});

describe('computeReadiness', () => {
  const now = new Date('2026-11-27T12:00:00Z');
  const recent = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86_400_000).toISOString();

  it('is 0 for a brand new learner', () => {
    const result = computeReadiness({ stagesCompleted: 0, mockExams: [], totalKm: 0, totalHours: 0, sessionDates: [], now });
    expect(result.score).toBe(0);
    expect(result.band).toBe('not_yet');
  });

  it('reaches the ready band with the plan done, two clean mocks and steady practice', () => {
    const result = computeReadiness({
      stagesCompleted: 8,
      mockExams: [{ minor: 1, serious: 0 }, { minor: 0, serious: 0 }],
      totalKm: 320,
      totalHours: 26,
      sessionDates: [1, 3, 5, 8, 10, 13, 16].map(recent),
      now,
    });
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.band).toBe('ready');
  });

  it('one serious mistake removes at least 30 points', () => {
    const base = {
      stagesCompleted: 8,
      totalKm: 320,
      totalHours: 26,
      sessionDates: [1, 3, 5, 8, 10, 13].map(recent),
      now,
    };
    const clean = computeReadiness({ ...base, mockExams: [{ minor: 0, serious: 0 }, { minor: 0, serious: 0 }] });
    const serious = computeReadiness({ ...base, mockExams: [{ minor: 0, serious: 1 }, { minor: 0, serious: 0 }] });
    expect(clean.score - serious.score).toBeGreaterThanOrEqual(30);
  });

  it('only counts the last two mock exams and sessions in the last three weeks', () => {
    const result = computeReadiness({
      stagesCompleted: 0,
      mockExams: [{ minor: 0, serious: 0 }, { minor: 0, serious: 0 }, { minor: 0, serious: 5 }],
      totalKm: 0,
      totalHours: 0,
      sessionDates: [recent(30), recent(40)],
      now,
    });
    expect(result.breakdown.seriousPenalty).toBe(0);
    expect(result.breakdown.consistency).toBe(0);
    expect(result.score).toBe(35);
  });

  it('never leaves 0–100', () => {
    const result = computeReadiness({
      stagesCompleted: 0,
      mockExams: [{ minor: 0, serious: 4 }, { minor: 0, serious: 4 }],
      totalKm: 0,
      totalHours: 0,
      sessionDates: [],
      now,
    });
    expect(result.score).toBe(0);
  });

  it('maps bands at the thresholds', () => {
    expect(readinessBand(49)).toBe('not_yet');
    expect(readinessBand(50)).toBe('almost');
    expect(readinessBand(80)).toBe('ready');
  });
});

describe('geo', () => {
  it('measures distances', () => {
    const d = haversineMeters({ latitude: 41.15, longitude: -8.61 }, { latitude: 41.16, longitude: -8.61 });
    expect(d).toBeGreaterThan(1100);
    expect(d).toBeLessThan(1120);
    expect(pathLengthMeters([])).toBe(0);
  });

  it('locks above 5 km/h', () => {
    expect(isMoving(5)).toBe(false);
    expect(isMoving(5.1)).toBe(true);
    expect(isMoving(null)).toBe(false);
  });

  it('knows peak hours', () => {
    expect(isPeakHour(new Date(2026, 10, 27, 8, 0))).toBe(true);
    expect(isPeakHour(new Date(2026, 10, 27, 9, 30))).toBe(false);
    expect(isPeakHour(new Date(2026, 10, 27, 18, 15))).toBe(true);
    expect(isPeakHour(new Date(2026, 10, 27, 14, 0))).toBe(false);
  });
});

describe('startingStageFor', () => {
  it('maps confidence to a starting stage', () => {
    expect(startingStageFor('never', 'manual')).toBe(1);
    expect(startingStageFor('little', 'manual')).toBe(2);
    expect(startingStageFor('little', 'automatic')).toBe(3);
    expect(startingStageFor('confident', 'manual')).toBe(3);
  });
});
