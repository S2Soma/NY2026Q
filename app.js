/* ============================================================
   CONFIGURATION
   ============================================================ */
const CONFIG = {
  INTRO_DURATION: 4500,
  MAX_PARTICLES: 600,
  EASING: 'cubic-bezier(0.22, 1, 0.36, 1)',
  COLORS: {
    gold: '#FFD700',
    red: '#D4243B',
    darkRed: '#8B0000',
    orange: '#FF6B35',
    warmWhite: '#FFF8E7',
    ember: '#FF4500',
  },
  PARTICLE_PALETTE: ['#FFD700', '#FFA500', '#FF6B35', '#D4243B', '#FF4500', '#FFE4B5'],
  CONFETTI_PALETTE: ['#FFD700', '#FFA500', '#FF6B35', '#D4243B', '#FFF8E7', '#DAA520'],
};

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;


/* ============================================================
   SOUND ENGINE
   Web Audio API – all sounds synthesized programmatically
   ============================================================ */
const SoundEngine = {
  ctx: null,
  masterGain: null,
  muted: false,
  initialized: false,
  ambientSource: null,
  ambientGain: null,

  init() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.6;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch (e) {
      console.warn('Web Audio not supported');
    }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  /* Create white noise buffer */
  _noiseBuffer(duration = 1) {
    const sr = this.ctx.sampleRate;
    const len = sr * duration;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  },

  /* Ambient wind – soft filtered noise loop */
  playAmbient() {
    if (!this.initialized) return;
    const buf = this._noiseBuffer(2);
    const source = this.ctx.createBufferSource();
    source.buffer = buf;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.5;

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.value = 0;
    this.ambientGain.gain.linearRampToValueAtTime(0.08, this.ctx.currentTime + 1);

    source.connect(filter);
    filter.connect(this.ambientGain);
    this.ambientGain.connect(this.masterGain);
    source.start();
    this.ambientSource = source;
  },

  stopAmbient() {
    if (this.ambientGain) {
      this.ambientGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5);
      setTimeout(() => {
        if (this.ambientSource) { try { this.ambientSource.stop(); } catch (e) { } }
      }, 600);
    }
  },

  /* Low frequency rumble */
  playRumble() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 50;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.15, this.ctx.currentTime + 0.3);
    gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 1.5);
  },

  /* Horse hooves – percussive hits */
  playHorseHooves() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    [0, 0.2, 0.35, 0.55].forEach(offset => {
      const buf = this._noiseBuffer(0.08);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bpf = this.ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.value = 800 + Math.random() * 400;
      bpf.Q.value = 2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.1, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      src.connect(bpf);
      bpf.connect(g);
      g.connect(this.masterGain);
      src.start(now + offset);
      src.stop(now + offset + 0.1);
    });
  },

  /* Shake wood rattle */
  playShake() {
    if (!this.initialized) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 10; i++) {
      const t = now + i * 0.1;
      const buf = this._noiseBuffer(0.06);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bpf = this.ctx.createBiquadFilter();
      bpf.type = 'bandpass';
      bpf.frequency.value = 2000 + Math.random() * 1000;
      bpf.Q.value = 3;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12 - i * 0.008, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bpf);
      bpf.connect(g);
      g.connect(this.masterGain);
      src.start(t);
      src.stop(t + 0.08);
    }
  },

  /* Firework burst */
  playFirework() {
    if (!this.initialized) return;
    const buf = this._noiseBuffer(0.4);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hpf = this.ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 1000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    src.connect(hpf);
    hpf.connect(g);
    g.connect(this.masterGain);
    src.start();
    src.stop(this.ctx.currentTime + 0.5);
  },

  /* Bass impact */
  playImpact() {
    if (!this.initialized) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.3, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  },

  /* Success chime – harmonious chord */
  playChime() {
    if (!this.initialized) return;
    const freqs = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    const now = this.ctx.currentTime;
    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, now + i * 0.08);
      g.gain.linearRampToValueAtTime(0.1, now + i * 0.08 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 1.5);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 1.6);
    });
  },

  /* Mute toggle with crossfade */
  toggleMute() {
    this.muted = !this.muted;
    if (!this.initialized) return;
    const target = this.muted ? 0 : 0.6;
    this.masterGain.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.3);
    document.getElementById('sound-toggle').classList.toggle('muted', this.muted);
    document.getElementById('sound-icon-on').style.display = this.muted ? 'none' : 'block';
    document.getElementById('sound-icon-off').style.display = this.muted ? 'block' : 'none';
  }
};


/* ============================================================
   PARTICLE ENGINE
   Neon firework background – infinite loop
   Rockets rise, explode into neon bursts with glow trails
   ============================================================ */
