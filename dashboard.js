/**
 * KillD — Focus Dashboard (Enhanced)
 * Countdown timer, sounds, popup, quotes per session.
 */

// --- Settings ---
const CIRCLE_LENGTH = 553;

let sessionDuration = 25 * 60;
let urgentThreshold = 60;

// --- Motivational quotes ---
const quotes = [
  { text: "Kill your distractions. Unlock deep focus.", author: "KillD" },
  { text: "The successful warrior is the average person, with laser-like focus.", author: "Bruce Lee" },
  { text: "Where focus goes, energy flows.", author: "Tony Robbins" },
  { text: "Starve your distractions. Feed your focus.", author: "Unknown" },
  { text: "Deep work is the superpower of the 21st century.", author: "Cal Newport" },
  { text: "One focused hour beats ten scattered ones.", author: "KillD" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "You don't need more time. You need less distraction.", author: "KillD" },
  { text: "Focus is a matter of deciding what things you're not going to do.", author: "John Carmack" },
  { text: "The art of being wise is knowing what to overlook.", author: "William James" },
];

// --- DOM elements ---
const app = document.getElementById("app");
const timerDisplay = document.getElementById("timerDisplay");
const timerDigits = document.getElementById("timerDigits");
const timerStatus = document.getElementById("timerStatus");
const timerProgress = document.getElementById("timerProgress");
const liveBadge = document.getElementById("liveBadge");
const streakDays = document.getElementById("streakDays");
const longestStreakEl = document.getElementById("longestStreak");
const streakStatus = document.getElementById("streakStatus");
const streakTodayPill = document.getElementById("streakTodayPill");
const streakBarFill = document.getElementById("streakBarFill");
const streakLabel = document.getElementById("streakLabel");
const streakMilestone = document.getElementById("streakMilestone");
const badgeGrid = document.getElementById("badgeGrid");
const badgesUnlocked = document.getElementById("badgesUnlocked");
const sessionBarFill = document.getElementById("sessionBarFill");
const sessionPercent = document.getElementById("sessionPercent");
const distractionCount = document.getElementById("distractionCount");
const quoteText = document.getElementById("quoteText");
const quoteAuthor = document.getElementById("quoteAuthor");
const quoteSessionTag = document.getElementById("quoteSessionTag");
const customMinutesInput = document.getElementById("customMinutes");
const btnApplyDuration = document.getElementById("btnApplyDuration");
const btnStartSession = document.getElementById("btnStartSession");
const btnStartLabel = document.getElementById("btnStartLabel");
const btnPause = document.getElementById("btnPause");
const btnReset = document.getElementById("btnReset");
const completionModalCard = document.getElementById("completionModalCard");
const btnDistraction = document.getElementById("btnDistraction");
const completionModal = document.getElementById("completionModal");
const modalClose = document.getElementById("modalClose");
const modalTime = document.getElementById("modalTime");
const modalDistractions = document.getElementById("modalDistractions");
const modalStreak = document.getElementById("modalStreak");
const modalQuote = document.getElementById("modalQuote");
const modalSubtitle = document.getElementById("modalSubtitle");
const timerModeLabel = document.getElementById("timerModeLabel");

// --- State ---
let remainingSeconds = sessionDuration;
let distractions = 0;
let timerInterval = null;
let isRunning = false;
let isPaused = false;
let sessionActive = false;
let quoteIndex = 0;
let lastQuoteIndex = -1;
let sessionQuote = null;
let settings = typeof KillDSettings !== "undefined" ? KillDSettings.load() : { soundEnabled: true, notifications: false, theme: "dark", preset: "deep" };
let soundEnabled = settings.soundEnabled;

