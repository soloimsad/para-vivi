(() => {
  "use strict";

  // Clon profundo seguro para defaults
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let state = clone(window.CARTA_CONFIG);
  let isOpening = false;
  let toastTimer = null;

  // Referencias del DOM
  const els = {
    canvas: document.getElementById("petals-canvas"),
    envelopeStage: document.getElementById("envelope-stage"),
    envelopeBtn: document.getElementById("envelope-btn"),
    envelopeBadge: document.getElementById("envelope-badge"),
    envelopeRecipient: document.getElementById("envelope-recipient"),
    letterStage: document.getElementById("letter-stage"),
    letterDate: document.getElementById("letter-date"),
    letterGreeting: document.getElementById("letter-greeting"),
    letterBody: document.getElementById("letter-body"),
    letterPs: document.getElementById("letter-ps"),
    letterSignature: document.getElementById("letter-signature"),
    polaroidGrid: document.getElementById("polaroid-grid"),

    // Lightbox
    lightbox: document.getElementById("polaroid-lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCaption: document.getElementById("lightbox-caption"),
    closeLightboxBtn: document.getElementById("close-lightbox-btn"),

    // Música oculta
    embedContainer: document.getElementById("embed-container"),
    customAudio: document.getElementById("custom-audio"),

    toast: document.getElementById("toast")
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 3200);
  }

  /* ============================================================
     1. MOTOR ANIMADO DE PÉTALOS, FLORCITAS Y CORAZONES (CANVAS)
     ============================================================ */
  const ctx = els.canvas.getContext("2d");
  let width = 0;
  let height = 0;
  const ambientPetals = [];
  const burstParticles = [];

  const PETAL_COLORS = ["#ffc1d6", "#ff9ebb", "#ffd6e6", "#f8a6c4", "#ffe4ee", "#f68cb4"];

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    els.canvas.width = Math.floor(width * dpr);
    els.canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createAmbientPetal(randomY = false) {
    const kindRoll = Math.random();
    const kind = kindRoll < 0.65 ? "petal" : kindRoll < 0.88 ? "flower" : "sparkle";
    return {
      kind,
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -24 - Math.random() * 60,
      size: kind === "flower" ? 7 + Math.random() * 6 : 6 + Math.random() * 7,
      speedY: 0.45 + Math.random() * 0.85,
      speedX: (Math.random() - 0.5) * 0.5,
      swayAmp: 0.35 + Math.random() * 0.75,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.012 + Math.random() * 0.016,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.025,
      alpha: 0.45 + Math.random() * 0.45,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
    };
  }

  function drawPetalShape(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    if (p.kind === "petal") {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.6, p.size * 0.85, p.size * 0.7, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.85, p.size * 0.7, -p.size * 0.85, -p.size * 0.6, 0, -p.size);
      ctx.fill();
    } else if (p.kind === "flower") {
      const r = p.size * 0.52;
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * r, Math.sin(angle) * r, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe28a";
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === "heart") {
      const s = p.size * 0.75;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(0, -s * 0.3, -s, -s * 0.3, -s, s * 0.25);
      ctx.bezierCurveTo(-s, s * 0.8, 0, s * 1.15, 0, s * 1.4);
      ctx.bezierCurveTo(0, s * 1.15, s, s * 0.8, s, s * 0.25);
      ctx.bezierCurveTo(s, -s * 0.3, 0, -s * 0.3, 0, s * 0.35);
      ctx.fill();
    } else {
      // Destello suave
      const s = p.size * 0.55;
      ctx.fillStyle = "#fff5fa";
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
    }
    ctx.restore();
  }

  function burstFlowers(x, y, count = 26) {
    const kinds = ["flower", "petal", "heart", "flower", "petal"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 2.2 + Math.random() * 5.2;
      burstParticles.push({
        kind: kinds[Math.floor(Math.random() * kinds.length)],
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        gravity: 0.08 + Math.random() * 0.05,
        size: 6 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.12,
        alpha: 0.95,
        decay: 0.011 + Math.random() * 0.008,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
      });
    }
  }

  function showerFromTop(count = 42) {
    for (let i = 0; i < count; i++) {
      burstParticles.push({
        kind: Math.random() < 0.5 ? "flower" : Math.random() < 0.7 ? "heart" : "petal",
        x: Math.random() * width,
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 1.5 + Math.random() * 2.8,
        gravity: 0.035,
        size: 7 + Math.random() * 9,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.09,
        alpha: 0.96,
        decay: 0.0045 + Math.random() * 0.004,
        color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
      });
    }
  }

  function initParticles() {
    resizeCanvas();
    const targetCount = Math.min(34, Math.max(18, Math.floor(width / 42)));
    ambientPetals.length = 0;
    for (let i = 0; i < targetCount; i++) {
      ambientPetals.push(createAmbientPetal(true));
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < ambientPetals.length; i++) {
        const p = ambientPetals[i];
        p.swayPhase += p.swaySpeed;
        p.x += p.speedX + Math.sin(p.swayPhase) * p.swayAmp;
        p.y += p.speedY;
        p.rot += p.rotSpeed;

        drawPetalShape(p);

        if (p.y > height + 30 || p.x < -40 || p.x > width + 40) {
          ambientPetals[i] = createAmbientPetal(false);
        }
      }

      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const b = burstParticles[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += b.gravity;
        b.vx *= 0.99;
        b.rot += b.rotSpeed;
        b.alpha -= b.decay;

        if (b.alpha <= 0 || b.y > height + 60) {
          burstParticles.splice(i, 1);
        } else {
          drawPetalShape(b);
        }
      }

      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resizeCanvas);

  // Pequeño toque mágico al hacer clic en el fondo
  document.addEventListener("click", (e) => {
    if (e.target.closest("button, a, input, textarea, select, .modal-card, .polaroid-card, .music-widget, .embed-drawer")) {
      return;
    }
    burstFlowers(e.clientX, e.clientY, 8);
  });

  /* ============================================================
     2. CAJITA MUSICAL (WEB AUDIO API) + REPRODUCTOR MULTIMODO
     ============================================================ */
  const musicBox = {
    audioCtx: null,
    timer: null,
    isPlaying: false,
    step: 0,
    // Melodía dulce de vals en Fa mayor (frecuencias en Hz)
    notes: [
      [523.25, 349.23], // C5 + F4
      [659.25, null],   // E5
      [698.46, null],   // F5
      [880.0, 440.0],   // A5 + A4
      [783.99, null],   // G5
      [698.46, null],   // F5
      [659.25, 392.0],  // E5 + G4
      [587.33, null],   // D5
      [523.25, null],   // C5
      [587.33, 349.23], // D5 + F4
      [698.46, null],   // F5
      [659.25, null],   // E5
      [523.25, 293.66], // C5 + D4
      [587.33, null],   // D5
      [698.46, null],   // F5
      [783.99, 392.0],  // G5 + G4
      [698.46, null],   // F5
      [659.25, null],   // E5
      [587.33, 349.23], // D5 + F4
      [523.25, null],   // C5
      [659.25, null],   // E5
      [698.46, 349.23], // F5 + F4
      [null, null],
      [null, null]
    ],

    playTone(freq, time, gainPeak = 0.08, duration = 1.45) {
      if (!freq || !this.audioCtx) return;
      const osc = this.audioCtx.createOscillator();
      const overtone = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      const overGain = this.audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, time);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(gainPeak, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      overGain.gain.setValueAtTime(0.0001, time);
      overGain.gain.exponentialRampToValueAtTime(gainPeak * 0.22, time + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.45);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(this.audioCtx.destination);
      overGain.connect(this.audioCtx.destination);

      osc.start(time);
      overtone.start(time);
      osc.stop(time + duration + 0.05);
      overtone.stop(time + duration + 0.05);
    },

    start() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === "suspended") {
        this.audioCtx.resume();
      }
      if (this.isPlaying) return;
      this.isPlaying = true;

      const tick = () => {
        if (!this.isPlaying) return;
        const [melody, bass] = this.notes[this.step % this.notes.length];
        const now = this.audioCtx.currentTime;
        if (melody) this.playTone(melody, now, 0.085, 1.5);
        if (bass) this.playTone(bass, now, 0.045, 1.8);
        this.step += 1;
      };

      tick();
      this.timer = setInterval(tick, 460);
    },

    stop() {
      this.isPlaying = false;
      clearInterval(this.timer);
      this.timer = null;
    }
  };

  let isMusicActive = false;
  let spotifyApi = null;
  let spotifyController = null;
  let spotifyReady = false;
  let desiredSpotifyUri = null;
  let pendingSpotifyPlay = false;
  let currentYoutubeEmbedBase = null;

  function setMusicVisualState(playing) {
    isMusicActive = playing;
  }

  function parseSpotifyUri(input) {
    if (!input) return null;
    const trimmed = input.trim();
    const uriMatch = trimmed.match(/^spotify:(track|album|playlist|episode):([a-zA-Z0-9]+)$/);
    if (uriMatch) {
      return `spotify:${uriMatch[1]}:${uriMatch[2]}`;
    }
    const urlMatch = trimmed.match(
      /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|episode)\/([a-zA-Z0-9]+)/
    );
    if (!urlMatch) return null;
    return `spotify:${urlMatch[1]}:${urlMatch[2]}`;
  }

  function mountSpotifyController(uri) {
    desiredSpotifyUri = uri;
    if (!uri) return;

    if (spotifyController) {
      try {
        spotifyController.loadUri(uri);
      } catch (err) {
        console.warn("Error actualizando URI de Spotify:", err);
      }
      return;
    }

    if (!spotifyApi) {
      // Aún cargando la Spotify iFrame API; se montará automáticamente en onSpotifyIframeApiReady
      return;
    }

    els.embedContainer.innerHTML = "";
    const mountEl = document.createElement("div");
    mountEl.id = "spotify-iframe-mount";
    els.embedContainer.appendChild(mountEl);

    spotifyReady = false;
    spotifyApi.createController(
      mountEl,
      {
        uri,
        width: "100%",
        height: 152,
        theme: "0"
      },
      (controller) => {
        spotifyController = controller;

        controller.addListener("ready", () => {
          spotifyReady = true;
          if (pendingSpotifyPlay) {
            pendingSpotifyPlay = false;
            try {
              controller.play();
            } catch (e) {
              console.warn("Spotify play pendiente bloqueado:", e);
            }
          }
        });

        controller.addListener("playback_update", (e) => {
          if (e && e.data && typeof e.data.isPaused === "boolean") {
            setMusicVisualState(!e.data.isPaused);
          }
        });
      }
    );
  }

  // Callback oficial que invoca https://open.spotify.com/embed/iframe-api/v1
  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    spotifyApi = IFrameAPI;
    if (state.musica && state.musica.modo === "spotify" && desiredSpotifyUri) {
      mountSpotifyController(desiredSpotifyUri);
    }
  };

  function parseYouTubeEmbedUrl(url) {
    if (!url) return null;
    let id = null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/
    ];
    for (const pat of patterns) {
      const m = url.match(pat);
      if (m) {
        id = m[1];
        break;
      }
    }
    if (!id) return null;
    return `https://www.youtube.com/embed/${id}?rel=0&enablejsapi=1`;
  }

  function destroySpotifyController() {
    if (spotifyController) {
      try {
        spotifyController.pause();
        if (typeof spotifyController.destroy === "function") {
          spotifyController.destroy();
        }
      } catch (e) {
        // ignorar
      }
      spotifyController = null;
      spotifyReady = false;
    }
    desiredSpotifyUri = null;
    pendingSpotifyPlay = false;
  }

  function stopAllMusic() {
    musicBox.stop();
    els.customAudio.pause();
    if (spotifyController) {
      try {
        spotifyController.pause();
      } catch (e) {
        // ignorar
      }
    }
    setMusicVisualState(false);
  }

  function configureMusicUI() {
    const m = state.musica || window.CARTA_CONFIG.musica;
    currentYoutubeEmbedBase = null;

    if (m.modo === "spotify" && els.embedContainer) {
      const uri = parseSpotifyUri(m.fuente);
      if (uri) {
        mountSpotifyController(uri);
      } else {
        destroySpotifyController();
        els.embedContainer.innerHTML = "";
      }
    } else if (m.modo === "youtube" && els.embedContainer) {
      destroySpotifyController();
      const embedUrl = parseYouTubeEmbedUrl(m.fuente);
      if (embedUrl) {
        currentYoutubeEmbedBase = embedUrl;
        els.embedContainer.innerHTML = `<iframe id="yt-embed-iframe" src="${embedUrl}" height="190" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        els.embedContainer.innerHTML = "";
      }
    } else {
      destroySpotifyController();
      if (els.embedContainer) els.embedContainer.innerHTML = "";
      if (m.modo === "url" && m.fuente) {
        if (!els.customAudio.getAttribute("src")) {
          els.customAudio.src = m.fuente;
        }
      }
    }
  }

  function fadeInAudio(audioEl, targetVolume = 0.78, durationMs = 1400) {
    audioEl.volume = 0.04;
    const start = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - start) / durationMs);
      audioEl.volume = 0.04 + (targetVolume - 0.04) * progress;
      if (progress < 1 && !audioEl.paused) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  async function startMusic(isAutoOnOpen = false) {
    const m = state.musica || window.CARTA_CONFIG.musica;

    if (m.modo === "spotify" && els.embedContainer) {
      const uri = parseSpotifyUri(m.fuente);
      if (!uri) return;
      if (spotifyController && spotifyReady) {
        try {
          spotifyController.play();
          setMusicVisualState(true);
        } catch (err) {
          console.warn("Não foi possível iniciar o Spotify automaticamente:", err);
        }
      } else {
        pendingSpotifyPlay = true;
        mountSpotifyController(uri);
      }
      return;
    }

    if (m.modo === "youtube" && els.embedContainer) {
      if (!currentYoutubeEmbedBase) return;
      const ytFrame = document.getElementById("yt-embed-iframe");
      if (ytFrame) {
        ytFrame.src = `${currentYoutubeEmbedBase}&autoplay=1`;
      }
      setMusicVisualState(true);
      return;
    }

    if (m.modo === "url") {
      const src = m.fuente;
      if (!src) return;
      if (!els.customAudio.currentSrc && !els.customAudio.getAttribute("src")) {
        els.customAudio.src = src;
      }
      try {
        els.customAudio.volume = 0.04;
        await els.customAudio.play();
        fadeInAudio(els.customAudio, 0.78, 1400);
        setMusicVisualState(true);
      } catch (err) {
        console.warn("Não foi possível reproduzir o áudio:", err);
      }
      return;
    }

    // Modo padrão: caixinha de música romântica
    musicBox.start();
    setMusicVisualState(true);
  }

  els.customAudio.addEventListener("pause", () => {
    if (state.musica.modo === "url" || state.musica.modo === "archivo") {
      setMusicVisualState(false);
    }
  });
  els.customAudio.addEventListener("play", () => {
    setMusicVisualState(true);
  });

  /* ============================================================
     3. RENDERIZADO DE LA CARTITA Y GALERÍA DE SNOOPY
     ============================================================ */
  function renderLetter() {
    els.envelopeBadge.textContent = state.etiquetaSobre || "Tienes una cartita especial";
    els.envelopeRecipient.textContent = state.destinataria || "Para ti";
    els.letterDate.textContent = state.fecha || "";
    els.letterGreeting.textContent = state.saludo || "Hola";
    els.letterPs.textContent = state.posdata || "";
    els.letterSignature.textContent = state.firma || "";

    // Cuerpo en párrafos con animación escalonada
    els.letterBody.innerHTML = "";
    const paragraphs = Array.isArray(state.mensaje)
      ? state.mensaje
      : String(state.mensaje || "")
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean);

    paragraphs.forEach((text, idx) => {
      const p = document.createElement("p");
      p.textContent = text;
      p.style.animationDelay = `${0.12 + idx * 0.12}s`;
      els.letterBody.appendChild(p);
    });

    // Galeria Polaroid do Snoopy (sem texto abaixo das fotos)
    els.polaroidGrid.innerHTML = "";
    const gallery = state.galeriaSnoopy || window.CARTA_CONFIG.galeriaSnoopy;
    gallery.forEach((item) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "polaroid-card";
      card.style.setProperty("--tilt", item.tilt || "0deg");
      const altText = item.alt || item.caption || "Snoopy";
      card.setAttribute("aria-label", `Ver ${altText}`);

      const isCover = item.src.includes("atardecer");
      const captionHtml = item.caption
        ? `<p class="polaroid-caption">${item.caption}</p>`
        : "";
      card.innerHTML = `
        <div class="polaroid-photo ${isCover ? "is-cover" : ""}">
          <img src="${item.src}" alt="${altText}" loading="lazy" />
        </div>
        ${captionHtml}
      `;

      card.addEventListener("click", (e) => {
        burstFlowers(e.clientX, e.clientY, 16);
        els.lightboxImg.src = item.src;
        els.lightboxImg.alt = altText;
        els.lightboxCaption.textContent = item.caption || "";
        els.lightbox.classList.remove("hidden");
      });

      els.polaroidGrid.appendChild(card);
    });

    configureMusicUI();
  }

  // Fechar lightbox
  function closeLightbox() {
    els.lightbox.classList.add("hidden");
  }
  els.closeLightboxBtn.addEventListener("click", closeLightbox);
  els.lightbox.addEventListener("click", (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });

  /* ============================================================
     4. INTERAÇÃO DO ENVELOPE ROSA (ABRIR / GUARDAR)
     ============================================================ */
  els.envelopeBtn.addEventListener("click", () => {
    if (isOpening) return;
    isOpening = true;

    const rect = els.envelopeBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    els.envelopeBtn.classList.add("is-opening");
    burstFlowers(cx, cy, 34);

    if (state.musica && state.musica.iniciarAlAbrir && !isMusicActive) {
      startMusic(true);
    }

    setTimeout(() => {
      els.envelopeStage.classList.add("is-fading-out");
    }, 680);

    setTimeout(() => {
      els.envelopeStage.classList.add("hidden");
      els.envelopeStage.classList.remove("is-fading-out");
      els.envelopeBtn.classList.remove("is-opening");
      els.letterStage.classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
      showerFromTop(24);
      isOpening = false;
    }, 1150);
  });

  // Fechar lightbox com Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
    }
  });

  // Inicializar tudo
  initParticles();
  renderLetter();
})();
