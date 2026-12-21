import { SPRITES } from "./data/sprites.js?v=20261221-4";

const DEFAULT_PALETTE = {
  ink: "#09090B",
  accentAction: "#0055FF",
  accentWarn: "#C2410C",
};

export const SPRITE_LABELS = {
  walk: "散歩のドット絵アイコン",
  drive: "運転中のドット絵アイコン",
  rest: "休憩のドット絵アイコン",
  warn: "締切警告のドット絵アイコン",
  train: "運動・回復のドット絵アイコン",
  meal_sleep: "食事・睡眠のドット絵アイコン",
};

const SPRITE_SIZE = 24;
const FRAME_COUNT = 4;
const FRAME_INTERVAL_MS = 220;

function readPalette() {
  if (typeof window === "undefined" || typeof window.getComputedStyle !== "function") {
    return DEFAULT_PALETTE;
  }
  const styles = window.getComputedStyle(document.documentElement);
  return {
    ink: styles.getPropertyValue("--ink-primary").trim() || DEFAULT_PALETTE.ink,
    accentAction: styles.getPropertyValue("--accent-action").trim() || DEFAULT_PALETTE.accentAction,
    accentWarn: styles.getPropertyValue("--accent-warn").trim() || DEFAULT_PALETTE.accentWarn,
  };
}

/**
 * Draw a single 24x24 pixel sprite frame onto a canvas.
 */
export function drawSprite(canvas, spriteId, frameIdx, isWarn = false) {
  const frames = SPRITES[spriteId];
  if (!canvas || !frames) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const palette = readPalette();
  const safeIdx = ((frameIdx % FRAME_COUNT) + FRAME_COUNT) % FRAME_COUNT;
  const frame = frames[safeIdx];
  const accent = isWarn ? palette.accentWarn : palette.accentAction;

  ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  for (let y = 0; y < SPRITE_SIZE; y++) {
    const row = frame[y];
    for (let x = 0; x < SPRITE_SIZE; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "+" ? accent : palette.ink;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/**
 * Create a quiet 4.5fps sprite animation loop that respects
 * prefers-reduced-motion and pauses when the tab is hidden.
 */
export function createSpriteAnimator(onFrame) {
  const mediaQuery =
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  let reducedMotion = mediaQuery ? mediaQuery.matches : false;
  let animFrame = 0;
  let timerId = null;

  function renderCurrent() {
    onFrame(reducedMotion ? 0 : animFrame);
  }

  function stop() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function start() {
    stop();
    if (reducedMotion || (typeof document !== "undefined" && document.hidden)) {
      return;
    }
    timerId = setInterval(() => {
      animFrame = (animFrame + 1) % FRAME_COUNT;
      renderCurrent();
    }, FRAME_INTERVAL_MS);
  }

  function handleMotionChange(event) {
    reducedMotion = event.matches;
    renderCurrent();
    if (reducedMotion) {
      stop();
    } else {
      start();
    }
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      stop();
    } else {
      renderCurrent();
      start();
    }
  }

  if (mediaQuery && typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", handleMotionChange);
  }

  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }

  function destroy() {
    stop();
    if (mediaQuery && typeof mediaQuery.removeEventListener === "function") {
      mediaQuery.removeEventListener("change", handleMotionChange);
    }
    if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  }

  return {
    renderCurrent,
    start,
    stop,
    destroy,
  };
}