// ============================================
// Futuristic sound effects (Web Audio API)
// ============================================
const Sound = {
  ctx: null,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  },

  now() {
    return this.ctx.currentTime;
  },

  // Core tone — supports pitch sweeps and delayed start
  tone(freq, duration, opts = {}) {
    if (!soundEnabled) return;
    this.init();

    const t = opts.delay ? this.now() + opts.delay : this.now();
    const type = opts.type || "sine";
    const vol = opts.volume ?? 0.1;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(opts.freqEnd, 1), t + duration);
    }

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  },

  // GodMode engage — bass surge + rising sweep + lock-in chimes
  sessionStart() {
    this.tone(55, 0.3, { type: "sawtooth", volume: 0.09, freqEnd: 110 });
    this.tone(180, 0.45, { type: "square", volume: 0.035, freqEnd: 1400, delay: 0.04 });
    this.tone(440, 0.06, { type: "sine", volume: 0.06, delay: 0.15 });
    this.tone(880, 0.1, { type: "sine", volume: 0.11, delay: 0.22 });
    this.tone(1100, 0.12, { type: "sine", volume: 0.13, delay: 0.34 });
    this.tone(1760, 0.18, { type: "triangle", volume: 0.07, delay: 0.46 });
  },

  // Session crushed — impact + victory arpeggio + shimmer tail
  sessionComplete() {
    this.tone(120, 0.22, { type: "sawtooth", volume: 0.1, freqEnd: 50 });
    this.tone(300, 0.15, { type: "square", volume: 0.04, freqEnd: 80, delay: 0.05 });

    const victory = [523, 659, 784, 988, 1175, 1319];
    victory.forEach((freq, i) => {
      this.tone(freq, 0.22, { type: "sine", volume: 0.1, delay: 0.12 + i * 0.09 });
      this.tone(freq * 2, 0.12, { type: "triangle", volume: 0.025, delay: 0.14 + i * 0.09 });
    });

    this.tone(1568, 0.55, { type: "sine", volume: 0.08, delay: 0.72 });
    this.tone(2093, 0.65, { type: "triangle", volume: 0.05, delay: 0.82 });
    this.tone(2637, 0.5, { type: "sine", volume: 0.04, delay: 0.95 });
  },

  // Badge unlocked — crystalline arpeggio + sparkle pings
  streakAchievement() {
    this.tone(988, 0.08, { type: "square", volume: 0.045 });

    const arp = [1175, 1319, 1568, 1760, 1976, 2217, 2637];
    arp.forEach((freq, i) => {
      this.tone(freq, 0.16, { type: "sine", volume: 0.11, delay: 0.04 + i * 0.065 });
    });

    this.tone(3136, 0.4, { type: "triangle", volume: 0.09, delay: 0.55 });
    this.tone(3520, 0.35, { type: "sine", volume: 0.06, delay: 0.62 });

    for (let i = 0; i < 6; i++) {
      this.tone(2400 + i * 180 + Math.random() * 80, 0.05, {
        type: "sine",
        volume: 0.035,
        delay: 0.48 + i * 0.07,
      });
    }
  },

  distraction() {
    this.tone(160, 0.28, { type: "sawtooth", volume: 0.09, freqEnd: 90 });
  },

  urgent() {
    this.tone(520, 0.07, { type: "square", volume: 0.07 });
    this.tone(780, 0.05, { type: "square", volume: 0.05, delay: 0.06 });
  },

  // Simple tone for UI clicks (preset select, etc.)
  play(freq, duration, type = "sine", volume = 0.1) {
    this.tone(freq, duration, { type, volume });
  },
};

// ============================================
// Quotes — new quote every session
// ============================================
function getNextQuote() {
  let next = quoteIndex;
  if (quotes.length > 1) {
    while (next === lastQuoteIndex) {
      next = (next + 1) % quotes.length;
    }
  }
  quoteIndex = (next + 1) % quotes.length;
  lastQuoteIndex = next;
  return quotes[next];
}

function displayQuote(quote, tagText) {
  quoteText.classList.add("fade");
  quoteSessionTag.textContent = tagText || "Session wisdom";

  setTimeout(() => {
    quoteText.textContent = quote.text;
    quoteAuthor.textContent = "— " + quote.author;
    quoteText.classList.remove("fade");
  }, 350);
}

function showSessionQuote(phase) {
  if (!sessionQuote) {
    sessionQuote = getNextQuote();
  }
  const sessionNum = parseInt(localStorage.getItem("killd-sessions") || "0", 10) + 1;
  const tags = {
    start: "Session " + sessionNum + " — focus on",
    end: "Wisdom earned",
    default: "Session wisdom",
  };
  displayQuote(sessionQuote, tags[phase] || tags.default);
}

// ============================================
// Timer & progress
// ============================================
function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

function getUrgentThreshold(seconds) {
  return Math.min(60, Math.max(10, Math.floor(seconds * 0.1)));
}

