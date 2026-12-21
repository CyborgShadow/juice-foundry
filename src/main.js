import { PARAM_DEFS, PRESETS, TOYS } from './presets.js';
import { JuiceEngine } from './engine.js';
import { FoleySynth } from './synth.js';
import { FoundryRenderer } from './renderer.js';

const engine = new JuiceEngine();
const synth = new FoleySynth();

const canvas = document.getElementById('stage');
const scopeCanvas = document.getElementById('scope');
const renderer = new FoundryRenderer(canvas, scopeCanvas);

const toyTabsEl = document.getElementById('toy-tabs');
const toyHintEl = document.getElementById('toy-hint');
const presetRowEl = document.getElementById('preset-row');
const slidersEl = document.getElementById('sliders-container');
const abBtn = document.getElementById('btn-ab');
const muteBtn = document.getElementById('btn-mute');
const copyBtn = document.getElementById('btn-copy');
const randBtn = document.getElementById('btn-rand');
const slowButtons = Array.from(document.querySelectorAll('[data-timescale]'));

let activePreset = 'crunchy_arcade';

function buildToyTabs() {
  toyTabsEl.innerHTML = '';
  for (const toy of TOYS) {
    const btn = document.createElement('button');
    btn.textContent = toy.name;
    btn.className = engine.toy === toy.id ? 'active' : '';
    btn.addEventListener('click', () => {
      engine.setToy(toy.id);
      buildToyTabs();
      updateHint();
    });
    toyTabsEl.appendChild(btn);
  }
}

function updateHint() {
  const toy = TOYS.find((t) => t.id === engine.toy);
  toyHintEl.textContent = toy ? toy.hint : '';
}

function buildPresets() {
  presetRowEl.innerHTML = '';
  for (const [key, preset] of Object.entries(PRESETS)) {
    const btn = document.createElement('button');
    btn.textContent = preset.name;
    btn.className = activePreset === key ? 'active' : '';
    btn.addEventListener('click', () => {
      activePreset = key;
      engine.rawMode = false;
      engine.applyPreset(key);
      updateAbButton();
      buildPresets();
      buildSliders();
    });
    presetRowEl.appendChild(btn);
  }
}

function buildSliders() {
  slidersEl.innerHTML = '';
  const groups = [...new Set(PARAM_DEFS.map((d) => d.group))];

  for (const groupName of groups) {
    const section = document.createElement('div');
    section.className = 'slider-group';
    const heading = document.createElement('h4');
    heading.textContent = groupName;
    section.appendChild(heading);

    for (const def of PARAM_DEFS.filter((d) => d.group === groupName)) {
      const row = document.createElement('label');
      row.className = 'slider-row';
      const val = engine.params[def.key];

      const top = document.createElement('div');
      top.className = 'slider-top';
      const nameSpan = document.createElement('span');
      nameSpan.textContent = def.label;
      const valSpan = document.createElement('span');
      valSpan.className = 'slider-val';
      valSpan.textContent = `${val}${def.unit}`;
      top.append(nameSpan, valSpan);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(def.min);
      input.max = String(def.max);
      input.step = String(def.step);
      input.value = String(val);
      input.addEventListener('input', () => {
        const num = Number(input.value);
        engine.params[def.key] = num;
        valSpan.textContent = `${num}${def.unit}`;
        activePreset = null;
        buildPresets();
      });

      row.append(top, input);
      section.appendChild(row);
    }
    slidersEl.appendChild(section);
  }
}

function updateAbButton() {
  abBtn.textContent = engine.rawMode ? 'RAW (0% Juice) — Press Tab' : 'JUICED — Press Tab for Raw';
  abBtn.classList.toggle('raw-active', engine.rawMode);
}

abBtn.addEventListener('click', () => {
  engine.rawMode = !engine.rawMode;
  updateAbButton();
});

slowButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    engine.timeScale = Number(btn.dataset.timescale);
    slowButtons.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

