/**
 * ryvekt-web 準拠のピクセルスクロールレール & モバイルメニュートグル。
 */
export function initChromeControls() {
  // Mobile menu toggle
  const menuBtn = document.getElementById("btn-mobile-menu");
  const menuPanel = document.getElementById("mobile-menu-panel");
  const line1 = document.getElementById("menu-line-1");
  const line2 = document.getElementById("menu-line-2");

  if (menuBtn && menuPanel && line1 && line2) {
    const setMenuOpen = (open) => {
      menuPanel.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
      line1.style.transform = open ? "translateY(3.25px) rotate(45deg)" : "";
      line2.style.transform = open ? "translateY(-3.25px) rotate(-45deg)" : "";
    };
    menuBtn.addEventListener("click", () => setMenuOpen(menuPanel.hidden));
    menuPanel.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
  }

  // Pixel scroll rail (desktop fine pointer >= 1024px)
  const rail = document.getElementById("pxbar");
  const fill = document.getElementById("pxbar-fill");
  const head = document.getElementById("pxbar-head");
  const pct = document.getElementById("pxbar-pct");
  if (!rail || !fill || !head || !pct || typeof window.matchMedia !== "function") return;

  const activeQuery = window.matchMedia("(pointer: fine) and (min-width: 1024px)");
  const HEAD = 5;
  let dragging = false;
  const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;

  function render() {
    if (!activeQuery.matches) return;
    const max = maxScroll();
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    const height = rail.clientHeight;
    const center = HEAD / 2 + progress * Math.max(0, height - HEAD);
    fill.style.height = `${center}px`;
    head.style.top = `${center - HEAD / 2}px`;
    pct.style.top = `${center}px`;
    pct.textContent = `${Math.round(progress * 100)}%`;
  }

  function seek(clientY) {
    const max = maxScroll();
    if (max <= 0) return;
    const rect = rail.getBoundingClientRect();
    const travel = Math.max(1, rect.height - HEAD);
    const ratio = Math.min(1, Math.max(0, (clientY - rect.top - HEAD / 2) / travel));
    window.scrollTo({ top: ratio * max, behavior: "auto" });
  }

  function sync() {
    document.documentElement.classList.toggle("pxbar-on", activeQuery.matches);
    if (activeQuery.matches) render();
  }

  rail.addEventListener("pointerdown", (event) => {
    if (!activeQuery.matches) return;
    dragging = true;
    rail.classList.add("is-drag");
    rail.setPointerCapture(event.pointerId);
    seek(event.clientY);
  });

  rail.addEventListener("pointermove", (event) => {
    if (dragging) seek(event.clientY);
  });

  const stopDrag = (event) => {
    dragging = false;
    rail.classList.remove("is-drag");
    if (rail.hasPointerCapture(event.pointerId)) rail.releasePointerCapture(event.pointerId);
  };

  rail.addEventListener("pointerup", stopDrag);
  rail.addEventListener("pointercancel", stopDrag);
  window.addEventListener("scroll", render, { passive: true });
  window.addEventListener("resize", render);
  if (typeof activeQuery.addEventListener === "function") {
    activeQuery.addEventListener("change", sync);
  }
  sync();
}
