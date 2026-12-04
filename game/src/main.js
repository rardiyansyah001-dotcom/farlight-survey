// Farlight Survey — the game itself. One job: own the loop and the states
// (title, playing, end), the mission clock, solar flares, the autopilot
// and refuelling — and hand the drawing to render.js.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, MISSION_MINUTES, SECONDS_PER_MINUTE, SURVEY_TARGET, SHIP, RANKS, FLARE_INTERVAL, FLARE_SECONDS, FLARE_PUSH } from './config.js';
import { buildWorld } from './world.js';
import { makeShip, stepShip } from './ship.js';
import { makeScanState, stepScan } from './scan.js';
import { makeLog, logFound } from './log.js';
import { makeInput, bindInput } from './input.js';
import { makeAudio, attachAudio } from './audio.js';
import { drawWorld, drawHud, drawTitle, drawEnd } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function rankFor(score) {
  let title = RANKS[0].title;
  for (const rank of RANKS) if (score >= rank.min) title = rank.title;
  return title;
}

function newGame(input) {
  const world = buildWorld();
  const home = world.stations[0];
  const game = {
    world,
    ship: makeShip(home.x + 90, home.y),
    cam: { x: 0, y: 0 },
    input, // one input object for the whole page lifetime (restart-safe)
    auto: { turn: 0, thrust: false }, // autopilot's synthetic helm
    scan: makeScanState(),
    log: makeLog(),
    audio: null, // attached below (attachAudio returns the API)
    rawAudio: makeAudio(),
    state: 'title',
    now: 0,
    elapsed: 0, // real seconds since launch
    minutesLeft: MISSION_MINUTES,
    clockText: '10:00',
    credits: 120, // starting purse: enough for two refuels, not three
    score: 0,
    surveyedCount: 0,
    anomaliesFound: 0,
    flareActive: false,
    flareTimer: FLARE_INTERVAL,
    flareLeft: 0,
    endReason: null,
    rankTitle: RANKS[0].title,
  };
  game.audio = attachAudio(game.rawAudio);
  return game;
}

let game = newGame(makeInput());

function updateClock() {
  const elapsedMin = game.elapsed / SECONDS_PER_MINUTE;
  const remaining = Math.max(0, MISSION_MINUTES - elapsedMin);
  game.minutesLeft = remaining;
  const mm = Math.floor(remaining);
  const ss = Math.floor((remaining - mm) * 60);
  game.clockText = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function centreCamera() {
  const { ship, cam } = game;
  cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
}

function autopilot(dt) {
  const { input, ship, auto } = game;
  const target = input.navTarget;
  auto.turn = 0;
  auto.thrust = false;
  if (!target) return;
  // Any manual helm input cancels the autopilot.
  if (input.thrust || input.left || input.right || input.brake) {
    input.navTarget = null;
    return;
  }
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 110) {
    input.navTarget = null;
    return;
  }
  const desired = Math.atan2(dy, dx);
  let diff = desired - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) > 0.05) auto.turn = diff > 0 ? 1 : -1;
  if (Math.abs(diff) < 0.5 && ship.fuel > 0) auto.thrust = true;
}

function stepFlare(dt) {
  if (game.flareActive) {
    game.flareLeft -= dt;
    // Solar wind shoves the ship away from the sector's heart.
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    const dx = game.ship.x - cx;
    const dy = game.ship.y - cy;
    const d = Math.hypot(dx, dy) || 1;
    game.ship.vx += (dx / d) * FLARE_PUSH * dt;
    game.ship.vy += (dy / d) * FLARE_PUSH * dt;
    if (game.flareLeft <= 0) game.flareActive = false;
    return;
  }
  game.flareTimer -= dt;
  if (game.flareTimer <= 0) {
    game.flareActive = true;
    game.flareLeft = FLARE_SECONDS;
    game.flareTimer = FLARE_INTERVAL;
    game.audio.warning();
    logFound(game.log, game.clockText, 'SOLAR FLARE', 'Radiation surge — hold your course');
  }
}

function endGame(reason) {
  game.state = 'end';
  game.endReason = reason;
  game.rankTitle = rankFor(game.score);
  if (reason === 'complete') {
    logFound(game.log, game.clockText, 'MISSION COMPLETE', `${game.surveyedCount} worlds charted · ${game.credits} cr earned`);
  }
}