function updateTimerUI() {
  timerDisplay.textContent = formatTime(remainingSeconds);

  const progress = 1 - remainingSeconds / sessionDuration;
  const offset = CIRCLE_LENGTH * (1 - progress);
  timerProgress.style.strokeDashoffset = offset;

  const percent = Math.round(progress * 100);
  sessionBarFill.style.width = percent + "%";
  sessionPercent.textContent = percent + "%";

  if (remainingSeconds <= urgentThreshold && isRunning) {
    app.classList.add("is-urgent");
  } else {
    app.classList.remove("is-urgent");
  }
}

function tickAnimation() {
  timerDigits.classList.remove("tick");
  void timerDigits.offsetWidth;
  timerDigits.classList.add("tick");
}

function resetTimerDisplay() {
  remainingSeconds = sessionDuration;
  updateTimerUI();
  timerProgress.style.strokeDasharray = CIRCLE_LENGTH;
  timerProgress.style.strokeDashoffset = CIRCLE_LENGTH;
  sessionBarFill.style.width = "0%";
  sessionPercent.textContent = "0%";
  app.classList.remove("is-urgent", "is-paused");
}

function setDurationInputsDisabled(disabled) {
  customMinutesInput.disabled = disabled;
  btnApplyDuration.disabled = disabled;
  document.querySelectorAll(".quick-min").forEach((btn) => {
    btn.disabled = disabled;
  });
}

function applyCustomDuration(silent) {
  if (isRunning || isPaused) return;

  let minutes = parseInt(customMinutesInput.value, 10);
  if (isNaN(minutes) || minutes < 1) minutes = 1;
  if (minutes > 180) minutes = 180;
  customMinutesInput.value = minutes;

  sessionDuration = minutes * 60;
  urgentThreshold = getUrgentThreshold(sessionDuration);
  remainingSeconds = sessionDuration;
  timerModeLabel.textContent = minutes + " MIN GODMODE";

  resetTimerDisplay();
  timerStatus.textContent = "Ready — press START SESSION";

  settings = KillDSettings.load();
  settings.customMinutes = minutes;
  KillDSettings.save(settings);

  if (!silent) {
    Sound.init();
    Sound.play(520, 0.08, "sine", 0.06);
  }
}

function updateTimerControls() {
  const idle = !sessionActive;

  btnStartSession.disabled = isRunning;
  btnPause.disabled = idle || isPaused;
  btnReset.disabled = false;

  btnStartLabel.textContent = isPaused ? "RESUME SESSION" : "START SESSION";
  setDurationInputsDisabled(sessionActive);

  app.classList.toggle("is-paused", isPaused);
  app.classList.toggle("is-active", isRunning);
}

function initTimer() {
  settings = KillDSettings.load();
  const minutes = settings.customMinutes || 25;
  customMinutesInput.value = minutes;
  applyCustomDuration(true);

  btnApplyDuration.addEventListener("click", () => applyCustomDuration(false));
  customMinutesInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") applyCustomDuration(false);
  });

  document.querySelectorAll(".quick-min").forEach((btn) => {
    btn.addEventListener("click", () => {
      customMinutesInput.value = btn.dataset.minutes;
      applyCustomDuration(false);
    });
  });

  btnStartSession.addEventListener("click", () => {
    if (isPaused) resumeSession();
    else if (!isRunning) startSession();
  });
  btnPause.addEventListener("click", pauseSession);
  btnReset.addEventListener("click", resetSession);

  updateTimerControls();
}

