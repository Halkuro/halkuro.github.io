/* ==========================================================================
   Halkuro: Hide The Phone — 2 AM Reaction Stealth Game
   Hold to scroll Shorts & rack up Views · Release to fake-sleep before Mom bursts in!
   4 Nights: Easy · Medium · Hard · Sigma · Fake-outs + Sleepiness tension!
   Pure HTML5 Canvas + Procedural Web Audio SFX · Zero external assets
   ========================================================================== */

(() => {
  "use strict";

  const canvas = document.getElementById("phoneGameCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const cabinetEl = document.getElementById("phoneCabinet");
  const startOverlay = document.getElementById("phoneStartOverlay");
  const overOverlay = document.getElementById("phoneOverOverlay");
  const scoreEl = document.getElementById("phoneScore");
  const bestEl = document.getElementById("phoneBest");
  const livesEl = document.getElementById("phoneLives");
  const clockEl = document.getElementById("phoneClock");
  const streakEl = document.getElementById("phoneStreak");
  const sleepFill = document.getElementById("phoneSleepFill");
  const dangerFill = document.getElementById("phoneDangerFill");
  const statusEl = document.getElementById("phoneStatusText");
  const diffDescEl = document.getElementById("phoneDiffDesc");
  const startBtn = document.getElementById("phoneStartBtn");
  const restartBtn = document.getElementById("phoneRestartBtn");
  const switchDiffBtn = document.getElementById("phoneSwitchDiffBtn");
  const shareBtn = document.getElementById("phoneShareBtn");
  const muteBtn = document.getElementById("phoneMuteBtn");
  const scrollBtn = document.getElementById("phoneScrollBtn");
  const finalScoreEl = document.getElementById("phoneFinalScore");
  const finalBestEl = document.getElementById("phoneFinalBest");
  const finalClockEl = document.getElementById("phoneFinalClock");
  const deathLineEl = document.getElementById("phoneDeathLine");
  const newBestBadge = document.getElementById("phoneNewBestBadge");
  const diffButtons = [...document.querySelectorAll("[data-phone-diff]")];

  const W = 960;
  const H = 500;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const NIGHTS = {
    easy: { id: "easy", label: "EASY", color: "#34d399", lives: 3, fakeChance: 0.15, warnTime: 1.55, openTime: 1.5, drain: 9, mult: 1.0, minGap: 3.4, maxGap: 5.5, desc: "3 Lives · Clear footsteps · Rare fake-outs (×1.0)" },
    medium: { id: "medium", label: "MEDIUM", color: "#22d3ee", lives: 3, fakeChance: 0.32, warnTime: 1.2, openTime: 1.35, drain: 12, mult: 1.4, minGap: 2.6, maxGap: 4.6, desc: "3 Lives · Tricky fake-outs · Faster Mom checks (×1.4)" },
    hard: { id: "hard", label: "HARD", color: "#fbbf24", lives: 2, fakeChance: 0.45, warnTime: 0.92, openTime: 1.2, drain: 15, mult: 1.9, minGap: 1.9, maxGap: 3.8, desc: "2 Lives · Rapid handle jiggles · Double tension (×1.9)" },
    sigma: { id: "sigma", label: "SIGMA", color: "#ffffff", lives: 1, fakeChance: 0.56, warnTime: 0.72, openTime: 1.1, drain: 19, mult: 3.0, minGap: 1.35, maxGap: 2.9, desc: "1 Life · 2:59 AM Ninja Mode · Brutal fake-outs (×3.0)" }
  };

  const MOM_QUOTES = [
    "\"I SAW THE PHONE GLOW FROM THE HALLWAY!\"",
    "\"IT'S 2:14 AM! HAND OVER THE PHONE, MISTER!\"",
    "\"Why are you smiling at a blank pillow?\"",
    "\"You're grounded until next summer!\""
  ];

  let currentNight = safeGet("halkuro_phone_diff");
  if (!NIGHTS[currentNight]) currentNight = "medium";
  let muted = safeGet("halkuro_rush_mute") === "1";

  const bestKey = (id) => `halkuro_phone_best_${id}`;
  const getBest = (id = currentNight) => Number(safeGet(bestKey(id)) || 0);
  const setBest = (val, id = currentNight) => safeSet(bestKey(id), String(val));

  /* Procedural Web Audio SFX (footsteps, doorknob jiggle, heartbeat, busted slam!) */
  let audioCtx = null;
  function ensureAudio() {
    if (muted) return null;
    if (!audioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audioCtx = new AC(); }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function tone(freq, endFreq, dur, type = "triangle", vol = 0.09) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now); gain.gain.linearRampToValueAtTime(vol, now + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain); gain.connect(ac.destination); osc.start(now); osc.stop(now + dur + 0.02);
  }
  const sfx = {
    step: () => tone(95, 52, 0.09, "sine", 0.14),
    jiggle: () => { tone(420, 290, 0.06, "square", 0.07); setTimeout(() => tone(460, 270, 0.06, "square", 0.07), 85); },
    open: () => { tone(180, 68, 0.25, "sawtooth", 0.12); },
    clutch: () => { tone(523, 784, 0.1, "triangle", 0.09); setTimeout(() => tone(784, 1046, 0.14, "sine", 0.09), 65); },
    caught: () => { tone(240, 82, 0.38, "sawtooth", 0.14); setTimeout(() => tone(120, 58, 0.42, "square", 0.1), 120); },
    scrollTick: () => tone(700 + Math.random() * 180, 880, 0.04, "sine", 0.03)
  };

  /* State */
  let state = "menu"; // menu | playing | over
  let momState = "away"; // away | footsteps | jiggle | fakeout | open
  let momTimer = 3.0;
  let stepTick = 0;
  let isScrolling = false;
  let score = 0;
  let lives = 3;
  let streak = 0;
  let awake = 100; // if it hits 0 while hiding too long, you fall asleep!
  let minutesPast2 = 0;
  let time = 0;
  let scrollSfxTimer = 0;
  let clutchRewarded = false;
  let shakeTime = 0;
  let flashAlpha = 0;
  let popups = [];
  let floatingViews = [];
  let lastDeathReason = "caught";

  function selectNight(id) {
    if (!NIGHTS[id]) return;
    currentNight = id;
    safeSet("halkuro_phone_diff", id);
    diffButtons.forEach((b) => { const a = b.dataset.phoneDiff === id; b.classList.toggle("active", a); b.setAttribute("aria-pressed", String(a)); });
    if (diffDescEl) diffDescEl.textContent = NIGHTS[id].desc;
    if (bestEl) bestEl.textContent = String(getBest(id));
  }
  diffButtons.forEach((b) => b.addEventListener("click", () => selectNight(b.dataset.phoneDiff)));
  selectNight(currentNight);

  function formatClock() {
    const total = Math.floor(minutesPast2);
    const hrs = (2 + Math.floor(total / 60)) % 12 || 12;
    const mins = total % 60;
    return `${hrs}:${String(mins).padStart(2, "0")} AM`;
  }

  function addPopup(x, y, text, color = "#fff") {
    popups.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
  }

  function startNight() {
    ensureAudio();
    const n = NIGHTS[currentNight];
    state = "playing";
    momState = "away";
    momTimer = 2.6 + Math.random() * 1.4;
    isScrolling = false;
    score = 0;
    lives = n.lives;
    streak = 0;
    awake = 100;
    minutesPast2 = 0;
    clutchRewarded = false;
    popups = [];
    floatingViews = [];
    startOverlay.classList.add("hidden");
    overOverlay.classList.add("hidden");
    updateHUD();
  }

  function loseGame(reason) {
    state = "over";
    isScrolling = false;
    lastDeathReason = reason;
    const finalInt = Math.floor(score);
    const prev = getBest(currentNight);
    const isNew = finalInt > prev;
    if (isNew) setBest(finalInt, currentNight);
    finalScoreEl.textContent = String(finalInt);
    finalBestEl.textContent = String(Math.max(finalInt, prev));
    finalClockEl.textContent = `${NIGHTS[currentNight].label} · ${formatClock()}`;
    deathLineEl.textContent = reason === "sleep"
      ? "You pretended to sleep for too long and actually fell asleep! 😴"
      : MOM_QUOTES[Math.floor(Math.random() * MOM_QUOTES.length)];
    newBestBadge.classList.toggle("hidden", !isNew);
    overOverlay.classList.remove("hidden");
    updateHUD();
  }

  function takeHit() {
    lives--;
    streak = 0;
    shakeTime = 0.45;
    flashAlpha = 0.55;
    sfx.caught();
    addPopup(W * 0.5, H * 0.36, "CAUGHT! 😱", "#fb7185");
    if (lives <= 0) {
      loseGame("caught");
    } else {
      momState = "away";
      momTimer = 2.8;
    }
  }

  function updateHUD() {
    const n = NIGHTS[currentNight];
    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(getBest(currentNight));
    livesEl.textContent = "❤️".repeat(Math.max(0, lives)) + "🖤".repeat(Math.max(0, n.lives - lives));
    clockEl.textContent = formatClock();
    streakEl.textContent = `${streak}×`;
    sleepFill.style.width = `${Math.max(0, Math.min(100, awake))}%`;
    const danger = momState === "open" ? 100 : momState === "jiggle" ? 82 : momState === "footsteps" ? 48 : momState === "fakeout" ? 18 : 8;
    dangerFill.style.width = `${danger}%`;
    if (statusEl) {
      if (momState === "open") { statusEl.textContent = "🚨 DOOR OPEN! HIDE!"; statusEl.style.color = "#fb7185"; }
      else if (momState === "jiggle") { statusEl.textContent = "⚠️ DOORKNOB JIGGLING!"; statusEl.style.color = "#fbbf24"; }
      else if (momState === "footsteps") { statusEl.textContent = "👣 FOOTSTEPS OUTSIDE…"; statusEl.style.color = "#f97316"; }
      else if (momState === "fakeout") { statusEl.textContent = "😮‍💨 PHEW! FAKE-OUT!"; statusEl.style.color = "#34d399"; }
      else { statusEl.textContent = isScrolling ? "📱 SCROLLING VIRAL SHORTS" : "😴 PRETENDING TO SLEEP"; statusEl.style.color = isScrolling ? "#22d3ee" : "#94a3b8"; }
    }
    if (scrollBtn) {
      scrollBtn.textContent = isScrolling ? "RELEASE TO HIDE!" : "HOLD TO SCROLL SHORTS";
      scrollBtn.classList.toggle("scrolling", isScrolling);
    }
  }

  function update(dt) {
    time += dt;
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.1);
    if (state !== "playing") return;

    const n = NIGHTS[currentNight];
    minutesPast2 += dt * 1.9;

    // Risk-reward scoring vs sleepiness meter
    if (isScrolling) {
      const mult = n.mult * (1 + Math.min(streak, 6) * 0.2) * (momState === "footsteps" || momState === "jiggle" ? 1.8 : 1);
      score += dt * 38 * mult;
      awake = Math.min(100, awake + dt * 28);
      scrollSfxTimer -= dt;
      if (scrollSfxTimer <= 0) {
        sfx.scrollTick();
        scrollSfxTimer = 0.22;
        floatingViews.push({ x: 320 + (Math.random() - 0.5) * 34, y: 268, text: momState === "jiggle" ? "RISK ++" : "+VIEW", life: 0.75, color: momState === "jiggle" ? "#fbbf24" : "#22d3ee" });
      }
    } else {
      awake -= n.drain * dt;
      if (awake <= 0) {
        loseGame("sleep");
        return;
      }
    }

    // Mom AI State Machine
    momTimer -= dt;
    if (momState === "away") {
      if (momTimer <= 0) {
        momState = "footsteps";
        momTimer = n.warnTime * 0.95;
        stepTick = 0;
        clutchRewarded = false;
        sfx.step();
      }
    } else if (momState === "footsteps") {
      stepTick += dt;
      if (stepTick >= 0.42) { stepTick = 0; sfx.step(); }
      if (momTimer <= 0) {
        if (Math.random() < n.fakeChance) {
          momState = "fakeout";
          momTimer = 1.05;
          addPopup(W * 0.72, 190, "WALKED PAST!", "#34d399");
        } else {
          momState = "jiggle";
          momTimer = n.warnTime * 0.68;
          sfx.jiggle();
        }
      }
    } else if (momState === "jiggle") {
      if (momTimer <= 0) {
        momState = "open";
        momTimer = n.openTime;
        sfx.open();
        flashAlpha = 0.22;
      }
    } else if (momState === "open") {
      if (isScrolling) {
        takeHit();
        return;
      } else if (!clutchRewarded) {
        clutchRewarded = true;
        streak++;
        const bonus = Math.round(90 * n.mult * (1 + streak * 0.15));
        score += bonus;
        addPopup(330, 175, `CLUTCH! +${bonus}`, "#34d399");
        sfx.clutch();
      }
      if (momTimer <= 0) {
        momState = "away";
        momTimer = n.minGap + Math.random() * (n.maxGap - n.minGap);
      }
    } else if (momState === "fakeout") {
      if (momTimer <= 0) {
        momState = "away";
        momTimer = n.minGap + Math.random() * (n.maxGap - n.minGap) * 0.8;
      }
    }

    for (let i = popups.length - 1; i >= 0; i--) { popups[i].y -= 42 * dt; popups[i].life -= dt; if (popups[i].life <= 0) popups.splice(i, 1); }
    for (let i = floatingViews.length - 1; i >= 0; i--) { floatingViews[i].y -= 46 * dt; floatingViews[i].life -= dt; if (floatingViews[i].life <= 0) floatingViews.splice(i, 1); }
    updateHUD();
  }

  function roundRect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + rr, y); c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr); c.arcTo(x, y + h, x, y, rr); c.arcTo(x, y, x + w, y, rr); c.closePath();
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 14);

    // Cozy midnight bedroom wall
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b0f1f");
    bg.addColorStop(1, "#151a30");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Floor
    ctx.fillStyle = "#0e1222"; ctx.fillRect(0, 390, W, H - 390);
    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 390); ctx.lineTo(W, 390); ctx.stroke();

    // Window with crescent moon
    ctx.fillStyle = "#050914"; ctx.strokeStyle = "#334155"; ctx.lineWidth = 5;
    roundRect(ctx, 74, 58, 170, 150, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(178, 108, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#050914"; ctx.beginPath(); ctx.arc(187, 102, 19, 0, Math.PI * 2); ctx.fill();

    // Poster silhouette
    ctx.fillStyle = "#191f38"; ctx.strokeStyle = "rgba(139,109,255,0.35)"; ctx.lineWidth = 2;
    roundRect(ctx, 320, 74, 96, 128, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8b6dff"; ctx.font = "900 13px monospace"; ctx.textAlign = "center"; ctx.fillText("HALKURO", 368, 134); ctx.font = "700 10px monospace"; ctx.fillStyle = "#94a3b8"; ctx.fillText("STUDIO", 368, 152);

    // Alarm clock nightstand
    ctx.fillStyle = "#1e243b"; roundRect(ctx, 498, 304, 118, 92, 6); ctx.fill();
    ctx.fillStyle = "#070910"; roundRect(ctx, 514, 268, 86, 38, 6); ctx.fill();
    ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "900 16px monospace"; ctx.textAlign = "center"; ctx.fillText(formatClock().replace(" AM", ""), 557, 293);

    // Bedroom Door (right side) with dynamic hallway light & Mom!
    const doorX = 684, doorY = 92, doorW = 166, doorH = 298;
    const jiggleX = momState === "jiggle" ? Math.sin(time * 55) * 4 : 0;

    // Hallway doorway light beam when open or footsteps!
    if (momState === "open") {
      const beam = ctx.createLinearGradient(doorX + doorW, doorY, 120, 420);
      beam.addColorStop(0, "rgba(255, 232, 160, 0.72)");
      beam.addColorStop(1, "rgba(255, 232, 160, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(doorX, doorY); ctx.lineTo(doorX, doorY + doorH); ctx.lineTo(80, 460); ctx.lineTo(80, 210); ctx.closePath(); ctx.fill();

      // Open door interior + Mom silhouette
      ctx.fillStyle = "#ffe8a0"; ctx.fillRect(doorX, doorY, doorW, doorH);
      ctx.fillStyle = "#18101c";
      ctx.beginPath(); ctx.arc(doorX + 78, doorY + 95, 36, 0, Math.PI * 2); ctx.fill();
      roundRect(ctx, doorX + 26, doorY + 132, 104, 166, 26); ctx.fill();
      // Glowing angry eyes
      ctx.fillStyle = "#fb7185";
      ctx.fillRect(doorX + 60, doorY + 90, 12, 6);
      ctx.fillRect(doorX + 84, doorY + 90, 12, 6);
      // Swung door edge
      ctx.fillStyle = "#312438"; ctx.fillRect(doorX + doorW - 22, doorY, 22, doorH);
    } else {
      ctx.fillStyle = "#262033"; ctx.strokeStyle = momState === "jiggle" ? "#fbbf24" : "#475569"; ctx.lineWidth = 4;
      roundRect(ctx, doorX + jiggleX, doorY, doorW, doorH, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(doorX + 28 + jiggleX, doorY + 158, 9, 0, Math.PI * 2); ctx.fill();

      // Light crack under the door!
      if (momState === "footsteps" || momState === "jiggle") {
        ctx.fillStyle = "rgba(255, 220, 120, 0.78)";
        ctx.fillRect(doorX, doorY + doorH - 6, doorW, 6);
        // Shadows of Mom's feet pacing!
        ctx.fillStyle = "#090a0d";
        const pace = Math.sin(time * 9) * 18;
        ctx.fillRect(doorX + 52 + pace, doorY + doorH - 7, 24, 7);
        ctx.fillRect(doorX + 94 + pace, doorY + doorH - 7, 24, 7);
      }
    }

    // Bed frame & pillow (left/center)
    ctx.fillStyle = "#1c2238"; roundRect(ctx, 74, 294, 396, 108, 12); ctx.fill();
    ctx.fillStyle = "#cbd5e1"; roundRect(ctx, 88, 256, 118, 48, 16); ctx.fill();

    // Halkuro Avatar in Bed!
    const hx = 285, hy = isScrolling ? 242 : 292;
    if (isScrolling) {
      // Sitting up glowing cyan from phone screen!
      const glow = ctx.createRadialGradient(344, 260, 8, 344, 260, 130);
      glow.addColorStop(0, "rgba(34, 211, 238, 0.48)");
      glow.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(344, 260, 130, 0, Math.PI * 2); ctx.fill();

      // Hoodie torso
      ctx.fillStyle = "#090a0d"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5;
      roundRect(ctx, hx - 28, hy + 18, 56, 56, 12); ctx.fill(); ctx.stroke();

      // Head + iconic black spiky hair + shades
      ctx.fillStyle = "#08080a"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(hx - 28, hy); ctx.lineTo(hx - 36, hy - 14); ctx.lineTo(hx - 24, hy - 20); ctx.lineTo(hx - 14, hy - 34);
      ctx.lineTo(hx + 2, hy - 26); ctx.lineTo(hx + 16, hy - 34); ctx.lineTo(hx + 28, hy - 16); ctx.lineTo(hx + 34, hy - 4); ctx.lineTo(hx + 22, hy + 4);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 2.2;
      roundRect(ctx, hx - 22, hy - 14, 44, 40, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#050507"; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.6;
      roundRect(ctx, hx - 18, hy - 3, 17, 11, 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, hx + 3, hy - 3, 17, 11, 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#090a0d"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(hx - 4, hy + 15); ctx.quadraticCurveTo(hx + 4, hy + 20, hx + 10, hy + 13); ctx.stroke();

      // Glowing Smartphone!
      ctx.fillStyle = "#22d3ee"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      roundRect(ctx, hx + 46, hy + 8, 22, 38, 4); ctx.fill(); ctx.stroke();
    } else {
      // Hiding flat under the blanket pretending to sleep!
      ctx.fillStyle = "#08080a"; ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(178, 274, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; roundRect(ctx, 166, 268, 26, 20, 6); ctx.fill();
      ctx.fillStyle = "#050507"; ctx.fillRect(172, 274, 14, 4);
      ctx.fillStyle = "#94a3b8"; ctx.font = "900 18px monospace"; ctx.textAlign = "center";
      ctx.fillText("Z", 216 + Math.sin(time * 3) * 4, 240);
      ctx.fillText("z", 232 + Math.cos(time * 3) * 4, 220);
    }

    // Blanket over legs
    ctx.fillStyle = "#4338ca"; ctx.strokeStyle = "#818cf8"; ctx.lineWidth = 2;
    roundRect(ctx, isScrolling ? 132 : 168, 286, isScrolling ? 336 : 300, 62, 18); ctx.fill(); ctx.stroke();

    // Floating +VIEW popups
    floatingViews.forEach((v) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, v.life / 0.75);
      ctx.fillStyle = v.color; ctx.font = "900 13px monospace"; ctx.textAlign = "center"; ctx.fillText(v.text, v.x, v.y);
      ctx.restore();
    });
    popups.forEach((p) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = "900 22px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    });

    if (flashAlpha > 0) { ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`; ctx.fillRect(0, 0, W, H); }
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

  /* Controls: Hold Space / Touch / Button to Scroll · Release to Hide! */
  function setScroll(on) { if (state !== "playing") return; isScrolling = on; }
  startBtn?.addEventListener("click", startNight);
  restartBtn?.addEventListener("click", startNight);
  switchDiffBtn?.addEventListener("click", () => { overOverlay.classList.add("hidden"); startOverlay.classList.remove("hidden"); state = "menu"; });

  canvas.addEventListener("pointerdown", (e) => { if (state === "playing") { e.preventDefault(); setScroll(true); } });
  window.addEventListener("pointerup", () => setScroll(false));
  window.addEventListener("pointercancel", () => setScroll(false));
  scrollBtn?.addEventListener("pointerdown", (e) => { e.preventDefault(); setScroll(true); });
  scrollBtn?.addEventListener("pointerup", () => setScroll(false));
  scrollBtn?.addEventListener("pointerleave", () => setScroll(false));

  document.addEventListener("keydown", (e) => {
    if (cabinetEl.classList.contains("hidden")) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (state === "playing") { e.preventDefault(); setScroll(true); }
      else if (state === "over" && e.code === "Space") { e.preventDefault(); startNight(); }
    }
  });
  document.addEventListener("keyup", (e) => { if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") setScroll(false); });

  const updateMuteUI = () => { if (muteBtn) muteBtn.textContent = muted ? "SFX: OFF" : "SFX: ON"; };
  updateMuteUI();
  muteBtn?.addEventListener("click", () => { muted = !muted; safeSet("halkuro_rush_mute", muted ? "1" : "0"); updateMuteUI(); });

  shareBtn?.addEventListener("click", async () => {
    const msg = `I survived until ${formatClock()} with ${Math.floor(score)} views on ${NIGHTS[currentNight].label} night in Halkuro: Hide The Phone! 📱 Can you beat Mom on SIGMA? @Halkuro`;
    try { await navigator.clipboard.writeText(msg); } catch { const ta = document.createElement("textarea"); ta.value = msg; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    shareBtn.textContent = "Copied! Paste on YT";
    setTimeout(() => { shareBtn.textContent = "Copy Score to Flex"; }, 2200);
  });
})();
