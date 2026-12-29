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
    1: Object.freeze(['drone', 'sentinel', 'striker']),
    2: Object.freeze(['drone', 'sentinel', 'striker', 'drone']),
    3: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'striker']),
    4: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'sentinel', 'striker']),
    5: Object.freeze(['drone', 'sentinel', 'striker', 'drone', 'sentinel', 'striker', 'striker']),
  });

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
      player: createInitialPlayerState(),
      enemies: [],
      nextEnemyId: 1,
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
     * Accurate circle-to-circle intersection test (ready for projectile absorption).
     */
    circleIntersectsCircle(ax, ay, ar, bx, by, br) {
      const dx = bx - ax;
      const dy = by - ay;
      const combined = ar + br;
      return dx * dx + dy * dy <= combined * combined;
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
      };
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
        default:
          break;
      }

      const key = event.key.toLowerCase();
      if (key === 'w') return 'up';
      if (key === 's') return 'down';
      if (key === 'a') return 'left';
      if (key === 'd') return 'right';
      return null;
    }

    handleKeyDown(event) {
      const action = this.mapEventToAction(event);
      if (!action) return;

      if (this.state.view === 'arena' && event.code.startsWith('Arrow')) {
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
      player.contact.active = false;
      player.contact.alpha = 0;
      player.contact.walls = [];

      Collision.resolveCircleArena(player, arena);
    },

    syncToResize(state, prevArena) {
      const { arena, player } = state;
      player.radius = this.computeRadius(arena);

      if (!prevArena || prevArena.width <= 0 || prevArena.height <= 0 || !player.hasMoved) {
        this.spawnAtBottomCenter(state);
        return;
      }

      const relX = (player.x - prevArena.x) / prevArena.width;
      const relY = (player.y - prevArena.y) / prevArena.height;
      player.x = arena.x + Math.min(Math.max(relX, 0), 1) * arena.width;
      player.y = arena.y + Math.min(Math.max(relY, 0), 1) * arena.height;

      Collision.resolveCircleArena(player, arena);
    },

    update(state, input, dt) {
      const { player, arena } = state;
      if (state.view !== 'arena') {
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

      const move = input.getMoveVector();
      const {
        maxSpeed,
        acceleration,
        turnAccelerationBoost,
        deceleration,
        maxTiltRad,
        tiltSmoothing,
        contactGlowDecay,
      } = CONFIG.player;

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
        if (speed > maxSpeed) {
          const scale = maxSpeed / speed;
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

      // Integrate position and resolve accurate chamfered arena boundary collisions.
      player.x += player.vx * dt;
      player.y += player.vy * dt;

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

    render(ctx, state) {
      if (state.view !== 'arena') return;

      const { player, selectedLevel } = state;
      const accentRgb = selectedLevel.accentRgb;
      const accent = selectedLevel.accent;
      const r = player.radius;
      const s = r / 24; // Normalized visual scale anchored to collision radius.
      const t = player.animTime;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8);
      const hoverY = player.bobOffset * (1 - player.thrust * 0.55);

      this.drawWallContact(ctx, player, accentRgb);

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

      // Main robot body transform (accurate center + idle hover + banking tilt).
      ctx.save();
      ctx.translate(player.x, player.y + hoverY);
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

      ctx.strokeStyle = `rgba(${accentRgb}, 0.72)`;
      ctx.lineWidth = 1.5;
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

      // Central absorption core reactor (chest emblem).
      ctx.save();
      ctx.translate(0, 2.5);

      const coreGlow = ctx.createRadialGradient(0, 0, 1, 0, 0, 9.5);
      coreGlow.addColorStop(0, 'rgba(240, 249, 255, 0.95)');
      coreGlow.addColorStop(0.42, `rgba(${accentRgb}, ${(0.72 + pulse * 0.25).toFixed(3)})`);
      coreGlow.addColorStop(1, `rgba(${accentRgb}, 0)`);
      ctx.fillStyle = coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(224, 242, 254, ${(0.65 + pulse * 0.3).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 + pulse * 0.45, 0, Math.PI * 2);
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

      // Optional collision hitbox visualization (toggle via window.ProjectileAbsorb.setDebugHitbox).
      if (player.debugHitbox) {
        const box = Collision.getPlayerHitbox(player);
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(box.x, box.y, box.radius, 0, Math.PI * 2);
        ctx.stroke();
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
    computeScaledHp(baseHp, levelId) {
      const scale = 1 + Math.max(0, levelId - 1) * CONFIG.enemies.hpScalePerLevel;
      return Math.round((baseHp * scale) / 5) * 5;
    },

    computeRadius(type, arena) {
      const scale = Math.min(1.08, Math.max(0.76, arena.minDimension / 560));
      return Math.round(type.radius * scale);
    },

    createEnemy(state, typeId, slotIndex) {
      const type = ENEMY_TYPES[typeId] || ENEMY_TYPES.drone;
      const slot = ENEMY_SPAWN_SLOTS[slotIndex % ENEMY_SPAWN_SLOTS.length];
      const { arena, player, selectedLevel } = state;
      const maxHp = this.computeScaledHp(type.baseHp, selectedLevel.id);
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
        animTime: slotIndex * 1.15,
        aiTimer: (slotIndex * 0.9) % CONFIG.enemies.dashCycleDuration,
        aiState: 'position',
        spawnProgress: 0,
        hitFlash: 0,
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

        Collision.resolveCircleArena(enemy, arena);
      }
    },

    /**
     * Applies damage to an enemy entity and removes it when HP reaches 0.
     * Ready for future projectile/absorption combat hooks.
     */
    damageEnemy(state, enemyId, amount) {
      const idx = state.enemies.findIndex((e) => e.id === enemyId);
      if (idx === -1 || amount <= 0) return null;

      const enemy = state.enemies[idx];
      enemy.hp = Math.max(0, enemy.hp - amount);
      enemy.hitFlash = 1;

      if (enemy.hp <= 0) {
        state.enemies.splice(idx, 1);
        return { id: enemyId, hp: 0, defeated: true };
      }

      return { id: enemyId, hp: enemy.hp, defeated: false };
    },

    computeAiDesiredVelocity(enemy, type, player, dt) {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;
      const perpX = -dirY * enemy.orbitDir;
      const perpY = dirX * enemy.orbitDir;

      if (enemy.ai === 'orbit') {
        // Drone: closes into preferred orbit band, then weaves and circles the player.
        let radial = 0;
        if (dist > type.preferredRange + type.rangeBand) {
          radial = 0.85;
        } else if (dist < type.preferredRange - type.rangeBand) {
          radial = -0.75;
        } else {
          radial = Math.sin(enemy.animTime * 1.6) * 0.25;
        }

        const dirLen = Math.hypot(dirX * radial + perpX * 0.9, dirY * radial + perpY * 0.9) || 1;
        enemy.aiState = 'orbit';
        return {
          vx: ((dirX * radial + perpX * 0.9) / dirLen) * type.speed,
          vy: ((dirY * radial + perpY * 0.9) / dirLen) * type.speed,
        };
      }

      if (enemy.ai === 'advance') {
        // Sentinel: steady armored pursuit up to its standoff buffer, with subtle lateral drift.
        let radial = 0;
        if (dist > type.preferredRange + type.rangeBand) {
          radial = 1;
        } else if (dist < type.preferredRange - 12) {
          radial = -0.5;
        }
        const sway = Math.sin(enemy.animTime * 1.1) * 0.3;
        enemy.aiState = radial > 0 ? 'advance' : 'hold';
        return {
          vx: (dirX * radial + perpX * sway) * type.speed,
          vy: (dirY * radial + perpY * sway) * type.speed,
        };
      }

      // Striker: cycles between lateral strafing, brief dash telegraph, and forward lunge.
      const { dashCycleDuration, dashWindupStart, dashStart, dashEnd } = CONFIG.enemies;
      enemy.aiTimer = (enemy.aiTimer + dt) % dashCycleDuration;

      if (enemy.aiTimer < dashWindupStart) {
        enemy.aiState = 'strafe';
        let radial = 0;
        if (dist > type.preferredRange + type.rangeBand) radial = 0.72;
        else if (dist < type.preferredRange - type.rangeBand) radial = -0.68;

        const blendX = dirX * radial + perpX * 0.85;
        const blendY = dirY * radial + perpY * 0.85;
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
      if (state.view !== 'arena' || !state.enemies.length) return;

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

        const desired = this.computeAiDesiredVelocity(enemy, type, player, dt);
        const blend = 1 - Math.exp(-(type.accel / type.speed) * dt);
        enemy.vx += (desired.vx - enemy.vx) * blend;
        enemy.vy += (desired.vy - enemy.vy) * blend;

        enemy.x += enemy.vx * dt;
        enemy.y += enemy.vy * dt;
      }

      // Enemy-vs-enemy soft separation so units never stack inside one another.
      for (let i = 0; i < enemies.length; i += 1) {
        for (let j = i + 1; j < enemies.length; j += 1) {
          Collision.resolveCircleOverlap(enemies[i], enemies[j], 0.5, separationPadding);
        }
      }

      // Keep enemies clear of the player hitbox and strictly inside the chamfered arena.
      for (let i = 0; i < enemies.length; i += 1) {
        const enemy = enemies[i];
        Collision.resolveCircleOverlap(enemy, player, 0.85, 2);
        Collision.resolveCircleArena(enemy, arena);
      }

      // Ensure player wasn't nudged out of bounds by enemy separation.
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
      state.arena = this.computeArenaBounds(width, height);

      PlayerSystem.syncToResize(state, prevArena);
      EnemySystem.syncToResize(state, prevArena);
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

      if (!state.player.hasMoved && width >= 440) {
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(${state.selectedLevel.accentRgb}, 0.65)`;
        ctx.fillText('WASD / ARROWS TO MOVE', centerX, y + height - 12);
      }

      const loopLabel = `HOSTILES ${state.enemies.length} · POS ${Math.round(state.player.x - x)},${Math.round(state.player.y - y)}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = CONFIG.palette.textMuted;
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
      EnemyRenderer.render(ctx, state);
      PlayerRenderer.render(ctx, state);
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

      PlayerSystem.update(state, input, dt);
      EnemySystem.update(state, dt);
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

      this.engine.input.setEnabled(false);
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
      this.engine.input.setEnabled(this.engine.state.view === 'arena');

      if (restoreFocus && this.lastFocusedElement) {
        this.lastFocusedElement.focus();
        this.lastFocusedElement = null;
      }
    }

    startGame() {
      this.closeModal(false);
      this.engine.state.view = 'arena';
      PlayerSystem.spawnAtBottomCenter(this.engine.state);
      EnemySystem.spawnWaveForLevel(this.engine.state);
      this.engine.input.setEnabled(true);

      this.elements.menuOverlay?.classList.remove('is-open');
      this.elements.menuOverlay?.setAttribute('aria-hidden', 'true');

      this.elements.arenaHeader?.classList.remove('is-hidden');
      this.elements.arenaHeader?.setAttribute('aria-hidden', 'false');

      // Blur clicked button so Space/Enter won't re-trigger it during play.
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }

    openMenu() {
      this.closeModal(false);
      this.engine.state.view = 'menu';
      this.engine.input.setEnabled(false);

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
      this.input.setEnabled(false);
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

      if (this.state.lastTimestamp === 0) {
        this.state.lastTimestamp = timestamp;
      }

      const rawDt = (timestamp - this.state.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0), CONFIG.timing.maxDeltaSeconds);
      this.state.lastTimestamp = timestamp;

      Simulation.update(this.state, this.input, dt);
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
      this.input.destroy();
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
      enemyTypes: ENEMY_TYPES,
      collision: Collision,
      enemies: Object.freeze({
        list: () => engine.state.enemies.map((e) => ({ ...e })),
        damage: (id, amount) => EnemySystem.damageEnemy(engine.state, id, amount),
        respawn: () => EnemySystem.spawnWaveForLevel(engine.state),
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