const ParticleEngine = {
  canvas: null,
  ctx: null,
  particles: [],
  rockets: [],
  running: false,
  W: 0, H: 0,
  dpr: 1,
  /* Neon palette for fireworks */
  NEON: [
    '#FF006E', '#FF4DA6',           /* neon pink */
    '#00F5FF', '#00CFCF',           /* neon cyan */
    '#FFD700', '#FFAA00',           /* neon gold */
    '#FF3131', '#FF6B35',           /* neon red-orange */
    '#39FF14', '#7FFF00',           /* neon green */
    '#BF00FF', '#E040FB',           /* neon purple */
    '#FF073A',                      /* neon crimson */
    '#00FF9F',                      /* neon mint */
    '#FDFF00',                      /* neon yellow */
  ],

  init(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
    window.addEventListener('resize', this._debounce(() => this.resize(), 200));
  },

  resize() {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = this.W * this.dpr;
    this.canvas.height = this.H * this.dpr;
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },

  start() {
    if (this.running) return;
    this.running = true;
    this._launchLoop();
    this._renderLoop();
  },

  stop() { this.running = false; },

  clear() {
    this.particles = [];
    this.rockets = [];
    this.ctx.clearRect(0, 0, this.W, this.H);
  },

  /* ---- Continuous rocket launcher ---- */
  _launchLoop() {
    if (!this.running) return;
    /* Launch 1-3 rockets at staggered times */
    const count = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      setTimeout(() => this._spawnRocket(), i * (150 + Math.random() * 250));
    }
    /* Next batch in 800-2000ms */
    setTimeout(() => this._launchLoop(), 800 + Math.random() * 1200);
  },

  _spawnRocket() {
    const x = this.W * 0.1 + Math.random() * this.W * 0.8;
    const targetY = this.H * 0.08 + Math.random() * this.H * 0.35;
    this.rockets.push({
      x, y: this.H + 10,
      targetY,
      vx: (Math.random() - 0.5) * 1.2,
      vy: -(this.H * 0.006 + Math.random() * this.H * 0.004), // Scaled to height
      color: this.NEON[Math.floor(Math.random() * this.NEON.length)],
      trail: [],
      alive: true,
    });
  },

  /* ---- Main render loop ---- */
  _renderLoop() {
    if (!this.running) return;
    const ctx = this.ctx;
    /* Fade-trail effect on transparent background */
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)'; // Adjust alpha for trail length
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.restore();

    this._updateRockets(ctx);
    this._updateParticles(ctx);

    requestAnimationFrame(() => this._renderLoop());
  },

  /* ---- Rockets (rising phase) ---- */
  _updateRockets(ctx) {
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy *= 0.99;
      /* Store trail points */
      r.trail.push({ x: r.x, y: r.y, a: 1 });
      if (r.trail.length > 18) r.trail.shift();
      /* Draw rocket trail */
      for (let j = 0; j < r.trail.length; j++) {
        const t = r.trail[j];
        t.a *= 0.88;
        ctx.save();
        ctx.globalAlpha = t.a * 0.7;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 8;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 1.5 * (j / r.trail.length), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      /* Draw rocket head */
      ctx.save();
      ctx.shadowColor = r.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      /* Explode when reaching target height or stalling */
      if (r.y <= r.targetY || Math.abs(r.vy) < 1) {
        this._explode(r.x, r.y, r.color);
        this.rockets.splice(i, 1);
      }
    }
  },

  /* ---- Neon explosion ---- */
  _explode(x, y, baseColor) {
    // SoundEngine.playFirework();
    /* Pick 1-2 colors for this burst */
    const colors = [baseColor];
    if (Math.random() > 0.5) {
      colors.push(this.NEON[Math.floor(Math.random() * this.NEON.length)]);
    }
    const style = Math.random();
    const count = 60 + Math.floor(Math.random() * 80);

    if (style < 0.35) {
      /* Spherical burst */
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.8 + Math.random() * 3.5;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          colors[i % colors.length], 70 + Math.random() * 40);
      }
    } else if (style < 0.6) {
      /* Ring burst */
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const speed = 2.5 + Math.random() * 1.5;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          colors[0], 60 + Math.random() * 30, 1.2);
      }
      /* Inner sparks */
      for (let i = 0; i < 20; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.5 + Math.random() * 1.5;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          '#FFF', 40 + Math.random() * 20, 0.8);
      }
    } else if (style < 0.8) {
      /* Double ring */
      for (let i = 0; i < count * 0.6; i++) {
        const angle = (Math.PI * 2 * i) / (count * 0.6);
        const speed = 3 + Math.random() * 1;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          colors[0], 65 + Math.random() * 30, 1.5);
      }
      for (let i = 0; i < count * 0.4; i++) {
        const angle = (Math.PI * 2 * i) / (count * 0.4) + 0.15;
        const speed = 1.5 + Math.random() * 1;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          colors[colors.length - 1], 80 + Math.random() * 30, 1);
      }
    } else {
      /* Willow / waterfall burst */
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const speed = 1 + Math.random() * 2.5;
        this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
          colors[i % colors.length], 100 + Math.random() * 50, 1.5, 0.06);
      }
    }
  },

  _addParticle(x, y, vx, vy, color, life, size, gravity) {
    if (this.particles.length >= CONFIG.MAX_PARTICLES) this.particles.shift();
    this.particles.push({
      x, y, vx, vy,
      color,
      life, maxLife: life,
      size: size || (1 + Math.random() * 2),
      friction: 0.975 + Math.random() * 0.015,
      gravity: gravity !== undefined ? gravity : (0.02 + Math.random() * 0.02),
      trail: [],
    });
  },

  /* ---- Particle update & draw (neon glow) ---- */
  _updateParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= 1;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      /* Store trail */
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();
      /* Physics */
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= p.friction;
      p.vy *= p.friction;
      p.vy += p.gravity;
      const alpha = Math.min(1, p.life / (p.maxLife * 0.25));
      /* Draw trail (neon glow line) */
      if (p.trail.length > 1) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.4;
        ctx.strokeStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.lineWidth = p.size * 0.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let j = 1; j < p.trail.length; j++) {
          ctx.lineTo(p.trail[j].x, p.trail[j].y);
        }
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      }
      /* Draw particle head */
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      /* Bright core */
      ctx.shadowBlur = 0;
      ctx.globalAlpha = alpha * 0.6;
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  },

  /* ---- Utility: sparks for button interaction ---- */
  addSparks(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 2.5;
      this._addParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
        this.NEON[Math.floor(Math.random() * this.NEON.length)],
        30 + Math.random() * 25, 1.5);
    }
  },

  addFirework(x, y, count = 80) {
    this._explode(x, y, this.NEON[Math.floor(Math.random() * this.NEON.length)]);
  },

  _debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }
};


