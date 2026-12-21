import { PRESETS, RAW_PARAMS } from './presets.js';

export class JuiceEngine {
  constructor() {
    this.width = 860;
    this.height = 460;
    this.toy = 'pickaxe';
    this.rawMode = false;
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
    this.telemetry = []; // { shake, hitstop, impulse }

    // Toy 1: Pickaxe
    this.pickaxe = {
      swingAngle: -0.9,
      swingVel: 0,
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
      motes: Array.from({ length: 34 }, (_, i) => ({
        x: (i * 97) % 860,
        y: (i * 61) % 460,
        phase: i * 0.7,
        size: 1.5 + (i % 3) * 0.8,
      })),
    };

    // Toy 3: Spring Jump
    this.jumper = {
      x: 430,
      y: 340,
      vx: 0,
      vy: 0,
      grounded: true,
      coyoteTimer: 0,
      scaleX: 1,
      scaleY: 1,
      facing: 1,
      trail: [],
    };

    // Toy 4: Forge Anvil
    this.anvil = {
      hammerAngle: -1.1,
      heat: 0.65,
      ingotScaleX: 1,
      ingotScaleY: 1,
      strikes: 0,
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
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.zoom = 1;
    this.flashAlpha = 0;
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
        bounce: 0.45,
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
      this.soundEvents.push({ type: 'pickaxe', combo: this.pickaxe.combo });
    } else if (this.toy === 'lantern') {
      this.lantern.flare = 1.0;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 0.35);
      this.flashAlpha = Math.min(0.65, (p.flashGlow / 100) * 0.45);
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
      if (this.jumper.grounded || this.jumper.coyoteTimer > 0) {
        this.jumper.vy = -510;
        this.jumper.grounded = false;
        this.jumper.coyoteTimer = 0;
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
    } else if (this.toy === 'anvil') {
      this.anvil.hammerAngle = 0.15;
      this.anvil.heat = Math.min(1, this.anvil.heat + 0.32);
      this.anvil.strikes += 1;

      this.hitstopTimer = p.hitstopMs / 1000;
      this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 1.15);
      this.zoom = 1 + (p.zoomPunch / 100) * 1.1;
      this.flashAlpha = Math.min(1, (p.flashGlow / 100) * 0.9);
      const sq = p.squashAmount / 100;
      this.anvil.ingotScaleX = 1 + sq * 1.15;
      this.anvil.ingotScaleY = Math.max(0.5, 1 - sq * 0.9);

      this.spawnParticles(
        440,
        282,
        Math.round(p.particleCount * 1.2),
        ['#fff4b8', '#ffbb4a', '#ff6e30', '#ffe27a'],
        [130, 420],
        640,
        [0.25, 0.7]
      );
      this.soundEvents.push({ type: 'anvil' });
    }
  }

  step(rawDt) {
    const dt = Math.min(0.05, rawDt);
    this.time += dt;
    const p = this.activeParams;

    // Telemetry sample
    this.telemetry.push({
      shake: Math.min(1, this.shakeMag / 28),
      hitstop: this.hitstopTimer > 0 ? 1 : 0,
      flash: this.flashAlpha,
    });
    if (this.telemetry.length > 110) this.telemetry.shift();

    // Hitstop freeze frame (camera shake still buzzes slightly for tactile grit)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeX = (Math.random() * 2 - 1) * this.shakeMag * 0.7;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeMag * 0.7;
      return;
    }

    // Decay camera shake, zoom, flash
    this.shakeMag *= Math.pow(0.0008, dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;
    this.shakeX = (Math.random() * 2 - 1) * this.shakeMag;
    this.shakeY = (Math.random() * 2 - 1) * this.shakeMag;
    this.zoom += (1 - this.zoom) * Math.min(1, dt * 14);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.8);

    // Update particles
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
      if (pt.y > 382 && pt.gravity > 0) {
        pt.y = 382;
        pt.vy = -pt.vy * pt.bounce;
        pt.vx *= 0.78;
      }
    }

    // Toy updates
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
      const move = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      if (move !== 0) this.jumper.facing = move;
      this.jumper.vx += (move * 290 - this.jumper.vx) * Math.min(1, dt * 14);
      this.jumper.x = Math.max(70, Math.min(this.width - 70, this.jumper.x + this.jumper.vx * dt));

      // Apex hang-time gravity modulation when juiced
      const nearApex = !this.jumper.grounded && Math.abs(this.jumper.vy) < 95;
      const gravity = nearApex && !this.rawMode ? 880 : 1420;
      this.jumper.vy += gravity * dt;
      this.jumper.y += this.jumper.vy * dt;

      if (this.jumper.y >= 340) {
        if (!this.jumper.grounded && this.jumper.vy > 140) {
          const sq = p.squashAmount / 100;
          this.jumper.scaleX = 1 + sq * 1.1;
          this.jumper.scaleY = Math.max(0.58, 1 - sq * 0.9);
          this.shakeMag = Math.max(this.shakeMag, p.cameraShake * 0.35);
          this.spawnParticles(
            this.jumper.x,
            364,
            Math.round(p.particleCount * 0.35),
            ['#cfc8ba', '#9c9588'],
            [30, 120],
            220,
            [0.2, 0.45]
          );
          this.soundEvents.push({ type: 'land' });
        }
        this.jumper.y = 340;
        this.jumper.vy = 0;
        this.jumper.grounded = true;
        this.jumper.coyoteTimer = 0.11;
      } else {
        this.jumper.grounded = false;
        this.jumper.coyoteTimer = Math.max(0, this.jumper.coyoteTimer - dt);
      }

      this.jumper.scaleX += (1 - this.jumper.scaleX) * Math.min(1, dt * 13);
      this.jumper.scaleY += (1 - this.jumper.scaleY) * Math.min(1, dt * 13);

      if (p.trailAmount > 5 && (Math.abs(this.jumper.vx) > 40 || !this.jumper.grounded)) {
        this.jumper.trail.push({ x: this.jumper.x, y: this.jumper.y, alpha: (p.trailAmount / 100) * 0.55 });
        if (this.jumper.trail.length > 14) this.jumper.trail.shift();
      }
      for (let i = this.jumper.trail.length - 1; i >= 0; i--) {
        this.jumper.trail[i].alpha -= dt * 1.8;
        if (this.jumper.trail[i].alpha <= 0) this.jumper.trail.splice(i, 1);
      }
    } else if (this.toy === 'anvil') {
      this.anvil.hammerAngle += (-1.1 - this.anvil.hammerAngle) * Math.min(1, dt * 10);
      this.anvil.heat = Math.max(0.22, this.anvil.heat - dt * 0.11);
      this.anvil.ingotScaleX += (1 - this.anvil.ingotScaleX) * Math.min(1, dt * 14);
      this.anvil.ingotScaleY += (1 - this.anvil.ingotScaleY) * Math.min(1, dt * 14);
    }
  }
}
