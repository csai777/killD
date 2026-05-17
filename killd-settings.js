/**
 * KillD — Shared settings (used by Dashboard + Settings page)
 * Saves to localStorage so both pages stay in sync.
 */

const KillDSettings = {
  defaults: {
    preset: "deep",
    customMinutes: 25,
    soundEnabled: true,
    notifications: false,
    theme: "dark",
  },

  presets: {
    deep: { id: "deep", label: "Deep Work", minutes: 25, seconds: 1500, modeTag: "25 MIN DEEP WORK" },
    study: { id: "study", label: "Study Sprint", minutes: 15, seconds: 900, modeTag: "15 MIN STUDY SPRINT" },
    quick: { id: "quick", label: "Quick Focus", minutes: 5, seconds: 300, modeTag: "5 MIN QUICK FOCUS" },
  },

  load() {
    const saved = localStorage.getItem("killd-settings");
    let data = saved ? { ...this.defaults, ...JSON.parse(saved) } : { ...this.defaults };

    // Migrate old keys
    if (localStorage.getItem("killd-preset")) {
      data.preset = localStorage.getItem("killd-preset");
    }
    if (localStorage.getItem("killd-sound") !== null) {
      data.soundEnabled = localStorage.getItem("killd-sound") === "true";
    }

    return data;
  },

  save(data) {
    localStorage.setItem("killd-settings", JSON.stringify(data));
    localStorage.setItem("killd-preset", data.preset);
    localStorage.setItem("killd-sound", String(data.soundEnabled));
  },

  applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
  },

  getPreset(presetId) {
    return this.presets[presetId] || this.presets.deep;
  },
};