/* ============================================================
   CONFETTI ENGINE
   Separate canvas for confetti overlay on Đại Cát
   ============================================================ */
const ConfettiEngine = {
  canvas: null,
  ctx: null,
  pieces: [],
  running: false,
  W: 0, H: 0, dpr: 1,

  init(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = this.W * this.dpr;
    this.canvas.height = this.H * this.dpr;
    this.canvas.style.width = this.W + 'px';
    this.canvas.style.height = this.H + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  },

  burst(count = 80) {
    this.pieces = [];
    for (let i = 0; i < count; i++) {
      this.pieces.push({
        x: this.W / 2 + (Math.random() - 0.5) * 100,
        y: this.H / 2 - 100,
        vx: (Math.random() - 0.5) * 8,
        vy: -Math.random() * 6 - 2,
        size: 4 + Math.random() * 6,
        color: CONFIG.CONFETTI_PALETTE[Math.floor(Math.random() * CONFIG.CONFETTI_PALETTE.length)],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.15,
        life: 120 + Math.random() * 60,
        maxLife: 180,
        gravity: 0.08 + Math.random() * 0.04,
        friction: 0.99,
      });
    }
    if (!this.running) {
      this.running = true;
      this._loop();
    }
  },

  _loop() {
    if (this.pieces.length === 0) { this.running = false; this.ctx.clearRect(0, 0, this.W, this.H); return; }
    this.ctx.clearRect(0, 0, this.W, this.H);
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i];
      p.life--;
      if (p.life <= 0) { this.pieces.splice(i, 1); continue; }
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.friction;
      p.rotation += p.rotSpeed;
      const alpha = Math.min(1, p.life / (p.maxLife * 0.3));
      this.ctx.save();
      this.ctx.globalAlpha = alpha;
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      this.ctx.restore();
    }
    requestAnimationFrame(() => this._loop());
  }
};


/* ============================================================
   FORTUNE ENGINE
   Weighted random fortune system with 20 fortunes
   ============================================================ */
