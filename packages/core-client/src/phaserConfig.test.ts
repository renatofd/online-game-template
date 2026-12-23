import { describe, expect, it, vi } from "vitest";
import { computeZoom, gameSize } from "./phaserConfig";

// Phaser needs a browser; only its constants are used by the config, which this doesn't test.
vi.mock("phaser", () => ({ default: {} }));

const res = { width: 320, height: 176 };
const win = (width: number, height: number, dpr = 1) => ({ width, height, dpr });
const cover = (w: ReturnType<typeof win>) => {
  const zoom = computeZoom(res, "cover", w);
  return { zoom, ...gameSize(res, "cover", zoom, w) };
};

describe("fit: letterbox", () => {
  it("scales by whole numbers and keeps the logical size", () => {
    expect(computeZoom(res, "letterbox", win(1920, 1080))).toBe(6);
    expect(computeZoom(res, "letterbox", win(844, 390, 3))).toBe(2);
    expect(computeZoom(res, "letterbox", win(160, 176))).toBe(0.5);
    expect(gameSize(res, "letterbox", 6, win(1920, 1080))).toEqual(res);
  });
});

describe("fit: cover", () => {
  const windows = [
    win(1920, 1080),
    win(1366, 768),
    win(2560, 1080),
    win(1280, 720, 1.5),
    win(844, 390, 3),
    win(390, 844, 3),
    win(360, 640, 2),
    win(768, 1024, 2),
  ];

  it.each(windows)("leaves no empty border at $width×$height (dpr $dpr)", (w) => {
    const { zoom, width, height } = cover(w);
    expect(width * zoom).toBeGreaterThanOrEqual(w.width - 0.01);
    expect(height * zoom).toBeGreaterThanOrEqual(w.height - 0.01);
    // A whole number of device pixels per game pixel, and a camera centre on whole pixels.
    expect(Math.abs(zoom * w.dpr - Math.round(zoom * w.dpr))).toBeLessThan(1e-9);
    expect([width % 2, height % 2]).toEqual([0, 0]);
  });

  it("always shows the whole logical screen in the game's own orientation", () => {
    for (const w of windows.filter((x) => x.width > x.height)) {
      const { width, height } = cover(w);
      expect(width).toBeGreaterThanOrEqual(res.width);
      expect(height).toBeGreaterThanOrEqual(res.height);
    }
  });

  it("shows more of the world on a wider window instead of bars", () => {
    expect(cover(win(2560, 1080))).toEqual({ zoom: 6, width: 428, height: 180 });
  });

  it("turned the other way, shows about a screen and a half of world, at a size worth playing", () => {
    const { zoom, width, height } = cover(win(390, 844, 3));
    expect(zoom).toBeCloseTo(2, 5);
    expect(width).toBeLessThan(res.width);
    expect((width * height) / (res.width * res.height)).toBeCloseTo(1.5, 0);
  });

  it("shrinks instead of cutting the logical screen in a tiny window", () => {
    const w = win(240, 100);
    expect(computeZoom(res, "cover", w)).toBeCloseTo(100 / 176, 5);
  });
});