randBtn.addEventListener('click', () => {
  engine.rawMode = false;
  activePreset = null;
  for (const def of PARAM_DEFS) {
    const steps = Math.round((def.max - def.min) / def.step);
    const picked = def.min + Math.floor(Math.random() * (steps + 1)) * def.step;
    engine.params[def.key] = Number(picked.toFixed(2));
  }
  updateAbButton();
  buildPresets();
  buildSliders();
});

muteBtn.addEventListener('click', () => {
  synth.muted = !synth.muted;
  muteBtn.textContent = synth.muted ? 'Audio: Off' : 'Audio: On';
});

copyBtn.addEventListener('click', async () => {
  const payload = JSON.stringify({ toy: engine.toy, params: engine.params }, null, 2);
  try {
    await navigator.clipboard.writeText(payload);
    copyBtn.textContent = 'Copied JSON!';
    setTimeout(() => (copyBtn.textContent = 'Copy Preset JSON'), 1400);
  } catch {
    copyBtn.textContent = 'Check Console';
    console.log(payload);
    setTimeout(() => (copyBtn.textContent = 'Copy Preset JSON'), 1400);
  }
});

canvas.addEventListener('pointerdown', (evt) => {
  synth.ensureContext();
  const rect = canvas.getBoundingClientRect();
  const x = ((evt.clientX - rect.left) / rect.width) * engine.width;
  const y = ((evt.clientY - rect.top) / rect.height) * engine.height;
  if (engine.toy === 'lantern') {
    engine.lantern.targetX = x;
    engine.lantern.targetY = y;
  }
  engine.triggerAction();
});

canvas.addEventListener('pointermove', (evt) => {
  if (engine.toy !== 'lantern') return;
  const rect = canvas.getBoundingClientRect();
  engine.lantern.targetX = ((evt.clientX - rect.left) / rect.width) * engine.width;
  engine.lantern.targetY = ((evt.clientY - rect.top) / rect.height) * engine.height;
});

window.addEventListener('keydown', (evt) => {
  if (evt.code === 'Tab') {
    evt.preventDefault();
    engine.rawMode = !engine.rawMode;
    updateAbButton();
    return;
  }
  if (evt.code === 'Space') {
    evt.preventDefault();
    synth.ensureContext();
    engine.triggerAction();
  }
  if (evt.code === 'ArrowLeft' || evt.code === 'KeyA') engine.input.left = true;
  if (evt.code === 'ArrowRight' || evt.code === 'KeyD') engine.input.right = true;
  if (evt.code === 'ArrowUp' || evt.code === 'KeyW') {
    engine.input.up = true;
    if (engine.toy === 'jump') {
      synth.ensureContext();
      engine.triggerAction();
    }
  }
});

window.addEventListener('keyup', (evt) => {
  if (evt.code === 'ArrowLeft' || evt.code === 'KeyA') engine.input.left = false;
  if (evt.code === 'ArrowRight' || evt.code === 'KeyD') engine.input.right = false;
  if (evt.code === 'ArrowUp' || evt.code === 'KeyW') engine.input.up = false;
});

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;

  engine.step(dt);

  while (engine.soundEvents.length > 0) {
    const ev = engine.soundEvents.shift();
    if (ev.type === 'pickaxe') synth.playPickaxe(engine.params, ev.combo, engine.rawMode);
    else if (ev.type === 'jump') synth.playJump(engine.params, engine.rawMode);
    else if (ev.type === 'land') synth.playLand(engine.params, engine.rawMode);
    else if (ev.type === 'anvil') synth.playAnvil(engine.params, engine.rawMode);
    else if (ev.type === 'lantern') synth.playLanternFlare(engine.params, engine.rawMode);
    else if (ev.type === 'coin') synth.playCoin(engine.params, ev.streak, engine.rawMode);
    else if (ev.type === 'chest') synth.playChestOpen(engine.params, engine.rawMode);
  }

  renderer.render(engine);
  requestAnimationFrame(loop);
}

buildToyTabs();
updateHint();
buildPresets();
buildSliders();
updateAbButton();
requestAnimationFrame(loop);
