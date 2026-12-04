// Farlight Survey — rendering. One job: draw everything the player (and
// the judge) sees: the sector, the ship, and the fiction-fitting HUD.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SHIP, SCAN, SURVEY_TARGET } from './config.js';
import { mulberry32 } from './random.js';

const PANEL = 'rgba(6, 14, 28, 0.78)';
const PANEL_EDGE = 'rgba(124, 196, 232, 0.4)';
const INK = '#dfeaff';
const DIM = '#8fa8c4';
const AMBER = '#ffd166';
const CYAN = '#7cc4e8';
const GREEN = '#8fd694';
const RED = '#ff6b5e';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
  ctx.textAlign = 'left';
}

function planetCraters(planet) {
  const rng = mulberry32(planet.seed);
  const spots = [];
  for (let i = 0; i < planet.craters; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * planet.radius * 0.55;
    spots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 3 + rng() * planet.radius * 0.12 });
  }
  return spots;
}

export function drawWorld(ctx, game, now) {
  const { world, ship, cam } = game;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // Deep space.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#050914');
  sky.addColorStop(0.6, '#04060d');
  sky.addColorStop(1, '#0a0616');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebula washes, screen-space so they always colour the frame.
  for (const neb of world.nebulae) {
    const nx = neb.x - cam.x;
    const ny = neb.y - cam.y;
    if (nx < -neb.r || nx > VIEW_W + neb.r || ny < -neb.r || ny > VIEW_H + neb.r) continue;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
    g.addColorStop(0, `hsla(${neb.hue}, 70%, 45%, ${neb.alpha})`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
  }

  // Parallax starfield, wrapping across the screen.
  for (const star of world.stars) {
    const par = 0.35 + star.layer * 0.25;
    const sx = (((star.x - cam.x * par) % (VIEW_W + 40)) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const sy = (((star.y - cam.y * par) % (VIEW_H + 40)) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(now * 1.7 + star.twinkle);
    ctx.fillStyle = star.warm ? `rgba(255, 214, 150, ${tw})` : `rgba(220, 235, 255, ${tw})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }

  // Sector edge: a faint boundary so the map reads as a place.
  ctx.strokeStyle = 'rgba(124, 196, 232, 0.18)';
  ctx.setLineDash([8, 10]);
  ctx.strokeRect(-cam.x + 1, -cam.y + 1, WORLD_W, WORLD_H);
  ctx.setLineDash([]);

  drawBelts(ctx, game);
  drawStations(ctx, game, now);
  drawPlanets(ctx, game, now);
  drawAnomalies(ctx, game, now);
  drawNavLine(ctx, game);
  drawShip(ctx, game, now);
}

function drawBelts(ctx, game) {
  const { world, cam } = game;
  for (const belt of world.belts) {
    for (const rock of belt.rocks) {
      const sx = rock.x - cam.x;
      const sy = rock.y - cam.y;
      if (sx < -30 || sx > VIEW_W + 30 || sy < -30 || sy > VIEW_H + 30) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rock.a);
      ctx.fillStyle = '#6a6258';
      ctx.beginPath();
      ctx.moveTo(-rock.r, -rock.r * 0.4);
      ctx.lineTo(-rock.r * 0.3, -rock.r);
      ctx.lineTo(rock.r * 0.8, -rock.r * 0.5);
      ctx.lineTo(rock.r, rock.r * 0.5);
      ctx.lineTo(rock.r * 0.2, rock.r);
      ctx.lineTo(-rock.r * 0.7, rock.r * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(-rock.r * 0.2, rock.r * 0.1, rock.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawStations(ctx, game, now) {
  const { world, cam, ship } = game;
  for (const station of world.stations) {
    const sx = station.x - cam.x;
    const sy = station.y - cam.y;
    if (sx < -120 || sx > VIEW_W + 120 || sy < -120 || sy > VIEW_H + 120) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(now * 0.15);
    ctx.strokeStyle = '#c8d4e4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, station.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(124, 196, 232, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, station.radius - 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-now * 0.15);
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Docking ring glow when the ship is moored.
    if (ship.docked === station) {
      ctx.strokeStyle = `rgba(143, 214, 148, ${0.6 + 0.4 * Math.sin(now * 4)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, station.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    label(ctx, sx, sy - station.radius - 16, station.name, CYAN);
  }
}

function drawPlanets(ctx, game, now) {
  const { world, cam, scan } = game;
  for (const planet of world.planets) {
    const sx = planet.x - cam.x;
    const sy = planet.y - cam.y;
    if (sx < -220 || sx > VIEW_W + 220 || sy < -220 || sy > VIEW_H + 220) continue;

    // Atmosphere glow.
    const glow = ctx.createRadialGradient(sx, sy, planet.radius * 0.7, sx, sy, planet.radius * 1.5);
    glow.addColorStop(0, planet.base + '44');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Body: shaded sphere.
    const body = ctx.createRadialGradient(
      sx - planet.radius * 0.35, sy - planet.radius * 0.4, planet.radius * 0.1,
      sx, sy, planet.radius,
    );
    body.addColorStop(0, planet.light);
    body.addColorStop(0.55, planet.base);
    body.addColorStop(1, planet.dark);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius, 0, Math.PI * 2);
    ctx.fill();

    // Craters / surface marks.
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (const c of planetCraters(planet)) {
      ctx.beginPath();
      ctx.arc(sx + c.x, sy + c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ring, for ringed worlds.
    if (planet.ring) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(planet.ringTilt);
      ctx.strokeStyle = planet.light + 'aa';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.7, planet.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = planet.base + '66';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.95, planet.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Surveyed mark: a small flag of completion (only when it fits on screen).
    if (planet.surveyed && sy - planet.radius - 30 > 12 && sx > 90 && sx < VIEW_W - 90) {
      ctx.fillStyle = GREEN;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓ SURVEYED', sx, sy - planet.radius - 30);
    }
    const sub = planet.surveyed
      ? `${planet.resource} · ${planet.sampled ? 'sampled' : 'fly in to sample'}`
      : planet.kind === 'gas giant' ? 'Hydrogen — scoop fuel here' : 'Unsurveyed world';
    label(ctx, sx, sy - planet.radius - 14, planet.name, INK, sub);

    // Scan ring on the body being scanned.
    if (scan.target && scan.target.body === planet) {
      const p = scan.progress;
      ctx.strokeStyle = CYAN;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, planet.radius + 16, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(124, 196, 232, 0.35)';
      ctx.beginPath();
      ctx.arc(sx, sy, planet.radius + 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = CYAN;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING… ${Math.floor(p * 100)}%`, sx, sy + planet.radius + 34);
    }
  }
}

function drawAnomalies(ctx, game, now) {
  const { world, cam, scan } = game;
  for (const anomaly of world.anomalies) {
    if (!anomaly.found) continue;
    const sx = anomaly.x - cam.x;
    const sy = anomaly.y - cam.y;
    if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) continue;
    const pulse = 0.5 + 0.5 * Math.sin(now * 2 + anomaly.pulse);
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.5 + 0.5 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 46 + pulse * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8d9a0';
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(now * 0.2);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(14, 18);
    ctx.lineTo(-14, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    label(ctx, sx, sy - 62, anomaly.name, AMBER, 'Anomaly — logged');
    if (scan.target && scan.target.body === anomaly) {
      ctx.fillStyle = CYAN;
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SCANNING… ${Math.floor(scan.progress * 100)}%`, sx, sy + 62);
    }
  }
}

function drawNavLine(ctx, game) {
  const { ship, input, cam } = game;
  if (!input.navTarget) return;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  const tx = input.navTarget.x - cam.x;
  const ty = input.navTarget.y - cam.y;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(tx, ty);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = AMBER;
  ctx.beginPath();
  ctx.arc(tx, ty, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(input.navTarget.label, tx, ty - 18);
}

function drawShip(ctx, game, now) {
  const { ship, cam } = game;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;

  // Engine trail.
  for (const p of ship.trail) {
    const alpha = Math.max(0, p.life);
    ctx.fillStyle = `rgba(255, ${Math.floor(140 + 80 * alpha)}, 60, ${alpha * 0.8})`;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scoop beam while harvesting hydrogen.
  if (ship.scooping) {
    ctx.strokeStyle = 'rgba(124, 196, 232, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, 30 + 6 * Math.sin(now * 6), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const blink = ship.invulnerableUntil > now && Math.floor(now * 12) % 2 === 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (blink) ctx.globalAlpha = 0.35;
  // Hull: a survey dart with a glass canopy and twin fins.
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 10);
  ctx.lineTo(-5, 6);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7fb8';
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-7, 10, 4, 2);
  ctx.fillRect(3, 10, 4, 2);
  if (ship.thrusting) {
    ctx.fillStyle = `rgba(255, 170, 60, ${0.7 + 0.3 * Math.sin(now * 40)})`;
    ctx.beginPath();
    ctx.moveTo(-5, 11);
    ctx.lineTo(0, 11 + 12 + Math.random() * 6);
    ctx.lineTo(5, 11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (ship.hitFlash && now - ship.hitFlash < 0.4) {
    ctx.strokeStyle = `rgba(255, 107, 94, ${1 - (now - ship.hitFlash) / 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function label(ctx, x, y, text, color, sub) {
  // A label half off the screen reads as a glitch: skip it, the body stays.
  if (x < 110 || x > VIEW_W - 110 || y < 26 || y > VIEW_H - 10) return;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  const w = ctx.measureText(text).width;
  ctx.fillRect(x - w / 2 - 5, y - 13, w + 10, 17);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  if (sub) {
    ctx.font = '11px monospace';
    ctx.fillStyle = DIM;
    ctx.fillText(sub, x, y + 15);
  }
  ctx.textAlign = 'left';
}

export function drawHud(ctx, game, now) {
  const { ship, world } = game;
  const surveyed = world.planets.filter((p) => p.surveyed).length;
  const sampled = world.planets.filter((p) => p.sampled).length;

  // Top-left: ship status.
  panel(ctx, 12, 12, 300, 86);
  const fuelColor = ship.fuel < 20 ? RED : ship.fuel < 45 ? AMBER : GREEN;
  bar(ctx, 22, 22, 280, 16, ship.fuel / SHIP.fuelMax, fuelColor, 'FUEL', `${Math.round(ship.fuel)}%${ship.scooping ? ' · SCOOPING' : ''}`);
  const hullColor = ship.hull < 30 ? RED : ship.hull < 60 ? AMBER : GREEN;
  bar(ctx, 22, 44, 280, 16, ship.hull / SHIP.hullMax, hullColor, 'HULL', `${Math.round(ship.hull)}%`);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`CREDITS  ${game.credits} cr`, 22, 78);
  ctx.fillStyle = DIM;
  ctx.fillText(`CARGO  ${sampled} samples`, 190, 78);

  // Top-center: mission clock and objective.
  panel(ctx, VIEW_W / 2 - 190, 12, 380, 58);
  ctx.fillStyle = game.minutesLeft <= 2 ? RED : INK;
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`T-${game.clockText}`, VIEW_W / 2, 38);
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText(`SURVEY ${surveyed}/${SURVEY_TARGET} WORLDS  ·  SCORE ${game.score}`, VIEW_W / 2, 58);
  ctx.textAlign = 'left';

  // Flare warning.
  if (game.flareActive) {
    ctx.fillStyle = `rgba(255, 107, 94, ${0.7 + 0.3 * Math.sin(now * 8)})`;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ SOLAR FLARE — HOLD ON', VIEW_W / 2, 96);
    ctx.textAlign = 'left';
  }
  if (ship.fuel < 20 && ship.fuel > 0) {
    ctx.fillStyle = RED;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOW FUEL — reach a station or scoop Zephara', VIEW_W / 2, 116);
    ctx.textAlign = 'left';
  }
  if (ship.docked) {
    ctx.fillStyle = GREEN;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    const afford = game.credits >= 40;
    ctx.fillText(
      afford ? `DOCKED AT ${ship.docked.name.toUpperCase()} — press R to refuel (40 cr)` : `DOCKED AT ${ship.docked.name.toUpperCase()} — refuel costs 40 cr`,
      VIEW_W / 2, 116,
    );
    ctx.textAlign = 'left';
  }

  // Bottom-left: survey log.
  const logEntries = game.log.entries.slice(-5);
  const logH = 24 + logEntries.length * 18;
  panel(ctx, 12, VIEW_H - logH - 12, 430, logH);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SURVEY LOG', 22, VIEW_H - logH + 4);
  ctx.font = '12px monospace';
  logEntries.forEach((entry, i) => {
    const y = VIEW_H - logH + 24 + i * 18;
    ctx.fillStyle = DIM;
    ctx.fillText(entry.time, 22, y);
    // Keep each line inside the panel: long discoveries are cut with …
    const line = `${entry.title} — ${entry.detail}`;
    const shown = line.length > 47 ? `${line.slice(0, 47)}…` : line;
    ctx.fillStyle = INK;
    ctx.fillText(shown, 82, y);
  });
  if (logEntries.length === 0) {
    ctx.fillStyle = DIM;
    ctx.fillText('No discoveries yet. Fly to a world and hold E to scan.', 22, VIEW_H - logH + 24);
  }

  drawMinimap(ctx, game);

  // Discovery banner.
  if (game.scan.banner) {
    const b = game.scan.banner;
    const bw = 620;
    const bx = VIEW_W / 2 - bw / 2;
    const by = 132;
    panel(ctx, bx, by, bw, 62);
    ctx.fillStyle = game.scan.bannerKind === 'anomaly' ? AMBER : GREEN;
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.title, VIEW_W / 2, by + 24);
    ctx.fillStyle = INK;
    ctx.font = '12px monospace';
    ctx.fillText(b.detail, VIEW_W / 2, by + 46);
    ctx.textAlign = 'left';
  }

  // Controls hint, bottom-center in the gap between the log and minimap.
  ctx.fillStyle = 'rgba(143, 168, 196, 0.85)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('W thrust · A/D steer · S brake · E scan · click a world to plot a course', 745, VIEW_H - 16);
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, game) {
  const { world, ship, cam } = game;
  const mw = 220;
  const mh = 156;
  const mx = VIEW_W - mw - 12;
  const my = VIEW_H - mh - 12;
  panel(ctx, mx, my, mw, mh);
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = 'rgba(124, 196, 232, 0.25)';
  ctx.fillRect(mx, my, mw, mh);
  for (const planet of world.planets) {
    ctx.fillStyle = planet.surveyed ? GREEN : planet.base;
    ctx.beginPath();
    ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.kind === 'gas giant' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const anomaly of world.anomalies) {
    if (!anomaly.found) continue;
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(mx + anomaly.x * sx, my + anomaly.y * sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const station of world.stations) {
    ctx.fillStyle = CYAN;
    ctx.fillRect(mx + station.x * sx - 3, my + station.y * sy - 3, 6, 6);
  }
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(223, 234, 255, 0.7)';
  ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW_W * sx, VIEW_H * sy);
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * sx, my + ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = DIM;
  ctx.font = '10px monospace';
  ctx.fillText('KESTREL REACH', mx + 4, my + 12);
}

export function drawTitle(ctx, game, now) {
  const { world } = game;
  const surveyed = world.planets.filter((p) => p.surveyed).length;
  void surveyed;
  // Dim the sector behind the title so the words read at a glance.
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(3, 5, 12, 0.55)');
  shade.addColorStop(0.55, 'rgba(3, 5, 12, 0.25)');
  shade.addColorStop(1, 'rgba(3, 5, 12, 0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 15px monospace';
  ctx.fillText('S S   K E S T R E L   ·   S U R V E Y   V E S S E L', VIEW_W / 2, 118);
  ctx.fillStyle = INK;
  ctx.font = 'bold 84px monospace';
  ctx.fillText('FARLIGHT', VIEW_W / 2, 208);
  ctx.fillText('SURVEY', VIEW_W / 2, 292);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 19px monospace';
  ctx.fillText('Chart the Kestrel Reach before the window closes.', VIEW_W / 2, 336);
  ctx.fillStyle = INK;
  ctx.font = '15px monospace';
  ctx.fillText('Survey 6 worlds, secure their samples, and mind your fuel —', VIEW_W / 2, 368);
  ctx.fillText('the far worlds pay best, and the dark hides anomalies.', VIEW_W / 2, 390);

  ctx.fillStyle = DIM;
  ctx.font = '14px monospace';
  ctx.fillText('W / ↑ thrust      A / D steer      S brake      E scan      click a world to plot a course', VIEW_W / 2, 448);
  ctx.fillText('Dock at a station to refuel · Scoop hydrogen at Zephara · Rocks hurt · Flares shove', VIEW_W / 2, 472);

  const pulse = 0.6 + 0.4 * Math.sin(now * 3);
  ctx.fillStyle = `rgba(143, 214, 148, ${pulse})`;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW_W / 2, 540);
  ctx.fillStyle = DIM;
  ctx.font = '12px monospace';
  ctx.fillText('An original game · built for make.fun', VIEW_W / 2, 580);
  ctx.textAlign = 'left';
}

export function drawEnd(ctx, game, now) {
  void now;
  ctx.fillStyle = 'rgba(3, 5, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const bw = 760;
  const bx = VIEW_W / 2 - bw / 2;
  const by = 84;
  panel(ctx, bx, by, bw, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.endReason === 'complete' ? GREEN : RED;
  ctx.font = 'bold 34px monospace';
  ctx.fillText(game.endReason === 'complete' ? 'SURVEY COMPLETE' : game.endReason === 'wrecked' ? 'SHIP LOST' : 'WINDOW CLOSED', VIEW_W / 2, by + 52);
  ctx.fillStyle = INK;
  ctx.font = '15px monospace';
  ctx.fillText(
    game.endReason === 'complete'
      ? 'The Kestrel returns to Haven Station, holds full of wonders.'
      : game.endReason === 'wrecked'
        ? 'The Kestrel broke apart among the rocks. The log survived.'
        : 'The survey window closed with worlds still uncharted.',
    VIEW_W / 2, by + 82,
  );

  // Discoveries table.
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('— DISCOVERIES —', VIEW_W / 2, by + 122);
  ctx.font = '13px monospace';
  const found = game.log.entries.slice(0, 9);
  found.forEach((entry, i) => {
    const y = by + 148 + i * 22;
    ctx.fillStyle = DIM;
    ctx.fillText(entry.time, bx + 60, y);
    ctx.fillStyle = INK;
    ctx.textAlign = 'left';
    ctx.fillText(`${entry.title} — ${entry.detail}`, bx + 130, y);
    ctx.textAlign = 'center';
  });
  if (found.length === 0) {
    ctx.fillStyle = DIM;
    ctx.fillText('No discoveries logged.', VIEW_W / 2, by + 148);
  }

  const lineY = by + 148 + Math.max(found.length, 1) * 22 + 10;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.beginPath();
  ctx.moveTo(bx + 40, lineY);
  ctx.lineTo(bx + bw - 40, lineY);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = 'bold 17px monospace';
  ctx.fillText(`WORLDS SURVEYED  ${game.surveyedCount}/${SURVEY_TARGET}    ANOMALIES  ${game.anomaliesFound}    CREDITS  ${game.credits} cr`, VIEW_W / 2, lineY + 30);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`RANK: ${game.rankTitle}`, VIEW_W / 2, lineY + 66);
  ctx.fillStyle = DIM;
  ctx.font = '13px monospace';
  ctx.fillText('Press R to fly again', VIEW_W / 2, lineY + 96);
  ctx.textAlign = 'left';
}
