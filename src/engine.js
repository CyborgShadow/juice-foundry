import { PRESETS, RAW_PARAMS } from './presets.js';

export class JuiceEngine {
  constructor() {
    this.width = 860;
    this.height = 460;
    this.toy = 'pickaxe';
    this.rawMode = false;
    this.timeScale = 1.0; // 1.0, 0.5, 0.25 slow-mo inspector
    this.params = { ...PRESETS.crunchy_arcade.params };

    // Camera & feel state
    this.time = 0;
    this.hitstopTimer = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeMag = 0;
    this.zoom = 1;
    this.flashAlpha = 0;
    this.particles = [];
    this.shockwaves = []; // { x, y, r, maxR, color, alpha }
    this.popups = []; // { x, y, vy, text, color, life, maxLife, scale }
    this.telemetry = [];

    // Toy 1: Pickaxe
    this.pickaxe = {
      swingAngle: -0.9,
      oreHp: 5,
      oreMaxHp: 5,
      oreScaleX: 1,
      oreScaleY: 1,
      combo: 0,
      comboTimer: 0,
      cracks: 0,
      totalBreaks: 0,
    };

    // Toy 2: Lantern
    this.lantern = {
      x: 430,
      y: 230,
      targetX: 430,
      targetY: 230,
      vx: 0,
      vy: 0,
      flare: 0,
      runes: [
        { x: 145, y: 150, glyph: '◈' },
        { x: 315, y: 118, glyph: '✦' },
        { x: 565, y: 140, glyph: '⟐' },
        { x: 720, y: 175, glyph: '✧' },
        { x: 470, y: 310, glyph: '◇' },
      ],
      motes: Array.from({ length: 38 }, (_, i) => ({
        x: (i * 97) % 860,
        y: (i * 61) % 460,
        phase: i * 0.7,
        size: 1.5 + (i % 3) * 0.8,
      })),
    };

    // Toy 3: Spring Jump (with platforms + respawning coins + jump buffer)
    this.jumper = {
      x: 430,
      y: 340,
      vx: 0,
      vy: 0,
      grounded: true,
      coyoteTimer: 0,
      jumpBuffer: 0,
      scaleX: 1,
      scaleY: 1,
      facing: 1,
      trail: [],
      coinsCollected: 0,
      platforms: [
        { x: 185, y: 280, w: 150, h: 16 },
        { x: 525, y: 245, w: 150, h: 16 },
      ],
      coins: [
        { x: 260, y: 235, taken: false, respawn: 0 },
        { x: 430, y: 175, taken: false, respawn: 0 },
        { x: 600, y: 200, taken: false, respawn: 0 },
      ],
    };

    // Toy 4: Forge Anvil (with heat sweet-spot)
    this.anvil = {
      hammerAngle: -1.1,
      heat: 0.72,
      ingotScaleX: 1,
      ingotScaleY: 1,
      strikes: 0,
      perfects: 0,
    };

    // Toy 5: Relic Chest
    this.chest = {
      open: false,
      lidAngle: 0,
      scaleX: 1,
      scaleY: 1,
      relicY: 290,
      relicAlpha: 0,
      opens: 0,
    };

    this.input = { left: false, right: false, up: false };
    this.soundEvents = [];
  }

  get activeParams() {
    return this.rawMode ? RAW_PARAMS : this.params;
  }

