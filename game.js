/* ==========================================================================
   Halkuro: Shorts Rush — Playable Endless Runner starring @Halkuro
   Pure HTML5 Canvas + Procedural Web Audio SFX · Zero external assets
   For entertainment purposes only!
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
  const fullscreenBtn = document.getElementById("gameFullscreenBtn");
  const cabinetEl = document.getElementById("gameCabinet");
  const touchDuckBtn = document.getElementById("touchDuckBtn");
  const touchJumpBtn = document.getElementById("touchJumpBtn");
  const touchDashBtn = document.getElementById("touchDashBtn");
  const startBtn = document.getElementById("gameStartBtn");
  const restartBtn = document.getElementById("gameRestartBtn");
  const shareScoreBtn = document.getElementById("gameShareBtn");
  const previewCanvas = document.getElementById("gameAvatarPreview");

  /* Logical canvas size (16:9 widescreen, scales cleanly on phones) */
  const W = 960;
  const H = 500;
  const GROUND_Y = 412;

  /* Persistent settings (wrapped safely for strict privacy/private modes) */
  const STORAGE_BEST = "halkuro_rush_best";
  const STORAGE_MUTE = "halkuro_rush_mute";
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let bestScore = Number(safeGet(STORAGE_BEST) || 0);
  let muted = safeGet(STORAGE_MUTE) === "1";

  /* Crisp DPR scaling on Retina / high-DPI phones */
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  bestEl.textContent = String(bestScore);
  updateMuteUI();

  /* Procedural Web Audio SFX (zero downloaded audio files) */
  let audioCtx = null;
  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, endFreq, dur, type = "triangle", vol = 0.12) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const sfx = {
    jump: () => tone(240, 520, 0.13, "triangle", 0.12),
    doubleJump: () => {
      tone(380, 760, 0.12, "triangle", 0.11);
      setTimeout(() => tone(540, 880, 0.09, "sine", 0.08), 35);
    },
    pickup: (combo) => {
      const boost = Math.min(combo, 10) * 35;
      tone(540 + boost, 900 + boost, 0.09, "sine", 0.11);
    },
    grade: () => {
      tone(523, 659, 0.09, "triangle", 0.12);
      setTimeout(() => tone(659, 1046, 0.16, "triangle", 0.12), 65);
    },
    dash: () => {
      tone(140, 620, 0.18, "sawtooth", 0.08);
      setTimeout(() => tone(880, 260, 0.22, "triangle", 0.09), 50);
    },
    smash: () => {
      tone(190, 55, 0.18, "square", 0.1);
      tone(420, 120, 0.12, "triangle", 0.08);
    },
    shieldBreak: () => {
      tone(660, 180, 0.24, "sawtooth", 0.09);
    },
    zoneUp: () => {
      [523, 659, 784, 1046].forEach((n, i) => {
        setTimeout(() => tone(n, n * 1.03, 0.12, "triangle", 0.09), i * 65);
      });
    },
    hit: () => {
      tone(220, 120, 0.18, "sawtooth", 0.11);
      setTimeout(() => tone(150, 72, 0.32, "square", 0.09), 110);
    }
  };

  /* Zones themed directly after @Halkuro Shorts */
  const ZONES = [
    { name: "School Hallway", min: 0, skyTop: "#13182a", skyBot: "#1f2740", accent: "#8b6dff", floor: "#22293e", floorLine: "#3b4668", prop: "lockers" },
    { name: "Family Drama", min: 320, skyTop: "#241326", skyBot: "#3b1d2e", accent: "#fb7185", floor: "#2a1929", floorLine: "#59324e", prop: "home" },
    { name: "Midnight City", min: 720, skyTop: "#090d16", skyBot: "#111b31", accent: "#22d3ee", floor: "#0e1526", floorLine: "#233658", prop: "city" },
    { name: "Sigma Overdrive", min: 1200, skyTop: "#050507", skyBot: "#131317", accent: "#ffffff", floor: "#0a0a0d", floorLine: "#ffffff", prop: "manga" }
  ];

  const DEATH_LINES = {
    mom: "Mom caught you hiding your phone! 😂",
    quiz: "Pop Quiz got you—should've cheated by studying!",
    bag: "Stole the WRONG grandpa's bag…",
    door: "Locked outside the house again!",
    generic: "Even the lawyer who defended rats couldn't save you!"
  };

  function getRank(s) {
    if (s >= 1500) return "Halkuro GOAT";
    if (s >= 1000) return "Sigma Director";
    if (s >= 600) return "Plot-Twist Pro";
    if (s >= 280) return "Hallway Legend";
    if (s >= 100) return "Short-Form Rookie";
    return "First Draft";
  }

  /* Game State */
  let state = "menu"; // menu | playing | paused | over
  let score = 0;
  let speed = 390;
  let combo = 1;
  let comboTimer = 0;
  let time = 0;
  let zoneIdx = 0;
  let bgScroll = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let hitstop = 0;
  let flashAlpha = 0;
  let spawnTimer = 1.05;
  let pickupTimer = 0.7;
  let lastDeathKey = "generic";
  let isNewBest = false;

  const player = {
    x: 175,
    y: GROUND_Y,
    vy: 0,
    w: 48,
    h: 92,
    jumps: 0,
    ducking: false,
    grounded: true,
    squashX: 1,
    squashY: 1,
    flipAngle: 0,
    runPhase: 0,
    dashCharge: 55, // starts partially charged so players try it fast!
    dashing: false,
    dashTimer: 0,
    shield: false,
    invuln: 0
  };

  let obstacles = [];
  let pickups = [];
  let particles = [];
  let popups = [];

  /* Input state */
  const keys = { down: false };
  let touchStartY = null;

  /* Exact stylized Halkuro Monochrome Roblox-Anime Avatar Renderer */
  function drawHalkuroHead(c, cx, cy, scale, opts = {}) {
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);

    const glow = opts.glow || false;
    if (glow) {
      c.shadowColor = "rgba(255,255,255,0.85)";
      c.shadowBlur = 16;
    }

    // Back hair spikes (black with white rim outline)
    c.fillStyle = "#08080a";
    c.strokeStyle = "#f8fafc";
    c.lineWidth = 2.4;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-26, -6);
    c.lineTo(-34, -18);
    c.lineTo(-24, -22);
    c.lineTo(-29, -35);
    c.lineTo(-14, -31);
    c.lineTo(-8, -42);
    c.lineTo(2, -34);
    c.lineTo(13, -41);
    c.lineTo(18, -30);
    c.lineTo(31, -33);
    c.lineTo(25, -20);
    c.lineTo(35, -13);
    c.lineTo(24, -4);
    c.closePath();
    c.fill();
    c.stroke();

    // Blocky cylindrical Roblox head (stark white + subtle gray jawline cel shade)
    c.shadowBlur = 0;
    c.fillStyle = "#ffffff";
    c.strokeStyle = "#111318";
    c.lineWidth = 2.4;
    roundRect(c, -21, -18, 42, 38, 10);
    c.fill();
    c.stroke();

    // Subtle gray cel shadow under chin/jaw
    c.fillStyle = "#d1d5db";
    c.beginPath();
    c.moveTo(-18, 11);
    c.quadraticCurveTo(0, 19, 18, 11);
    c.lineTo(15, 19);
    c.quadraticCurveTo(0, 22, -15, 19);
    c.closePath();
    c.fill();

    // Iconic thick black blocky rectangular sunglasses ("Deal With It" shades)
    c.fillStyle = "#050507";
    c.strokeStyle = "#e5e7eb";
    c.lineWidth = 1.6;
    roundRect(c, -19, -7, 17, 11, 2);
    c.fill();
    c.stroke();
    roundRect(c, 3, -7, 17, 11, 2);
    c.fill();
    c.stroke();
    // Bridge
    c.fillRect(-3, -5, 7, 4);

    // Diagonal white lens glints
    c.save();
    c.fillStyle = "rgba(255,255,255,0.75)";
    const glintShift = opts.glint ? Math.sin(time * 8) * 3 : 0;
    c.beginPath();
    c.moveTo(-15 + glintShift, 2);
    c.lineTo(-10 + glintShift, -5);
    c.lineTo(-6 + glintShift, -5);
    c.lineTo(-11 + glintShift, 2);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(7 + glintShift, 2);
    c.lineTo(12 + glintShift, -5);
    c.lineTo(16 + glintShift, -5);
    c.lineTo(11 + glintShift, 2);
    c.closePath();
    c.fill();
    c.restore();

    // Confident smirk / slight smile
    c.strokeStyle = "#090a0d";
    c.lineWidth = 2.2;
    c.lineCap = "round";
    c.beginPath();
    if (opts.shock) {
      c.ellipse(1, 10, 4.5, 5.2, 0, 0, Math.PI * 2);
      c.fillStyle = "#090a0d";
      c.fill();
    } else if (opts.hype) {
      c.moveTo(-6, 9);
      c.quadraticCurveTo(3, 16, 10, 7);
      c.stroke();
    } else {
      c.moveTo(-5, 10);
      c.quadraticCurveTo(2, 13, 8, 8);
      c.stroke();
    }

    // Layered messy spiky anime bangs overlapping forehead & top of shades
    c.fillStyle = "#08080a";
    c.strokeStyle = "#f1f5f9";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-25, -9);
    c.lineTo(-22, -23);
    c.lineTo(-9, -31);
    c.lineTo(5, -31);
    c.lineTo(20, -24);
    c.lineTo(26, -10);
    c.lineTo(17, -11);
    c.lineTo(14, -3);
    c.lineTo(8, -12);
    c.lineTo(3, -1);
    c.lineTo(-2, -13);
    c.lineTo(-9, -3);
    c.lineTo(-12, -13);
    c.lineTo(-19, -5);
    c.closePath();
    c.fill();
    c.stroke();

    // White manga/sigma emphasis spikes on the right side (just like the YouTube PFP!)
    if (opts.showSpikes !== false) {
      const pop = opts.hype ? 1.25 : 1 + Math.sin(time * 6) * 0.08;
      c.save();
      c.translate(30, -2);
      c.scale(pop, pop);
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(11, -17);
      c.lineTo(13, -12);
      c.lineTo(2, -7);
      c.closePath();
      c.fill();

      c.beginPath();
      c.moveTo(2, 1);
      c.lineTo(15, 3);
      c.lineTo(13, 8);
      c.lineTo(2, 4);
      c.closePath();
      c.fill();
      c.restore();
    }

    c.restore();
  }

  /* Render small static preview portrait on the Start Overlay */
  function renderPortraitPreview() {
    if (!previewCanvas) return;
    const pctx = previewCanvas.getContext("2d");
    const pw = previewCanvas.width;
    const ph = previewCanvas.height;
    pctx.fillStyle = "#000000";
    pctx.fillRect(0, 0, pw, ph);

    // Subtle rim circle
    pctx.strokeStyle = "rgba(255,255,255,0.18)";
    pctx.lineWidth = 3;
    pctx.beginPath();
    pctx.arc(pw / 2, ph / 2, pw / 2 - 2, 0, Math.PI * 2);
    pctx.stroke();

    // Hoodie bust
    pctx.fillStyle = "#0c0d11";
    pctx.strokeStyle = "#f8fafc";
    pctx.lineWidth = 2.6;
    roundRect(pctx, pw * 0.16, ph * 0.68, pw * 0.68, ph * 0.42, 18);
    pctx.fill();
    pctx.stroke();

    // Drawstrings
    pctx.strokeStyle = "#d1d5db";
    pctx.lineWidth = 2.6;
    pctx.beginPath();
    pctx.moveTo(pw * 0.43, ph * 0.71);
    pctx.lineTo(pw * 0.42, ph * 0.96);
    pctx.moveTo(pw * 0.57, ph * 0.71);
    pctx.lineTo(pw * 0.58, ph * 0.96);
    pctx.stroke();

    drawHalkuroHead(pctx, pw / 2 - 3, ph * 0.44, 1.38, { showSpikes: true });
  }
  renderPortraitPreview();

  function drawPlayer() {
    const p = player;
    const duckScale = p.ducking && p.grounded ? 0.6 : 1;
    const cx = p.x;
    const feetY = p.y;

    // Ground shadow
    const heightRatio = Math.max(0.28, 1 - (GROUND_Y - feetY) / 240);
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.36)";
    ctx.beginPath();
    ctx.ellipse(cx, GROUND_Y + 4, 30 * heightRatio, 7 * heightRatio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, feetY);

    // Invulnerability flicker
    if (p.invuln > 0 && Math.floor(time * 18) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Double-jump flip rotation around center
    if (!p.grounded && p.flipAngle > 0.01) {
      ctx.translate(0, -45);
      ctx.rotate(p.flipAngle);
      ctx.translate(0, 45);
    }

    // Dash streak aura
    if (p.dashing) {
      ctx.save();
      for (let i = 1; i <= 3; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.22 - i * 0.05})`;
        roundRect(ctx, -28 - i * 26, -78 * duckScale, 54, 72 * duckScale, 12);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.scale(p.squashX, p.squashY);

    const swing = p.grounded ? Math.sin(p.runPhase) * 14 : 9;
    const bob = p.grounded && !p.ducking ? Math.abs(Math.sin(p.runPhase)) * -5 : 0;

    // Shield ring
    if (p.shield) {
      ctx.save();
      ctx.strokeStyle = "rgba(34,211,238,0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, -48 * duckScale + bob, 56, time * 3, time * 3 + Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Blocky legs (monochrome Roblox silhouette)
    ctx.fillStyle = "#181a20";
    ctx.strokeStyle = "#f1f5f9";
    ctx.lineWidth = 2;
    if (p.ducking && p.grounded) {
      // Slide pose
      roundRect(ctx, -22, -16, 36, 15, 5);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, 6, -15, 22, 14, 5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(-8, -24 + bob);
      ctx.rotate((-swing * Math.PI) / 180 * 2.2);
      roundRect(ctx, -8, 0, 15, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(8, -24 + bob);
      ctx.rotate((swing * Math.PI) / 180 * 2.2);
      roundRect(ctx, -8, 0, 15, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Back arm
    ctx.save();
    ctx.translate(-14, -52 * duckScale + bob);
    ctx.rotate(((swing * 0.8 + (p.dashing ? -35 : 0)) * Math.PI) / 180 * 2);
    roundRect(ctx, -7, 0, 13, 28 * duckScale, 5);
    ctx.fillStyle = "#0b0c10";
    ctx.strokeStyle = "#e5e7eb";
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Black Roblox Hoodie torso with white outline & drawstrings
    const torsoH = 38 * duckScale;
    const torsoY = (p.ducking && p.grounded ? -46 : -60) + bob;
    ctx.fillStyle = "#090a0d";
    ctx.strokeStyle = p.dashing ? "#22d3ee" : "#ffffff";
    ctx.lineWidth = 2.4;
    roundRect(ctx, -20, torsoY, 40, torsoH, 8);
    ctx.fill();
    ctx.stroke();

    // Raised hood collar + drawstrings
    ctx.fillStyle = "#171921";
    roundRect(ctx, -17, torsoY - 2, 34, 9, 4);
    ctx.fill();
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-6, torsoY + 6);
    ctx.lineTo(-7, torsoY + torsoH * 0.72);
    ctx.moveTo(6, torsoY + 6);
    ctx.lineTo(7, torsoY + torsoH * 0.72);
    ctx.stroke();

    // Front arm
    ctx.save();
    ctx.translate(15, torsoY + 8);
    ctx.rotate(((-swing * 0.8 + (p.dashing ? -55 : 0)) * Math.PI) / 180 * 2);
    roundRect(ctx, -6, 0, 13, 28 * duckScale, 5);
    ctx.fillStyle = "#0e1015";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Halkuro iconic head on top!
    drawHalkuroHead(ctx, 2, torsoY - 22, p.ducking && p.grounded ? 0.92 : 1.0, {
      glow: p.dashing,
      glint: true,
      hype: p.dashing || combo >= 3,
      shock: state === "over",
      showSpikes: p.dashing || combo >= 2 || state === "menu"
    });

    ctx.restore();
  }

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

  /* Obstacles & Pickups */
  function spawnObstacle() {
    const r = Math.random();
    if (score > 160 && r < 0.28) {
      // Airborne Mom Phone Check (slide/duck under OR high jump over!)
      obstacles.push({
        type: "mom",
        x: W + 60,
        y: GROUND_Y - 102, // gap underneath lets ducking player breeze right under
        w: 76,
        h: 48,
        label: "MOM!",
        color: "#fb7185"
      });
    } else if (r < 0.6) {
      // Pop Quiz / F-Grade Block
      const tall = Math.random() < 0.35 && score > 120;
      obstacles.push({
        type: "quiz",
        x: W + 60,
        y: GROUND_Y - (tall ? 82 : 56),
        w: tall ? 50 : 48,
        h: tall ? 82 : 56,
        label: tall ? "F--" : "F",
        color: "#ef4444"
      });
    } else if (r < 0.82) {
      // Wrong Grandpa's Bag
      obstacles.push({
        type: "bag",
        x: W + 60,
        y: GROUND_Y - 46,
        w: 58,
        h: 46,
        label: "BAG",
        color: "#f59e0b"
      });
    } else {
      // Locked Door Barrier
      obstacles.push({
        type: "door",
        x: W + 60,
        y: GROUND_Y - 72,
        w: 44,
        h: 72,
        label: "LOCK",
        color: "#a855f7"
      });
    }
  }

  function spawnPickup() {
    const r = Math.random();
    const laneH = Math.random() < 0.45 ? GROUND_Y - 135 : Math.random() < 0.7 ? GROUND_Y - 78 : GROUND_Y - 34;
    if (r < 0.08 && !player.shield) {
      pickups.push({ type: "shield", x: W + 40, y: laneH, r: 18, color: "#22d3ee" });
    } else if (r < 0.25) {
      pickups.push({ type: "grade", x: W + 40, y: laneH, r: 17, color: "#34d399" });
    } else {
      // Viral View burst (sometimes a crisp arc of 3!)
      const count = Math.random() < 0.45 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        pickups.push({
          type: "view",
          x: W + 40 + i * 44,
          y: laneH - (count === 3 && i === 1 ? 18 : 0),
          r: 13,
          color: "#fbbf24"
        });
      }
    }
  }

  function burst(x, y, color, count = 12, power = 180) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * power;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3 + Math.random() * 5,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        color
      });
    }
  }

  function addPopup(x, y, text, color = "#ffffff") {
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function triggerShake(mag, dur) {
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, dur);
  }

  /* Controls */
  function doJump() {
    if (state === "menu") {
      startGame();
      return;
    }
    if (state === "over") return;
    if (player.grounded) {
      player.vy = -700;
      player.grounded = false;
      player.jumps = 1;
      player.ducking = false;
      player.squashX = 0.8;
      player.squashY = 1.24;
      burst(player.x, GROUND_Y, "#e2e8f0", 7, 110);
      sfx.jump();
    } else if (player.jumps < 2) {
      player.vy = -640;
      player.jumps = 2;
      player.flipAngle = Math.PI * 2;
      player.squashX = 0.84;
      player.squashY = 1.2;
      burst(player.x, player.y - 20, "#22d3ee", 10, 140);
      addPopup(player.x + 12, player.y - 84, "DOUBLE!", "#22d3ee");
      sfx.doubleJump();
    }
  }

  function doDash() {
    if (state !== "playing") return;
    if (player.dashCharge < 100 || player.dashing) return;
    player.dashCharge = 0;
    player.dashing = true;
    player.dashTimer = 1.15;
    player.invuln = Math.max(player.invuln, 1.35);
    flashAlpha = 0.45;
    triggerShake(9, 0.28);
    addPopup(player.x + 28, player.y - 108, "SIGMA DASH!", "#ffffff");
    burst(player.x, player.y - 45, "#ffffff", 20, 260);
    sfx.dash();
  }

  function setDuck(on) {
    keys.down = on;
    if (on && state === "playing") {
      if (!player.grounded && player.vy < 480) {
        player.vy = 620; // crisp fast-fall slam!
      }
      player.ducking = true;
    } else if (!on) {
      player.ducking = false;
    }
  }

  /* Game lifecycle */
  function startGame() {
    ensureAudio();
    state = "playing";
    score = 0;
    speed = 400;
    combo = 1;
    comboTimer = 0;
    zoneIdx = 0;
    spawnTimer = 1.05;
    pickupTimer = 0.65;
    isNewBest = false;
    obstacles = [];
    pickups = [];
    particles = [];
    popups = [];
    player.y = GROUND_Y;
    player.vy = 0;
    player.grounded = true;
    player.jumps = 0;
    player.ducking = false;
    player.dashing = false;
    player.dashTimer = 0;
    player.dashCharge = 55;
    player.shield = false;
    player.invuln = 0;
    player.flipAngle = 0;
    player.squashX = 1;
    player.squashY = 1;

    startOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    updateHUD();
  }

  function gameOver(reasonKey) {
    state = "over";
    lastDeathKey = reasonKey || "generic";
    const finalInt = Math.floor(score);
    isNewBest = finalInt > bestScore;
    if (isNewBest) {
      bestScore = finalInt;
      safeSet(STORAGE_BEST, String(bestScore));
    }
    finalScoreEl.textContent = String(finalInt);
    finalBestEl.textContent = String(bestScore);
    finalRankEl.textContent = getRank(finalInt);
    deathLineEl.textContent = DEATH_LINES[lastDeathKey] || DEATH_LINES.generic;
    newBestBadge.classList.toggle("hidden", !isNewBest);
    overOverlay.classList.remove("hidden");
    triggerShake(12, 0.35);
    sfx.hit();
    updateHUD();
  }

  function updateHUD() {
    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(bestScore);
    comboEl.textContent = `x${combo}`;
    zoneEl.textContent = ZONES[zoneIdx].name;
    dashFill.style.width = `${Math.min(100, player.dashCharge)}%`;
    const ready = player.dashCharge >= 100;
    dashReadyBadge.textContent = ready ? "READY! [SHIFT]" : `${Math.floor(player.dashCharge)}%`;
    dashReadyBadge.classList.toggle("ready", ready);
    touchDashBtn?.classList.toggle("ready", ready);
  }

  /* Update loop */
  function update(dt) {
    time += dt;
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    if (hitstop > 0) {
      hitstop -= dt;
      return;
    }

    if (state === "menu") {
      bgScroll += 150 * dt;
      player.runPhase += dt * 11;
      return;
    }
    if (state !== "playing") return;

    // Zone progression
    let targetZone = 0;
    for (let i = ZONES.length - 1; i >= 0; i--) {
      if (score >= ZONES[i].min) { targetZone = i; break; }
    }
    if (targetZone > zoneIdx) {
      zoneIdx = targetZone;
      addPopup(W / 2, 130, `ZONE: ${ZONES[zoneIdx].name.toUpperCase()}!`, ZONES[zoneIdx].accent);
      flashAlpha = 0.25;
      sfx.zoneUp();
    }

    // Speed & score climb
    speed = Math.min(820, 400 + score * 0.28 + (player.dashing ? 250 : 0));
    score += dt * (11 + speed * 0.018) * combo;
    bgScroll += speed * dt;

    // Dash timer & charge
    if (player.dashing) {
      player.dashTimer -= dt;
      if (player.dashTimer <= 0) {
        player.dashing = false;
      }
    } else {
      player.dashCharge = Math.min(100, player.dashCharge + dt * 9.5);
    }

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

    // Combo decay
    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    // Physics
    const gravity = keys.down && !player.grounded ? 2750 : 1850;
    player.vy += gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND_Y) {
      if (!player.grounded) {
        player.squashX = 1.24;
        player.squashY = 0.78;
        burst(player.x, GROUND_Y, "#cbd5e1", 5, 80);
      }
      player.y = GROUND_Y;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
      player.flipAngle = 0;
      player.ducking = keys.down;
    }
    if (player.flipAngle > 0) {
      player.flipAngle = Math.max(0, player.flipAngle - dt * 15);
    }

    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);
    player.runPhase += dt * (speed / 30);

    // Spawners
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      const baseGap = Math.max(0.72, 1.48 - score * 0.00055);
      spawnTimer = baseGap + Math.random() * 0.55;
    }
    pickupTimer -= dt;
    if (pickupTimer <= 0) {
      spawnPickup();
      pickupTimer = 1.05 + Math.random() * 0.9;
    }

    // Player hitbox (forgiving inner box so gameplay feels fair!)
    const pH = player.ducking && player.grounded ? 50 : 88;
    const pBox = {
      x: player.x - 16,
      y: player.y - pH + 10,
      w: 32,
      h: pH - 12
    };

    // Update obstacles
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speed * dt;
      if (o.x + o.w < -40) {
        obstacles.splice(i, 1);
        continue;
      }
      if (rectsHit(pBox, o)) {
        if (player.dashing) {
          // Smash through for bonus hype points!
          score += 35 * combo;
          player.dashCharge = Math.min(100, player.dashCharge + 6);
          burst(o.x + o.w / 2, o.y + o.h / 2, o.color, 18, 260);
          addPopup(o.x + o.w / 2, o.y, `SMASH +${35 * combo}`, "#ffffff");
          triggerShake(7, 0.16);
          hitstop = 0.035;
          sfx.smash();
          obstacles.splice(i, 1);
        } else if (player.invuln > 0) {
          continue;
        } else if (player.shield) {
          player.shield = false;
          player.invuln = 1.25;
          burst(player.x, player.y - 45, "#22d3ee", 20, 220);
          addPopup(player.x + 10, player.y - 98, "SHIELD SAVED!", "#22d3ee");
          triggerShake(7, 0.2);
          sfx.shieldBreak();
          obstacles.splice(i, 1);
        } else {
          burst(player.x, player.y - 45, "#fb7185", 22, 230);
          gameOver(o.type);
          return;
        }
      }
    }

    // Update pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.x -= speed * dt;
      if (pk.x + pk.r < -30) {
        pickups.splice(i, 1);
        continue;
      }
      const pkBox = { x: pk.x - pk.r, y: pk.y - pk.r, w: pk.r * 2, h: pk.r * 2 };
      if (rectsHit(pBox, pkBox)) {
        if (pk.type === "shield") {
          player.shield = true;
          addPopup(pk.x, pk.y - 20, "SHIELD ON!", "#22d3ee");
          sfx.grade();
        } else if (pk.type === "grade") {
          combo = Math.min(5, combo + 1);
          comboTimer = 4.5;
          score += 25 * combo;
          player.dashCharge = Math.min(100, player.dashCharge + 18);
          addPopup(pk.x, pk.y - 18, `A+! x${combo}`, "#34d399");
          sfx.grade();
        } else {
          score += 10 * combo;
          comboTimer = Math.max(comboTimer, 3.2);
          player.dashCharge = Math.min(100, player.dashCharge + 9);
          addPopup(pk.x, pk.y - 14, `+${10 * combo}`, "#fbbf24");
          sfx.pickup(combo);
        }
        burst(pk.x, pk.y, pk.color, 9, 130);
        pickups.splice(i, 1);
      }
    }

    // Particles & popups
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 480 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pp = popups[i];
      pp.y -= 52 * dt;
      pp.life -= dt;
      if (pp.life <= 0) popups.splice(i, 1);
    }

    updateHUD();
  }

  function rectsHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* Rendering */
  function render() {
    const z = ZONES[zoneIdx];
    ctx.save();

    if (shakeTime > 0) {
      const dx = (Math.random() - 0.5) * shakeMag * 2;
      const dy = (Math.random() - 0.5) * shakeMag * 2;
      ctx.translate(dx, dy);
    }

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, z.skyTop);
    sky.addColorStop(1, z.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle parallax background props per zone
    drawBackgroundProps(z);

    // Manga speed lines during Sigma Dash or Overdrive
    if (player.dashing || zoneIdx === 3) {
      ctx.save();
      ctx.strokeStyle = player.dashing ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.09)";
      ctx.lineWidth = player.dashing ? 2.5 : 1.5;
      for (let i = 0; i < 16; i++) {
        const y = ((i * 53 + time * 190) % (GROUND_Y - 10));
        const x = W - ((bgScroll * 2.2 + i * 170) % (W + 220));
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (player.dashing ? 160 : 90), y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Floor
    ctx.fillStyle = z.floor;
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.strokeStyle = z.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(W, GROUND_Y);
    ctx.stroke();

    // Moving floor perspective ticks
    ctx.strokeStyle = z.floorLine;
    ctx.lineWidth = 2;
    const step = 64;
    const offset = bgScroll % step;
    for (let x = -offset; x < W + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 2);
      ctx.lineTo(x - 28, H);
      ctx.stroke();
    }

    // Pickups
    pickups.forEach((pk) => {
      ctx.save();
      const bob = Math.sin(time * 6 + pk.x * 0.04) * 5;
      ctx.translate(pk.x, pk.y + bob);
      ctx.fillStyle = pk.color;
      ctx.shadowColor = pk.color;
      ctx.shadowBlur = 12;
      if (pk.type === "shield") {
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(14, -10);
        ctx.lineTo(11, 7);
        ctx.lineTo(0, 17);
        ctx.lineTo(-11, 7);
        ctx.lineTo(-14, -10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#08121e";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("S", 0, 4);
      } else if (pk.type === "grade") {
        roundRect(ctx, -16, -16, 32, 32, 7);
        ctx.fill();
        ctx.fillStyle = "#041c13";
        ctx.font = "900 15px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("A+", 0, 5);
      } else {
        // Play button spark icon
        ctx.beginPath();
        ctx.arc(0, 0, pk.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1a1200";
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(7, 0);
        ctx.lineTo(-4, 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    });

    // Obstacles
    obstacles.forEach((o) => {
      ctx.save();
      ctx.shadowColor = o.color;
      ctx.shadowBlur = 10;
      if (o.type === "mom") {
        // Floating phone alert warning — duck under!
        roundRect(ctx, o.x, o.y, o.w, o.h, 10);
        ctx.fillStyle = "#1b1116";
        ctx.fill();
        ctx.strokeStyle = o.color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = o.color;
        ctx.font = "900 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText("MOM CHECK", o.x + o.w / 2, o.y + 21);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 11px monospace";
        ctx.fillText("▼ DUCK ▼", o.x + o.w / 2, o.y + 38);
      } else if (o.type === "bag") {
        roundRect(ctx, o.x, o.y + 8, o.w, o.h - 8, 9);
        ctx.fillStyle = "#92400e";
        ctx.fill();
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        roundRect(ctx, o.x + 17, o.y, 24, 12, 4);
        ctx.stroke();
        ctx.fillStyle = "#fef3c7";
        ctx.font = "900 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("BAG!", o.x + o.w / 2, o.y + 32);
      } else if (o.type === "door") {
        roundRect(ctx, o.x, o.y, o.w, o.h, 6);
        ctx.fillStyle = "#2e1065";
        ctx.fill();
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(o.x + o.w - 11, o.y + o.h / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("LOCK", o.x + o.w / 2, o.y + 22);
      } else {
        // Pop quiz / F-grade block
        roundRect(ctx, o.x, o.y, o.w, o.h, 8);
        ctx.fillStyle = "#1f1215";
        ctx.fill();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#fca5a5";
        ctx.font = "900 22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(o.label, o.x + o.w / 2, o.y + o.h / 2 + 7);
      }
      ctx.restore();
    });

    // Player
    drawPlayer();

    // Particles
    particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.restore();
    });

    // Floating popups
    popups.forEach((pp) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 4;
      ctx.strokeText(pp.text, pp.x, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    });

    // Impact flash
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Crisp Pause overlay
    if (state === "paused") {
      ctx.fillStyle = "rgba(6,7,12,0.55)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 38px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", W / 2, H / 2 - 8);
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("Press P, Space, or Tap to Resume", W / 2, H / 2 + 24);
    }

    ctx.restore();
  }

  function drawBackgroundProps(z) {
    ctx.save();
    const slow = bgScroll * 0.25;
    if (z.prop === "lockers") {
      // School lockers & chalkboard silhouettes
      const w = 130;
      const off = slow % w;
      for (let x = -off; x < W + w; x += w) {
        ctx.fillStyle = "rgba(255,255,255,0.035)";
        ctx.fillRect(x + 12, GROUND_Y - 140, 86, 140);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 12, GROUND_Y - 140, 86, 140);
        ctx.fillRect(x + 26, GROUND_Y - 122, 24, 12);
        ctx.fillRect(x + 60, GROUND_Y - 122, 24, 12);
      }
    } else if (z.prop === "home") {
      // Warm window frames
      const w = 220;
      const off = slow % w;
      for (let x = -off; x < W + w; x += w) {
        ctx.fillStyle = "rgba(251,113,133,0.08)";
        roundRect(ctx, x + 30, 96, 120, 145, 8);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.strokeRect(x + 30, 96, 120, 145);
      }
    } else if (z.prop === "city") {
      // Neon skyline
      const bw = 96;
      const off = slow % bw;
      for (let i = 0; i < Math.ceil(W / bw) + 2; i++) {
        const idx = Math.floor(slow / bw) + i;
        const bh = 90 + ((idx * 73) % 190);
        const x = i * bw - off;
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fillRect(x + 4, GROUND_Y - bh, bw - 12, bh);
        ctx.fillStyle = "rgba(34,211,238,0.16)";
        for (let wy = GROUND_Y - bh + 18; wy < GROUND_Y - 24; wy += 24) {
          if ((idx + wy) % 3 !== 0) {
            ctx.fillRect(x + 18, wy, 14, 10);
            ctx.fillRect(x + 44, wy, 14, 10);
          }
        }
      }
    } else {
      // Manga radial focus bursts
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + time * 0.25;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + Math.cos(ang) * 260, H * 0.42 + Math.sin(ang) * 180);
        ctx.lineTo(W * 0.5 + Math.cos(ang) * 580, H * 0.42 + Math.sin(ang) * 380);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* Main RAF loop */
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* Event bindings */
  startBtn?.addEventListener("click", startGame);
  restartBtn?.addEventListener("click", startGame);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") {
      state = "paused";
      addPopup(W / 2, H / 2 - 20, "PAUSED — PRESS P", "#ffffff");
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "KeyP" && (state === "playing" || state === "paused")) {
      e.preventDefault();
      state = state === "playing" ? "paused" : "playing";
      if (state === "paused") addPopup(W / 2, H / 2 - 20, "PAUSED — PRESS P", "#ffffff");
      return;
    }

    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (state === "playing") {
        e.preventDefault();
        doJump();
      } else if (state === "paused" && e.code === "Space") {
        e.preventDefault();
        state = "playing";
      } else if (state === "over" && e.code === "Space") {
        e.preventDefault();
        startGame();
      }
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      if (state === "playing") { e.preventDefault(); setDuck(true); }
    } else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyD" || e.code === "KeyE") {
      if (state === "playing") { e.preventDefault(); doDash(); }
    }
  });

  document.addEventListener("keyup", (e) => {
    if (e.code === "ArrowDown" || e.code === "KeyS") setDuck(false);
  });

  /* Canvas touch/click controls */
  canvas.addEventListener("pointerdown", (e) => {
    if (state === "paused") { state = "playing"; return; }
    if (state !== "playing") return;
    touchStartY = e.clientY;
    doJump();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (state !== "playing" || touchStartY === null) return;
    if (e.clientY - touchStartY > 36) {
      setDuck(true);
    }
  });
  const endTouch = () => {
    touchStartY = null;
    setDuck(false);
  };
  canvas.addEventListener("pointerup", endTouch);
  canvas.addEventListener("pointercancel", endTouch);

  touchJumpBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); doJump(); });
  touchDuckBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); setDuck(true); });
  touchDuckBtn?.addEventListener("pointerup", () => setDuck(false));
  touchDuckBtn?.addEventListener("pointerleave", () => setDuck(false));
  touchDuckBtn?.addEventListener("pointercancel", () => setDuck(false));
  touchDashBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); doDash(); });

  /* Mute toggle */
  function updateMuteUI() {
    if (!muteBtn) return;
    muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON";
    muteBtn.setAttribute("aria-pressed", String(!muted));
  }
  muteBtn?.addEventListener("click", () => {
    muted = !muted;
    safeSet(STORAGE_MUTE, muted ? "1" : "0");
    updateMuteUI();
  });

  /* Fullscreen toggle */
  fullscreenBtn?.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      cabinetEl?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  /* Copy Score Flex for YouTube Comments */
  shareScoreBtn?.addEventListener("click", async () => {
    const val = Math.floor(score);
    const msg = `I scored ${val} pts (${getRank(val)}) in Halkuro: Shorts Rush! 🏆 Can anyone beat my high score? @Halkuro`;
    try {
      await navigator.clipboard.writeText(msg);
      shareScoreBtn.textContent = "Copied! Paste on YT";
    } catch {
      const ta = document.createElement("textarea");
      ta.value = msg;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      shareScoreBtn.textContent = "Copied! Paste on YT";
    }
    setTimeout(() => { shareScoreBtn.textContent = "Copy Score to Flex"; }, 2400);
  });
})();
