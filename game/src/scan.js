// Farlight Survey — scanning and discovery. One job: turn "hold E near a
// world" into a survey, a sample, a log entry and credits — and make an
// anomaly answer a scan with something worth the detour.
import { SCAN } from './config.js';
import { logFound } from './log.js';

export function makeScanState() {
  return {
    target: null, // planet or anomaly being scanned
    progress: 0, // 0..1
    banner: null, // {title, detail, until} — the discovery that just landed
    bannerKind: 'planet',
  };
}

// Nearest scannable body within range of the ship, planets first.
export function nearestScannable(ship, world) {
  let best = null;
  let bestD = Infinity;
  for (const planet of world.planets) {
    if (planet.sampled) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
    if (d < SCAN.range && d < bestD) {
      bestD = d;
      best = { kind: 'planet', body: planet };
    }
  }
  for (const anomaly of world.anomalies) {
    if (anomaly.found) continue;
    const d = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
    if (d < SCAN.anomalyRange && d < bestD) {
      bestD = d;
      best = { kind: 'anomaly', body: anomaly };
    }
  }
  return best;
}

export function stepScan(scan, ship, world, input, dt, now, game) {
  const near = nearestScannable(ship, world);

  // Holding E on a body fills the scan ring. Let go and it drains away.
  if (input.scan && near) {
    if (!scan.target || scan.target.body !== near.body) {
      scan.target = near;
      scan.progress = 0;
    }
    scan.progress += dt / SCAN.seconds;
    if (scan.progress >= 1) {
      completeScan(scan, near, now, game);
      scan.target = null;
      scan.progress = 0;
    }
  } else {
    scan.progress = Math.max(0, scan.progress - dt * 1.5);
    if (scan.progress === 0) scan.target = null;
  }

  // A surveyed planet gives up its sample when the ship flies in close.
  for (const planet of world.planets) {
    if (!planet.surveyed || planet.sampled) continue;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d < planet.radius + SCAN.collectRange) {
      planet.sampled = true;
      game.credits += planet.value;
      game.score += planet.value;
      logFound(game.log, game.clockText, `SAMPLE SECURED — ${planet.name}`, `${planet.resource} · +${planet.value} cr`);
      game.audio.sample();
    }
  }

  // The banner fades a few seconds after the discovery lands.
  if (scan.banner && now > scan.banner.until) scan.banner = null;
}

function completeScan(scan, near, now, game) {
  const { kind, body } = near;
  if (kind === 'planet') {
    body.surveyed = true;
    game.surveyedCount += 1;
    game.score += 50;
    logFound(game.log, game.clockText, `SURVEYED — ${body.name}`, `${body.resource} · ${body.blurb}`);
    scan.banner = {
      title: `SURVEYED ${body.name.toUpperCase()}`,
      detail: `${body.resource} detected — fly in close to secure the sample (+${body.value} cr)`,
      until: now + 4,
    };
    scan.bannerKind = 'planet';
    game.audio.discovery();
  } else {
    body.found = true;
    game.anomaliesFound += 1;
    game.credits += body.value;
    game.score += body.value;
    logFound(game.log, game.clockText, `ANOMALY — ${body.name}`, `${body.blurb} (+${body.value} cr)`);
    scan.banner = {
      title: `ANOMALY DETECTED — ${body.name.toUpperCase()}`,
      detail: `${body.blurb} (+${body.value} cr)`,
      until: now + 5,
    };
    scan.bannerKind = 'anomaly';
    game.audio.anomaly();
  }
}