  applyPreset(presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) return;
    this.params = { ...preset.params };
  }

  setToy(toyId) {
    this.toy = toyId;
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.zoom = 1;
    this.flashAlpha = 0;
  }

  addShockwave(x, y, maxR = 120, color = '#6ee7ff') {
    if (this.rawMode) return;
    this.shockwaves.push({ x, y, r: 10, maxR, color, alpha: 0.9 });
  }

  addPopup(x, y, text, color = '#fff2b2') {
    if (this.rawMode) return;
    this.popups.push({ x, y, vy: -75, text, color, life: 0.75, maxLife: 0.75, scale: 1.35 });
  }

  spawnParticles(x, y, count, palette, speedRange = [90, 320], gravity = 520, lifeRange = [0.3, 0.75]) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        size: 2.5 + Math.random() * 4.5,
        color: palette[i % palette.length],
        gravity,
        life: lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0]),
        maxLife: lifeRange[1],
        bounce: 0.52,
      });
    }
  }

  triggerAction() {
    const p = this.activeParams;

    if (this.toy === 'pickaxe') {
      this.pickaxe.swingAngle = 0.52;
      this.pickaxe.combo += 1;
      this.pickaxe.comboTimer = 2.0;
      this.pickaxe.oreHp -= 1;
      const broken = this.pickaxe.oreHp <= 0;
      if (broken) {
        this.pickaxe.totalBreaks += 1;
        this.pickaxe.oreHp = this.pickaxe.oreMaxHp;
        this.pickaxe.cracks = 0;
      } else {
        this.pickaxe.cracks = this.pickaxe.oreMaxHp - this.pickaxe.oreHp;
      }

      const mult = broken ? 1.55 : 1.0;
      this.hitstopTimer = (p.hitstopMs / 1000) * mult;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * mult);
      this.zoom = 1 + (p.zoomPunch / 100) * mult;
      this.flashAlpha = Math.min(1, (p.flashGlow / 100) * (broken ? 1.2 : 0.8));

      const sq = (p.squashAmount / 100) * mult;
      this.pickaxe.oreScaleX = 1 + sq;
      this.pickaxe.oreScaleY = Math.max(0.55, 1 - sq * 0.85);

      const count = Math.round(p.particleCount * mult);
      this.spawnParticles(505, 255, count, ['#7ce8ff', '#b9f5ff', '#f7d070', '#9aa6b2']);
      this.addShockwave(505, 255, broken ? 175 : 95, broken ? '#ffd166' : '#7ce8ff');
      this.addPopup(
        515 + (Math.random() * 24 - 12),
        205,
        broken ? 'SHATTER!' : this.pickaxe.combo >= 4 ? `CRIT x${this.pickaxe.combo}` : '-1',
        broken ? '#ffd166' : '#8ef0ff'
      );
      this.soundEvents.push({ type: 'pickaxe', combo: this.pickaxe.combo });
    } else if (this.toy === 'lantern') {
      this.lantern.flare = 1.0;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 0.35);
      this.flashAlpha = Math.min(0.65, (p.flashGlow / 100) * 0.45);
      this.addShockwave(this.lantern.x, this.lantern.y, 130, '#ffd87a');
      this.spawnParticles(
        this.lantern.x,
        this.lantern.y,
        Math.round(p.particleCount * 0.6),
        ['#ffe08a', '#ffad5c', '#fff3c4'],
        [40, 150],
        -60,
        [0.35, 0.9]
      );
      this.soundEvents.push({ type: 'lantern' });
    } else if (this.toy === 'jump') {
      this.jumper.jumpBuffer = 0.14;
      this.tryExecuteJump();
    } else if (this.toy === 'anvil') {
      this.anvil.hammerAngle = 0.15;
      const isPerfect = this.anvil.heat >= 0.65 && this.anvil.heat <= 0.9;
      if (isPerfect) this.anvil.perfects += 1;
      this.anvil.heat = Math.min(1, this.anvil.heat + 0.24);
      this.anvil.strikes += 1;

      const mult = isPerfect ? 1.35 : 1.0;
      this.hitstopTimer = (p.hitstopMs / 1000) * mult;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 1.15 * mult);
      this.zoom = 1 + (p.zoomPunch / 100) * 1.1 * mult;
      this.flashAlpha = Math.min(1, (p.flashGlow / 100) * (isPerfect ? 1.15 : 0.85));
      const sq = (p.squashAmount / 100) * mult;
      this.anvil.ingotScaleX = 1 + sq * 1.15;
      this.anvil.ingotScaleY = Math.max(0.5, 1 - sq * 0.9);

      this.spawnParticles(
        440,
        282,
        Math.round(p.particleCount * 1.2 * mult),
        ['#fff4b8', '#ffbb4a', '#ff6e30', '#ffe27a'],
        [130, 440],
        640,
        [0.25, 0.72]
      );
      this.addShockwave(440, 282, isPerfect ? 165 : 100, isPerfect ? '#ffe27a' : '#ff8c42');
      this.addPopup(440, 235, isPerfect ? 'PERFECT FORGE!' : 'CLANG!', isPerfect ? '#ffe27a' : '#ffad66');
      this.soundEvents.push({ type: 'anvil' });
    } else if (this.toy === 'chest') {
      if (this.chest.open) {
        this.chest.open = false;
        this.chest.lidAngle = 0;
        this.chest.relicAlpha = 0;
        this.chest.relicY = 290;
        return;
      }
      this.chest.open = true;
      this.chest.opens += 1;
      this.chest.relicY = 295;
      this.chest.relicAlpha = 1;
      this.hitstopTimer = (p.hitstopMs / 1000) * 1.2;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 1.1);
      this.zoom = 1 + (p.zoomPunch / 100) * 1.2;
      this.flashAlpha = Math.min(1, (p.flashGlow / 100) * 1.1);

      const sq = p.squashAmount / 100;
      this.chest.scaleX = 1 + sq * 1.1;
      this.chest.scaleY = Math.max(0.55, 1 - sq * 0.85);

      this.spawnParticles(
        430,
        275,
        Math.round(p.particleCount * 1.4),
        ['#ffe066', '#ffd166', '#6ee7ff', '#7ef2b8'],
        [120, 380],
        580,
        [0.4, 0.95]
      );
      this.addShockwave(430, 275, 180, '#ffe066');
      this.addPopup(430, 210, 'ARTIFACT FOUND!', '#7ef2b8');
      this.soundEvents.push({ type: 'chest' });
    }
  }

  tryExecuteJump() {
    const p = this.activeParams;
    if (this.jumper.grounded || this.jumper.coyoteTimer > 0) {
      this.jumper.vy = -530;
      this.jumper.grounded = false;
      this.jumper.coyoteTimer = 0;
      this.jumper.jumpBuffer = 0;
      const sq = p.squashAmount / 100;
      this.jumper.scaleX = Math.max(0.62, 1 - sq * 0.85);
      this.jumper.scaleY = 1 + sq * 1.1;
      this.zoom = 1 + (p.zoomPunch / 100) * 0.45;
      this.spawnParticles(
        this.jumper.x,
        this.jumper.y + 24,
        Math.round(p.particleCount * 0.45),
        ['#d8d2c5', '#b8b0a0', '#f4d58d'],
        [40, 140],
        240,
        [0.2, 0.5]
      );
      this.soundEvents.push({ type: 'jump' });
    }
  }

  step(rawDt) {
    const dt = Math.min(0.05, rawDt) * this.timeScale;
    this.time += dt;
    const p = this.activeParams;

    this.telemetry.push({
      shake: Math.min(1, this.shakeMag / 28),
      hitstop: this.hitstopTimer > 0 ? 1 : 0,
      flash: this.flashAlpha,
    });
    if (this.telemetry.length > 110) this.telemetry.shift();

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeX = (Math.random() * 2 - 1) * this.shakeMag * 0.7;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeMag * 0.7;
      return;
    }

    this.shakeMag *= Math.pow(0.0008, dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;
    this.shakeX = (Math.random() * 2 - 1) * this.shakeMag;
    this.shakeY = (Math.random() * 2 - 1) * this.shakeMag;
    this.zoom += (1 - this.zoom) * Math.min(1, dt * 14);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.8);

    // Shockwaves & popups
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.r += dt * 360;
      sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
      if (sw.r >= sw.maxR) this.shockwaves.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.08, dt);
      pop.scale += (1 - pop.scale) * Math.min(1, dt * 16);
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.y > 366 && pt.gravity > 0) {
        pt.y = 366;
        pt.vy = -pt.vy * pt.bounce;
        pt.vx *= 0.78;
      }
    }

    if (this.toy === 'pickaxe') {
      this.pickaxe.swingAngle += (-0.9 - this.pickaxe.swingAngle) * Math.min(1, dt * 11);
      this.pickaxe.oreScaleX += (1 - this.pickaxe.oreScaleX) * Math.min(1, dt * 15);
      this.pickaxe.oreScaleY += (1 - this.pickaxe.oreScaleY) * Math.min(1, dt * 15);
      if (this.pickaxe.comboTimer > 0) {
        this.pickaxe.comboTimer -= dt;
        if (this.pickaxe.comboTimer <= 0) this.pickaxe.combo = 0;
      }
    } else if (this.toy === 'lantern') {
      const moveSpd = 260;
      if (this.input.left) this.lantern.targetX -= moveSpd * dt;
      if (this.input.right) this.lantern.targetX += moveSpd * dt;
      if (this.input.up) this.lantern.targetY -= moveSpd * dt;
      this.lantern.targetX = Math.max(80, Math.min(this.width - 80, this.lantern.targetX));
      this.lantern.targetY = Math.max(70, Math.min(this.height - 90, this.lantern.targetY));

      const spring = 10;
      this.lantern.vx = (this.lantern.targetX - this.lantern.x) * spring;
      this.lantern.vy = (this.lantern.targetY - this.lantern.y) * spring;
      this.lantern.x += this.lantern.vx * dt;
      this.lantern.y += this.lantern.vy * dt;
      this.lantern.flare = Math.max(0, this.lantern.flare - dt * 2.2);
    } else if (this.toy === 'jump') {
      const jm = this.jumper;
      const move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      if (move !== 0) jm.facing = move;
      jm.vx += (move * 295 - jm.vx) * Math.min(1, dt * 14);
      jm.x = Math.max(70, Math.min(this.width - 70, jm.x + jm.vx * dt));

      const prevY = jm.y;
      const nearApex = !jm.grounded && Math.abs(jm.vy) < 95;
      const gravity = nearApex && !this.rawMode ? 860 : 1420;
      jm.vy += gravity * dt;
      jm.y += jm.vy * dt;

      let landedY = null;
      // Check elevated platforms (one-way from above)
      if (jm.vy >= 0) {
        for (const pl of jm.platforms) {
          const withinX = jm.x >= pl.x - 12 && jm.x <= pl.x + pl.w + 12;
          if (withinX && prevY + 26 <= pl.y + 4 && jm.y + 26 >= pl.y) {
            landedY = pl.y - 26;
          }
        }
      }
      if (jm.y >= 340) landedY = 340;

      if (landedY !== null) {
        if (!jm.grounded && jm.vy > 140) {
          const sq = p.squashAmount / 100;
          jm.scaleX = 1 + sq * 1.1;
          jm.scaleY = Math.max(0.58, 1 - sq * 0.9);
          this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 0.35);
          this.spawnParticles(
            jm.x,
            landedY + 24,
            Math.round(p.particleCount * 0.35),
            ['#cfc8ba', '#9c9588'],
            [30, 120],
            220,
            [0.2, 0.45]
          );
          this.soundEvents.push({ type: 'land' });
        }
        jm.y = landedY;
        jm.vy = 0;
        jm.grounded = true;
        jm.coyoteTimer = 0.12;
        if (jm.jumpBuffer > 0) this.tryExecuteJump();
      } else {
        jm.grounded = false;
        jm.coyoteTimer = Math.max(0, jm.coyoteTimer - dt);
      }

      if (jm.jumpBuffer > 0) jm.jumpBuffer = Math.max(0, jm.jumpBuffer - dt);
      jm.scaleX += (1 - jm.scaleX) * Math.min(1, dt * 13);
      jm.scaleY += (1 - jm.scaleY) * Math.min(1, dt * 13);

      // Coin pickups + respawn
      for (const coin of jm.coins) {
        if (coin.taken) {
          coin.respawn -= dt;
          if (coin.respawn <= 0) coin.taken = false;
        } else if (Math.hypot(jm.x - coin.x, jm.y - coin.y) < 30) {
          coin.taken = true;
          coin.respawn = 3.2;
          jm.coinsCollected += 1;
          this.spawnParticles(coin.x, coin.y, Math.round(p.particleCount * 0.5), ['#ffe066', '#fff6c2'], [60, 180], 260);
          this.addShockwave(coin.x, coin.y, 65, '#ffe066');
          this.addPopup(coin.x, coin.y - 12, '+10', '#ffe066');
          this.soundEvents.push({ type: 'coin', streak: jm.coinsCollected });
        }
      }

      if (p.trailAmount > 5 && (Math.abs(jm.vx) > 40 || !jm.grounded)) {
        jm.trail.push({ x: jm.x, y: jm.y, alpha: (p.trailAmount / 100) * 0.55 });
        if (jm.trail.length > 14) jm.trail.shift();
      }
      for (let i = jm.trail.length - 1; i >= 0; i--) {
        jm.trail[i].alpha -= dt * 1.8;
        if (jm.trail[i].alpha <= 0) jm.trail.splice(i, 1);
      }
    } else if (this.toy === 'anvil') {
      this.anvil.hammerAngle += (-1.1 - this.anvil.hammerAngle) * Math.min(1, dt * 10);
      this.anvil.heat = Math.max(0.22, this.anvil.heat - dt * 0.14);
      this.anvil.ingotScaleX += (1 - this.anvil.ingotScaleX) * Math.min(1, dt * 14);
      this.anvil.ingotScaleY += (1 - this.anvil.ingotScaleY) * Math.min(1, dt * 14);
    } else if (this.toy === 'chest') {
      const targetLid = this.chest.open ? -1.25 : 0;
      this.chest.lidAngle += (targetLid - this.chest.lidAngle) * Math.min(1, dt * 11);
      this.chest.scaleX += (1 - this.chest.scaleX) * Math.min(1, dt * 13);
      this.chest.scaleY += (1 - this.chest.scaleY) * Math.min(1, dt * 13);
      if (this.chest.open) {
        this.chest.relicY += (195 + Math.sin(this.time * 3.6) * 8 - this.chest.relicY) * Math.min(1, dt * 5);
      }
    }
  }
}
