/* ==========================================================================
   Halkuro Studio — Interactive Client Logic
   Zero dependencies · Pure ES6+ · Local theme persistence only
   ========================================================================== */

(() => {
  "use strict";

  const SHORTS_DATA = [
    {
      title: "Hiding My Phone From Mom Went Wrong 😂",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "📱",
      desc: "Trying to sneak a late-night phone session turns into a stealth mission where Mom always spots the glow."
    },
    {
      title: "Grandma Vs Kidnapper 😱",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "👵",
      desc: "Someone picked the absolute wrong grandma to mess with—instant karma in under 60 seconds."
    },
    {
      title: "He Stole My Test Grade 😱",
      series: "school",
      seriesLabel: "School & Exams",
      emoji: "📝",
      desc: "Switching papers sounded like a genius move… until the teacher announced whose score actually got swapped."
    },
    {
      title: "Every Smile Adds 1 Year To Your Life 😅",
      series: "roblox",
      seriesLabel: "Roblox Stories",
      emoji: "😁",
      desc: "A wild Roblox storytelling twist where one simple smile suddenly decides everybody's fate."
    },
    {
      title: "He Cheated By Studying",
      series: "school",
      seriesLabel: "School & Exams",
      emoji: "🧠",
      desc: "The biggest plot twist in school history: accidentally memorizing the whole textbook just to beat the system."
    },
    {
      title: "When You Cheat Off The Smartest Kid In Class",
      series: "school",
      seriesLabel: "School & Exams",
      emoji: "👀",
      desc: "Copying answers sounds foolproof—until you realize there’s one massive detail you definitely missed."
    },
    {
      title: "My Dog Ate My Google Doc!",
      series: "school",
      seriesLabel: "School & Exams",
      emoji: "💻",
      desc: "Updating the oldest school excuse on Earth for the digital era—and watching the teacher react."
    },
    {
      title: "Tricking Mom Went Wrong",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "🏠",
      desc: "A clever home prank backfires instantaneously because moms always see three moves ahead."
    },
    {
      title: "He Locked His Mom Outside",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "🔑",
      desc: "One tiny mistake at the front door turns an ordinary afternoon into a full-blown survival scenario."
    },
    {
      title: "Dad Did My Science Project… And Won",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "🌋",
      desc: "When Dad takes over the school science fair, things escalate from cardboard volcanoes to unexpected glory."
    },
    {
      title: "He Stole The WRONG Grandpa's Bag…",
      series: "family",
      seriesLabel: "Family Chaos",
      emoji: "🎒",
      desc: "A case of mistaken luggage delivers an unforgettable twist that nobody saw coming."
    },
    {
      title: "The Tree That Got Arrested",
      series: "history",
      seriesLabel: "Wild History",
      emoji: "🌳",
      desc: "Wait—can a literal tree actually get placed under arrest? History gets stranger than fiction."
    },
    {
      title: "The Lawyer Who Defended Rats ⚖️",
      series: "history",
      seriesLabel: "Wild History",
      emoji: "⚖️",
      desc: "The bizarre courtroom tale of a real legal mind who used clever arguments to defend rodents on trial."
    },
    {
      title: "The Corpse That Fooled Hitler",
      series: "history",
      seriesLabel: "Wild History",
      emoji: "🕵️",
      desc: "One of the wildest wartime deception stories ever pulled off—packed into a punchy vertical retelling."
    },
    {
      title: "Roblox Storytelling & Comedy Clips",
      series: "roblox",
      seriesLabel: "Roblox Stories",
      emoji: "🎮",
      desc: "High-energy gameplay moments and character-driven Roblox shorts crafted for laughs and fast replays."
    }
  ];

  const PIPELINE_STAGES = [
    {
      pill: "STAGE 01 OF 06",
      role: "IDEATION & VALIDATION",
      title: "Concept & Hook Discovery",
      desc: "Every video starts with curiosity-driven ideas—wild real-world history, relatable school moments, family plot twists, or Roblox scenarios. Only concepts that establish instant stakes inside the first two seconds move forward.",
      effort: "15% of total effort",
      percent: 15,
      checks: [
        "Filter ideas by instant relatability or surprise factor",
        "Test whether the title sparks an immediate question",
        "Lock in one clear comic escalation before writing"
      ],
      artifact: "Approved 1-line hook + twist premise"
    },
    {
      pill: "STAGE 02 OF 06",
      role: "NARRATIVE DESIGN",
      title: "Script & Punchline Timing",
      desc: "Scripts are written tightly for vertical pacing: cold open immediately into action, short punchy sentences, escalating chaos, and a crisp payoff line that makes viewers want to replay or comment.",
      effort: "20% of total effort",
      percent: 32,
      checks: [
        "Cut intros, throat-clearing, and dead-air phrasing",
        "Mark comedic pauses, zooms, and SFX cue beats",
        "Verify every sentence pushes the story forward"
      ],
      artifact: "Tight beat-by-beat short-form script"
    },
    {
      pill: "STAGE 03 OF 06",
      role: "PERFORMANCE CAPTURE",
      title: "Voiceover Recording",
      desc: "The voice track drives the entire rhythm of a Halkuro short. Clear articulation, expressive energy, and snappy cadence keep viewers locked in even on tiny phone speakers.",
      effort: "15% of total effort",
      percent: 48,
      checks: [
        "Record expressive takes matching each character mood",
        "Trim long breaths for brisk modern Shorts pacing",
        "Normalize loudness so the voice leads clearly"
      ],
      artifact: "Clean lead narration track (0 dB anchor)"
    },
    {
      pill: "STAGE 04 OF 06",
      role: "VISUAL DIRECTION",
      title: "Scene Blocking & Animation",
      desc: "Visuals translate every spoken joke into readable silhouettes, expressive reactions, and fast camera shifts tailored specifically for the 9:16 vertical phone frame.",
      effort: "28% of total effort",
      percent: 76,
      checks: [
        "Stage characters clearly away from platform UI overlays",
        "Sync facial reactions and visual gags to exact word beats",
        "Keep scenes bright, legible, and easy to follow at a glance"
      ],
      artifact: "Timed 9:16 animated visual sequence"
    },
    {
      pill: "STAGE 05 OF 06",
      role: "SOUND ENGINEERING",
      title: "Voice-First Audio Mix",
      desc: "Music sets the vibe and SFX amplify the jokes—without ever fighting the narrator. Background beds and effects are carefully ducked around half the voiceover level for effortless listening.",
      effort: "12% of total effort",
      percent: 88,
      checks: [
        "Keep voiceover crystal clear above every layer",
        "Balance music & SFX at roughly half the voice level",
        "Accent twists with crisp whooshes, dings, and comedic hits"
      ],
      artifact: "Balanced stereo master mix"
    },
    {
      pill: "STAGE 06 OF 06",
      role: "RELEASE ENGINEERING",
      title: "QA Review & Vertical Export",
      desc: "Before shipping to @Halkuro, the final render passes a strict watch-through on phone proportions: hook check, caption legibility, ending loop polish, and crisp MP4 encoding.",
      effort: "10% of total effort",
      percent: 100,
      checks: [
        "Check first 2 seconds for instant scroll-stopping clarity",
        "Verify audio sync, pacing flow, and zero clipping",
        "Export clean 1080×1920 vertical MP4 for @Halkuro/shorts"
      ],
      artifact: "Published YouTube Short on @Halkuro"
    }
  ];

  const MIX_PRESETS = {
    dialogue: { vo: 100, bgm: 45, sfx: 50, note: "Preset: Balanced narration clarity · bed ducked cleanly below dialogue." },
    comedy: { vo: 100, bgm: 38, sfx: 56, note: "Preset: Snappy comedic accents · crisp SFX pops right on punchlines." },
    action: { vo: 100, bgm: 54, sfx: 58, note: "Preset: Dramatic history build · elevated tension without burying voice." }
  };

  const CONSOLE_CAPTIONS = [
    { series: "School & Exams", text: "“Wait… he cheated by actually studying?!”" },
    { series: "Wild History", text: "“Hold on—they really put a TREE under arrest?!”" },
    { series: "Family Chaos", text: "“He locked his mom outside… big mistake.”" },
    { series: "Roblox Stories", text: "“One tiny move turned the lobby upside down.”" }
  ];

  /* Helpers */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function showToast(msg) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  const STORAGE_THEME = "halkuro_theme";
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* Theme Toggle */
  const rootEl = document.documentElement;
  const themeMeta = $('meta[name="theme-color"]');
  function applyTheme(theme) {
    rootEl.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#f6f7fb" : "#090a0f");
  }
  const savedTheme = safeGet(STORAGE_THEME);
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
  }
  $("#themeToggle")?.addEventListener("click", () => {
    const next = rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    safeSet(STORAGE_THEME, next);
    showToast(next === "dark" ? "Studio Dark enabled" : "Studio Light enabled");
  });

  /* Sticky Navbar & Scroll Progress */
  const navbar = $("#navbar");
  const progressBar = $("#scrollProgress");
  function handleScroll() {
    const y = window.scrollY;
    navbar?.classList.toggle("scrolled", y > 24);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && max > 0) {
      progressBar.style.width = `${Math.min(100, (y / max) * 100)}%`;
    }
  }
  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  /* Mobile Menu */
  const mobileBtn = $("#mobileMenuBtn");
  const mobileDrawer = $("#mobileDrawer");
  mobileBtn?.addEventListener("click", () => {
    const open = mobileDrawer.classList.toggle("open");
    mobileBtn.setAttribute("aria-expanded", String(open));
    mobileDrawer.setAttribute("aria-hidden", String(!open));
  });
  $$("#mobileDrawer a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileDrawer.classList.remove("open");
      mobileBtn.setAttribute("aria-expanded", "false");
      mobileDrawer.setAttribute("aria-hidden", "true");
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mobileDrawer?.classList.contains("open")) {
      mobileDrawer.classList.remove("open");
      mobileBtn?.setAttribute("aria-expanded", "false");
      mobileDrawer.setAttribute("aria-hidden", "true");
    }
  });

  /* Scroll Reveal Observer */
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => io.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("visible"));
  }

  /* Animated Stat Counters */
  const counterEls = $$("[data-count]");
  if ("IntersectionObserver" in window && counterEls.length) {
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.count);
          const suffix = el.dataset.suffix || "";
          const duration = 900;
          const start = performance.now();
          const tick = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${Math.round(target * eased)}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          countObserver.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );
    counterEls.forEach((el) => countObserver.observe(el));
  }

  /* Hero Console Caption Rotator */
  const consoleCaption = $("#consoleCaption");
  const consoleSeries = $("#consoleSeries");
  let captionIdx = 0;
  setInterval(() => {
    if (!consoleCaption || !consoleSeries) return;
    captionIdx = (captionIdx + 1) % CONSOLE_CAPTIONS.length;
    consoleCaption.style.opacity = "0";
    setTimeout(() => {
      consoleCaption.textContent = CONSOLE_CAPTIONS[captionIdx].text;
      consoleSeries.textContent = CONSOLE_CAPTIONS[captionIdx].series;
      consoleCaption.style.opacity = "1";
    }, 220);
  }, 3600);

  /* Shorts Catalog Render + Auto-Sync + Safe DOM Builder + Filter + Modal */
  const DEFAULT_SHORTS_URL = "https://www.youtube.com/@Halkuro/shorts";
  let catalogItems = [...SHORTS_DATA];
  const shortsGrid = $("#shortsGrid");
  const shortsEmpty = $("#shortsEmpty");
  const shortSearch = $("#shortSearch");
  const syncTextEl = $("#shortsSyncText");
  let activeFilter = "all";

  function safeYouTubeUrl(url) {
    if (typeof url !== "string") return DEFAULT_SHORTS_URL;
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:" && (parsed.hostname === "www.youtube.com" || parsed.hostname === "youtube.com" || parsed.hostname === "youtu.be")) {
        return parsed.href;
      }
    } catch {}
    return DEFAULT_SHORTS_URL;
  }

  function classifySeries(title) {
    const t = String(title || "").toLowerCase();
    if (/exam|test|grade|school|class|teacher|professor|homework|study|doc/.test(t)) {
      return { series: "school", seriesLabel: "School & Exams", emoji: "📝" };
    }
    if (/mom|dad|grandma|grandpa|family|house|brother|sister|phone|parent|home|kidnapper/.test(t)) {
      return { series: "family", seriesLabel: "Family Chaos", emoji: "😂" };
    }
    if (/history|hitler|rats|tree|arrested|lawyer|war|king|empire|ancient|true story/.test(t)) {
      return { series: "history", seriesLabel: "Wild History", emoji: "⚖️" };
    }
    return { series: "roblox", seriesLabel: "Roblox Stories", emoji: "🎮" };
  }

  function formatSyncDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function renderShorts() {
    if (!shortsGrid) return;
    const query = (shortSearch?.value || "").trim().toLowerCase();
    const filtered = catalogItems.filter((item) => {
      const matchCat = activeFilter === "all" || item.series === activeFilter;
      const matchQ =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.seriesLabel.toLowerCase().includes(query) ||
        item.desc.toLowerCase().includes(query);
      return matchCat && matchQ;
    });

    shortsGrid.innerHTML = "";
    shortsEmpty?.classList.toggle("hidden", filtered.length > 0);

    const frag = document.createDocumentFragment();
    filtered.forEach((item) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "short-card";

      const thumb = document.createElement("div");
      const allowedSeries = ["school", "family", "history", "roblox"].includes(item.series) ? item.series : "roblox";
      thumb.className = `short-thumb thumb-${allowedSeries}`;

      const thumbTop = document.createElement("div");
      thumbTop.className = "thumb-top";

      const tag = document.createElement("span");
      tag.className = "thumb-tag";
      tag.textContent = item.seriesLabel.toUpperCase();

      const play = document.createElement("span");
      play.className = "thumb-play";
      play.setAttribute("aria-hidden", "true");
      play.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><polygon points="8 5 19 12 8 19 8 5"></polygon></svg>';

      thumbTop.append(tag, play);

      const emoji = document.createElement("span");
      emoji.className = "thumb-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = item.emoji || "🎬";

      thumb.append(thumbTop, emoji);

      const body = document.createElement("div");
      body.className = "short-body";

      const h3 = document.createElement("h3");
      h3.textContent = item.title;

      const p = document.createElement("p");
      p.textContent = item.desc;

      const foot = document.createElement("div");
      foot.className = "short-foot";
      const fLeft = document.createElement("span");
      fLeft.textContent = item.published ? `Published ${item.published}` : "@Halkuro Short";
      const fRight = document.createElement("span");
      fRight.textContent = "Details →";
      foot.append(fLeft, fRight);

      body.append(h3, p, foot);
      card.append(thumb, body);
      card.addEventListener("click", () => openModal(item));
      frag.appendChild(card);
    });
    shortsGrid.appendChild(frag);
  }

  async function loadAutoSyncedShorts() {
    if (location.protocol === "file:") return;
    try {
      const res = await fetch("./shorts-data.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data.items) || !data.items.length) return;

      const seen = new Set();
      const synced = data.items
        .filter((it) => it && typeof it.title === "string" && it.title.trim())
        .map((it) => {
          const meta = classifySeries(it.title);
          const niceDate = formatSyncDate(it.publishedAt);
          return {
            title: it.title.trim(),
            series: meta.series,
            seriesLabel: meta.seriesLabel,
            emoji: meta.emoji,
            desc: (it.summary && String(it.summary).trim()) || "Latest upload automatically synced from the official @Halkuro YouTube channel.",
            url: safeYouTubeUrl(it.url),
            published: niceDate
          };
        })
        .filter((it) => {
          const key = it.title.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });

      if (synced.length) {
        // Keep up to 12 items: newest auto-synced first, filled with curated classics
        const merged = [...synced];
        SHORTS_DATA.forEach((classic) => {
          if (merged.length < 12 && !seen.has(classic.title.toLowerCase())) {
            merged.push(classic);
          }
        });
        catalogItems = merged.slice(0, 12);
        renderShorts();
        if (syncTextEl) {
          const updated = formatSyncDate(data.updatedAt);
          syncTextEl.textContent = updated
            ? `Auto-synced from @Halkuro · Updated ${updated}`
            : "Auto-synced from @Halkuro YouTube feed";
        }
      }
    } catch {
      /* Gracefully keep built-in catalog when offline */
    }
  }

  function setFilter(filter) {
    activeFilter = filter;
    $$(".filter-btn").forEach((b) => {
      const active = b.dataset.filter === filter;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderShorts();
  }

  $$(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });
  $$("[data-jump-filter]").forEach((link) => {
    link.addEventListener("click", () => setFilter(link.dataset.jumpFilter));
  });
  shortSearch?.addEventListener("input", renderShorts);
  $("#resetFilterBtn")?.addEventListener("click", () => {
    if (shortSearch) shortSearch.value = "";
    setFilter("all");
  });
  renderShorts();
  loadAutoSyncedShorts();

  /* Short Modal */
  const modal = $("#shortModal");
  function openModal(item) {
    if (!modal) return;
    const allowedSeries = ["school", "family", "history", "roblox"].includes(item.series) ? item.series : "roblox";
    const banner = $("#modalBanner");
    banner.className = `modal-banner thumb-${allowedSeries}`;
    $("#modalCategory").textContent = item.seriesLabel.toUpperCase();
    $("#modalIcon").textContent = item.emoji || "🎬";
    $("#modalTitle").textContent = item.title;
    $("#modalDesc").textContent = item.desc;
    const watchBtn = $("#modalWatchBtn");
    if (watchBtn) watchBtn.setAttribute("href", safeYouTubeUrl(item.url));
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    $("#modalClose")?.focus();
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  $("#modalClose")?.addEventListener("click", closeModal);
  $("#modalCloseBtn")?.addEventListener("click", closeModal);
  modal?.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  /* Production Pipeline Interactive Switcher */
  function renderStage(idx) {
    const s = PIPELINE_STAGES[idx];
    if (!s) return;
    $("#stagePill").textContent = s.pill;
    $("#stageRole").textContent = s.role;
    $("#stageTitle").textContent = s.title;
    $("#stageDesc").textContent = s.desc;
    $("#stageEffort").textContent = s.effort;
    $("#stageProgressFill").style.width = `${s.percent}%`;
    $("#stageArtifact").textContent = s.artifact;

    const list = $("#stageChecklist");
    list.innerHTML = "";
    s.checks.forEach((c) => {
      const li = document.createElement("li");
      li.textContent = c;
      list.appendChild(li);
    });

    $$(".step-tab").forEach((tab) => {
      const active = Number(tab.dataset.step) === idx;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }
  $$(".step-tab").forEach((tab) => {
    tab.addEventListener("click", () => renderStage(Number(tab.dataset.step)));
  });
  renderStage(0);

  /* Audio Mix Deck */
  $$(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = MIX_PRESETS[btn.dataset.preset];
      if (!p) return;
      $$(".preset-btn").forEach((b) => b.classList.toggle("active", b === btn));
      $("#voVal").textContent = `${p.vo}%`;
      $("#bgmVal").textContent = `${p.bgm}%`;
      $("#sfxVal").textContent = `${p.sfx}%`;
      $("#voBar").style.width = `${p.vo}%`;
      $("#bgmBar").style.width = `${p.bgm}%`;
      $("#sfxBar").style.width = `${p.sfx}%`;
      $("#mixNote").textContent = p.note;
    });
  });

  /* Pitch Builder */
  const pitchForm = $("#pitchForm");
  const pitchPreview = $("#pitchPreview");
  const pitchStatus = $("#pitchStatus");
  const copyPitchBtn = $("#copyPitchBtn");
  let lastPitchText = "";

  function updatePitch(series, title, twist, handle) {
    const byLine = handle ? handle : "Anonymous Viewer";
    lastPitchText = [
      `HALKURO SHORT PITCH — ${series.toUpperCase()}`,
      `────────────────────────────────────`,
      `Hook Title : ${title}`,
      `The Twist  : ${twist}`,
      `Pitched By : ${byLine}`,
      `Format     : 9:16 Vertical Animated Short`,
      `Channel    : https://www.youtube.com/@Halkuro`
    ].join("\n");
    pitchPreview.textContent = lastPitchText;
    pitchStatus.textContent = "GENERATED";
    copyPitchBtn.disabled = false;
  }

  pitchForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const series = $("#pitchSeries").value;
    const title = $("#pitchTitle").value.trim();
    const twist = $("#pitchTwist").value.trim();
    const handle = $("#pitchHandle").value.trim();
    if (!title || !twist) {
      showToast("Add a hook title and twist first");
      return;
    }
    updatePitch(series, title, twist, handle);
    showToast("Pitch card generated!");
  });

  $("#samplePitchBtn")?.addEventListener("click", () => {
    $("#pitchSeries").value = "School & Exams";
    $("#pitchTitle").value = "When The Substitute Teacher Loses The Answer Key";
    $("#pitchTwist").value = "The whole class pretends to know the answers—until the quiet kid pulls out a 200-page backup binder and becomes temporary principal.";
    $("#pitchHandle").value = "@HalkuroFan";
    updatePitch(
      $("#pitchSeries").value,
      $("#pitchTitle").value,
      $("#pitchTwist").value,
      $("#pitchHandle").value
    );
    showToast("Example pitch loaded");
  });

  copyPitchBtn?.addEventListener("click", async () => {
    if (!lastPitchText) return;
    try {
      await navigator.clipboard.writeText(lastPitchText);
      showToast("Copied pitch to clipboard!");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = lastPitchText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Copied pitch to clipboard!");
    }
  });

  /* FAQ Accordion */
  $$(".faq-item").forEach((item) => {
    const btn = $(".faq-q", item);
    const panel = $(".faq-a", item);
    btn?.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      $$(".faq-item.open").forEach((other) => {
        other.classList.remove("open");
        $(".faq-q", other)?.setAttribute("aria-expanded", "false");
        $(".faq-a", other).style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = `${panel.scrollHeight}px`;
      }
    });
  });

  /* Active Nav Highlight */
  const sections = $$("main section[id]");
  const navLinks = $$(".nav-links a");
  if ("IntersectionObserver" in window) {
    const navIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => navIo.observe(s));
  }

  /* Arcade Tab Switcher (Shorts Rush | Hide The Phone) */
  const rushCabinet = $("#gameCabinet");
  const phoneCabinet = $("#phoneCabinet");
  $$("[data-game-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.gameTab;
      $$("[data-game-tab]").forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      rushCabinet?.classList.toggle("hidden", target !== "rush");
      phoneCabinet?.classList.toggle("hidden", target !== "phone");
    });
  });

  /* Dynamic Footer Year */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