function showSessionNotification() {
  settings = KillDSettings.load();
  if (!settings.notifications || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  new Notification("KillD — GodMode Complete", {
    body: "Your focus session is complete. Keep the streak alive.",
  });
}

function applyAppSettings() {
  settings = KillDSettings.load();
  soundEnabled = settings.soundEnabled;
  KillDSettings.applyTheme(settings.theme);
}

// ============================================
// Streak & achievements
// ============================================
const STREAK_MILESTONES = [3, 7, 14, 30];

const ACHIEVEMENTS = [
  { id: "first-focus", name: "First Focus", desc: "1-day streak", icon: "01", test: (d) => d.current >= 1 },
  { id: "on-fire", name: "On Fire", desc: "3-day streak", icon: "03", test: (d) => d.current >= 3 },
  { id: "week-warrior", name: "Week Warrior", desc: "7-day streak", icon: "07", test: (d) => d.current >= 7 },
  { id: "deep-lock", name: "Deep Lock", desc: "14-day streak", icon: "14", test: (d) => d.current >= 14 },
  { id: "godmode", name: "GodMode", desc: "30-day streak", icon: "30", test: (d) => d.current >= 30 },
  { id: "record", name: "Record Breaker", desc: "New personal best", icon: "PB", test: (d) => d.badges.includes("record") },
  { id: "warmup", name: "Warm Up", desc: "5 sessions done", icon: "05", test: (d) => d.totalSessions >= 5 },
  { id: "grinder", name: "Grinder", desc: "25 sessions done", icon: "25", test: (d) => d.totalSessions >= 25 },
];

function getTodayString() {
  return new Date().toISOString().split("T")[0];
}

function getYesterdayString() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

function loadStreakData() {
  const saved = localStorage.getItem("killd-streak-data");
  if (saved) {
    return JSON.parse(saved);
  }

  const current = parseInt(localStorage.getItem("killd-streak") || "0", 10);
  const longest = parseInt(localStorage.getItem("killd-longest-streak") || String(current), 10);
  const data = {
    current,
    longest: Math.max(longest, current),
    lastDate: localStorage.getItem("killd-last-date"),
    totalSessions: parseInt(localStorage.getItem("killd-sessions") || "0", 10),
    badges: JSON.parse(localStorage.getItem("killd-badges") || "[]"),
  };
  saveStreakData(data);
  return data;
}

function saveStreakData(data) {
  localStorage.setItem("killd-streak-data", JSON.stringify(data));
  localStorage.setItem("killd-streak", String(data.current));
  localStorage.setItem("killd-longest-streak", String(data.longest));
  localStorage.setItem("killd-last-date", data.lastDate || "");
  localStorage.setItem("killd-sessions", String(data.totalSessions));
  localStorage.setItem("killd-badges", JSON.stringify(data.badges));
}

function validateStreak(data) {
  const today = getTodayString();
  const yesterday = getYesterdayString();

  if (!data.lastDate) return data;

  if (data.lastDate !== today && data.lastDate !== yesterday && data.current > 0) {
    data.current = 0;
    saveStreakData(data);
  }
  return data;
}

function getNextMilestone(current) {
  for (let i = 0; i < STREAK_MILESTONES.length; i++) {
    if (current < STREAK_MILESTONES[i]) {
      return STREAK_MILESTONES[i];
    }
  }
  return 30;
}

function updateStreakBar(days) {
  const max = 30;
  const percent = Math.min((days / max) * 100, 100);
  streakBarFill.style.width = percent + "%";
  streakLabel.textContent = days + " / " + max + " days";

  const next = getNextMilestone(days);
  const remaining = Math.max(0, next - days);
  streakMilestone.textContent = remaining === 0 ? "Maxed" : next + " days";
}

function renderStreakUI(data) {
  const today = getTodayString();
  const completedToday = data.lastDate === today;

  streakDays.textContent = data.current;
  longestStreakEl.textContent = data.longest;
  updateStreakBar(data.current);

  streakTodayPill.hidden = !completedToday;

  if (completedToday) {
    streakStatus.textContent = data.current > 1 ? "Streak alive — " + data.current + " days" : "Day 1 complete";
  } else if (data.current > 0) {
    streakStatus.textContent = "Focus today to keep streak";
  } else {
    streakStatus.textContent = "Start a session today";
  }

  renderBadges(data);
}

function renderBadges(data) {
  const unlockedCount = ACHIEVEMENTS.filter((a) => data.badges.includes(a.id)).length;
  badgesUnlocked.textContent = unlockedCount + " / " + ACHIEVEMENTS.length;

  badgeGrid.innerHTML = ACHIEVEMENTS.map((badge) => {
    const unlocked = data.badges.includes(badge.id);
    return `
      <article class="badge ${unlocked ? "badge--unlocked" : "badge--locked"}" role="listitem" title="${badge.desc}">
        <span class="badge-icon">${badge.icon}</span>
        <span class="badge-name">${badge.name}</span>
        <span class="badge-desc">${badge.desc}</span>
        ${unlocked ? '<span class="badge-shine" aria-hidden="true"></span>' : '<span class="badge-lock" aria-hidden="true">&#9672;</span>'}
      </article>
    `;
  }).join("");
}

function checkAchievements(data, newRecord, silent) {
  let changed = false;

  ACHIEVEMENTS.forEach((badge) => {
    if (badge.id === "record") return;
    if (!data.badges.includes(badge.id) && badge.test(data)) {
      data.badges.push(badge.id);
      changed = true;
    }
  });

  if (newRecord && !data.badges.includes("record")) {
    data.badges.push("record");
    changed = true;
  }

  if (changed) {
    saveStreakData(data);
    renderBadges(data);
    if (!silent) {
      Sound.init();
      setTimeout(() => Sound.streakAchievement(), 850);
    }
  }
}

function initStreakSystem() {
  let data = loadStreakData();
  data = validateStreak(data);
  checkAchievements(data, false, true);
  renderStreakUI(data);
}

function loadData() {
  initStreakSystem();
}

function saveStreak() {
  const today = getTodayString();
  let data = loadStreakData();

  if (data.lastDate === today) {
    return data.current;
  }

  const yesterday = getYesterdayString();
  const prevLongest = data.longest;

  if (data.lastDate === yesterday) {
    data.current++;
  } else {
    data.current = 1;
  }

  data.lastDate = today;
  const newRecord = prevLongest > 0 && data.current > prevLongest;
  if (data.current > data.longest) {
    data.longest = data.current;
  }

  saveStreakData(data);
  checkAchievements(data, newRecord, false);
  renderStreakUI(data);
  return data.current;
}

function incrementSessionCount() {
  const data = loadStreakData();
  data.totalSessions++;
  saveStreakData(data);
  checkAchievements(data, false, false);
  renderStreakUI(data);
}

// ============================================
// Session flow
// ============================================
function startTimerInterval() {
  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateTimerUI();
    tickAnimation();

    if (remainingSeconds <= urgentThreshold && remainingSeconds > 0) {
      Sound.urgent();
    }

    if (remainingSeconds <= 0) {
      completeSession(true);
    }
  }, 1000);
}

