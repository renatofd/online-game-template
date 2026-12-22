import Phaser from "phaser";

export interface Resolution {
  width: number;
  height: number;
}

/** How the picture meets the window (`GameModule.fit`). */
export type Fit = "letterbox" | "cover";

/** What a window looks like to the functions below (tests pass their own). */
export interface WindowSize {
  width: number;
  height: number;
  /** Device pixels per CSS pixel. */
  dpr: number;
}

/**
 * "cover" with the window turned the other way (a landscape game on a phone held
 * upright): how much of the world shows, in logical screens' worth of area.
 */
const TURNED_SCREENS = 1.5;

function windowSize(): WindowSize {
  const dpr = window.devicePixelRatio;
  return { width: window.innerWidth, height: window.innerHeight, dpr: dpr > 0 ? dpr : 1 };
}

function isTurned(res: Resolution, win: WindowSize): boolean {
  return win.height > win.width !== res.height > res.width;
}

/**
 * CSS pixels per game pixel.
 *
 *  - "letterbox": the largest whole number that fits the window, so every art
 *    pixel becomes an exact NxN block. Fractional only when the window is
 *    smaller than the logical resolution.
 *  - "cover": the largest whole number of DEVICE pixels per game pixel that fits
 *    the logical resolution (phones have 2 to 3.5 device pixels per CSS pixel, so
 *    they get in-between sizes and the art stays even). A window turned the other
 *    way would show a tiny logical screen across: there the zoom keeps things about
 *    as big as in the game's own orientation, and less than a screen shows across.
 */
export function computeZoom(res: Resolution, fit: Fit = "letterbox", win = windowSize()): number {
  const scale = Math.min(win.width / res.width, win.height / res.height);
  if (fit === "letterbox") return scale >= 1 ? Math.floor(scale) : scale;
  if (isTurned(res, win)) {
    const zoom = Math.sqrt((win.width * win.height) / (res.width * res.height * TURNED_SCREENS));
    return Math.max(1, Math.round(zoom * win.dpr)) / win.dpr;
  }
  return scale * win.dpr >= 1 ? Math.floor(scale * win.dpr) / win.dpr : scale;
}

/**
 * Game size in game pixels: the logical resolution, or with "cover" as much as fills
 * the window at `zoom` (even numbers, so a centred camera stays on whole pixels).
 */
export function gameSize(res: Resolution, fit: Fit, zoom: number, win = windowSize()): Resolution {
  if (fit === "letterbox") return res;
  const even = (n: number) => Math.ceil(n / 2 - 0.001) * 2;
  const width = even(win.width / zoom);
  const height = even(win.height / zoom);
  if (isTurned(res, win)) return { width, height };
  return { width: Math.max(res.width, width), height: Math.max(res.height, height) };
}

export function createPhaserConfig(
  res: Resolution,
  scenes: Phaser.Types.Scenes.SceneType[],
  backgroundColor = "#101018",
  fit: Fit = "letterbox",
): Phaser.Types.Core.GameConfig {
  const zoom = computeZoom(res, fit);
  const size = gameSize(res, fit, zoom);
  return {
    type: Phaser.AUTO,
    parent: "game",
    width: size.width,
    height: size.height,
    backgroundColor,
    // Crisp nearest-neighbour pixels; also turns antialias off and roundPixels on.
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.NONE,
      // With "cover" the canvas can be a few pixels bigger than the window: centred and cropped.
      autoCenter: Phaser.Scale.CENTER_BOTH,
      zoom,
    },
    input: { keyboard: false },
    disableContextMenu: true,
    scene: scenes,
  };
}

/** After the window changed size. With "cover" the game changes size too: every camera keeps looking at the same spot. */
export function fitToWindow(game: Phaser.Game, res: Resolution, fit: Fit) {
  const zoom = computeZoom(res, fit);
  if (fit === "letterbox") {
    game.scale.setZoom(zoom);
    return;
  }
  const size = gameSize(res, fit, zoom);
  if (game.scale.width === size.width && game.scale.height === size.height && game.scale.zoom === zoom) return;
  const centres = game.scene.getScenes(true).map((scene) => {
    const cam = scene.cameras.main;
    return { cam, x: cam.midPoint.x, y: cam.midPoint.y };
  });
  game.scale.setZoom(zoom);
  game.scale.resize(size.width, size.height);
  for (const { cam, x, y } of centres) {
    cam.setSize(size.width, size.height);
    cam.centerOn(x, y);
  }
}
