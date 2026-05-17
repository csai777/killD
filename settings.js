/**
 * KillD — Settings Page
 */

const durationPresetsEl = document.getElementById("durationPresets");
const selectedDurationLabel = document.getElementById("selectedDurationLabel");
const themeToggle = document.getElementById("themeToggle");
const notifToggle = document.getElementById("notifToggle");
const notifDesc = document.getElementById("notifDesc");
const soundToggle = document.getElementById("soundToggle");

let settings = KillDSettings.load();

// --- UI helpers ---
function setToggle(btn, isOn) {
  btn.classList.toggle("toggle--on", isOn);
  btn.setAttribute("aria-checked", isOn ? "true" : "false");
}

function updateDurationLabel(presetId) {
  const preset = KillDSettings.getPreset(presetId);
  selectedDurationLabel.textContent =
    "Selected: " + preset.minutes + " min " + preset.label;
}

function selectDuration(presetId) {
  settings.preset = presetId;
  const preset = KillDSettings.getPreset(presetId);
  settings.customMinutes = preset.minutes;
  KillDSettings.save(settings);

  durationPresetsEl.querySelectorAll(".duration-btn").forEach((btn) => {
    btn.classList.toggle("duration-btn--active", btn.dataset.preset === presetId);
  });

  updateDurationLabel(presetId);
}

// --- Theme ---
function applyTheme(theme) {
  settings.theme = theme;
  KillDSettings.applyTheme(theme);
  KillDSettings.save(settings);
  setToggle(themeToggle, theme === "dark");
}

function toggleTheme() {
  const next = settings.theme === "dark" ? "light" : "dark";
  applyTheme(next);
}

// --- Notifications ---
function updateNotifDesc() {
  if (!("Notification" in window)) {
    notifDesc.textContent = "Not supported in this browser";
    notifToggle.disabled = true;
    return;
  }
  if (Notification.permission === "denied") {
    notifDesc.textContent = "Blocked — enable in browser settings";
  } else if (settings.notifications) {
    notifDesc.textContent = "Alerts when sessions complete";
  } else {
    notifDesc.textContent = "Session complete alerts";
  }
}

async function toggleNotifications() {
  if (!("Notification" in window)) return;

  if (!settings.notifications) {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      settings.notifications = false;
      setToggle(notifToggle, false);
      updateNotifDesc();
      return;
    }
    settings.notifications = true;
  } else {
    settings.notifications = false;
  }

  KillDSettings.save(settings);
  setToggle(notifToggle, settings.notifications);
  updateNotifDesc();
}

// --- Sound ---
function toggleSound() {
  settings.soundEnabled = !settings.soundEnabled;
  KillDSettings.save(settings);
  setToggle(soundToggle, settings.soundEnabled);
}

// --- Init ---
function init() {
  KillDSettings.applyTheme(settings.theme);

  selectDuration(settings.preset);

  setToggle(themeToggle, settings.theme === "dark");
  setToggle(notifToggle, settings.notifications);
  setToggle(soundToggle, settings.soundEnabled);
  updateNotifDesc();

  durationPresetsEl.querySelectorAll(".duration-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectDuration(btn.dataset.preset);
    });
  });

  themeToggle.addEventListener("click", toggleTheme);
  notifToggle.addEventListener("click", toggleNotifications);
  soundToggle.addEventListener("click", toggleSound);
}

init();
