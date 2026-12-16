// Pure game rules for Twin Tanks: guessing, hints, combo scoring and stars.
// No DOM here, so the rules can be tested headlessly against every tank.

export const HINTS_PER_LEVEL = 3;
export const HINT_COST = 150;
export const MISS_COST = 75;
export const FIND_POINTS = 300;

export function createRun(level) {
  return {
    levelId: level.id,
    found: new Set(),
    mistakes: 0,
    hintsLeft: HINTS_PER_LEVEL,
    hintsUsed: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    elapsed: 0,
    finished: false,
  };
}

export function remaining(level, run) {
  return level.differences.length - run.found.size;
}

// A click lands in scene coordinates. A difference may sit at one spot in Tank A
// and another in Tank B (a moved creature), so both spots are checked.
export function differenceAt(level, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const diff of level.differences) {
    const spots = [
      { x: diff.x, y: diff.y },
      { x: diff.bx ?? diff.x, y: diff.by ?? diff.y },
    ];
    for (const spot of spots) {
      const d = Math.hypot(x - spot.x, y - spot.y);
      if (d <= diff.r && d < bestDist) {
        best = diff;
        bestDist = d;
      }
    }
  }
  return best;
}

export function guess(level, run, x, y) {
  if (run.finished) return { type: 'over' };
  const diff = differenceAt(level, x, y);
  if (!diff) {
    run.mistakes += 1;
    run.combo = 0;
    run.score = Math.max(0, run.score - MISS_COST);
    return { type: 'miss', x, y };
  }
  if (run.found.has(diff.id)) return { type: 'already', diff };
  run.found.add(diff.id);
  run.combo += 1;
  run.bestCombo = Math.max(run.bestCombo, run.combo);
  const points = FIND_POINTS + (run.combo - 1) * 50;
  run.score += points;
  if (run.found.size >= level.differences.length) {
    run.finished = true;
    run.score += timeBonus(level, run);
  }
  return { type: 'found', diff, points, complete: run.finished };
}

export function useHint(level, run) {
  if (run.finished || run.hintsLeft <= 0) return null;
  const next = level.differences.find((d) => !run.found.has(d.id));
  if (!next) return null;
  run.hintsLeft -= 1;
  run.hintsUsed += 1;
  run.combo = 0;
  run.score = Math.max(0, run.score - HINT_COST);
  return next;
}

export function timeBonus(level, run) {
  return Math.max(0, Math.round((level.par - run.elapsed) * 5));
}

export function starsFor(level, run) {
  let stars = 1;
  if (run.elapsed <= level.par * 1.6 && run.mistakes <= 6) stars = 2;
  if (run.elapsed <= level.par && run.mistakes <= 3 && run.hintsUsed === 0) stars = 3;
  return stars;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
