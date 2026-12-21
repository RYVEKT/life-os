import { DEMO_DATA } from "./data/demo-data.js";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderRailBlocksHtml(railBlocks) {
  return railBlocks
    .map(
      (block) => `
      <div class="rail-block ${escapeHtml(block.kind)}">
        <span class="rail-block-time mono">${escapeHtml(block.time)}</span>
        <span>${escapeHtml(block.text)}</span>
      </div>
    `
    )
    .join("");
}

function renderIpadPanelHtml(ipad) {
  const headersHtml = ipad.headers
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join("");

  const rowsHtml = ipad.rows
    .map((row) => {
      const badge = row[3];
      const badgeClass = badge.kind
        ? `status-chip ${escapeHtml(badge.kind)}`
        : "status-chip";
      return `<tr>
        <td>${escapeHtml(row[0])}</td>
        <td>${escapeHtml(row[1])}</td>
        <td class="mono">${escapeHtml(row[2])}</td>
        <td><span class="${badgeClass}">${escapeHtml(badge.text)}</span></td>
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
 * Initialize the interactive domain & time-preset demo controller.
 */
export function createDemoController({ onPresetChange }) {
  const domainTabs = document.querySelectorAll(".domain-tab");
  const timeButtonsEl = document.getElementById("time-buttons");
  const demoStage = document.getElementById("demo-stage");
  const leftSlot = document.getElementById("demo-left-slot");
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

  let currentDomain = "logistics";
  let currentPresetIdx = 0;

  function getCurrentPreset() {
    return DEMO_DATA[currentDomain].presets[currentPresetIdx];
  }

  function setMobileView(view) {
    demoStage.dataset.mobileView = view;
    const isPhone = view === "phone";
    mobBtnPhone.classList.toggle("active", isPhone);
    mobBtnIpad.classList.toggle("active", !isPhone);
    mobBtnPhone.setAttribute("aria-selected", String(isPhone));
    mobBtnIpad.setAttribute("aria-selected", String(!isPhone));
  }

  function renderTimeButtons(domainObj) {
    timeButtonsEl.textContent = "";
    domainObj.presets.forEach((preset, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "time-btn" +
        (idx === currentPresetIdx ? " active" : "") +
        (preset.isWarn ? " is-warn" : "");
      btn.setAttribute("aria-pressed", String(idx === currentPresetIdx));

      const timeSpan = document.createElement("span");
      timeSpan.className = "mono";
      timeSpan.textContent = preset.timeLabel;

      const descSpan = document.createElement("span");
      descSpan.textContent = preset.descLabel;

      btn.append(timeSpan, descSpan);
      btn.addEventListener("click", () => {
        currentPresetIdx = idx;
        render();
      });
      timeButtonsEl.appendChild(btn);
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
    phoneTimeline.innerHTML = preset.timeline
      .map(
        (item) => `
        <div class="tl-item ${escapeHtml(item.kind)}">
          <span class="tl-time mono">${escapeHtml(item.time)}</span>
          <span>${escapeHtml(item.text)}</span>
        </div>
      `
      )
      .join("");
  }

  function render() {
    const domainObj = DEMO_DATA[currentDomain];
    const preset = domainObj.presets[currentPresetIdx];

    domainTabs.forEach((tab) => {
      const active = tab.dataset.domain === currentDomain;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    demoStage.classList.toggle("single-phone", !domainObj.hasIpad);
    mobileSwitch.classList.toggle("hidden", !domainObj.hasIpad);
    if (!domainObj.hasIpad) {
      demoStage.dataset.mobileView = "all";
    } else if (demoStage.dataset.mobileView === "all") {
      setMobileView("phone");
    }

    renderTimeButtons(domainObj);
    renderPhone(domainObj, preset);
    leftSlot.innerHTML = domainObj.hasIpad
      ? renderIpadPanelHtml(preset.ipad)
      : renderPersonalPanelHtml(preset);

    onPresetChange(preset);
  }

  domainTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const nextDomain = tab.dataset.domain;
      if (!DEMO_DATA[nextDomain]) return;
      currentDomain = nextDomain;
      currentPresetIdx = 0;
      render();
    });
  });

  mobBtnPhone.addEventListener("click", () => setMobileView("phone"));
  mobBtnIpad.addEventListener("click", () => setMobileView("ipad"));

  render();

  return { getCurrentPreset };
}
