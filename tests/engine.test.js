import test from 'node:test';
import assert from 'node:assert/strict';
import { JuiceEngine } from '../src/engine.js';

test('Pickaxe strike applies hitstop, shake, particles, and breaks ore after 5 hits', () => {
  const engine = new JuiceEngine();
  engine.applyPreset('crunchy_arcade');
  engine.setToy('pickaxe');

  engine.triggerAction();
  assert.ok(engine.hitstopTimer > 0, 'Hitstop should engage on strike');
  assert.ok(engine.shakeMag > 0, 'Camera shake should engage on strike');
  assert.ok(engine.particles.length > 0, 'Particles should spawn on strike');
  assert.equal(engine.pickaxe.oreHp, 4);

  for (let i = 0; i < 4; i++) engine.triggerAction();
  assert.equal(engine.pickaxe.totalBreaks, 1);
  assert.equal(engine.pickaxe.oreHp, engine.pickaxe.oreMaxHp);
});

test('Raw mode zeroes out hitstop, shake, and particle bursts', () => {
  const engine = new JuiceEngine();
  engine.applyPreset('chaos_overdrive');
  engine.rawMode = true;
  engine.setToy('anvil');

  engine.triggerAction();
  assert.equal(engine.hitstopTimer, 0);
  assert.equal(engine.shakeMag, 0);
  assert.equal(engine.particles.length, 0);
});

test('Spring Jump launches, arcs, and lands back on floor', () => {
  const engine = new JuiceEngine();
  engine.setToy('jump');
  engine.triggerAction();
  assert.equal(engine.jumper.grounded, false);
  assert.ok(engine.jumper.vy < 0);

  for (let i = 0; i < 90; i++) engine.step(0.016);
  assert.equal(engine.jumper.grounded, true);
  assert.equal(engine.jumper.y, 340);
});

test('Cave Lantern flares and tracks target coordinates smoothly', () => {
  const engine = new JuiceEngine();
  engine.setToy('lantern');
  engine.lantern.targetX = 620;
  engine.lantern.targetY = 180;
  engine.triggerAction();
  assert.equal(engine.lantern.flare, 1.0);

  for (let i = 0; i < 30; i++) engine.step(0.016);
  assert.ok(engine.lantern.x > 500);
  assert.ok(engine.lantern.flare < 1.0);
});

test('Relic Chest opens with shockwave, popups, particles, and toggles closed', () => {
  const engine = new JuiceEngine();
  engine.setToy('chest');
  engine.triggerAction();
  assert.equal(engine.chest.open, true);
  assert.equal(engine.chest.opens, 1);
  assert.ok(engine.shockwaves.length > 0);
  assert.ok(engine.popups.length > 0);
  assert.ok(engine.particles.length > 0);

  engine.triggerAction();
  assert.equal(engine.chest.open, false);
});

test('Forge Anvil rewards sweet-spot strikes and respects slow-mo timeScale', () => {
  const engine = new JuiceEngine();
  engine.setToy('anvil');
  engine.anvil.heat = 0.75; // inside 65-90% sweet spot
  engine.triggerAction();
  assert.equal(engine.anvil.perfects, 1);

  engine.timeScale = 0.25;
  const before = engine.time;
  engine.step(0.04);
  assert.ok(Math.abs(engine.time - before - 0.01) < 1e-6);
});