function step(dt) {
  game.now += dt;
  if (game.state !== 'playing') {
    // The title screen still drifts: rocks tumble, stars twinkle.
    for (const belt of game.world.belts) {
      for (const rock of belt.rocks) {
        rock.x += rock.vx * dt;
        rock.y += rock.vy * dt;
        rock.a += rock.spin * dt;
      }
    }
    centreCamera();
    return;
  }

  game.elapsed += dt;
  updateClock();

  // Clicked a world? Plot the course. Clicked empty space? Clear it.
  if (game.input.clicked) {
    game.input.clicked = false;
    const wx = game.input.mouse.x + game.cam.x;
    const wy = game.input.mouse.y + game.cam.y;
    let found = null;
    for (const planet of game.world.planets) {
      if (Math.hypot(planet.x - wx, planet.y - wy) < planet.radius + 30) {
        found = { x: planet.x, y: planet.y, label: planet.name };
        break;
      }
    }
    if (!found) {
      for (const station of game.world.stations) {
        if (Math.hypot(station.x - wx, station.y - wy) < 80) {
          found = { x: station.x, y: station.y, label: station.name };
          break;
        }
      }
    }
    game.input.navTarget = found;
    if (found) game.audio.tick();
  }

  autopilot(dt);
  // One physics step: keyboard helm merged with the autopilot's.
  const helm = {
    ...game.input,
    left: game.input.left || game.auto.turn < 0,
    right: game.input.right || game.auto.turn > 0,
    thrust: game.input.thrust || game.auto.thrust,
  };
  stepShip(game.ship, helm, dt, game.world, game.now);
  stepScan(game.scan, game.ship, game.world, game.input, dt, game.now, game);
  stepFlare(dt);
  centreCamera();

  // Endings: wrecked, surveyed enough, or the window closed.
  if (game.ship.hull <= 0) endGame('wrecked');
  else if (game.surveyedCount >= SURVEY_TARGET) endGame('complete');
  else if (game.minutesLeft <= 0) endGame('closed');
}

function render() {
  drawWorld(ctx, game, game.now);
  if (game.state === 'title') drawTitle(ctx, game, game.now);
  if (game.state === 'playing') drawHud(ctx, game, game.now);
  if (game.state === 'end') {
    drawHud(ctx, game, game.now);
    drawEnd(ctx, game, game.now);
  }
}

function launch() {
  if (game.state !== 'title') return;
  game.state = 'playing';
  game.audio.unlock();
  logFound(game.log, game.clockText, 'LAUNCH', 'SS Kestrel away from Haven Station');
}

function refuel() {
  const { ship } = game;
  if (game.state !== 'playing' || !ship.docked) return;
  if (game.credits < SHIP.refuelCost) return;
  if (ship.fuel > SHIP.fuelMax - 1) return;
  game.credits -= SHIP.refuelCost;
  ship.fuel = SHIP.fuelMax;
  game.audio.dock();
  logFound(game.log, game.clockText, 'REFUELLED', `${ship.docked.name} · -${SHIP.refuelCost} cr · tanks full`);
}

bindInput(game.input, canvas, (code, down) => {
  if (!down) return;
  if (code === 'Enter' || code === 'NumpadEnter') launch();
  if (code === 'KeyR') {
    if (game.state === 'end') {
      // Fresh run, same input object: the bound listeners keep working.
      const keepInput = game.input;
      game = newGame(keepInput);
      game.state = 'playing';
    } else {
      refuel();
    }
  }
  if (code === 'KeyM') game.audio.toggleMute();
});
canvas.addEventListener('click', () => {
  game.audio.unlock();
  if (game.state === 'title') launch();
});

// Screenshot staging: ?shot=start|play|discovery|end (see shots.js).
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const shotMode = Boolean(shot);
if (shot) {
  stageShot(game, shot);
  // Settle the scene: run fixed steps so trails and scan rings are visible,
  // then re-stage so the framed state is exact (scan ring, banner, log).
  for (let i = 0; i < 40; i++) step(1 / 60);
  stageShot(game, shot);
  render();
} else {
  centreCamera();
}

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  // In shot mode the framed state is frozen: the screenshot shows the
  // staged scene, not a ship that drifted on during virtual time.
  if (!shotMode) step(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