const FortuneEngine = {
  fortunes: [
    {
      id: 1, number: 1, name: 'Ngựa Chúa', level: 'Tối Thượng',
      message: 'Bạn làm cái giống gì cũng siêu cấp suôn sẻ và thành quả tới nhanh hơn dự kiến, hạnh phúc bao vây bốn phía.',
      advice: 'Đừng ngủ quên trên chiến thắng, vì chiến thắng còn nhiều nữa.',
      lucky: { color: 'Xanh lá', number: 1, direction: 'Hướng về gia đình' },
      weight: 5
    },
    {
      id: 2, number: 3, name: 'Ngựa Xích Thố', level: 'Thượng Hạng',
      message: 'Năm nay là năm của bạn — sức trẻ ùa về khiến năng lượng trong bạn bùng cháy hừng hực. Tinh thần mạnh mẽ dẫn lối mọi người tới sự thành công.',
      advice: 'Không ngại va chạm.',
      lucky: { color: 'Vàng', number: 8, direction: 'Hướng tới thành công' },
      weight: 5
    },
    {
      id: 3, number: 8, name: 'Ngựa Ngựa', level: 'Thượng Cát',
      message: 'Tiền tài và tình cảm kéo tới đông như hội. Bạn chỉ việc dang tay đón nhận.',
      advice: 'Cứ tiến lên, vũ trụ đang ủng hộ bạn.',
      lucky: { color: 'Cam', number: 6, direction: 'Hướng nào cũng được' },
      weight: 5
    },
    {
      id: 4, number: 11, name: 'Ngựa Đáo Thành Công', level: 'Đại Đại Đi',
      message: 'Thành công chiếm chỗ của khó khăn, sự nghiệp tiếp tục phất như cờ gặp bão cấp 19.',
      advice: 'Giữ nhịp độ và tận hưởng hành trình.',
      lucky: { color: 'Trắng', number: 4, direction: 'Hướng Ngoại' },
      weight: 5
    },
    {
      id: 5, number: 18, name: 'Bạch Ngựa Quàng Tử', level: 'Đại Cát',
      message: 'Không cần gồng, vẫn thắng. Bạn chill mà lộc vẫn tự tìm tới. Có thể đón nhận niềm vui lớn.',
      advice: 'Giữ tinh thần thoải mái. Chia sẻ niềm vui với người thân.',
      lucky: { color: 'Hồng', number: 3, direction: 'Hướng tới những điều tốt đẹp' },
      weight: 5
    },
    {
      id: 6, number: 6, name: 'Ngựa Khai Vận', level: 'Cát',
      message: 'Mọi lối đi đều có cửa sáng. Bạn chọn hướng nào cũng hợp vận.',
      advice: 'Tin vào trực giác.',
      lucky: { color: 'Hồng cam', number: 2, direction: 'Hướng Dương' },
      weight: 10
    },
    {
      id: 7, number: 9, name: 'Ngựa Ngáo Ngơ', level: 'Trung Cát',
      message: 'Mọi điều may mắn tấn công bất ngờ không trở tay kịp. Sức khỏe bị mạnh quá mức.',
      advice: 'Sống chậm lại và tận hưởng đi.',
      lucky: { color: 'Trắng mây', number: 7, direction: 'Hướng đi chơi' },
      weight: 10
    },
    {
      id: 8, number: 15, name: 'Ngựa Sáng Tạo', level: 'Trung Cát',
      message: 'Ý tưởng tuôn ra không ngừng như núi lửa phun trào. Mọi thứ đều được giải quyết một cách nhanh chóng.',
      advice: 'Đi từng bước vững chắc. Ghi lại mọi ý tưởng lóe lên.',
      lucky: { color: 'Nâu', number: 5, direction: 'Hướng Tới Tương Lai' },
      weight: 10
    },
  ],

  /* Special easter egg fortune */
  easterEgg: {
    id: 99, number: 99, name: 'Thần Mã Giáng Thế', level: 'Tối Thượng',
    message: 'Thần ngựa giáng trần, ban phúc vô biên! Đây là quẻ linh thiêng hiếm có, chỉ xuất hiện cho những tâm hồn chân thành nhất.',
    advice: 'Bạn đã được Thần Mã chọn. Hãy tin rằng năm nay mọi ước mơ đều có thể thành hiện thực.',
    lucky: { color: 'Vàng ròng', number: 88, direction: 'Tứ phương' },
    weight: 0
  },

  /* Weighted random selection */
  getRandomFortune() {
    const totalWeight = this.fortunes.reduce((sum, f) => sum + f.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const f of this.fortunes) {
      roll -= f.weight;
      if (roll <= 0) return f;
    }
    return this.fortunes[this.fortunes.length - 1];
  },

  getBadgeClass(level) {
    switch (level) {
      case 'Tối Thượng': return 'badge-toi-thuong';
      case 'Thượng Hạng': return 'badge-thuong-hang';
      case 'Thượng Cát': return 'badge-thuong-cat';
      case 'Đại Đại Đi': return 'badge-dai-dai-di';
      case 'Đại Cát': return 'badge-dai-cat';
      case 'Cát': return 'badge-cat';
      case 'Trung Cát': return 'badge-trung-cat';
      default: return 'badge-cat';
    }
  },

  getBadgeColor(level) {
    switch (level) {
      case 'Tối Thượng': return '#FF006E';
      case 'Thượng Hạng': return '#FFD700';
      case 'Thượng Cát': return '#FFA500';
      case 'Đại Đại Đi': return '#FF6B35';
      case 'Đại Cát': return '#D4243B';
      case 'Cát': return '#39FF14';
      case 'Trung Cát': return '#00F5FF';
      default: return '#39FF14';
    }
  },

  /* Check if this level triggers special confetti effect */
  isSpecial(level) {
    return ['Tối Thượng', 'Thượng Hạng', 'Thượng Cát'].includes(level);
  }
};


/* ============================================================
   HISTORY ENGINE
   LocalStorage persistence for fortune history
   ============================================================ */
