/**
 * モバイルメニュートグル。
 */
export function initChromeControls() {
  const menuBtn = document.getElementById("btn-mobile-menu");
  const menuPanel = document.getElementById("mobile-menu-panel");
  const line1 = document.getElementById("menu-line-1");
  const line2 = document.getElementById("menu-line-2");

  if (!menuBtn || !menuPanel || !line1 || !line2) return;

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
