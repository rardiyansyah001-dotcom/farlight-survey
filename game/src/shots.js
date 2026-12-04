// Farlight Survey — screenshot staging. One job: put the game into a
// photogenic, deterministic state for each screenshot the maker takes.
// ?shot=start      title screen over the sector, ship at Haven Station
// ?shot=play       mid-flight: scanning Ondine, log already has finds
// ?shot=discovery  an anomaly revealed, banner up, log full of finds
// ?shot=end        mission complete, discoveries table and rank on show
// Every state is produced by the game's own code and rendered by its own
// renderer — the shots are real renders, never composites.
import { SCAN } from './config.js';
import { logFound, makeLog } from './log.js';

function planetByName(game, name) {
  return game.world.planets.find((p) => p.name === name);
}

function placeShipNear(game, body, distance) {
  const ship = game.ship;
  const radius = body.radius || 46; // anomalies are markers, not worlds
  ship.x = body.x - radius - distance;
  ship.y = body.y - 40;
  ship.vx = 40;
  ship.vy = -12;
  ship.angle = Math.atan2(body.y - ship.y, body.x - ship.x);
}

function seedLog(game) {
  logFound(game.log, '09:41', 'SURVEYED — Virelia', 'Ferrite ore · Dune seas hide ferrite veins under every ridge.');
  logFound(game.log, '09:12', 'SAMPLE SECURED — Virelia', 'Ferrite ore · +120 cr');
  logFound(game.log, '08:37', 'SURVEYED — Kethra', 'Spore cultures · The canopy sings at night. The spores are worth a fortune.');
}

export function stageShot(game, shot) {
  // Idempotent: a shot may be staged twice (settle, then re-stage), so the
  // log starts from a clean slate each time. The engine trail is kept:
  // the settle run leaves it behind the ship, where it belongs.
  game.log = makeLog();
  const home = game.world.stations[0];
  if (shot === 'start') {
    // Title screen: Haven Station sits bottom-left, clear of the title
    // block, with a ringed world at the top-right for balance.
    game.ship.x = home.x + 90;
    game.ship.y = home.y;
    game.cam.x = Math.max(0, home.x - 180);
    game.cam.y = Math.max(0, home.y - 620);
    return;
  }

  if (shot === 'play') {
    const ondine = planetByName(game, 'Ondine');
    const virelia = planetByName(game, 'Virelia');
    const kethra = planetByName(game, 'Kethra');
    game.state = 'playing';
    game.elapsed = 65; // T-07:25 on the clock
    game.credits = 340;
    game.score = 320;
    game.surveyedCount = 2;
    // The log's earlier finds are real: those worlds are surveyed, and
    // Virelia's sample is already in the hold.
    virelia.surveyed = true;
    virelia.sampled = true;
    kethra.surveyed = true;
    placeShipNear(game, ondine, SCAN.range - 60);
    seedLog(game);
    // Mid-scan: the ring is two-thirds full and the ship is thrusting.
    game.scan.target = { kind: 'planet', body: ondine };
    game.scan.progress = 0.65;
    game.input.thrust = true;
    return;
  }

  if (shot === 'discovery') {
    const anomaly = game.world.anomalies[0];
    const pyrrhos = planetByName(game, 'Pyrrhos');
    const virelia = planetByName(game, 'Virelia');
    const kethra = planetByName(game, 'Kethra');
    game.state = 'playing';
    game.elapsed = 150; // T-04:00
    game.credits = 890;
    game.score = 1150;
    game.surveyedCount = 3;
    game.anomaliesFound = 1;
    anomaly.found = true;
    placeShipNear(game, anomaly, 170);
    virelia.surveyed = true;
    virelia.sampled = true;
    kethra.surveyed = true;
    pyrrhos.surveyed = true;
    seedLog(game);
    logFound(game.log, '06:58', 'SURVEYED — Pyrrhos', 'Obsidian glass · Lava rivers cool into perfect black glass.');
    logFound(game.log, '06:31', `ANOMALY — ${anomaly.name}`, `${anomaly.blurb} (+${anomaly.value} cr)`);
    game.scan.banner = {
      title: `ANOMALY DETECTED — ${anomaly.name.toUpperCase()}`,
      detail: `${anomaly.blurb} (+${anomaly.value} cr)`,
      until: 1e9,
    };
    game.scan.bannerKind = 'anomaly';
    return;
  }

  if (shot === 'end') {
    game.state = 'end';
    game.endReason = 'complete';
    game.elapsed = 235;
    game.minutesLeft = 0.6; // the window closed just as the survey did
    game.clockText = '00:36';
    game.credits = 1420;
    game.score = 1680;
    game.surveyedCount = 6;
    game.anomaliesFound = 2;
    game.rankTitle = 'LEGEND OF THE REACH';
    for (const name of ['Virelia', 'Ondine', 'Kethra', 'Pyrrhos', 'Glaciem', 'Solenne']) {
      const planet = planetByName(game, name);
      if (planet) {
        planet.surveyed = true;
        planet.sampled = true;
      }
    }
    game.world.anomalies[0].found = true;
    game.world.anomalies[1].found = true;
    seedLog(game);
    logFound(game.log, '06:58', 'SURVEYED — Pyrrhos', 'Obsidian glass · Lava rivers cool into perfect black glass.');
    logFound(game.log, '06:31', `ANOMALY — ${game.world.anomalies[0].name}`, `${game.world.anomalies[0].blurb} (+${game.world.anomalies[0].value} cr)`);
    logFound(game.log, '05:44', 'SAMPLE SECURED — Solenne', 'Seed vaults · +160 cr');
    logFound(game.log, '05:02', 'SURVEYED — Glaciem', 'Helium frost · Crater ice holds helium the old colonies never tapped.');
    logFound(game.log, '04:17', `ANOMALY — ${game.world.anomalies[1].name}`, `${game.world.anomalies[1].blurb} (+${game.world.anomalies[1].value} cr)`);
    logFound(game.log, '03:55', 'MISSION COMPLETE', '6 worlds charted · 1420 cr earned');
    game.ship.x = home.x + 90;
    game.ship.y = home.y;
    return;
  }
}