const HistoryEngine = {
  KEY: 'gieo-que-2026-history',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch { return []; }
  },

  save(fortune) {
    const history = this.getAll();
    history.unshift({
      id: fortune.id,
      name: fortune.name,
      type: fortune.level, // Fixed: use level instead of type
      date: new Date().toLocaleString('vi-VN'),
      luckyNumber: fortune.lucky.number,
    });
    if (history.length > 50) history.length = 50;
    localStorage.setItem(this.KEY, JSON.stringify(history));
  },

  clearAll() {
    localStorage.removeItem(this.KEY);
  },

  renderList() {
    const list = document.getElementById('history-list');
    const history = this.getAll();
    if (history.length === 0) {
      list.innerHTML = '<div class="history-empty">Chưa có quẻ nào được gieo.<br>Hãy bắt đầu nghi lễ đầu năm!</div>';
      return;
    }
    let html = '';
    history.forEach(h => {
      const color = FortuneEngine.getBadgeColor(h.type);
      html += `
        <div class="history-item">
          <div class="hi-badge" style="background:${color}"></div>
          <div class="hi-info">
            <div class="hi-name">${h.name}</div>
            <div class="hi-type" style="color:${color}">${h.type} · Số may: ${h.luckyNumber}</div>
          </div>
          <div class="hi-date">${h.date}</div>
        </div>`;
    });
    html += '<button class="history-clear" onclick="HistoryEngine.clearAll(); HistoryEngine.renderList();">Xóa lịch sử</button>';
    list.innerHTML = html;
  },

  show() {
    const modal = document.getElementById('history-modal');
    const panel = document.getElementById('history-panel');
    modal.classList.remove('hidden');
    this.renderList();
    gsap.fromTo(panel, { y: '100%' }, { y: 0, duration: 0.5, ease: 'power3.out' });
    gsap.fromTo('#history-backdrop', { opacity: 0 }, { opacity: 1, duration: 0.3 });
  },

  hide() {
    const panel = document.getElementById('history-panel');
    gsap.to(panel, {
      y: '100%', duration: 0.4, ease: 'power3.in',
      onComplete: () => document.getElementById('history-modal').classList.add('hidden')
    });
    gsap.to('#history-backdrop', { opacity: 0, duration: 0.3 });
  }
};


/* ============================================================
   INTRO ENGINE
   Cinematic intro sequence – 4.5s
   ============================================================ */
const IntroEngine = {
  canvas: null,
  ctx: null,
  particles: [],
  timeline: null,
  animFrame: null,
  onComplete: null,

  play(callback) {
    this.onComplete = callback;

    if (prefersReducedMotion) {
      callback();
      return;
    }

    const introEl = document.getElementById('intro');
    const gateEl = document.getElementById('gate');
    gateEl.classList.add('hidden');
    introEl.classList.remove('hidden');

    this.canvas = document.getElementById('intro-canvas');
    this.ctx = this.canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    this.canvas.width = W * dpr;
    this.canvas.height = H * dpr;
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = W; this.H = H;

    /* Letter-by-letter setup for "Xuân 2026" */
    const text1El = document.getElementById('intro-text1');
    const chars = 'Xuân 2026'.split('');
    text1El.innerHTML = chars.map(c => c === ' '
      ? '<span style="display:inline-block;width:0.3em;">&nbsp;</span>'
      : `<span style="display:inline-block;opacity:0;transform:translateY(10px)">${c}</span>`
    ).join('');

    this._startParticleLoop();
    this._buildTimeline();
  },

  _startParticleLoop() {
    const loop = () => {
      this.ctx.clearRect(0, 0, this.W, this.H);
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life--;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += p.vx; p.y += p.vy;
        p.vx *= p.friction; p.vy *= p.friction;
        p.vy += (p.gravity || 0);
        const alpha = Math.min(1, p.life / (p.maxLife * 0.3));
        this.ctx.save();
        this.ctx.globalAlpha = alpha * (p.opacity || 1);
        this.ctx.shadowColor = p.color;
        this.ctx.shadowBlur = p.glow || 0;
        this.ctx.fillStyle = p.color;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
      }
      this.animFrame = requestAnimationFrame(loop);
    };
    loop();
  },

  _addDust(count = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.W,
        y: this.H + Math.random() * 20,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -Math.random() * 0.8 - 0.2,
        size: Math.random() * 1.5 + 0.5,
        color: CONFIG.PARTICLE_PALETTE[Math.floor(Math.random() * CONFIG.PARTICLE_PALETTE.length)],
        life: 200 + Math.random() * 200,
        maxLife: 400,
        friction: 1,
        gravity: -0.002,
        opacity: 0.4,
        glow: 4,
      });
    }
  },

  _addFireworkParticles(x, y, count = 10) {
    const color = CONFIG.PARTICLE_PALETTE[Math.floor(Math.random() * 3)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2 + Math.random() * 4;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1 + Math.random() * 2.5,
        color,
        life: 50 + Math.random() * 30,
        maxLife: 80,
        friction: 0.96,
        gravity: 0.04,
        opacity: 1,
        glow: 10,
      });
    }
  },

  _addEmbers(count = 8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        vx: (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: 0.8 + Math.random() * 1.2,
        color: CONFIG.COLORS.ember,
        life: 100 + Math.random() * 100,
        maxLife: 200,
        friction: 0.995,
        gravity: 0,
        opacity: 0.7,
        glow: 6,
      });
    }
  },

  _buildTimeline() {
    const tl = gsap.timeline({ onComplete: () => this._finish() });
    const text1El = document.getElementById('intro-text1');
    const text2El = document.getElementById('intro-text2');
    const horseEl = document.getElementById('intro-horse');
    const flashEl = document.getElementById('intro-flash');
    const introEl = document.getElementById('intro');
    const letters = text1El.querySelectorAll('span');

    /* Scene 1: Darkness Awakens (0–800ms) */
    tl.to(introEl, { background: 'radial-gradient(ellipse at center bottom, #1a0505 0%, #050000 100%)', duration: 0.5, delay: 0.3 });
    tl.call(() => { SoundEngine.playAmbient(); SoundEngine.playRumble(); }, null, 0);
    tl.call(() => this._addDust(15), null, 0.3);
    tl.call(() => this._addDust(10), null, 0.6);

    /* Scene 2: The Fire Ignites (800–2000ms) */
    letters.forEach((span, i) => {
      tl.to(span, {
        opacity: 1, y: 0,
        duration: 0.15,
        ease: 'power2.out'
      }, 0.8 + i * 0.06);
    });
    tl.to(text1El, { letterSpacing: '0.08em', duration: 0.6, ease: 'power2.out' }, 0.8);
    /* Fire sparks during text reveal */
    tl.call(() => this._addEmbers(10), null, 1.0);
    /* Text 2 */
    tl.to(text2El, { opacity: 0.85, filter: 'blur(0px)', scale: 1, duration: 0.6, ease: 'power2.out' }, 1.3);
    tl.from(text2El, { scale: 0.95, duration: 0.6, ease: 'power2.out' }, 1.3);
    tl.call(() => this._addEmbers(8), null, 1.5);

    /* Scene 3: The Horse Spirit (2000–3300ms) */
    tl.to(horseEl, { opacity: 0.25, duration: 0.8, ease: 'power2.out' }, 2.0);
    tl.call(() => SoundEngine.playHorseHooves(), null, 2.2);
    tl.call(() => this._addDust(8), null, 2.3);
    tl.call(() => this._addEmbers(6), null, 2.5);

    tl.call(() => {
      this._addFireworkParticles(this.W / 2, this.H * 0.35, 10);
      // SoundEngine.playFirework();
      SoundEngine.playImpact();
    }, null, 3.3);
    tl.to(introEl, { scale: 1.04, duration: 0.5, ease: 'power2.out' }, 3.3);
    tl.to(introEl, { scale: 1, duration: 0.4, ease: 'power2.inOut' }, 3.8);
    /* Fade out texts */
    tl.to([text1El, text2El, horseEl], { opacity: 0, duration: 0.4 }, 3.5);

    /* Scene 5: Transition Portal (4200–4500ms) */
    tl.to(flashEl, { opacity: 0.6, duration: 0.15 }, 4.2);
    tl.to(flashEl, { opacity: 0, duration: 0.3 }, 4.35);
    tl.to(introEl, { filter: 'blur(4px)', opacity: 0, duration: 0.3 }, 4.2);

    this.timeline = tl;
  },

  _finish() {
    cancelAnimationFrame(this.animFrame);
    this.particles = [];
    document.getElementById('intro').classList.add('hidden');
    SoundEngine.stopAmbient();
    if (this.onComplete) this.onComplete();
  },

  skip() {
    if (this.timeline) this.timeline.kill();
    cancelAnimationFrame(this.animFrame);
    this.particles = [];
    document.getElementById('intro').classList.add('hidden');
    SoundEngine.stopAmbient();
    if (this.onComplete) this.onComplete();
  }
};


