export const PARAM_DEFS = [
  { key: 'hitstopMs', label: 'Hitstop', unit: 'ms', min: 0, max: 140, step: 5, group: 'Impact & Timing' },
  { key: 'cameraShake', label: 'Camera Shake', unit: 'px', min: 0, max: 28, step: 1, group: 'Impact & Timing' },
  { key: 'zoomPunch', label: 'Zoom Punch', unit: '%', min: 0, max: 14, step: 0.5, group: 'Impact & Timing' },
  { key: 'squashAmount', label: 'Squash & Recoil', unit: '%', min: 0, max: 45, step: 1, group: 'Impact & Timing' },
  { key: 'particleCount', label: 'Particle Burst', unit: '', min: 0, max: 60, step: 2, group: 'Visuals & Light' },
  { key: 'flashGlow', label: 'Flash & Bloom', unit: '%', min: 0, max: 100, step: 5, group: 'Visuals & Light' },
  { key: 'flickerChaos', label: 'Light Flicker', unit: '%', min: 0, max: 100, step: 5, group: 'Visuals & Light' },
  { key: 'trailAmount', label: 'Dust & Trails', unit: '%', min: 0, max: 100, step: 5, group: 'Visuals & Light' },
  { key: 'audioPitch', label: 'Foley Pitch', unit: 'x', min: 0.5, max: 1.8, step: 0.05, group: 'Procedural Foley' },
  { key: 'harmonicBright', label: 'Harmonic Shine', unit: '%', min: 0, max: 100, step: 5, group: 'Procedural Foley' },
];

export const RAW_PARAMS = {
  hitstopMs: 0,
  cameraShake: 0,
  zoomPunch: 0,
  squashAmount: 0,
  particleCount: 0,
  flashGlow: 0,
  flickerChaos: 0,
  trailAmount: 0,
  audioPitch: 1.0,
  harmonicBright: 0,
};

export const PRESETS = {
  crunchy_arcade: {
    name: 'Crunchy Arcade',
    params: {
      hitstopMs: 45,
      cameraShake: 12,
      zoomPunch: 4.5,
      squashAmount: 24,
      particleCount: 28,
      flashGlow: 75,
      flickerChaos: 35,
      trailAmount: 65,
      audioPitch: 1.1,
      harmonicBright: 75,
    },
  },
  cozy_tactile: {
    name: 'Cozy Tactile',
    params: {
      hitstopMs: 25,
      cameraShake: 5,
      zoomPunch: 2,
      squashAmount: 18,
      particleCount: 16,
      flashGlow: 50,
      flickerChaos: 45,
      trailAmount: 55,
      audioPitch: 0.95,
      harmonicBright: 45,
    },
  },
  heavy_impact: {
    name: 'Heavy Impact',
    params: {
      hitstopMs: 85,
      cameraShake: 20,
      zoomPunch: 8.5,
      squashAmount: 32,
      particleCount: 38,
      flashGlow: 90,
      flickerChaos: 25,
      trailAmount: 80,
      audioPitch: 0.72,
      harmonicBright: 55,
    },
  },
  flat_prototype: {
    name: 'Flat Prototype',
    params: { ...RAW_PARAMS },
  },
  chaos_overdrive: {
    name: 'Chaos Overdrive',
    params: {
      hitstopMs: 110,
      cameraShake: 26,
      zoomPunch: 12,
      squashAmount: 42,
      particleCount: 58,
      flashGlow: 100,
      flickerChaos: 95,
      trailAmount: 100,
      audioPitch: 1.45,
      harmonicBright: 100,
    },
  },
};

export const TOYS = [
  {
    id: 'pickaxe',
    name: 'Pickaxe Strike',
    hint: 'Click anywhere or press Space to strike the glowing crystal vein.',
  },
  {
    id: 'lantern',
    name: 'Cave Lantern',
    hint: 'Move mouse or WASD/Arrows to carry the lantern through the dark cavern. Click to flare the wick.',
  },
  {
    id: 'jump',
    name: 'Spring Jump',
    hint: 'Press Space / W / Up (or click) to jump, A / D or Left / Right to run.',
  },
  {
    id: 'anvil',
    name: 'Forge Anvil',
    hint: 'Click or press Space to hammer hot steel. Hit inside the golden heat sweet-spot for a PERFECT strike!',
  },
  {
    id: 'chest',
    name: 'Relic Chest',
    hint: 'Click or press Space to burst open the relic chest (or reset it) with coin physics and fanfare.',
  },
];
