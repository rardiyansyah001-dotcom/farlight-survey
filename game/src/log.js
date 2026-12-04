// Farlight Survey — the survey log. One job: remember what was found, in
// the order it was found, with a mission timestamp on each entry.
export function makeLog() {
  return { entries: [] };
}

export function logFound(log, clockText, title, detail) {
  log.entries.push({ time: clockText, title, detail });
  if (log.entries.length > 40) log.entries.shift();
}

export function logCount(log) {
  return log.entries.length;
}
