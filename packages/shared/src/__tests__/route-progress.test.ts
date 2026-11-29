import { errorsNearPoints, nextPoint, pointsToAnnounce, reachedPoints } from '../index';

// ~111 m per 0.001° of latitude.
const a = { id: 'a', latitude: 41.15, longitude: -8.61 };
const b = { id: 'b', latitude: 41.152, longitude: -8.61 };
const c = { id: 'c', latitude: 41.154, longitude: -8.61 };

describe('route progress', () => {
  it('counts a point as reached only when the path passes close to it', () => {
    const path = [
      { latitude: 41.1501, longitude: -8.61 }, // ~11 m from a
      { latitude: 41.1525, longitude: -8.61 }, // ~55 m from b
    ];
    expect([...reachedPoints(path, [a, b, c])]).toEqual(['a']);
  });

  it('counts mistakes near each point', () => {
    const errors = [
      { latitude: 41.1502, longitude: -8.61 },
      { latitude: 41.1498, longitude: -8.61 },
      { latitude: 41.153, longitude: -8.61 },
    ];
    const counts = errorsNearPoints(errors, [a, b, c]);
    expect(counts.get('a')).toBe(2);
    expect(counts.has('b')).toBe(false);
  });

  it('picks the first unreached point in route order', () => {
    const next = nextPoint({ latitude: 41.15, longitude: -8.61 }, [a, b, c], new Set(['a']));
    expect(next?.point.id).toBe('b');
    expect(next?.distanceM).toBeGreaterThan(200);
    expect(next?.distanceM).toBeLessThan(250);
    expect(nextPoint(null, [a], new Set(['a']))).toBeNull();
  });

  it('leaves a skipped point behind', () => {
    expect(nextPoint(null, [a, b, c], new Set(['b']))?.point.id).toBe('c');
    expect(nextPoint(null, [a, b, c], new Set(['b', 'c']))?.point.id).toBe('a');
  });

  it('announces close points once, nearest first', () => {
    const here = { latitude: 41.1515, longitude: -8.61 };
    expect(pointsToAnnounce(here, [a, b, c], new Set()).map((p) => p.id)).toEqual(['b', 'a']);
    expect(pointsToAnnounce(here, [a, b, c], new Set(['b'])).map((p) => p.id)).toEqual(['a']);
  });
});
