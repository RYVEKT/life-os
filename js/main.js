import { createDemoController } from "./demo.js?v=20261221-4";
import { createSpriteAnimator, drawSprite } from "./sprite-renderer.js?v=20261221-4";
import { initChromeControls } from "./pxbar.js?v=20261221-4";
import { initGomisensoFooter } from "./gomisenso.js?v=20261221-4";

const heroCanvas = document.getElementById("hero-sprite");
const demoCanvas = document.getElementById("demo-sprite");

let activePreset = null;

const animator = createSpriteAnimator((frame) => {
  if (heroCanvas) {
    drawSprite(heroCanvas, "walk", frame, false);
  }
  if (demoCanvas && activePreset) {
    drawSprite(demoCanvas, activePreset.sprite, frame, activePreset.isWarn);
  }
});

createDemoController({
  onPresetChange(preset) {
    activePreset = preset;
    animator.renderCurrent();
  },
});

animator.renderCurrent();
animator.start();
initChromeControls();
initGomisensoFooter();

/**
 * Highlight the header nav link corresponding to the section currently in view.
 */
function initSectionNavSpy() {
  if (typeof IntersectionObserver !== "function") return;

  const navLinks = Array.from(document.querySelectorAll(".site-nav a[data-nav-target]"));
  if (!navLinks.length) return;

  const linkMap = new Map();
  const observedSections = [];

  navLinks.forEach((link) => {
    const targetId = link.dataset.navTarget;
    const section = document.getElementById(targetId);
    if (section) {
      linkMap.set(targetId, link);
      observedSections.push(section);
    }
  });

  const topSections = [document.querySelector(".section-tight-top")].filter(Boolean);

  let currentId = null;

  function setCurrent(nextId) {
    if (nextId === currentId) return;
    currentId = nextId;
    linkMap.forEach((link, id) => {
      const active = id === currentId;
      link.classList.toggle("is-current", active);
      if (active) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  const visibleRatios = new Map();

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const key = entry.target.id || "__top__";
        visibleRatios.set(key, entry.isIntersecting ? entry.intersectionRatio : 0);
      });

      let bestId = null;
      let bestRatio = 0;
      observedSections.forEach((sec) => {
        const ratio = visibleRatios.get(sec.id) || 0;
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = sec.id;
        }
      });

      if (bestId) {
        setCurrent(bestId);
      } else if (window.scrollY < 320) {
        setCurrent(null);
      }
    },
    {
      rootMargin: "-20% 0px -50% 0px",
      threshold: [0, 0.15, 0.4, 0.7],
    }
  );

  observedSections.forEach((sec) => observer.observe(sec));
  topSections.forEach((sec) => observer.observe(sec));
}

initSectionNavSpy();