function startSession() {
  if (isRunning || isPaused) return;

  applyCustomDuration(true);

  Sound.init();
  Sound.sessionStart();

  sessionQuote = getNextQuote();
  showSessionQuote("start");

  sessionActive = true;
  isRunning = true;
  isPaused = false;
  remainingSeconds = sessionDuration;
  distractions = 0;
  distractionCount.textContent = "0";
  resetSessionAppUsage();

  liveBadge.innerHTML = '<span class="dash-live-dot"></span> LIVE';
  timerStatus.textContent = "GodMode engaged — stay locked in";

  updateTimerUI();
  tickAnimation();
  updateTimerControls();
  startTimerInterval();
}

function pauseSession() {
  if (!isRunning || isPaused) return;

  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = true;
  timerStatus.textContent = "Paused — tap RESUME SESSION";
  updateTimerControls();
}

function resumeSession() {
  if (!isPaused) return;

  isRunning = true;
  isPaused = false;
  timerStatus.textContent = "GodMode engaged — stay locked in";
  updateTimerControls();
  startTimerInterval();
}

function resetSession() {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = false;
  sessionActive = false;

  liveBadge.innerHTML = '<span class="dash-live-dot"></span> IDLE';
  timerStatus.textContent = "Ready — press START SESSION";

  distractions = 0;
  distractionCount.textContent = "0";
  resetTimerDisplay();
  updateTimerControls();
}

function completeSession(success) {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  isPaused = false;
  sessionActive = false;

  liveBadge.innerHTML = '<span class="dash-live-dot"></span> IDLE';
  updateTimerControls();

  if (success) {
    remainingSeconds = 0;
    updateTimerUI();
    Sound.sessionComplete();
    const streak = saveStreak() || parseInt(streakDays.textContent, 10);
    incrementSessionCount();

    sessionQuote = getNextQuote();
    showSessionQuote("end");

    showCompletionPopup({
      time: formatTime(sessionDuration),
      distractions,
      streak,
      quote: sessionQuote,
      subtitle: distractions === 0 ? "Zero distractions. Pure focus." : "You fought through the noise.",
    });
    showSessionNotification();
  }

  distractions = 0;
  distractionCount.textContent = "0";
  sessionQuote = null;
  resetTimerDisplay();
  updateTrackerStats();
  timerStatus.textContent = success
    ? "Session complete!"
    : "Ready — press START SESSION";
}

// ============================================
// Completion popup
// ============================================
function showCompletionPopup(data) {
  modalTime.textContent = data.time;
  modalDistractions.textContent = data.distractions;
  modalStreak.textContent = data.streak;
  modalQuote.textContent = '"' + data.quote.text + '" — ' + data.quote.author;
  modalSubtitle.textContent = data.subtitle;

  completionModal.classList.add("is-open");
  completionModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  completionModalCard.classList.remove("modal--success-play");
  void completionModalCard.offsetWidth;
  completionModalCard.classList.add("modal--success-play");
}

