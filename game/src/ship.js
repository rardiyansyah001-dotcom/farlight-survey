// Farlight Survey — the ship. One job: the Kestrel's motion, fuel, hull and
// docking, with real drift so every burn is a decision.
import { SHIP } from './config.js';

export function makeShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    trail: [], // engine particles, newest first
    docked: null, // station the ship is docked at, if any
    invulnerableUntil: 0, // seconds of grace after a collision
  };
}

export function stepShip(ship, input, dt, world, now) {
  ship.thrusting = false;
  ship.docked = null;
  ship.scooping = false;

  // Steering: turn, thrust, retro-brake. Thrust burns fuel; empty tanks
  // mean drifting on whatever velocity you already have.
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustFuelPerSec * dt);
    ship.thrusting = true;
    spawnTrail(ship, dt);
  }
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
    }
  }

  // Gentle drag keeps drift honest without killing it.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  // Clamp speed, integrate, bounce softly off the sector edge.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(world.width - 20, ship.x));
  ship.y = Math.max(20, Math.min(world.height - 20, ship.y));
  if (ship.x <= 20 || ship.x >= world.width - 20) ship.vx *= -0.4;
  if (ship.y <= 20 || ship.y >= world.height - 20) ship.vy *= -0.4;

  // Gas-giant gravity: a slow pull that rewards a close scoop and punishes
  // a careless one.
  for (const planet of world.planets) {
    if (planet.kind !== 'gas giant') continue;
    const dx = planet.x - ship.x;
    const dy = planet.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 520 && d > planet.radius) {
      const pull = 90 * (1 - d / 520) * dt;
      ship.vx += (dx / d) * pull;
      ship.vy += (dy / d) * pull;
    }
    if (d < planet.radius + 26) {
      // Brushed the cloud tops: a scare, not a wreck.
      ship.vx *= 0.92;
      ship.vy *= 0.92;
    }
  }

  // Hydrogen scooping near a gas giant refuels the ship for free.
  for (const planet of world.planets) {
    if (planet.kind !== 'gas giant') continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < planet.radius + SHIP.scoopRange && ship.fuel < SHIP.fuelMax) {
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.scoopFuelPerSec * dt);
      ship.scooping = true;
    }
  }

  // Asteroid collisions: damage, bounce, brief grace so one rock cannot
  // end a run in a single pass.
  for (const belt of world.belts) {
    for (const rock of belt.rocks) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.a += rock.spin * dt;
      const dx = rock.x - ship.x;
      const dy = rock.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < rock.r + SHIP.radius && now > ship.invulnerableUntil) {
        ship.hull = Math.max(0, ship.hull - SHIP.asteroidDamage);
        ship.invulnerableUntil = now + 1.2;
        // Bounce away from the rock.
        const push = 160;
        ship.vx -= (dx / (d || 1)) * push;
        ship.vy -= (dy / (d || 1)) * push;
        ship.hitFlash = now;
      }
    }
  }

  // Docking: slow and close to a station, and the ship is moored.
  for (const station of world.stations) {
    const d = Math.hypot(station.x - ship.x, station.y - ship.y);
    const speedNow = Math.hypot(ship.vx, ship.vy);
    if (d < SHIP.stationDockRange && speedNow < SHIP.stationDockSpeed) {
      ship.docked = station;
      ship.vx *= 0.9;
      ship.vy *= 0.9;
    }
  }

  // Age the engine trail.
  for (const p of ship.trail) p.life -= dt * 1.6;
  ship.trail = ship.trail.filter((p) => p.life > 0);
}

function spawnTrail(ship, dt) {
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  ship.trail.push({
    x: backX + (Math.random() - 0.5) * 6,
    y: backY + (Math.random() - 0.5) * 6,
    vx: -Math.cos(ship.angle) * 60 + (Math.random() - 0.5) * 30,
    vy: -Math.sin(ship.angle) * 60 + (Math.random() - 0.5) * 30,
    life: 0.55,
    size: 3 + Math.random() * 3,
  });
  for (const p of ship.trail) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (ship.trail.length > 60) ship.trail.splice(0, ship.trail.length - 60);
}