/* ============================================================
   RITUAL ENGINE
   Sacred button interaction + shake + reveal
   ============================================================ */
const RitualEngine = {
  btn: null,
  isRitualActive: false,
  swipeCount: 0,
  lastSwipeTime: 0,
  touchStartY: 0,

  init() {
    this.btn = document.getElementById('ritual-btn');
    this.btn.addEventListener('pointerdown', (e) => this._onPress(e));
    this.btn.addEventListener('pointerup', () => this._onRelease());
    this.btn.addEventListener('pointerleave', () => this._onRelease());

    /* Easter egg: triple swipe on home screen */
    const home = document.getElementById('home');
    home.addEventListener('touchstart', (e) => {
      this.touchStartY = e.touches[0].clientY;
    }, { passive: true });
    home.addEventListener('touchend', (e) => {
      const dy = this.touchStartY - (e.changedTouches?.[0]?.clientY || 0);
      if (Math.abs(dy) > 80) {
        const now = Date.now();
        if (now - this.lastSwipeTime > 2000) this.swipeCount = 0;
        this.swipeCount++;
        this.lastSwipeTime = now;
        if (this.swipeCount >= 3) {
          this.swipeCount = 0;
          this._triggerEasterEgg();
        }
      }
    }, { passive: true });

    document.getElementById('close-fortune').addEventListener('click', () => this.closeFortune());
    document.getElementById('fortune-backdrop').addEventListener('click', () => this.closeFortune());
  },

  _onPress(e) {
    if (this.isRitualActive) return;
    const rect = this.btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    ParticleEngine.addSparks(cx, cy, 6);

    gsap.to(this.btn, {
      scale: 0.93, duration: 0.15,
      ease: 'power2.out',
      boxShadow: '0 0 40px rgba(255,215,0,0.4), 0 0 80px rgba(255,215,0,0.2), inset 0 0 20px rgba(255,215,0,0.3)'
    });
  },

  _onRelease() {
    if (this.isRitualActive) return;
    gsap.to(this.btn, {
      scale: 1, duration: 0.3,
      ease: 'elastic.out(1, 0.5)',
      boxShadow: '0 0 20px rgba(255,215,0,0.15), inset 0 0 10px rgba(255,215,0,0.05)'
    });
    this._startRitual();
  },

  _startRitual() {
    if (this.isRitualActive) return;
    this.isRitualActive = true;
    this.btn.classList.remove('idle-pulse');

    SoundEngine.playShake();
    this._shakeAnimation();
  },

  _shakeAnimation() {
    const rect = this.btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const tl = gsap.timeline({
      onComplete: () => {
        const fortune = FortuneEngine.getRandomFortune();
        this._revealFortune(fortune);
      }
    });

    /* 10 oscillations with decreasing amplitude */
    for (let i = 0; i < 10; i++) {
      const angle = (i % 2 === 0 ? 1 : -1) * 6 * (1 - i / 12);
      const yBounce = -4 * (1 - i / 12);
      tl.to(this.btn, {
        rotation: angle,
        y: yBounce,
        duration: 0.1,
        ease: 'power1.inOut',
        onStart: () => {
          if (i % 2 === 0) ParticleEngine.addSparks(cx + (Math.random() - 0.5) * 60, cy + (Math.random() - 0.5) * 60, 3);
        }
      });
    }
    tl.to(this.btn, { rotation: 0, y: 0, duration: 0.3, ease: 'elastic.out(1, 0.4)' });
  },

  _revealFortune(fortune) {
    HistoryEngine.save(fortune);

    const modal = document.getElementById('fortune-modal');
    const card = document.getElementById('fortune-card');
    const backdrop = document.getElementById('fortune-backdrop');

    /* Fill card content */
    /* Fill card content */
    document.getElementById('fc-level').textContent = fortune.level;
    // Badge removed
    document.getElementById('fc-name').textContent = fortune.name;

    // Main Message (was summary, but we use message for long text)
    document.getElementById('fc-message-content').textContent = fortune.message;

    // Advice
    document.getElementById('fc-advice-content').textContent = fortune.advice;

    document.getElementById('fc-lucky').innerHTML = `
      <div class="lucky-item"><div class="label">Màu may mắn</div><div class="value">${fortune.lucky.color}</div></div>
      <div class="lucky-item"><div class="label">Số may mắn</div><div class="value">${fortune.lucky.number}</div></div>
      <div class="lucky-item" style="grid-column: span 2"><div class="label">Hướng tốt</div><div class="value">${fortune.lucky.direction}</div></div>
      <!-- Removed Lucky Time -->
    `;

    modal.classList.remove('hidden');

    /* Reveal animation timeline */
    const tl = gsap.timeline();
    tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    tl.fromTo(card, { y: 60, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.6,
      ease: 'power3.out'
    }, 0.1);
    /* Glow border animation */
    tl.fromTo(card, {
      boxShadow: '0 0 0 rgba(255,215,0,0), 0 25px 60px rgba(0,0,0,0.5)'
    }, {
      boxShadow: '0 0 50px rgba(255,215,0,0.15), 0 25px 60px rgba(0,0,0,0.5)',
      duration: 0.6, ease: 'power2.out'
    }, 0.3);

    /* Content line-by-line fade */
    const content = card.querySelectorAll('.fortune-name, .fortune-message-box, .fortune-advice-section, .fortune-lucky');
    gsap.fromTo(content, { opacity: 0, y: 10 }, {
      opacity: 1, y: 0,
      stagger: 0.08,
      duration: 0.4,
      ease: 'power2.out',
      delay: 0.5
    });

    /* Đại Cát special effects */
    if (FortuneEngine.isSpecial(fortune.level)) {
      SoundEngine.playChime();
      setTimeout(() => {
        ConfettiEngine.burst(80);
        // SoundEngine.playFirework();
      }, 600);
    }
  },

  closeFortune() {
    const modal = document.getElementById('fortune-modal');
    const card = document.getElementById('fortune-card');
    gsap.to(card, { y: 40, opacity: 0, duration: 0.3, ease: 'power2.in' });
    gsap.to('#fortune-backdrop', {
      opacity: 0, duration: 0.3,
      onComplete: () => {
        modal.classList.add('hidden');
        this.isRitualActive = false;
        this.btn.classList.add('used');
      }
    });
  },

  _triggerEasterEgg() {
    if (this.isRitualActive) return;
    this.isRitualActive = true;
    this.btn.classList.remove('idle-pulse');

    /* Special visual feedback */
    const rect = this.btn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    ParticleEngine.addFirework(cx, cy, 60);
    SoundEngine.playImpact();
    // SoundEngine.playFirework();
    SoundEngine.playChime();

    gsap.to(this.btn, {
      scale: 1.1, duration: 0.3,
      ease: 'power2.out',
      yoyo: true, repeat: 1,
      onComplete: () => {
        this._revealFortune(FortuneEngine.easterEgg);
      }
    });
  }
};

