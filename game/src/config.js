// Farlight Survey — tuning, names and palettes. One job: every number and
// name the rest of the game reads, in one place.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 4200;
export const WORLD_H = 3000;
export const WORLD_SEED = 20261204;

// Mission: survey the Kestrel Reach before the survey window closes.
export const MISSION_MINUTES = 10; // game clock minutes
export const SECONDS_PER_MINUTE = 25; // real seconds per game minute
export const SURVEY_TARGET = 6; // worlds to survey for a full mission

export const SHIP = {
  thrustAccel: 150, // px/s^2
  turnRate: 3.4, // rad/s
  maxSpeed: 420, // px/s
  drag: 0.25, // per second, gentle space drag so drift stays controllable
  brake: 220, // px/s^2 retro thrust
  radius: 14,
  fuelMax: 100,
  thrustFuelPerSec: 2.6,
  hullMax: 100,
  scoopFuelPerSec: 9, // hydrogen scooping near a gas giant
  scoopRange: 190, // px from a gas giant centre
  stationDockRange: 78,
  stationDockSpeed: 46,
  refuelCost: 40, // credits for a full tank at a station
  asteroidDamage: 12,
};

export const SCAN = {
  range: 230, // px: must be this close to start a scan
  seconds: 2.4, // hold E this long to complete a survey
  collectRange: 64, // px: fly inside this to secure the sample
  anomalyRange: 270, // px: an anomaly answers a scan from this far
};

// Planet flavour: name, kind, palette, resource, value, blurb.
export const PLANETS = [
  { name: 'Virelia', kind: 'desert', base: '#c98a3d', dark: '#7a4a1c', light: '#f2c078', resource: 'Ferrite ore', value: 120, blurb: 'Dune seas hide ferrite veins under every ridge.' },
  { name: 'Ondine', kind: 'ocean', base: '#2e7fb8', dark: '#123f63', light: '#7cc4e8', resource: 'Water ice', value: 110, blurb: 'A world ocean, frozen at the poles, liquid at the equator.' },
  { name: 'Pyrrhos', kind: 'volcanic', base: '#b8452a', dark: '#571505', light: '#ff9a5c', resource: 'Obsidian glass', value: 150, blurb: 'Lava rivers cool into perfect black glass.' },
  { name: 'Kethra', kind: 'jungle', base: '#3f8f4f', dark: '#173d22', light: '#8fd694', resource: 'Spore cultures', value: 170, blurb: 'The canopy sings at night. The spores are worth a fortune.' },
  { name: 'Glaciem', kind: 'ice', base: '#a8c8d8', dark: '#4a6b7d', light: '#eef7ff', resource: 'Helium frost', value: 140, blurb: 'Crater ice holds helium the old colonies never tapped.' },
  { name: 'Tharsis Minor', kind: 'rocky', base: '#8a7a6a', dark: '#453a30', light: '#cbb59a', resource: 'Rare earths', value: 130, blurb: 'Bare rock, rich veins, no weather to argue with.' },
  { name: 'Zephara', kind: 'gas giant', base: '#d8b06a', dark: '#8a5f28', light: '#f7dd9a', resource: 'Hydrogen', value: 0, blurb: 'Scoop hydrogen from its upper clouds — mind the gravity.' },
  { name: 'Umbra', kind: 'shadow', base: '#5a5f8a', dark: '#23264a', light: '#9aa3d8', resource: 'Dark crystals', value: 190, blurb: 'Crystals that drink light and hum in the dark.' },
  { name: 'Solenne', kind: 'garden', base: '#7fae5a', dark: '#3c5a24', light: '#c4e89a', resource: 'Seed vaults', value: 160, blurb: 'Terraformed gardens, abandoned, still blooming.' },
];

export const ANOMALIES = [
  { name: 'The Sleeping Relic', value: 400, blurb: 'A derelict ring, older than any colony. It is listening.' },
  { name: 'Choir Signal', value: 350, blurb: 'A repeating signal in five-part harmony. No known sender.' },
  { name: 'The Pale Choir', value: 450, blurb: 'A comet that sings. Its tail spells a star chart.' },
];

export const STATIONS = [
  { name: 'Haven Station', x: 600, y: 1500 },
  { name: 'Wayfarer Dock', x: 3550, y: 800 },
];

export const RANKS = [
  { min: 0, title: 'ROOKIE DRIFTER' },
  { min: 400, title: 'SECTOR SCOUT' },
  { min: 800, title: 'STAR CARTOGRAPHER' },
  { min: 1200, title: 'MASTER SURVEYOR' },
  { min: 1600, title: 'LEGEND OF THE REACH' },
];

export const FLARE_INTERVAL = 55; // seconds between solar flare warnings
export const FLARE_PUSH = 130; // px/s^2 shove from a flare
export const FLARE_SECONDS = 6;
