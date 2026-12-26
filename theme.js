/* SAMBATH AI MUSIC — Appearance preferences */
(() => {
  "use strict";
  const MODE_KEY = "sambath-theme-mode";
  const START_KEY = "sambath-theme-day-start";
  const END_KEY = "sambath-theme-night-start";
  const root = document.documentElement;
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
  function applyTheme() {
    const mode = read(MODE_KEY, "system");
    const theme = mode === "light" || mode === "dark" ? mode :
      mode === "schedule" ? scheduledTheme() :
      (media && media.matches ? "dark" : "light");
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f2ec" : "#171522");
  }
  function ensureControls() {
    const card = document.getElementById("accountSecurityCard");
    if (!card || document.getElementById("sambathAppearanceControls")) return;
    const section = document.createElement("section");
    section.id = "sambathAppearanceControls";
    section.className = "sambath-appearance-controls";
    section.innerHTML = '<h4>🎨 Appearance · រូបរាងកម្មវិធី</h4>' +
      '<p class="note">ជ្រើសរើសពណ៌កម្មវិធីតាមពេលវេលា ឬតាមការកំណត់ទូរស័ព្ទ។</p>' +
      '<label for="sambathThemeMode">Theme mode</label>' +
      '<select id="sambathThemeMode" aria-label="Choose app theme">' +
      '<option value="system">Automatic · Follow phone</option>' +
      '<option value="light">Light Mode · ពេលថ្ងៃ</option>' +
      '<option value="dark">Dark Mode · ពេលយប់</option>' +
      '<option value="schedule">Scheduled · តាមម៉ោង</option></select>' +
      '<div id="sambathThemeSchedule" class="sambath-theme-schedule" hidden>' +
      '<label for="sambathDayStart">Light Mode starts</label><input id="sambathDayStart" type="time" value="06:00">' +
      '<label for="sambathNightStart">Dark Mode starts</label><input id="sambathNightStart" type="time" value="18:00">' +
      '</div><p id="sambathThemeStatus" class="note" role="status" aria-live="polite"></p>';
    const heading = card.querySelector("h3");
    if (heading && heading.nextSibling) card.insertBefore(section, heading.nextSibling);
    else card.prepend(section);
    const mode = section.querySelector("#sambathThemeMode");
    const schedule = section.querySelector("#sambathThemeSchedule");
    const day = section.querySelector("#sambathDayStart");
    const night = section.querySelector("#sambathNightStart");
    const status = section.querySelector("#sambathThemeStatus");
    mode.value = read(MODE_KEY, "system");
    day.value = validTime(read(START_KEY, "06:00"), "06:00");
    night.value = validTime(read(END_KEY, "18:00"), "18:00");
    const update = () => {
      write(MODE_KEY, mode.value);
      write(START_KEY, day.value || "06:00");
      write(END_KEY, night.value || "18:00");
      schedule.hidden = mode.value !== "schedule";
      applyTheme();
      status.textContent = mode.value === "system" ? "Theme follows your phone settings." :
        mode.value === "schedule" ? "Light and Dark modes switch using your selected local times." :
        mode.value === "light" ? "Light Mode is active." : "Dark Mode is active.";
    };
    mode.addEventListener("change", update);
    day.addEventListener("change", update);
    night.addEventListener("change", update);
    update();
  }
  applyTheme();
  window.setInterval(() => { if (read(MODE_KEY, "system") === "schedule") applyTheme(); }, 60000);
  if (media) {
    const onChange = () => { if (read(MODE_KEY, "system") === "system") applyTheme(); };
    if (media.addEventListener) media.addEventListener("change", onChange);
    else if (media.addListener) media.addListener(onChange);
  }
  document.addEventListener("DOMContentLoaded", ensureControls);
  window.addEventListener("pageshow", () => { applyTheme(); ensureControls(); });
})();