function closeCompletionPopup() {
  completionModal.classList.remove("is-open");
  completionModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  completionModalCard.classList.remove("modal--success-play");
}

// ============================================
// Distraction app usage tracker
// ============================================
const DISTRACTION_APPS = [
  { id: "instagram", name: "Instagram", icon: "IG", color: "#E1306C" },
  { id: "tiktok", name: "TikTok", icon: "TT", color: "#25F4EE" },
  { id: "youtube", name: "YouTube", icon: "YT", color: "#FF0000" },
  { id: "x", name: "X / Twitter", icon: "X", color: "#AAB8C2" },
  { id: "reddit", name: "Reddit", icon: "RD", color: "#FF4500" },
  { id: "snapchat", name: "Snapchat", icon: "SC", color: "#FFFC00" },
  { id: "discord", name: "Discord", icon: "DC", color: "#5865F2" },
  { id: "netflix", name: "Netflix", icon: "NF", color: "#E50914" },
];

const appListEl = document.getElementById("appList");
const trackerDateEl = document.getElementById("trackerDate");
const statTotalOpens = document.getElementById("statTotalOpens");
const statTotalBar = document.getElementById("statTotalBar");
const statTopApp = document.getElementById("statTopApp");
const statTopCount = document.getElementById("statTopCount");
const statSessionOpens = document.getElementById("statSessionOpens");
const statSessionBar = document.getElementById("statSessionBar");
const statFocusScore = document.getElementById("statFocusScore");
const statScoreLabel = document.getElementById("statScoreLabel");

let appUsageData = { date: "", apps: {} };

function initAppTracker() {
  loadAppUsage();
  renderAppList();
  updateTrackerStats();
  setTrackerDateLabel();
}

