// Farlight Survey — the sector. One job: build the Kestrel Reach from the
// seed: planets, stations, asteroid belts, anomalies and the starfield.
import { WORLD_W, WORLD_H, WORLD_SEED, PLANETS, ANOMALIES, STATIONS } from './config.js';
import { mulberry32, range } from './random.js';

function scatter(rng, count, minX, maxX, minY, maxY, keepAway, placed) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard++ < 4000) {
    const x = range(rng, minX, maxX);
    const y = range(rng, minY, maxY);
    const clash = [...placed, ...points].some((p) => {
      const dx = p.x - x;
      const dy = p.y - y;
      return dx * dx + dy * dy < keepAway * keepAway;
    });
    if (!clash) points.push({ x, y });
  }
  return points;
}

export function buildWorld() {
  const rng = mulberry32(WORLD_SEED);
  const placed = STATIONS.map((s) => ({ x: s.x, y: s.y }));

  // Planets: spread across the sector, kept apart so each is its own trip.
  const spots = scatter(rng, PLANETS.length, 320, WORLD_W - 320, 320, WORLD_H - 320, 520, placed);
  const planets = PLANETS.map((def, i) => {
    const spot = spots[i] || { x: 600 + i * 380, y: 600 + (i % 3) * 700 };
    const gasGiant = def.kind === 'gas giant';
    return {
      ...def,
      x: spot.x,
      y: spot.y,
      radius: gasGiant ? 150 : Math.round(range(rng, 52, 96)),
      ring: gasGiant || rng() < 0.3,
      ringTilt: range(rng, -0.4, 0.4),
      craters: Math.floor(range(rng, 3, 9)),
      surveyed: false,
      sampled: false,
      seed: Math.floor(rng() * 1e9),
    };
  });

  // Asteroid belts: two drifting fields between the inner and outer worlds.
  const belts = [];
  for (const [cx, cy, count, spread] of [[1500, 2100, 26, 420], [2900, 1700, 22, 380]]) {
    const rocks = [];
    for (let i = 0; i < count; i++) {
      rocks.push({
        x: cx + range(rng, -spread, spread),
        y: cy + range(rng, -spread * 0.6, spread * 0.6),
        r: range(rng, 7, 20),
        vx: range(rng, -6, 6),
        vy: range(rng, -4, 4),
        spin: range(rng, -0.6, 0.6),
        a: range(rng, 0, Math.PI * 2),
      });
    }
    belts.push({ x: cx, y: cy, rocks });
  }

  // Anomalies: hidden sites, revealed only by scanning nearby.
  const anomalySpots = scatter(rng, ANOMALIES.length, 400, WORLD_W - 400, 400, WORLD_H - 400, 600, [...placed, ...planets]);
  const anomalies = ANOMALIES.map((def, i) => ({
    ...def,
    x: (anomalySpots[i] || { x: 2100, y: 1500 }).x,
    y: (anomalySpots[i] || { x: 2100, y: 1500 }).y,
    found: false,
    pulse: range(rng, 0, Math.PI * 2),
  }));

  // Starfield: three parallax layers, fixed to the world.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 130 - layer * 30; i++) {
      stars.push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        layer,
        size: layer === 0 ? 1 : layer === 1 ? 1.6 : 2.4,
        twinkle: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.25,
      });
    }
  }

  // Nebula blobs: soft colour washes so the dark reads as places, not void.
  const nebulae = [];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      r: range(rng, 320, 640),
      hue: [265, 205, 340, 20][i % 4],
      alpha: range(rng, 0.05, 0.1),
    });
  }

  return {
    width: WORLD_W,
    height: WORLD_H,
    planets,
    stations: STATIONS.map((s) => ({ ...s, radius: 34 })),
    belts,
    anomalies,
    stars,
    nebulae,
  };
}
