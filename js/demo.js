import { DEMO_DATA } from "./data/demo-data.js?v=20261223-2";
import { SPRITE_LABELS } from "./sprite-renderer.js?v=20261223-2";

const VALID_TIMELINE_KINDS = new Set(["fixed", "logged", "proposed", "warn"]);
const VALID_CHIP_KINDS = new Set(["action", "warn"]);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeKind(kind, allowlist, fallback = "") {
  return allowlist.has(kind) ? kind : fallback;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function triggerUpdateFeedback(elements) {
  if (prefersReducedMotion()) return;
  elements.forEach((el) => {
    if (!el) return;
    el.classList.remove("is-updated");
    // Force reflow so subsequent preset changes replay the subtle fade
    void el.offsetWidth;
    el.classList.add("is-updated");
  });
}

function renderRailBlocksHtml(railBlocks) {
  return railBlocks
    .map((block) => {
      const kind = sanitizeKind(block.kind, VALID_TIMELINE_KINDS, "logged");
      return `
      <div class="rail-block ${kind}">
        <span class="rail-block-time mono">${escapeHtml(block.time)}</span>
        <span>${escapeHtml(block.text)}</span>
      </div>
    `;
    })
    .join("");
}

function renderIpadPanelHtml(ipad) {
  const headersHtml = ipad.headers
    .map((header) => `<th scope="col">${escapeHtml(header)}</th>`)
    .join("");

  const rowsHtml = ipad.rows
    .map((row) => {
      const chipKind = sanitizeKind(row.badge.kind, VALID_CHIP_KINDS);
      const badgeClass = chipKind ? `status-chip ${chipKind}` : "status-chip";
      const rowClasses = [];
      if (row.selected) {
        rowClasses.push("is-selected");
        if (ipad.isWarn) rowClasses.push("is-warn");
      }
      const trAttr = rowClasses.length ? ` class="${rowClasses.join(" ")}"` : "";
      const syncBadgeHtml = row.selected
        ? `<span class="sync-badge${ipad.isWarn ? " warn" : ""}">iPhone同期中</span>`
        : "";

      return `<tr${trAttr}>
        <td><div class="ipad-row-entity"><span>${escapeHtml(row.cells[0])}</span>${syncBadgeHtml}</div></td>
        <td>${escapeHtml(row.cells[1])}</td>
        <td class="mono">${escapeHtml(row.cells[2])}</td>
        <td><span class="${badgeClass}">${escapeHtml(row.badge.text)}</span></td>
      </tr>`;
    })
    .join("");

  return `
    <div class="ipad-frame" aria-label="iPad管理画面イメージ">
      <div class="ipad-topbar">
        <span class="ipad-path mono">${escapeHtml(ipad.path)}</span>
        <span class="mono">${escapeHtml(ipad.clock)} 同期中</span>
      </div>
      <div class="ipad-alert-strip ${ipad.isWarn ? "warn" : ""}">
        <strong>${escapeHtml(ipad.bannerTitle)}</strong>
        <span>${escapeHtml(ipad.bannerText)}</span>
      </div>
      <div class="ipad-table-wrap">
        <table class="ipad-table">
          <thead>
            <tr>${headersHtml}</tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      <div class="day-rail-wrap">
        <div class="day-rail-head">
          <span>${escapeHtml(ipad.railTitle)}</span>
          <span class="mono">${escapeHtml(ipad.clock)}</span>
        </div>
        <div class="day-rail">${renderRailBlocksHtml(ipad.railBlocks)}</div>
      </div>
    </div>
  `;
}

function renderPersonalPanelHtml(preset) {
  const ctx = preset.personalContext;
  const kvHtml = ctx.kv
    .map(
      ([key, val]) => `
      <div class="context-kv-row">
        <div class="context-kv-key">${escapeHtml(key)}</div>
        <div>${escapeHtml(val)}</div>
      </div>
    `
    )
    .join("");

  return `
    <div class="personal-context-panel">
      <h3 class="context-panel-title">${escapeHtml(ctx.title)}</h3>
      <p class="context-panel-sub">${escapeHtml(ctx.sub)}</p>
      <div class="context-kv">${kvHtml}</div>
      <div class="day-rail-wrap">
        <div class="day-rail-head">
          <span>1日の時間軸（抜粋）</span>
          <span class="mono">${escapeHtml(preset.timeLabel)}</span>
        </div>
        <div class="day-rail">${renderRailBlocksHtml(ctx.railBlocks)}</div>
      </div>
    </div>
  `;
}

/**
 * Enable WAI-ARIA horizontal tablist keyboard navigation (ArrowLeft/Right/Home/End).
 */
function bindTablistKeyboard(tabs, onActivate) {
  const tabList = Array.from(tabs);
  tabList.forEach((tab, idx) => {
    tab.addEventListener("keydown", (event) => {
      let nextIdx = null;
      if (event.key === "ArrowRight") {
        nextIdx = (idx + 1) % tabList.length;
      } else if (event.key === "ArrowLeft") {
        nextIdx = (idx - 1 + tabList.length) % tabList.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = tabList.length - 1;
      }
      if (nextIdx === null) return;
      event.preventDefault();
      const targetTab = tabList[nextIdx];
      onActivate(targetTab);
      if (typeof targetTab.focus === "function") {
        targetTab.focus();
      }
    });
  });
}

/**
 * Initialize the interactive domain & time-preset demo controller.
 */
export function createDemoController({ onPresetChange } = {}) {
  const domainTabs = document.querySelectorAll(".domain-tab");
  const timeButtonsEl = document.getElementById("time-buttons");
  const demoStage = document.getElementById("demo-stage");
  const rightSlot = document.getElementById("demo-left-slot");
  const mobileSwitch = document.getElementById("mobile-device-switch");
  const mobBtnPhone = document.getElementById("mob-btn-phone");
  const mobBtnIpad = document.getElementById("mob-btn-ipad");

  const phoneClock = document.getElementById("phone-clock");
  const phoneDot = document.getElementById("phone-dot");
  const phoneRole = document.getElementById("phone-role");
  const phoneNotifBox = document.getElementById("phone-notif-box");
  const phoneKicker = document.getElementById("phone-kicker");
  const phoneTitle = document.getElementById("phone-title");
  const phoneReason = document.getElementById("phone-reason");
  const phoneTlLabel = document.getElementById("phone-tl-label");
  const phoneTimeline = document.getElementById("phone-timeline");
  const demoSprite = document.getElementById("demo-sprite");

  const requiredElements = [
    timeButtonsEl,
    demoStage,
    rightSlot,
    mobileSwitch,
    mobBtnPhone,
    mobBtnIpad,
    phoneClock,
    phoneDot,
    phoneRole,
    phoneNotifBox,
    phoneKicker,
    phoneTitle,
    phoneReason,
    phoneTlLabel,
    phoneTimeline,
  ];

  if (!domainTabs.length || requiredElements.some((el) => !el)) {
    return null;
  }

  let currentDomain = "logistics";
  let currentPresetIdx = 0;
  let renderedButtonsDomain = null;
  let timeButtons = [];

  function getCurrentPreset() {
    const domainObj = DEMO_DATA[currentDomain];
    if (!domainObj || !domainObj.presets.length) return null;
    const clampedIdx = Math.min(Math.max(currentPresetIdx, 0), domainObj.presets.length - 1);
    return domainObj.presets[clampedIdx];
  }

  function setMobileView(view) {
    demoStage.dataset.mobileView = view;
    const isPhone = view === "phone";
    mobBtnPhone.classList.toggle("active", isPhone);
    mobBtnIpad.classList.toggle("active", !isPhone);
    mobBtnPhone.setAttribute("aria-pressed", String(isPhone));
    mobBtnIpad.setAttribute("aria-pressed", String(!isPhone));
  }

  function syncTimeButtons(domainObj) {
    // Rebuild button DOM only when domain changes to preserve keyboard focus on click/Enter
    if (renderedButtonsDomain !== currentDomain) {
      timeButtonsEl.textContent = "";
      timeButtons = domainObj.presets.map((preset, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "time-btn" + (preset.isWarn ? " is-warn" : "");

        const timeSpan = document.createElement("span");
        timeSpan.className = "mono";
        timeSpan.textContent = preset.timeLabel;

        const descSpan = document.createElement("span");
        descSpan.textContent = preset.descLabel;

        btn.append(timeSpan, descSpan);
        btn.addEventListener("click", () => {
          if (idx === currentPresetIdx) return;
          currentPresetIdx = idx;
          render({ animate: true });
        });
        timeButtonsEl.appendChild(btn);
        return btn;
      });
      renderedButtonsDomain = currentDomain;
    }

    timeButtons.forEach((btn, idx) => {
      const isActive = idx === currentPresetIdx;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function renderPhone(domainObj, preset) {
    phoneClock.textContent = preset.timeLabel;
    phoneRole.textContent = domainObj.phoneRole;
    phoneDot.classList.toggle("warn", preset.isWarn);
    phoneNotifBox.classList.toggle("warn", preset.isWarn);
    phoneKicker.textContent = preset.kicker;
    phoneTitle.textContent = preset.title;
    phoneReason.textContent = preset.reason;
    phoneTlLabel.textContent = domainObj.phoneTimelineLabel;
    if (demoSprite) {
      const spriteLabel = SPRITE_LABELS[preset.sprite] || "状態のドット絵アイコン";
      demoSprite.setAttribute("aria-label", spriteLabel);
      demoSprite.textContent = spriteLabel;
    }
    phoneTimeline.innerHTML = preset.timeline
      .map((item) => {
        const kind = sanitizeKind(item.kind, VALID_TIMELINE_KINDS, "logged");
        return `
        <div class="tl-item ${kind}">
          <span class="tl-time mono">${escapeHtml(item.time)}</span>
          <span>${escapeHtml(item.text)}</span>
        </div>
      `;
      })
      .join("");
  }

  function render({ animate = false } = {}) {
    const domainObj = DEMO_DATA[currentDomain];
    const preset = getCurrentPreset();
    if (!domainObj || !preset) return;

    domainTabs.forEach((tab) => {
      const active = tab.dataset.domain === currentDomain;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.setAttribute("tabindex", active ? "0" : "-1");
      if (active && tab.id) {
        demoStage.setAttribute("aria-labelledby", tab.id);
      }
    });

    mobileSwitch.classList.toggle("hidden", !domainObj.hasIpad);
    if (!domainObj.hasIpad) {
      demoStage.dataset.mobileView = "all";
    } else if (demoStage.dataset.mobileView === "all") {
      setMobileView("phone");
    }

    syncTimeButtons(domainObj);
    renderPhone(domainObj, preset);
    rightSlot.innerHTML = domainObj.hasIpad
      ? renderIpadPanelHtml(preset.ipad)
      : renderPersonalPanelHtml(preset);

    if (animate) {
      triggerUpdateFeedback([
        phoneNotifBox,
        phoneTimeline,
        rightSlot.querySelector(".ipad-alert-strip"),
        rightSlot.querySelector(".day-rail"),
      ]);
    }

    if (typeof onPresetChange === "function") {
      onPresetChange(preset);
    }
  }

  function selectDomain(nextDomain) {
    if (!DEMO_DATA[nextDomain] || nextDomain === currentDomain) return;
    currentDomain = nextDomain;
    currentPresetIdx = 0;
    render({ animate: true });
  }

  domainTabs.forEach((tab) => {
    tab.addEventListener("click", () => selectDomain(tab.dataset.domain));
  });
  bindTablistKeyboard(domainTabs, (tab) => selectDomain(tab.dataset.domain));

  mobBtnPhone.addEventListener("click", () => {
    if (demoStage.dataset.mobileView === "phone") return;
    setMobileView("phone");
  });
  mobBtnIpad.addEventListener("click", () => {
    if (demoStage.dataset.mobileView === "ipad") return;
    setMobileView("ipad");
  });

  render({ animate: false });

  return { getCurrentPreset };
}
