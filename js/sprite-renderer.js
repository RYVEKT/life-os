import { SPRITES } from "./data/sprites.js";

const PALETTE = {
  ink: "#141615",
  accentAction: "#1F6B4E",
  accentWarn: "#B84A27",
};

const SPRITE_SIZE = 24;
const FRAME_COUNT = 4;
const FRAME_INTERVAL_MS = 220;

/**
 * Draw a single 24x24 pixel sprite frame onto a canvas.
 */
export function drawSprite(canvas, spriteId, frameIdx, isWarn = false) {
  const frames = SPRITES[spriteId];
  if (!canvas || !frames) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  const frame = frames[frameIdx % FRAME_COUNT];
  const accent = isWarn ? PALETTE.accentWarn : PALETTE.accentAction;

  for (let y = 0; y < SPRITE_SIZE; y++) {
    const row = frame[y];
    for (let x = 0; x < SPRITE_SIZE; x++) {
      const ch = row[x];
      if (ch === ".") continue;
      ctx.fillStyle = ch === "+" ? accent : PALETTE.ink;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

/**
 * Create a quiet 4.5fps sprite animation loop that respects
 * prefers-reduced-motion and pauses when the tab is hidden.
 */
export function createSpriteAnimator(onFrame) {
  const mediaQuery = window.matchMedia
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
    if (reducedMotion || document.hidden) return;
    timerId = setInterval(() => {
      animFrame = (animFrame + 1) % FRAME_COUNT;
      renderCurrent();
    }, FRAME_INTERVAL_MS);
  }

  if (mediaQuery && typeof mediaQuery.addEventListener === "function") {
    mediaQuery.addEventListener("change", (event) => {
      reducedMotion = event.matches;
      renderCurrent();
      if (reducedMotion) {
        stop();
      } else {
        start();
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stop();
    } else {
      renderCurrent();
      start();
    }
  });

  return {
    renderCurrent,
    start,
    stop,
  };
}
