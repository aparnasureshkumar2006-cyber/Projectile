(() => {
  'use strict';

  /**
   * Explicit top-level game states covering the complete gameplay lifecycle.
   */
  const GAME_STATES = Object.freeze({
    MAIN_MENU: 'main-menu',
    PLAYING: 'playing',
    LEVEL_COMPLETE: 'level-complete',
    GAME_VICTORY: 'game-victory',
    LEVEL_FAILED: 'level-failed',
    GAME_OVER: 'game-over',
  });

  /**
   * Level definitions powering the Level Selection UI and arena accent tint.
   */
  const LEVELS = Object.freeze([
    Object.freeze({
      id: 1,
      code: '01',
      name: 'Absorption Training',
      difficulty: 'Training',
      rating: 1,
      timeLimit: 90,
      tutorial: true,
      enemyHpMult: 0.75,
      enemySpeedMult: 0.62,
      fireCooldownMult: 1.15,
      projectileSpeedMult: 0.5,
      projectileDamageMult: 0.45,
      leadFactorMult: 0,
      trainingEnergyValue: 15,
      absorbObjective: 2,
      accent: '#38bdf8',
      accentRgb: '56, 189, 248',
      description: 'Low-hazard arena with 2 basic drones, slow bolts, and guided SPACE / E prompts.',
    }),
    Object.freeze({
      id: 2,
      code: '02',
      name: 'Shifting Arena',
      difficulty: 'Hard',
      rating: 3,
      timeLimit: 75,
      countdownChallenge: true,
      shiftingArena: true,
      aggressive: true,
      multiPatterns: true,
      playerMaxEnergy: 60,
      playerMaxOrbs: 4,
      enemyHpMult: 1.0,
      enemySpeedMult: 1.22,
      fireCooldownMult: 0.72,
      projectileSpeedMult: 1.42,
      projectileDamageMult: 1.1,
      absorbObjective: 6,
      accent: '#2dd4bf',
      accentRgb: '45, 212, 191',
      description: 'Moving walls & platforms, 6 aggressive foes, multi-shot patterns, and 60 EN cap.',
    }),
    Object.freeze({
      id: 3,
      code: '03',
      name: 'Velocity',
      difficulty: 'Tactical',
      rating: 3,
      timeLimit: 90,
      accent: '#818cf8',
      accentRgb: '129, 140, 248',
      description: 'High-tempo harmonic rings that reward rapid reaction timing.',
    }),
    Object.freeze({
      id: 4,
      code: '04',
      name: 'Overdrive',
      difficulty: 'Intense',
      rating: 4,
      timeLimit: 105,
      accent: '#f59e0b',
      accentRgb: '245, 158, 11',
      description: 'Volatile arena flux with escalating pulse cadence and dense lanes.',
    }),
    Object.freeze({
      id: 5,
      code: '05',
      name: 'Singularity',
      difficulty: 'Apex',
      rating: 5,
      timeLimit: 120,
      accent: '#fb7185',
      accentRgb: '251, 113, 133',
      description: 'Extreme resonance sector engineered for peak absorption mastery.',
    }),
  ]);

  /**
   * Enemy archetype definitions with distinct silhouettes, palettes, HP, and AI behaviors.
   */
  const ENEMY_TYPES = Object.freeze({
    drone: Object.freeze({
      id: 'drone',
      label: 'Drone',
      radius: 17,
      baseHp: 40,
      speed: 145,
      accel: 520,
      turnRate: 8,
      preferredRange: 185,
      rangeBand: 36,
      ai: 'orbit',
      accent: '#f59e0b',
      accentRgb: '245, 158, 11',
      hullTop: '#3a2d14',
      hullBottom: '#161108',
      fireCooldown: 2.15,
      projectileSpeed: 295,
      projectileRadius: 5,
      projectileStyle: 'bolt',
      projectileBounces: 0,
      projectileSpread: 0,
      muzzleOffset: 19,
      leadFactor: 0.18,
      energyValue: 10,
      projectileDamage: 12,
      scoreValue: 100,
    }),
    sentinel: Object.freeze({
      id: 'sentinel',
      label: 'Sentinel',
      radius: 23,
      baseHp: 100,
      speed: 86,
      accel: 290,
      turnRate: 4.5,
      preferredRange: 120,
      rangeBand: 24,
      ai: 'advance',
      accent: '#fb7185',
      accentRgb: '251, 113, 133',
      hullTop: '#3d1c29',
      hullBottom: '#190b12',
      fireCooldown: 2.95,
      projectileSpeed: 225,
      projectileRadius: 7.5,
      projectileStyle: 'orb',
      projectileBounces: 1,
      projectileSpread: 0.24,
      muzzleOffset: 23,
      leadFactor: 0.1,
      energyValue: 20,
      projectileDamage: 24,
      scoreValue: 250,
    }),
    striker: Object.freeze({
      id: 'striker',
      label: 'Striker',
      radius: 19,
      baseHp: 65,
      speed: 132,
      dashSpeed: 290,
      accel: 640,
      turnRate: 9.5,
      preferredRange: 215,
      rangeBand: 42,
      ai: 'strafe_dash',
      accent: '#c084fc',
      accentRgb: '192, 132, 252',
      hullTop: '#2e1a47',
      hullBottom: '#120a21',
      fireCooldown: 2.5,
      projectileSpeed: 420,
      projectileRadius: 5.5,
      projectileStyle: 'lance',
      projectileBounces: 0,
      projectileSpread: 0,
      muzzleOffset: 22,
      leadFactor: 0.32,
      energyValue: 15,
      projectileDamage: 18,
      scoreValue: 175,
    }),
  });

  /**
   * Normalized spawn anchor points inside the arena (rx, ry in 0..1).
   * Kept spread apart across upper and flank zones, well clear of the player's bottom-center spawn.
   */
  const ENEMY_SPAWN_SLOTS = Object.freeze([
    Object.freeze({ rx: 0.2, ry: 0.2 }),
    Object.freeze({ rx: 0.5, ry: 0.16 }),
    Object.freeze({ rx: 0.8, ry: 0.2 }),
    Object.freeze({ rx: 0.14, ry: 0.44 }),
    Object.freeze({ rx: 0.86, ry: 0.44 }),
    Object.freeze({ rx: 0.34, ry: 0.3 }),
    Object.freeze({ rx: 0.66, ry: 0.3 }),
  ]);

  /**
   * Enemy compositions per selected level so every sector immediately showcases distinct types.
   */
  const LEVEL_ENEMY_ROSTERS = Object.freeze({
    1: Object.freeze(['drone', 'drone']),
    2: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'striker', 'sentinel']),
    3: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'striker']),
    4: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'sentinel', 'striker']),
    5: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'sentinel', 'striker', 'striker']),
  });

  const TRAINING_SPAWN_SLOTS = Object.freeze([
    Object.freeze({ rx: 0.3, ry: 0.22 }),
    Object.freeze({ rx: 0.7, ry: 0.22 }),
  ]);

  /**
   * Complex pincer & flank formation slots for Level 2: Shifting Arena.
   * Positions enemies across high-ground corners, behind shifting flank walls, and center anchor.
   */
  const SHIFTING_ARENA_SLOTS = Object.freeze([
    Object.freeze({ rx: 0.14, ry: 0.22 }),
    Object.freeze({ rx: 0.5, ry: 0.15 }),
    Object.freeze({ rx: 0.86, ry: 0.22 }),
    Object.freeze({ rx: 0.09, ry: 0.52 }),
    Object.freeze({ rx: 0.91, ry: 0.52 }),
    Object.freeze({ rx: 0.5, ry: 0.43 }),
  ]);

  /**
   * Central configuration for the arena visuals, responsive layout, player/enemy physics, and loop timing.
   */
  const CONFIG = Object.freeze({
    timing: Object.freeze({
      maxDeltaSeconds: 0.05,
      maxDevicePixelRatio: 2,
    }),
    layout: Object.freeze({
      minPaddingX: 16,
      minPaddingY: 16,
      headerReserveTop: 62,
      compactBreakpoint: 560,
      cornerChamferRatio: 0.038,
      minChamfer: 14,
      maxChamfer: 34,
    }),
    grid: Object.freeze({
      minorStep: 36,
      majorEvery: 4,
    }),
    player: Object.freeze({
      radius: 24,
      minRadius: 18,
      maxRadius: 26,
      wallInset: 8,
      spawnBottomGap: 26,
      maxSpeed: 390,
      acceleration: 2400,
      turnAccelerationBoost: 1.55,
      deceleration: 1950,
      maxTiltRad: 0.22,
      tiltSmoothing: 12,
      idleBobSpeed: 3.1,
      idleBobAmplitude: 3.4,
      visorScanSpeed: 2.1,
      coreRotateSpeed: 1.15,
      contactGlowDecay: 4.5,
      shieldPadding: 20,
      shieldMoveScale: 0.8,
      shieldFadeSpeed: 12,
      maxEnergy: 100,
      maxOrbs: 8,
      absorbFlashDecay: 3.4,
      releaseCooldown: 0.22,
      releaseSpeed: 540,
      releaseHomingRate: 5.2,
      releaseRadius: 8.5,
      overchargeDamageMult: 1.35,
      maxHp: 100,
      invulnDuration: 1.35,
      hitKnockback: 210,
    }),
    enemies: Object.freeze({
      hpScalePerLevel: 0.15,
      spawnFadeDuration: 0.55,
      separationPadding: 14,
      separationForce: 420,
      hitFlashDecay: 5.2,
      dashCycleDuration: 3.6,
      dashWindupStart: 2.45,
      dashStart: 3.0,
      dashEnd: 3.42,
      muzzleChargeWindow: 0.34,
    }),
    projectiles: Object.freeze({
      maxActive: 80,
      maxLifetime: 5.2,
      trailLength: 10,
      speedScalePerLevel: 0.06,
      damageScalePerLevel: 0.1,
      cooldownScalePerLevel: 0.06,
      minCooldownMultiplier: 0.68,
    }),
    vfx: Object.freeze({
      maxParticles: 200,
      maxRings: 32,
      maxFlashes: 16,
      shakeDecay: 24,
      playerHitShake: 7.2,
    }),
    palette: Object.freeze({
      voidOuter: '#050810',
      arenaCenter: '#0f1a2f',
      arenaMid: '#0a1222',
      arenaEdge: '#050914',
      gridMinor: 'rgba(56, 189, 248, 0.05)',
      gridMajor: 'rgba(56, 189, 248, 0.11)',
      ringSecondary: 'rgba(45, 212, 191, 0.14)',
      borderBase: 'rgba(56, 189, 248, 0.34)',
      accentTeal: 'rgba(45, 212, 191, 0.5)',
      reticle: 'rgba(186, 230, 253, 0.28)',
      vignetteEdge: 'rgba(2, 5, 12, 0.74)',
      textMuted: 'rgba(148, 197, 255, 0.45)',
    }),
    ambient: Object.freeze({
      ringRotationSpeed: 0.08,
      counterRotationSpeed: -0.05,
      pulseSpeed: 1.25,
      scanSpeed: 0.13,
      particleCount: 42,
      waveCount: 2,
    }),
  });

  const SQRT2_INV = Math.SQRT1_2;

  /**
   * AudioEngine module: zero-dependency procedural Web Audio synthesizer for
   * futuristic synthwave background music and crisp combat/UI sound effects.
   * Persists mute & volume preferences in localStorage and safely handles headless/blocked autoplay.
   */
  const AudioEngine = (() => {
    const STORAGE_KEY = 'projectile_absorb_audio_v1';
    const DEFAULT_SETTINGS = {
      muted: false,
      master: 0.7,
      music: 0.45,
      sfx: 0.85,
    };

    // Atmospheric A-minor synthwave chord roots & arpeggio frequencies (Hz).
    const CHORD_BASS = [55.0, 43.65, 65.41, 49.0]; // A1, F1, C2, G1
    const CHORD_ARP = [
      [220.0, 261.63, 329.63, 440.0], // Am
      [174.61, 220.0, 261.63, 349.23], // F
      [261.63, 329.63, 392.0, 523.25], // C
      [196.0, 246.94, 293.66, 392.0], // G
    ];

    function loadSettings() {
      try {
        const raw = window.localStorage?.getItem(STORAGE_KEY);
        if (!raw) return { ...DEFAULT_SETTINGS };
        const parsed = JSON.parse(raw);
        return {
          muted: Boolean(parsed.muted),
          master: clamp01(parsed.master ?? DEFAULT_SETTINGS.master),
          music: clamp01(parsed.music ?? DEFAULT_SETTINGS.music),
          sfx: clamp01(parsed.sfx ?? DEFAULT_SETTINGS.sfx),
        };
      } catch {
        return { ...DEFAULT_SETTINGS };
      }
    }

    function clamp01(v) {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
    }

    class SynthAudio {
      constructor() {
        this.settings = loadSettings();
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        this.noiseBuffer = null;
        this.unlocked = false;
        this.musicTimer = 0;
        this.stepIndex = 0;
        this.musicMode = 'menu'; // 'menu' | 'training' | 'combat'
      }

      saveSettings() {
        try {
          window.localStorage?.setItem(STORAGE_KEY, JSON.stringify(this.settings));
        } catch {
          // Ignore storage errors in sandboxed contexts.
        }
      }

      ensureContext() {
        if (this.ctx) return this.ctx;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;

        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();

          this.musicGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);

          this.buildNoiseBuffer();
          this.applyGains();
          return this.ctx;
        } catch {
          return null;
        }
      }

      buildNoiseBuffer() {
        if (!this.ctx) return;
        const length = Math.floor(this.ctx.sampleRate * 0.6);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }

      applyGains() {
        if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
        const now = this.ctx.currentTime;
        const masterTarget = this.settings.muted ? 0 : this.settings.master;
        this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.02);
        this.musicGain.gain.setTargetAtTime(this.settings.music * 0.6, now, 0.02);
        this.sfxGain.gain.setTargetAtTime(this.settings.sfx * 0.85, now, 0.02);
      }

      unlock() {
        const ctx = this.ensureContext();
        if (!ctx) return false;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          ctx.resume().catch(() => {});
        }
        if (!this.unlocked) {
          this.unlocked = true;
          this.startMusic(this.musicMode);
        }
        return true;
      }

      setMuted(muted) {
        this.settings.muted = Boolean(muted);
        this.applyGains();
        this.saveSettings();
      }

      toggleMute() {
        this.setMuted(!this.settings.muted);
        return this.settings.muted;
      }

      setVolume(channel, value) {
        if (channel !== 'master' && channel !== 'music' && channel !== 'sfx') return;
        this.settings[channel] = clamp01(value);
        if (channel === 'master' && this.settings.master > 0 && this.settings.muted) {
          this.settings.muted = false;
        }
        this.applyGains();
        this.saveSettings();
      }

      setMusicMode(mode) {
        if (this.musicMode === mode) return;
        this.musicMode = mode;
        if (this.musicTimer) {
          this.startMusic(mode);
        }
      }

      startMusic(mode = 'menu') {
        this.musicMode = mode;
        this.stopMusic();
        if (!this.ctx || !this.musicGain || typeof window.setInterval !== 'function') return;

        // 16th-note sequencer interval (slightly faster during intense combat).
        const bpm = mode === 'combat' ? 128 : mode === 'training' ? 112 : 98;
        const stepMs = Math.round((60 / bpm / 4) * 1000);

        this.musicTimer = window.setInterval(() => {
          if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted || this.settings.music <= 0.005) {
            return;
          }
          this.scheduleMusicStep(this.stepIndex);
          this.stepIndex = (this.stepIndex + 1) % 64;
        }, stepMs);
      }

      stopMusic() {
        if (this.musicTimer && typeof window.clearInterval === 'function') {
          window.clearInterval(this.musicTimer);
        }
        this.musicTimer = 0;
      }

      scheduleMusicStep(step) {
        const ctx = this.ctx;
        const now = ctx.currentTime;
        const bar = Math.floor(step / 16) % 4;
        const beatStep = step % 16;
        const bassFreq = CHORD_BASS[bar];
        const arpNotes = CHORD_ARP[bar];
        const isCombat = this.musicMode === 'combat';
        const isMenu = this.musicMode === 'menu';

        // Warm pulsing synth bass every 8th note (every quarter on menu).
        if (isMenu ? beatStep % 4 === 0 : beatStep % 2 === 0) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(beatStep % 4 === 2 && isCombat ? bassFreq * 2 : bassFreq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(isCombat ? 380 : 240, now);
          filter.frequency.exponentialRampToValueAtTime(110, now + 0.16);
          filter.Q.setValueAtTime(3.2, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(isMenu ? 0.16 : 0.24, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 0.2);
        }

        // Shimmering cyberpunk arpeggio notes.
        if (beatStep % 2 === 0 || (isCombat && beatStep % 2 === 1 && beatStep > 8)) {
          const noteFreq = arpNotes[(beatStep + bar) % arpNotes.length] * (isCombat && beatStep >= 12 ? 2 : 1);
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = isMenu ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(noteFreq, now);

          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(isMenu ? 0.055 : 0.075, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + (isMenu ? 0.32 : 0.16));

          osc.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 0.34);
        }

        // Soft punchy kick drum pulse on arena levels.
        if (!isMenu && beatStep % 4 === 0) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(125, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

          gain.gain.setValueAtTime(isCombat ? 0.34 : 0.22, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

          osc.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + 0.18);
        }

        // Subtle crisp hi-hat offbeat ticks during intense Level 2+ combat.
        if (isCombat && beatStep % 2 === 1 && this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const filter = ctx.createBiquadFilter();
          filter.type = 'highpass';
          filter.frequency.setValueAtTime(6200, now);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(beatStep % 4 === 2 ? 0.045 : 0.025, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.musicGain);
          src.start(now);
          src.stop(now + 0.05);
        }
      }

      playTone({ type = 'sine', startFreq, endFreq, duration = 0.15, volume = 0.25, delay = 0 }) {
        const ctx = this.ctx;
        if (!ctx || this.settings.muted || this.settings.sfx <= 0.005 || ctx.state !== 'running') return;

        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
        if (endFreq && endFreq !== startFreq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      }

      playNoise({ duration = 0.22, filterType = 'bandpass', startFreq = 1200, endFreq = 260, volume = 0.25 }) {
        const ctx = this.ctx;
        if (!ctx || !this.noiseBuffer || this.settings.muted || this.settings.sfx <= 0.005 || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(startFreq, now);
        if (endFreq && endFreq !== startFreq) {
          filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
        }

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        src.start(now);
        src.stop(now + duration + 0.02);
      }

      playShoot(style = 'bolt') {
        if (style === 'lance') {
          this.playTone({ type: 'sawtooth', startFreq: 980, endFreq: 210, duration: 0.14, volume: 0.12 });
          this.playTone({ type: 'triangle', startFreq: 1620, endFreq: 420, duration: 0.08, volume: 0.08 });
        } else if (style === 'orb') {
          this.playTone({ type: 'sine', startFreq: 260, endFreq: 92, duration: 0.22, volume: 0.18 });
          this.playTone({ type: 'triangle', startFreq: 520, endFreq: 180, duration: 0.15, volume: 0.09 });
        } else {
          this.playTone({ type: 'triangle', startFreq: 680, endFreq: 220, duration: 0.11, volume: 0.12 });
        }
      }

      playShieldOn() {
        this.playTone({ type: 'sine', startFreq: 280, endFreq: 560, duration: 0.14, volume: 0.1 });
        this.playTone({ type: 'triangle', startFreq: 420, endFreq: 840, duration: 0.12, volume: 0.06, delay: 0.02 });
      }

      playAbsorb(energyRatio = 0.5) {
        const pitchBoost = 1 + Math.max(0, Math.min(1, energyRatio)) * 0.55;
        this.playTone({ type: 'sine', startFreq: 380 * pitchBoost, endFreq: 920 * pitchBoost, duration: 0.18, volume: 0.22 });
        this.playTone({ type: 'triangle', startFreq: 570 * pitchBoost, endFreq: 1320 * pitchBoost, duration: 0.15, volume: 0.12, delay: 0.02 });
      }

      playRelease(overcharged = false) {
        if (overcharged) {
          this.playTone({ type: 'sawtooth', startFreq: 420, endFreq: 85, duration: 0.34, volume: 0.26 });
          this.playTone({ type: 'triangle', startFreq: 880, endFreq: 1760, duration: 0.22, volume: 0.16 });
          this.playNoise({ duration: 0.26, filterType: 'bandpass', startFreq: 2200, endFreq: 420, volume: 0.18 });
        } else {
          this.playTone({ type: 'sawtooth', startFreq: 340, endFreq: 110, duration: 0.22, volume: 0.2 });
          this.playTone({ type: 'sine', startFreq: 720, endFreq: 280, duration: 0.16, volume: 0.14 });
        }
      }

      playEmpty() {
        this.playTone({ type: 'square', startFreq: 150, endFreq: 120, duration: 0.07, volume: 0.1 });
        this.playTone({ type: 'square', startFreq: 125, endFreq: 95, duration: 0.08, volume: 0.09, delay: 0.08 });
      }

      playEnemyDestroy() {
        this.playNoise({ duration: 0.42, filterType: 'lowpass', startFreq: 1800, endFreq: 160, volume: 0.34 });
        this.playTone({ type: 'sawtooth', startFreq: 180, endFreq: 38, duration: 0.38, volume: 0.28 });
        this.playTone({ type: 'triangle', startFreq: 660, endFreq: 1180, duration: 0.14, volume: 0.12, delay: 0.04 });
      }

      playPlayerDamage() {
        this.playNoise({ duration: 0.24, filterType: 'bandpass', startFreq: 900, endFreq: 180, volume: 0.3 });
        this.playTone({ type: 'sawtooth', startFreq: 240, endFreq: 52, duration: 0.26, volume: 0.28 });
        this.playTone({ type: 'square', startFreq: 140, endFreq: 68, duration: 0.14, volume: 0.14, delay: 0.03 });
      }

      playVictory() {
        const notes = [440, 523.25, 659.25, 880, 1046.5];
        notes.forEach((freq, i) => {
          this.playTone({
            type: i === notes.length - 1 ? 'triangle' : 'sine',
            startFreq: freq,
            endFreq: freq * 1.01,
            duration: i === notes.length - 1 ? 0.55 : 0.22,
            volume: 0.2,
            delay: i * 0.09,
          });
        });
      }

      playGameOver() {
        const notes = [329.63, 277.18, 220, 146.83];
        notes.forEach((freq, i) => {
          this.playTone({
            type: 'sawtooth',
            startFreq: freq,
            endFreq: freq * 0.88,
            duration: i === notes.length - 1 ? 0.65 : 0.24,
            volume: 0.18,
            delay: i * 0.11,
          });
        });
      }

      playUiClick() {
        this.playTone({ type: 'sine', startFreq: 620, endFreq: 880, duration: 0.06, volume: 0.09 });
      }

      destroy() {
        this.stopMusic();
        if (this.ctx && typeof this.ctx.close === 'function') {
          this.ctx.close().catch(() => {});
        }
        this.ctx = null;
      }
    }

    return new SynthAudio();
  })();

  /**
   * Generates purely decorative floating energy particles for the neon backdrop.
   */
  function createAmbientParticles(count) {
    const particles = [];
    for (let i = 0; i < count; i += 1) {
      particles.push({
        nx: Math.random(),
        ny: Math.random(),
        vx: (Math.random() - 0.5) * 0.018,
        vy: -0.008 - Math.random() * 0.016,
        radius: 1 + Math.random() * 2.1,
        alpha: 0.16 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        tint: i % 3 === 0 ? 'teal' : 'accent',
      });
    }
    return particles;
  }

  /**
   * Creates the initial player entity state.
   */
  function createInitialPlayerState() {
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: CONFIG.player.radius,
      tilt: 0,
      leanY: 0,
      thrust: 0,
      animTime: 0,
      bobOffset: 0,
      hasMoved: false,
      hp: CONFIG.player.maxHp,
      maxHp: CONFIG.player.maxHp,
      invulnTimer: 0,
      alive: true,
      hitFlash: 0,
      hitsTaken: 0,
      shieldActive: false,
      shieldBlend: 0,
      shieldRadius: CONFIG.player.radius + CONFIG.player.shieldPadding,
      shieldAngle: 0,
      storedEnergy: 0,
      maxEnergy: CONFIG.player.maxEnergy,
      maxOrbs: CONFIG.player.maxOrbs,
      energyOrbs: [],
      orbOrbitAngle: 0,
      energyIntensity: 0,
      sparkTimer: 0,
      absorbedCount: 0,
      hasAbsorbed: false,
      hasReleased: false,
      releaseCooldownTimer: 0,
      emptyFlash: 0,
      releasedCount: 0,
      absorbFlash: 0,
      absorbAngle: 0,
      absorbRgb: '56, 189, 248',
      releaseFlash: 0,
      releaseAngle: -Math.PI * 0.5,
      releaseRgb: '56, 189, 248',
      recoilX: 0,
      recoilY: 0,
      wasShieldActive: false,
      energyPulse: 0,
      contact: {
        active: false,
        alpha: 0,
        pointX: 0,
        pointY: 0,
        normalX: 0,
        normalY: 0,
        walls: [],
      },
      debugHitbox: false,
    };
  }

  /**
   * Creates the initial runtime state container.
   */
  function createInitialState() {
    const defaultLevel = LEVELS[0];
    let savedBest = 0;
    try {
      const raw = window.localStorage?.getItem('projectile_absorb_best_score');
      savedBest = raw ? Math.max(0, Number(raw) || 0) : 0;
    } catch {
      savedBest = 0;
    }
    return {
      running: false,
      view: 'menu',
      gameState: GAME_STATES.MAIN_MENU,
      combatStatus: 'idle',
      defeatReason: null,
      pausedByModal: false,
      timeRemaining: defaultLevel.timeLimit,
      outcomeTimer: 0,
      score: 0,
      bestScore: savedBest,
      defeatedCount: 0,
      levelTargetCount: 0,
      levelSummary: null,
      damageVignette: 0,
      transitionFlash: 0,
      hitStopTimer: 0,
      selectedLevel: defaultLevel,
      elapsed: 0,
      delta: 0,
      lastTimestamp: 0,
      frameId: 0,
      ambientPhase: 0,
      ambientTime: 0,
      scanProgress: 0,
      reducedMotion: false,
      particles: createAmbientParticles(CONFIG.ambient.particleCount),
      player: createInitialPlayerState(),
      enemies: [],
      nextEnemyId: 1,
      obstacles: [],
      arenaDynamicTime: 0,
      projectiles: [],
      nextProjectileId: 1,
      vfx: {
        particles: [],
        rings: [],
        texts: [],
        shards: [],
        flashes: [],
        shakeIntensity: 0,
        shakeX: 0,
        shakeY: 0,
        shakeAngle: 0,
      },
      viewport: {
        width: 0,
        height: 0,
        dpr: 1,
      },
      arena: {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        centerX: 0,
        centerY: 0,
        minDimension: 0,
        chamfer: CONFIG.layout.minChamfer,
      },
    };
  }

  /**
   * Geometry helpers shared by arena rendering and collision calculations.
   */
  const Geometry = {
    traceChamferedRect(ctx, x, y, w, h, c) {
      ctx.beginPath();
      ctx.moveTo(x + c, y);
      ctx.lineTo(x + w - c, y);
      ctx.lineTo(x + w, y + c);
      ctx.lineTo(x + w, y + h - c);
      ctx.lineTo(x + w - c, y + h);
      ctx.lineTo(x + c, y + h);
      ctx.lineTo(x, y + h - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
    },

    getPlayableBounds(arena) {
      const inset = CONFIG.player.wallInset;
      const left = arena.x + inset;
      const top = arena.y + inset;
      const right = arena.x + arena.width - inset;
      const bottom = arena.y + arena.height - inset;
      const chamfer = Math.max(8, arena.chamfer - inset * 0.6);

      return { left, top, right, bottom, chamfer };
    },
  };

  /**
   * Collision module: accurate circle-vs-chamfered-arena resolution and hitbox queries.
   * Built cleanly so future projectile absorption checks can reuse these primitives.
   */
  const Collision = {
    /**
     * Returns the player's authoritative circular hitbox in canvas coordinates.
     */
    getPlayerHitbox(player) {
      return {
        x: player.x,
        y: player.y,
        radius: player.radius,
      };
    },

    /**
     * Exact circle-vs-axis-aligned-rectangle collision resolution (for moving platforms & shifting walls).
     * Projects out relative closing velocity so sliding along moving surfaces feels smooth,
     * and handles the deep-overlap inside-rect fallback so fast walls can never trap an entity.
     */
    resolveCircleRect(entity, rect, bounceVelocity = false) {
      const r = entity.radius;
      const halfW = rect.w * 0.5;
      const halfH = rect.h * 0.5;
      const minX = rect.x - halfW;
      const maxX = rect.x + halfW;
      const minY = rect.y - halfH;
      const maxY = rect.y + halfH;

      const closestX = Math.max(minX, Math.min(entity.x, maxX));
      const closestY = Math.max(minY, Math.min(entity.y, maxY));
      let dx = entity.x - closestX;
      let dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= r * r) {
        return { collided: false };
      }

      let nx = 0;
      let ny = 0;
      let penetration = 0;

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
        penetration = r - dist;
      } else {
        // Circle center is inside the rectangle — push out along the shortest axis.
        const penLeft = entity.x - minX;
        const penRight = maxX - entity.x;
        const penTop = entity.y - minY;
        const penBottom = maxY - entity.y;
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);

        if (minPen === penLeft) {
          nx = -1;
          penetration = penLeft + r;
        } else if (minPen === penRight) {
          nx = 1;
          penetration = penRight + r;
        } else if (minPen === penTop) {
          ny = -1;
          penetration = penTop + r;
        } else {
          ny = 1;
          penetration = penBottom + r;
        }
      }

      entity.x += nx * penetration;
      entity.y += ny * penetration;

      const rvx = entity.vx - (rect.vx || 0);
      const rvy = entity.vy - (rect.vy || 0);
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        if (bounceVelocity) {
          entity.vx -= 2 * vn * nx;
          entity.vy -= 2 * vn * ny;
        } else {
          entity.vx -= vn * nx;
          entity.vy -= vn * ny;
        }
      }

      return {
        collided: true,
        pointX: entity.x - nx * r,
        pointY: entity.y - ny * r,
        normalX: nx,
        normalY: ny,
        penetration,
      };
    },

    /**
     * Tests a single circle against a moving rectangular or circular obstacle without modifying state.
     */
    circleHitsObstacle(cx, cy, cr, obs) {
      if (obs.shape === 'circle') {
        const dx = cx - obs.x;
        const dy = cy - obs.y;
        const combined = cr + obs.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq > combined * combined) return { hit: false };
        const dist = Math.sqrt(distSq) || 1;
        const nx = dx / dist;
        const ny = dy / dist;
        return {
          hit: true,
          normalX: nx,
          normalY: ny,
          pointX: obs.x + nx * obs.radius,
          pointY: obs.y + ny * obs.radius,
        };
      }

      const minX = obs.x - obs.w * 0.5;
      const maxX = obs.x + obs.w * 0.5;
      const minY = obs.y - obs.h * 0.5;
      const maxY = obs.y + obs.h * 0.5;
      const closestX = Math.max(minX, Math.min(cx, maxX));
      const closestY = Math.max(minY, Math.min(cy, maxY));
      const dx = cx - closestX;
      const dy = cy - closestY;
      const distSq = dx * dx + dy * dy;
      if (distSq > cr * cr) return { hit: false };

      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        return {
          hit: true,
          normalX: dx / dist,
          normalY: dy / dist,
          pointX: closestX,
          pointY: closestY,
        };
      }

      // Inside rect fallback normal.
      const pl = Math.abs(cx - minX);
      const pr = Math.abs(maxX - cx);
      const pt = Math.abs(cy - minY);
      const pb = Math.abs(maxY - cy);
      const m = Math.min(pl, pr, pt, pb);
      const nx = m === pl ? -1 : m === pr ? 1 : 0;
      const ny = m === pt ? -1 : m === pb ? 1 : 0;
      return { hit: true, normalX: nx, normalY: ny, pointX: cx, pointY: cy };
    },

    /**
     * Exact circle-vs-chamfered-arena resolution helper.
     */
    circleIntersectsCircle(ax, ay, ar, bx, by, br) {
      const dx = bx - ax;
      const dy = by - ay;
      const combined = ar + br;
      return dx * dx + dy * dy <= combined * combined;
    },

    /**
     * Swept line-segment to circle intersection test.
     * Prevents fast-moving projectiles from tunneling through the player between frames.
     */
    segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, radius) {
      const segX = x2 - x1;
      const segY = y2 - y1;
      const segLenSq = segX * segX + segY * segY;

      let closestX = x1;
      let closestY = y1;

      if (segLenSq > 1e-8) {
        let t = ((cx - x1) * segX + (cy - y1) * segY) / segLenSq;
        t = Math.max(0, Math.min(1, t));
        closestX = x1 + segX * t;
        closestY = y1 + segY * t;
      }

      const dx = cx - closestX;
      const dy = cy - closestY;
      return {
        hit: dx * dx + dy * dy <= radius * radius,
        pointX: closestX,
        pointY: closestY,
      };
    },

    /**
     * Separates two overlapping circles cleanly by distributing push based on inverse weights.
     * Defaults to equal split (0.5 / 0.5). Returns true if an overlap was resolved.
     */
    resolveCircleOverlap(a, b, aWeight = 0.5, padding = 0) {
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let distSq = dx * dx + dy * dy;
      const minDist = a.radius + b.radius + padding;

      if (distSq >= minDist * minDist) {
        return false;
      }

      if (distSq < 1e-6) {
        dx = 1;
        dy = 0;
        distSq = 1;
      }

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      const bWeight = 1 - aWeight;

      a.x -= nx * overlap * aWeight;
      a.y -= ny * overlap * aWeight;
      b.x += nx * overlap * bWeight;
      b.y += ny * overlap * bWeight;

      return true;
    },

    /**
     * Resolves a circle entity against the exact chamfered octagon arena boundary
     * (4 straight walls + 4 angled 45-degree corner planes). Zeroes outward velocity
     * components while preserving tangential sliding motion.
     */
    resolveCircleArena(entity, arena) {
      const bounds = Geometry.getPlayableBounds(arena);
      const { left, top, right, bottom, chamfer } = bounds;
      const r = entity.radius;

      let collided = false;
      const walls = [];
      let contactX = entity.x;
      let contactY = entity.y;
      let contactNx = 0;
      let contactNy = 0;
      let maxPenetration = 0;

      const recordContact = (wallName, px, py, nx, ny, penetration) => {
        collided = true;
        walls.push(wallName);
        if (penetration >= maxPenetration) {
          maxPenetration = penetration;
          contactX = px;
          contactY = py;
          contactNx = nx;
          contactNy = ny;
        }
      };

      // Straight wall checks.
      if (entity.x - r < left) {
        const pen = left - (entity.x - r);
        entity.x = left + r;
        if (entity.vx < 0) entity.vx = 0;
        recordContact('left', left, entity.y, 1, 0, pen);
      } else if (entity.x + r > right) {
        const pen = entity.x + r - right;
        entity.x = right - r;
        if (entity.vx > 0) entity.vx = 0;
        recordContact('right', right, entity.y, -1, 0, pen);
      }

      if (entity.y - r < top) {
        const pen = top - (entity.y - r);
        entity.y = top + r;
        if (entity.vy < 0) entity.vy = 0;
        recordContact('top', entity.x, top, 0, 1, pen);
      } else if (entity.y + r > bottom) {
        const pen = entity.y + r - bottom;
        entity.y = bottom - r;
        if (entity.vy > 0) entity.vy = 0;
        recordContact('bottom', entity.x, bottom, 0, -1, pen);
      }

      // 45-degree chamfer corner plane checks (exact signed distance along inward normal).
      const corners = [
        { name: 'top-left', ox: left, oy: top, nx: SQRT2_INV, ny: SQRT2_INV },
        { name: 'top-right', ox: right, oy: top, nx: -SQRT2_INV, ny: SQRT2_INV },
        { name: 'bottom-right', ox: right, oy: bottom, nx: -SQRT2_INV, ny: -SQRT2_INV },
        { name: 'bottom-left', ox: left, oy: bottom, nx: SQRT2_INV, ny: -SQRT2_INV },
      ];

      const planeOffset = chamfer * SQRT2_INV;

      for (let i = 0; i < corners.length; i += 1) {
        const c = corners[i];
        const signedDist = (entity.x - c.ox) * c.nx + (entity.y - c.oy) * c.ny - planeOffset;

        if (signedDist < r) {
          const pen = r - signedDist;
          entity.x += c.nx * pen;
          entity.y += c.ny * pen;

          // Project out only the velocity heading into the angled wall so sliding stays smooth.
          const vn = entity.vx * c.nx + entity.vy * c.ny;
          if (vn < 0) {
            entity.vx -= vn * c.nx;
            entity.vy -= vn * c.ny;
          }

          const px = entity.x - c.nx * r;
          const py = entity.y - c.ny * r;
          recordContact(c.name, px, py, c.nx, c.ny, pen);
        }
      }

      return {
        collided,
        walls,
        pointX: contactX,
        pointY: contactY,
        normalX: contactNx,
        normalY: contactNy,
        penetration: maxPenetration,
      };
    },
  };

  /**
   * InputController module: tracks smooth WASD and Arrow-key state with normalized diagonals.
   */
  class InputController {
    constructor(state) {
      this.state = state;
      this.keys = {
        up: false,
        down: false,
        left: false,
        right: false,
        shield: false,
      };
      this.onReleaseCallback = null;
      this.enabled = true;

      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handleKeyUp = this.handleKeyUp.bind(this);
      this.reset = this.reset.bind(this);
    }

    init() {
      window.addEventListener('keydown', this.handleKeyDown, { passive: false });
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('blur', this.reset);
    }

    mapEventToAction(event) {
      switch (event.code) {
        case 'KeyW':
        case 'ArrowUp':
          return 'up';
        case 'KeyS':
        case 'ArrowDown':
          return 'down';
        case 'KeyA':
        case 'ArrowLeft':
          return 'left';
        case 'KeyD':
        case 'ArrowRight':
          return 'right';
        case 'Space':
          return 'shield';
        default:
          break;
      }

      const key = event.key.toLowerCase();
      if (key === 'w') return 'up';
      if (key === 's') return 'down';
      if (key === 'a') return 'left';
      if (key === 'd') return 'right';
      if (event.key === ' ') return 'shield';
      return null;
    }

    setReleaseHandler(callback) {
      this.onReleaseCallback = callback;
    }

    handleKeyDown(event) {
      if ((event.code === 'KeyE' || event.key.toLowerCase() === 'e') && !event.repeat) {
        if (this.enabled && this.state.view === 'arena' && typeof this.onReleaseCallback === 'function') {
          event.preventDefault();
          this.onReleaseCallback();
        }
        return;
      }

      const action = this.mapEventToAction(event);
      if (!action) return;

      if (this.state.view === 'arena' && (event.code.startsWith('Arrow') || event.code === 'Space')) {
        event.preventDefault();
      }

      if (!this.enabled) return;
      this.keys[action] = true;
    }

    handleKeyUp(event) {
      const action = this.mapEventToAction(event);
      if (!action) return;
      this.keys[action] = false;
    }

    setEnabled(isEnabled) {
      this.enabled = isEnabled;
      if (!isEnabled) {
        this.reset();
      }
    }

    reset() {
      this.keys.up = false;
      this.keys.down = false;
      this.keys.left = false;
      this.keys.right = false;
      this.keys.shield = false;
    }

    isShieldHeld() {
      return this.enabled && this.state.view === 'arena' && this.keys.shield;
    }

    /**
     * Returns a normalized 2D movement vector { x, y, active }.
     */
    getMoveVector() {
      if (!this.enabled || this.state.view !== 'arena') {
        return { x: 0, y: 0, active: false };
      }

      let x = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      let y = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);

      if (x === 0 && y === 0) {
        return { x: 0, y: 0, active: false };
      }

      if (x !== 0 && y !== 0) {
        x *= SQRT2_INV;
        y *= SQRT2_INV;
      }

      return { x, y, active: true };
    }

    destroy() {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('blur', this.reset);
    }
  }

  /**
   * PlayerSystem module: handles spawning, responsive repositioning, smooth velocity physics,
   * idle animation state, and accurate arena collision clamping.
   */
  const PlayerSystem = {
    computeRadius(arena) {
      const scaled = Math.round(arena.minDimension * 0.044);
      return Math.min(CONFIG.player.maxRadius, Math.max(CONFIG.player.minRadius, scaled));
    },

    spawnAtBottomCenter(state) {
      const { arena, player } = state;
      player.radius = this.computeRadius(arena);
      player.shieldRadius = player.radius + CONFIG.player.shieldPadding;
      const bounds = Geometry.getPlayableBounds(arena);

      player.x = arena.centerX;
      player.y = bounds.bottom - player.radius - CONFIG.player.spawnBottomGap;
      player.vx = 0;
      player.vy = 0;
      player.tilt = 0;
      player.leanY = 0;
      player.thrust = 0;
      player.bobOffset = 0;
      player.hasMoved = false;
      player.hp = CONFIG.player.maxHp;
      player.maxHp = CONFIG.player.maxHp;
      player.invulnTimer = 0;
      player.alive = true;
      player.hitFlash = 0;
      player.hitsTaken = 0;
      player.shieldActive = false;
      player.shieldBlend = 0;
      player.shieldAngle = 0;
      player.storedEnergy = 0;
      player.maxEnergy = state.selectedLevel.playerMaxEnergy || CONFIG.player.maxEnergy;
      player.maxOrbs = state.selectedLevel.playerMaxOrbs || CONFIG.player.maxOrbs;
      player.energyOrbs = [];
      player.orbOrbitAngle = 0;
      player.energyIntensity = 0;
      player.sparkTimer = 0;
      player.absorbedCount = 0;
      player.hasAbsorbed = false;
      player.hasReleased = false;
      player.releaseCooldownTimer = 0;
      player.emptyFlash = 0;
      player.releasedCount = 0;
      player.absorbFlash = 0;
      player.releaseFlash = 0;
      player.recoilX = 0;
      player.recoilY = 0;
      player.wasShieldActive = false;
      player.energyPulse = 0;
      player.contact.active = false;
      player.contact.alpha = 0;
      player.contact.walls = [];

      if (state.obstacles.length > 0) {
        ArenaGeometrySystem.resolveEntity(player, state.obstacles, arena);
      }
      Collision.resolveCircleArena(player, arena);
    },

    syncToResize(state, prevArena) {
      const { arena, player } = state;
      player.radius = this.computeRadius(arena);
      player.shieldRadius = player.radius + CONFIG.player.shieldPadding;

      if (!prevArena || prevArena.width <= 0 || prevArena.height <= 0 || !player.hasMoved) {
        this.spawnAtBottomCenter(state);
        return;
      }

      const relX = (player.x - prevArena.x) / prevArena.width;
      const relY = (player.y - prevArena.y) / prevArena.height;
      player.x = arena.x + Math.min(Math.max(relX, 0), 1) * arena.width;
      player.y = arena.y + Math.min(Math.max(relY, 0), 1) * arena.height;

      if (state.obstacles.length > 0) {
        ArenaGeometrySystem.resolveEntity(player, state.obstacles, arena);
      }
      Collision.resolveCircleArena(player, arena);
    },

    /**
     * EnergyStorage helper: tracks absorbed projectiles, orbiting glowing orbs,
     * maximum storage capacity, and normalized visual intensity (0..1).
     */
    addStoredEnergy(state, projectile) {
      const { player } = state;
      const value = projectile.energyValue || 10;
      const prevEnergy = player.storedEnergy;
      const nextEnergy = Math.min(player.maxEnergy, prevEnergy + value);
      const gained = nextEnergy - prevEnergy;
      player.storedEnergy = nextEnergy;

      if (player.energyOrbs.length < player.maxOrbs) {
        player.energyOrbs.push({
          style: projectile.style || 'bolt',
          accent: projectile.accent || '#38bdf8',
          accentRgb: projectile.accentRgb || '56, 189, 248',
          value,
          spawnBlend: 0,
          bobPhase: Math.random() * Math.PI * 2,
        });
      } else if (player.energyOrbs.length > 0) {
        // At orb slot capacity, refresh the oldest orb with the newest absorbed color & pulse.
        const recycled = player.energyOrbs.shift();
        recycled.style = projectile.style || recycled.style;
        recycled.accent = projectile.accent || recycled.accent;
        recycled.accentRgb = projectile.accentRgb || recycled.accentRgb;
        recycled.value = value;
        recycled.spawnBlend = 0.25;
        player.energyOrbs.push(recycled);
      }

      player.absorbedCount += 1;
      player.energyIntensity = this.computeEnergyIntensity(player);
      return {
        gained,
        storedEnergy: player.storedEnergy,
        maxEnergy: player.maxEnergy,
        orbCount: player.energyOrbs.length,
        maxOrbs: player.maxOrbs,
        isFull: player.storedEnergy >= player.maxEnergy || player.energyOrbs.length >= player.maxOrbs,
      };
    },

    computeEnergyIntensity(player) {
      const energyRatio = player.maxEnergy > 0 ? player.storedEnergy / player.maxEnergy : 0;
      const orbRatio = player.maxOrbs > 0 ? player.energyOrbs.length / player.maxOrbs : 0;
      return Math.min(1, Math.max(energyRatio, orbRatio * 0.92));
    },

    consumeStoredEnergy(player, amount) {
      const spend = Math.max(0, Math.min(player.storedEnergy, amount));
      player.storedEnergy -= spend;
      const targetOrbs = Math.ceil((player.storedEnergy / player.maxEnergy) * player.maxOrbs);
      while (player.energyOrbs.length > targetOrbs) {
        player.energyOrbs.pop();
      }
      player.energyIntensity = this.computeEnergyIntensity(player);
      return spend;
    },

    findNearestEnemy(state, x, y) {
      const { enemies } = state;
      let nearest = null;
      let bestDistSq = Infinity;

      for (let i = 0; i < enemies.length; i += 1) {
        const e = enemies[i];
        const dx = e.x - x;
        const dy = e.y - y;
        const distSq = dx * dx + dy * dy;
        if (distSq < bestDistSq) {
          bestDistSq = distSq;
          nearest = e;
        }
      }

      return nearest;
    },

    /**
     * Releases a stored energy orb projectile toward the nearest enemy (E key).
     * Strictly prevents launching when stored energy is empty.
     */
    releaseEnergy(state) {
      const { player } = state;
      if (state.view !== 'arena' || !player.alive || state.combatStatus !== 'playing' || state.pausedByModal) {
        return { released: false, reason: 'not-in-arena' };
      }
      if (player.releaseCooldownTimer > 0) return { released: false, reason: 'cooldown' };

      // Guard: prevent release when energy is empty and give crisp visual feedback.
      if (player.storedEnergy <= 0) {
        player.emptyFlash = 1;
        player.releaseCooldownTimer = 0.16;
        AudioEngine.playEmpty();
        VfxSystem.spawnText(state, player.x, player.y - player.radius - 16, 'NO ENERGY', '#f87171');
        VfxSystem.spawnRing(state, player.x, player.y, player.radius * 0.7, player.radius * 1.45, '248, 113, 113', 0.22, 1.5);
        return { released: false, reason: 'empty', storedEnergy: 0 };
      }

      const wasFull = player.storedEnergy >= player.maxEnergy;
      const orb = player.energyOrbs.length > 0 ? player.energyOrbs.pop() : null;
      const energyCost = orb ? Math.min(player.storedEnergy, orb.value) : Math.min(player.storedEnergy, 15);
      player.storedEnergy = Math.max(0, player.storedEnergy - energyCost);

      // Keep orb slots synced with remaining energy.
      const maxRemainingOrbs = Math.ceil((player.storedEnergy / player.maxEnergy) * player.maxOrbs);
      while (player.energyOrbs.length > maxRemainingOrbs) {
        player.energyOrbs.pop();
      }

      player.energyIntensity = this.computeEnergyIntensity(player);
      player.releaseCooldownTimer = CONFIG.player.releaseCooldown;
      player.hasReleased = true;
      player.releasedCount += 1;
      player.energyPulse = 1;

      const target = this.findNearestEnemy(state, player.x, player.y);
      const launchAngle = target
        ? Math.atan2(target.y - player.y, target.x - player.x)
        : -Math.PI * 0.5;

      const baseDamage = Math.round(15 + energyCost * 1.1);
      const damage = wasFull
        ? Math.round(baseDamage * CONFIG.player.overchargeDamageMult)
        : baseDamage;
      const accent = wasFull ? '#fde047' : orb ? orb.accent : '#38bdf8';
      const accentRgb = wasFull ? '253, 224, 71' : orb ? orb.accentRgb : '56, 189, 248';

      // Smooth release flash & tactile opposite recoil impulse.
      player.releaseFlash = 1;
      player.releaseAngle = launchAngle;
      player.releaseRgb = accentRgb;
      const recoilStrength = wasFull ? 10 : 6.5;
      player.recoilX = -Math.cos(launchAngle) * recoilStrength;
      player.recoilY = -Math.sin(launchAngle) * recoilStrength;

      const muzzleX = player.x + Math.cos(launchAngle) * (player.radius + 8);
      const muzzleY = player.y + Math.sin(launchAngle) * (player.radius + 8);

      const projectile = ProjectileSystem.spawn(state, {
        faction: 'player',
        ownerId: 'player',
        style: 'release',
        x: muzzleX,
        y: muzzleY,
        angle: launchAngle,
        speed: CONFIG.player.releaseSpeed,
        radius: wasFull ? CONFIG.player.releaseRadius + 2 : CONFIG.player.releaseRadius,
        accent,
        accentRgb,
        energyValue: energyCost,
        damage,
        overcharged: wasFull,
        targetId: target ? target.id : null,
        homingRate: CONFIG.player.releaseHomingRate,
        bouncesLeft: 0,
        maxLifetime: 4.5,
      });

      VfxSystem.energyRelease(state, player.x, player.y, muzzleX, muzzleY, launchAngle, accentRgb, wasFull);
      AudioEngine.playRelease(wasFull);

      return {
        released: true,
        energySpent: energyCost,
        remainingEnergy: player.storedEnergy,
        damage,
        overcharged: wasFull,
        targetId: target ? target.id : null,
        projectileId: projectile.id,
      };
    },

    /**
     * Absorbs an incoming energy projectile while the shield is active,
     * increments stored energy, adds a glowing orbiting orb, and triggers absorption VFX.
     */
    absorbProjectile(state, projectile, impactX, impactY) {
      const { player } = state;
      const wasEmpty = player.storedEnergy <= 0;
      const result = this.addStoredEnergy(state, projectile);

      // Clear empty-press debounce so releasing right after absorbing feels instant.
      if (wasEmpty && player.storedEnergy > 0) {
        player.releaseCooldownTimer = 0;
      }

      player.hasAbsorbed = true;
      player.absorbFlash = 1;
      player.absorbAngle = Math.atan2(impactY - player.y, impactX - player.x);
      player.absorbRgb = projectile.accentRgb || state.selectedLevel.accentRgb;
      player.energyPulse = 1;

      VfxSystem.projectileAbsorbed(
        state,
        impactX,
        impactY,
        player.x,
        player.y,
        projectile.accentRgb,
        result.isFull && result.gained === 0 ? 'MAX' : result.gained
      );
      AudioEngine.playAbsorb(player.storedEnergy / Math.max(1, player.maxEnergy));
    },

    /**
     * Applies damage to the player when hit while unshielded and not invulnerable.
     * Grants temporary invulnerability frames, directional knockback, and strong visual feedback.
     */
    applyDamage(state, amount, impactX, impactY, projectile) {
      const { player } = state;
      if (!player.alive || amount <= 0) {
        return { damaged: false, reason: 'dead' };
      }

      if (player.invulnTimer > 0) {
        // Deflect harmlessly with a subtle cyan spark during temporary invulnerability.
        VfxSystem.spawnRing(state, impactX, impactY, 2, 18, '186, 230, 253', 0.16, 1.4);
        VfxSystem.spawnBurst(state, impactX, impactY, '186, 230, 253', 4, 45, 110, 0, Math.PI * 2, 0.18);
        return { damaged: false, reason: 'invulnerable', hp: player.hp };
      }

      const dmg = Math.max(1, Math.round(amount));
      player.hp = Math.max(0, player.hp - dmg);
      player.hitsTaken += 1;
      player.hitFlash = 1;
      player.invulnTimer = CONFIG.player.invulnDuration;
      state.damageVignette = Math.min(1, state.damageVignette + 0.85);

      // Brief directional knockback away from the incoming projectile.
      if (projectile) {
        const mag = Math.hypot(projectile.vx, projectile.vy) || 1;
        player.vx += (projectile.vx / mag) * CONFIG.player.hitKnockback;
        player.vy += (projectile.vy / mag) * CONFIG.player.hitKnockback;
      }

      VfxSystem.playerHit(state, impactX, impactY, projectile ? projectile.accentRgb : '248, 113, 113');
      VfxSystem.spawnText(state, player.x, player.y - player.radius - 16, `-${dmg}`, '#fb7185');
      AudioEngine.playPlayerDamage();

      if (player.hp <= 0) {
        player.alive = false;
        state.combatStatus = 'defeat';
        state.defeatReason = 'hp';
        state.gameState = GAME_STATES.GAME_OVER;
        state.outcomeTimer = 0.72;
        VfxSystem.entityDestruction(state, player.x, player.y, '56, 189, 248', player.radius, true);
        VfxSystem.addShake(state, 9);
        AudioEngine.playGameOver();
      }

      return {
        damaged: true,
        damage: dmg,
        hp: player.hp,
        maxHp: player.maxHp,
        invulnTimer: player.invulnTimer,
        defeated: !player.alive,
      };
    },

    update(state, input, dt) {
      const { player, arena } = state;
      if (state.view !== 'arena' || !player.alive || state.combatStatus !== 'playing') {
        return;
      }

      // Advance idle animation clock even when stationary.
      if (!state.reducedMotion) {
        player.animTime += dt;
        player.bobOffset =
          Math.sin(player.animTime * CONFIG.player.idleBobSpeed) * CONFIG.player.idleBobAmplitude;
      } else {
        player.bobOffset = 0;
      }

      // Update active energy shield state (only absorbs while held active).
      player.shieldActive = input.isShieldHeld();
      if (player.shieldActive && !player.wasShieldActive) {
        AudioEngine.playShieldOn();
        if (!state.reducedMotion) {
          // Crisp shield activation deployment ripple.
          VfxSystem.spawnRing(state, player.x, player.y, player.radius * 0.65, player.shieldRadius + 10, '45, 212, 191', 0.22, 2.2);
        }
      }
      player.wasShieldActive = player.shieldActive;

      const targetBlend = player.shieldActive ? 1 : 0;
      const shieldLerp = 1 - Math.exp(-CONFIG.player.shieldFadeSpeed * dt);
      player.shieldBlend += (targetBlend - player.shieldBlend) * shieldLerp;
      if (Math.abs(player.shieldBlend - targetBlend) < 0.005) {
        player.shieldBlend = targetBlend;
      }
      if (!state.reducedMotion && player.shieldBlend > 0.01) {
        player.shieldAngle += dt * (player.shieldActive ? 2.15 : 0.75);
      }

      player.hitFlash = Math.max(0, player.hitFlash - 4.8 * dt);
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      player.absorbFlash = Math.max(0, player.absorbFlash - CONFIG.player.absorbFlashDecay * dt);
      player.releaseFlash = Math.max(0, player.releaseFlash - 4.6 * dt);
      player.energyPulse = Math.max(0, player.energyPulse - 3.6 * dt);
      player.emptyFlash = Math.max(0, player.emptyFlash - 3.8 * dt);
      player.releaseCooldownTimer = Math.max(0, player.releaseCooldownTimer - dt);

      // Smoothly decay visual recoil back to zero.
      const recoilDecay = Math.exp(-16 * dt);
      player.recoilX *= recoilDecay;
      player.recoilY *= recoilDecay;

      // Update stored energy orb orbit, smooth materialization, and intensity-driven charge sparks.
      player.energyIntensity = this.computeEnergyIntensity(player);
      const intensity = player.energyIntensity;
      if (!state.reducedMotion) {
        const orbitSpeed = 1.35 + intensity * 1.95 + (player.shieldActive ? 0.55 : 0);
        player.orbOrbitAngle = (player.orbOrbitAngle + orbitSpeed * dt) % (Math.PI * 2);
      }
      for (let i = 0; i < player.energyOrbs.length; i += 1) {
        const orb = player.energyOrbs[i];
        orb.spawnBlend = Math.min(1, orb.spawnBlend + dt * 5.5);
      }
      if (!state.reducedMotion && intensity >= 0.55) {
        player.sparkTimer -= dt;
        const interval = 0.24 - intensity * 0.16;
        if (player.sparkTimer <= 0) {
          player.sparkTimer = Math.max(0.06, interval);
          const angle = Math.random() * Math.PI * 2;
          const dist = player.radius * (0.75 + Math.random() * 0.55);
          const sparkRgb = intensity >= 0.99 ? '253, 224, 71' : '45, 212, 191';
          VfxSystem.spawnBurst(
            state,
            player.x + Math.cos(angle) * dist,
            player.y + Math.sin(angle) * dist,
            sparkRgb,
            1,
            30,
            78,
            -Math.PI * 0.5,
            1.4,
            0.34
          );
        }
      }

      const move = input.getMoveVector();
      const {
        maxSpeed,
        acceleration,
        turnAccelerationBoost,
        deceleration,
        maxTiltRad,
        tiltSmoothing,
        contactGlowDecay,
        shieldMoveScale,
      } = CONFIG.player;
      const effectiveMaxSpeed = player.shieldActive ? maxSpeed * shieldMoveScale : maxSpeed;

      if (move.active) {
        player.hasMoved = true;

        // Extra responsive force when reversing or sharply redirecting velocity.
        const dotX = move.x * player.vx;
        const dotY = move.y * player.vy;
        const accelX = dotX < 0 ? acceleration * turnAccelerationBoost : acceleration;
        const accelY = dotY < 0 ? acceleration * turnAccelerationBoost : acceleration;

        player.vx += move.x * accelX * dt;
        player.vy += move.y * accelY * dt;

        // Clamp combined speed magnitude so diagonal speed never exceeds maxSpeed.
        const speed = Math.hypot(player.vx, player.vy);
        if (speed > effectiveMaxSpeed) {
          const scale = effectiveMaxSpeed / speed;
          player.vx *= scale;
          player.vy *= scale;
        }
      } else {
        // Smooth linear-to-zero deceleration with zero drift jitter.
        const speed = Math.hypot(player.vx, player.vy);
        if (speed > 0) {
          const nextSpeed = Math.max(0, speed - deceleration * dt);
          const scale = nextSpeed / speed;
          player.vx *= scale;
          player.vy *= scale;
        }
      }

      // Integrate position and resolve accurate moving-geometry & chamfered-arena collisions.
      player.x += player.vx * dt;
      player.y += player.vy * dt;

      if (state.obstacles.length > 0) {
        ArenaGeometrySystem.resolveEntity(player, state.obstacles, arena);
      }
      const collision = Collision.resolveCircleArena(player, arena);
      if (collision.collided) {
        player.contact.active = true;
        player.contact.alpha = 1;
        player.contact.pointX = collision.pointX;
        player.contact.pointY = collision.pointY;
        player.contact.normalX = collision.normalX;
        player.contact.normalY = collision.normalY;
        player.contact.walls = collision.walls;
      } else {
        player.contact.active = false;
        player.contact.alpha = Math.max(0, player.contact.alpha - contactGlowDecay * dt);
      }

      // Smooth banking tilt, vertical lean, and thruster intensity derived from velocity.
      const vxRatio = player.vx / maxSpeed;
      const vyRatio = player.vy / maxSpeed;
      const targetTilt = vxRatio * maxTiltRad;
      const targetLeanY = vyRatio * 0.08;
      const targetThrust = Math.min(1, Math.hypot(player.vx, player.vy) / maxSpeed);

      const blend = 1 - Math.exp(-tiltSmoothing * dt);
      player.tilt += (targetTilt - player.tilt) * blend;
      player.leanY += (targetLeanY - player.leanY) * blend;
      player.thrust += (targetThrust - player.thrust) * blend;
    },
  };

  /**
   * PlayerRenderer module: draws the detailed futuristic robotic player unit,
   * idle animations, reactive thrusters, wall contact flash, and optional debug hitbox.
   */
  const PlayerRenderer = {
    drawWallContact(ctx, player, accentRgb) {
      if (player.contact.alpha <= 0.02) return;

      const { pointX, pointY, normalX, normalY, alpha } = player.contact;
      const angle = Math.atan2(normalY, normalX);

      ctx.save();
      ctx.translate(pointX, pointY);
      ctx.rotate(angle);

      const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, player.radius * 1.45);
      grad.addColorStop(0, `rgba(${accentRgb}, ${(alpha * 0.65).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius * 1.45, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(alpha * 0.9).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -player.radius * 0.68);
      ctx.lineTo(0, player.radius * 0.68);
      ctx.stroke();

      ctx.restore();
    },

    drawEnergyOrbs(ctx, player, intensity, accentRgb) {
      const orbs = player.energyOrbs;
      if (!orbs.length) return;

      const isFull = player.storedEnergy >= player.maxEnergy || orbs.length >= player.maxOrbs;
      const baseOrbitR = player.radius + 17 + player.shieldBlend * 11 + intensity * 4;
      const count = orbs.length;
      const step = (Math.PI * 2) / count;
      const trailArc = 0.22 + intensity * 0.36;

      ctx.save();
      ctx.translate(player.x, player.y);

      // Subtle glowing filament ring connecting stored orbs once energy builds past 50%.
      if (intensity >= 0.5 && count >= 2) {
        ctx.strokeStyle = isFull
          ? `rgba(253, 224, 71, ${(0.24 + intensity * 0.2).toFixed(3)})`
          : `rgba(45, 212, 191, ${(0.12 + intensity * 0.22).toFixed(3)})`;
        ctx.lineWidth = isFull ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, baseOrbitR, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (let i = 0; i < count; i += 1) {
        const orb = orbs[i];
        const angle = player.orbOrbitAngle + i * step;
        const bob = Math.sin(player.animTime * 4 + orb.bobPhase) * (1.8 + intensity * 1.4);
        const orbitR = baseOrbitR + bob;
        const ox = Math.cos(angle) * orbitR;
        const oy = Math.sin(angle) * orbitR;
        const orbScale = 0.3 + 0.7 * orb.spawnBlend;
        const coreR = (3.4 + intensity * 1.5 + (orb.style === 'orb' ? 0.8 : 0)) * orbScale;

        // Luminous trailing arc behind each orbiting orb.
        ctx.beginPath();
        ctx.arc(0, 0, orbitR, angle - trailArc, angle);
        ctx.strokeStyle = `rgba(${orb.accentRgb}, ${((0.28 + intensity * 0.34) * orb.spawnBlend).toFixed(3)})`;
        ctx.lineWidth = coreR * 0.95;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Outer neon aura bloom scaled by stored energy intensity.
        const bloomR = coreR * (2.6 + intensity * 1.25);
        const bloom = ctx.createRadialGradient(ox, oy, 0.5, ox, oy, bloomR);
        bloom.addColorStop(0, `rgba(${orb.accentRgb}, ${(0.88 * orb.spawnBlend).toFixed(3)})`);
        bloom.addColorStop(0.5, `rgba(${isFull ? '253, 224, 71' : accentRgb}, ${((0.22 + intensity * 0.24) * orb.spawnBlend).toFixed(3)})`);
        bloom.addColorStop(1, `rgba(${orb.accentRgb}, 0)`);
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(ox, oy, bloomR, 0, Math.PI * 2);
        ctx.fill();

        // Colored outer shell + white-hot energy core.
        ctx.fillStyle = isFull ? '#fde047' : orb.accent;
        ctx.beginPath();
        ctx.arc(ox, oy, coreR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, oy, coreR * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },

    render(ctx, state) {
      if (state.view !== 'arena' || !state.player.alive) return;

      const { player, selectedLevel } = state;
      const accentRgb = selectedLevel.accentRgb;
      const accent = selectedLevel.accent;
      const r = player.radius;
      const s = r / 24; // Normalized visual scale anchored to collision radius.
      const t = player.animTime;
      const intensity = player.energyIntensity;
      const isFull = player.storedEnergy >= player.maxEnergy || player.energyOrbs.length >= player.maxOrbs;
      const pulse = 0.5 + 0.5 * Math.sin(t * (3.8 + intensity * 3.2));
      const hoverY = player.bobOffset * (1 - player.thrust * 0.55);
      const isInvuln = player.invulnTimer > 0;
      const invulnBlink = isInvuln ? 0.55 + 0.45 * Math.sin(state.elapsed * 28) : 1;

      this.drawWallContact(ctx, player, accentRgb);

      // Temporary invulnerability protective pulse ring.
      if (isInvuln) {
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.strokeStyle = `rgba(186, 230, 253, ${(0.35 + 0.4 * invulnBlink).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Escalating ambient energy aura around the player as stored energy grows.
      if (intensity > 0.02) {
        ctx.save();
        ctx.translate(player.x, player.y);
        const auraR = r * (1.55 + intensity * 0.95 + pulse * 0.14 * intensity);
        const auraRgb = isFull ? '253, 224, 71' : '45, 212, 191';
        const aura = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, auraR);
        aura.addColorStop(0, `rgba(${auraRgb}, ${(0.08 + intensity * 0.22).toFixed(3)})`);
        aura.addColorStop(0.55, `rgba(${accentRgb}, ${(0.05 + intensity * 0.16).toFixed(3)})`);
        aura.addColorStop(1, `rgba(${auraRgb}, 0)`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Grounded energy shadow & subtle hover base ring beneath the robot.
      ctx.save();
      ctx.translate(player.x, player.y + r * 0.88);
      const shadowScale = 1 - Math.max(0, -hoverY) * 0.025 + player.thrust * 0.06;
      ctx.scale(shadowScale, 0.36);

      const shadowGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      shadowGrad.addColorStop(0, `rgba(${accentRgb}, ${(0.28 + pulse * 0.1).toFixed(3)})`);
      shadowGrad.addColorStop(0.55, 'rgba(2, 6, 16, 0.45)');
      shadowGrad.addColorStop(1, 'rgba(2, 6, 16, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Main robot body transform (accurate center + idle hover + recoil + banking tilt + i-frame flicker).
      ctx.save();
      ctx.globalAlpha = invulnBlink;
      ctx.translate(player.x + player.recoilX, player.y + hoverY + player.recoilY);
      ctx.rotate(player.tilt);
      ctx.scale(s, s * (1 - Math.abs(player.leanY) * 0.35));

      // Ambient containment halo ring rotating subtly around the unit.
      ctx.save();
      ctx.rotate(t * CONFIG.player.coreRotateSpeed);
      ctx.strokeStyle = `rgba(${accentRgb}, ${(0.28 + pulse * 0.16).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 3; i += 1) {
        const start = i * ((Math.PI * 2) / 3) + 0.25;
        ctx.beginPath();
        ctx.arc(0, 0, 27.5, start, start + 1.15);
        ctx.stroke();
      }
      ctx.restore();

      // Reactive twin thruster plumes (idle shimmer + boost elongation while moving).
      const flicker = 0.85 + 0.2 * Math.sin(t * 28);
      const plumeLength = (11 + player.thrust * 15) * flicker;
      const drawPlume = (px, py) => {
        const plumeGrad = ctx.createLinearGradient(px, py, px, py + plumeLength);
        plumeGrad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
        plumeGrad.addColorStop(0.35, `rgba(${accentRgb}, 0.85)`);
        plumeGrad.addColorStop(1, `rgba(${accentRgb}, 0)`);

        ctx.fillStyle = plumeGrad;
        ctx.beginPath();
        ctx.moveTo(px - 3.6, py);
        ctx.lineTo(px + 3.6, py);
        ctx.lineTo(px, py + plumeLength);
        ctx.closePath();
        ctx.fill();
      };
      drawPlume(-14.5, 13.5);
      drawPlume(14.5, 13.5);

      // Articulated side hover pods / wing stabilizers with subtle idle micro-oscillation.
      const podLift = Math.sin(t * CONFIG.player.idleBobSpeed + 0.7) * 1.4;
      const drawSidePod = (dir) => {
        ctx.save();
        ctx.translate(dir * 16.5, podLift);

        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(dir * 7, -4);
        ctx.lineTo(dir * 6.5, 10);
        ctx.lineTo(dir * 1.5, 14);
        ctx.lineTo(-dir * 3, 10);
        ctx.lineTo(-dir * 2.5, -6);
        ctx.closePath();

        const podGrad = ctx.createLinearGradient(0, -10, 0, 14);
        podGrad.addColorStop(0, '#243552');
        podGrad.addColorStop(1, '#0d1629');
        ctx.fillStyle = podGrad;
        ctx.fill();

        ctx.strokeStyle = `rgba(${accentRgb}, 0.58)`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Small glowing fin strip.
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dir * 3.8, -2);
        ctx.lineTo(dir * 3.8, 8);
        ctx.stroke();

        ctx.restore();
      };
      drawSidePod(-1);
      drawSidePod(1);

      // Main armored mech chassis (chamfered octagonal hull).
      ctx.beginPath();
      ctx.moveTo(-7, -18);
      ctx.lineTo(7, -18);
      ctx.lineTo(15, -9);
      ctx.lineTo(15, 7);
      ctx.lineTo(9, 16);
      ctx.lineTo(-9, 16);
      ctx.lineTo(-15, 7);
      ctx.lineTo(-15, -9);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(0, -18, 0, 16);
      bodyGrad.addColorStop(0, '#2a3e63');
      bodyGrad.addColorStop(0.45, '#16233b');
      bodyGrad.addColorStop(1, '#0b1221');
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      ctx.strokeStyle =
        player.hitFlash > 0.15
          ? `rgba(255, 255, 255, ${(0.72 + player.hitFlash * 0.28).toFixed(3)})`
          : `rgba(${accentRgb}, 0.72)`;
      ctx.lineWidth = player.hitFlash > 0.15 ? 2.2 : 1.5;
      ctx.stroke();

      // Inner shoulder armor bevel lines.
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-11, -8);
      ctx.lineTo(-6, -14.5);
      ctx.lineTo(6, -14.5);
      ctx.lineTo(11, -8);
      ctx.stroke();

      // Lower chassis core vent / belt plate.
      ctx.fillStyle = '#091120';
      ctx.beginPath();
      ctx.moveTo(-8, 9);
      ctx.lineTo(8, 9);
      ctx.lineTo(6, 13.5);
      ctx.lineTo(-6, 13.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = `rgba(${accentRgb}, 0.38)`;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Robotic head & sweeping visor optic.
      ctx.beginPath();
      ctx.roundRect(-10, -14, 20, 10, 4);
      ctx.fillStyle = '#050b16';
      ctx.fill();
      ctx.strokeStyle = `rgba(${accentRgb}, 0.55)`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Clip scanner glow inside the visor.
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-9, -13, 18, 8, 3);
      ctx.clip();

      const scanX = Math.sin(t * CONFIG.player.visorScanSpeed) * 6.5;
      const visorGlow = ctx.createRadialGradient(scanX, -9, 1, scanX, -9, 9);
      visorGlow.addColorStop(0, 'rgba(240, 249, 255, 0.98)');
      visorGlow.addColorStop(0.45, accent);
      visorGlow.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = visorGlow;
      ctx.fillRect(-10, -14, 20, 10);
      ctx.restore();

      // Central absorption core reactor (chest emblem intensifies with stored energy).
      const energyRatio = player.maxEnergy > 0 ? player.storedEnergy / player.maxEnergy : 0;
      ctx.save();
      ctx.translate(0, 2.5);

      const coreRadius = 9.5 + energyRatio * 3.8 + player.energyPulse * 4.2;
      const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, coreRadius);
      coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      coreGlow.addColorStop(
        0.42,
        `rgba(${player.energyPulse > 0.15 ? player.absorbRgb : accentRgb}, ${(0.72 + pulse * 0.2 + energyRatio * 0.15).toFixed(3)})`
      );
      coreGlow.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 1.3 + player.energyPulse * 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2 + player.energyPulse * 1.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 + pulse * 0.45 + energyRatio * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tiny twin antenna sensors on the helmet crown.
      ctx.strokeStyle = `rgba(${accentRgb}, 0.85)`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-6, -17);
      ctx.lineTo(-8, -22.5);
      ctx.moveTo(6, -17);
      ctx.lineTo(8, -22.5);
      ctx.stroke();

      ctx.fillStyle = `rgba(224, 242, 254, ${(0.6 + pulse * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(-8, -22.8, 1.5, 0, Math.PI * 2);
      ctx.arc(8, -22.8, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Glowing SPACE-activated Energy Absorption Shield dome (additive multi-layer, high FPS).
      if (player.shieldBlend > 0.01) {
        const blend = player.shieldBlend;
        const breathe = Math.sin(t * 7.5) * 1.1;
        const sr = player.shieldRadius * (0.76 + 0.24 * blend) + player.absorbFlash * 5.2 + breathe * blend;
        const flashBoost = player.absorbFlash * 0.5;

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.globalCompositeOperation = 'lighter';

        // Outer neon corona halo (cheap gradient instead of expensive shadowBlur).
        const outerHalo = ctx.createRadialGradient(0, 0, sr * 0.75, 0, 0, sr * 1.32);
        outerHalo.addColorStop(0, `rgba(${accentRgb}, ${(0.22 * blend).toFixed(3)})`);
        outerHalo.addColorStop(0.55, `rgba(45, 212, 191, ${((0.14 + flashBoost * 0.24) * blend).toFixed(3)})`);
        outerHalo.addColorStop(1, `rgba(${accentRgb}, 0)`);
        ctx.fillStyle = outerHalo;
        ctx.beginPath();
        ctx.arc(0, 0, sr * 1.32, 0, Math.PI * 2);
        ctx.fill();

        // Translucent glowing energy bubble fill.
        const domeGrad = ctx.createRadialGradient(0, 0, sr * 0.15, 0, 0, sr);
        domeGrad.addColorStop(0, `rgba(${accentRgb}, ${(0.04 * blend).toFixed(3)})`);
        domeGrad.addColorStop(0.72, `rgba(${accentRgb}, ${((0.14 + flashBoost * 0.34) * blend).toFixed(3)})`);
        domeGrad.addColorStop(0.95, `rgba(45, 212, 191, ${((0.42 + flashBoost * 0.38) * blend).toFixed(3)})`);
        domeGrad.addColorStop(1, `rgba(224, 242, 254, ${(0.55 * blend).toFixed(3)})`);
        ctx.fillStyle = domeGrad;
        ctx.beginPath();
        ctx.arc(0, 0, sr, 0, Math.PI * 2);
        ctx.fill();

        // Outer bright shield rim + crisp white inner rim highlight.
        ctx.strokeStyle = `rgba(${player.absorbFlash > 0.15 ? player.absorbRgb : accentRgb}, ${((0.72 + flashBoost * 0.28) * blend).toFixed(3)})`;
        ctx.lineWidth = 3.2 + player.absorbFlash * 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, sr, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(240, 249, 255, ${((0.78 + flashBoost * 0.22) * blend).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, sr - 1, 0, Math.PI * 2);
        ctx.stroke();

        // Outer rotating segmented hex containment arcs.
        ctx.save();
        ctx.rotate(player.shieldAngle);
        ctx.strokeStyle = `rgba(45, 212, 191, ${(0.62 * blend).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 6; i += 1) {
          const a0 = i * (Math.PI / 3) + 0.15;
          ctx.beginPath();
          ctx.arc(0, 0, sr - 5, a0, a0 + 0.56);
          ctx.stroke();
        }
        ctx.restore();

        // Inner counter-rotating micro-lattice ticks.
        ctx.save();
        ctx.rotate(-player.shieldAngle * 0.65);
        ctx.strokeStyle = `rgba(186, 230, 253, ${(0.34 * blend).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 9]);
        ctx.beginPath();
        ctx.arc(0, 0, sr - 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Directional impact flare right where a projectile was absorbed.
        if (player.absorbFlash > 0.04) {
          ctx.save();
          ctx.rotate(player.absorbAngle);
          ctx.strokeStyle = `rgba(${player.absorbRgb}, ${(player.absorbFlash * 0.85).toFixed(3)})`;
          ctx.lineWidth = 8 * player.absorbFlash;
          ctx.beginPath();
          ctx.arc(0, 0, sr + 1.5, -0.68, 0.68);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 255, 255, ${(player.absorbFlash * 0.96).toFixed(3)})`;
          ctx.lineWidth = 3 * player.absorbFlash;
          ctx.beginPath();
          ctx.arc(0, 0, sr + 1.5, -0.48, 0.48);
          ctx.stroke();

          // Bright energy siphon tether pulling absorbed power into the chest core.
          const tether = ctx.createLinearGradient(sr, 0, 0, 0);
          tether.addColorStop(0, `rgba(${player.absorbRgb}, ${(player.absorbFlash * 0.95).toFixed(3)})`);
          tether.addColorStop(1, `rgba(255, 255, 255, ${(player.absorbFlash * 0.92).toFixed(3)})`);
          ctx.strokeStyle = tether;
          ctx.lineWidth = 3.2 * player.absorbFlash;
          ctx.beginPath();
          ctx.moveTo(sr, 0);
          ctx.lineTo(0, 0);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore();
      }

      // Smooth directional energy release cone flare when pressing E.
      if (player.releaseFlash > 0.04) {
        const rf = player.releaseFlash;
        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(player.releaseAngle);
        ctx.globalCompositeOperation = 'lighter';

        const coneLen = r * 1.9 + (1 - rf) * 24;
        const coneGrad = ctx.createLinearGradient(r * 0.5, 0, coneLen, 0);
        coneGrad.addColorStop(0, `rgba(255, 255, 255, ${(rf * 0.9).toFixed(3)})`);
        coneGrad.addColorStop(0.4, `rgba(${player.releaseRgb}, ${(rf * 0.7).toFixed(3)})`);
        coneGrad.addColorStop(1, `rgba(${player.releaseRgb}, 0)`);

        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(r * 0.5, -6 * rf);
        ctx.lineTo(coneLen, -16 * (1 - rf * 0.4));
        ctx.lineTo(coneLen, 16 * (1 - rf * 0.4));
        ctx.lineTo(r * 0.5, 6 * rf);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Stored glowing energy orbs orbiting around the player.
      this.drawEnergyOrbs(ctx, player, intensity, accentRgb);

      // Subtle compact curved stored-energy arc beneath the player when charged or shielding.
      if (player.storedEnergy > 0 || player.shieldBlend > 0.05) {
        const arcR = player.shieldActive || player.shieldBlend > 0.2 ? player.shieldRadius + 7 : r + 10;
        const span = Math.PI * 0.58;
        const start = Math.PI * 0.5 - span * 0.5;
        const end = start + span * energyRatio;

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath();
        ctx.arc(0, 0, arcR, start, start + span);
        ctx.stroke();

        if (energyRatio > 0) {
          ctx.strokeStyle = energyRatio >= 1 ? '#fde047' : '#2dd4bf';
          ctx.shadowColor = energyRatio >= 1 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(45, 212, 191, 0.8)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, 0, arcR, start, end);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Optional collision hitbox visualization (toggle via window.ProjectileAbsorb.setDebugHitbox).
      if (player.hitFlash > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(251, 113, 133, ${(player.hitFlash * 0.9).toFixed(3)})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(player.x, player.y, r + 6 + (1 - player.hitFlash) * 18, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp brief glitch bars across damaged hull.
        ctx.fillStyle = `rgba(254, 202, 202, ${(player.hitFlash * 0.65).toFixed(3)})`;
        const shift = Math.sin(state.elapsed * 90) * 6;
        ctx.fillRect(player.x - r * 0.9 + shift, player.y - 6, r * 1.8, 2.5);
        ctx.fillRect(player.x - r * 0.7 - shift, player.y + 4, r * 1.4, 2);
        ctx.restore();
      }

      if (player.debugHitbox) {
        const box = Collision.getPlayerHitbox(player);
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(box.x, box.y, box.radius, 0, Math.PI * 2);
        ctx.stroke();

        if (player.shieldActive) {
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.95)';
          ctx.beginPath();
          ctx.arc(box.x, box.y, player.shieldRadius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    },
  };

  /**
   * Shortest-arc angle interpolation helper for smooth entity facing rotation.
   */
  function lerpAngle(current, target, factor) {
    let diff = (target - current + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    diff -= Math.PI;
    return current + diff * Math.min(1, factor);
  }

  /**
   * EnemySystem module: spawns distinct enemy archetypes across the arena,
   * tracks health values, executes AI movement behaviors, faces the player,
   * and enforces accurate boundary & separation collisions.
   */
  const EnemySystem = {
    computeScaledHp(baseHp, level) {
      const levelId = typeof level === 'object' ? level.id : level;
      const hpMult = typeof level === 'object' && level.enemyHpMult ? level.enemyHpMult : 1;
      const scale = 1 + Math.max(0, levelId - 1) * CONFIG.enemies.hpScalePerLevel;
      return Math.max(10, Math.round((baseHp * scale * hpMult) / 5) * 5);
    },

    computeFireCooldown(baseCooldown, level) {
      const levelId = typeof level === 'object' ? level.id : level;
      const cdMult = typeof level === 'object' && level.fireCooldownMult ? level.fireCooldownMult : 1;
      const multiplier = Math.max(
        CONFIG.projectiles.minCooldownMultiplier,
        1 - Math.max(0, levelId - 1) * CONFIG.projectiles.cooldownScalePerLevel
      );
      return baseCooldown * multiplier * cdMult;
    },

    computeRadius(type, arena) {
      const scale = Math.min(1.08, Math.max(0.76, arena.minDimension / 560));
      return Math.round(type.radius * scale);
    },

    createEnemy(state, typeId, slotIndex) {
      const type = ENEMY_TYPES[typeId] || ENEMY_TYPES.drone;
      const { arena, player, selectedLevel } = state;
      const slots = selectedLevel.tutorial
        ? TRAINING_SPAWN_SLOTS
        : selectedLevel.shiftingArena
        ? SHIFTING_ARENA_SLOTS
        : ENEMY_SPAWN_SLOTS;
      const slot = slots[slotIndex % slots.length];
      const maxHp = this.computeScaledHp(type.baseHp, selectedLevel);
      const radius = this.computeRadius(type, arena);

      const x = arena.x + slot.rx * arena.width;
      const y = arena.y + slot.ry * arena.height;
      const angle = Math.atan2(player.y - y, player.x - x);

      const enemy = {
        id: state.nextEnemyId,
        typeId: type.id,
        label: type.label,
        ai: type.ai,
        x,
        y,
        vx: 0,
        vy: 0,
        radius,
        angle,
        hp: maxHp,
        maxHp,
        orbitDir: slotIndex % 2 === 0 ? 1 : -1,
        orbitFlipTimer: 3.4 + (slotIndex % 3) * 0.85,
        shotCount: slotIndex,
        animTime: slotIndex * 1.15,
        aiTimer: (slotIndex * 0.9) % CONFIG.enemies.dashCycleDuration,
        aiState: 'position',
        spawnProgress: 0,
        hitFlash: 0,
        fireCooldown: this.computeFireCooldown(type.fireCooldown, selectedLevel),
        fireTimer: selectedLevel.tutorial ? 0.65 + slotIndex * 1.05 : 0.65 + slotIndex * 0.42,
        muzzleCharge: 0,
        dashDirX: 0,
        dashDirY: 0,
        accent: type.accent,
        accentRgb: type.accentRgb,
      };

      state.nextEnemyId += 1;
      Collision.resolveCircleArena(enemy, arena);
      return enemy;
    },

    spawnWaveForLevel(state) {
      const roster = LEVEL_ENEMY_ROSTERS[state.selectedLevel.id] || LEVEL_ENEMY_ROSTERS[1];
      state.enemies = roster.map((typeId, index) => this.createEnemy(state, typeId, index));
    },

    syncToResize(state, prevArena) {
      if (!state.enemies.length) return;
      const { arena } = state;

      for (let i = 0; i < state.enemies.length; i += 1) {
        const enemy = state.enemies[i];
        const type = ENEMY_TYPES[enemy.typeId] || ENEMY_TYPES.drone;
        enemy.radius = this.computeRadius(type, arena);

        if (prevArena && prevArena.width > 0 && prevArena.height > 0) {
          const relX = (enemy.x - prevArena.x) / prevArena.width;
          const relY = (enemy.y - prevArena.y) / prevArena.height;
          enemy.x = arena.x + Math.min(Math.max(relX, 0), 1) * arena.width;
          enemy.y = arena.y + Math.min(Math.max(relY, 0), 1) * arena.height;
        }

        if (state.obstacles.length > 0) {
          ArenaGeometrySystem.resolveEntity(enemy, state.obstacles, arena);
        }
        Collision.resolveCircleArena(enemy, arena);
      }
    },

    computeScoreValue(baseScore, levelId) {
      return Math.round((baseScore * (1 + Math.max(0, levelId - 1) * 0.25)) / 25) * 25;
    },

    /**
     * Computes end-of-level bonus score breakdown (absorb, time, objective, flawless)
     * and adds it to the player's score & persisted best score.
     */
    finalizeVictoryBonuses(state) {
      const baseScore = state.score;
      const absorbed = state.player.absorbedCount;
      const absorbTarget = state.selectedLevel.absorbObjective || 2;
      const secsLeft = Math.max(0, Math.floor(state.timeRemaining));

      const absorbBonus = absorbed * 50;
      const timeBonus = secsLeft * 5;
      const objectiveComplete = absorbed >= absorbTarget;
      const objectiveBonus = objectiveComplete ? 100 : 0;
      const flawlessBonus = state.player.hitsTaken === 0 ? 150 : 0;
      const bonusTotal = absorbBonus + timeBonus + objectiveBonus + flawlessBonus;

      state.score = baseScore + bonusTotal;
      if (state.score > state.bestScore) {
        state.bestScore = state.score;
        try {
          window.localStorage?.setItem('projectile_absorb_best_score', String(state.bestScore));
        } catch {
          // Ignore storage errors.
        }
      }

      state.levelSummary = {
        baseScore,
        absorbed,
        absorbTarget,
        absorbBonus,
        secsLeft,
        timeBonus,
        objectiveComplete,
        objectiveBonus,
        flawlessBonus,
        bonusTotal,
        totalScore: state.score,
      };
      return state.levelSummary;
    },

    /**
     * Applies damage to an enemy entity, triggers destruction animation on 0 HP,
     * awards score points, and updates victory tracking.
     */
    damageEnemy(state, enemyId, amount) {
      const idx = state.enemies.findIndex((e) => e.id === enemyId);
      if (idx === -1 || amount <= 0) return null;

      const enemy = state.enemies[idx];
      enemy.hp = Math.max(0, enemy.hp - amount);
      enemy.hitFlash = 1;

      if (enemy.hp <= 0) {
        const type = ENEMY_TYPES[enemy.typeId] || ENEMY_TYPES.drone;
        const points = this.computeScoreValue(type.scoreValue, state.selectedLevel.id);

        state.enemies.splice(idx, 1);
        state.score += points;
        state.defeatedCount += 1;

        if (state.score > state.bestScore) {
          state.bestScore = state.score;
          try {
            window.localStorage?.setItem('projectile_absorb_best_score', String(state.bestScore));
          } catch {
            // Ignore storage quota or sandbox errors.
          }
        }

        VfxSystem.entityDestruction(state, enemy.x, enemy.y, enemy.accentRgb, enemy.radius, false);
        VfxSystem.spawnText(state, enemy.x, enemy.y - enemy.radius - 20, `+${points}`, '#fde047');
        AudioEngine.playEnemyDestroy();

        if (state.enemies.length === 0 && state.combatStatus === 'playing') {
          this.finalizeVictoryBonuses(state);
          const isFinalLevel = state.selectedLevel.id >= LEVELS.length;
          state.combatStatus = 'victory';
          state.gameState = isFinalLevel ? GAME_STATES.GAME_VICTORY : GAME_STATES.LEVEL_COMPLETE;
          state.outcomeTimer = 0.85;
          AudioEngine.playVictory();
          // Freeze timer clearly on completion.
          if (state.selectedLevel.countdownChallenge) {
            VfxSystem.spawnText(
              state,
              state.arena.centerX,
              state.arena.centerY,
              `TIMER STOPPED · ${state.timeRemaining.toFixed(1)}s`,
              '#fde047'
            );
          }
        }

        return { id: enemyId, hp: 0, defeated: true, scoreAwarded: points };
      }

      return { id: enemyId, hp: enemy.hp, defeated: false, scoreAwarded: 0 };
    },

    computeAiDesiredVelocity(enemy, type, player, dt, aggressive = false) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;
      const perpX = -dirY * enemy.orbitDir;
      const perpY = dirX * enemy.orbitDir;
      const rangeScale = aggressive ? 0.82 : 1;
      const prefRange = type.preferredRange * rangeScale;

      if (aggressive) {
        enemy.orbitFlipTimer -= dt;
        if (enemy.orbitFlipTimer <= 0) {
          enemy.orbitDir *= -1;
          enemy.orbitFlipTimer = 3.2 + Math.random() * 1.8;
        }
      }

      if (enemy.ai === 'orbit') {
        // Drone: closes into preferred orbit band, then weaves and circles the player.
        let radial = 0;
        if (dist > prefRange + type.rangeBand) {
          radial = aggressive ? 1.05 : 0.85;
        } else if (dist < prefRange - type.rangeBand) {
          radial = -0.75;
        } else {
          radial = Math.sin(enemy.animTime * (aggressive ? 2.1 : 1.6)) * 0.3;
        }

        const strafeWeight = aggressive ? 1.05 : 0.9;
        const dirLen = Math.hypot(dirX * radial + perpX * strafeWeight, dirY * radial + perpY * strafeWeight) || 1;
        enemy.aiState = 'orbit';
        return {
          vx: ((dirX * radial + perpX * strafeWeight) / dirLen) * type.speed,
          vy: ((dirY * radial + perpY * strafeWeight) / dirLen) * type.speed,
        };
      }

      if (enemy.ai === 'advance') {
        // Sentinel: steady armored pursuit up to its standoff buffer, with subtle lateral drift.
        let radial = 0;
        if (dist > prefRange + type.rangeBand) {
          radial = aggressive ? 1.15 : 1;
        } else if (dist < prefRange - 12) {
          radial = -0.5;
        }
        const sway = Math.sin(enemy.animTime * (aggressive ? 1.45 : 1.1)) * (aggressive ? 0.45 : 0.3);
        enemy.aiState = radial > 0 ? 'advance' : 'hold';
        return {
          vx: (dirX * radial + perpX * sway) * type.speed,
          vy: (dirY * radial + perpY * sway) * type.speed,
        };
      }

      // Striker: cycles between lateral strafing, brief dash telegraph, and forward lunge.
      const { dashCycleDuration, dashWindupStart, dashStart, dashEnd } = CONFIG.enemies;
      enemy.aiTimer = (enemy.aiTimer + dt * (aggressive ? 1.2 : 1)) % dashCycleDuration;

      if (enemy.aiTimer < dashWindupStart) {
        enemy.aiState = 'strafe';
        let radial = 0;
        if (dist > prefRange + type.rangeBand) radial = aggressive ? 0.92 : 0.72;
        else if (dist < prefRange - type.rangeBand) radial = -0.68;

        const blendX = dirX * radial + perpX * (aggressive ? 1.0 : 0.85);
        const blendY = dirY * radial + perpY * (aggressive ? 1.0 : 0.85);
        const mag = Math.hypot(blendX, blendY) || 1;
        return {
          vx: (blendX / mag) * type.speed,
          vy: (blendY / mag) * type.speed,
        };
      }

      if (enemy.aiTimer < dashStart) {
        // Lock target bearing during brief windup telegraph.
        enemy.aiState = 'windup';
        enemy.dashDirX = dirX;
        enemy.dashDirY = dirY;
        return { vx: -dirX * 36, vy: -dirY * 36 };
      }

      if (enemy.aiTimer < dashEnd) {
        enemy.aiState = 'dash';
        return {
          vx: enemy.dashDirX * type.dashSpeed,
          vy: enemy.dashDirY * type.dashSpeed,
        };
      }

      enemy.aiState = 'recover';
      return {
        vx: perpX * type.speed * 0.55 - dirX * type.speed * 0.35,
        vy: perpY * type.speed * 0.55 - dirY * type.speed * 0.35,
      };
    },

    update(state, dt) {
      if (state.view !== 'arena' || !state.enemies.length || state.combatStatus !== 'playing') return;

      const { enemies, player, arena } = state;
      const { spawnFadeDuration, hitFlashDecay, separationPadding } = CONFIG.enemies;

      for (let i = 0; i < enemies.length; i += 1) {
        const enemy = enemies[i];
        const type = ENEMY_TYPES[enemy.typeId] || ENEMY_TYPES.drone;

        if (!state.reducedMotion) {
          enemy.animTime += dt;
        }
        enemy.spawnProgress = Math.min(1, enemy.spawnProgress + dt / spawnFadeDuration);
        enemy.hitFlash = Math.max(0, enemy.hitFlash - hitFlashDecay * dt);

        // Smoothly rotate to face the player's current position.
        const targetAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        enemy.angle = lerpAngle(enemy.angle, targetAngle, type.turnRate * dt);

        if (enemy.spawnProgress < 0.7) {
          continue;
        }

        // Update firing countdown & muzzle charge telegraph once fully materialized.
        if (enemy.spawnProgress >= 1 && player.alive && state.combatStatus === 'playing') {
          enemy.fireTimer -= dt;
          const chargeWindow = CONFIG.enemies.muzzleChargeWindow;
          enemy.muzzleCharge =
            enemy.fireTimer <= chargeWindow ? Math.max(0, 1 - enemy.fireTimer / chargeWindow) : 0;

          if (enemy.fireTimer <= 0) {
            ProjectileSystem.fireFromEnemy(state, enemy, type);
            enemy.fireTimer = enemy.fireCooldown * (0.9 + Math.random() * 0.2);
            enemy.muzzleCharge = 0;
          }
        } else {
          enemy.muzzleCharge = 0;
        }

        const speedMult = state.selectedLevel.enemySpeedMult || 1;
        const desired = this.computeAiDesiredVelocity(
          enemy,
          type,
          player,
          dt,
          Boolean(state.selectedLevel.aggressive)
        );
        const targetVx = desired.vx * speedMult;
        const targetVy = desired.vy * speedMult;
        const blend = 1 - Math.exp(-(type.accel / type.speed) * dt);
        enemy.vx += (targetVx - enemy.vx) * blend;
        enemy.vy += (targetVy - enemy.vy) * blend;

        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
      }

      // Enemy-vs-enemy soft separation so units never stack inside one another.
      for (let i = 0; i < enemies.length; i += 1) {
        for (let j = i + 1; j < enemies.length; j += 1) {
          Collision.resolveCircleOverlap(enemies[i], enemies[j], 0.5, separationPadding);
        }
      }

      // Keep enemies clear of the player hitbox, moving arena geometry, and outer chamfered arena.
      for (let i = 0; i < enemies.length; i += 1) {
        const enemy = enemies[i];
        Collision.resolveCircleOverlap(enemy, player, 0.85, 2);
        if (state.obstacles.length > 0) {
          ArenaGeometrySystem.resolveEntity(enemy, state.obstacles, arena);
        }
        Collision.resolveCircleArena(enemy, arena);
      }

      // Ensure player wasn't nudged out of bounds or inside obstacles by enemy separation.
      if (state.obstacles.length > 0) {
        ArenaGeometrySystem.resolveEntity(player, state.obstacles, arena);
      }
      Collision.resolveCircleArena(player, arena);
    },
  };

  /**
   * EnemyRenderer module: renders each visually distinct enemy archetype facing the player,
   * with animated thrusters/shields/telegraphs and crisp non-rotating health bars.
   */
  const EnemyRenderer = {
    drawDrone(ctx, enemy, type, pulse) {
      const flicker = 0.8 + 0.25 * Math.sin(enemy.animTime * 26);

      // Rear twin thruster exhaust.
      const exhaustLen = 10 * flicker + Math.hypot(enemy.vx, enemy.vy) * 0.04;
      const drawJet = (jy) => {
        const grad = ctx.createLinearGradient(-12, jy, -12 - exhaustLen, jy);
        grad.addColorStop(0, 'rgba(255, 247, 237, 0.92)');
        grad.addColorStop(0.4, `rgba(${type.accentRgb}, 0.85)`);
        grad.addColorStop(1, `rgba(${type.accentRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-11, jy - 2.6);
        ctx.lineTo(-11, jy + 2.6);
        ctx.lineTo(-11 - exhaustLen, jy);
        ctx.closePath();
        ctx.fill();
      };
      drawJet(-6);
      drawJet(6);

      // Swept chevron interceptor hull pointing along +X.
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-8, -15);
      ctx.lineTo(-14, -10);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-14, 10);
      ctx.lineTo(-8, 15);
      ctx.closePath();

      const grad = ctx.createLinearGradient(-14, 0, 18, 0);
      grad.addColorStop(0, type.hullBottom);
      grad.addColorStop(0.65, type.hullTop);
      grad.addColorStop(1, '#523b16');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = enemy.hitFlash > 0.2 ? '#ffffff' : type.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Inner wing trim lines.
      ctx.strokeStyle = `rgba(${type.accentRgb}, 0.52)`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-9, -9.5);
      ctx.moveTo(9, 0);
      ctx.lineTo(-9, 9.5);
      ctx.stroke();

      // Pulsing central optic eye.
      ctx.beginPath();
      ctx.arc(3, 0, 4.2 + pulse * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${type.accentRgb}, 0.9)`;
      ctx.shadowColor = type.accent;
      ctx.shadowBlur = 10;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(4.4, 0, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#fffbeb';
      ctx.fill();
    },

    drawSentinel(ctx, enemy, type, pulse) {
      // Rotating outer hex shield segments.
      ctx.save();
      ctx.rotate(enemy.animTime * 0.85);
      ctx.strokeStyle = `rgba(${type.accentRgb}, ${(0.34 + pulse * 0.16).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 6; i += 1) {
        const a0 = i * (Math.PI / 3) + 0.12;
        ctx.beginPath();
        ctx.arc(0, 0, 26.5, a0, a0 + 0.55);
        ctx.stroke();
      }
      ctx.restore();

      // Heavy hexagonal armored body.
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = i * (Math.PI / 3);
        const px = Math.cos(angle) * 20.5;
        const py = Math.sin(angle) * 20.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(-20, -14, 20, 14);
      grad.addColorStop(0, type.hullBottom);
      grad.addColorStop(0.55, type.hullTop);
      grad.addColorStop(1, '#582236');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = enemy.hitFlash > 0.2 ? '#ffffff' : type.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Twin forward armored shield plates facing the player (+X).
      const plateShift = Math.sin(enemy.animTime * 2.4) * 1.1;
      const drawShieldPlate = (dir) => {
        ctx.save();
        ctx.translate(plateShift, dir * 1.2);
        ctx.beginPath();
        ctx.moveTo(11, dir * 5.5);
        ctx.lineTo(22.5, dir * 3.5);
        ctx.lineTo(21, dir * 13);
        ctx.lineTo(10, dir * 15);
        ctx.closePath();
        ctx.fillStyle = '#28111b';
        ctx.fill();
        ctx.strokeStyle = `rgba(${type.accentRgb}, 0.82)`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      };
      drawShieldPlate(-1);
      drawShieldPlate(1);

      // Glowing reactor core & forward sensor slit.
      const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, 10.5);
      coreGlow.addColorStop(0, 'rgba(255, 241, 242, 0.96)');
      coreGlow.addColorStop(0.45, `rgba(${type.accentRgb}, ${(0.72 + pulse * 0.25).toFixed(3)})`);
      coreGlow.addColorStop(1, `rgba(${type.accentRgb}, 0)`);
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = type.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(15, 0);
      ctx.lineTo(6, 3);
      ctx.stroke();
    },

    drawStriker(ctx, enemy, type, pulse) {
      const isWindup = enemy.aiState === 'windup';
      const isDash = enemy.aiState === 'dash';
      const jawFlare = isWindup ? 3.2 : isDash ? -1.4 : Math.sin(enemy.animTime * 4) * 1.1;

      // Dash windup telegraph ring.
      if (isWindup) {
        const windupPulse = 0.5 + 0.5 * Math.sin(enemy.animTime * 28);
        ctx.strokeStyle = `rgba(${type.accentRgb}, ${(0.45 + windupPulse * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 24 + windupPulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rear spike plume.
      const jetLen = (isDash ? 24 : 11) * (0.85 + 0.2 * Math.sin(enemy.animTime * 30));
      const jetGrad = ctx.createLinearGradient(-16, 0, -16 - jetLen, 0);
      jetGrad.addColorStop(0, '#faf5ff');
      jetGrad.addColorStop(0.4, `rgba(${type.accentRgb}, 0.9)`);
      jetGrad.addColorStop(1, `rgba(${type.accentRgb}, 0)`);
      ctx.fillStyle = jetGrad;
      ctx.beginPath();
      ctx.moveTo(-14, -4.5);
      ctx.lineTo(-14, 4.5);
      ctx.lineTo(-14 - jetLen, 0);
      ctx.closePath();
      ctx.fill();

      // Elongated twin forward prong jaws.
      const drawProng = (dir) => {
        ctx.beginPath();
        ctx.moveTo(0, dir * (5.5 + jawFlare * 0.35));
        ctx.lineTo(22, dir * (4.5 + jawFlare));
        ctx.lineTo(13, dir * (10.5 + jawFlare * 0.6));
        ctx.lineTo(-7, dir * 13.5);
        ctx.lineTo(-13, dir * 6.5);
        ctx.closePath();
        ctx.fillStyle = type.hullTop;
        ctx.fill();
        ctx.strokeStyle = enemy.hitFlash > 0.2 ? '#ffffff' : type.accent;
        ctx.lineWidth = 1.35;
        ctx.stroke();
      };
      drawProng(-1);
      drawProng(1);

      // Sharp diamond spine hull.
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-2, -10.5);
      ctx.lineTo(-17, 0);
      ctx.lineTo(-2, 10.5);
      ctx.closePath();

      const grad = ctx.createLinearGradient(-17, 0, 15, 0);
      grad.addColorStop(0, type.hullBottom);
      grad.addColorStop(0.6, type.hullTop);
      grad.addColorStop(1, '#581c87');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = enemy.hitFlash > 0.2 ? '#ffffff' : type.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Electric energy spine slit.
      ctx.strokeStyle = isDash ? '#faf5ff' : `rgba(233, 213, 255, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = isDash ? 2.4 : 1.7;
      ctx.shadowColor = type.accent;
      ctx.shadowBlur = isWindup || isDash ? 14 : 8;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
    },

    drawHealthBar(ctx, enemy) {
      const ratio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHp));
      const barWidth = Math.max(38, enemy.radius * 2.15);
      const barHeight = 5;
      const x = enemy.x - barWidth * 0.5;
      const y = enemy.y - enemy.radius - 17;

      // Crisp HP numeric readout above the bar.
      ctx.save();
      ctx.font = '600 9px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = `rgba(241, 245, 249, ${(0.88 * enemy.spawnProgress).toFixed(3)})`;
      ctx.fillText(`${Math.ceil(enemy.hp)}/${enemy.maxHp}`, enemy.x, y - 3);

      // Bar container.
      ctx.globalAlpha = enemy.spawnProgress;
      ctx.fillStyle = 'rgba(4, 8, 18, 0.85)';
      ctx.beginPath();
      ctx.roundRect(x - 1, y - 1, barWidth + 2, barHeight + 2, 3.5);
      ctx.fill();

      ctx.strokeStyle = `rgba(${enemy.accentRgb}, 0.45)`;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // Dynamic color shift when health drops low.
      let fillColor = enemy.accent;
      if (ratio <= 0.35) fillColor = '#ef4444';
      else if (ratio <= 0.65 && enemy.typeId === 'sentinel') fillColor = '#f59e0b';

      if (ratio > 0) {
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth * ratio, barHeight, 2.5);
        ctx.fill();
      }
      ctx.restore();
    },

    render(ctx, state) {
      if (state.view !== 'arena' || !state.enemies.length) return;

      // Subtle target lock-on reticle on the nearest enemy when player has stored energy to release.
      if (state.combatStatus === 'playing' && state.player.storedEnergy > 0 && state.enemies.length > 0) {
        const nearest = PlayerSystem.findNearestEnemy(state, state.player.x, state.player.y);
        if (nearest) {
          const isFull = state.player.storedEnergy >= state.player.maxEnergy;
          const lockR = nearest.radius + 10 + Math.sin(state.ambientTime * 6) * 2;
          ctx.save();
          ctx.translate(nearest.x, nearest.y);
          ctx.rotate(state.ambientTime * 1.1);
          ctx.strokeStyle = isFull ? 'rgba(253, 224, 71, 0.78)' : 'rgba(45, 212, 191, 0.68)';
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 4; i += 1) {
            const a = i * (Math.PI * 0.5);
            ctx.beginPath();
            ctx.arc(0, 0, lockR, a + 0.28, a + 0.78);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      for (let i = 0; i < state.enemies.length; i += 1) {
        const enemy = state.enemies[i];
        const type = ENEMY_TYPES[enemy.typeId] || ENEMY_TYPES.drone;
        const baseScale = type.radius > 0 ? enemy.radius / type.radius : 1;
        const spawnScale = 0.45 + 0.55 * enemy.spawnProgress;
        const pulse = 0.5 + 0.5 * Math.sin(enemy.animTime * 4.2);
        const bobY = state.reducedMotion ? 0 : Math.sin(enemy.animTime * 2.8) * 2.1;

        // Materialization ring during spawn-in.
        if (enemy.spawnProgress < 1) {
          ctx.save();
          const ringR = enemy.radius * (2.2 - enemy.spawnProgress * 1.1);
          ctx.strokeStyle = `rgba(${type.accentRgb}, ${((1 - enemy.spawnProgress) * 0.7).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Ground shadow.
        ctx.save();
        ctx.translate(enemy.x, enemy.y + enemy.radius * 0.85);
        ctx.scale(spawnScale, 0.34 * spawnScale);
        const shadow = ctx.createRadialGradient(0, 0, 2, 0, 0, enemy.radius * 1.1);
        shadow.addColorStop(0, `rgba(${type.accentRgb}, ${(0.24 * enemy.spawnProgress).toFixed(3)})`);
        shadow.addColorStop(1, 'rgba(2, 6, 16, 0)');
        ctx.fillStyle = shadow;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Enemy chassis facing the player.
        ctx.save();
        ctx.globalAlpha = enemy.spawnProgress;
        ctx.translate(enemy.x, enemy.y + bobY);
        ctx.rotate(enemy.angle);
        ctx.scale(baseScale * spawnScale, baseScale * spawnScale);

        if (enemy.typeId === 'sentinel') {
          this.drawSentinel(ctx, enemy, type, pulse);
        } else if (enemy.typeId === 'striker') {
          this.drawStriker(ctx, enemy, type, pulse);
        } else {
          this.drawDrone(ctx, enemy, type, pulse);
        }

        // Muzzle charge telegraph orb right before firing.
        if (enemy.muzzleCharge > 0.05) {
          const chargeR = 3 + enemy.muzzleCharge * 6.5;
          const mx = type.muzzleOffset;
          const chargeGrad = ctx.createRadialGradient(mx, 0, 0.5, mx, 0, chargeR * 1.9);
          chargeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          chargeGrad.addColorStop(0.45, `rgba(${type.accentRgb}, ${(enemy.muzzleCharge * 0.9).toFixed(3)})`);
          chargeGrad.addColorStop(1, `rgba(${type.accentRgb}, 0)`);
          ctx.fillStyle = chargeGrad;
          ctx.beginPath();
          ctx.arc(mx, 0, chargeR * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Non-rotating health bar & numeric value.
        this.drawHealthBar(ctx, enemy);

        // Optional hitbox debug overlay.
        if (state.player.debugHitbox) {
          ctx.save();
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.88)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    },
  };

  /**
   * VfxSystem module: manages lightweight spark bursts, expanding shockwave rings,
   * muzzle flashes, wall ricochet ripples, and subtle micro-screen-shake.
   */
  const VfxSystem = {
    clear(state) {
      state.vfx.particles.length = 0;
      state.vfx.rings.length = 0;
      state.vfx.texts.length = 0;
      state.vfx.shards.length = 0;
      state.vfx.flashes.length = 0;
      state.vfx.shakeIntensity = 0;
      state.vfx.shakeX = 0;
      state.vfx.shakeY = 0;
      state.vfx.shakeAngle = 0;
      state.damageVignette = 0;
      state.hitStopTimer = 0;
    },

    spawnFlash(state, x, y, radius, rgb, duration = 0.18) {
      if (state.vfx.flashes.length >= CONFIG.vfx.maxFlashes) {
        state.vfx.flashes.shift();
      }
      state.vfx.flashes.push({ x, y, radius, rgb, age: 0, duration });
    },

    energyRelease(state, originX, originY, muzzleX, muzzleY, angle, rgb, overcharged) {
      this.spawnFlash(state, muzzleX, muzzleY, overcharged ? 42 : 28, rgb, 0.18);
      this.spawnRing(state, originX, originY, 18, overcharged ? 68 : 52, rgb, 0.28, overcharged ? 3 : 2.2);
      this.spawnRing(state, muzzleX, muzzleY, 4, overcharged ? 32 : 22, '255, 255, 255', 0.18, 2);
      this.spawnBurst(state, muzzleX, muzzleY, rgb, overcharged ? 14 : 9, 95, 260, angle, 0.85, 0.3);
      this.spawnBurst(state, muzzleX, muzzleY, '255, 255, 255', 5, 70, 180, angle, 0.55, 0.2);
      this.addShake(state, overcharged ? 4.4 : 2.2);
    },

    /**
     * Dramatic shattering destruction animation for defeated enemies and player core failure.
     */
    entityDestruction(state, x, y, rgb, radius, isPlayer) {
      const shardCount = isPlayer ? 14 : 9;
      for (let i = 0; i < shardCount; i += 1) {
        const angle = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const speed = 110 + Math.random() * 190;
        state.vfx.shards.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 14,
          size: radius * (0.28 + Math.random() * 0.24),
          age: 0,
          life: 0.48 + Math.random() * 0.28,
          rgb: i % 4 === 0 ? '255, 255, 255' : rgb,
        });
      }

      this.spawnFlash(state, x, y, radius * (isPlayer ? 4.2 : 3.2), rgb, 0.26);
      this.spawnRing(state, x, y, radius * 0.4, radius * 3.8, rgb, 0.48, 3.6);
      this.spawnRing(state, x, y, radius * 0.25, radius * 2.6, '255, 255, 255', 0.28, 2.5);
      this.spawnBurst(state, x, y, rgb, isPlayer ? 32 : 24, 95, 340, 0, Math.PI * 2, 0.62);
      this.spawnBurst(state, x, y, '255, 255, 255', isPlayer ? 12 : 8, 70, 220, 0, Math.PI * 2, 0.3);
      this.addShake(state, isPlayer ? 10 : 7.5);
      if (!state.reducedMotion) {
        state.hitStopTimer = isPlayer ? 0.065 : 0.032;
      }
    },

    spawnText(state, x, y, text, color = '#67e8f9') {
      state.vfx.texts.push({
        x,
        y,
        text,
        color,
        age: 0,
        duration: 0.72,
      });
    },

    projectileAbsorbed(state, impactX, impactY, targetX, targetY, rgb, energyGain) {
      // Bright expanding energy rings at the shield intercept point.
      this.spawnRing(state, impactX, impactY, 4, 28, rgb, 0.24, 2.2);
      this.spawnRing(state, targetX, targetY, 10, 48, '45, 212, 191', 0.3, 1.8);

      // Inward energy sparks siphoning from the intercept point straight into the player core.
      const particles = state.vfx.particles;
      for (let i = 0; i < 10; i += 1) {
        if (particles.length >= CONFIG.vfx.maxParticles) {
          particles.shift();
        }
        const jitterX = (Math.random() - 0.5) * 14;
        const jitterY = (Math.random() - 0.5) * 14;
        const sx = impactX + jitterX;
        const sy = impactY + jitterY;
        const dx = targetX - sx;
        const dy = targetY - sy;
        const speed = 2.8 + Math.random() * 1.9;
        particles.push({
          x: sx,
          y: sy,
          vx: dx * speed,
          vy: dy * speed,
          size: 2 + Math.random() * 2.2,
          age: 0,
          life: 0.26 + Math.random() * 0.14,
          rgb: i % 3 === 0 ? '240, 249, 255' : rgb,
        });
      }

      // Outer sparkle scatter right on the shield surface.
      this.spawnBurst(state, impactX, impactY, rgb, 6, 45, 135, 0, Math.PI * 2, 0.28);
      const label = energyGain === 'MAX' ? 'MAX CAP' : `+${energyGain} EN`;
      this.spawnText(state, impactX, impactY - 12, label, energyGain === 'MAX' ? '#fde047' : '#5eead4');
    },

    addShake(state, amount) {
      if (state.reducedMotion) return;
      state.vfx.shakeIntensity = Math.min(9, Math.max(state.vfx.shakeIntensity, amount));
    },

    spawnRing(state, x, y, startRadius, endRadius, rgb, duration = 0.28, lineWidth = 2) {
      if (state.vfx.rings.length >= CONFIG.vfx.maxRings) {
        state.vfx.rings.shift();
      }
      state.vfx.rings.push({
        x,
        y,
        startRadius,
        endRadius,
        rgb,
        age: 0,
        duration,
        lineWidth,
      });
    },

    spawnBurst(state, x, y, rgb, count, speedMin, speedMax, dirAngle = 0, spread = Math.PI * 2, lifeMax = 0.36) {
      const particles = state.vfx.particles;
      for (let i = 0; i < count; i += 1) {
        if (particles.length >= CONFIG.vfx.maxParticles) {
          particles.shift();
        }
        const angle = dirAngle + (Math.random() - 0.5) * spread;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const life = 0.16 + Math.random() * (lifeMax - 0.16);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.5 + Math.random() * 2.4,
          age: 0,
          life,
          rgb,
        });
      }
    },

    muzzleFlash(state, x, y, angle, rgb) {
      this.spawnRing(state, x, y, 2, 16, rgb, 0.16, 1.8);
      this.spawnBurst(state, x, y, rgb, 5, 65, 165, angle, 0.9, 0.22);
    },

    wallImpact(state, x, y, normalX, normalY, rgb, bounced) {
      const normalAngle = Math.atan2(normalY, normalX);
      this.spawnRing(state, x, y, 2, bounced ? 20 : 14, rgb, 0.22, bounced ? 1.8 : 1.4);
      this.spawnBurst(state, x, y, rgb, bounced ? 7 : 6, 55, 175, normalAngle, Math.PI * 0.85, 0.3);
    },

    playerHit(state, x, y, rgb) {
      this.spawnRing(state, x, y, 6, 36, rgb, 0.3, 2.4);
      this.spawnRing(state, x, y, 3, 22, '248, 250, 252', 0.18, 1.6);
      this.spawnBurst(state, x, y, rgb, 12, 95, 260, 0, Math.PI * 2, 0.42);
      this.spawnBurst(state, x, y, '240, 249, 255', 5, 60, 180, 0, Math.PI * 2, 0.25);
      this.addShake(state, CONFIG.vfx.playerHitShake);
    },

    energyExplosion(state, x, y, rgb, damage, defeated, overcharged) {
      const scale = defeated ? 1.48 : overcharged ? 1.24 : 1;

      this.spawnFlash(state, x, y, 42 * scale, rgb, 0.2);
      // Multi-layered glowing explosion shockwaves.
      this.spawnRing(state, x, y, 6, 48 * scale, rgb, 0.38, 3.4);
      this.spawnRing(state, x, y, 3, 30 * scale, '255, 255, 255', 0.22, 2.4);
      if (defeated) {
        this.spawnRing(state, x, y, 10, 72, '253, 224, 71', 0.48, 2.8);
      }

      // Dense radiant spark & ember burst.
      this.spawnBurst(state, x, y, rgb, Math.round(20 * scale), 95, 340 * scale, 0, Math.PI * 2, 0.52);
      this.spawnBurst(state, x, y, '255, 255, 255', Math.round(9 * scale), 70, 225, 0, Math.PI * 2, 0.3);

      const label = defeated ? `-${damage} KO` : `-${damage}`;
      this.spawnText(state, x, y - 18, label, defeated ? '#fde047' : '#ffffff');
      this.addShake(state, defeated ? 7.5 : overcharged ? 5.6 : 4.2);
    },

    update(state, dt) {
      const { particles, rings, texts } = state.vfx;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }

      for (let i = rings.length - 1; i >= 0; i -= 1) {
        const r = rings[i];
        r.age += dt;
        if (r.age >= r.duration) {
          rings.splice(i, 1);
        }
      }

      for (let i = texts.length - 1; i >= 0; i -= 1) {
        const txt = texts[i];
        txt.age += dt;
        if (txt.age >= txt.duration) {
          texts.splice(i, 1);
          continue;
        }
        txt.y -= 42 * dt;
      }

      const shards = state.vfx.shards;
      for (let i = shards.length - 1; i >= 0; i -= 1) {
        const sh = shards[i];
        sh.age += dt;
        if (sh.age >= sh.life) {
          shards.splice(i, 1);
          continue;
        }
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.vx *= 0.94;
        sh.vy *= 0.94;
        sh.angle += sh.spin * dt;
      }

      const flashes = state.vfx.flashes;
      for (let i = flashes.length - 1; i >= 0; i -= 1) {
        const fl = flashes[i];
        fl.age += dt;
        if (fl.age >= fl.duration) {
          flashes.splice(i, 1);
        }
      }

      state.damageVignette = Math.max(0, state.damageVignette - 2.4 * dt);
      state.transitionFlash = Math.max(0, state.transitionFlash - 2.2 * dt);

      if (state.vfx.shakeIntensity > 0.05) {
        const s = state.vfx.shakeIntensity;
        state.vfx.shakeX = (Math.random() - 0.5) * 2 * s;
        state.vfx.shakeY = (Math.random() - 0.5) * 2 * s;
        state.vfx.shakeAngle = (Math.random() - 0.5) * 0.0022 * s;
        state.vfx.shakeIntensity = Math.max(0, s - CONFIG.vfx.shakeDecay * dt);
      } else {
        state.vfx.shakeIntensity = 0;
        state.vfx.shakeX = 0;
        state.vfx.shakeY = 0;
        state.vfx.shakeAngle = 0;
      }
    },
  };

  /**
   * VfxRenderer module: high-FPS additive ('lighter') flashes, shockwave rings,
   * velocity-streaked energy sparks, shattering shards, and floating popups.
   */
  const VfxRenderer = {
    render(ctx, state) {
      const { particles, rings, texts, shards, flashes } = state.vfx;
      if (!particles.length && !rings.length && !texts.length && !shards.length && !flashes.length) return;

      // 1. Additive neon glow pass (zero shadowBlur overhead!).
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < flashes.length; i += 1) {
        const fl = flashes[i];
        const t = fl.age / fl.duration;
        const alpha = (1 - t) * (1 - t);
        const rad = fl.radius * (0.65 + 0.55 * t);
        const grad = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, rad);
        grad.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(${fl.rgb}, ${(alpha * 0.65).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${fl.rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < rings.length; i += 1) {
        const r = rings[i];
        const t = r.age / r.duration;
        const eased = 1 - (1 - t) * (1 - t);
        const radius = r.startRadius + (r.endRadius - r.startRadius) * eased;
        const alpha = 1 - t;

        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${r.rgb}, ${(alpha * 0.88).toFixed(3)})`;
        ctx.lineWidth = r.lineWidth * (0.35 + 0.65 * alpha);
        ctx.stroke();
      }

      // Velocity-streaked spark lines for kinetic impact feel.
      ctx.lineCap = 'round';
      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        const alpha = 1 - p.age / p.life;
        const speed = Math.hypot(p.vx, p.vy);
        ctx.strokeStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = p.size * (0.45 + 0.55 * alpha);

        if (speed > 28) {
          const tail = Math.min(0.045, 16 / speed);
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * tail, p.y - p.vy * tail);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${p.rgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * alpha), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. Crisp shattering armor shards.
      if (shards.length) {
        ctx.save();
        for (let i = 0; i < shards.length; i += 1) {
          const sh = shards[i];
          const alpha = 1 - sh.age / sh.life;
          ctx.save();
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.angle);
          ctx.fillStyle = `rgb(${sh.rgb})`;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(sh.size, 0);
          ctx.lineTo(-sh.size * 0.7, -sh.size * 0.55);
          ctx.lineTo(-sh.size * 0.35, sh.size * 0.65);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Readable floating combat/energy text popups.
      if (texts.length) {
        ctx.save();
        ctx.font = '800 11px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < texts.length; i += 1) {
          const txt = texts[i];
          const alpha = 1 - txt.age / txt.duration;
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = 'rgba(4, 9, 20, 0.85)';
          ctx.fillText(txt.text, txt.x + 1, txt.y + 1);
          ctx.fillStyle = txt.color;
          ctx.fillText(txt.text, txt.x, txt.y);
        }
        ctx.restore();
      }
    },
  };

  /**
   * ProjectileSystem module: spawns enemy energy bullets aimed at the player with subtle
   * predictive leading, checks swept player collision, keeps every projectile strictly
   * inside the chamfered arena, and handles ricochets and impact visual effects.
   */
  const ProjectileSystem = {
    clear(state) {
      state.projectiles.length = 0;
    },

    spawn(state, options) {
      if (state.projectiles.length >= CONFIG.projectiles.maxActive) {
        state.projectiles.shift();
      }

      const speed = options.speed;
      const angle = options.angle;
      const radius = options.radius || 5;

      const proj = {
        id: state.nextProjectileId,
        faction: options.faction || 'enemy',
        ownerId: options.ownerId ?? null,
        style: options.style || 'bolt',
        x: options.x,
        y: options.y,
        prevX: options.x,
        prevY: options.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        speed,
        angle,
        radius,
        accent: options.accent || '#38bdf8',
        accentRgb: options.accentRgb || '56, 189, 248',
        energyValue: options.energyValue ?? 10,
        damage: options.damage ?? 0,
        overcharged: Boolean(options.overcharged),
        targetId: options.targetId ?? null,
        homingRate: options.homingRate ?? 0,
        age: 0,
        maxLifetime: options.maxLifetime || CONFIG.projectiles.maxLifetime,
        bouncesLeft: options.bouncesLeft ?? 0,
        trail: [{ x: options.x, y: options.y }],
      };

      state.nextProjectileId += 1;
      Collision.resolveCircleArena(proj, state.arena);
      state.projectiles.push(proj);
      return proj;
    },

    fireFromEnemy(state, enemy, type) {
      const { player, selectedLevel } = state;
      const levelBoost = 1 + Math.max(0, selectedLevel.id - 1) * CONFIG.projectiles.speedScalePerLevel;
      const speedMult = selectedLevel.projectileSpeedMult ?? 1;
      const damageMult = selectedLevel.projectileDamageMult ?? 1;
      const leadMult = selectedLevel.leadFactorMult ?? 1;
      const speed = type.projectileSpeed * levelBoost * speedMult;
      const damage = Math.max(
        4,
        Math.round(
          type.projectileDamage *
            (1 + Math.max(0, selectedLevel.id - 1) * CONFIG.projectiles.damageScalePerLevel) *
            damageMult
        )
      );
      const energyValue = selectedLevel.trainingEnergyValue ?? type.energyValue;

      // Predict a modest fraction of player motion for realistic dynamic aiming.
      const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
      const travelTime = Math.min(0.65, dist / speed);
      const aimX = player.x + player.vx * travelTime * type.leadFactor * leadMult;
      const aimY = player.y + player.vy * travelTime * type.leadFactor * leadMult;
      const baseAngle = Math.atan2(aimY - enemy.y, aimX - enemy.x);

      const scale = type.radius > 0 ? enemy.radius / type.radius : 1;
      const muzzleDist = type.muzzleOffset * scale;
      const muzzleX = enemy.x + Math.cos(baseAngle) * muzzleDist;
      const muzzleY = enemy.y + Math.sin(baseAngle) * muzzleDist;

      VfxSystem.muzzleFlash(state, muzzleX, muzzleY, baseAngle, type.accentRgb);
      AudioEngine.playShoot(type.projectileStyle);

      // Increment enemy shot counter to cycle through varied attack patterns on harder levels.
      const patternIndex = enemy.shotCount || 0;
      enemy.shotCount = patternIndex + 1;
      const useMultiPatterns = Boolean(selectedLevel.multiPatterns);

      const spawnVolley = (offsets, speedFactor = 1, bounces = type.projectileBounces) => {
        for (let i = 0; i < offsets.length; i += 1) {
          this.spawn(state, {
            ownerId: enemy.id,
            style: type.projectileStyle,
            x: muzzleX,
            y: muzzleY,
            angle: baseAngle + offsets[i],
            speed: speed * speedFactor,
            radius: selectedLevel.tutorial ? type.projectileRadius + 2 : type.projectileRadius,
            accent: type.accent,
            accentRgb: type.accentRgb,
            bouncesLeft: bounces,
            energyValue,
            damage,
          });
        }
      };

      if (type.id === 'sentinel') {
        if (useMultiPatterns && patternIndex % 2 === 1) {
          // Sentinel Pattern B: 3-orb crescent fan with ricochet.
          spawnVolley([-0.34, 0, 0.34], 1.0, type.projectileBounces);
        } else if (type.projectileSpread > 0) {
          // Sentinel Pattern A: twin angled heavy plasma orbs.
          spawnVolley([-type.projectileSpread * 0.5, type.projectileSpread * 0.5], 1.0, type.projectileBounces);
        } else {
          spawnVolley([0]);
        }
        return;
      }

      if (type.id === 'drone' && useMultiPatterns && patternIndex % 2 === 1) {
        // Drone Pattern B: twin diagonal spread volley.
        spawnVolley([-0.16, 0.16], 0.96, type.projectileBounces);
        return;
      }

      if (type.id === 'striker' && useMultiPatterns && patternIndex % 2 === 1) {
        // Striker Pattern B: tight dual-lance pincer burst.
        spawnVolley([-0.085, 0.085], 1.04, type.projectileBounces);
        return;
      }

      // Default aimed shot pattern.
      spawnVolley([0]);
    },

    syncToResize(state, prevArena) {
      if (!state.projectiles.length) return;
      const { arena } = state;

      for (let i = 0; i < state.projectiles.length; i += 1) {
        const p = state.projectiles[i];
        if (prevArena && prevArena.width > 0 && prevArena.height > 0) {
          const relX = (p.x - prevArena.x) / prevArena.width;
          const relY = (p.y - prevArena.y) / prevArena.height;
          p.x = arena.x + Math.min(Math.max(relX, 0), 1) * arena.width;
          p.y = arena.y + Math.min(Math.max(relY, 0), 1) * arena.height;
          p.prevX = p.x;
          p.prevY = p.y;
          p.trail.length = 0;
          p.trail.push({ x: p.x, y: p.y });
        }
        Collision.resolveCircleArena(p, arena);
      }
    },

    update(state, dt) {
      if (state.view !== 'arena' || !state.projectiles.length || state.combatStatus !== 'playing') return;

      const { projectiles, player, arena } = state;
      const trailCap = state.reducedMotion ? 3 : CONFIG.projectiles.trailLength;

      for (let i = projectiles.length - 1; i >= 0; i -= 1) {
        const p = projectiles[i];
        p.age += dt;
        if (p.age >= p.maxLifetime) {
          VfxSystem.spawnRing(state, p.x, p.y, 2, p.radius * 2.2, p.accentRgb, 0.2, 1.4);
          projectiles.splice(i, 1);
          continue;
        }

        // Preserve velocity before arena clamping so bounce reflection uses exact incident vector.
        const preVx = p.vx;
        const preVy = p.vy;
        p.prevX = p.x;
        p.prevY = p.y;

        // Gentle smart homing for player-released energy projectiles toward nearby enemies.
        if (p.faction === 'player' && p.homingRate > 0 && state.enemies.length > 0) {
          let target = p.targetId !== null ? state.enemies.find((e) => e.id === p.targetId) : null;
          if (!target) {
            target = PlayerSystem.findNearestEnemy(state, p.x, p.y);
            p.targetId = target ? target.id : null;
          }
          if (target) {
            const desiredAngle = Math.atan2(target.y - p.y, target.x - p.x);
            p.angle = lerpAngle(p.angle, desiredAngle, p.homingRate * dt);
            p.vx = Math.cos(p.angle) * p.speed;
            p.vy = Math.sin(p.angle) * p.speed;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Player-released projectiles target enemies only and trigger glowing explosions on impact.
        if (p.faction === 'player') {
          let hitEnemy = null;
          let hitPointX = p.x;
          let hitPointY = p.y;

          for (let j = 0; j < state.enemies.length; j += 1) {
            const enemy = state.enemies[j];
            const test = Collision.segmentIntersectsCircle(
              p.prevX,
              p.prevY,
              p.x,
              p.y,
              enemy.x,
              enemy.y,
              enemy.radius + p.radius
            );
            if (test.hit) {
              hitEnemy = enemy;
              hitPointX = test.pointX;
              hitPointY = test.pointY;
              break;
            }
          }

          if (hitEnemy) {
            const dmgResult = EnemySystem.damageEnemy(state, hitEnemy.id, p.damage);
            VfxSystem.energyExplosion(
              state,
              hitPointX,
              hitPointY,
              p.accentRgb,
              p.damage,
              Boolean(dmgResult && dmgResult.defeated),
              p.overcharged
            );
            projectiles.splice(i, 1);
            continue;
          }
        } else {
          // 1a. Absorption Shield check (ONLY allowed while SPACE shield is active).
          if (player.shieldActive) {
            const shieldHit = Collision.segmentIntersectsCircle(
              p.prevX,
              p.prevY,
              p.x,
              p.y,
              player.x,
              player.y,
              player.shieldRadius + p.radius
            );

            if (shieldHit.hit) {
              PlayerSystem.absorbProjectile(state, p, shieldHit.pointX, shieldHit.pointY);
              projectiles.splice(i, 1);
              continue;
            }
          }

          // 1b. Direct player hitbox collision (when shield is inactive and player is alive).
          if (player.alive) {
            const hitTest = Collision.segmentIntersectsCircle(
              p.prevX,
              p.prevY,
              p.x,
              p.y,
              player.x,
              player.y,
              player.radius + p.radius
            );

            if (hitTest.hit) {
              PlayerSystem.applyDamage(state, p.damage || 12, hitTest.pointX, hitTest.pointY, p);
              projectiles.splice(i, 1);
              continue;
            }
          }
        }

        // 2a. Moving arena geometry collision (platforms, shifting walls & rotating obstacles).
        // Sub-sample along segment (prev -> curr) so fast projectiles never tunnel through thin walls.
        if (state.obstacles.length > 0) {
          let obsHit = null;
          let hitObs = null;
          const segLen = Math.hypot(p.x - p.prevX, p.y - p.prevY);
          const steps = Math.max(1, Math.min(8, Math.ceil(segLen / Math.max(3, p.radius * 0.8))));

          for (let s = 1; s <= steps && !obsHit; s += 1) {
            const frac = s / steps;
            const sx = p.prevX + (p.x - p.prevX) * frac;
            const sy = p.prevY + (p.y - p.prevY) * frac;

            for (let k = 0; k < state.obstacles.length; k += 1) {
              const obs = state.obstacles[k];
              const res = Collision.circleHitsObstacle(sx, sy, p.radius, obs);
              if (res.hit) {
                obsHit = res;
                hitObs = obs;
                p.x = sx;
                p.y = sy;
                break;
              }
            }
          }

          if (obsHit && hitObs) {
            hitObs.hitFlash = 1;
            const nx = obsHit.normalX;
            const ny = obsHit.normalY;
            if (p.bouncesLeft > 0) {
              p.bouncesLeft -= 1;
              const dot = preVx * nx + preVy * ny;
              p.vx = preVx - 2 * dot * nx;
              p.vy = preVy - 2 * dot * ny;
              p.angle = Math.atan2(p.vy, p.vx);
              p.x += nx * (p.radius + 2);
              p.y += ny * (p.radius + 2);
              VfxSystem.wallImpact(state, obsHit.pointX, obsHit.pointY, nx, ny, p.accentRgb, true);
            } else {
              VfxSystem.wallImpact(state, obsHit.pointX, obsHit.pointY, nx, ny, p.accentRgb, false);
              projectiles.splice(i, 1);
              continue;
            }
          }
        }

        // 2b. Exact chamfered arena containment (straight walls + 45-degree corner planes).
        const wallHit = Collision.resolveCircleArena(p, arena);
        if (wallHit.collided) {
          if (p.bouncesLeft > 0) {
            p.bouncesLeft -= 1;
            const nx = wallHit.normalX;
            const ny = wallHit.normalY;
            const dot = preVx * nx + preVy * ny;
            p.vx = preVx - 2 * dot * nx;
            p.vy = preVy - 2 * dot * ny;
            p.angle = Math.atan2(p.vy, p.vx);
            VfxSystem.wallImpact(state, wallHit.pointX, wallHit.pointY, nx, ny, p.accentRgb, true);
          } else {
            VfxSystem.wallImpact(state, wallHit.pointX, wallHit.pointY, wallHit.normalX, wallHit.normalY, p.accentRgb, false);
            projectiles.splice(i, 1);
            continue;
          }
        }

        // Record trail node using pooled object reuse (zero steady-state GC allocation).
        if (p.trail.length >= trailCap) {
          const reused = p.trail.shift();
          reused.x = p.x;
          reused.y = p.y;
          p.trail.push(reused);
        } else {
          p.trail.push({ x: p.x, y: p.y });
        }
        if (p.faction === 'player' && !state.reducedMotion && Math.random() < 0.45) {
          VfxSystem.spawnBurst(state, p.x, p.y, p.accentRgb, 1, 16, 48, p.angle + Math.PI, 0.9, 0.22);
        }
      }
    },
  };

  /**
   * ProjectileRenderer module: renders glowing trails, plasma orbs, energy bolts, and lance streaks.
   */
  const ProjectileRenderer = {
    render(ctx, state) {
      if (state.view !== 'arena' || !state.projectiles.length) return;

      for (let i = 0; i < state.projectiles.length; i += 1) {
        const p = state.projectiles[i];

        // Dual-layer additive motion trail (soft neon ribbon + hot white inner streak).
        if (p.trail.length > 1) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          for (let j = 1; j < p.trail.length; j += 1) {
            const t = j / p.trail.length;
            const a = p.trail[j - 1];
            const b = p.trail[j];
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(${p.accentRgb}, ${(t * 0.52).toFixed(3)})`;
            ctx.lineWidth = p.radius * (0.65 + t * 1.25);
            ctx.stroke();

            if (t > 0.35) {
              ctx.strokeStyle = `rgba(255, 255, 255, ${((t - 0.35) * 0.55).toFixed(3)})`;
              ctx.lineWidth = p.radius * (t * 0.42);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        // Outer neon aura glow.
        const haloR = p.radius * (p.style === 'orb' ? 2.65 : 2.35);
        const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, haloR);
        halo.addColorStop(0, `rgba(${p.accentRgb}, 0.85)`);
        halo.addColorStop(0.45, `rgba(${p.accentRgb}, 0.28)`);
        halo.addColorStop(1, `rgba(${p.accentRgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();

        if (p.style === 'release') {
          // Player-released stored energy blast with glowing outer flare and spinning energy arc.
          ctx.save();
          ctx.rotate(state.ambientTime * 8);
          ctx.strokeStyle = p.overcharged ? 'rgba(253, 224, 71, 0.92)' : 'rgba(224, 242, 254, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.45, 0.2, Math.PI * 0.95);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.45, Math.PI + 0.2, Math.PI * 1.95);
          ctx.stroke();
          ctx.restore();

          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.56, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.style === 'orb') {
          // Sentinel plasma orb with rotating highlight ring feel.
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.arc(0.8, 0, p.radius * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.style === 'lance') {
          // Striker elongated high-velocity energy lance.
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.moveTo(p.radius * 2.5, 0);
          ctx.lineTo(-p.radius * 0.6, -p.radius * 0.78);
          ctx.lineTo(-p.radius * 2.4, 0);
          ctx.lineTo(-p.radius * 0.6, p.radius * 0.78);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = '#faf5ff';
          ctx.beginPath();
          ctx.moveTo(p.radius * 1.9, 0);
          ctx.lineTo(-p.radius * 0.9, -p.radius * 0.34);
          ctx.lineTo(-p.radius * 0.9, p.radius * 0.34);
          ctx.closePath();
          ctx.fill();
        } else {
          // Drone sleek capsule energy bolt.
          ctx.fillStyle = p.accent;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.radius * 1.75, p.radius * 0.92, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.ellipse(p.radius * 0.35, 0, p.radius * 0.9, p.radius * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Optional hitbox debug ring.
        if (state.player.debugHitbox) {
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    },
  };

  /**
   * ArenaGeometrySystem module: manages dynamic Level 2 (Shifting Arena) moving platforms,
   * shifting flank walls, and rotating energy pylon obstacles with exact velocity-aware physics.
   */
  const ArenaGeometrySystem = {
    clear(state) {
      state.obstacles = [];
      state.arenaDynamicTime = 0;
    },

    buildForLevel(state) {
      this.clear(state);
      if (!state.selectedLevel.shiftingArena) return;

      state.obstacles = [
        // Horizontal moving platforms (smoothly sweeping left/right along glowing rails).
        {
          id: 'plat-upper',
          kind: 'platform',
          shape: 'rect',
          baseRx: 0.5,
          baseRy: 0.34,
          ampRx: 0.2,
          ampRy: 0,
          speed: 0.85,
          phase: 0,
          wRatio: 0.19,
          hPx: 18,
          x: 0,
          y: 0,
          w: 120,
          h: 18,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#2dd4bf',
          accentRgb: '45, 212, 191',
        },
        {
          id: 'plat-lower',
          kind: 'platform',
          shape: 'rect',
          baseRx: 0.5,
          baseRy: 0.65,
          ampRx: 0.23,
          ampRy: 0,
          speed: 0.72,
          phase: Math.PI,
          wRatio: 0.21,
          hPx: 18,
          x: 0,
          y: 0,
          w: 132,
          h: 18,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#38bdf8',
          accentRgb: '56, 189, 248',
        },
        // Shifting vertical flank walls opening and closing side lanes in alternating rhythm.
        {
          id: 'wall-left',
          kind: 'wall',
          shape: 'rect',
          baseRx: 0.19,
          baseRy: 0.5,
          ampRx: 0,
          ampRy: 0.17,
          speed: 0.95,
          phase: 0,
          wPx: 20,
          hRatio: 0.22,
          x: 0,
          y: 0,
          w: 20,
          h: 100,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#f59e0b',
          accentRgb: '245, 158, 11',
        },
        {
          id: 'wall-right',
          kind: 'wall',
          shape: 'rect',
          baseRx: 0.81,
          baseRy: 0.5,
          ampRx: 0,
          ampRy: 0.17,
          speed: 0.95,
          phase: Math.PI,
          wPx: 20,
          hRatio: 0.22,
          x: 0,
          y: 0,
          w: 20,
          h: 100,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#f59e0b',
          accentRgb: '245, 158, 11',
        },
        // Dynamic orbiting diamond pylon obstacles around the arena center.
        {
          id: 'pylon-a',
          kind: 'obstacle',
          shape: 'circle',
          orbitRadiusRatio: 0.165,
          orbitSpeed: 0.78,
          phase: 0,
          radius: 17,
          spinAngle: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#c084fc',
          accentRgb: '192, 132, 252',
        },
        {
          id: 'pylon-b',
          kind: 'obstacle',
          shape: 'circle',
          orbitRadiusRatio: 0.165,
          orbitSpeed: 0.78,
          phase: Math.PI,
          radius: 17,
          spinAngle: 0,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          hitFlash: 0,
          accent: '#c084fc',
          accentRgb: '192, 132, 252',
        },
      ];

      this.syncPositions(state, 0);
    },

    syncPositions(state, dt) {
      const { obstacles, arena } = state;
      if (!obstacles.length) return;
      const t = state.arenaDynamicTime;

      for (let i = 0; i < obstacles.length; i += 1) {
        const obs = obstacles[i];
        const prevX = obs.x;
        const prevY = obs.y;

        if (obs.shape === 'rect') {
          obs.w = obs.wPx ? Math.min(24, Math.max(14, obs.wPx)) : Math.min(210, Math.max(82, arena.width * obs.wRatio));
          obs.h = obs.hPx ? Math.min(22, Math.max(14, obs.hPx)) : Math.min(165, Math.max(66, arena.height * obs.hRatio));
          obs.x = arena.x + (obs.baseRx + Math.sin(t * obs.speed + obs.phase) * obs.ampRx) * arena.width;
          obs.y = arena.y + (obs.baseRy + Math.sin(t * obs.speed + obs.phase) * obs.ampRy) * arena.height;

          // Keep rail endpoints stored for rendering guides.
          obs.railMinX = arena.x + (obs.baseRx - obs.ampRx) * arena.width;
          obs.railMaxX = arena.x + (obs.baseRx + obs.ampRx) * arena.width;
          obs.railMinY = arena.y + (obs.baseRy - obs.ampRy) * arena.height;
          obs.railMaxY = arena.y + (obs.baseRy + obs.ampRy) * arena.height;
        } else {
          const orbitR = arena.minDimension * obs.orbitRadiusRatio;
          const angle = t * obs.orbitSpeed + obs.phase;
          obs.radius = Math.min(20, Math.max(13, Math.round(arena.minDimension * 0.032)));
          obs.orbitR = orbitR;
          obs.x = arena.centerX + Math.cos(angle) * orbitR;
          obs.y = arena.centerY + Math.sin(angle) * orbitR;
          obs.spinAngle = t * 2.2 + obs.phase;
        }

        if (dt > 1e-4) {
          obs.vx = (obs.x - prevX) / dt;
          obs.vy = (obs.y - prevY) / dt;
        } else {
          obs.vx = 0;
          obs.vy = 0;
        }

        obs.hitFlash = Math.max(0, obs.hitFlash - 4.5 * dt);
      }
    },

    update(state, dt) {
      if (!state.obstacles.length) return;
      if (!state.reducedMotion) {
        state.arenaDynamicTime += dt;
      }
      this.syncPositions(state, dt);
    },

    /**
     * Resolves an entity against every moving platform, shifting wall, and rotating obstacle.
     * Runs 2 passes so pinched contacts resolve accurately alongside outer arena walls.
     */
    resolveEntity(entity, obstacles, arena) {
      let anyHit = false;
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < obstacles.length; i += 1) {
          const obs = obstacles[i];
          if (obs.shape === 'rect') {
            const res = Collision.resolveCircleRect(entity, obs, false);
            if (res.collided) {
              anyHit = true;
              // Gently impart surface push so moving platforms carry resting entities smoothly.
              if (Math.abs(obs.vx) > 2) entity.vx += (obs.vx - entity.vx) * 0.08;
              if (Math.abs(obs.vy) > 2) entity.vy += (obs.vy - entity.vy) * 0.08;
            }
          } else {
            const dx = entity.x - obs.x;
            const dy = entity.y - obs.y;
            const minDist = entity.radius + obs.radius;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist * minDist) {
              anyHit = true;
              const dist = Math.sqrt(distSq) || 1;
              const nx = dx / dist;
              const ny = dy / dist;
              const overlap = minDist - dist;
              entity.x += nx * overlap;
              entity.y += ny * overlap;

              const rvx = entity.vx - obs.vx;
              const rvy = entity.vy - obs.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                entity.vx -= vn * nx;
                entity.vy -= vn * ny;
              }
            }
          }
        }
        Collision.resolveCircleArena(entity, arena);
      }
      return anyHit;
    },
  };

  /**
   * ArenaGeometryRenderer module: draws glowing guide rails, moving platforms,
   * shifting flank walls with hazard chevrons, and rotating diamond pylon obstacles.
   */
  const ArenaGeometryRenderer = {
    render(ctx, state) {
      const { obstacles, arena } = state;
      if (state.view !== 'arena' || !obstacles.length) return;

      // 1. Subtle neon guide tracks under moving platforms & walls.
      ctx.save();
      for (let i = 0; i < obstacles.length; i += 1) {
        const obs = obstacles[i];
        if (obs.shape === 'rect') {
          ctx.strokeStyle = `rgba(${obs.accentRgb}, 0.24)`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 8]);
          ctx.beginPath();
          ctx.moveTo(obs.railMinX, obs.railMinY);
          ctx.lineTo(obs.railMaxX, obs.railMaxY);
          ctx.stroke();

          // End-cap rail nodes.
          ctx.setLineDash([]);
          ctx.fillStyle = `rgba(${obs.accentRgb}, 0.45)`;
          ctx.beginPath();
          ctx.arc(obs.railMinX, obs.railMinY, 3, 0, Math.PI * 2);
          ctx.arc(obs.railMaxX, obs.railMaxY, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (i === obstacles.findIndex((o) => o.shape === 'circle')) {
          ctx.strokeStyle = `rgba(${obs.accentRgb}, 0.2)`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 10]);
          ctx.beginPath();
          ctx.arc(arena.centerX, arena.centerY, obs.orbitR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 2. Solid armored moving platforms, shifting walls, and rotating pylons.
      for (let i = 0; i < obstacles.length; i += 1) {
        const obs = obstacles[i];
        const flash = obs.hitFlash;

        if (obs.shape === 'rect') {
          const x = obs.x - obs.w * 0.5;
          const y = obs.y - obs.h * 0.5;

          ctx.save();
          // Outer neon bloom.
          ctx.shadowColor = `rgba(${obs.accentRgb}, ${(0.55 + flash * 0.45).toFixed(3)})`;
          ctx.shadowBlur = 10 + flash * 12;

          const grad = ctx.createLinearGradient(x, y, obs.kind === 'wall' ? x + obs.w : x, obs.kind === 'wall' ? y : y + obs.h);
          grad.addColorStop(0, obs.kind === 'wall' ? '#2c1e0c' : '#0f2738');
          grad.addColorStop(0.5, obs.kind === 'wall' ? '#1e140a' : '#132036');
          grad.addColorStop(1, '#09101d');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, obs.w, obs.h, 5);
          ctx.fill();

          ctx.strokeStyle = flash > 0.15 ? '#ffffff' : obs.accent;
          ctx.lineWidth = 1.6 + flash * 1.2;
          ctx.stroke();
          ctx.restore();

          // Internal glowing energy strip & directional tick marks.
          ctx.save();
          ctx.strokeStyle = `rgba(${obs.accentRgb}, ${(0.52 + flash * 0.4).toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          if (obs.kind === 'platform') {
            ctx.moveTo(x + 12, obs.y);
            ctx.lineTo(x + obs.w - 12, obs.y);
          } else {
            ctx.moveTo(obs.x, y + 12);
            ctx.lineTo(obs.x, y + obs.h - 12);
          }
          ctx.stroke();

          // Center beacon dot.
          ctx.fillStyle = flash > 0.15 ? '#ffffff' : obs.accent;
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (state.player.debugHitbox) {
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(x, y, obs.w, obs.h);
            ctx.restore();
          }
        } else {
          // Rotating dynamic diamond energy pylon.
          ctx.save();
          ctx.translate(obs.x, obs.y);
          ctx.rotate(obs.spinAngle);

          ctx.shadowColor = `rgba(${obs.accentRgb}, ${(0.65 + flash * 0.35).toFixed(3)})`;
          ctx.shadowBlur = 12 + flash * 12;

          ctx.beginPath();
          for (let k = 0; k < 6; k += 1) {
            const a = k * (Math.PI / 3);
            const px = Math.cos(a) * obs.radius;
            const py = Math.sin(a) * obs.radius;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = '#25143b';
          ctx.fill();
          ctx.strokeStyle = flash > 0.15 ? '#ffffff' : obs.accent;
          ctx.lineWidth = 1.8;
          ctx.stroke();

          ctx.fillStyle = flash > 0.15 ? '#ffffff' : '#e9d5ff';
          ctx.beginPath();
          ctx.arc(0, 0, obs.radius * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (state.player.debugHitbox) {
            ctx.save();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
      }
    },
  };

  /**
   * Viewport module: manages responsive sizing, DPR scaling, and arena bounds.
   */
  const Viewport = {
    computeArenaBounds(width, height, options = {}) {
      const {
        minPaddingX,
        minPaddingY,
        headerReserveTop,
        compactBreakpoint,
        cornerChamferRatio,
        minChamfer,
        maxChamfer,
      } = CONFIG.layout;

      const isCompact = width <= 820;
      const isChallenge = Boolean(options?.countdownChallenge);
      const padX = Math.max(minPaddingX, Math.round(width * (width <= compactBreakpoint ? 0.032 : 0.036)));
      const padBottom = Math.max(52, Math.round(height * 0.072));
      const baseTop = isCompact
        ? Math.max(126, Math.round(height * 0.165))
        : Math.max(headerReserveTop + 26, Math.round(height * 0.118));
      const padTop = isChallenge ? baseTop + (isCompact ? 54 : 52) : baseTop;

      const arenaWidth = Math.max(200, width - padX * 2);
      const arenaHeight = Math.max(200, height - padTop - padBottom);
      const minDimension = Math.min(arenaWidth, arenaHeight);
      const chamfer = Math.min(
        maxChamfer,
        Math.max(minChamfer, Math.round(minDimension * cornerChamferRatio))
      );

      return {
        x: padX,
        y: padTop,
        width: arenaWidth,
        height: arenaHeight,
        centerX: padX + arenaWidth * 0.5,
        centerY: padTop + arenaHeight * 0.5,
        minDimension,
        chamfer,
      };
    },

    resize(canvas, ctx, container, state) {
      const prevArena = state.arena.width > 0 ? { ...state.arena } : null;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, CONFIG.timing.maxDevicePixelRatio);

      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      state.viewport.width = width;
      state.viewport.height = height;
      state.viewport.dpr = dpr;
      state.arena = this.computeArenaBounds(width, height, {
        countdownChallenge: state.view === 'arena' && Boolean(state.selectedLevel.countdownChallenge),
      });

      ArenaGeometrySystem.syncPositions(state, 0);
      PlayerSystem.syncToResize(state, prevArena);
      EnemySystem.syncToResize(state, prevArena);
      ProjectileSystem.syncToResize(state, prevArena);
    },
  };

  /**
   * ArenaRenderer module: draws the dark futuristic arena with a cached static layer,
   * live ambient neon effects, and the robotic player character.
   */
  class ArenaRenderer {
    constructor() {
      this.staticCanvas = document.createElement('canvas');
      this.staticCtx = this.staticCanvas.getContext('2d');
      this.cacheKey = '';
    }

    ensureStaticLayer(state) {
      const { width, height, dpr } = state.viewport;
      const accentRgb = state.selectedLevel.accentRgb;
      const key = `${width}x${height}@${dpr}:${accentRgb}`;
      if (this.cacheKey === key) return;

      this.cacheKey = key;
      this.staticCanvas.width = Math.floor(width * dpr);
      this.staticCanvas.height = Math.floor(height * dpr);

      const sctx = this.staticCtx;
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, width, height);

      this.drawOuterBackdrop(sctx, state);

      sctx.save();
      const { x, y, width: aw, height: ah, chamfer } = state.arena;
      Geometry.traceChamferedRect(sctx, x, y, aw, ah, chamfer);
      sctx.clip();

      this.drawArenaFloor(sctx, state);
      this.drawGrid(sctx, state);
      this.drawDiagonalGuides(sctx, state);
      this.drawVignette(sctx, state);
      sctx.restore();

      this.drawFrameBase(sctx, state);
      this.drawCornerBrackets(sctx, state);
      this.drawEdgeTicks(sctx, state);
    }

    drawOuterBackdrop(ctx, state) {
      const { width, height } = state.viewport;
      const accentRgb = state.selectedLevel.accentRgb;
      ctx.fillStyle = CONFIG.palette.voidOuter;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        state.arena.centerX,
        state.arena.centerY,
        state.arena.minDimension * 0.14,
        state.arena.centerX,
        state.arena.centerY,
        Math.max(width, height) * 0.72
      );
      glow.addColorStop(0, `rgba(${accentRgb}, 0.1)`);
      glow.addColorStop(1, 'rgba(5, 8, 16, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    drawArenaFloor(ctx, state) {
      const { x, y, width, height, centerX, centerY } = state.arena;
      const radius = Math.hypot(width, height) * 0.54;
      const floorGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.06,
        centerX,
        centerY,
        radius
      );
      floorGrad.addColorStop(0, CONFIG.palette.arenaCenter);
      floorGrad.addColorStop(0.55, CONFIG.palette.arenaMid);
      floorGrad.addColorStop(1, CONFIG.palette.arenaEdge);

      ctx.fillStyle = floorGrad;
      ctx.fillRect(x, y, width, height);
    }

    drawGrid(ctx, state) {
      const { x, y, width, height, centerX, centerY } = state.arena;
      const { minorStep, majorEvery } = CONFIG.grid;
      const majorStep = minorStep * majorEvery;
      const accentRgb = state.selectedLevel.accentRgb;

      ctx.beginPath();
      ctx.strokeStyle = `rgba(${accentRgb}, 0.052)`;
      ctx.lineWidth = 1;

      const startX = centerX - Math.ceil((centerX - x) / minorStep) * minorStep;
      for (let gx = startX; gx <= x + width; gx += minorStep) {
        const px = Math.round(gx) + 0.5;
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + height);
      }

      const startY = centerY - Math.ceil((centerY - y) / minorStep) * minorStep;
      for (let gy = startY; gy <= y + height; gy += minorStep) {
        const py = Math.round(gy) + 0.5;
        ctx.moveTo(x, py);
        ctx.lineTo(x + width, py);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = `rgba(${accentRgb}, 0.115)`;
      ctx.lineWidth = 1;

      const majorStartX = centerX - Math.ceil((centerX - x) / majorStep) * majorStep;
      for (let gx = majorStartX; gx <= x + width; gx += majorStep) {
        const px = Math.round(gx) + 0.5;
        ctx.moveTo(px, y);
        ctx.lineTo(px, y + height);
      }

      const majorStartY = centerY - Math.ceil((centerY - y) / majorStep) * majorStep;
      for (let gy = majorStartY; gy <= y + height; gy += majorStep) {
        const py = Math.round(gy) + 0.5;
        ctx.moveTo(x, py);
        ctx.lineTo(x + width, py);
      }
      ctx.stroke();
    }

    drawDiagonalGuides(ctx, state) {
      const { x, y, width, height, centerX, centerY, minDimension } = state.arena;
      const offset = minDimension * 0.14;

      ctx.save();
      ctx.strokeStyle = `rgba(${state.selectedLevel.accentRgb}, 0.06)`;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 10]);

      ctx.beginPath();
      ctx.moveTo(centerX - offset, y);
      ctx.lineTo(centerX - offset, y + height);
      ctx.moveTo(centerX + offset, y);
      ctx.lineTo(centerX + offset, y + height);
      ctx.moveTo(x, centerY);
      ctx.lineTo(x + width, centerY);
      ctx.moveTo(centerX, y);
      ctx.lineTo(centerX, y + height);
      ctx.stroke();
      ctx.restore();
    }

    drawVignette(ctx, state) {
      const { x, y, width, height, centerX, centerY } = state.arena;
      const outer = Math.hypot(width, height) * 0.58;
      const inner = state.arena.minDimension * 0.18;

      const vignette = ctx.createRadialGradient(centerX, centerY, inner, centerX, centerY, outer);
      vignette.addColorStop(0, 'rgba(2, 5, 12, 0)');
      vignette.addColorStop(1, CONFIG.palette.vignetteEdge);
      ctx.fillStyle = vignette;
      ctx.fillRect(x, y, width, height);
    }

    drawFrameBase(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;

      ctx.save();
      Geometry.traceChamferedRect(ctx, x, y, width, height, chamfer);
      ctx.strokeStyle = `rgba(${accentRgb}, 0.36)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const bounds = Geometry.getPlayableBounds(state.arena);
      Geometry.traceChamferedRect(
        ctx,
        bounds.left,
        bounds.top,
        bounds.right - bounds.left,
        bounds.bottom - bounds.top,
        bounds.chamfer
      );
      ctx.strokeStyle = `rgba(${accentRgb}, 0.14)`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    drawCornerBrackets(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const arm = Math.min(48, Math.max(24, chamfer * 1.6));
      const accentRgb = state.selectedLevel.accentRgb;

      ctx.save();
      ctx.strokeStyle = `rgba(${accentRgb}, 0.72)`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'square';
      ctx.shadowColor = `rgba(${accentRgb}, 0.6)`;
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.moveTo(x + chamfer + arm, y);
      ctx.lineTo(x + chamfer, y);
      ctx.lineTo(x, y + chamfer);
      ctx.lineTo(x, y + chamfer + arm);

      ctx.moveTo(x + width - chamfer - arm, y);
      ctx.lineTo(x + width - chamfer, y);
      ctx.lineTo(x + width, y + chamfer);
      ctx.lineTo(x + width, y + chamfer + arm);

      ctx.moveTo(x + width, y + height - chamfer - arm);
      ctx.lineTo(x + width, y + height - chamfer);
      ctx.lineTo(x + width - chamfer, y + height);
      ctx.lineTo(x + width - chamfer - arm, y + height);

      ctx.moveTo(x, y + height - chamfer - arm);
      ctx.lineTo(x, y + height - chamfer);
      ctx.lineTo(x + chamfer, y + height);
      ctx.lineTo(x + chamfer + arm, y + height);
      ctx.stroke();
      ctx.restore();
    }

    drawEdgeTicks(ctx, state) {
      const { x, y, width, height, centerX, centerY } = state.arena;
      const tickSpan = 6;
      const spacing = 22;

      ctx.save();
      ctx.strokeStyle = CONFIG.palette.accentTeal;
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      for (let i = -2; i <= 2; i += 1) {
        const tx = centerX + i * spacing;
        const len = i === 0 ? tickSpan + 3 : tickSpan;
        ctx.moveTo(tx, y - 3);
        ctx.lineTo(tx, y - 3 + len);
        ctx.moveTo(tx, y + height + 3);
        ctx.lineTo(tx, y + height + 3 - len);
      }

      for (let i = -2; i <= 2; i += 1) {
        const ty = centerY + i * spacing;
        const len = i === 0 ? tickSpan + 3 : tickSpan;
        ctx.moveTo(x - 3, ty);
        ctx.lineTo(x - 3 + len, ty);
        ctx.moveTo(x + width + 3, ty);
        ctx.lineTo(x + width + 3 - len, ty);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawAmbientParticles(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;

      ctx.save();
      Geometry.traceChamferedRect(ctx, x + 2, y + 2, width - 4, height - 4, Math.max(8, chamfer - 1));
      ctx.clip();

      for (let i = 0; i < state.particles.length; i += 1) {
        const p = state.particles[i];
        const px = x + p.nx * width;
        const py = y + p.ny * height;
        const twinkle = 0.65 + 0.35 * Math.sin(state.ambientTime * 1.8 + p.phase);
        const alpha = p.alpha * twinkle;
        const rgb = p.tint === 'teal' ? '45, 212, 191' : accentRgb;

        ctx.beginPath();
        ctx.arc(px, py, p.radius * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${(alpha * 0.22).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
      ctx.restore();
    }

    drawScanBeam(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;
      const beamHeight = Math.max(76, height * 0.17);
      const beamY = y - beamHeight + state.scanProgress * (height + beamHeight * 2);

      ctx.save();
      Geometry.traceChamferedRect(ctx, x + 2, y + 2, width - 4, height - 4, Math.max(8, chamfer - 1));
      ctx.clip();

      const grad = ctx.createLinearGradient(0, beamY, 0, beamY + beamHeight);
      grad.addColorStop(0, `rgba(${accentRgb}, 0)`);
      grad.addColorStop(0.55, `rgba(${accentRgb}, 0.085)`);
      grad.addColorStop(1, `rgba(${accentRgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.fillRect(x, beamY, width, beamHeight);
      ctx.restore();
    }

    drawAmbientWaves(ctx, state) {
      const { centerX, centerY, minDimension } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;
      const maxRadius = minDimension * 0.48;

      ctx.save();
      for (let i = 0; i < CONFIG.ambient.waveCount; i += 1) {
        const progress = (state.ambientTime * 0.16 + i / CONFIG.ambient.waveCount) % 1;
        const radius = minDimension * 0.08 + progress * maxRadius;
        const alpha = (1 - progress) * 0.16;

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawContainmentRings(ctx, state) {
      const { centerX, centerY, minDimension } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;
      const baseRadius = minDimension * 0.22;
      const midRadius = minDimension * 0.34;
      const outerRadius = minDimension * 0.43;
      const pulse = 0.5 + 0.5 * Math.sin(state.ambientPhase);

      ctx.save();
      ctx.translate(centerX, centerY);

      const halo = ctx.createRadialGradient(0, 0, baseRadius * 0.08, 0, 0, outerRadius);
      halo.addColorStop(0, `rgba(${accentRgb}, ${(0.08 + pulse * 0.04).toFixed(3)})`);
      halo.addColorStop(0.5, 'rgba(45, 212, 191, 0.03)');
      halo.addColorStop(1, 'rgba(5, 9, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${accentRgb}, ${(0.18 + pulse * 0.09).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(state.ambientTime * CONFIG.ambient.ringRotationSpeed);
      ctx.strokeStyle = `rgba(${accentRgb}, 0.22)`;
      ctx.lineWidth = 1.6;
      const segments = 4;
      const arcSpan = (Math.PI * 2) / segments;
      for (let i = 0; i < segments; i += 1) {
        const start = i * arcSpan + 0.16;
        const end = (i + 1) * arcSpan - 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, midRadius, start, end);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.rotate(state.ambientTime * CONFIG.ambient.counterRotationSpeed);
      ctx.strokeStyle = CONFIG.palette.ringSecondary;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.restore();
    }

    drawCenterReticle(ctx, state) {
      const { centerX, centerY, minDimension } = state.arena;
      const accentRgb = state.selectedLevel.accentRgb;
      const inner = Math.max(8, minDimension * 0.022);
      const outer = Math.max(22, minDimension * 0.056);
      const pulse = 0.5 + 0.5 * Math.sin(state.ambientPhase * 1.4);

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.strokeStyle = CONFIG.palette.reticle;
      ctx.lineWidth = 1.2;

      ctx.beginPath();
      ctx.moveTo(-outer, 0);
      ctx.lineTo(-inner, 0);
      ctx.moveTo(inner, 0);
      ctx.lineTo(outer, 0);
      ctx.moveTo(0, -outer);
      ctx.lineTo(0, -inner);
      ctx.moveTo(0, inner);
      ctx.lineTo(0, outer);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, 2.8 + pulse * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${accentRgb}, ${(0.6 + pulse * 0.35).toFixed(3)})`;
      ctx.shadowColor = `rgba(${accentRgb}, 0.85)`;
      ctx.shadowBlur = 12;
      ctx.fill();

      ctx.restore();
    }

    drawArenaReadout(ctx, state) {
      if (state.view !== 'arena') return;
      const { x, y, width, height, centerX } = state.arena;
      if (width < 320 || height < 240) return;

      ctx.save();
      ctx.font = '10px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace';
      ctx.fillStyle = CONFIG.palette.textMuted;
      ctx.textBaseline = 'bottom';

      const dimsLabel = `SECTOR ${state.selectedLevel.code} · ${Math.round(width)}×${Math.round(height)}`;
      ctx.textAlign = 'left';
      ctx.fillText(dimsLabel, x + 18, y + height - 12);

      const { player } = state;

      const loopLabel = `ORBS ${player.energyOrbs.length}/${player.maxOrbs} · HOSTILES ${state.enemies.length} · HITS ${player.hitsTaken}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = CONFIG.palette.textMuted;
      ctx.fillText(loopLabel, x + width - 18, y + height - 12);
      ctx.restore();
    }

    render(ctx, state) {
      this.ensureStaticLayer(state);
      const { width, height } = state.viewport;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      if (state.vfx.shakeIntensity > 0.05) {
        ctx.translate(width * 0.5 + state.vfx.shakeX, height * 0.5 + state.vfx.shakeY);
        ctx.rotate(state.vfx.shakeAngle || 0);
        ctx.translate(-width * 0.5, -height * 0.5);
      }
      ctx.drawImage(this.staticCanvas, 0, 0, width, height);

      this.drawAmbientParticles(ctx, state);

      if (!state.reducedMotion) {
        this.drawScanBeam(ctx, state);
        this.drawAmbientWaves(ctx, state);
      }

      this.drawContainmentRings(ctx, state);
      this.drawCenterReticle(ctx, state);
      ArenaGeometryRenderer.render(ctx, state);
      EnemyRenderer.render(ctx, state);
      ProjectileRenderer.render(ctx, state);
      PlayerRenderer.render(ctx, state);
      VfxRenderer.render(ctx, state);
      ctx.restore();

      // Subtle screen-edge red damage flash vignette (plus pulsing low-time / low-HP tension).
      let edgeRed = state.damageVignette * 0.48;
      if (state.view === 'arena' && state.combatStatus === 'playing') {
        if (state.player.alive && state.player.hp <= state.player.maxHp * 0.3) {
          edgeRed = Math.max(edgeRed, 0.1 + (0.5 + 0.5 * Math.sin(state.elapsed * 5.2)) * 0.12);
        }
        if (state.selectedLevel.countdownChallenge && state.timeRemaining <= 10 && state.timeRemaining > 0) {
          const urgentPulse = 0.5 + 0.5 * Math.sin(state.elapsed * 9);
          edgeRed = Math.max(edgeRed, 0.12 + urgentPulse * 0.16);
        }
      }

      if (edgeRed > 0.02) {
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.28,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
        vig.addColorStop(1, `rgba(239, 68, 68, ${edgeRed.toFixed(3)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // Smooth neon warp transition flash on level entry.
      if (state.transitionFlash > 0.02) {
        ctx.fillStyle = `rgba(${state.selectedLevel.accentRgb}, ${(state.transitionFlash * 0.22).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      this.drawArenaReadout(ctx, state);
    }

    invalidateCache() {
      this.cacheKey = '';
    }
  }

  /**
   * Simulation module: advances ambient arena motion and updates the player unit.
   */
  const Simulation = {
    update(state, input, dt) {
      state.delta = dt;
      state.elapsed += dt;

      if (!state.reducedMotion) {
        state.ambientTime += dt;
        state.ambientPhase = (state.ambientPhase + dt * CONFIG.ambient.pulseSpeed) % (Math.PI * 2);
        state.scanProgress = (state.scanProgress + dt * CONFIG.ambient.scanSpeed) % 1;

        for (let i = 0; i < state.particles.length; i += 1) {
          const p = state.particles[i];
          p.nx += p.vx * dt;
          p.ny += p.vy * dt;

          if (p.ny < -0.02) {
            p.ny = 1.02;
            p.nx = Math.random();
          }
          if (p.nx < -0.02) p.nx = 1.02;
          if (p.nx > 1.02) p.nx = -0.02;
        }
      }

      // Brief tactile hit-stop micro-freeze on dramatic enemy/player destructions.
      if (state.hitStopTimer > 0) {
        state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
        VfxSystem.update(state, dt * 0.35);
        return;
      }

      // Pause active combat simulation & countdown while an overlay modal (e.g. Audio Settings) is open.
      if (state.view === 'arena' && state.pausedByModal) {
        return;
      }

      ArenaGeometrySystem.update(state, dt);
      PlayerSystem.update(state, input, dt);
      EnemySystem.update(state, dt);
      ProjectileSystem.update(state, dt);
      VfxSystem.update(state, dt);

      // Update countdown timer strictly during active combat (stops on victory or defeat).
      if (state.view === 'arena' && state.combatStatus === 'playing') {
        state.timeRemaining = Math.max(0, state.timeRemaining - dt);
        if (state.timeRemaining <= 0) {
          state.timeRemaining = 0;
          state.combatStatus = 'defeat';
          state.defeatReason = 'timeout';
          state.gameState = GAME_STATES.LEVEL_FAILED;
          state.outcomeTimer = 0.72;
          input.setEnabled(false);
          VfxSystem.spawnText(state, state.arena.centerX, state.arena.centerY, 'LEVEL FAILED', '#fb7185');
          VfxSystem.spawnRing(state, state.arena.centerX, state.arena.centerY, 18, state.arena.minDimension * 0.45, '248, 113, 113', 0.55, 3.2);
          VfxSystem.addShake(state, 7);
          AudioEngine.playGameOver();
        }
      }
    },
  };

  /**
   * UIController module: manages main menu navigation, level selection,
   * instructions modal, pointer sheen tracking, and keyboard shortcuts.
   */
  class UIController {
    constructor(engine) {
      this.engine = engine;
      this.activeModal = null;
      this.returnModal = null;
      this.lastFocusedElement = null;

      this.elements = {
        root: document.documentElement,
        menuOverlay: document.getElementById('main-menu'),
        menuPanel: document.getElementById('menu-panel'),
        arenaHeader: document.getElementById('arena-header'),
        controlsDock: document.getElementById('controls-dock'),
        challengeTimer: document.getElementById('challenge-timer'),
        challengeKicker: document.getElementById('challenge-kicker'),
        challengeStatus: document.getElementById('challenge-status'),
        challengeClock: document.getElementById('challenge-clock'),
        challengeBarFill: document.getElementById('challenge-bar-fill'),
        tutorialBanner: document.getElementById('tutorial-banner'),
        tutorialStepLabel: document.getElementById('tutorial-step-label'),
        tutorialMessage: document.getElementById('tutorial-message'),
        tutDot1: document.getElementById('tut-dot-1'),
        tutDot2: document.getElementById('tut-dot-2'),
        tutDot3: document.getElementById('tut-dot-3'),
        tutObjAbsorb: document.getElementById('tut-obj-absorb'),
        tutObjAbsorbVal: document.getElementById('tut-obj-absorb-val'),
        tutObjDefeat: document.getElementById('tut-obj-defeat'),
        tutObjDefeatVal: document.getElementById('tut-obj-defeat-val'),
        tutProgressTrack: document.getElementById('tut-progress-track'),
        tutProgressFill: document.getElementById('tut-progress-fill'),
        hudLevelValue: document.getElementById('hud-level-value'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudTimerBox: document.getElementById('hud-timer-box'),
        hudTimerValue: document.getElementById('hud-timer-value'),
        hudTimerState: document.getElementById('hud-timer-state'),
        hudBestValue: document.getElementById('hud-best-value'),
        hudHpPct: document.getElementById('hud-hp-pct'),
        hudCtrlAbsorb: document.getElementById('hud-ctrl-absorb'),
        hudAbsorbState: document.getElementById('hud-absorb-state'),
        hudCtrlRelease: document.getElementById('hud-ctrl-release'),
        hudReleaseState: document.getElementById('hud-release-state'),
        menuSelectedLevel: document.getElementById('menu-selected-level'),
        energyHud: document.getElementById('energy-hud'),
        hudEnergyValue: document.getElementById('hud-energy-value'),
        hudEnergyTrack: document.getElementById('hud-energy-track'),
        hudEnergyFill: document.getElementById('hud-energy-fill'),
        hudMaxBadge: document.getElementById('hud-max-badge'),
        hudOrbSlots: document.getElementById('hud-orb-slots'),
        hudAbsorbedCount: document.getElementById('hud-absorbed-count'),
        hpHud: document.getElementById('hp-hud'),
        hudHpValue: document.getElementById('hud-hp-value'),
        hudHpTrack: document.getElementById('hud-hp-track'),
        hudHpFill: document.getElementById('hud-hp-fill'),
        hudInvulnTag: document.getElementById('hud-invuln-tag'),
        hudScoreValue: document.getElementById('hud-score-value'),
        outcomeModal: document.getElementById('outcome-modal'),
        outcomeCard: document.getElementById('outcome-card'),
        outcomeKicker: document.getElementById('outcome-kicker'),
        outcomeTitle: document.getElementById('outcome-title'),
        outcomeSubtitle: document.getElementById('outcome-subtitle'),
        outcomeScore: document.getElementById('outcome-score'),
        outcomeBest: document.getElementById('outcome-best'),
        outcomeDefeated: document.getElementById('outcome-defeated'),
        outcomeAbsorbed: document.getElementById('outcome-absorbed'),
        btnOutcomeMenu: document.getElementById('btn-outcome-menu'),
        btnOutcomeRetry: document.getElementById('btn-outcome-retry'),
        btnOutcomeRetryLabel: document.getElementById('btn-outcome-retry-label'),
        btnOutcomeNext: document.getElementById('btn-outcome-next'),
        btnOutcomeNextLabel: document.getElementById('btn-outcome-next-label'),
        outcomeBreakdown: document.getElementById('outcome-breakdown'),
        bdBase: document.getElementById('bd-base'),
        bdAbsorbLabel: document.getElementById('bd-absorb-label'),
        bdAbsorb: document.getElementById('bd-absorb'),
        bdTimeLabel: document.getElementById('bd-time-label'),
        bdTime: document.getElementById('bd-time'),
        bdObjectiveRow: document.getElementById('bd-objective-row'),
        bdObjective: document.getElementById('bd-objective'),
        bdFlawlessRow: document.getElementById('bd-flawless-row'),
        bdFlawless: document.getElementById('bd-flawless'),
        bdBonusTotal: document.getElementById('bd-bonus-total'),
        levelModal: document.getElementById('level-modal'),
        levelGrid: document.getElementById('level-grid'),
        modalSummary: document.getElementById('modal-selection-summary'),
        instructionsModal: document.getElementById('instructions-modal'),
        btnStart: document.getElementById('btn-start-game'),
        btnLevels: document.getElementById('btn-open-levels'),
        btnInstructions: document.getElementById('btn-open-instructions'),
        btnLaunchSelected: document.getElementById('btn-launch-selected'),
        btnBackMenu: document.getElementById('btn-back-menu'),
        btnHudRestart: document.getElementById('btn-hud-restart'),
        audioModal: document.getElementById('audio-modal'),
        btnHudMute: document.getElementById('btn-hud-mute'),
        btnHudAudio: document.getElementById('btn-hud-audio'),
        btnMenuMute: document.getElementById('btn-menu-mute'),
        menuMuteLabel: document.getElementById('menu-mute-label'),
        btnMenuAudio: document.getElementById('btn-menu-audio'),
        btnAudioMuteToggle: document.getElementById('btn-audio-mute-toggle'),
        sliderMaster: document.getElementById('slider-master'),
        sliderMusic: document.getElementById('slider-music'),
        sliderSfx: document.getElementById('slider-sfx'),
        valMaster: document.getElementById('val-master'),
        valMusic: document.getElementById('val-music'),
        valSfx: document.getElementById('val-sfx'),
        btnAudioTest: document.getElementById('btn-audio-test'),
      };

      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handlePanelPointerMove = this.handlePanelPointerMove.bind(this);
    }

    init() {
      this.renderLevelCards();
      this.buildOrbSlots();
      this.applySelectedLevel(this.engine.state.selectedLevel);
      this.setGameState(GAME_STATES.MAIN_MENU);
      this.syncAudioUi();
      this.syncCombatHud(true);
      this.bindEvents();
      this.lastHudKey = '';
      this.lastCombatKey = '';
      this.lastChallengeKey = '';
      this.lastTutorialStep = -1;
      this.lastScoreSeen = 0;
      this.scorePopTimeout = 0;
    }

    syncCombatHud(force = false) {
      const state = this.engine.state;
      const { player } = state;
      const isInvuln = player.invulnTimer > 0 && player.alive;
      const hpCeil = Math.ceil(player.hp);
      const hpPct = player.maxHp > 0 ? Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100)) : 0;
      const totalSec = Math.max(0, Math.ceil(state.timeRemaining));
      const isDenied = player.emptyFlash > 0.12;
      const hasEnergy = player.storedEnergy > 0;
      const isFull = player.storedEnergy >= player.maxEnergy;
      const combatKey = `${hpCeil}|${player.maxHp}|${isInvuln ? 1 : 0}|${totalSec}|${state.combatStatus}|${state.defeatReason || ''}|${state.score}|${state.bestScore}|${player.shieldActive ? 1 : 0}|${hasEnergy ? 1 : 0}|${isFull ? 1 : 0}|${isDenied ? 1 : 0}`;

      if (force || this.lastCombatKey !== combatKey) {
        this.lastCombatKey = combatKey;

        if (this.elements.hudHpValue) {
          this.elements.hudHpValue.textContent = `${hpCeil} / ${player.maxHp}`;
        }
        if (this.elements.hudHpPct) {
          this.elements.hudHpPct.textContent = `${Math.round(hpPct)}%`;
        }
        if (this.elements.hudHpFill) {
          this.elements.hudHpFill.style.width = `${hpPct.toFixed(1)}%`;
        }
        if (this.elements.hudHpTrack) {
          this.elements.hudHpTrack.setAttribute('aria-valuenow', String(hpCeil));
        }
        if (this.elements.hudInvulnTag) {
          this.elements.hudInvulnTag.hidden = !isInvuln;
        }
        if (this.elements.hpHud) {
          this.elements.hpHud.classList.toggle('is-low', hpPct <= 30);
          this.elements.hpHud.classList.toggle('is-mid', hpPct > 30 && hpPct <= 60);
          this.elements.hpHud.classList.toggle('is-invuln', isInvuln);
        }

        // Countdown Timer (MM:SS) with warning & critical visual states.
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        const timerText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        const isWarning = totalSec <= 20 && totalSec > 10;
        const isCritical = totalSec <= 10;

        if (this.elements.hudTimerValue) {
          this.elements.hudTimerValue.textContent = timerText;
        }
        if (this.elements.hudTimerBox) {
          this.elements.hudTimerBox.classList.toggle('is-warning', isWarning);
          this.elements.hudTimerBox.classList.toggle('is-critical', isCritical);
        }
        if (this.elements.hudTimerState) {
          const isStopped = state.combatStatus === 'victory' || (state.combatStatus === 'ended' && state.defeatReason === null);
          this.elements.hudTimerState.textContent =
            totalSec === 0
              ? 'FAILED'
              : isStopped && state.player.alive
              ? 'STOPPED'
              : isCritical
              ? 'CRITICAL'
              : isWarning
              ? 'HURRY'
              : 'ACTIVE';
        }

        // Score & Best readout.
        if (this.elements.hudScoreValue) {
          this.elements.hudScoreValue.textContent = String(state.score);
          if (state.score > this.lastScoreSeen) {
            this.lastScoreSeen = state.score;
            this.elements.hudScoreValue.classList.add('is-pop');
            if (this.scorePopTimeout) window.clearTimeout(this.scorePopTimeout);
            this.scorePopTimeout = window.setTimeout(() => {
              this.elements.hudScoreValue?.classList.remove('is-pop');
              this.scorePopTimeout = 0;
            }, 180);
          }
        }
        if (this.elements.hudBestValue) {
          this.elements.hudBestValue.textContent = String(state.bestScore);
        }

        // Reactive Controls Dock: SPACE (Absorb) & E (Release).
        if (this.elements.hudCtrlAbsorb) {
          this.elements.hudCtrlAbsorb.classList.toggle('is-active', player.shieldActive);
        }
        if (this.elements.hudAbsorbState) {
          this.elements.hudAbsorbState.textContent = player.shieldActive ? 'Active' : 'Hold';
        }
        if (this.elements.hudCtrlRelease) {
          this.elements.hudCtrlRelease.classList.toggle('is-empty', !hasEnergy);
          this.elements.hudCtrlRelease.classList.toggle('is-ready', hasEnergy && !isFull);
          this.elements.hudCtrlRelease.classList.toggle('is-overcharged', isFull);
          this.elements.hudCtrlRelease.classList.toggle('is-denied', isDenied);
        }
        if (this.elements.hudReleaseState) {
          this.elements.hudReleaseState.textContent =
            isDenied
              ? 'No EN'
              : isFull
              ? 'Max!'
              : hasEnergy
              ? 'Ready'
              : 'Empty';
        }
      }

      // Prominent Level 2 Countdown Challenge Banner (tenths-of-a-second clock + draining bar).
      this.syncChallengeTimer(state, force);
      this.syncTutorialBanner();
      this.syncEnergyHud(force);
    }

    syncChallengeTimer(state, force = false) {
      const box = this.elements.challengeTimer;
      if (!box) return;

      const visible = state.view === 'arena' && Boolean(state.selectedLevel.countdownChallenge);
      const rem = Math.max(0, state.timeRemaining);
      const tenthsTotal = Math.floor(rem * 10);
      const key = `${visible ? 1 : 0}|${tenthsTotal}|${state.combatStatus}|${state.defeatReason || ''}`;
      if (!force && this.lastChallengeKey === key) return;
      this.lastChallengeKey = key;

      box.classList.toggle('is-hidden', !visible);
      box.setAttribute('aria-hidden', String(!visible));
      if (!visible) return;

      const limit = Math.max(1, state.selectedLevel.timeLimit);
      const mins = Math.floor(rem / 60);
      const secs = Math.floor(rem % 60);
      const tenths = tenthsTotal % 10;
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
      const pct = Math.max(0, Math.min(100, (rem / limit) * 100));

      const isCleared = state.combatStatus === 'victory' || (state.combatStatus === 'ended' && state.player.alive && state.enemies.length === 0);
      const isFailed = state.defeatReason === 'timeout' || rem <= 0;
      const isCritical = !isCleared && !isFailed && rem <= 10;
      const isWarning = !isCleared && !isFailed && rem > 10 && rem <= 25;

      box.classList.toggle('is-cleared', isCleared);
      box.classList.toggle('is-failed', isFailed);
      box.classList.toggle('is-critical', isCritical);
      box.classList.toggle('is-warning', isWarning);

      if (this.elements.challengeClock) {
        this.elements.challengeClock.textContent = formatted;
      }
      if (this.elements.challengeBarFill) {
        this.elements.challengeBarFill.style.width = `${pct.toFixed(1)}%`;
      }
      if (this.elements.challengeStatus) {
        this.elements.challengeStatus.textContent = isCleared
          ? 'STOPPED'
          : isFailed
          ? 'FAILED'
          : isCritical
          ? 'CRITICAL'
          : isWarning
          ? 'HURRY'
          : 'ACTIVE';
      }
      if (this.elements.challengeKicker) {
        this.elements.challengeKicker.textContent = isCleared
          ? 'Timer Frozen · Cleared'
          : isFailed
          ? 'Time Expired'
          : 'Countdown Challenge';
      }
    }

    syncTutorialBanner() {
      const banner = this.elements.tutorialBanner;
      if (!banner) return;

      const state = this.engine.state;
      const show =
        state.view === 'arena' &&
        Boolean(state.selectedLevel.tutorial) &&
        state.combatStatus === 'playing' &&
        state.enemies.length > 0;

      if (!show) {
        if (this.lastTutorialStep !== 0) {
          this.lastTutorialStep = 0;
          banner.classList.add('is-hidden');
          banner.setAttribute('aria-hidden', 'true');
        }
        return;
      }

      const { player } = state;
      const absorbTarget = state.selectedLevel.absorbObjective || 2;
      const defeatTarget = Math.max(1, state.levelTargetCount || 2);
      const absorbDone = Math.min(absorbTarget, player.absorbedCount);
      const defeatDone = Math.min(defeatTarget, state.defeatedCount);
      const progressPct = Math.round(
        ((absorbDone / absorbTarget + defeatDone / defeatTarget) / 2) * 100
      );

      // Update live objective chips & progress bar every change.
      if (this.elements.tutObjAbsorbVal) {
        this.elements.tutObjAbsorbVal.textContent = `${absorbDone} / ${absorbTarget}`;
      }
      if (this.elements.tutObjAbsorb) {
        this.elements.tutObjAbsorb.classList.toggle('is-done', player.absorbedCount >= absorbTarget);
      }
      if (this.elements.tutObjDefeatVal) {
        this.elements.tutObjDefeatVal.textContent = `${defeatDone} / ${defeatTarget}`;
      }
      if (this.elements.tutObjDefeat) {
        this.elements.tutObjDefeat.classList.toggle('is-done', state.defeatedCount >= defeatTarget);
      }
      if (this.elements.tutProgressFill) {
        this.elements.tutProgressFill.style.width = `${progressPct}%`;
      }
      if (this.elements.tutProgressTrack) {
        this.elements.tutProgressTrack.setAttribute('aria-valuenow', String(progressPct));
      }

      let step = 1;
      if (!player.hasAbsorbed) {
        step = 1;
      } else if (!player.hasReleased && player.storedEnergy > 0) {
        step = 2;
      } else if (!player.hasReleased && player.storedEnergy <= 0) {
        step = 1;
      } else {
        step = 3;
      }

      const remaining = state.enemies.length;
      const stateKey = step * 1000 + remaining * 100 + absorbDone * 10 + defeatDone;
      if (this.lastTutorialStep === stateKey) return;
      this.lastTutorialStep = stateKey;

      banner.classList.remove('is-hidden', 'is-step-release', 'is-step-clear');
      banner.setAttribute('aria-hidden', 'false');

      const d1 = this.elements.tutDot1;
      const d2 = this.elements.tutDot2;
      const d3 = this.elements.tutDot3;
      [d1, d2, d3].forEach((d) => d?.classList.remove('is-active', 'is-done'));

      if (step === 1) {
        d1?.classList.add('is-active');
        if (this.elements.tutorialStepLabel) {
          this.elements.tutorialStepLabel.textContent = 'Training · Step 1 / 3';
        }
        if (this.elements.tutorialMessage) {
          this.elements.tutorialMessage.innerHTML =
            'Hold <span class="tut-key key-absorb">SPACE</span> to raise your shield and absorb the slow enemy bolt.';
        }
      } else if (step === 2) {
        banner.classList.add('is-step-release');
        d1?.classList.add('is-done');
        d2?.classList.add('is-active');
        if (this.elements.tutorialStepLabel) {
          this.elements.tutorialStepLabel.textContent = 'Training · Step 2 / 3';
        }
        if (this.elements.tutorialMessage) {
          this.elements.tutorialMessage.innerHTML =
            'Energy stored! Press <span class="tut-key key-release">E</span> to release it and damage a training drone.';
        }
      } else {
        banner.classList.add('is-step-clear');
        d1?.classList.add('is-done');
        d2?.classList.add('is-done');
        d3?.classList.add('is-active');
        if (this.elements.tutorialStepLabel) {
          this.elements.tutorialStepLabel.textContent = 'Training · Step 3 / 3';
        }
        if (this.elements.tutorialMessage) {
          const targetLabel = remaining === 1 ? '1 target' : `${remaining} targets`;
          this.elements.tutorialMessage.innerHTML =
            `Nice shot! Absorb with <span class="tut-key key-absorb">SPACE</span> &amp; release with <span class="tut-key key-release">E</span> to clear ${targetLabel}.`;
        }
      }
    }

    setGameState(nextState) {
      this.engine.state.gameState = nextState;
      if (document.body?.dataset) {
        document.body.dataset.gameState = nextState;
      }
    }

    showOutcomeModal(status) {
      const state = this.engine.state;
      const isVictory = status === 'victory';
      const curLevel = state.selectedLevel;
      const isFinalVictory = isVictory && curLevel.id >= LEVELS.length;
      const isTimeout = !isVictory && state.defeatReason === 'timeout';
      const hasNext = isVictory && !isFinalVictory;
      const nextLevel = hasNext ? LEVELS.find((l) => l.id === curLevel.id + 1) : null;
      const summary = state.levelSummary;

      const resolvedState = isFinalVictory
        ? GAME_STATES.GAME_VICTORY
        : isVictory
        ? GAME_STATES.LEVEL_COMPLETE
        : isTimeout
        ? GAME_STATES.LEVEL_FAILED
        : GAME_STATES.GAME_OVER;
      this.setGameState(resolvedState);

      if (this.elements.outcomeCard) {
        this.elements.outcomeCard.classList.remove(
          'is-defeat',
          'state-level-complete',
          'state-game-victory',
          'state-level-failed',
          'state-game-over'
        );
        this.elements.outcomeCard.classList.add(`state-${resolvedState}`);
        if (!isVictory) {
          this.elements.outcomeCard.classList.add('is-defeat');
        }
      }

      if (this.elements.outcomeKicker) {
        if (resolvedState === GAME_STATES.GAME_VICTORY) {
          this.elements.outcomeKicker.textContent = 'All 5 Sectors Cleared';
        } else if (resolvedState === GAME_STATES.LEVEL_COMPLETE) {
          this.elements.outcomeKicker.textContent = `Level ${curLevel.code} · ${curLevel.name}`;
        } else if (resolvedState === GAME_STATES.LEVEL_FAILED) {
          this.elements.outcomeKicker.textContent = `Level ${curLevel.code} · Time Expired`;
        } else {
          this.elements.outcomeKicker.textContent = `Level ${curLevel.code} · Core Offline`;
        }
      }

      if (this.elements.outcomeTitle) {
        if (resolvedState === GAME_STATES.GAME_VICTORY) {
          this.elements.outcomeTitle.textContent = 'Game Victory';
        } else if (resolvedState === GAME_STATES.LEVEL_COMPLETE) {
          this.elements.outcomeTitle.textContent = 'Level Complete';
        } else if (resolvedState === GAME_STATES.LEVEL_FAILED) {
          this.elements.outcomeTitle.textContent = 'Level Failed';
        } else {
          this.elements.outcomeTitle.textContent = 'Game Over';
        }
      }

      if (this.elements.outcomeSubtitle) {
        if (resolvedState === GAME_STATES.GAME_VICTORY) {
          this.elements.outcomeSubtitle.textContent =
            'Congratulations! You conquered every arena sector and mastered Projectile Absorb.';
        } else if (resolvedState === GAME_STATES.LEVEL_COMPLETE) {
          this.elements.outcomeSubtitle.textContent = `Timer stopped at ${state.timeRemaining.toFixed(1)}s left. Ready for Level ${nextLevel.id}: ${nextLevel.name}!`;
        } else if (resolvedState === GAME_STATES.LEVEL_FAILED) {
          this.elements.outcomeSubtitle.textContent =
            'Time ran out before all hostiles were cleared. Absorb and release faster to beat the clock!';
        } else {
          this.elements.outcomeSubtitle.textContent =
            'Your hull integrity reached zero. Restart to battle back or return to the main menu.';
        }
      }

      if (this.elements.outcomeScore) {
        this.elements.outcomeScore.textContent = String(state.score);
      }
      if (this.elements.outcomeBest) {
        this.elements.outcomeBest.textContent = String(state.bestScore);
      }
      if (this.elements.outcomeDefeated) {
        this.elements.outcomeDefeated.textContent = String(state.defeatedCount);
      }
      if (this.elements.outcomeAbsorbed) {
        this.elements.outcomeAbsorbed.textContent = String(state.player.absorbedCount);
      }

      // Render detailed bonus score breakdown on level complete / game victory.
      if (this.elements.outcomeBreakdown) {
        this.elements.outcomeBreakdown.hidden = !(isVictory && summary);
      }
      if (isVictory && summary) {
        if (this.elements.bdBase) this.elements.bdBase.textContent = String(summary.baseScore);
        if (this.elements.bdAbsorbLabel) {
          this.elements.bdAbsorbLabel.textContent = `Absorb Bonus (${summary.absorbed}×50)`;
        }
        if (this.elements.bdAbsorb) this.elements.bdAbsorb.textContent = `+${summary.absorbBonus}`;
        if (this.elements.bdTimeLabel) {
          this.elements.bdTimeLabel.textContent = `Time Bonus (${summary.secsLeft}s×5)`;
        }
        if (this.elements.bdTime) this.elements.bdTime.textContent = `+${summary.timeBonus}`;
        if (this.elements.bdObjectiveRow) {
          this.elements.bdObjectiveRow.hidden = !summary.objectiveComplete;
        }
        if (this.elements.bdObjective) {
          this.elements.bdObjective.textContent = `+${summary.objectiveBonus}`;
        }
        if (this.elements.bdFlawlessRow) {
          this.elements.bdFlawlessRow.hidden = summary.flawlessBonus <= 0;
        }
        if (this.elements.bdFlawless) {
          this.elements.bdFlawless.textContent = `+${summary.flawlessBonus}`;
        }
        if (this.elements.bdBonusTotal) {
          this.elements.bdBonusTotal.textContent = `+${summary.bonusTotal}`;
        }
      }

      // Action buttons tailored clearly for every outcome state.
      if (this.elements.btnOutcomeRetryLabel) {
        this.elements.btnOutcomeRetryLabel.textContent =
          resolvedState === GAME_STATES.LEVEL_COMPLETE
            ? `Replay Level ${curLevel.id}`
            : `Restart Level ${curLevel.id}`;
      }
      if (this.elements.btnOutcomeNext) {
        this.elements.btnOutcomeNext.hidden = !(hasNext || isFinalVictory);
      }
      if (this.elements.btnOutcomeNextLabel) {
        if (isFinalVictory) {
          this.elements.btnOutcomeNextLabel.textContent = 'Play Again';
        } else if (nextLevel) {
          this.elements.btnOutcomeNextLabel.textContent = `Continue to Level ${nextLevel.id}`;
        }
      }

      this.openModal(this.elements.outcomeModal);
    }

    syncAudioUi() {
      const s = AudioEngine.settings;
      const muted = s.muted;

      [this.elements.btnHudMute, this.elements.btnMenuMute, this.elements.btnAudioMuteToggle].forEach((btn) => {
        if (!btn) return;
        btn.classList.toggle('is-muted', muted);
        btn.setAttribute('aria-pressed', String(muted));
      });
      if (this.elements.menuMuteLabel) {
        this.elements.menuMuteLabel.textContent = muted ? 'Audio: Muted' : 'Audio: On';
      }
      if (this.elements.btnAudioMuteToggle) {
        this.elements.btnAudioMuteToggle.textContent = muted ? 'Muted' : 'Sound On';
      }

      const masterPct = Math.round(s.master * 100);
      const musicPct = Math.round(s.music * 100);
      const sfxPct = Math.round(s.sfx * 100);

      if (this.elements.sliderMaster) this.elements.sliderMaster.value = String(masterPct);
      if (this.elements.sliderMusic) this.elements.sliderMusic.value = String(musicPct);
      if (this.elements.sliderSfx) this.elements.sliderSfx.value = String(sfxPct);
      if (this.elements.valMaster) this.elements.valMaster.textContent = `${masterPct}%`;
      if (this.elements.valMusic) this.elements.valMusic.textContent = `${musicPct}%`;
      if (this.elements.valSfx) this.elements.valSfx.textContent = `${sfxPct}%`;
    }

    buildOrbSlots() {
      const container = this.elements.hudOrbSlots;
      if (!container) return;
      const maxOrbs = this.engine.state.player.maxOrbs || CONFIG.player.maxOrbs;
      container.innerHTML = '';
      for (let i = 0; i < maxOrbs; i += 1) {
        const slot = document.createElement('span');
        slot.className = 'orb-slot';
        container.appendChild(slot);
      }
    }

    syncEnergyHud(force = false) {
      const { player } = this.engine.state;
      const isFull = player.storedEnergy >= player.maxEnergy || player.energyOrbs.length >= player.maxOrbs;
      const colorsKey = player.energyOrbs.map((o) => o.accent).join(',');
      const key = `${Math.round(player.storedEnergy)}|${player.maxEnergy}|${player.maxOrbs}|${player.absorbedCount}|${isFull}|${colorsKey}`;
      if (!force && this.lastHudKey === key) return;
      this.lastHudKey = key;

      const pct = player.maxEnergy > 0 ? Math.min(100, (player.storedEnergy / player.maxEnergy) * 100) : 0;

      if (this.elements.hudEnergyValue) {
        this.elements.hudEnergyValue.textContent = `${Math.round(player.storedEnergy)} / ${player.maxEnergy}`;
      }
      if (this.elements.hudEnergyFill) {
        this.elements.hudEnergyFill.style.width = `${pct.toFixed(1)}%`;
      }
      if (this.elements.hudEnergyTrack) {
        this.elements.hudEnergyTrack.setAttribute('aria-valuemax', String(player.maxEnergy));
        this.elements.hudEnergyTrack.setAttribute('aria-valuenow', String(Math.round(player.storedEnergy)));
      }
      if (this.elements.hudAbsorbedCount) {
        this.elements.hudAbsorbedCount.textContent = String(player.absorbedCount);
      }
      if (this.elements.hudMaxBadge) {
        this.elements.hudMaxBadge.hidden = !isFull;
      }
      if (this.elements.energyHud) {
        this.elements.energyHud.classList.toggle('is-charged', player.storedEnergy > 0 && !isFull);
        this.elements.energyHud.classList.toggle('is-full', isFull);
      }
      if (this.elements.hudOrbSlots) {
        const slots = this.elements.hudOrbSlots.querySelectorAll('.orb-slot');
        slots.forEach((slot, idx) => {
          const orb = player.energyOrbs[idx];
          slot.classList.toggle('is-filled', Boolean(orb));
          if (orb) {
            slot.style.setProperty('--slot-color', isFull ? '#fde047' : orb.accent);
          } else {
            slot.style.removeProperty('--slot-color');
          }
        });
      }
    }

    renderLevelCards() {
      const grid = this.elements.levelGrid;
      if (!grid) return;
      grid.innerHTML = '';

      LEVELS.forEach((level) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        card.setAttribute('role', 'radio');
        card.setAttribute('aria-checked', 'false');
        card.dataset.levelId = String(level.id);
        card.style.setProperty('--lvl-accent', level.accent);
        card.style.setProperty('--lvl-rgb', level.accentRgb);

        const bars = Array.from({ length: 5 }, (_, idx) => {
          const filled = idx < level.rating ? 'is-filled' : '';
          return `<span class="difficulty-bar ${filled}" aria-hidden="true"></span>`;
        }).join('');

        card.innerHTML = `
          <div class="level-card-top">
            <span class="level-code">LVL ${level.code}</span>
            <span class="level-check">Active</span>
          </div>
          <div class="level-name">${level.name}</div>
          <p class="level-desc">${level.description}</p>
          <div class="level-meta">
            <span class="difficulty-label">${level.difficulty}</span>
            <div class="difficulty-bars" aria-label="Difficulty ${level.rating} of 5">${bars}</div>
          </div>
        `;

        card.addEventListener('click', () => {
          this.selectLevel(level.id);
        });

        grid.appendChild(card);
      });
    }

    selectLevel(levelId) {
      const found = LEVELS.find((lvl) => lvl.id === levelId);
      if (!found) return;
      this.engine.state.selectedLevel = found;
      this.applySelectedLevel(found);
      this.engine.renderer.invalidateCache();
    }

    applySelectedLevel(level) {
      const label = `${level.code} · ${level.name}`;
      this.elements.root.style.setProperty('--accent-active', level.accent);
      this.elements.root.style.setProperty('--accent-active-rgb', level.accentRgb);

      if (this.elements.menuSelectedLevel) {
        this.elements.menuSelectedLevel.textContent = label;
      }
      if (this.elements.hudLevelValue) {
        this.elements.hudLevelValue.textContent = level.code;
      }
      if (this.elements.hudLevelName) {
        this.elements.hudLevelName.textContent = level.name;
      }
      if (this.elements.modalSummary) {
        this.elements.modalSummary.innerHTML = `Selected: <strong>${label}</strong>`;
      }

      if (this.elements.levelGrid) {
        const cards = this.elements.levelGrid.querySelectorAll('.level-card');
        cards.forEach((card) => {
          const isMatch = Number(card.dataset.levelId) === level.id;
          card.classList.toggle('is-selected', isMatch);
          card.setAttribute('aria-checked', String(isMatch));
        });
      }
    }

    openModal(modalElement, options = {}) {
      if (!modalElement) return;
      const preserveParent = Boolean(options.preserveParent);

      if (this.activeModal && this.activeModal !== modalElement) {
        if (preserveParent) {
          this.returnModal = this.activeModal;
          this.activeModal.classList.remove('is-open');
          this.activeModal.setAttribute('aria-hidden', 'true');
        } else {
          this.returnModal = null;
          this.closeModal(false);
        }
      }

      this.engine.input.setEnabled(false);
      // Pause gameplay timer/physics while an auxiliary modal (like Audio Settings) is open.
      if (this.engine.state.view === 'arena' && this.engine.state.combatStatus === 'playing') {
        this.engine.state.pausedByModal = true;
      }

      if (modalElement !== this.elements.outcomeModal && !preserveParent) {
        AudioEngine.setMusicMode('menu');
      }
      this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.activeModal = modalElement;
      modalElement.classList.add('is-open');
      modalElement.setAttribute('aria-hidden', 'false');

      const focusTarget =
        modalElement.querySelector('.level-card.is-selected') ||
        modalElement.querySelector('#btn-outcome-next:not([hidden])') ||
        modalElement.querySelector('#btn-outcome-retry') ||
        modalElement.querySelector('[data-close-modal]');
      if (focusTarget instanceof HTMLElement) {
        window.requestAnimationFrame(() => focusTarget.focus());
      }
    }

    closeModal(restoreFocus = true) {
      if (!this.activeModal) return;
      this.activeModal.classList.remove('is-open');
      this.activeModal.setAttribute('aria-hidden', 'true');
      this.activeModal = null;

      // If closing a sub-modal (like Audio Settings opened over Outcome Modal), restore it cleanly.
      if (this.returnModal) {
        const parent = this.returnModal;
        this.returnModal = null;
        this.activeModal = parent;
        parent.classList.add('is-open');
        parent.setAttribute('aria-hidden', 'false');
        return;
      }

      this.engine.state.pausedByModal = false;
      const canResume =
        this.engine.state.view === 'arena' && this.engine.state.combatStatus === 'playing';
      this.engine.input.setEnabled(canResume);
      if (canResume) {
        this.engine.state.lastTimestamp = 0;
        AudioEngine.setMusicMode(this.engine.state.selectedLevel.tutorial ? 'training' : 'combat');
      }

      if (restoreFocus && this.lastFocusedElement) {
        this.lastFocusedElement.focus();
        this.lastFocusedElement = null;
      }
    }

    startGame() {
      this.returnModal = null;
      this.closeModal(false);
      this.engine.state.view = 'arena';
      this.engine.state.combatStatus = 'playing';
      this.engine.state.pausedByModal = false;
      this.engine.state.defeatReason = null;
      this.setGameState(GAME_STATES.PLAYING);
      this.engine.state.timeRemaining = this.engine.state.selectedLevel.timeLimit;
      this.engine.state.outcomeTimer = 0;
      this.engine.state.score = 0;
      this.engine.state.defeatedCount = 0;
      this.engine.state.levelSummary = null;
      this.engine.state.damageVignette = 0;
      this.engine.state.transitionFlash = this.engine.state.reducedMotion ? 0 : 0.75;
      this.engine.state.lastTimestamp = 0;
      this.engine.input.reset();
      if (this.scorePopTimeout) {
        window.clearTimeout(this.scorePopTimeout);
        this.scorePopTimeout = 0;
      }
      this.elements.hudScoreValue?.classList.remove('is-pop');
      this.lastScoreSeen = 0;
      this.lastCombatKey = '';
      this.lastChallengeKey = '';
      this.lastHudKey = '';
      this.lastTutorialStep = -1;
      ProjectileSystem.clear(this.engine.state);
      VfxSystem.clear(this.engine.state);
      this.engine.handleResize();
      ArenaGeometrySystem.buildForLevel(this.engine.state);
      PlayerSystem.spawnAtBottomCenter(this.engine.state);
      EnemySystem.spawnWaveForLevel(this.engine.state);
      this.engine.state.levelTargetCount = this.engine.state.enemies.length;
      this.buildOrbSlots();
      this.syncCombatHud(true);
      this.engine.input.setEnabled(true);
      AudioEngine.unlock();
      AudioEngine.setMusicMode(this.engine.state.selectedLevel.tutorial ? 'training' : 'combat');
      AudioEngine.playUiClick();

      this.elements.menuOverlay?.classList.remove('is-open');
      this.elements.menuOverlay?.setAttribute('aria-hidden', 'true');

      this.elements.arenaHeader?.classList.remove('is-hidden');
      this.elements.arenaHeader?.setAttribute('aria-hidden', 'false');
      this.elements.controlsDock?.classList.remove('is-hidden');
      this.elements.controlsDock?.setAttribute('aria-hidden', 'false');

      // Blur clicked button so Space/Enter won't re-trigger it during play.
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }

    restartLevel() {
      this.startGame();
    }

    openMenu() {
      this.returnModal = null;
      this.closeModal(false);
      this.engine.state.view = 'menu';
      this.engine.state.combatStatus = 'idle';
      this.engine.state.pausedByModal = false;
      this.engine.state.defeatReason = null;
      this.setGameState(GAME_STATES.MAIN_MENU);
      this.engine.state.outcomeTimer = 0;
      ProjectileSystem.clear(this.engine.state);
      VfxSystem.clear(this.engine.state);
      ArenaGeometrySystem.clear(this.engine.state);
      this.engine.handleResize();
      this.engine.input.setEnabled(false);
      AudioEngine.setMusicMode('menu');
      AudioEngine.playUiClick();

      this.elements.arenaHeader?.classList.add('is-hidden');
      this.elements.arenaHeader?.setAttribute('aria-hidden', 'true');
      this.elements.controlsDock?.classList.add('is-hidden');
      this.elements.controlsDock?.setAttribute('aria-hidden', 'true');
      this.elements.tutorialBanner?.classList.add('is-hidden');
      this.elements.tutorialBanner?.setAttribute('aria-hidden', 'true');
      this.elements.challengeTimer?.classList.add('is-hidden');
      this.elements.challengeTimer?.setAttribute('aria-hidden', 'true');
      if (this.scorePopTimeout) {
        window.clearTimeout(this.scorePopTimeout);
        this.scorePopTimeout = 0;
      }
      this.elements.hudScoreValue?.classList.remove('is-pop');
      this.lastCombatKey = '';
      this.lastChallengeKey = '';
      this.lastHudKey = '';
      this.lastTutorialStep = -1;

      this.elements.menuOverlay?.classList.add('is-open');
      this.elements.menuOverlay?.setAttribute('aria-hidden', 'false');

      window.requestAnimationFrame(() => this.elements.btnStart?.focus());
    }

    handlePanelPointerMove(event) {
      const panel = this.elements.menuPanel;
      if (!panel || this.engine.state.reducedMotion) return;
      const rect = panel.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      panel.style.setProperty('--mx', `${x.toFixed(1)}%`);
      panel.style.setProperty('--my', `${y.toFixed(1)}%`);
    }

    handleKeyDown(event) {
      if ((event.code === 'KeyM' || event.key.toLowerCase() === 'm') && !event.repeat) {
        AudioEngine.unlock();
        AudioEngine.toggleMute();
        this.syncAudioUi();
        return;
      }
      if ((event.code === 'KeyR' || event.key.toLowerCase() === 'r') && !event.repeat) {
        if (
          this.engine.state.view === 'arena' &&
          this.activeModal !== this.elements.audioModal &&
          this.activeModal !== this.elements.levelModal &&
          this.activeModal !== this.elements.instructionsModal
        ) {
          event.preventDefault();
          this.restartLevel();
        }
        return;
      }
      if (event.key !== 'Escape') return;
      if (this.activeModal === this.elements.outcomeModal) {
        this.openMenu();
      } else if (this.activeModal) {
        this.closeModal();
      } else if (this.engine.state.view === 'arena') {
        this.openMenu();
      }
    }

    bindEvents() {
      this.elements.btnStart?.addEventListener('click', () => this.startGame());
      this.elements.btnLaunchSelected?.addEventListener('click', () => this.startGame());
      this.elements.btnBackMenu?.addEventListener('click', () => this.openMenu());
      this.elements.btnHudRestart?.addEventListener('click', () => this.restartLevel());
      this.elements.btnOutcomeMenu?.addEventListener('click', () => this.openMenu());
      this.elements.btnOutcomeRetry?.addEventListener('click', () => this.restartLevel());
      this.elements.btnOutcomeNext?.addEventListener('click', () => {
        if (this.engine.state.gameState === GAME_STATES.GAME_VICTORY) {
          // Play Again restarts from Level 1.
          this.selectLevel(1);
          this.startGame();
        } else {
          const nextId = Math.min(LEVELS.length, this.engine.state.selectedLevel.id + 1);
          this.selectLevel(nextId);
          this.startGame();
        }
      });
      this.elements.btnLevels?.addEventListener('click', () => {
        AudioEngine.unlock();
        AudioEngine.playUiClick();
        this.openModal(this.elements.levelModal);
      });
      this.elements.btnInstructions?.addEventListener('click', () => {
        AudioEngine.unlock();
        AudioEngine.playUiClick();
        this.openModal(this.elements.instructionsModal);
      });

      const toggleMuteAndSync = () => {
        AudioEngine.unlock();
        AudioEngine.toggleMute();
        this.syncAudioUi();
      };
      this.elements.btnHudMute?.addEventListener('click', toggleMuteAndSync);
      this.elements.btnMenuMute?.addEventListener('click', toggleMuteAndSync);
      this.elements.btnAudioMuteToggle?.addEventListener('click', toggleMuteAndSync);

      const openAudioModal = () => {
        AudioEngine.unlock();
        AudioEngine.playUiClick();
        this.syncAudioUi();
        this.openModal(this.elements.audioModal, {
          preserveParent: this.activeModal === this.elements.outcomeModal,
        });
      };
      this.elements.btnHudAudio?.addEventListener('click', openAudioModal);
      this.elements.btnMenuAudio?.addEventListener('click', openAudioModal);

      this.elements.sliderMaster?.addEventListener('input', (e) => {
        AudioEngine.unlock();
        AudioEngine.setVolume('master', Number(e.target.value) / 100);
        this.syncAudioUi();
      });
      this.elements.sliderMusic?.addEventListener('input', (e) => {
        AudioEngine.unlock();
        AudioEngine.setVolume('music', Number(e.target.value) / 100);
        this.syncAudioUi();
      });
      this.elements.sliderSfx?.addEventListener('input', (e) => {
        AudioEngine.unlock();
        AudioEngine.setVolume('sfx', Number(e.target.value) / 100);
        this.syncAudioUi();
      });
      this.elements.btnAudioTest?.addEventListener('click', () => {
        AudioEngine.unlock();
        AudioEngine.playAbsorb(0.7);
      });

      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => this.closeModal());
      });

      [this.elements.levelModal, this.elements.instructionsModal, this.elements.audioModal].forEach((modal) => {
        modal?.addEventListener('click', (event) => {
          if (event.target === modal) {
            this.closeModal();
          }
        });
      });

      this.elements.menuPanel?.addEventListener('pointermove', this.handlePanelPointerMove);
      document.addEventListener('keydown', this.handleKeyDown);
    }

    destroy() {
      if (this.scorePopTimeout) {
        window.clearTimeout(this.scorePopTimeout);
        this.scorePopTimeout = 0;
      }
      this.elements.menuPanel?.removeEventListener('pointermove', this.handlePanelPointerMove);
      document.removeEventListener('keydown', this.handleKeyDown);
    }
  }

  /**
   * GameEngine module: coordinates canvas lifecycle, input, resizing, and requestAnimationFrame loop.
   */
  class GameEngine {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.container = container;
      this.state = createInitialState();
      this.input = new InputController(this.state);
      this.renderer = new ArenaRenderer();
      this.ui = new UIController(this);
      this.resizeObserver = null;
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

      this.handleFrame = this.handleFrame.bind(this);
      this.handleResize = this.handleResize.bind(this);
      this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
      this.handleMotionChange = this.handleMotionChange.bind(this);
    }

    init() {
      this.state.reducedMotion = this.motionQuery.matches;
      this.input.init();
      this.input.setReleaseHandler(() => {
        PlayerSystem.releaseEnergy(this.state);
      });
      this.input.setEnabled(false);

      // Unlock Web Audio seamlessly on first user gesture (stored for clean teardown).
      this.unlockOnce = () => {
        AudioEngine.unlock();
        window.removeEventListener('pointerdown', this.unlockOnce);
        window.removeEventListener('keydown', this.unlockOnce);
        this.unlockOnce = null;
      };
      window.addEventListener('pointerdown', this.unlockOnce, { once: true });
      window.addEventListener('keydown', this.unlockOnce, { once: true });
      this.ui.init();
      this.handleResize();

      if (typeof ResizeObserver === 'function') {
        this.resizeObserver = new ResizeObserver(this.handleResize);
        this.resizeObserver.observe(this.container);
      } else {
        window.addEventListener('resize', this.handleResize);
      }

      document.addEventListener('visibilitychange', this.handleVisibilityChange);
      if (typeof this.motionQuery.addEventListener === 'function') {
        this.motionQuery.addEventListener('change', this.handleMotionChange);
      }

      this.start();
    }

    handleResize() {
      Viewport.resize(this.canvas, this.ctx, this.container, this.state);
      this.renderer.invalidateCache();
      this.renderer.render(this.ctx, this.state);
    }

    handleVisibilityChange() {
      if (document.hidden) {
        this.input.reset();
      } else {
        this.state.lastTimestamp = 0;
      }
    }

    handleMotionChange(event) {
      this.state.reducedMotion = event.matches;
    }

    handleFrame(timestamp) {
      if (!this.state.running) return;
      this.state.frameId = 0;

      if (this.state.lastTimestamp === 0) {
        this.state.lastTimestamp = timestamp;
      }

      const rawDt = (timestamp - this.state.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.timing.maxDeltaSeconds);
      this.state.lastTimestamp = timestamp;

      Simulation.update(this.state, this.input, dt);

      if (
        this.state.view === 'arena' &&
        (this.state.combatStatus === 'victory' || this.state.combatStatus === 'defeat')
      ) {
        this.state.outcomeTimer -= dt;
        if (this.state.outcomeTimer <= 0) {
          const outcome = this.state.combatStatus;
          this.state.combatStatus = 'ended';
          this.ui.showOutcomeModal(outcome);
        }
      }

      this.ui.syncCombatHud();
      this.renderer.render(this.ctx, this.state);

      if (this.state.running && !this.state.frameId) {
        this.state.frameId = window.requestAnimationFrame(this.handleFrame);
      }
    }

    start() {
      if (this.state.running) return;
      if (this.state.frameId) {
        window.cancelAnimationFrame(this.state.frameId);
        this.state.frameId = 0;
      }
      this.state.running = true;
      this.state.lastTimestamp = 0;
      this.state.frameId = window.requestAnimationFrame(this.handleFrame);
    }

    stop() {
      if (!this.state.running && !this.state.frameId) return;
      this.state.running = false;
      if (this.state.frameId) {
        window.cancelAnimationFrame(this.state.frameId);
        this.state.frameId = 0;
      }
    }

    destroy() {
      this.stop();
      this.input.destroy();
      this.ui.destroy();
      AudioEngine.destroy();
      if (this.unlockOnce) {
        window.removeEventListener('pointerdown', this.unlockOnce);
        window.removeEventListener('keydown', this.unlockOnce);
        this.unlockOnce = null;
      }
      if (this.resizeObserver) {
        this.resizeObserver.disconnect();
        this.resizeObserver = null;
      } else {
        window.removeEventListener('resize', this.handleResize);
      }
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
      if (typeof this.motionQuery.removeEventListener === 'function') {
        this.motionQuery.removeEventListener('change', this.handleMotionChange);
      }
    }
  }

  function bootstrap() {
    // Prevent duplicate engine instances & overlapping rAF loops.
    if (window.ProjectileAbsorb?.engine) {
      window.ProjectileAbsorb.engine.destroy();
    }

    const canvas = document.getElementById('game-canvas');
    const stage = document.getElementById('canvas-stage');

    if (!(canvas instanceof HTMLCanvasElement) || !(stage instanceof HTMLElement)) {
      return;
    }

    const engine = new GameEngine(canvas, stage);
    engine.init();

    window.ProjectileAbsorb = Object.freeze({
      engine,
      config: CONFIG,
      levels: LEVELS,
      enemyTypes: ENEMY_TYPES,
      states: GAME_STATES,
      collision: Collision,
      audio: AudioEngine,
      enemies: Object.freeze({
        list: () => engine.state.enemies.map((e) => ({ ...e })),
        damage: (id, amount) => EnemySystem.damageEnemy(engine.state, id, amount),
        respawn: () => EnemySystem.spawnWaveForLevel(engine.state),
      }),
      projectiles: Object.freeze({
        list: () => engine.state.projectiles.map((p) => ({ ...p, trail: p.trail.slice() })),
        clear: () => ProjectileSystem.clear(engine.state),
        spawn: (options) => ProjectileSystem.spawn(engine.state, options),
      }),
      obstacles: Object.freeze({
        list: () => engine.state.obstacles.map((o) => ({ ...o })),
      }),
      player: Object.freeze({
        getState: () => ({
          ...engine.state.player,
          energyOrbs: engine.state.player.energyOrbs.map((o) => ({ ...o })),
        }),
        setShield: (active) => {
          engine.input.keys.shield = Boolean(active);
        },
        applyDamage: (amount) => PlayerSystem.applyDamage(engine.state, amount, engine.state.player.x, engine.state.player.y, null),
        releaseEnergy: () => PlayerSystem.releaseEnergy(engine.state),
        consumeEnergy: (amount) => PlayerSystem.consumeStoredEnergy(engine.state.player, amount),
      }),
      combat: Object.freeze({
        getState: () => ({
          gameState: engine.state.gameState,
          status: engine.state.combatStatus,
          defeatReason: engine.state.defeatReason,
          pausedByModal: engine.state.pausedByModal,
          score: engine.state.score,
          bestScore: engine.state.bestScore,
          defeatedCount: engine.state.defeatedCount,
          levelTargetCount: engine.state.levelTargetCount,
          timeRemaining: engine.state.timeRemaining,
          levelSummary: engine.state.levelSummary ? { ...engine.state.levelSummary } : null,
        }),
        setTimeRemaining: (seconds) => {
          engine.state.timeRemaining = Math.max(0, seconds);
        },
      }),
      setDebugHitbox(enabled) {
        engine.state.player.debugHitbox = Boolean(enabled);
      },
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
