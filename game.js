/* ==========================================================================
   Halkuro: Shorts Rush — Upgraded Jump Game
   4 Levels (Easy · Medium · Hard · Sigma) + 6 Challenges + 3 Avatar Skins
   Pure HTML5 Canvas + Procedural Web Audio SFX · Zero external assets
   ========================================================================== */

(() => {
  "use strict";

  const canvas = document.getElementById("halkuroGameCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("gameStartOverlay");
  const overOverlay = document.getElementById("gameOverOverlay");
  const scoreEl = document.getElementById("gameScore");
  const bestEl = document.getElementById("gameBest");
  const comboEl = document.getElementById("gameCombo");
  const zoneEl = document.getElementById("gameZone");
  const dashFill = document.getElementById("gameDashFill");
  const dashReadyBadge = document.getElementById("gameDashReady");
  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const finalRankEl = document.getElementById("finalRank");
  const deathLineEl = document.getElementById("gameDeathLine");
  const newBestBadge = document.getElementById("newBestBadge");
  const muteBtn = document.getElementById("gameMuteBtn");
  const pauseBtn = document.getElementById("gamePauseBtn");
  const fullscreenBtn = document.getElementById("gameFullscreenBtn");
  const cabinetEl = document.getElementById("gameCabinet");
  const touchDuckBtn = document.getElementById("touchDuckBtn");
  const touchJumpBtn = document.getElementById("touchJumpBtn");
  const touchDashBtn = document.getElementById("touchDashBtn");
  const startBtn = document.getElementById("gameStartBtn");
  const restartBtn = document.getElementById("gameRestartBtn");
  const changeDiffBtn = document.getElementById("gameChangeDiffBtn");
  const shareScoreBtn = document.getElementById("gameShareBtn");
  const previewCanvas = document.getElementById("gameAvatarPreview");
  const diffDescEl = document.getElementById("rushDiffDesc");
  const challengeListEl = document.getElementById("rushChallengesList");
  const diffButtons = [...document.querySelectorAll("[data-rush-diff]")];
  const skinButtons = [...document.querySelectorAll("[data-rush-skin]")];

  const W = 960;
  const H = 500;
  const GROUND_Y = 412;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* 4 Difficulty Modes */
  const DIFFS = {
    easy: { id: "easy", label: "EASY", color: "#34d399", startSpeed: 345, maxSpeed: 600, gapMin: 1.05, gapMax: 1.72, momChance: 0.2, scoreMult: 1.0, surge: false, desc: "Chill speed · Generous gaps · Great to warm up (×1.0)" },
    medium: { id: "medium", label: "MEDIUM", color: "#22d3ee", startSpeed: 420, maxSpeed: 740, gapMin: 0.8, gapMax: 1.4, momChance: 0.3, scoreMult: 1.3, surge: false, desc: "Classic Halkuro speed · Balanced chaos (×1.3)" },
    hard: { id: "hard", label: "HARD", color: "#fbbf24", startSpeed: 500, maxSpeed: 880, gapMin: 0.62, gapMax: 1.12, momChance: 0.38, scoreMult: 1.7, surge: true, desc: "Fast spikes + Speed Surge waves · High reward (×1.7)" },
    sigma: { id: "sigma", label: "SIGMA", color: "#ffffff", startSpeed: 585, maxSpeed: 1020, gapMin: 0.5, gapMax: 0.9, momChance: 0.44, scoreMult: 2.5, surge: true, desc: "Impossible speed · Manga overdrive · Bragging rights (×2.5)" }
  };

  /* Persistent Progress & Challenge System */
  const PROGRESS_KEY = "halkuro_rush_progress_v2";
  const defaultProgress = {
    best: { easy: 0, medium: 0, hard: 0, sigma: 0 },
    stats: { momDucks: 0, grades: 0, smashes: 0, hardBest: 0, sigmaBest: 0 },
    skin: "classic"
  };

  function loadProgress() {
    try {
      const raw = safeGet(PROGRESS_KEY);
      if (!raw) return structuredClone ? structuredClone(defaultProgress) : JSON.parse(JSON.stringify(defaultProgress));
      const p = JSON.parse(raw);
      return {
        best: { ...defaultProgress.best, ...(p.best || {}) },
        stats: { ...defaultProgress.stats, ...(p.stats || {}) },
        skin: p.skin || "classic"
      };
    } catch {
      return JSON.parse(JSON.stringify(defaultProgress));
    }
  }
  const progress = loadProgress();
  const saveProgress = () => safeSet(PROGRESS_KEY, JSON.stringify(progress));

  const CHALLENGES = [
    { id: "easy200", title: "Warmup Star", desc: "Score 200+ on EASY", goal: 200, val: () => progress.best.easy, reward: "Bronze Tag" },
    { id: "ducks5", title: "Stealth Reflex", desc: "Duck under 5 Mom Checks", goal: 5, val: () => progress.stats.momDucks, reward: "Stealth Badge" },
    { id: "grades12", title: "Honor Roll", desc: "Collect 12 A+ Grades total", goal: 12, val: () => progress.stats.grades, reward: "A+ Crown" },
    { id: "smashes6", title: "Dash Wrecker", desc: "Smash 6 obstacles in Sigma Dash", goal: 6, val: () => progress.stats.smashes, reward: "Wrecker Title" },
    { id: "hard450", title: "Plot Twist Pro", desc: "Score 450+ on HARD", goal: 450, val: () => progress.best.hard, reward: "Unlocks Cyan Aura Skin!" },
    { id: "sigma300", title: "True Sigma Trap", desc: "Score 300+ on SIGMA", goal: 300, val: () => progress.best.sigma, reward: "Unlocks Golden Shades Skin!" }
  ];

  function isSkinUnlocked(skinId) {
    if (skinId === "classic") return true;
    if (skinId === "cyan") return progress.best.hard >= 450;
    if (skinId === "gold") return progress.best.sigma >= 300;
    return false;
  }

  let currentDiff = safeGet("halkuro_rush_diff");
  if (!DIFFS[currentDiff]) currentDiff = "medium";
  let muted = safeGet("halkuro_rush_mute") === "1";

  /* Procedural Web Audio SFX */
  let audioCtx = null;
  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function tone(freq, endFreq, dur, type = "triangle", vol = 0.1) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  const sfx = {
    jump: () => tone(240, 520, 0.13, "triangle", 0.11),
    doubleJump: () => { tone(380, 760, 0.12, "triangle", 0.1); setTimeout(() => tone(540, 880, 0.09, "sine", 0.08), 35); },
    pickup: (c) => tone(540 + Math.min(c, 10) * 35, 900 + Math.min(c, 10) * 35, 0.09, "sine", 0.1),
    grade: () => { tone(523, 659, 0.09, "triangle", 0.11); setTimeout(() => tone(659, 1046, 0.15, "triangle", 0.11), 65); },
    dash: () => { tone(140, 620, 0.18, "sawtooth", 0.08); setTimeout(() => tone(880, 260, 0.2, "triangle", 0.08), 45); },
    smash: () => { tone(190, 55, 0.16, "square", 0.09); },
    shieldBreak: () => tone(660, 180, 0.22, "sawtooth", 0.09),
    surge: () => { tone(320, 960, 0.22, "sawtooth", 0.07); },
    hit: () => { tone(220, 120, 0.18, "sawtooth", 0.1); setTimeout(() => tone(150, 72, 0.3, "square", 0.08), 100); },
    challengeDone: () => { [587, 784, 1046, 1318].forEach((n, i) => setTimeout(() => tone(n, n, 0.15, "triangle", 0.09), i * 60)); }
  };

  const ZONES = [
    { name: "School Hallway", min: 0, skyTop: "#13182a", skyBot: "#1f2740", accent: "#8b6dff", floor: "#22293e", floorLine: "#3b4668", prop: "lockers" },
    { name: "Family Drama", min: 280, skyTop: "#241326", skyBot: "#3b1d2e", accent: "#fb7185", floor: "#2a1929", floorLine: "#59324e", prop: "home" },
    { name: "Midnight City", min: 650, skyTop: "#090d16", skyBot: "#111b31", accent: "#22d3ee", floor: "#0e1526", floorLine: "#233658", prop: "city" },
    { name: "Sigma Overdrive", min: 1100, skyTop: "#050507", skyBot: "#131317", accent: "#ffffff", floor: "#0a0a0d", floorLine: "#ffffff", prop: "manga" }
  ];

  const DEATH_LINES = {
    mom: "Mom caught you hiding your phone! 😂",
    quiz: "Pop Quiz got you—should've cheated by studying!",
    bag: "Stole the WRONG grandpa's bag…",
    door: "Locked outside the house again!",
    generic: "Even the lawyer who defended rats couldn't save you!"
  };

  function getRank(s) {
    if (s >= 1200) return "Halkuro GOAT";
    if (s >= 800) return "Sigma Director";
    if (s >= 450) return "Plot-Twist Pro";
    if (s >= 220) return "Hallway Legend";
    return "First Draft";
  }

  /* State */
  let state = "menu"; // menu | playing | paused | over
  let score = 0;
  let speed = 420;
  let combo = 1;
  let comboTimer = 0;
  let time = 0;
  let zoneIdx = 0;
  let bgScroll = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let hitstop = 0;
  let flashAlpha = 0;
  let spawnTimer = 1.0;
  let pickupTimer = 0.7;
  let surgeTimer = 16;
  let surgeActive = 0;
  let lastDeathKey = "generic";
  let runDoneCache = new Set(CHALLENGES.filter((c) => c.val() >= c.goal).map((c) => c.id));

  const player = {
    x: 175, y: GROUND_Y, vy: 0, jumps: 0, ducking: false, grounded: true,
    squashX: 1, squashY: 1, flipAngle: 0, runPhase: 0, dashCharge: 55,
    dashing: false, dashTimer: 0, shield: false, invuln: 0
  };
  let obstacles = [];
  let pickups = [];
  let particles = [];
  let popups = [];
  const keys = { down: false };
  let touchStartY = null;

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function skinPalette() {
    if (progress.skin === "gold" && isSkinUnlocked("gold")) {
      return { outline: "#fbbf24", shades: "#fbbf24", glint: "#fff", glow: "rgba(251,191,36,0.9)" };
    }
    if (progress.skin === "cyan" && isSkinUnlocked("cyan")) {
      return { outline: "#22d3ee", shades: "#050507", glint: "#22d3ee", glow: "rgba(34,211,238,0.9)" };
    }
    return { outline: "#f8fafc", shades: "#050507", glint: "rgba(255,255,255,0.78)", glow: "rgba(255,255,255,0.85)" };
  }

  function drawHalkuroHead(c, cx, cy, scale, opts = {}) {
    const pal = skinPalette();
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    if (opts.glow || progress.skin !== "classic") {
      c.shadowColor = pal.glow;
      c.shadowBlur = opts.glow ? 18 : 10;
    }

    // Back anime hair spikes
    c.fillStyle = "#08080a";
    c.strokeStyle = pal.outline;
    c.lineWidth = 2.4;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-26, -6); c.lineTo(-34, -18); c.lineTo(-24, -22); c.lineTo(-29, -35);
    c.lineTo(-14, -31); c.lineTo(-8, -42); c.lineTo(2, -34); c.lineTo(13, -41);
    c.lineTo(18, -30); c.lineTo(31, -33); c.lineTo(25, -20); c.lineTo(35, -13); c.lineTo(24, -4);
    c.closePath(); c.fill(); c.stroke();

    // Blocky white head
    c.shadowBlur = 0;
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#111318";
    c.lineWidth = 2.4;
    roundRect(c, -21, -18, 42, 38, 10); c.fill(); c.stroke();
    c.fillStyle = "#d1d5db";
    c.beginPath();
    c.moveTo(-18, 11); c.quadraticCurveTo(0, 19, 18, 11);
    c.lineTo(15, 19); c.quadraticCurveTo(0, 22, -15, 19);
    c.closePath(); c.fill();

    // Sunglasses (supports Golden Shades unlock!)
    c.fillStyle = pal.shades;
    c.strokeStyle = progress.skin === "gold" ? "#fef08a" : "#e5e7eb";
    c.lineWidth = 1.6;
    roundRect(c, -19, -7, 17, 11, 2); c.fill(); c.stroke();
    roundRect(c, 3, -7, 17, 11, 2); c.fill(); c.stroke();
    c.fillRect(-3, -5, 7, 4);

    // Glint
    c.fillStyle = pal.glint;
    const gs = opts.glint ? Math.sin(time * 8) * 3 : 0;
    c.beginPath(); c.moveTo(-15 + gs, 2); c.lineTo(-10 + gs, -5); c.lineTo(-6 + gs, -5); c.lineTo(-11 + gs, 2); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(7 + gs, 2); c.lineTo(12 + gs, -5); c.lineTo(16 + gs, -5); c.lineTo(11 + gs, 2); c.closePath(); c.fill();

    // Smirk
    c.strokeStyle = "#090a0d";
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.beginPath();
    if (opts.shock) {
      c.ellipse(1, 10, 4.5, 5.2, 0, 0, Math.PI * 2);
      c.fillStyle = "#090a0d";
      c.fill();
    } else if (opts.hype) {
      c.moveTo(-6, 9); c.quadraticCurveTo(3, 16, 10, 7); c.stroke();
    } else {
      c.moveTo(-5, 10); c.quadraticCurveTo(2, 13, 8, 8); c.stroke();
    }

    // Front bangs
    c.fillStyle = "#08080a";
    c.strokeStyle = pal.outline;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-25, -9); c.lineTo(-22, -23); c.lineTo(-9, -31); c.lineTo(5, -31);
    c.lineTo(20, -24); c.lineTo(26, -10); c.lineTo(17, -11); c.lineTo(14, -3);
    c.lineTo(8, -12); c.lineTo(3, -1); c.lineTo(-2, -13); c.lineTo(-9, -3);
    c.lineTo(-12, -13); c.lineTo(-19, -5);
    c.closePath(); c.fill(); c.stroke();

    if (opts.showSpikes !== false) {
      const pop = opts.hype ? 1.25 : 1 + Math.sin(time * 6) * 0.08;
      c.save(); c.translate(30, -2); c.scale(pop, pop);
      c.fillStyle = pal.outline;
      c.beginPath(); c.moveTo(0, -10); c.lineTo(11, -17); c.lineTo(13, -12); c.lineTo(2, -7); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(2, 1); c.lineTo(15, 3); c.lineTo(13, 8); c.lineTo(2, 4); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }

  function renderPortraitPreview() {
    if (!previewCanvas) return;
    const pctx = previewCanvas.getContext("2d");
    const pw = previewCanvas.width, ph = previewCanvas.height;
    pctx.fillStyle = "#000";
    pctx.fillRect(0, 0, pw, ph);
    pctx.strokeStyle = DIFFS[currentDiff].color;
    pctx.lineWidth = 4;
    pctx.beginPath(); pctx.arc(pw / 2, ph / 2, pw / 2 - 2, 0, Math.PI * 2); pctx.stroke();
    pctx.fillStyle = "#0c0d11";
    pctx.strokeStyle = skinPalette().outline;
    pctx.lineWidth = 2.5;
    roundRect(pctx, pw * 0.16, ph * 0.68, pw * 0.68, ph * 0.42, 18); pctx.fill(); pctx.stroke();
    pctx.strokeStyle = "#d1d5db"; pctx.lineWidth = 2.4;
    pctx.beginPath(); pctx.moveTo(pw * 0.43, ph * 0.71); pctx.lineTo(pw * 0.42, ph * 0.96); pctx.moveTo(pw * 0.57, ph * 0.71); pctx.lineTo(pw * 0.58, ph * 0.96); pctx.stroke();
    drawHalkuroHead(pctx, pw / 2 - 3, ph * 0.44, 1.38, { showSpikes: true });
  }

  function renderChallenges() {
    if (!challengeListEl) return;
    challengeListEl.innerHTML = "";
    CHALLENGES.forEach((ch) => {
      const cur = Math.min(ch.goal, Math.floor(ch.val()));
      const done = cur >= ch.goal;
      const card = document.createElement("div");
      card.className = `challenge-card ${done ? "done" : ""}`;
      const top = document.createElement("div");
      top.className = "ch-top";
      const title = document.createElement("strong");
      title.textContent = (done ? "✅ " : "🔒 ") + ch.title;
      const count = document.createElement("span");
      count.className = "mono ch-count";
      count.textContent = `${cur}/${ch.goal}`;
      top.append(title, count);

      const desc = document.createElement("p");
      desc.textContent = ch.desc;

      const bar = document.createElement("div");
      bar.className = "ch-bar";
      const fill = document.createElement("div");
      fill.className = "ch-fill";
      fill.style.width = `${Math.round((cur / ch.goal) * 100)}%`;
      bar.appendChild(fill);

      const rew = document.createElement("span");
      rew.className = "ch-reward";
      rew.textContent = done ? `UNLOCKED: ${ch.reward}` : `Reward: ${ch.reward}`;

      card.append(top, desc, bar, rew);
      challengeListEl.appendChild(card);
    });
    updateSkinButtons();
  }

  function checkNewChallenges() {
    CHALLENGES.forEach((ch) => {
      if (ch.val() >= ch.goal && !runDoneCache.has(ch.id)) {
        runDoneCache.add(ch.id);
        addPopup(W / 2, 92, `🏆 ${ch.title.toUpperCase()}!`, "#fbbf24");
        sfx.challengeDone();
      }
    });
    renderChallenges();
  }

  function updateSkinButtons() {
    skinButtons.forEach((btn) => {
      const s = btn.dataset.rushSkin;
      const unlocked = isSkinUnlocked(s);
      btn.disabled = !unlocked;
      btn.classList.toggle("active", progress.skin === s && unlocked);
      btn.classList.toggle("locked", !unlocked);
    });
  }

  function selectDiff(diffId) {
    if (!DIFFS[diffId]) return;
    currentDiff = diffId;
    safeSet("halkuro_rush_diff", diffId);
    diffButtons.forEach((b) => {
      const a = b.dataset.rushDiff === diffId;
      b.classList.toggle("active", a);
      b.setAttribute("aria-pressed", String(a));
    });
    if (diffDescEl) diffDescEl.textContent = DIFFS[diffId].desc;
    bestEl.textContent = String(progress.best[diffId] || 0);
    renderPortraitPreview();
  }

  diffButtons.forEach((b) => b.addEventListener("click", () => selectDiff(b.dataset.rushDiff)));
  skinButtons.forEach((b) => {
    b.addEventListener("click", () => {
      const s = b.dataset.rushSkin;
      if (!isSkinUnlocked(s)) return;
      progress.skin = s;
      saveProgress();
      updateSkinButtons();
      renderPortraitPreview();
    });
  });

  function drawPlayer() {
    const p = player;
    const pal = skinPalette();
    const duckScale = p.ducking && p.grounded ? 0.6 : 1;
    const heightRatio = Math.max(0.28, 1 - (GROUND_Y - p.y) / 240);
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.36)"; ctx.beginPath(); ctx.ellipse(p.x, GROUND_Y + 4, 30 * heightRatio, 7 * heightRatio, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.invuln > 0 && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.55;
    if (!p.grounded && p.flipAngle > 0.01) { ctx.translate(0, -45); ctx.rotate(p.flipAngle); ctx.translate(0, 45); }
    if (p.dashing) {
      for (let i = 1; i <= 3; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.22 - i * 0.05})`;
        roundRect(ctx, -28 - i * 26, -78 * duckScale, 54, 72 * duckScale, 12); ctx.fill();
      }
    }
    ctx.scale(p.squashX, p.squashY);
    const swing = p.grounded ? Math.sin(p.runPhase) * 14 : 9;
    const bob = p.grounded && !p.ducking ? Math.abs(Math.sin(p.runPhase)) * -5 : 0;

    if (p.shield) {
      ctx.save(); ctx.strokeStyle = "rgba(34,211,238,0.85)"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.arc(0, -48 * duckScale + bob, 56, time * 3, time * 3 + Math.PI * 2); ctx.stroke(); ctx.restore();
    }

    ctx.fillStyle = "#181a20"; ctx.strokeStyle = pal.outline; ctx.lineWidth = 2;
    if (p.ducking && p.grounded) {
      roundRect(ctx, -22, -16, 36, 15, 5); ctx.fill(); ctx.stroke();
      roundRect(ctx, 6, -15, 22, 14, 5); ctx.fill(); ctx.stroke();
    } else {
      ctx.save(); ctx.translate(-8, -24 + bob); ctx.rotate((-swing * Math.PI) / 180 * 2.2); roundRect(ctx, -8, 0, 15, 24, 4); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(8, -24 + bob); ctx.rotate((swing * Math.PI) / 180 * 2.2); roundRect(ctx, -8, 0, 15, 24, 4); ctx.fill(); ctx.stroke(); ctx.restore();
    }

    const torsoH = 38 * duckScale;
    const torsoY = (p.ducking && p.grounded ? -46 : -60) + bob;
    ctx.fillStyle = "#090a0d"; ctx.strokeStyle = p.dashing ? "#22d3ee" : pal.outline; ctx.lineWidth = 2.4;
    roundRect(ctx, -20, torsoY, 40, torsoH, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(-6, torsoY + 6); ctx.lineTo(-7, torsoY + torsoH * 0.72); ctx.moveTo(6, torsoY + 6); ctx.lineTo(7, torsoY + torsoH * 0.72); ctx.stroke();

    drawHalkuroHead(ctx, 2, torsoY - 22, p.ducking && p.grounded ? 0.92 : 1.0, {
      glow: p.dashing, glint: true, hype: p.dashing || combo >= 3 || surgeActive > 0, shock: state === "over", showSpikes: p.dashing || combo >= 2 || state === "menu"
    });
    ctx.restore();
  }

  function burst(x, y, color, count = 12, power = 180) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * power;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40, size: 3 + Math.random() * 5, life: 0.4 + Math.random() * 0.35, maxLife: 0.75, color });
    }
  }
  function addPopup(x, y, text, color = "#fff") { popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 }); }
  function triggerShake(mag, dur) { shakeMag = Math.max(shakeMag, mag); shakeTime = Math.max(shakeTime, dur); }

  function spawnObstacle() {
    const d = DIFFS[currentDiff];
    const r = Math.random();
    if (score > 80 && r < d.momChance) {
      obstacles.push({ type: "mom", x: W + 60, y: GROUND_Y - 102, w: 78, h: 48, color: "#fb7185", passed: false });
    } else if (r < 0.64) {
      const tall = Math.random() < 0.36 && (score > 110 || currentDiff === "sigma");
      obstacles.push({ type: "quiz", x: W + 60, y: GROUND_Y - (tall ? 82 : 56), w: tall ? 50 : 48, h: tall ? 82 : 56, label: tall ? "F--" : "F", color: "#ef4444" });
    } else if (r < 0.84) {
      obstacles.push({ type: "bag", x: W + 60, y: GROUND_Y - 46, w: 58, h: 46, color: "#f59e0b" });
    } else {
      obstacles.push({ type: "door", x: W + 60, y: GROUND_Y - 72, w: 44, h: 72, color: "#a855f7" });
    }
  }

  function spawnPickup() {
    const r = Math.random();
    const laneH = Math.random() < 0.45 ? GROUND_Y - 135 : Math.random() < 0.7 ? GROUND_Y - 78 : GROUND_Y - 34;
    if (r < 0.08 && !player.shield) pickups.push({ type: "shield", x: W + 40, y: laneH, r: 18, color: "#22d3ee" });
    else if (r < 0.28) pickups.push({ type: "grade", x: W + 40, y: laneH, r: 17, color: "#34d399" });
    else {
      const count = Math.random() < 0.45 ? 3 : 1;
      for (let i = 0; i < count; i++) pickups.push({ type: "view", x: W + 40 + i * 44, y: laneH - (count === 3 && i === 1 ? 18 : 0), r: 13, color: "#fbbf24" });
    }
  }

  function doJump() {
    if (state === "paused") { togglePause(); return; }
    if (state !== "playing") return;
    if (player.grounded) {
      player.vy = -700; player.grounded = false; player.jumps = 1; player.ducking = false;
      player.squashX = 0.8; player.squashY = 1.24; burst(player.x, GROUND_Y, "#e2e8f0", 7, 110); sfx.jump();
    } else if (player.jumps < 2) {
      player.vy = -640; player.jumps = 2; player.flipAngle = Math.PI * 2;
      player.squashX = 0.84; player.squashY = 1.2; burst(player.x, player.y - 20, "#22d3ee", 10, 140);
      addPopup(player.x + 12, player.y - 84, "DOUBLE!", "#22d3ee"); sfx.doubleJump();
    }
  }
  function doDash() {
    if (state !== "playing" || player.dashCharge < 100 || player.dashing) return;
    player.dashCharge = 0; player.dashing = true; player.dashTimer = 1.15; player.invuln = Math.max(player.invuln, 1.35);
    flashAlpha = 0.42; triggerShake(9, 0.25); addPopup(player.x + 28, player.y - 108, "SIGMA DASH!", "#fff");
    burst(player.x, player.y - 45, "#fff", 20, 260); sfx.dash();
  }
  function setDuck(on) {
    keys.down = on;
    if (on && state === "playing") {
      if (!player.grounded && player.vy < 480) player.vy = 620;
      player.ducking = true;
    } else if (!on) player.ducking = false;
  }
  function togglePause() {
    if (state === "playing") state = "paused";
    else if (state === "paused") state = "playing";
    updateHUD();
  }

  function startGame() {
    ensureAudio();
    const d = DIFFS[currentDiff];
    state = "playing"; score = 0; speed = d.startSpeed; combo = 1; comboTimer = 0; zoneIdx = 0;
    spawnTimer = 0.9; pickupTimer = 0.65; surgeTimer = 15; surgeActive = 0;
    obstacles = []; pickups = []; particles = []; popups = [];
    player.y = GROUND_Y; player.vy = 0; player.grounded = true; player.jumps = 0;
    player.ducking = false; player.dashing = false; player.dashTimer = 0; player.dashCharge = 60;
    player.shield = false; player.invuln = 0; player.flipAngle = 0; player.squashX = 1; player.squashY = 1;
    startOverlay.classList.add("hidden"); overOverlay.classList.add("hidden");
    updateHUD();
  }

  function gameOver(reasonKey) {
    state = "over";
    lastDeathKey = reasonKey || "generic";
    const finalInt = Math.floor(score);
    const prev = progress.best[currentDiff] || 0;
    const isNew = finalInt > prev;
    if (isNew) {
      progress.best[currentDiff] = finalInt;
    }
    saveProgress();
    checkNewChallenges();

    finalScoreEl.textContent = String(finalInt);
    finalBestEl.textContent = String(Math.max(finalInt, prev));
    finalRankEl.textContent = `${DIFFS[currentDiff].label} · ${getRank(finalInt)}`;
    deathLineEl.textContent = DEATH_LINES[lastDeathKey] || DEATH_LINES.generic;
    newBestBadge.classList.toggle("hidden", !isNew);
    overOverlay.classList.remove("hidden");
    triggerShake(12, 0.35); sfx.hit(); updateHUD();
  }

  function updateHUD() {
    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(progress.best[currentDiff] || 0);
    comboEl.textContent = `x${combo}`;
    zoneEl.textContent = surgeActive > 0 ? "⚡ SPEED SURGE" : ZONES[zoneIdx].name;
    dashFill.style.width = `${Math.min(100, player.dashCharge)}%`;
    const ready = player.dashCharge >= 100;
    dashReadyBadge.textContent = ready ? "READY! [SHIFT]" : `${Math.floor(player.dashCharge)}%`;
    dashReadyBadge.classList.toggle("ready", ready);
    touchDashBtn?.classList.toggle("ready", ready);
    if (pauseBtn) pauseBtn.textContent = state === "paused" ? "RESUME" : "PAUSE";
  }

  const rectsHit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  function update(dt) {
    time += dt;
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (hitstop > 0) { hitstop -= dt; return; }

    if (state === "menu") { bgScroll += 150 * dt; player.runPhase += dt * 11; return; }
    if (state !== "playing") return;

    const d = DIFFS[currentDiff];
    if (d.surge) {
      if (surgeActive > 0) surgeActive -= dt;
      else {
        surgeTimer -= dt;
        if (surgeTimer <= 0) {
          surgeActive = 5.5; surgeTimer = 18;
          addPopup(W / 2, 128, "⚡ SPEED SURGE! ×2 PTS", "#fbbf24");
          sfx.surge();
        }
      }
    }

    let tz = 0;
    for (let i = ZONES.length - 1; i >= 0; i--) if (score >= ZONES[i].min) { tz = i; break; }
    if (tz > zoneIdx) { zoneIdx = tz; addPopup(W / 2, 130, `ZONE: ${ZONES[zoneIdx].name.toUpperCase()}!`, ZONES[zoneIdx].accent); flashAlpha = 0.24; }

    speed = Math.min(d.maxSpeed, d.startSpeed + score * 0.28 + (player.dashing ? 230 : 0) + (surgeActive > 0 ? 110 : 0));
    score += dt * (11 + speed * 0.016) * combo * d.scoreMult * (surgeActive > 0 ? 1.5 : 1);
    bgScroll += speed * dt;

    if (player.dashing) { player.dashTimer -= dt; if (player.dashTimer <= 0) player.dashing = false; }
    else player.dashCharge = Math.min(100, player.dashCharge + dt * 10);

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (combo > 1) { comboTimer -= dt; if (comboTimer <= 0) combo = 1; }

    const gravity = keys.down && !player.grounded ? 2750 : 1850;
    player.vy += gravity * dt; player.y += player.vy * dt;
    if (player.y >= GROUND_Y) {
      if (!player.grounded) { player.squashX = 1.24; player.squashY = 0.78; burst(player.x, GROUND_Y, "#cbd5e1", 5, 80); }
      player.y = GROUND_Y; player.vy = 0; player.grounded = true; player.jumps = 0; player.flipAngle = 0; player.ducking = keys.down;
    }
    if (player.flipAngle > 0) player.flipAngle = Math.max(0, player.flipAngle - dt * 15);
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
    player.runPhase += dt * (speed / 30);

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = d.gapMin + Math.random() * (d.gapMax - d.gapMin);
    }
    pickupTimer -= dt;
    if (pickupTimer <= 0) { spawnPickup(); pickupTimer = 0.95 + Math.random() * 0.85; }

    const pH = player.ducking && player.grounded ? 50 : 88;
    const pBox = { x: player.x - 16, y: player.y - pH + 10, w: 32, h: pH - 12 };

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speed * dt;
      if (o.type === "mom" && !o.passed && o.x + o.w < player.x - 18 && player.ducking) {
        o.passed = true;
        progress.stats.momDucks++;
        saveProgress();
        addPopup(player.x, player.y - 78, "CLUTCH DUCK!", "#34d399");
        checkNewChallenges();
      }
      if (o.x + o.w < -40) { obstacles.splice(i, 1); continue; }
      if (rectsHit(pBox, o)) {
        if (player.dashing) {
          score += 35 * combo;
          progress.stats.smashes++;
          saveProgress();
          checkNewChallenges();
          burst(o.x + o.w / 2, o.y + o.h / 2, o.color, 16, 240);
          addPopup(o.x + o.w / 2, o.y, `SMASH +${35 * combo}`, "#fff");
          triggerShake(7, 0.16); hitstop = 0.03; sfx.smash(); obstacles.splice(i, 1);
        } else if (player.invuln > 0) continue;
        else if (player.shield) {
          player.shield = false; player.invuln = 1.25; burst(player.x, player.y - 45, "#22d3ee", 20, 220);
          addPopup(player.x + 10, player.y - 98, "SHIELD SAVED!", "#22d3ee"); triggerShake(7, 0.2); sfx.shieldBreak(); obstacles.splice(i, 1);
        } else {
          burst(player.x, player.y - 45, "#fb7185", 22, 230); gameOver(o.type); return;
        }
      }
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.x -= speed * dt;
      if (pk.x + pk.r < -30) { pickups.splice(i, 1); continue; }
      const pkBox = { x: pk.x - pk.r, y: pk.y - pk.r, w: pk.r * 2, h: pk.r * 2 };
      if (rectsHit(pBox, pkBox)) {
        if (pk.type === "shield") { player.shield = true; addPopup(pk.x, pk.y - 20, "SHIELD ON!", "#22d3ee"); sfx.grade(); }
        else if (pk.type === "grade") {
          combo = Math.min(5, combo + 1); comboTimer = 4.5; score += 25 * combo; player.dashCharge = Math.min(100, player.dashCharge + 20);
          progress.stats.grades++; saveProgress(); checkNewChallenges();
          addPopup(pk.x, pk.y - 18, `A+! x${combo}`, "#34d399"); sfx.grade();
        } else {
          score += 10 * combo; comboTimer = Math.max(comboTimer, 3.2); player.dashCharge = Math.min(100, player.dashCharge + 9);
          addPopup(pk.x, pk.y - 14, `+${10 * combo}`, "#fbbf24"); sfx.pickup(combo);
        }
        burst(pk.x, pk.y, pk.color, 9, 130); pickups.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) { const pt = particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 480 * dt; pt.life -= dt; if (pt.life <= 0) particles.splice(i, 1); }
    for (let i = popups.length - 1; i >= 0; i--) { const pp = popups[i]; pp.y -= 52 * dt; pp.life -= dt; if (pp.life <= 0) popups.splice(i, 1); }
    updateHUD();
  }

  function render() {
    const z = ZONES[zoneIdx];
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, z.skyTop); sky.addColorStop(1, z.skyBot);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Subtle zone props
    const slow = bgScroll * 0.25;
    if (z.prop === "lockers") {
      const off = slow % 130;
      for (let x = -off; x < W + 130; x += 130) { ctx.fillStyle = "rgba(255,255,255,0.035)"; ctx.fillRect(x + 12, GROUND_Y - 140, 86, 140); ctx.strokeStyle = "rgba(255,255,255,0.06)"; ctx.strokeRect(x + 12, GROUND_Y - 140, 86, 140); }
    } else if (z.prop === "city") {
      const off = slow % 96;
      for (let i = 0; i < 13; i++) {
        const idx = Math.floor(slow / 96) + i, bh = 90 + ((idx * 73) % 180), x = i * 96 - off;
        ctx.fillStyle = "rgba(15,23,42,0.9)"; ctx.fillRect(x + 4, GROUND_Y - bh, 84, bh);
      }
    }

    if (player.dashing || surgeActive > 0 || currentDiff === "sigma") {
      ctx.strokeStyle = player.dashing ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.1)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const y = (i * 53 + time * 190) % (GROUND_Y - 10);
        const x = W - ((bgScroll * 2.2 + i * 170) % (W + 220));
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 130, y); ctx.stroke();
      }
    }

    ctx.fillStyle = z.floor; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.strokeStyle = surgeActive > 0 ? "#fbbf24" : z.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y); ctx.stroke();
    ctx.strokeStyle = z.floorLine; ctx.lineWidth = 2;
    const off = bgScroll % 64;
    for (let x = -off; x < W + 64; x += 64) { ctx.beginPath(); ctx.moveTo(x, GROUND_Y + 2); ctx.lineTo(x - 28, H); ctx.stroke(); }

    pickups.forEach((pk) => {
      ctx.save(); ctx.translate(pk.x, pk.y + Math.sin(time * 6 + pk.x * 0.04) * 5);
      ctx.fillStyle = pk.color; ctx.shadowColor = pk.color; ctx.shadowBlur = 12;
      if (pk.type === "shield") { ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#08121e"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("S", 0, 4); }
      else if (pk.type === "grade") { roundRect(ctx, -16, -16, 32, 32, 7); ctx.fill(); ctx.fillStyle = "#041c13"; ctx.font = "900 15px sans-serif"; ctx.textAlign = "center"; ctx.fillText("A+", 0, 5); }
      else { ctx.beginPath(); ctx.arc(0, 0, pk.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#1a1200"; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(7, 0); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    });

    obstacles.forEach((o) => {
      ctx.save(); ctx.shadowColor = o.color; ctx.shadowBlur = 10;
      if (o.type === "mom") {
        roundRect(ctx, o.x, o.y, o.w, o.h, 10); ctx.fillStyle = "#1b1116"; ctx.fill(); ctx.strokeStyle = o.color; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = o.color; ctx.font = "900 12px monospace"; ctx.textAlign = "center"; ctx.fillText("MOM CHECK", o.x + o.w / 2, o.y + 20);
        ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.fillText("▼ DUCK ▼", o.x + o.w / 2, o.y + 37);
      } else if (o.type === "bag") {
        roundRect(ctx, o.x, o.y + 8, o.w, o.h - 8, 9); ctx.fillStyle = "#92400e"; ctx.fill(); ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#fef3c7"; ctx.font = "900 11px monospace"; ctx.textAlign = "center"; ctx.fillText("BAG!", o.x + o.w / 2, o.y + 32);
      } else if (o.type === "door") {
        roundRect(ctx, o.x, o.y, o.w, o.h, 6); ctx.fillStyle = "#2e1065"; ctx.fill(); ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 10px monospace"; ctx.textAlign = "center"; ctx.fillText("LOCK", o.x + o.w / 2, o.y + 22);
      } else {
        roundRect(ctx, o.x, o.y, o.w, o.h, 8); ctx.fillStyle = "#1f1215"; ctx.fill(); ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = "#fca5a5"; ctx.font = "900 22px sans-serif"; ctx.textAlign = "center"; ctx.fillText(o.label, o.x + o.w / 2, o.y + o.h / 2 + 7);
      }
      ctx.restore();
    });

    drawPlayer();
    particles.forEach((pt) => { ctx.save(); ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color; ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size); ctx.restore(); });
    popups.forEach((pp) => { ctx.save(); ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife); ctx.font = "900 18px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); ctx.restore(); });
    if (flashAlpha > 0) { ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`; ctx.fillRect(0, 0, W, H); }
    if (state === "paused") {
      ctx.fillStyle = "rgba(6,7,12,0.58)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#fff"; ctx.font = "900 38px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText("PAUSED", W / 2, H / 2 - 8);
      ctx.font = "600 15px system-ui, sans-serif"; ctx.fillStyle = "#cbd5e1"; ctx.fillText("Press P, Space, or Tap to Resume", W / 2, H / 2 + 24);
    }
    ctx.restore();
  }

  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (!cabinetEl.classList.contains("hidden")) { update(dt); render(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* Event Bindings */
  startBtn?.addEventListener("click", startGame);
  restartBtn?.addEventListener("click", startGame);
  changeDiffBtn?.addEventListener("click", () => { overOverlay.classList.add("hidden"); startOverlay.classList.remove("hidden"); state = "menu"; renderPortraitPreview(); });
  pauseBtn?.addEventListener("click", togglePause);

  document.addEventListener("visibilitychange", () => { if (document.hidden && state === "playing") { state = "paused"; updateHUD(); } });
  document.addEventListener("keydown", (e) => {
    if (cabinetEl.classList.contains("hidden")) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.code === "KeyP" && (state === "playing" || state === "paused")) { e.preventDefault(); togglePause(); }
    else if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (state === "playing" || state === "paused") { e.preventDefault(); doJump(); }
      else if (state === "over" && e.code === "Space") { e.preventDefault(); startGame(); }
    } else if (e.code === "ArrowDown" || e.code === "KeyS") { if (state === "playing") { e.preventDefault(); setDuck(true); } }
    else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyD" || e.code === "KeyE") { if (state === "playing") { e.preventDefault(); doDash(); } }
  });
  document.addEventListener("keyup", (e) => { if (e.code === "ArrowDown" || e.code === "KeyS") setDuck(false); });

  canvas.addEventListener("pointerdown", (e) => { if (state === "paused") { togglePause(); return; } if (state !== "playing") return; touchStartY = e.clientY; doJump(); });
  canvas.addEventListener("pointermove", (e) => { if (state !== "playing" || touchStartY === null) return; if (e.clientY - touchStartY > 36) setDuck(true); });
  const endTouch = () => { touchStartY = null; setDuck(false); };
  canvas.addEventListener("pointerup", endTouch); canvas.addEventListener("pointercancel", endTouch);
  touchJumpBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); doJump(); });
  touchDuckBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); setDuck(true); });
  touchDuckBtn?.addEventListener("pointerup", () => setDuck(false));
  touchDuckBtn?.addEventListener("pointerleave", () => setDuck(false));
  touchDashBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); doDash(); });

  const updateMuteUI = () => { if (muteBtn) { muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON"; muteBtn.setAttribute("aria-pressed", String(!muted)); } };
  updateMuteUI();
  muteBtn?.addEventListener("click", () => { muted = !muted; safeSet("halkuro_rush_mute", muted ? "1" : "0"); updateMuteUI(); });
  fullscreenBtn?.addEventListener("click", () => { if (!document.fullscreenElement) cabinetEl?.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.().catch(() => {}); });

  shareScoreBtn?.addEventListener("click", async () => {
    const val = Math.floor(score);
    const msg = `I scored ${val} pts on ${DIFFS[currentDiff].label} mode in Halkuro: Shorts Rush! 🏆 Can anyone unlock the Golden Shades on SIGMA? @Halkuro`;
    try { await navigator.clipboard.writeText(msg); } catch { const ta = document.createElement("textarea"); ta.value = msg; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    shareScoreBtn.textContent = "Copied! Paste on YT";
    setTimeout(() => { shareScoreBtn.textContent = "Copy Score to Flex"; }, 2200);
  });

  selectDiff(currentDiff);
  renderChallenges();
})();
