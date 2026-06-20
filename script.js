(() => {
  "use strict";

  const body = document.body;
  const openingScreen = document.getElementById("openingScreen");
  const openButton = document.getElementById("openButton");
  const mainContent = document.getElementById("mainContent");
  const musicToggle = document.getElementById("musicToggle");
  const memoryButton = document.getElementById("memoryButton");
  const memoriesTop = document.getElementById("memoriesTop");
  const memorySection = document.getElementById("memorySection");
  const siteFooter = document.querySelector(".site-footer");
  const backTop = document.getElementById("backTop");
  const canvas = document.getElementById("particleCanvas");
  const ctx = canvas.getContext("2d", { alpha: true });
  const backgroundMusic = document.getElementById("backgroundMusic");
  const volumeSlider = document.getElementById("volumeSlider");
  const volumeValue = document.getElementById("volumeValue");

  body.classList.add("is-locked");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const DEFAULT_MUSIC_VOLUME = 0.20;
  let currentMusicVolume = DEFAULT_MUSIC_VOLUME;

  let musicEnabled = false;
  let particleFrame = 0;
  let endShowerActive = false;
  let showerBurstCooldown = 0;

  function updateMusicButton(isPlaying, label) {
    if (!musicToggle) return;
    musicToggle.setAttribute("aria-pressed", String(isPlaying));
    const text = musicToggle.querySelector(".control-label");
    if (text) text.textContent = label;
  }

  function clampVolume(value) {
    return Math.min(1, Math.max(0, Number(value) || 0));
  }

  function applyVolume(value) {
    currentMusicVolume = clampVolume(value);

    if (backgroundMusic) {
      backgroundMusic.volume = currentMusicVolume;
    }

    const percent = Math.round(currentMusicVolume * 100);
    if (volumeSlider && Number(volumeSlider.value) !== percent) {
      volumeSlider.value = String(percent);
    }
    if (volumeValue) {
      volumeValue.textContent = `${percent}%`;
    }
  }

  function prepareMusic() {
    if (!backgroundMusic) return false;
    backgroundMusic.loop = true;
    applyVolume(currentMusicVolume);
    return true;
  }

  function startMusic() {
    if (!prepareMusic()) {
      updateMusicButton(false, "Música no disponible");
      return;
    }

    musicEnabled = true;
    const playPromise = backgroundMusic.play();

    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        musicEnabled = false;
        updateMusicButton(false, "Reproducir música");
      });
    }

    updateMusicButton(true, "Pausar música");
  }

  function pauseMusic() {
    if (backgroundMusic) {
      backgroundMusic.pause();
    }

    musicEnabled = false;
    updateMusicButton(false, "Reproducir música");
  }

  function resumeMusic() {
    startMusic();
  }


  function scrollToMemories() {
    if (!memorySection) return;
    memorySection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }

  if (openButton) openButton.addEventListener("click", () => {
    startMusic();
    openingScreen.classList.add("is-opening");
    mainContent.classList.add("is-visible");
    mainContent.removeAttribute("aria-hidden");

    window.setTimeout(() => {
      openingScreen.classList.add("is-hidden");
      body.classList.remove("is-locked");
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    }, prefersReducedMotion ? 80 : 1450);
  });

  if (musicToggle) musicToggle.addEventListener("click", () => {
    if (musicEnabled) {
      pauseMusic();
    } else {
      resumeMusic();
    }
  });

  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      applyVolume(Number(volumeSlider.value) / 100);
    });
  }

  applyVolume(DEFAULT_MUSIC_VOLUME);


  if (memoryButton) {
    memoryButton.addEventListener("click", scrollToMemories);
  }

  if (memoriesTop) {
    memoriesTop.addEventListener("click", scrollToMemories);
  }

  if (backTop) backTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  const particles = [];
  const fallingStars = [];
  const palette = [
    "rgba(255, 255, 255, 0.75)",
    "rgba(255, 219, 171, 0.55)",
    "rgba(255, 184, 196, 0.48)",
    "rgba(255, 245, 218, 0.58)"
  ];
  const showerPalette = [
    "rgba(255, 255, 255, 0.95)",
    "rgba(255, 231, 172, 0.9)",
    "rgba(255, 184, 205, 0.82)",
    "rgba(255, 246, 218, 0.9)"
  ];

  function resizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * ratio);
    canvas.height = Math.floor(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    seedParticles();
  }

  function seedParticles() {
    particles.length = 0;
    const count = prefersReducedMotion ? 28 : Math.min(96, Math.max(46, Math.floor(window.innerWidth / 14)));

    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 2.1 + 0.7,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -Math.random() * 0.22 - 0.025,
        alpha: Math.random() * 0.55 + 0.2,
        color: palette[Math.floor(Math.random() * palette.length)],
        pulse: Math.random() * Math.PI * 2
      });
    }
  }

  function drawStar(x, y, radius, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = alpha * 0.32;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - radius * 3.5, y);
    ctx.lineTo(x + radius * 3.5, y);
    ctx.moveTo(x, y - radius * 3.5);
    ctx.lineTo(x, y + radius * 3.5);
    ctx.stroke();
    ctx.restore();
  }

  function drawFallingStar(star) {
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.rotate(star.rotation);
    ctx.globalAlpha = Math.max(0, star.alpha);
    ctx.fillStyle = star.color;
    ctx.shadowColor = star.color;
    ctx.shadowBlur = 16;

    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 === 0 ? star.size : star.size * 0.42;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha *= 0.38;
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = star.color;
    ctx.beginPath();
    ctx.moveTo(-star.size * 2.2, 0);
    ctx.lineTo(star.size * 2.2, 0);
    ctx.moveTo(0, -star.size * 2.2);
    ctx.lineTo(0, star.size * 2.2);
    ctx.stroke();
    ctx.restore();
  }

  function createFallingStar(fromBurst = false) {
    const sizeBase = fromBurst ? 3.1 : 2.2;
    fallingStars.push({
      x: Math.random() * window.innerWidth,
      y: fromBurst ? Math.random() * window.innerHeight * 0.28 - 60 : -28 - Math.random() * 90,
      size: Math.random() * 3.6 + sizeBase,
      vx: (Math.random() - 0.5) * (fromBurst ? 1.05 : 0.72),
      vy: Math.random() * 1.35 + (fromBurst ? 1.05 : 0.78),
      rotation: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.035,
      alpha: Math.random() * 0.38 + 0.48,
      life: 1,
      fade: Math.random() * 0.0028 + 0.0018,
      color: showerPalette[Math.floor(Math.random() * showerPalette.length)]
    });
  }

  function startEndShowerBurst() {
    if (prefersReducedMotion || showerBurstCooldown > 0) return;
    showerBurstCooldown = 95;
    const burstCount = Math.min(34, Math.max(18, Math.floor(window.innerWidth / 34)));
    for (let i = 0; i < burstCount; i += 1) {
      createFallingStar(true);
    }
  }

  function updateEndStarShower() {
    if (prefersReducedMotion) return;

    if (showerBurstCooldown > 0) {
      showerBurstCooldown -= 1;
    }

    if (endShowerActive) {
      const maxStars = Math.min(95, Math.max(42, Math.floor(window.innerWidth / 12)));
      if (fallingStars.length < maxStars && Math.random() < 0.42) {
        createFallingStar(false);
      }
      if (fallingStars.length < maxStars && Math.random() < 0.18) {
        createFallingStar(false);
      }
    }

    for (let i = fallingStars.length - 1; i >= 0; i -= 1) {
      const star = fallingStars[i];
      star.x += star.vx + Math.sin((star.y + star.size) * 0.012) * 0.18;
      star.y += star.vy;
      star.rotation += star.vr;
      star.life -= star.fade;
      star.alpha = Math.min(star.alpha, star.life);

      drawFallingStar(star);

      if (star.y > window.innerHeight + 48 || star.x < -60 || star.x > window.innerWidth + 60 || star.life <= 0) {
        fallingStars.splice(i, 1);
      }
    }
  }

  function animateParticles() {
    particleFrame = requestAnimationFrame(animateParticles);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    particles.forEach((p) => {
      p.pulse += 0.012;
      const shimmer = (Math.sin(p.pulse) + 1) / 2;
      drawStar(p.x, p.y, p.r + shimmer * 0.36, p.alpha * (0.6 + shimmer * 0.45), p.color);

      if (!prefersReducedMotion) {
        p.x += p.vx;
        p.y += p.vy;
      }

      if (p.y < -12) {
        p.y = window.innerHeight + 12;
        p.x = Math.random() * window.innerWidth;
      }
      if (p.x < -12) p.x = window.innerWidth + 12;
      if (p.x > window.innerWidth + 12) p.x = -12;
    });

    updateEndStarShower();
  }

  function setupEndShowerTrigger() {
    const targets = [siteFooter, memorySection].filter(Boolean);
    if (!targets.length) return;

    if ("IntersectionObserver" in window) {
      const visibleTargets = new WeakMap();
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          visibleTargets.set(entry.target, entry.isIntersecting);
        });

        const shouldActivate = targets.some((target) => visibleTargets.get(target));
        if (shouldActivate && !endShowerActive) {
          startEndShowerBurst();
        }
        endShowerActive = shouldActivate;
      }, {
        threshold: 0.16,
        rootMargin: "-8% 0px -6% 0px"
      });

      targets.forEach((target) => observer.observe(target));
      return;
    }

    window.addEventListener("scroll", () => {
      const nearEnd = window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 900;
      if (nearEnd && !endShowerActive) {
        startEndShowerBurst();
      }
      endShowerActive = nearEnd;
    }, { passive: true });
  }

  window.addEventListener("resize", resizeCanvas, { passive: true });
  resizeCanvas();
  setupEndShowerTrigger();
  animateParticles();
})();