function setTrackerDateLabel() {
  const d = new Date();
  trackerDateEl.textContent = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function loadAppUsage() {
  const saved = localStorage.getItem("killd-app-usage");
  const today = getTodayString();

  if (saved) {
    appUsageData = JSON.parse(saved);
    if (appUsageData.date !== today) {
      resetDailyAppUsage();
    }
  } else {
    resetDailyAppUsage();
  }

  DISTRACTION_APPS.forEach((app) => {
    if (!appUsageData.apps[app.id]) {
      appUsageData.apps[app.id] = { today: 0, session: 0 };
    }
  });
}

function resetDailyAppUsage() {
  appUsageData = { date: getTodayString(), apps: {} };
  DISTRACTION_APPS.forEach((app) => {
    appUsageData.apps[app.id] = { today: 0, session: 0 };
  });
  saveAppUsage();
}

function resetSessionAppUsage() {
  DISTRACTION_APPS.forEach((app) => {
    if (appUsageData.apps[app.id]) {
      appUsageData.apps[app.id].session = 0;
    }
  });
  saveAppUsage();
  renderAppList();
  updateTrackerStats();
}

function saveAppUsage() {
  localStorage.setItem("killd-app-usage", JSON.stringify(appUsageData));
}

function logAppUsage(appId) {
  if (!sessionActive) {
    timerStatus.textContent = "Start a session first";
    setTimeout(() => {
      if (!sessionActive) timerStatus.textContent = "Ready — press START SESSION";
    }, 2000);
    return;
  }

  if (!appUsageData.apps[appId]) {
    appUsageData.apps[appId] = { today: 0, session: 0 };
  }

  appUsageData.apps[appId].today++;
  appUsageData.apps[appId].session++;
  saveAppUsage();

  bumpDistraction();
  renderAppList();
  updateTrackerStats();

  const app = DISTRACTION_APPS.find((a) => a.id === appId);
  if (app) {
    timerStatus.textContent = app.name + " logged — stay focused!";
    setTimeout(() => {
      if (sessionActive) timerStatus.textContent = isPaused ? "Paused — tap RESUME SESSION" : "GodMode engaged — stay locked in";
    }, 2000);
  }
}

function getAppTotals() {
  let totalToday = 0;
  let totalSession = 0;
  let topId = null;
  let topCount = 0;

  DISTRACTION_APPS.forEach((app) => {
    const data = appUsageData.apps[app.id] || { today: 0, session: 0 };
    totalToday += data.today;
    totalSession += data.session;
    if (data.today > topCount) {
      topCount = data.today;
      topId = app.id;
    }
  });

  const topApp = topId ? DISTRACTION_APPS.find((a) => a.id === topId) : null;
  return { totalToday, totalSession, topApp, topCount };
}

function calcFocusScore(totalToday) {
  const score = Math.max(0, 100 - totalToday * 8);
  let label = "GodMode";
  if (score < 40) label = "Critical";
  else if (score < 60) label = "Drifting";
  else if (score < 80) label = "Focused";
  return { score, label };
}

function updateTrackerStats() {
  const { totalToday, totalSession, topApp, topCount } = getAppTotals();
  const { score, label } = calcFocusScore(totalToday);
  const maxBar = 20;

  statTotalOpens.textContent = totalToday;
  statSessionOpens.textContent = totalSession;
  statFocusScore.textContent = score;
  statScoreLabel.textContent = label;

  statTopApp.textContent = topApp ? topApp.name : "—";
  statTopCount.textContent = topCount > 0 ? topCount + " opens" : "No data yet";

  statTotalBar.style.width = Math.min((totalToday / maxBar) * 100, 100) + "%";
  statSessionBar.style.width = Math.min((totalSession / maxBar) * 100, 100) + "%";

  pulseStat(statTotalOpens);
}

function pulseStat(el) {
  el.classList.remove("pulse");
  void el.offsetWidth;
  el.classList.add("pulse");
}

function renderAppList() {
  const maxCount = Math.max(
    1,
    ...DISTRACTION_APPS.map((a) => (appUsageData.apps[a.id] || {}).today || 0)
  );

  appListEl.innerHTML = DISTRACTION_APPS.map((app) => {
    const data = appUsageData.apps[app.id] || { today: 0, session: 0 };
    const barWidth = (data.today / maxCount) * 100;

    return `
      <li class="app-item" data-app="${app.id}" role="listitem">
        <span class="app-item-icon" style="background: ${app.color}22; border-color: ${app.color}55; color: ${app.color}">${app.icon}</span>
        <div class="app-item-info">
          <p class="app-item-name">${app.name}</p>
          <p class="app-item-meta">${data.today} today · ${data.session} session</p>
          <div class="app-item-bar-wrap">
            <div class="app-item-bar" style="width: ${barWidth}%; background: linear-gradient(90deg, ${app.color}, ${app.color}88)"></div>
          </div>
        </div>
        <span class="app-item-count">${data.today}</span>
        <span class="app-item-log">+</span>
      </li>
    `;
  }).join("");

  appListEl.querySelectorAll(".app-item").forEach((item) => {
    item.addEventListener("click", () => {
      item.classList.remove("bump");
      void item.offsetWidth;
      item.classList.add("bump");
      logAppUsage(item.dataset.app);
    });
  });
}

// ============================================
// Distractions
// ============================================
function bumpDistraction() {
  Sound.distraction();
  distractions++;
  distractionCount.textContent = distractions;
  distractionCount.classList.remove("bump");
  void distractionCount.offsetWidth;
  distractionCount.classList.add("bump");

  if (distractions >= 3) {
    timerStatus.textContent = "Stay locked in!";
  }
}

function logDistraction() {
  if (!sessionActive) {
    timerStatus.textContent = "Start a session first";
    setTimeout(() => {
      if (!sessionActive) timerStatus.textContent = "Ready — press START SESSION";
    }, 2000);
    return;
  }

  bumpDistraction();
}

// ============================================
// Init
// ============================================
btnDistraction.addEventListener("click", logDistraction);
modalClose.addEventListener("click", closeCompletionPopup);
completionModal.addEventListener("click", (e) => {
  if (e.target === completionModal) closeCompletionPopup();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeCompletionPopup();
});

timerProgress.style.strokeDasharray = CIRCLE_LENGTH;
applyAppSettings();
initTimer();
loadData();
initAppTracker();

const initialQuote = getNextQuote();
quoteText.textContent = initialQuote.text;
quoteAuthor.textContent = "— " + initialQuote.author;

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || sessionActive) return;

  applyAppSettings();
  const latest = KillDSettings.load();
  soundEnabled = latest.soundEnabled;

  if (latest.customMinutes && !isRunning && !isPaused) {
    customMinutesInput.value = latest.customMinutes;
    applyCustomDuration(true);
  }
});
