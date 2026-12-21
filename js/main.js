import { createDemoController } from "./demo.js";
import { createSpriteAnimator, drawSprite } from "./sprite-renderer.js";

const heroCanvas = document.getElementById("hero-sprite");
const demoCanvas = document.getElementById("demo-sprite");

let activePreset = null;

const animator = createSpriteAnimator((frame) => {
  drawSprite(heroCanvas, "walk", frame, false);
  if (activePreset) {
    drawSprite(demoCanvas, activePreset.sprite, frame, activePreset.isWarn);
  }
});

createDemoController({
  onPresetChange(preset) {
    activePreset = preset;
    animator.renderCurrent();
  },
});

animator.start();
