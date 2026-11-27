import { simplifyPath } from './geo';

const line = (n: number) => Array.from({ length: n }, (_, i) => ({ latitude: 41.15 + i * 0.0001, longitude: -8.61 }));

describe('simplifyPath', () => {
  it('collapses a straight drive to its two ends', () => {
    const out = simplifyPath(line(200));
    expect(out).toHaveLength(2);
    expect(out[0]).toEqual(line(200)[0]);
    expect(out[1]).toEqual(line(200)[199]);
  });

  it('keeps a real corner', () => {
    const corner = [...line(50), ...Array.from({ length: 50 }, (_, i) => ({ latitude: 41.15 + 49 * 0.0001, longitude: -8.61 + (i + 1) * 0.0001 }))];
    const out = simplifyPath(corner);
    expect(out.length).toBe(3);
  });

  it('ignores GPS jitter under the tolerance', () => {
    const jitter = line(100).map((p, i) => ({ ...p, longitude: p.longitude + (i % 2 ? 0.00003 : -0.00003) }));
    expect(simplifyPath(jitter, 10).length).toBeLessThan(10);
  });

  it('respects the point cap', () => {
    const zigzag = Array.from({ length: 5000 }, (_, i) => ({ latitude: 41 + i * 0.001, longitude: -8.6 + (i % 2) * 0.01 }));
    expect(simplifyPath(zigzag, 1, 300).length).toBeLessThanOrEqual(300);
  });

  it('leaves tiny paths alone', () => {
    expect(simplifyPath(line(2))).toHaveLength(2);
    expect(simplifyPath([])).toEqual([]);
  });
});
