(() => {
  'use strict';

  /**
   * Central configuration for the arena visuals, responsive layout, and loop timing.
   * Gameplay parameters can be added in dedicated sections here later.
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
      gridMinor: 'rgba(56, 189, 248, 0.048)',
      gridMajor: 'rgba(56, 189, 248, 0.105)',
      ringPrimary: 'rgba(56, 189, 248, 0.18)',
      ringSecondary: 'rgba(45, 212, 191, 0.12)',
      borderBase: 'rgba(56, 189, 248, 0.34)',
      borderGlow: 'rgba(56, 189, 248, 0.65)',
      accentTeal: 'rgba(45, 212, 191, 0.5)',
      reticle: 'rgba(125, 211, 252, 0.24)',
      scanBeam: 'rgba(56, 189, 248, 0.075)',
      vignetteEdge: 'rgba(2, 5, 12, 0.72)',
      textMuted: 'rgba(125, 211, 252, 0.42)',
    }),
    ambient: Object.freeze({
      ringRotationSpeed: 0.075,
      counterRotationSpeed: -0.045,
      pulseSpeed: 1.15,
      scanSpeed: 0.14,
    }),
  });

  /**
   * Creates the initial runtime state container.
   */
  function createInitialState() {
    return {
      running: false,
      elapsed: 0,
      delta: 0,
      lastTimestamp: 0,
      frameId: 0,
      ambientPhase: 0,
      ambientTime: 0,
      scanProgress: 0,
      reducedMotion: false,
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
   * for crisp performance across desktop and high-DPI mobile screens.
   */
  class ArenaRenderer {
    constructor() {
      this.staticCanvas = document.createElement('canvas');
      this.staticCtx = this.staticCanvas.getContext('2d');
      this.cacheKey = '';
    }

    ensureStaticLayer(state) {
      const { width, height, dpr } = state.viewport;
      const key = `${width}x${height}@${dpr}`;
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
      ctx.fillStyle = CONFIG.palette.voidOuter;
      ctx.fillRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(
        state.arena.centerX,
        state.arena.centerY,
        state.arena.minDimension * 0.15,
        state.arena.centerX,
        state.arena.centerY,
        Math.max(width, height) * 0.72
      );
      glow.addColorStop(0, 'rgba(14, 165, 233, 0.08)');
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

      // Minor grid lines aligned symmetrically around the arena center.
      ctx.beginPath();
      ctx.strokeStyle = CONFIG.palette.gridMinor;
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

      // Major grid lines.
      ctx.beginPath();
      ctx.strokeStyle = CONFIG.palette.gridMajor;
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
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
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

      ctx.save();
      Geometry.traceChamferedRect(ctx, x, y, width, height, chamfer);
      ctx.strokeStyle = CONFIG.palette.borderBase;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Secondary recessed inner rim.
      const inset = 6;
      Geometry.traceChamferedRect(
        ctx,
        x + inset,
        y + inset,
        width - inset * 2,
        height - inset * 2,
        Math.max(8, chamfer - 4)
      );
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    drawCornerBrackets(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const arm = Math.min(48, Math.max(24, chamfer * 1.6));

      ctx.save();
      ctx.strokeStyle = CONFIG.palette.borderGlow;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'square';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.5)';
      ctx.shadowBlur = 10;

      ctx.beginPath();
      // Top-left
      ctx.moveTo(x + chamfer + arm, y);
      ctx.lineTo(x + chamfer, y);
      ctx.lineTo(x, y + chamfer);
      ctx.lineTo(x, y + chamfer + arm);
      // Top-right
      ctx.moveTo(x + width - chamfer - arm, y);
      ctx.lineTo(x + width - chamfer, y);
      ctx.lineTo(x + width, y + chamfer);
      ctx.lineTo(x + width, y + chamfer + arm);
      // Bottom-right
      ctx.moveTo(x + width, y + height - chamfer - arm);
      ctx.lineTo(x + width, y + height - chamfer);
      ctx.lineTo(x + width - chamfer, y + height);
      ctx.lineTo(x + width - chamfer - arm, y + height);
      // Bottom-left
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

    drawScanBeam(ctx, state) {
      const { x, y, width, height, chamfer } = state.arena;
      const beamHeight = Math.max(70, height * 0.16);
      const beamY = y - beamHeight + state.scanProgress * (height + beamHeight * 2);

      ctx.save();
      Geometry.traceChamferedRect(ctx, x + 2, y + 2, width - 4, height - 4, Math.max(8, chamfer - 1));
      ctx.clip();

      const grad = ctx.createLinearGradient(0, beamY, 0, beamY + beamHeight);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.55, CONFIG.palette.scanBeam);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

      ctx.fillStyle = grad;
      ctx.fillRect(x, beamY, width, beamHeight);
      ctx.restore();
    }

    drawContainmentRings(ctx, state) {
      const { centerX, centerY, minDimension } = state.arena;
      const baseRadius = minDimension * 0.22;
      const midRadius = minDimension * 0.34;
      const outerRadius = minDimension * 0.43;
      const pulse = 0.5 + 0.5 * Math.sin(state.ambientPhase);

      ctx.save();
      ctx.translate(centerX, centerY);

      // Soft ambient containment halo at the center.
      const halo = ctx.createRadialGradient(0, 0, baseRadius * 0.1, 0, 0, outerRadius);
      halo.addColorStop(0, `rgba(56, 189, 248, ${(0.055 + pulse * 0.03).toFixed(3)})`);
      halo.addColorStop(0.5, 'rgba(45, 212, 191, 0.025)');
      halo.addColorStop(1, 'rgba(5, 9, 20, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, outerRadius, 0, Math.PI * 2);
      ctx.fill();

      // Inner solid guide ring.
      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.14 + pulse * 0.08).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Mid rotating segmented ring.
      ctx.save();
      ctx.rotate(state.ambientTime * CONFIG.ambient.ringRotationSpeed);
      ctx.strokeStyle = CONFIG.palette.ringPrimary;
      ctx.lineWidth = 1.5;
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

      // Outer counter-rotating dashed ring.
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
      ctx.arc(0, 0, 2.6 + pulse * 0.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(56, 189, 248, ${(0.55 + pulse * 0.35).toFixed(3)})`;
      ctx.shadowColor = 'rgba(56, 189, 248, 0.8)';
      ctx.shadowBlur = 10;
      ctx.fill();

      ctx.restore();
    }

    drawArenaReadout(ctx, state) {
      const { x, y, width, height } = state.arena;
      if (width < 320 || height < 240) return;

      ctx.save();
      ctx.font = '10px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace';
      ctx.fillStyle = CONFIG.palette.textMuted;
      ctx.textBaseline = 'bottom';

      const dimsLabel = `SECTOR ${Math.round(width)}×${Math.round(height)}`;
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

      if (!state.reducedMotion) {
        this.drawScanBeam(ctx, state);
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
   * Simulation module: updates only ambient arena motion.
   * Keep future gameplay systems (input, entities, collisions, scoring) decoupled from here.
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
    },
  };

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
      this.resizeObserver = null;
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

      this.handleFrame = this.handleFrame.bind(this);
      this.handleResize = this.handleResize.bind(this);
      this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
      this.handleMotionChange = this.handleMotionChange.bind(this);
    }

    init() {
      this.state.reducedMotion = this.motionQuery.matches;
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
      // Reset timestamp on resume so tab switching never produces a delta spike.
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

    // Expose a minimal handle for debugging or future module integration.
    window.ProjectileAbsorb = Object.freeze({
      engine,
      config: CONFIG,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
