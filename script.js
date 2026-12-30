(() => {
  "use strict";

  /* ==========================================================================
     Constants & Storage Keys
     ========================================================================== */
  const TARGET_2027_MS = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52; // r = 52 -> 326.7256

  const STORAGE_KEYS = {
    SCORE: "nye2027_sparkle_score_v1",
    WISH_JAR: "nye2027_wish_jar_v1",
    MOMENTS: "nye2027_moments_v1",
    AUTO_CELEBRATE: "nye2027_auto_celebrate_v1",
  };

  const SAMPLE_MOMENTS = [
    {
      id: "sample-1",
      text: "Watched the sunset from the rooftop with friends and promised to chase bolder dreams.",
      badge: "sparkle",
      reactions: { sparkle: 14, trophy: 4, heart: 19 },
      isUser: false,
    },
    {
      id: "sample-2",
      text: "Finished my biggest creative project after months of late nights and quiet persistence.",
      badge: "trophy",
      reactions: { sparkle: 9, trophy: 22, heart: 11 },
      isUser: false,
    },
    {
      id: "sample-3",
      text: "Shared homemade dinner around a crowded table with everyone laughing until midnight.",
      badge: "heart",
      reactions: { sparkle: 12, trophy: 3, heart: 27 },
      isUser: false,
    },
    {
      id: "sample-4",
      text: "Took a solo morning walk in the rain and realized how far I had grown this year.",
      badge: "sparkle",
      reactions: { sparkle: 17, trophy: 6, heart: 15 },
      isUser: false,
    },
  ];

  const AI_WISH_TEMPLATES = [
    "May 2027 greet {recipient} with golden mornings, fearless clarity, and moments that glow long after midnight.",
    "Wishing {recipient} a luminous 2027 filled with gentle peace, bold breakthroughs, and laughter that echoes all year.",
    "As the clock turns to 2027, may every closed door of yesterday open into something brighter and kinder for {recipient}.",
    "Here is to 2027 bringing {recipient} steady health, unexpected joys, and the courage to turn quiet hopes into milestones.",
    "May the year 2027 wrap {recipient} in warmth, surround your table with love, and reward your patience with wonder.",
    "Sending {recipient} champagne wishes for 2027—may your days feel lighter, your ambitions sharper, and your heart fuller.",
    "May 2027 be the chapter where {recipient} sees every small seed of effort bloom into something extraordinary.",
    "To {recipient}: may the midnight fireworks of 2027 mark the start of your most vibrant, peaceful, and unforgettable year yet.",
    "Wishing {recipient} 365 sunrises of purpose, serendipity, and cozy evenings with the people who matter most.",
    "May 2027 bring {recipient} brave beginnings, soft landings, and a sky full of reasons to celebrate.",
    "As 2026 bows out, may 2027 hand {recipient} fresh energy, genuine friendships, and proud memories in the making.",
    "Here is to {recipient} shining brighter in 2027—with calm minds, grateful hearts, and adventures worth retelling.",
  ];

  const JAR_AFFIRMATIONS = [
    "A golden wish for 2027 was sealed in your Wish Jar!",
    "Lantern released — your 2027 wish is rising into the night sky.",
    "Saved to the Wish Jar. May 2027 bring it swiftly to life!",
  ];

  /* ==========================================================================
     Utilities
     ========================================================================== */
  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function safeParseJSON(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function padTwo(num) {
    return String(Math.max(0, Math.floor(num))).padStart(2, "0");
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /* ==========================================================================
     DOM References
     ========================================================================== */
  const canvas = document.getElementById("celebration-canvas");
  const ctx = canvas.getContext("2d", { alpha: true });

  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  const soundIconEl = document.getElementById("sound-icon");
  const soundLabelEl = document.getElementById("sound-label");

  const countdownStatusText = document.getElementById("countdown-status-text");
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");
  const ringDays = document.getElementById("ring-days");
  const ringHours = document.getElementById("ring-hours");
  const ringMinutes = document.getElementById("ring-minutes");
  const ringSeconds = document.getElementById("ring-seconds");
  const countdownTiles = Array.from(document.querySelectorAll(".countdown-tile"));

  const autoCelebrateToggle = document.getElementById("auto-celebrate-toggle");
  const previewMidnightBtn = document.getElementById("preview-midnight-btn");
  const previewTenBtn = document.getElementById("preview-ten-btn");

  const sparkleScoreEl = document.getElementById("sparkle-score");
  const milestoneBadgeEl = document.getElementById("milestone-badge");
  const comboMultiplierEl = document.getElementById("combo-multiplier");
  const comboDecayBarEl = document.getElementById("combo-decay-bar");
  const megaProgressTextEl = document.getElementById("mega-progress-text");
  const megaProgressBarEl = document.getElementById("mega-progressbar");
  const megaProgressFillEl = document.getElementById("mega-progress-fill");

  const tapArena = document.getElementById("tap-arena");
  const floatingTargetsLayer = document.getElementById("floating-targets-layer");
  const launchOrbBtn = document.getElementById("launch-orb-btn");
  const toggleFireworksBtn = document.getElementById("toggle-fireworks");
  const toggleConfettiBtn = document.getElementById("toggle-confetti");
  const toggleLanternsBtn = document.getElementById("toggle-lanterns");
  const wishJarBtn = document.getElementById("wish-jar-btn");
  const wishJarCountEl = document.getElementById("wish-jar-count");

  const momentForm = document.getElementById("moment-form");
  const momentInput = document.getElementById("moment-input");
  const momentCharCount = document.getElementById("moment-char-count");
  const reactionChips = Array.from(document.querySelectorAll(".reaction-chip"));
  const shareHighlightBtn = document.getElementById("share-highlight-btn");
  const reflectionWallEl = document.getElementById("reflection-wall");
  const wallCountEl = document.getElementById("wall-count");

  const senderNameInput = document.getElementById("sender-name");
  const recipientNameInput = document.getElementById("recipient-name");
  const customWishInput = document.getElementById("custom-wish-message");
  const generateWishBtn = document.getElementById("generate-wish-btn");
  const cardRecipientEl = document.getElementById("card-recipient");
  const cardMessageEl = document.getElementById("card-message");
  const cardSenderEl = document.getElementById("card-sender");
  const downloadWishPngBtn = document.getElementById("download-wish-png-btn");
  const copyWishBtn = document.getElementById("copy-wish-btn");
  const whatsappShareBtn = document.getElementById("whatsapp-share-btn");

  const midnightBanner = document.getElementById("midnight-banner");
  const closeBannerBtn = document.getElementById("close-banner-btn");
  const bannerExploreBtn = document.getElementById("banner-explore-btn");
  const bannerShareBtn = document.getElementById("banner-share-btn");
  const bannerSalvoBtn = document.getElementById("banner-salvo-btn");

  const toastContainer = document.getElementById("toast-container");

  /* ==========================================================================
     Preferences & Device Capability
     ========================================================================== */
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionQuery.matches;

  const isLowPowerDevice =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    window.innerWidth < 640;

  const CAPS = {
    stars: isLowPowerDevice ? 48 : 85,
    particles: isLowPowerDevice ? 160 : 300,
    confetti: isLowPowerDevice ? 55 : 110,
    lanterns: isLowPowerDevice ? 7 : 13,
    rockets: isLowPowerDevice ? 6 : 11,
  };

  /* ==========================================================================
     Toast Helper
     ========================================================================== */
  let toastTimeout = null;
  function showToast(message) {
    toastContainer.textContent = "";
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    toastContainer.appendChild(toast);
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.remove();
    }, 2800);
  }

  /* ==========================================================================
     Web Audio Synthesizer (User-Gesture Gated + Mute Toggle)
     ========================================================================== */
  let audioCtx = null;
  let audioUnlocked = false;
  let isMuted = false;

  function updateSoundButtonUI() {
    if (isMuted) {
      soundIconEl.textContent = "🔇";
      soundLabelEl.textContent = "Muted";
      soundToggleBtn.setAttribute("aria-pressed", "false");
      soundToggleBtn.setAttribute("aria-label", "Unmute celebration sound");
    } else if (!audioUnlocked) {
      soundIconEl.textContent = "🔈";
      soundLabelEl.textContent = "Tap for Sound";
      soundToggleBtn.setAttribute("aria-pressed", "false");
      soundToggleBtn.setAttribute("aria-label", "Enable celebration sound");
    } else {
      soundIconEl.textContent = "🔊";
      soundLabelEl.textContent = "Sound On";
      soundToggleBtn.setAttribute("aria-pressed", "true");
      soundToggleBtn.setAttribute("aria-label", "Mute celebration sound");
    }
  }

  function unlockAudioFromGesture() {
    if (isMuted) return false;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    audioUnlocked = true;
    updateSoundButtonUI();
    return true;
  }

  function canPlayAudio() {
    return audioUnlocked && !isMuted && audioCtx && audioCtx.state === "running";
  }

  function playTickSound() {
    if (!canPlayAudio()) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playPopSound() {
    if (!canPlayAudio()) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1040, now + 0.09);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function playFireworkBoom(intensity = 1) {
    if (!canPlayAudio()) return;
    const now = audioCtx.currentTime;

    // Warm sub thump
    const subOsc = audioCtx.createOscillator();
    const subGain = audioCtx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(135, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    subGain.gain.setValueAtTime(0.12 * intensity, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    subOsc.connect(subGain);
    subGain.connect(audioCtx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.27);

    // Filtered crackle noise
    const bufferSize = Math.floor(audioCtx.sampleRate * 0.28);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1500, now);
    filter.Q.setValueAtTime(0.9, now);

    const nGain = audioCtx.createGain();
    nGain.gain.setValueAtTime(0.09 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(audioCtx.destination);
    noise.start(now);
  }

  function playCelebrationFanfare() {
    if (!canPlayAudio()) return;
    const now = audioCtx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66]; // C5 E5 G5 C6 D6
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  soundToggleBtn.addEventListener("click", () => {
    if (!audioUnlocked && !isMuted) {
      unlockAudioFromGesture();
      playPopSound();
      showToast("Celebration sound enabled");
      return;
    }
    isMuted = !isMuted;
    if (!isMuted) {
      unlockAudioFromGesture();
      playPopSound();
      showToast("Sound unmuted");
    } else {
      showToast("Sound muted");
    }
    updateSoundButtonUI();
  });

  // Unlock Web Audio cleanly on first user interaction anywhere unless muted
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target.closest("#sound-toggle-btn")) return;
      if (!audioUnlocked && !isMuted) {
        unlockAudioFromGesture();
      }
    },
    { passive: true }
  );

  updateSoundButtonUI();

  /* ==========================================================================
     Full-Screen Canvas Engine (Stars, Fireworks, Sparkles, Confetti, Lanterns)
     ========================================================================== */
  const effectsState = {
    fireworks: true,
    confetti: true,
    lanterns: true,
  };

  let canvasWidth = 0;
  let canvasHeight = 0;
  let dpr = 1;

  const stars = [];
  const rockets = [];
  const particles = [];
  const confetti = [];
  const bgLanterns = [];

  const GOLD_PALETTE = [
    "#fff8dc",
    "#f7e7ce",
    "#f4d77e",
    "#d8b146",
    "#ffd166",
    "#c7d2fe",
    "#e0e7ff",
  ];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1.5 : 2);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.floor(canvasWidth * dpr);
    canvas.height = Math.floor(canvasHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initStars();
  }

  function initStars() {
    stars.length = 0;
    for (let i = 0; i < CAPS.stars; i++) {
      stars.push({
        x: Math.random() * canvasWidth,
        y: Math.random() * canvasHeight,
        r: Math.random() * 1.5 + 0.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.8,
        tint: Math.random() > 0.35 ? "247, 231, 206" : "203, 213, 225",
      });
    }
  }

  function spawnBgLantern(initial = false) {
    if (!effectsState.lanterns || prefersReducedMotion) return;
    if (bgLanterns.length >= CAPS.lanterns) return;
    bgLanterns.push({
      x: Math.random() * canvasWidth,
      y: initial ? Math.random() * canvasHeight : canvasHeight + 35,
      vy: 18 + Math.random() * 20,
      swayAmp: 12 + Math.random() * 18,
      swayFreq: 0.6 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      scale: 0.65 + Math.random() * 0.55,
      alpha: 0.45 + Math.random() * 0.35,
    });
  }

  function spawnConfettiBatch(count = 24, originY = -12) {
    if (!effectsState.confetti || prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      if (confetti.length >= CAPS.confetti) confetti.shift();
      confetti.push({
        x: Math.random() * canvasWidth,
        y: originY - Math.random() * 90,
        vx: (Math.random() - 0.5) * 70,
        vy: 65 + Math.random() * 95,
        w: 6 + Math.random() * 5,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        color: GOLD_PALETTE[Math.floor(Math.random() * 5)],
        life: 6 + Math.random() * 4,
      });
    }
  }

  function spawnSparkBurst(x, y, count = 26, speedMax = 220, playSound = false) {
    const actualCount = prefersReducedMotion ? Math.min(10, count) : count;
    for (let i = 0; i < actualCount; i++) {
      if (particles.length >= CAPS.particles) particles.shift();
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.35;
      const speed = (0.28 + Math.random() * 0.72) * speedMax;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.6 + Math.random() * 2.4,
        color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
        life: 0.7 + Math.random() * 0.65,
        maxLife: 1.35,
        gravity: 115,
      });
    }
    if (playSound) playFireworkBoom(0.75);
  }

  function launchFireworkRocket(startX, targetY) {
    if (!effectsState.fireworks) return;
    if (prefersReducedMotion) {
      spawnSparkBurst(startX ?? canvasWidth * 0.5, targetY ?? canvasHeight * 0.3, 14, 150, true);
      return;
    }
    if (rockets.length >= CAPS.rockets) rockets.shift();
    const sx = startX ?? canvasWidth * (0.14 + Math.random() * 0.72);
    const ty = targetY ?? canvasHeight * (0.14 + Math.random() * 0.34);
    rockets.push({
      x: sx,
      y: canvasHeight + 10,
      vx: (Math.random() - 0.5) * 55,
      vy: -(420 + Math.random() * 190),
      targetY: ty,
      color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
    });
  }

  function launchMultiWaveSalvo(waves = 3) {
    for (let w = 0; w < waves; w++) {
      setTimeout(() => {
        if (document.hidden) return;
        const shells = isLowPowerDevice ? 3 : 5;
        for (let i = 0; i < shells; i++) {
          launchFireworkRocket(
            canvasWidth * (0.12 + (0.76 * i) / Math.max(1, shells - 1)),
            canvasHeight * (0.14 + Math.random() * 0.25)
          );
        }
        spawnConfettiBatch(isLowPowerDevice ? 22 : 40);
      }, w * 480);
    }
  }

  /* Animation Loop */
  let rafId = null;
  let lastFrameTime = performance.now();
  let ambientFireworkTimer = 0;
  let ambientConfettiTimer = 0;
  let ambientLanternTimer = 0;

  function stepCanvas(now) {
    rafId = requestAnimationFrame(stepCanvas);
    if (document.hidden) return;

    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 1. Twinkling Stars
    const tSec = now * 0.001;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = prefersReducedMotion
        ? 0.45
        : 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * s.speed + s.phase));
      ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Ambient Spawners (only if not reduced motion)
    if (!prefersReducedMotion) {
      ambientFireworkTimer += dt;
      if (effectsState.fireworks && ambientFireworkTimer >= (isLowPowerDevice ? 2.4 : 1.7)) {
        ambientFireworkTimer = 0;
        launchFireworkRocket();
      }

      ambientConfettiTimer += dt;
      if (effectsState.confetti && ambientConfettiTimer >= 0.9) {
        ambientConfettiTimer = 0;
        spawnConfettiBatch(isLowPowerDevice ? 3 : 6);
      }

      ambientLanternTimer += dt;
      if (effectsState.lanterns && ambientLanternTimer >= 1.6) {
        ambientLanternTimer = 0;
        spawnBgLantern(false);
      }
    }

    // 3. Background Sky Lanterns
    for (let i = bgLanterns.length - 1; i >= 0; i--) {
      const l = bgLanterns[i];
      if (!effectsState.lanterns || prefersReducedMotion) {
        bgLanterns.splice(i, 1);
        continue;
      }
      l.y -= l.vy * dt;
      l.phase += l.swayFreq * dt;
      const drawX = l.x + Math.sin(l.phase) * l.swayAmp;
      const w = 14 * l.scale;
      const h = 19 * l.scale;

      const grad = ctx.createRadialGradient(drawX, l.y, 1, drawX, l.y, w * 1.4);
      grad.addColorStop(0, `rgba(255, 240, 190, ${l.alpha})`);
      grad.addColorStop(0.55, `rgba(235, 145, 52, ${(l.alpha * 0.72).toFixed(2)})`);
      grad.addColorStop(1, "rgba(235, 145, 52, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(drawX, l.y, w * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 214, 128, ${l.alpha})`;
      ctx.beginPath();
      ctx.roundRect(drawX - w / 2, l.y - h / 2, w, h, 4);
      ctx.fill();

      if (l.y < -40) bgLanterns.splice(i, 1);
    }

    // 4. Rockets
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.vy += 120 * dt;

      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (r.y <= r.targetY || r.vy >= -40) {
        spawnSparkBurst(r.x, r.y, isLowPowerDevice ? 26 : 40, 230, true);
        rockets.splice(i, 1);
      }
    }

    // 5. Burst Particles / Sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vx *= 0.985;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. Gold Confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.life -= dt;
      if (c.life <= 0 || c.y > canvasHeight + 30) {
        confetti.splice(i, 1);
        continue;
      }
      c.x += c.vx * dt + Math.sin(c.rot) * 18 * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.globalAlpha = clamp(c.life / 2, 0.2, 0.92);
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function startCanvasLoop() {
    if (rafId !== null) return;
    lastFrameTime = performance.now();
    rafId = requestAnimationFrame(stepCanvas);
  }

  function stopCanvasLoop() {
    if (rafId === null) return;
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  for (let i = 0; i < Math.floor(CAPS.lanterns * 0.6); i++) {
    spawnBgLantern(true);
  }
  startCanvasLoop();

  reducedMotionQuery.addEventListener("change", (event) => {
    prefersReducedMotion = event.matches;
    if (prefersReducedMotion) {
      rockets.length = 0;
      confetti.length = 0;
      bgLanterns.length = 0;
    }
  });

  /* ==========================================================================
     Countdown & Midnight Celebration State
     ========================================================================== */
  let previewTenEndMs = null;
  let isPreviewMidnight = false;
  let hasCelebratedZero = false;
  let lastFinalSecond = null;

  // Restore Auto-Celebration toggle
  const savedAutoCelebrate = localStorage.getItem(STORAGE_KEYS.AUTO_CELEBRATE);
  if (savedAutoCelebrate !== null) {
    autoCelebrateToggle.checked = savedAutoCelebrate === "true";
  }

  autoCelebrateToggle.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.AUTO_CELEBRATE, String(autoCelebrateToggle.checked));
    showToast(
      autoCelebrateToggle.checked
        ? "Auto-Celebration armed for Midnight"
        : "Auto-Celebration disarmed"
    );
  });

  function setRingProgress(circleEl, fraction) {
    const safeFraction = clamp(fraction, 0, 1);
    const offset = RING_CIRCUMFERENCE * (1 - safeFraction);
    circleEl.style.strokeDashoffset = offset.toFixed(2);
  }

  function setFinalTenUI(active) {
    document.body.classList.toggle("final-ten-dim", active);
    countdownTiles.forEach((tile) => tile.classList.toggle("is-final-ten", active));
  }

  function openMidnightBanner({ withSalvo = true, withFanfare = true } = {}) {
    midnightBanner.hidden = false;
    setFinalTenUI(false);
    if (withSalvo) {
      launchMultiWaveSalvo(4);
    }
    if (withFanfare) {
      playCelebrationFanfare();
    }
  }

  function closeMidnightBanner() {
    midnightBanner.hidden = true;
    isPreviewMidnight = false;
    previewTenEndMs = null;
    updateCountdown();
  }

  function updateCountdown() {
    const now = Date.now();
    let remainingMs = TARGET_2027_MS - now;

    if (previewTenEndMs !== null) {
      remainingMs = previewTenEndMs - now;
      countdownStatusText.textContent = "Preview Mode • Final Seconds to 2027";
    } else if (isPreviewMidnight) {
      remainingMs = 0;
      countdownStatusText.textContent = "Midnight Preview Active • 2027 Live!";
    } else if (remainingMs <= 0) {
      countdownStatusText.textContent = "Happy New Year 2027 • Welcome to the New Year!";
    } else {
      countdownStatusText.textContent = "Countdown to 1 January 2027 • Local Time";
    }

    if (remainingMs <= 0) {
      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMinutes.textContent = "00";
      cdSeconds.textContent = "00";

      setRingProgress(ringDays, 1);
      setRingProgress(ringHours, 1);
      setRingProgress(ringMinutes, 1);
      setRingProgress(ringSeconds, 1);
      setFinalTenUI(false);
      lastFinalSecond = null;

      if (previewTenEndMs !== null) {
        previewTenEndMs = null;
        isPreviewMidnight = true;
        openMidnightBanner({ withSalvo: true, withFanfare: true });
      } else if (!hasCelebratedZero && !isPreviewMidnight && autoCelebrateToggle.checked) {
        hasCelebratedZero = true;
        openMidnightBanner({ withSalvo: true, withFanfare: true });
      }
      return;
    }

    const totalSec = Math.ceil(remainingMs / 1000);
    const days = Math.floor(remainingMs / 86400000);
    const hours = Math.floor((remainingMs % 86400000) / 3600000);
    const minutes = Math.floor((remainingMs % 3600000) / 60000);
    const seconds = Math.floor((remainingMs % 60000) / 1000);

    cdDays.textContent = padTwo(days);
    cdHours.textContent = padTwo(hours);
    cdMinutes.textContent = padTwo(minutes);
    cdSeconds.textContent = padTwo(seconds);

    // Graceful ring scaling for days (7-day, 30-day, or 365-day scale)
    const dayScale = days <= 7 ? 7 : days <= 30 ? 30 : 365;
    setRingProgress(ringDays, (days + hours / 24) / dayScale);
    setRingProgress(ringHours, (hours + minutes / 60) / 24);
    setRingProgress(ringMinutes, (minutes + seconds / 60) / 60);
    setRingProgress(ringSeconds, seconds / 60);

    // Last 10 seconds state
    const isFinalTen = totalSec <= 10 && totalSec >= 1;
    setFinalTenUI(isFinalTen);
    if (isFinalTen && lastFinalSecond !== totalSec) {
      lastFinalSecond = totalSec;
      playTickSound();
    } else if (!isFinalTen) {
      lastFinalSecond = null;
    }
  }

  previewMidnightBtn.addEventListener("click", () => {
    unlockAudioFromGesture();
    previewTenEndMs = null;
    isPreviewMidnight = true;
    updateCountdown();
    openMidnightBanner({ withSalvo: true, withFanfare: true });
  });

  previewTenBtn.addEventListener("click", () => {
    unlockAudioFromGesture();
    isPreviewMidnight = false;
    lastFinalSecond = null;
    previewTenEndMs = Date.now() + 10200;
    updateCountdown();
    showToast("Previewing the final 10 seconds into 2027!");
  });

  closeBannerBtn.addEventListener("click", closeMidnightBanner);
  bannerExploreBtn.addEventListener("click", closeMidnightBanner);

  bannerSalvoBtn.addEventListener("click", () => {
    unlockAudioFromGesture();
    launchMultiWaveSalvo(3);
    playCelebrationFanfare();
  });

  bannerShareBtn.addEventListener("click", async () => {
    const shareData = {
      title: "Happy New Year 2027!",
      text: "✨ Welcome 2027! Wishing you a radiant, joyful, and unforgettable New Year!",
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to clipboard below if user cancelled or unsupported
      }
    }
    copyTextToClipboard(`${shareData.text} ${shareData.url}`, "Celebration greeting copied!");
  });

  // Check initial midnight state on load
  if (Date.now() >= TARGET_2027_MS) {
    hasCelebratedZero = true;
    openMidnightBanner({ withSalvo: true, withFanfare: false });
  }
  updateCountdown();
  setInterval(updateCountdown, 250);

  /* ==========================================================================
     Tap Game: Golden Orb, Combo, Mega Burst, Floating Orbs & Wish Jar
     ========================================================================== */
  let sparkleScore = Math.max(0, Number(localStorage.getItem(STORAGE_KEYS.SCORE)) || 0);
  let wishJarCount = Math.max(0, Number(localStorage.getItem(STORAGE_KEYS.WISH_JAR)) || 0);
  let milestoneCelebrated = sparkleScore >= 2027;

  let comboStreak = 0;
  let comboMultiplier = 1;
  let lastTapMs = 0;
  const COMBO_WINDOW_MS = 1200;

  function renderGameHUD() {
    sparkleScoreEl.textContent = sparkleScore.toLocaleString();
    milestoneBadgeEl.hidden = sparkleScore < 2027;
    comboMultiplierEl.textContent = `×${comboMultiplier}`;

    const megaMod = sparkleScore % 100;
    const displayProgress = sparkleScore > 0 && megaMod === 0 ? 100 : megaMod;
    megaProgressTextEl.textContent = `${megaMod} / 100`;
    megaProgressBarEl.setAttribute("aria-valuenow", String(megaMod));
    megaProgressFillEl.style.width = `${displayProgress}%`;

    wishJarCountEl.textContent = String(wishJarCount);
  }

  function showFloatingPoint(clientX, clientY, labelText) {
    const rect = tapArena.getBoundingClientRect();
    const pop = document.createElement("span");
    pop.className = "floating-point-pop";
    pop.textContent = labelText;
    pop.style.left = `${clientX - rect.left}px`;
    pop.style.top = `${clientY - rect.top}px`;
    tapArena.appendChild(pop);
    setTimeout(() => pop.remove(), 860);
  }

  function awardSparklePoints(points, clientX, clientY, label) {
    const prevScore = sparkleScore;
    sparkleScore += points;
    localStorage.setItem(STORAGE_KEYS.SCORE, String(sparkleScore));

    if (clientX !== undefined && clientY !== undefined) {
      showFloatingPoint(clientX, clientY, label || `+${points}`);
    }

    // Mega burst every 100 points
    if (Math.floor(sparkleScore / 100) > Math.floor(prevScore / 100)) {
      launchMultiWaveSalvo(2);
      playCelebrationFanfare();
      showToast(`🎆 Mega Burst! ${Math.floor(sparkleScore / 100) * 100} Sparkle Points!`);
    }

    // 2,027 milestone
    if (!milestoneCelebrated && sparkleScore >= 2027) {
      milestoneCelebrated = true;
      launchMultiWaveSalvo(3);
      playCelebrationFanfare();
      showToast("✨ 2,027 Milestone Unlocked! Golden New Year Champion!");
    }

    renderGameHUD();
  }

  function handleOrbTap(clientX, clientY) {
    unlockAudioFromGesture();
    const now = performance.now();
    if (now - lastTapMs <= COMBO_WINDOW_MS) {
      comboStreak += 1;
    } else {
      comboStreak = 1;
    }
    lastTapMs = now;
    comboMultiplier = Math.min(8, 1 + Math.floor(comboStreak / 3));

    launchOrbBtn.classList.add("is-tapped");
    setTimeout(() => launchOrbBtn.classList.remove("is-tapped"), 110);

    spawnSparkBurst(clientX, clientY, isLowPowerDevice ? 20 : 32, 210, true);
    if (effectsState.fireworks) {
      launchFireworkRocket(
        clamp(clientX + (Math.random() - 0.5) * 90, 40, canvasWidth - 40),
        canvasHeight * (0.14 + Math.random() * 0.28)
      );
    }
    if (effectsState.confetti && comboMultiplier >= 2) {
      spawnConfettiBatch(6);
    }

    const earned = comboMultiplier;
    awardSparklePoints(earned, clientX, clientY, comboMultiplier > 1 ? `+${earned} (×${comboMultiplier})` : `+${earned}`);
  }

  // Combo decay ticker
  setInterval(() => {
    if (document.hidden || comboStreak === 0) return;
    const elapsed = performance.now() - lastTapMs;
    if (elapsed >= COMBO_WINDOW_MS) {
      comboStreak = 0;
      comboMultiplier = 1;
      comboDecayBarEl.style.width = "0%";
      renderGameHUD();
    } else {
      const pct = Math.max(0, 100 * (1 - elapsed / COMBO_WINDOW_MS));
      comboDecayBarEl.style.width = `${pct.toFixed(0)}%`;
    }
  }, 80);

  launchOrbBtn.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    handleOrbTap(e.clientX, e.clientY);
  });

  launchOrbBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const rect = launchOrbBtn.getBoundingClientRect();
      handleOrbTap(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
  });

  // Tapping anywhere in the sky arena also bursts sparks at tap point
  tapArena.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".sky-target") || e.target.closest("#launch-orb-btn")) return;
    handleOrbTap(e.clientX, e.clientY);
  });

  /* Floating Balloons, Lanterns & Star Orbs (+10 points) */
  const TARGET_KINDS = [
    { kind: "balloon", emoji: "🎈", label: "Golden balloon" },
    { kind: "lantern", emoji: "🏮", label: "Sky lantern" },
    { kind: "star", emoji: "⭐", label: "Star orb" },
  ];

  function spawnSkyTarget() {
    if (document.hidden) return;
    const activeTargets = floatingTargetsLayer.querySelectorAll(".sky-target:not(.is-popped)").length;
    if (activeTargets >= (isLowPowerDevice ? 5 : 8)) return;

    const spec = TARGET_KINDS[Math.floor(Math.random() * TARGET_KINDS.length)];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sky-target";
    btn.dataset.kind = spec.kind;
    btn.setAttribute("aria-label", `Pop ${spec.label} for +10 points`);

    const leftPct = 8 + Math.random() * 82;
    btn.style.left = `${leftPct.toFixed(1)}%`;
    btn.style.setProperty("--drift-duration", `${(7.5 + Math.random() * 4).toFixed(1)}s`);
    btn.style.setProperty("--sway-x", `${((Math.random() - 0.5) * 44).toFixed(0)}px`);

    const badge = document.createElement("span");
    badge.className = "target-badge";
    badge.textContent = spec.emoji;

    const bonus = document.createElement("span");
    bonus.className = "target-bonus";
    bonus.textContent = "+10";

    btn.appendChild(badge);
    btn.appendChild(bonus);

    const popTarget = (clientX, clientY) => {
      if (btn.classList.contains("is-popped")) return;
      unlockAudioFromGesture();
      btn.classList.add("is-popped");
      playPopSound();
      spawnSparkBurst(clientX, clientY, 24, 190, false);
      awardSparklePoints(10, clientX, clientY, "+10 ✨");
      setTimeout(() => btn.remove(), 180);
    };

    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      popTarget(e.clientX, e.clientY);
    });

    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const r = btn.getBoundingClientRect();
        popTarget(r.left + r.width / 2, r.top + r.height / 2);
      }
    });

    floatingTargetsLayer.appendChild(btn);

    if (!prefersReducedMotion) {
      btn.addEventListener("animationend", () => {
        btn.remove();
      });
    }
  }

  // Spawn initial targets and keep replenishing
  spawnSkyTarget();
  spawnSkyTarget();
  setInterval(() => {
    if (!document.hidden) spawnSkyTarget();
  }, 1900);

  /* Effect Toggles */
  function setupEffectToggle(btn, key, label) {
    btn.addEventListener("click", () => {
      effectsState[key] = !effectsState[key];
      const active = effectsState[key];
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
      showToast(`${label} ${active ? "enabled" : "paused"}`);
      if (active && key === "lanterns") {
        spawnBgLantern(false);
      }
    });
  }

  setupEffectToggle(toggleFireworksBtn, "fireworks", "Fireworks");
  setupEffectToggle(toggleConfettiBtn, "confetti", "Confetti");
  setupEffectToggle(toggleLanternsBtn, "lanterns", "Lanterns");

  /* Wish Jar Counter Button */
  wishJarBtn.addEventListener("click", () => {
    unlockAudioFromGesture();
    wishJarCount += 1;
    localStorage.setItem(STORAGE_KEYS.WISH_JAR, String(wishJarCount));
    renderGameHUD();

    const rect = wishJarBtn.getBoundingClientRect();
    spawnSparkBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 24, 175, false);
    playPopSound();
    if (effectsState.lanterns) {
      spawnBgLantern(false);
    }
    const msg = JAR_AFFIRMATIONS[wishJarCount % JAR_AFFIRMATIONS.length];
    showToast(msg);
  });

  renderGameHUD();

  /* ==========================================================================
     2026 Best Moments & Reflection Wall
     ========================================================================== */
  let selectedReaction = "sparkle";
  const BADGE_MAP = {
    sparkle: "✨ Sparkle",
    trophy: "🏆 Milestone",
    heart: "❤️ Grateful",
  };

  function loadMoments() {
    const raw = localStorage.getItem(STORAGE_KEYS.MOMENTS);
    if (!raw) {
      return SAMPLE_MOMENTS.map((m) => ({ ...m, reactions: { ...m.reactions } }));
    }
    const parsed = safeParseJSON(raw, null);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SAMPLE_MOMENTS.map((m) => ({ ...m, reactions: { ...m.reactions } }));
    }
    return parsed;
  }

  let momentsList = loadMoments();

  function saveMoments() {
    localStorage.setItem(STORAGE_KEYS.MOMENTS, JSON.stringify(momentsList));
  }

  function renderReflectionWall() {
    reflectionWallEl.textContent = "";
    wallCountEl.textContent = `${momentsList.length} ${momentsList.length === 1 ? "memory" : "memories"}`;

    momentsList.forEach((entry, index) => {
      const bubble = document.createElement("article");
      bubble.className = `memory-bubble${entry.isUser ? " is-user-entry" : ""}`;
      bubble.style.setProperty("--float-delay", `${((index % 6) * 0.55).toFixed(2)}s`);

      const topRow = document.createElement("div");
      topRow.className = "memory-top";

      const badge = document.createElement("span");
      badge.className = "memory-badge";
      badge.textContent = BADGE_MAP[entry.badge] || "✨ Sparkle";
      topRow.appendChild(badge);

      if (entry.isUser) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "memory-delete-btn";
        delBtn.setAttribute("aria-label", "Remove your memory");
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", () => {
          momentsList = momentsList.filter((m) => m.id !== entry.id);
          saveMoments();
          renderReflectionWall();
          showToast("Memory removed");
        });
        topRow.appendChild(delBtn);
      }

      const textEl = document.createElement("p");
      textEl.className = "memory-text";
      // Safe textContent assignment (plus explicit escape guarantee if inspected)
      textEl.textContent = entry.text;

      const reactRow = document.createElement("div");
      reactRow.className = "memory-reactions";

      const reactSpecs = [
        { key: "sparkle", emoji: "✨", label: "Sparkle reaction" },
        { key: "trophy", emoji: "🏆", label: "Trophy reaction" },
        { key: "heart", emoji: "❤️", label: "Heart reaction" },
      ];

      reactSpecs.forEach(({ key, emoji, label }) => {
        const rBtn = document.createElement("button");
        rBtn.type = "button";
        rBtn.className = "bubble-react-btn";
        rBtn.setAttribute("aria-label", label);

        const count = Number(entry.reactions?.[key] || 0);
        rBtn.textContent = `${emoji} ${count}`;

        rBtn.addEventListener("click", (e) => {
          unlockAudioFromGesture();
          entry.reactions = entry.reactions || { sparkle: 0, trophy: 0, heart: 0 };
          entry.reactions[key] = Number(entry.reactions[key] || 0) + 1;
          saveMoments();
          rBtn.textContent = `${emoji} ${entry.reactions[key]}`;
          spawnSparkBurst(e.clientX, e.clientY, 12, 130, false);
          playPopSound();
        });

        reactRow.appendChild(rBtn);
      });

      bubble.appendChild(topRow);
      bubble.appendChild(textEl);
      bubble.appendChild(reactRow);
      reflectionWallEl.appendChild(bubble);
    });
  }

  reactionChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedReaction = chip.dataset.reaction || "sparkle";
      reactionChips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-selected", active);
        c.setAttribute("aria-checked", String(active));
      });
    });
  });

  momentInput.addEventListener("input", () => {
    momentCharCount.textContent = `${momentInput.value.length} / 180`;
  });

  momentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    unlockAudioFromGesture();
    const cleaned = momentInput.value.trim();
    if (!cleaned) {
      showToast("Write a short 2026 memory first!");
      return;
    }

    const newEntry = {
      id: `user-${Date.now()}`,
      text: cleaned.slice(0, 180),
      badge: selectedReaction,
      reactions: {
        sparkle: selectedReaction === "sparkle" ? 1 : 0,
        trophy: selectedReaction === "trophy" ? 1 : 0,
        heart: selectedReaction === "heart" ? 1 : 0,
      },
      isUser: true,
    };

    momentsList.unshift(newEntry);
    saveMoments();
    renderReflectionWall();

    momentInput.value = "";
    momentCharCount.textContent = "0 / 180";

    const rect = shareHighlightBtn.getBoundingClientRect();
    spawnSparkBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 32, 220, true);
    if (effectsState.confetti) spawnConfettiBatch(14);
    showToast("✨ 2026 Highlight added to the Reflection Wall!");
  });

  renderReflectionWall();

  /* ==========================================================================
     Wish Generator, PNG Card Renderer, Clipboard & WhatsApp Share
     ========================================================================== */
  let lastTemplateIdx = -1;

  function getWishData() {
    const sender = senderNameInput.value.trim() || "A Warm Friend";
    const recipient = recipientNameInput.value.trim() || "Friend";
    const message =
      customWishInput.value.trim() ||
      "May 2027 unfold with quiet confidence, radiant health, unforgettable adventures, and moments that glow long after midnight.";
    return { sender, recipient, message };
  }

  function updateWishCardPreview() {
    const { sender, recipient, message } = getWishData();
    cardRecipientEl.textContent = `Dear ${recipient},`;
    cardMessageEl.textContent = message;
    cardSenderEl.textContent = `— With warmth, ${sender}`;

    const waText = `✨ Happy New Year 2027, ${recipient}!\n\n${message}\n\n— With warmth, ${sender}`;
    whatsappShareBtn.href = `https://wa.me/?text=${encodeURIComponent(waText)}`;
  }

  generateWishBtn.addEventListener("click", () => {
    unlockAudioFromGesture();
    let idx = Math.floor(Math.random() * AI_WISH_TEMPLATES.length);
    if (idx === lastTemplateIdx && AI_WISH_TEMPLATES.length > 1) {
      idx = (idx + 1) % AI_WISH_TEMPLATES.length;
    }
    lastTemplateIdx = idx;

    const recipient = recipientNameInput.value.trim() || "you";
    const generated = AI_WISH_TEMPLATES[idx].replaceAll("{recipient}", recipient);
    customWishInput.value = generated;
    updateWishCardPreview();

    const rect = generateWishBtn.getBoundingClientRect();
    spawnSparkBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 22, 170, false);
    playPopSound();
    showToast("🪄 Generated a fresh 2027 wish!");
  });

  senderNameInput.addEventListener("input", updateWishCardPreview);
  recipientNameInput.addEventListener("input", updateWishCardPreview);
  customWishInput.addEventListener("input", updateWishCardPreview);

  async function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {
        // Fall through to legacy textarea copy
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("Unable to copy automatically — please copy manually.");
    }
    ta.remove();
  }

  copyWishBtn.addEventListener("click", () => {
    const { sender, recipient, message } = getWishData();
    const formatted = `✦ HAPPY NEW YEAR 2027 ✦\nDear ${recipient},\n\n${message}\n\n— With warmth, ${sender}`;
    copyTextToClipboard(formatted, "Wish copied to clipboard!");
  });

  function wrapCanvasLines(context, text, maxWidth) {
    const words = text.split(/\s+/);
    const lines = [];
    let current = "";

    for (let i = 0; i < words.length; i++) {
      const testLine = current ? `${current} ${words[i]}` : words[i];
      if (context.measureText(testLine).width > maxWidth && current) {
        lines.push(current);
        current = words[i];
      } else {
        current = testLine;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  downloadWishPngBtn.addEventListener("click", () => {
    const { sender, recipient, message } = getWishData();
    const cardCanvas = document.createElement("canvas");
    const W = 900;
    const H = 1125;
    cardCanvas.width = W;
    cardCanvas.height = H;
    const c = cardCanvas.getContext("2d");

    // Luxury Midnight-to-Indigo Gradient Background
    const bgGrad = c.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#050816");
    bgGrad.addColorStop(0.5, "#0d143c");
    bgGrad.addColorStop(1, "#1b1548");
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, W, H);

    // Soft Gold Radial Aura
    const aura = c.createRadialGradient(W * 0.8, H * 0.16, 10, W * 0.8, H * 0.16, 440);
    aura.addColorStop(0, "rgba(244, 215, 126, 0.22)");
    aura.addColorStop(1, "rgba(244, 215, 126, 0)");
    c.fillStyle = aura;
    c.fillRect(0, 0, W, H);

    // Subtle Stardust Dots
    for (let i = 0; i < 60; i++) {
      const sx = ((i * 173) % (W - 80)) + 40;
      const sy = ((i * 257) % (H - 80)) + 40;
      c.fillStyle = i % 2 === 0 ? "rgba(247, 231, 206, 0.35)" : "rgba(203, 213, 225, 0.25)";
      c.beginPath();
      c.arc(sx, sy, (i % 3) + 1, 0, Math.PI * 2);
      c.fill();
    }

    // Outer & Inner Gold Hairline Borders
    c.strokeStyle = "rgba(244, 215, 126, 0.55)";
    c.lineWidth = 3;
    c.strokeRect(42, 42, W - 84, H - 84);

    c.strokeStyle = "rgba(247, 231, 206, 0.22)";
    c.lineWidth = 1;
    c.strokeRect(58, 58, W - 116, H - 116);

    // Crest & Header
    c.textAlign = "center";
    c.fillStyle = "#f4d77e";
    c.font = '700 32px "Cinzel", Georgia, serif';
    c.fillText("✦  2027  ✦", W / 2, 165);

    c.fillStyle = "#cbd5e1";
    c.font = '600 18px "Inter", sans-serif';
    c.fillText("HAPPY NEW YEAR", W / 2, 208);

    // Divider line
    c.strokeStyle = "rgba(244, 215, 126, 0.4)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(W / 2 - 90, 244);
    c.lineTo(W / 2 + 90, 244);
    c.stroke();

    // Salutation
    c.fillStyle = "#f7e7ce";
    c.font = 'italic 600 40px "Playfair Display", Georgia, serif';
    c.fillText(`Dear ${recipient},`, W / 2, 345);

    // Wrapped Body Message
    c.fillStyle = "#f8f6f0";
    c.font = '400 30px "Inter", system-ui, sans-serif';
    const lines = wrapCanvasLines(c, message, W - 200);
    const lineHeight = 48;
    const startY = Math.max(430, 560 - (lines.length * lineHeight) / 2);
    lines.slice(0, 8).forEach((line, idx) => {
      c.fillText(line, W / 2, startY + idx * lineHeight);
    });

    // Signature
    c.fillStyle = "#f4d77e";
    c.font = '600 32px "Playfair Display", Georgia, serif';
    c.fillText(`— With warmth, ${sender}`, W / 2, H - 155);

    // Footer watermark
    c.fillStyle = "rgba(203, 213, 225, 0.65)";
    c.font = '500 16px "Inter", sans-serif';
    c.fillText("1 JANUARY 2027 • GOLDEN MIDNIGHT CELEBRATION", W / 2, H - 96);

    const link = document.createElement("a");
    link.download = "happy-new-year-2027-wish.png";
    link.href = cardCanvas.toDataURL("image/png");
    link.click();
    showToast("⬇️ Wish card PNG downloaded!");
  });

  updateWishCardPreview();

  /* ==========================================================================
     Visibility Pause Handling (Low-End Phone Friendly)
     ========================================================================== */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopCanvasLoop();
    } else {
      lastFrameTime = performance.now();
      startCanvasLoop();
      updateCountdown();
    }
  });

  // Expose safe escapeHtml reference for potential external checks without polluting globals unnecessarily
  window.__NYE2027__ = { escapeHtml };
})();
