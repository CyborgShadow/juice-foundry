export class FoundryRenderer {
  constructor(canvas, scopeCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scopeCanvas = scopeCanvas;
    this.sctx = scopeCanvas.getContext('2d');
  }

  render(engine) {
    const ctx = this.ctx;
    const W = engine.width;
    const H = engine.height;
    const p = engine.activeParams;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    ctx.translate(W / 2 + engine.shakeX, H / 2 + engine.shakeY);
    ctx.scale(engine.zoom, engine.zoom);
    ctx.translate(-W / 2, -H / 2);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (engine.toy === 'lantern') {
      bg.addColorStop(0, '#090b10');
      bg.addColorStop(1, '#131820');
    } else if (engine.toy === 'anvil') {
      bg.addColorStop(0, '#181112');
      bg.addColorStop(1, '#261816');
    } else if (engine.toy === 'jump') {
      bg.addColorStop(0, '#141c28');
      bg.addColorStop(1, '#1f2b3a');
    } else if (engine.toy === 'chest') {
      bg.addColorStop(0, '#131122');
      bg.addColorStop(1, '#1e1b30');
    } else {
      bg.addColorStop(0, '#10151e');
      bg.addColorStop(1, '#1b2230');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(-40, -40, W + 80, H + 80);

    if (engine.toy !== 'lantern') {
      ctx.fillStyle = '#252a34';
      ctx.fillRect(-40, 368, W + 80, 120);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 368);
      ctx.lineTo(W + 40, 368);
      ctx.stroke();
    }

    if (engine.toy === 'pickaxe') this.drawPickaxeToy(ctx, engine, p);
    else if (engine.toy === 'lantern') this.drawLanternToy(ctx, engine, p);
    else if (engine.toy === 'jump') this.drawJumpToy(ctx, engine, p);
    else if (engine.toy === 'anvil') this.drawAnvilToy(ctx, engine, p);
    else if (engine.toy === 'chest') this.drawChestToy(ctx, engine, p);

    // Shockwave rings
    for (const sw of engine.shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha * 0.85;
      ctx.lineWidth = 3 * sw.alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const pt of engine.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating popups
    for (const pop of engine.popups) {
      const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife));
      ctx.save();
      ctx.translate(pop.x, pop.y);
      ctx.scale(pop.scale, pop.scale);
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(pop.text, 1.5, 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    // Impact flash overlay
    if (engine.flashAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 240, 200, ${engine.flashAlpha * 0.24})`;
      ctx.fillRect(-40, -40, W + 80, H + 80);
      ctx.restore();
    }

    ctx.restore();

    // Watermark badges
    ctx.save();
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillStyle = engine.rawMode ? 'rgba(235, 110, 110, 0.9)' : 'rgba(126, 232, 168, 0.9)';
    ctx.fillText(
      `${engine.rawMode ? 'MODE: RAW (0% JUICE)' : 'MODE: JUICED'}   SPEED: ${engine.timeScale}x`,
      16,
      24
    );
    ctx.restore();

    this.renderScope(engine);
  }

  drawPickaxeToy(ctx, engine, p) {
    const pk = engine.pickaxe;

    ctx.save();
    ctx.translate(520, 295);
    ctx.scale(pk.oreScaleX, pk.oreScaleY);

    if (p.flashGlow > 0) {
      const g = ctx.createRadialGradient(0, -35, 10, 0, -35, 135);
      g.addColorStop(0, `rgba(110, 230, 255, ${(p.flashGlow / 100) * 0.34})`);
      g.addColorStop(1, 'rgba(110, 230, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -35, 135, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#485263';
    ctx.beginPath();
    ctx.moveTo(-78, 73);
    ctx.lineTo(-65, -24);
    ctx.lineTo(-10, -76);
    ctx.lineTo(66, -42);
    ctx.lineTo(84, 73);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6c7a91';
    ctx.lineWidth = 2;
    ctx.stroke();

    const shards = [
      { x: -24, y: -32, rot: -0.35, h: 42 },
      { x: 14, y: -44, rot: 0.2, h: 52 },
      { x: 42, y: -12, rot: 0.65, h: 36 },
    ];
    for (const s of shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = '#6ee7ff';
      ctx.beginPath();
      ctx.moveTo(0, -s.h);
      ctx.lineTo(12, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(0, -s.h);
      ctx.lineTo(5, -4);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = '#1b2029';
    ctx.lineWidth = 2.5;
    for (let c = 0; c < pk.cracks; c++) {
      ctx.beginPath();
      ctx.moveTo(-15 + c * 10, -10 + c * 5);
      ctx.lineTo(-30 + c * 14, 15 + c * 4);
      ctx.lineTo(-12 + c * 16, 38);
      ctx.stroke();
    }
    ctx.restore();

    // Swing arc smear when striking
    if (!engine.rawMode && pk.swingAngle > -0.35 && p.trailAmount > 10) {
      ctx.save();
      ctx.translate(360, 275);
      ctx.strokeStyle = `rgba(180, 240, 255, ${(p.trailAmount / 100) * 0.42})`;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(0, 0, 136, -1.55, pk.swingAngle - 1.15);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(360, 275);
    ctx.rotate(pk.swingAngle);
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(-7, -145, 14, 165);
    ctx.fillStyle = '#cfd8e3';
    ctx.beginPath();
    ctx.moveTo(-64, -135);
    ctx.quadraticCurveTo(0, -162, 68, -130);
    ctx.lineTo(52, -118);
    ctx.quadraticCurveTo(0, -138, -52, -124);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#dce6f2';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(`VEIN HP: ${pk.oreHp}/${pk.oreMaxHp}   COMBO: x${pk.combo}   SHATTERED: ${pk.totalBreaks}`, 16, 442);
  }

  drawLanternToy(ctx, engine, p) {
    const lt = engine.lantern;
    const chaos = p.flickerChaos / 100;
    const flicker =
      1 +
      (Math.sin(engine.time * 13) * 0.06 +
        Math.sin(engine.time * 29) * 0.04 +
        Math.cos(engine.time * 47) * 0.03) *
        chaos;
    const radius = (170 + (p.flashGlow / 100) * 150 + lt.flare * 120) * flicker;

    // Hidden glowing cave runes revealed by lantern proximity
    for (const rune of lt.runes) {
      const dist = Math.hypot(rune.x - lt.x, rune.y - lt.y);
      const lit = Math.max(0, 1 - dist / (radius * 0.95));
      if (lit > 0.05) {
        ctx.save();
        ctx.fillStyle = `rgba(126, 232, 255, ${lit * 0.9})`;
        ctx.font = '700 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rune.glyph, rune.x, rune.y);
        ctx.restore();
      }
    }

    const pillars = [
      { x: 160, y: 310, w: 58, h: 170 },
      { x: 340, y: 350, w: 46, h: 130 },
      { x: 640, y: 325, w: 66, h: 155 },
      { x: 750, y: 270, w: 50, h: 210 },
    ];
    for (const pl of pillars) {
      const dx = pl.x - lt.x;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.beginPath();
      ctx.moveTo(pl.x - pl.w / 2, pl.y);
      ctx.lineTo(pl.x + pl.w / 2, pl.y);
      ctx.lineTo(pl.x + pl.w / 2 + dx * 0.55, 480);
      ctx.lineTo(pl.x - pl.w / 2 + dx * 0.55, 480);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#252c38';
      ctx.fillRect(pl.x - pl.w / 2, pl.y, pl.w, pl.h);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(lt.x, lt.y, 8, lt.x, lt.y, radius);
    g.addColorStop(0, `rgba(255, 224, 140, ${0.72 + lt.flare * 0.25})`);
    g.addColorStop(0.38, 'rgba(248, 154, 68, 0.34)');
    g.addColorStop(0.75, 'rgba(180, 74, 34, 0.09)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lt.x, lt.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p.trailAmount > 0) {
      for (const m of lt.motes) {
        const mx = (m.x + Math.sin(engine.time * 0.8 + m.phase) * 20 + engine.width) % engine.width;
        const my = (m.y + Math.cos(engine.time * 0.6 + m.phase) * 14 + engine.height) % engine.height;
        const dist = Math.hypot(mx - lt.x, my - lt.y);
        const lit = Math.max(0, 1 - dist / radius);
        if (lit > 0.02) {
          ctx.fillStyle = `rgba(255, 232, 168, ${lit * (p.trailAmount / 100) * 0.9})`;
          ctx.beginPath();
          ctx.arc(mx, my, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.save();
    ctx.translate(lt.x, lt.y);
    ctx.rotate(Math.max(-0.35, Math.min(0.35, -lt.vx * 0.0012)));
    ctx.fillStyle = '#3a3228';
    ctx.fillRect(-10, -18, 20, 6);
    ctx.fillRect(-12, 14, 24, 6);
    ctx.fillStyle = '#ffdf85';
    ctx.fillRect(-8, -12, 16, 26);
    ctx.strokeStyle = '#9c7c48';
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -12, 18, 26);
    ctx.restore();
  }

  drawJumpToy(ctx, engine, p) {
    const jm = engine.jumper;

    // Elevated stepping platforms
    for (const pl of jm.platforms) {
      ctx.fillStyle = '#334154';
      ctx.beginPath();
      ctx.roundRect(pl.x, pl.y, pl.w, pl.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#6ee7ff';
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Collectible spinning coins
    for (const coin of jm.coins) {
      if (coin.taken) continue;
      const bob = Math.sin(engine.time * 4 + coin.x) * 4;
      const spin = 0.55 + 0.45 * Math.abs(Math.cos(engine.time * 3.2 + coin.x));
      ctx.save();
      ctx.translate(coin.x, coin.y + bob);
      ctx.scale(spin, 1);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const tr of jm.trail) {
      ctx.save();
      ctx.globalAlpha = tr.alpha * 0.45;
      ctx.fillStyle = '#7ce8ff';
      ctx.beginPath();
      ctx.roundRect(tr.x - 16, tr.y - 24, 32, 48, 10);
      ctx.fill();
      ctx.restore();
    }

    const heightAbove = Math.max(0, 340 - jm.y);
    const shadowScale = Math.max(0.35, 1 - heightAbove / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(jm.x, 368, 22 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(jm.x, jm.y + 26);
    ctx.scale(jm.scaleX, jm.scaleY);

    ctx.fillStyle = '#5ee3b8';
    ctx.beginPath();
    ctx.roundRect(-18, -50, 36, 50, 12);
    ctx.fill();

    ctx.fillStyle = '#132026';
    const ex = jm.facing * 5;
    ctx.beginPath();
    ctx.arc(-5 + ex, -32, 3.2, 0, Math.PI * 2);
    ctx.arc(7 + ex, -32, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#dce6f2';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(`GROUNDED: ${jm.grounded ? 'YES' : 'AIR'}   VELOCITY Y: ${Math.round(jm.vy)}   COINS: ${jm.coinsCollected}`, 16, 442);
  }

  drawAnvilToy(ctx, engine, p) {
    const an = engine.anvil;

    // Heat sweet-spot gauge above anvil
    const gx = 320;
    const gy = 80;
    const gw = 220;
    ctx.fillStyle = 'rgba(20, 24, 30, 0.8)';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, 16, 8);
    ctx.fill();
    // Golden sweet-spot band (65%..90%)
    ctx.fillStyle = 'rgba(255, 220, 100, 0.35)';
    ctx.fillRect(gx + gw * 0.65, gy, gw * 0.25, 16);
    // Current heat bar
    ctx.fillStyle = an.heat >= 0.65 && an.heat <= 0.9 ? '#ffe27a' : '#ff7a3d';
    ctx.beginPath();
    ctx.roundRect(gx + 2, gy + 2, Math.max(6, (gw - 4) * an.heat), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#cfd8e3';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText('HEAT SWEET-SPOT (65–90%)', gx, gy - 6);

    ctx.fillStyle = '#3c414d';
    ctx.beginPath();
    ctx.moveTo(310, 368);
    ctx.lineTo(355, 318);
    ctx.lineTo(325, 290);
    ctx.lineTo(540, 290);
    ctx.lineTo(585, 304);
    ctx.lineTo(520, 326);
    ctx.lineTo(548, 368);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#626a7a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(440, 286);
    ctx.scale(an.ingotScaleX, an.ingotScaleY);

    if (p.flashGlow > 0) {
      const g = ctx.createRadialGradient(0, -6, 6, 0, -6, 130);
      g.addColorStop(0, `rgba(255, 145, 50, ${an.heat * (p.flashGlow / 100) * 0.55})`);
      g.addColorStop(1, 'rgba(255, 100, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -6, 130, 0, Math.PI * 2);
      ctx.fill();
    }

    const r = Math.round(130 + an.heat * 125);
    const gr = Math.round(45 + an.heat * 165);
    const b = Math.round(35 + Math.max(0, an.heat - 0.6) * 240);
    ctx.fillStyle = `rgb(${r}, ${gr}, ${b})`;
    ctx.beginPath();
    ctx.roundRect(-48, -18, 96, 18, 4);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(320, 255);
    ctx.rotate(an.hammerAngle);
    ctx.fillStyle = '#7e5539';
    ctx.fillRect(0, -7, 135, 14);
    ctx.fillStyle = '#9aa4b2';
    ctx.fillRect(112, -26, 36, 52);
    ctx.restore();

    ctx.fillStyle = '#dce6f2';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(`FORGE HEAT: ${Math.round(an.heat * 100)}%   STRIKES: ${an.strikes}   PERFECTS: ${an.perfects}`, 16, 442);
  }

  drawChestToy(ctx, engine, p) {
    const ch = engine.chest;

    // Volumetric god-rays when open
    if (ch.open && p.flashGlow > 5) {
      ctx.save();
      ctx.translate(430, 280);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i - 2.5) * 0.28 + Math.sin(engine.time * 1.4 + i) * 0.05;
        ctx.fillStyle = `rgba(255, 224, 120, ${(p.flashGlow / 100) * 0.14})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(ang - 0.08) * 260, Math.sin(ang - 0.08) * 260);
        ctx.lineTo(Math.cos(ang + 0.08) * 260, Math.sin(ang + 0.08) * 260);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Chest base + hinged lid
    ctx.save();
    ctx.translate(430, 368);
    ctx.scale(ch.scaleX, ch.scaleY);

    // Wooden box
    ctx.fillStyle = '#7a4b2a';
    ctx.fillRect(-68, -76, 136, 76);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 4;
    ctx.strokeRect(-68, -76, 136, 76);

    // Brass lock plate
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-12, -70, 24, 22);

    // Hinged lid
    ctx.save();
    ctx.translate(-68, -76);
    ctx.rotate(ch.lidAngle);
    ctx.fillStyle = '#915931';
    ctx.beginPath();
    ctx.roundRect(0, -34, 136, 34, [14, 14, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Floating emerald Artifact when open
    if (ch.open) {
      ctx.save();
      ctx.translate(430, ch.relicY);
      if (p.flashGlow > 0) {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 75);
        g.addColorStop(0, `rgba(126, 242, 184, ${(p.flashGlow / 100) * 0.55})`);
        g.addColorStop(1, 'rgba(126, 242, 184, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#62f2b4';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(20, 0);
      ctx.lineTo(0, 28);
      ctx.lineTo(-20, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(8, -2);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#dce6f2';
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.fillText(`CHEST: ${ch.open ? 'OPEN (Click to Reset)' : 'LOCKED (Click to Burst!)'}   OPENED: ${ch.opens}`, 16, 442);
  }

  renderScope(engine) {
    const sctx = this.sctx;
    const W = this.scopeCanvas.width;
    const H = this.scopeCanvas.height;
    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = '#11161d';
    sctx.fillRect(0, 0, W, H);

    sctx.strokeStyle = 'rgba(255,255,255,0.06)';
    sctx.beginPath();
    sctx.moveTo(0, H / 2);
    sctx.lineTo(W, H / 2);
    sctx.stroke();

    const data = engine.telemetry;
    if (data.length < 2) return;

    const plotLine = (key, color) => {
      sctx.strokeStyle = color;
      sctx.lineWidth = 1.8;
      sctx.beginPath();
      data.forEach((sample, i) => {
        const x = (i / (data.length - 1)) * W;
        const y = H - 6 - sample[key] * (H - 12);
        if (i === 0) sctx.moveTo(x, y);
        else sctx.lineTo(x, y);
      });
      sctx.stroke();
    };

    plotLine('hitstop', '#ff7b7b');
    plotLine('shake', '#6ee7ff');
    plotLine('flash', '#ffd166');
  }
}
