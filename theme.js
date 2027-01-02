/* SAMBATH AI MUSIC — Day / Night appearance preferences */
(() => {
  "use strict";
  const MODE_KEY = "sambath-theme-mode";
  const START_KEY = "sambath-theme-day-start";
  const END_KEY = "sambath-theme-night-start";
  const root = document.documentElement;
  const chatStyleId = "sambath-ai-chat-open-avatar-v1";
  if (!document.getElementById(chatStyleId)) {
    const chatStyle = document.createElement("link");
    chatStyle.id = chatStyleId;
    chatStyle.rel = "stylesheet";
    chatStyle.href = "./ai-chat-open-avatar.css";
    document.head.appendChild(chatStyle);
  }
  const coverStyleId = "sambath-song-cover-preview-parity-v1";
  if (!document.getElementById(coverStyleId)) {
    const coverStyle = document.createElement("link");
    coverStyle.id = coverStyleId;
    coverStyle.rel = "stylesheet";
    coverStyle.href = "./song-cover-preview-parity.css";
    document.head.appendChild(coverStyle);
  }
  const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch (_) { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) {} };
  const validTime = (value, fallback) => /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value) ? value : fallback;
  const minutes = value => { const [h,m] = value.split(":").map(Number); return h * 60 + m; };
  function scheduledTheme() {
    const start = minutes(validTime(read(START_KEY, "06:00"), "06:00"));
    const night = minutes(validTime(read(END_KEY, "18:00"), "18:00"));
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const isDay = start < night ? current >= start && current < night : current >= start || current < night;
    return start === night ? "dark" : (isDay ? "light" : "dark");
  }
  function currentMode() { return read(MODE_KEY, "dark"); }
  function applyTheme() {
    const mode = currentMode();
    const theme = mode === "light" || mode === "dark" ? mode :
      mode === "system" ? (media && media.matches ? "dark" : "light") : scheduledTheme();
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    // Keep Android's native status bar synchronized with Day/Night mode.
    // This bridge exists only inside the trusted Android WebView; browsers ignore it.
    try {
      if (window.SambathNativeTheme && typeof window.SambathNativeTheme.setTheme === "function") {
        window.SambathNativeTheme.setTheme(theme);
      }
    } catch (_) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f2ec" : "#100d19");
    updateQuickButton(theme, mode);
  }
  function updateQuickButton(theme, mode) {
    const button = document.getElementById("sambathThemeQuick");
    if (!button) return;
    const label = mode === "light" ? "Day Mode" : mode === "dark" ? "Night Mode" : mode === "system" ? "Auto · Phone" : "Auto · Schedule";
    button.textContent = theme === "light" ? "☀️" : "🌙";
    button.setAttribute("aria-label", "Theme: " + label + ". Tap to change.");
    button.title = label + " — tap to change";
    button.dataset.mode = mode;
  }
  function cycleMode() {
    const modes = ["schedule", "light", "dark"];
    const current = currentMode();
    const next = modes[(modes.indexOf(current) + 1) % modes.length];
    write(MODE_KEY, next);
    applyTheme();
    const status = document.getElementById("sambathThemeStatus");
    if (status) status.textContent = next === "schedule" ? "Auto: Day 06:00–18:00, Night 18:00–06:00." : next === "light" ? "Day Mode is active." : "Night Mode is active.";
    const select = document.getElementById("sambathThemeMode");
    if (select) select.value = next;
    const schedule = document.getElementById("sambathThemeSchedule");
    if (schedule) schedule.hidden = next !== "schedule";
  }
  function ensureQuickButton() {
    const lang = document.querySelector(".nav .lang");
    if (!lang || document.getElementById("sambathThemeQuick")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.id = "sambathThemeQuick";
    button.className = "sambath-theme-quick";
    button.addEventListener("click", cycleMode);
    button.setAttribute("aria-label", "Change app theme");
    lang.appendChild(button);
    updateQuickButton(root.dataset.theme || "dark", currentMode());
  }
  function ensureControls() {
    ensureQuickButton();
    const card = document.getElementById("accountSecurityCard");
    if (!card || document.getElementById("sambathAppearanceControls")) return;
    const section = document.createElement("section");
    section.id = "sambathAppearanceControls";
    section.className = "sambath-appearance-controls";
    section.innerHTML = '<h4>🎨 Appearance · រូបរាងកម្មវិធី</h4>' +
      '<p class="note">ជ្រើសរើស Auto, Day ឬ Night Mode។ Auto ប្ដូរតាមម៉ោងក្នុងទូរស័ព្ទ។</p>' +
      '<label for="sambathThemeMode">Theme mode</label>' +
      '<select id="sambathThemeMode" aria-label="Choose app theme">' +
      '<option value="schedule">Auto · តាមម៉ោង (06:00–18:00)</option>' +
      '<option value="light">Day Mode · ពេលថ្ងៃ</option>' +
      '<option value="dark">Night Mode · ពេលយប់</option>' +
      '<option value="system">Follow phone setting · តាមទូរស័ព្ទ</option></select>' +
      '<div id="sambathThemeSchedule" class="sambath-theme-schedule" hidden>' +
      '<label for="sambathDayStart">Day Mode starts</label><input id="sambathDayStart" type="time" value="06:00">' +
      '<label for="sambathNightStart">Night Mode starts</label><input id="sambathNightStart" type="time" value="18:00">' +
      '</div><p id="sambathThemeStatus" class="note" role="status" aria-live="polite"></p>';
    const heading = card.querySelector("h3");
    if (heading && heading.nextSibling) card.insertBefore(section, heading.nextSibling);
    else card.prepend(section);
    const mode = section.querySelector("#sambathThemeMode");
    const schedule = section.querySelector("#sambathThemeSchedule");
    const day = section.querySelector("#sambathDayStart");
    const night = section.querySelector("#sambathNightStart");
    const status = section.querySelector("#sambathThemeStatus");
    mode.value = currentMode();
    day.value = validTime(read(START_KEY, "06:00"), "06:00");
    night.value = validTime(read(END_KEY, "18:00"), "18:00");
    const update = () => {
      write(MODE_KEY, mode.value);
      write(START_KEY, day.value || "06:00");
      write(END_KEY, night.value || "18:00");
      schedule.hidden = mode.value !== "schedule";
      applyTheme();
      status.textContent = mode.value === "system" ? "Theme follows your phone settings." :
        mode.value === "schedule" ? "Auto: Day and Night switch using your selected local times." :
        mode.value === "light" ? "Day Mode is active." : "Night Mode is active.";
    };
    mode.addEventListener("change", update);
    day.addEventListener("change", update);
    night.addEventListener("change", update);
    update();
  }
  applyTheme();
  window.setInterval(() => { if (currentMode() === "schedule") applyTheme(); }, 60000);
  if (media) {
    const onChange = () => { if (currentMode() === "system") applyTheme(); };
    if (media.addEventListener) media.addEventListener("change", onChange);
    else if (media.addListener) media.addListener(onChange);
  }
  document.addEventListener("DOMContentLoaded", ensureControls);
  window.addEventListener("pageshow", () => { applyTheme(); ensureControls(); });
})();

/* Load the isolated Preview parity layer after the base theme without changing app behavior. */
(() => {
  "use strict";
  const id = "sambath-preview-parity-styles";
  function loadPreviewParityStyles() {
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "./preview-parity.css";
    document.head.appendChild(link);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadPreviewParityStyles, { once: true });
  } else {
    loadPreviewParityStyles();
  }
})();