/* =========================================================================
   WISH ENGINE
   ========================================================================= */
const WishEngine = {
  wishes: [
    "Đình Mảnh chúc bạn có một năm mới siêu cấp dũ trụ dui dẻ khỏe mạnh hấp bia các kiểu luôn, công việc thì mượt mà dí lại đét lai luôn cuối cùng là lúc nào cũng bị may mắn đỉnh nóc kịch trần luôn :)))"
  ],

  modal: null,
  content: null,
  used: false,

  init() {
    this.modal = document.getElementById('wish-modal');
    this.content = document.getElementById('wish-content');

    const btn = document.getElementById('wish-btn');
    if (btn) btn.addEventListener('click', () => this.show());

    document.getElementById('close-wish').addEventListener('click', () => this.hide());
    document.getElementById('wish-backdrop').addEventListener('click', () => this.hide());
  },

  show() {
    if (this.used) return;
    this.used = true;
    const randomWish = this.wishes[Math.floor(Math.random() * this.wishes.length)];
    this.content.textContent = randomWish;
    this.modal.classList.remove('hidden');

    // Simple entry animation
    gsap.fromTo('#wish-card', { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(1.7)' });

    SoundEngine.playChime();
    // SoundEngine.playFirework();
    ConfettiEngine.burst(30);
    document.getElementById('wish-btn').classList.add('used');
  },

  hide() {
    gsap.to('#wish-card', { scale: 0.8, opacity: 0, duration: 0.2 });
    setTimeout(() => {
      this.modal.classList.add('hidden');
    }, 200);
  }
};


/* ============================================================
   APP CONTROLLER
   Main application orchestration
   ============================================================ */
const App = {

  init() {
    /* Initialize engines */
    SoundEngine.init();
    WishEngine.init();

    /* Initialize particle engines */
    ParticleEngine.init(document.getElementById('fx-canvas'));
    ConfettiEngine.init(document.getElementById('confetti-canvas'));

    /* Gate screen skipped - start immediately */
    // document.getElementById('gate').addEventListener('click', () => this._startExperience());
    this._startExperience();

    /* Skip intro */
    document.getElementById('skip-intro').addEventListener('click', (e) => {
      e.stopPropagation();
      IntroEngine.skip();
    });

    /* History button */
    document.getElementById('history-btn').addEventListener('click', () => HistoryEngine.show());
    document.getElementById('history-backdrop').addEventListener('click', () => HistoryEngine.hide());

    /* History swipe-to-close */
    let histStartY = 0;
    const panel = document.getElementById('history-panel');
    panel.addEventListener('touchstart', (e) => {
      if (panel.scrollTop <= 0) histStartY = e.touches[0].clientY;
    }, { passive: true });
    panel.addEventListener('touchend', (e) => {
      const dy = (e.changedTouches?.[0]?.clientY || 0) - histStartY;
      if (dy > 60 && panel.scrollTop <= 0) HistoryEngine.hide();
    }, { passive: true });

    /* Sound toggle */
    document.getElementById('sound-toggle').addEventListener('click', () => SoundEngine.toggleMute());

    /* Set image background (commented out time-based bg) */
    // this._setTimeBg();
  },

  _startExperience() {
    SoundEngine.init();
    SoundEngine.resume();

    IntroEngine.play(() => this._showHome());
  },

  _showHome() {
    const home = document.getElementById('home');
    const soundBtn = document.getElementById('sound-toggle');
    home.classList.remove('hidden');
    soundBtn.classList.remove('hidden');

    /* Initialize ritual engine */
    RitualEngine.init();

    /* Start neon fireworks background (infinite loop) */
    ParticleEngine.start();

    /* Home entrance animation */
    gsap.fromTo('#home-title', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', delay: 0.2 });
    gsap.fromTo('#ritual-btn', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.5)', delay: 0.5 });
    gsap.fromTo('#wish-btn', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.5)', delay: 0.65 });
    gsap.fromTo('#home-footer', { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 0.8 });

    /* Start ambient sound */
    SoundEngine.playAmbient();
  },

  /* Dynamic time-based background gradient */
  _setTimeBg() {
    const hour = new Date().getHours();
    const bg = document.getElementById('home-bg');
    let gradient;
    if (hour >= 5 && hour < 7) {
      /* Dawn */
      gradient = 'radial-gradient(ellipse at center bottom, #2d1a3d 0%, #1a0a2a 40%, #0a0505 100%)';
    } else if (hour >= 7 && hour < 17) {
      /* Day */
      gradient = 'radial-gradient(ellipse at center bottom, #2d1505 0%, #1a0a05 40%, #0a0505 100%)';
    } else if (hour >= 17 && hour < 19) {
      /* Dusk */
      gradient = 'radial-gradient(ellipse at center bottom, #3d1a0a 0%, #2d0a05 40%, #0a0505 100%)';
    } else {
      /* Night */
      gradient = 'radial-gradient(ellipse at center bottom, #150a1a 0%, #0a0510 40%, #050005 100%)';
    }
    if (bg) bg.style.background = gradient;
  }
};

/* ============================================================
   BOOTSTRAP
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => App.init());
