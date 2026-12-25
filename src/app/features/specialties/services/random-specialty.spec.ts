import { drawStrip } from './random-specialty';

describe('drawStrip', () => {
  it.each([2, 5, 60])('con %d candidatas detiene la fila en la elegida y no la repite', (size) => {
    const items = Array.from({ length: size }, (_, index) => index);
    const { strip, stop } = drawStrip(items, 1, 16, Math.random);

    expect(strip[stop]).toBe(1);
    expect(strip.filter((item) => item === 1)).toHaveLength(1);
    expect(strip.length).toBeGreaterThan(stop + 1);
    expect(strip.every((item) => items.includes(item))).toBe(true);
  });
});
