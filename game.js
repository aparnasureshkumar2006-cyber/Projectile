(() => {
  'use strict';

  /**
   * Level definitions powering the Level Selection UI and arena accent tint.
   * No gameplay rules are executed here yet; future level modules can read these entries.
   */
  const LEVELS = Object.freeze([
    Object.freeze({
      id: 1,
      code: '01',
      name: 'Initiation',
      difficulty: 'Rookie',
      rating: 1,
      accent: '#38bdf8',
      accentRgb: '56, 189, 248',
      description: 'Calm containment grid built for precision calibration and basic flow.',
    }),
    Object.freeze({
      id: 2,
      code: '02',
      name: 'Crossfire',
      difficulty: 'Standard',
      rating: 2,
      accent: '#2dd4bf',
      accentRgb: '45, 212, 191',
      description: 'Dual-axis energy vectors demanding rhythmic positioning and focus.',
    }),
    Object.freeze({
      id: 3,
      code: '03',
      name: 'Velocity',
      difficulty: 'Tactical',
      rating: 3,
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
      accent: '#fb7185',
      accentRgb: '251, 113, 133',
      description: 'Extreme resonance sector engineered for peak absorption mastery.',
    }),
  ]);

  /**
   * Central configuration for the arena visuals, responsive layout, and loop timing.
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
   * Creates the initial runtime state container.
   */
  function createInitialState() {
    const defaultLevel = LEVELS[0];
    return {
      running: false,
      view: 'menu',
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
   * Viewport module: manages responsive sizing, DPR scaling, and arena bounds.
   */
  const Viewport = {
    computeArenaBounds(width, height) {
      const {
        minPaddingX,
        minPaddingY,
        headerReserveTop,
        compactBreakpoint,
        cornerChamferRatio,
        minChamfer,
        maxChamfer,
      } = CONFIG.layout;

      const isCompact = width <= compactBreakpoint;
      const padX = Math.max(minPaddingX, Math.round(width * (isCompact ? 0.032 : 0.04)));
      const padBottom = Math.max(minPaddingY, Math.round(height * (isCompact ? 0.03 : 0.042)));
      const padTop = Math.max(headerReserveTop, Math.round(height * 0.095));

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
      state.arena = this.computeArenaBounds(width, height);
    },
  };

  /**
   * Geometry helpers shared by arena rendering layers.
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
  };

  /**
   * ArenaRenderer module: draws the dark futuristic arena with a cached static layer
   * and live ambient neon effects (waves, particles, scan beam, rotating rings).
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

      const inset = 6;
      Geometry.traceChamferedRect(
        ctx,
        x + inset,
        y + inset,
        width - inset * 2,
        height - inset * 2,
        Math.max(8, chamfer - 4)
      );
      ctx.strokeStyle = `rgba(${accentRgb}, 0.12)`;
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
      const { x, y, width, height } = state.arena;
      if (width < 320 || height < 240) return;

      ctx.save();
      ctx.font = '10px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace';
      ctx.fillStyle = CONFIG.palette.textMuted;
      ctx.textBaseline = 'bottom';

      const dimsLabel = `SECTOR ${state.selectedLevel.code} · ${Math.round(width)}×${Math.round(height)}`;
      ctx.textAlign = 'left';
      ctx.fillText(dimsLabel, x + 18, y + height - 12);

      const loopLabel = `SYNC ${state.elapsed.toFixed(1).padStart(5, '0')}s`;
      ctx.textAlign = 'right';
      ctx.fillText(loopLabel, x + width - 18, y + height - 12);
      ctx.restore();
    }

    render(ctx, state) {
      this.ensureStaticLayer(state);
      const { width, height } = state.viewport;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(this.staticCanvas, 0, 0, width, height);

      this.drawAmbientParticles(ctx, state);

      if (!state.reducedMotion) {
        this.drawScanBeam(ctx, state);
        this.drawAmbientWaves(ctx, state);
      }

      this.drawContainmentRings(ctx, state);
      this.drawCenterReticle(ctx, state);
      this.drawArenaReadout(ctx, state);
    }

    invalidateCache() {
      this.cacheKey = '';
    }
  }

  /**
   * Simulation module: advances only ambient arena motion and decorative particles.
   */
  const Simulation = {
    update(state, dt) {
      state.delta = dt;
      state.elapsed += dt;

      if (state.reducedMotion) {
        return;
      }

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
      this.lastFocusedElement = null;

      this.elements = {
        root: document.documentElement,
        menuOverlay: document.getElementById('main-menu'),
        menuPanel: document.getElementById('menu-panel'),
        arenaHeader: document.getElementById('arena-header'),
        arenaStatus: document.getElementById('arena-status'),
        menuSelectedLevel: document.getElementById('menu-selected-level'),
        levelModal: document.getElementById('level-modal'),
        levelGrid: document.getElementById('level-grid'),
        modalSummary: document.getElementById('modal-selection-summary'),
        instructionsModal: document.getElementById('instructions-modal'),
        btnStart: document.getElementById('btn-start-game'),
        btnLevels: document.getElementById('btn-open-levels'),
        btnInstructions: document.getElementById('btn-open-instructions'),
        btnLaunchSelected: document.getElementById('btn-launch-selected'),
        btnBackMenu: document.getElementById('btn-back-menu'),
      };

      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handlePanelPointerMove = this.handlePanelPointerMove.bind(this);
    }

    init() {
      this.renderLevelCards();
      this.applySelectedLevel(this.engine.state.selectedLevel);
      this.bindEvents();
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
      if (this.elements.arenaStatus) {
        this.elements.arenaStatus.textContent = `LVL ${label}`;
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

    openModal(modalElement) {
      if (!modalElement) return;
      if (this.activeModal && this.activeModal !== modalElement) {
        this.closeModal(false);
      }

      this.lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.activeModal = modalElement;
      modalElement.classList.add('is-open');
      modalElement.setAttribute('aria-hidden', 'false');

      const focusTarget =
        modalElement.querySelector('.level-card.is-selected') ||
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

      if (restoreFocus && this.lastFocusedElement) {
        this.lastFocusedElement.focus();
        this.lastFocusedElement = null;
      }
    }

    startGame() {
      this.closeModal(false);
      this.engine.state.view = 'arena';

      this.elements.menuOverlay?.classList.remove('is-open');
      this.elements.menuOverlay?.setAttribute('aria-hidden', 'true');

      this.elements.arenaHeader?.classList.remove('is-hidden');
      this.elements.arenaHeader?.setAttribute('aria-hidden', 'false');

      window.requestAnimationFrame(() => this.elements.btnBackMenu?.focus());
    }

    openMenu() {
      this.closeModal(false);
      this.engine.state.view = 'menu';

      this.elements.arenaHeader?.classList.add('is-hidden');
      this.elements.arenaHeader?.setAttribute('aria-hidden', 'true');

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
      if (event.key !== 'Escape') return;
      if (this.activeModal) {
        this.closeModal();
      } else if (this.engine.state.view === 'arena') {
        this.openMenu();
      }
    }

    bindEvents() {
      this.elements.btnStart?.addEventListener('click', () => this.startGame());
      this.elements.btnLaunchSelected?.addEventListener('click', () => this.startGame());
      this.elements.btnBackMenu?.addEventListener('click', () => this.openMenu());
      this.elements.btnLevels?.addEventListener('click', () => this.openModal(this.elements.levelModal));
      this.elements.btnInstructions?.addEventListener('click', () =>
        this.openModal(this.elements.instructionsModal)
      );

      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => this.closeModal());
      });

      [this.elements.levelModal, this.elements.instructionsModal].forEach((modal) => {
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
      this.elements.menuPanel?.removeEventListener('pointermove', this.handlePanelPointerMove);
      document.removeEventListener('keydown', this.handleKeyDown);
    }
  }

  /**
   * GameEngine module: coordinates canvas lifecycle, resizing, and requestAnimationFrame loop.
   */
  class GameEngine {
    constructor(canvas, container) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.container = container;
      this.state = createInitialState();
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
      if (!document.hidden) {
        this.state.lastTimestamp = 0;
      }
    }

    handleMotionChange(event) {
      this.state.reducedMotion = event.matches;
    }

    handleFrame(timestamp) {
      if (!this.state.running) return;

      if (this.state.lastTimestamp === 0) {
        this.state.lastTimestamp = timestamp;
      }

      const rawDt = (timestamp - this.state.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.timing.maxDeltaSeconds);
      this.state.lastTimestamp = timestamp;

      Simulation.update(this.state, dt);
      this.renderer.render(this.ctx, this.state);

      this.state.frameId = window.requestAnimationFrame(this.handleFrame);
    }

    start() {
      if (this.state.running) return;
      this.state.running = true;
      this.state.lastTimestamp = 0;
      this.state.frameId = window.requestAnimationFrame(this.handleFrame);
    }

    stop() {
      if (!this.state.running) return;
      this.state.running = false;
      if (this.state.frameId) {
        window.cancelAnimationFrame(this.state.frameId);
        this.state.frameId = 0;
      }
    }

    destroy() {
      this.stop();
      this.ui.destroy();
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
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
