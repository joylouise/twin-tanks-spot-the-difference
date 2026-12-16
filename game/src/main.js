// Twin Tanks — Midnight Aquarium: the playable game shell.
// Two near-identical tanks side by side; click either one to mark a difference.
// Screens: tank select, play, pause, help, win and campaign-complete overlays.

import { LEVELS } from './levels.js';
import { paintScene } from './scenes.js';
import { SCENE_W, SCENE_H, roundRect, circle } from './painters.js';
import {
  createRun, guess, useHint, remaining, starsFor, formatClock, HINT_COST,
} from './logic.js';
import { TankAudio } from './audio.js';

const W = 1280;
const H = 800;
const PANEL_Y = 128;
const PANEL_A_X = 24;
const PANEL_B_X = 652;
const PANEL_W = SCENE_W + 4;
const PANEL_H = SCENE_H + 4;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new TankAudio();

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const frozen = Boolean(shotMode);

const state = {
  screen: 'tanks', // 'tanks' | 'play'
  overlay: null, // null | 'pause' | 'help' | 'win' | 'campaign'
  levelIndex: 0,
  run: null,
  message: '',
  messageKind: 'info',
  hintDiff: null,
  hintUntil: 0,
  effects: [],
  mouse: null,
  reticle: { side: 'A', x: 300, y: 270, visible: false },
  shakeUntil: 0,
  winAt: 0,
  progress: loadProgress(),
  buttons: [],
  cards: [],
  time: frozen ? 2.4 : 0,
};

function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem('twin-tanks-progress') || '{}');
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem('twin-tanks-progress', JSON.stringify(state.progress));
  } catch {
    // Private mode: progress simply does not persist.
  }
}

function level() {
  return LEVELS[state.levelIndex];
}

function isUnlocked(index) {
  if (index === 0) return true;
  const prev = state.progress[LEVELS[index - 1].id];
  return Boolean(prev && prev.stars > 0);
}

function startLevel(index) {
  state.levelIndex = index;
  state.run = createRun(level());
  state.screen = 'play';
  state.overlay = null;
  state.hintDiff = null;
  state.effects = [];
  state.reticle = { side: 'A', x: 300, y: 270, visible: false };
  setMessage(`Find ${level().differences.length} differences between the twin tanks. Click either tank!`, 'info');
  audio.startPad();
}

function setMessage(text, kind) {
  state.message = text;
  state.messageKind = kind || 'info';
}

// ------------------------------------------------------------- staged shots
// Screenshot modes drive the real logic into a representative moment, then freeze.
function stageShot() {
  if (shotMode === 'cover') {
    startLevel(0);
    for (const diff of level().differences.slice(0, 3)) guess(level(), state.run, diff.x, diff.y);
    state.run.elapsed = 42;
    setMessage('Nice eye! Three marked — four still hiding in the reef.', 'good');
  } else if (shotMode === 'levels') {
    state.progress = {
      'coral-reef': { stars: 3, score: 2650 },
      'kelp-forest': { stars: 2, score: 2810 },
    };
    state.screen = 'tanks';
  } else if (shotMode === 'hint') {
    startLevel(2);
    for (const diff of level().differences.slice(0, 2)) guess(level(), state.run, diff.x, diff.y);
    state.run.elapsed = 67;
    state.hintDiff = useHint(level(), state.run);
    state.hintUntil = state.time + 999;
    setMessage('Hint ring pulsing — one difference glows in both tanks.', 'hint');
  } else if (shotMode === 'win') {
    startLevel(1);
    state.run.mistakes = 1;
    for (const diff of level().differences) guess(level(), state.run, diff.x, diff.y);
    state.run.elapsed = 84;
    state.overlay = 'win';
    state.winAt = state.time - 1.2;
    setMessage('Tank cleared!', 'good');
  }
}

// ------------------------------------------------------------- guessing

function panelOrigin(side) {
  return { x: (side === 'A' ? PANEL_A_X : PANEL_B_X) + 2, y: PANEL_Y + 2 };
}

function addSparkles(sx, sy, color) {
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    state.effects.push({
      kind: 'spark', x: sx, y: sy,
      vx: Math.cos(ang) * (40 + (i % 5) * 14),
      vy: Math.sin(ang) * (40 + (i % 5) * 14) - 22,
      born: state.time, color,
    });
  }
}

function applyGuess(side, sceneX, sceneY) {
  if (state.screen !== 'play' || state.overlay || !state.run || state.run.finished) return;
  const result = guess(level(), state.run, sceneX, sceneY);
  const origin = panelOrigin(side);
  if (result.type === 'found') {
    const diff = result.diff;
    if (state.hintDiff && state.hintDiff.id === diff.id) state.hintDiff = null;
    for (const s of ['A', 'B']) {
      const o = panelOrigin(s);
      const px = o.x + (s === 'B' ? (diff.bx ?? diff.x) : diff.x);
      const py = o.y + (s === 'B' ? (diff.by ?? diff.y) : diff.y);
      addSparkles(px, py, '#a3e635');
      state.effects.push({ kind: 'ring', x: px, y: py, born: state.time });
    }
    state.effects.push({
      kind: 'float', x: origin.x + sceneX, y: origin.y + sceneY - 34,
      text: `+${result.points}`, born: state.time,
    });
    audio.found(state.run.combo);
    const left = remaining(level(), state.run);
    if (result.complete) {
      finishLevel();
    } else {
      setMessage(
        `${diff.label} — marked in both tanks! ${left} left to find.` +
          (state.run.combo >= 2 ? ` Combo x${state.run.combo}!` : ''),
        'good',
      );
    }
  } else if (result.type === 'already') {
    setMessage(`Already marked: ${result.diff.label}. ${remaining(level(), state.run)} left.`, 'info');
    audio.click();
  } else if (result.type === 'miss') {
    state.effects.push({ kind: 'miss', x: origin.x + sceneX, y: origin.y + sceneY, born: state.time });
    state.shakeUntil = state.time + 0.32;
    audio.miss();
    setMessage(`Not a difference — the twins match there. (-75, combo lost)`, 'bad');
  }
}

function finishLevel() {
  const stars = starsFor(level(), state.run);
  const prev = state.progress[level().id] || { stars: 0, score: 0 };
  state.progress[level().id] = {
    stars: Math.max(prev.stars, stars),
    score: Math.max(prev.score, state.run.score),
  };
  saveProgress();
  state.winAt = state.time;
  state.overlay = state.levelIndex === LEVELS.length - 1 ? 'campaign' : 'win';
  audio.win();
  setMessage('Tank cleared — every difference marked!', 'good');
}

function applyHint() {
  if (state.screen !== 'play' || state.overlay || !state.run) return;
  const diff = useHint(level(), state.run);
  if (!diff) {
    setMessage(state.run.hintsLeft <= 0 ? 'No hints left in this tank.' : 'Nothing left to hint.', 'bad');
    return;
  }
  state.hintDiff = diff;
  state.hintUntil = state.time + 5;
  audio.hint();
  setMessage(`Hint: watch the pulsing ring in both tanks. (-${HINT_COST})`, 'hint');
}

// ------------------------------------------------------------- drawing helpers

function text(str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function pill(x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function button(x, y, w, h, id, label, opts) {
  const o = opts || {};
  const hover = state.mouse && state.mouse.x >= x && state.mouse.x <= x + w &&
    state.mouse.y >= y && state.mouse.y <= y + h;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = o.disabled ? 'rgba(70,90,110,0.55)' : hover ? (o.hover || '#1f6f8b') : (o.fill || '#14506e');
  ctx.fill();
  ctx.strokeStyle = o.stroke || 'rgba(150,225,255,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, o.size || 16, o.disabled ? '#9db4c4' : '#eaf7ff', 'center');
  if (!o.disabled) state.buttons.push({ x, y, w, h, id });
}

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b3552');
  g.addColorStop(0.55, '#072740');
  g.addColorStop(1, '#04182c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(160,225,255,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W;
    const y = H - ((i * 97 + state.time * (9 + (i % 5) * 3)) % (H + 40));
    ctx.beginPath();
    ctx.arc(x, y, 2.5 + (i % 4), 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ------------------------------------------------------------- play screen

const panelCanvas = { A: document.createElement('canvas'), B: document.createElement('canvas') };
panelCanvas.A.width = panelCanvas.B.width = SCENE_W;
panelCanvas.A.height = panelCanvas.B.height = SCENE_H;

function drawPanel(side) {
  const origin = panelOrigin(side);
  const off = panelCanvas[side];
  paintScene(off.getContext('2d'), level(), side, state.time);
  // frame
  roundRect(ctx, origin.x - 3, origin.y - 3, PANEL_W + 2, PANEL_H + 2, 16);
  ctx.fillStyle = '#0e2c42';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,0.65)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.save();
  roundRect(ctx, origin.x, origin.y, SCENE_W, SCENE_H, 13);
  ctx.clip();
  ctx.drawImage(off, origin.x, origin.y);
  ctx.restore();
  // tank tag
  pill(origin.x + 12, origin.y + 10, 104, 30, 'rgba(4,26,42,0.78)', 'rgba(140,220,255,0.6)');
  text(side === 'A' ? 'TANK A' : 'TANK B', origin.x + 64, origin.y + 26, 16, '#bfe9ff', 'center');
}

function drawMarkers() {
  const run = state.run;
  for (const diff of level().differences) {
    const isFound = run.found.has(diff.id);
    const isHint = state.hintDiff && state.hintDiff.id === diff.id && state.time < state.hintUntil;
    if (!isFound && !isHint) continue;
    for (const side of ['A', 'B']) {
      const o = panelOrigin(side);
      const px = o.x + (side === 'B' ? (diff.bx ?? diff.x) : diff.x);
      const py = o.y + (side === 'B' ? (diff.by ?? diff.y) : diff.y);
      if (isFound) {
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(px, py, diff.r * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, diff.r * 0.78 + 4.5, 0, Math.PI * 2);
        ctx.stroke();
        // check badge
        ctx.fillStyle = '#65a30d';
        circle(ctx, px + diff.r * 0.55, py - diff.r * 0.55, 11);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px + diff.r * 0.55 - 5, py - diff.r * 0.55);
        ctx.lineTo(px + diff.r * 0.55 - 1.5, py - diff.r * 0.55 + 4);
        ctx.lineTo(px + diff.r * 0.55 + 5.5, py - diff.r * 0.55 - 4.5);
        ctx.stroke();
      } else {
        const pulse = diff.r * (0.85 + Math.sin(state.time * 5) * 0.14);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.arc(px, py, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fbbf24';
        circle(ctx, px, py - pulse, 5);
      }
    }
  }
}

function drawEffects() {
  state.effects = state.effects.filter((e) => state.time - e.born < 1.15);
  for (const e of state.effects) {
    const age = state.time - e.born;
    if (e.kind === 'spark') {
      ctx.globalAlpha = Math.max(0, 1 - age);
      ctx.fillStyle = e.color;
      circle(ctx, e.x + e.vx * age, e.y + e.vy * age + 60 * age * age, 3.4 - age * 2);
      ctx.globalAlpha = 1;
    } else if (e.kind === 'ring') {
      ctx.globalAlpha = Math.max(0, 0.85 - age);
      ctx.strokeStyle = '#d9f99d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 14 + age * 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (e.kind === 'miss') {
      ctx.globalAlpha = Math.max(0, 1 - age * 0.9);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const r = 15;
      ctx.beginPath();
      ctx.moveTo(e.x - r, e.y - r);
      ctx.lineTo(e.x + r, e.y + r);
      ctx.moveTo(e.x + r, e.y - r);
      ctx.lineTo(e.x - r, e.y + r);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (e.kind === 'float') {
      ctx.globalAlpha = Math.max(0, 1 - age * 0.85);
      text(e.text, e.x, e.y - age * 44, 25, '#d9f99d', 'center');
      ctx.globalAlpha = 1;
    }
  }
}

function drawMagnifier() {
  if (!state.mouse || state.overlay || frozen) return;
  for (const side of ['A', 'B']) {
    const o = panelOrigin(side);
    const mx = state.mouse.x;
    const my = state.mouse.y;
    if (mx < o.x || mx > o.x + SCENE_W || my < o.y || my > o.y + SCENE_H) continue;
    const zoom = 1.9;
    const lensR = 76;
    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, lensR, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      panelCanvas[side],
      mx - o.x - lensR / zoom, my - o.y - lensR / zoom,
      (lensR * 2) / zoom, (lensR * 2) / zoom,
      mx - lensR, my - lensR, lensR * 2, lensR * 2,
    );
    ctx.restore();
    ctx.strokeStyle = 'rgba(190,240,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mx, my, lensR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(10,40,60,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx - 9, my);
    ctx.lineTo(mx + 9, my);
    ctx.moveTo(mx, my - 9);
    ctx.lineTo(mx, my + 9);
    ctx.stroke();
    pill(mx - 26, my + lensR - 12, 52, 22, 'rgba(4,26,42,0.85)', 'rgba(140,220,255,0.6)');
    text('1.9x', mx, my + lensR - 1, 13, '#bfe9ff', 'center');
  }
}

function drawReticle() {
  if (!state.reticle.visible || state.overlay) return;
  const o = panelOrigin(state.reticle.side);
  const x = o.x + state.reticle.x;
  const y = o.y + state.reticle.y;
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 28, y); ctx.lineTo(x - 12, y);
  ctx.moveTo(x + 12, y); ctx.lineTo(x + 28, y);
  ctx.moveTo(x, y - 28); ctx.lineTo(x, y - 12);
  ctx.moveTo(x, y + 12); ctx.lineTo(x, y + 28);
  ctx.stroke();
}

function drawHud() {
  const run = state.run;
  const left = remaining(level(), run);
  // title
  text('TWIN TANKS', 26, 30, 30, '#eaf7ff', 'left');
  text('Midnight Aquarium · spot the difference', 27, 58, 15, '#8fd0ee', 'left', 'normal');
  // remaining counter: the number the whole game turns on
  pill(452, 12, 376, 62, left === 0 ? '#365314' : '#083349', left === 0 ? '#a3e635' : '#38bdf8');
  text(left === 0 ? 'ALL FOUND!' : `${left} LEFT`, 640, 38, 40, left === 0 ? '#d9f99d' : '#ffffff', 'center');
  text(left === 0 ? 'every difference marked' : 'differences to find', 640, 64, 14, '#a5dcf5', 'center', 'normal');
  // score + clock
  text(`SCORE ${run.score}`, 1254, 28, 24, '#fde68a', 'right');
  const overPar = run.elapsed > level().par;
  text(`TIME ${formatClock(run.elapsed)}`, 1254, 58, 19, overPar ? '#fca5a5' : '#bfe9ff', 'right');
  if (run.combo >= 2) text(`COMBO x${run.combo} — keep the streak!`, 27, 82, 15, '#a3e635', 'left');
  // second row: level, pressure bar, buttons
  text(level().name, 26, 102, 19, '#eaf7ff', 'left');
  const barX = 330;
  const barW = 420;
  pill(barX, 92, barW, 18, 'rgba(10,40,60,0.85)', 'rgba(140,220,255,0.4)');
  const frac = Math.min(1, run.elapsed / level().par);
  if (frac > 0) {
    roundRect(ctx, barX + 2, 94, (barW - 4) * frac, 14, 7);
    ctx.fillStyle = frac < 0.6 ? '#34d399' : frac < 0.9 ? '#fbbf24' : '#f87171';
    ctx.fill();
  }
  text(`par ${formatClock(level().par)}`, barX + barW + 10, 102, 14, '#8fd0ee', 'left', 'normal');
  button(862, 86, 118, 34, 'hint', `Hint (${run.hintsLeft})`, { disabled: run.hintsLeft <= 0, fill: '#7c5a10', hover: '#9a720f' });
  button(988, 86, 84, 34, 'pause', 'Pause');
  button(1080, 86, 84, 34, 'mute', audio.muted ? 'Sound off' : 'Sound on', { size: 14 });
  button(1172, 86, 84, 34, 'help', 'Help');
}

function drawChecklist() {
  const diffs = level().differences;
  const chipW = Math.floor((W - 48 - (diffs.length - 1) * 8) / diffs.length);
  diffs.forEach((diff, i) => {
    const x = 24 + i * (chipW + 8);
    const found = state.run.found.has(diff.id);
    roundRect(ctx, x, 688, chipW, 46, 10);
    ctx.fillStyle = found ? 'rgba(54,83,20,0.9)' : 'rgba(10,40,60,0.85)';
    ctx.fill();
    ctx.strokeStyle = found ? '#a3e635' : 'rgba(140,220,255,0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (found) {
      text('✓', x + 16, 712, 20, '#a3e635', 'center');
      const maxChars = Math.max(10, Math.floor((chipW - 36) / 7.2));
      const label = diff.label.length > maxChars ? diff.label.slice(0, maxChars - 1) + '…' : diff.label;
      text(label, x + 30, 712, 13, '#ecfccb', 'left');
    } else {
      text(`${i + 1} · ? ? ?`, x + chipW / 2, 712, 15, '#7fb6d4', 'center');
    }
  });
  const colors = { info: '#bfe9ff', good: '#a3e635', bad: '#fca5a5', hint: '#fcd34d' };
  text(state.message, W / 2, 764, 19, colors[state.messageKind] || '#bfe9ff', 'center');
}

function drawPlay() {
  ctx.save();
  if (state.time < state.shakeUntil) {
    const k = (state.shakeUntil - state.time) * 14;
    ctx.translate(Math.sin(state.time * 90) * k, Math.cos(state.time * 110) * k * 0.5);
  }
  drawPanel('A');
  drawPanel('B');
  drawMarkers();
  drawEffects();
  ctx.restore();
  drawHud();
  drawChecklist();
  drawMagnifier();
  drawReticle();
}

// ------------------------------------------------------------- tank select

const thumbCache = new Map();
function thumbnail(index) {
  if (!thumbCache.has(index)) {
    const c = document.createElement('canvas');
    c.width = SCENE_W;
    c.height = SCENE_H;
    paintScene(c.getContext('2d'), LEVELS[index], 'A', 1.2);
    thumbCache.set(index, c);
  }
  return thumbCache.get(index);
}

function drawStars(cx, cy, earned, size) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * (size * 2.3);
    ctx.fillStyle = i < earned ? '#facc15' : 'rgba(120,150,175,0.45)';
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = p % 2 === 0 ? size : size * 0.45;
      const px = x + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function drawTankSelect() {
  text('TWIN TANKS', W / 2, 52, 52, '#eaf7ff', 'center');
  text('Midnight Aquarium — six twin tanks, each hiding its differences', W / 2, 92, 19, '#8fd0ee', 'center', 'normal');
  const totalStars = LEVELS.reduce((sum, l) => sum + ((state.progress[l.id] || {}).stars || 0), 0);
  pill(1020, 26, 224, 42, 'rgba(8,51,73,0.9)', '#38bdf8');
  text(`★ ${totalStars} / 18 stars`, 1132, 48, 20, '#fde68a', 'center');
  button(36, 26, 84, 42, 'mute', audio.muted ? 'Sound off' : 'Sound on', { size: 14 });
  button(128, 26, 84, 42, 'help', 'Help');

  const cardW = 392;
  const cardH = 252;
  LEVELS.forEach((lvl, i) => {
    const x = 36 + (i % 3) * (cardW + 16);
    const y = 122 + Math.floor(i / 3) * (cardH + 16);
    const unlocked = isUnlocked(i);
    const prog = state.progress[lvl.id] || { stars: 0, score: 0 };
    const hover = unlocked && state.mouse && state.mouse.x >= x && state.mouse.x <= x + cardW &&
      state.mouse.y >= y && state.mouse.y <= y + cardH;
    roundRect(ctx, x, y, cardW, cardH, 16);
    ctx.fillStyle = '#0a2e47';
    ctx.fill();
    ctx.strokeStyle = hover ? '#7dd3fc' : 'rgba(140,220,255,0.4)';
    ctx.lineWidth = hover ? 3 : 1.8;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x + 10, y + 10, cardW - 20, 158, 11);
    ctx.clip();
    ctx.drawImage(thumbnail(i), x + 10, y + 10 - 42, cardW - 20, (cardW - 20) * (SCENE_H / SCENE_W));
    if (!unlocked) {
      ctx.fillStyle = 'rgba(3,16,28,0.72)';
      ctx.fillRect(x + 10, y + 10, cardW - 20, 158);
    }
    ctx.restore();
    if (!unlocked) {
      text('🔒', x + cardW / 2, y + 84, 40, '#eaf7ff', 'center');
      text('Clear the tank before to unlock', x + cardW / 2, y + 122, 15, '#bfe9ff', 'center', 'normal');
    }
    text(lvl.name, x + 16, y + 192, 20, '#eaf7ff', 'left');
    text(`${lvl.differences.length} differences · par ${formatClock(lvl.par)}`, x + 16, y + 218, 15, '#8fd0ee', 'left', 'normal');
    drawStars(x + cardW - 62, y + 198, prog.stars, 13);
    if (prog.score) text(`best ${prog.score}`, x + cardW - 16, y + 224, 14, '#fde68a', 'right', 'normal');
    if (unlocked) state.cards.push({ x, y, w: cardW, h: cardH, index: i });
  });

  text('Click either tank to mark a difference. Wrong clicks cost 75 and break your combo; hints cost 150.',
    W / 2, 700, 17, '#bfe9ff', 'center', 'normal');
  text('Keyboard: arrows move the reticle, Tab switches tank, Enter marks, H hint, P pause, M mute. Hover for the magnifier.',
    W / 2, 730, 15, '#7fb6d4', 'center', 'normal');
  text('Find them all before par for three stars.', W / 2, 758, 15, '#7fb6d4', 'center', 'normal');
}

// ------------------------------------------------------------- overlays

function overlayPanel(w, h) {
  ctx.fillStyle = 'rgba(2,14,26,0.72)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  roundRect(ctx, x, y, w, h, 20);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#0d3d5c');
  g.addColorStop(1, '#072740');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,255,0.7)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  return { x, y };
}

function drawWinOverlay(campaign) {
  const { x, y } = overlayPanel(620, 468);
  const stars = starsFor(level(), state.run);
  text(campaign ? 'AQUARIUM COMPLETE!' : 'TANK CLEARED!', W / 2, y + 58, 40, '#eaf7ff', 'center');
  text(campaign ? 'Every twin tank in the Midnight Aquarium is solved.' : level().name + ' — every difference marked.',
    W / 2, y + 98, 17, '#8fd0ee', 'center', 'normal');
  const pop = Math.min(1, (state.time - state.winAt) * 1.6);
  drawStars(W / 2, y + 152, stars, 30 * (0.6 + 0.4 * pop));
  const rows = [
    ['Time', `${formatClock(state.run.elapsed)}  (par ${formatClock(level().par)})`],
    ['Mistakes', String(state.run.mistakes)],
    ['Hints used', String(state.run.hintsUsed)],
    ['Best combo', `x${state.run.bestCombo}`],
    ['Score', String(state.run.score)],
  ];
  rows.forEach(([k, v], i) => {
    text(k, x + 150, y + 208 + i * 32, 18, '#8fd0ee', 'left', 'normal');
    text(v, x + 470, y + 208 + i * 32, 18, '#ffffff', 'right');
  });
  if (campaign) {
    const total = LEVELS.reduce((sum, l) => sum + ((state.progress[l.id] || {}).stars || 0), 0);
    text(`Total stars: ${total} / 18`, W / 2, y + 382, 19, '#fde68a', 'center');
    button(x + 70, y + 404, 220, 42, 'tanks', 'All Tanks');
    button(x + 330, y + 404, 220, 42, 'replay', 'Replay Tank');
  } else {
    button(x + 40, y + 404, 170, 42, 'tanks', 'All Tanks');
    button(x + 225, y + 404, 170, 42, 'replay', 'Replay');
    button(x + 410, y + 404, 170, 42, 'next', 'Next Tank ▸', { fill: '#365314', hover: '#4d7c0f', stroke: '#a3e635' });
  }
}

function drawPauseOverlay() {
  const { x, y } = overlayPanel(460, 330);
  text('PAUSED', W / 2, y + 56, 38, '#eaf7ff', 'center');
  text('The fish wait. The clock waits too.', W / 2, y + 94, 16, '#8fd0ee', 'center', 'normal');
  button(x + 90, y + 128, 280, 44, 'resume', 'Resume');
  button(x + 90, y + 186, 280, 44, 'restart', 'Restart Tank');
  button(x + 90, y + 244, 280, 44, 'tanks', 'All Tanks');
}

function drawHelpOverlay() {
  const { x, y } = overlayPanel(700, 500);
  text('HOW TO PLAY', W / 2, y + 52, 36, '#eaf7ff', 'center');
  const lines = [
    'Two tanks, almost twins. Somewhere they disagree:',
    'a creature missing, a colour swapped, something moved,',
    'grown, re-striped — or one bubble too many.',
    '',
    '• Click either tank on a difference to ring it in BOTH.',
    '• The big counter shows how many are left to find.',
    '• Wrong click: -75 points and your combo breaks.',
    '• Hint (H): a pulsing ring, for 150 points. 3 per tank.',
    '• Beat par with no hints for three stars.',
    '• Hover to magnify. Arrows + Enter play by keyboard;',
    '  Tab switches tank, P pauses, M mutes.',
  ];
  lines.forEach((line, i) => {
    text(line, x + 70, y + 104 + i * 30, 18, '#d6efff', 'left', 'normal');
  });
  button(x + 210, y + 440, 280, 42, 'close-help', 'Back to the tanks');
}

// ------------------------------------------------------------- input

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function handleButton(id) {
  audio.ensure();
  if (id === 'hint') applyHint();
  else if (id === 'pause') state.overlay = 'pause';
  else if (id === 'resume') state.overlay = null;
  else if (id === 'restart' || id === 'replay') startLevel(state.levelIndex);
  else if (id === 'tanks') { state.screen = 'tanks'; state.overlay = null; }
  else if (id === 'next') startLevel(Math.min(LEVELS.length - 1, state.levelIndex + 1));
  else if (id === 'mute') { audio.setMuted(!audio.muted); }
  else if (id === 'help') state.overlay = 'help';
  else if (id === 'close-help') state.overlay = null;
  if (id !== 'hint') audio.click();
}

canvas.addEventListener('pointermove', (event) => {
  state.mouse = canvasPos(event);
});

canvas.addEventListener('pointerleave', () => {
  state.mouse = null;
});

canvas.addEventListener('pointerdown', (event) => {
  const pos = canvasPos(event);
  state.mouse = pos;
  audio.ensure();
  for (const b of state.buttons) {
    if (pos.x >= b.x && pos.x <= b.x + b.w && pos.y >= b.y && pos.y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (state.screen === 'tanks' && !state.overlay) {
    for (const card of state.cards) {
      if (pos.x >= card.x && pos.x <= card.x + card.w && pos.y >= card.y && pos.y <= card.y + card.h) {
        audio.click();
        startLevel(card.index);
        return;
      }
    }
    return;
  }
  if (state.screen === 'play' && !state.overlay) {
    for (const side of ['A', 'B']) {
      const o = panelOrigin(side);
      if (pos.x >= o.x && pos.x <= o.x + SCENE_W && pos.y >= o.y && pos.y <= o.y + SCENE_H) {
        state.reticle.visible = false;
        applyGuess(side, pos.x - o.x, pos.y - o.y);
        return;
      }
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === 'Tab') {
    event.preventDefault();
    state.reticle.side = state.reticle.side === 'A' ? 'B' : 'A';
    state.reticle.visible = true;
    return;
  }
  if (state.screen !== 'play') {
    if (key === 'm' || key === 'M') audio.setMuted(!audio.muted);
    if (key === 'Escape' && state.overlay === 'help') state.overlay = null;
    return;
  }
  const step = event.shiftKey ? 48 : 18;
  if (key.startsWith('Arrow')) {
    event.preventDefault();
    state.reticle.visible = true;
    if (key === 'ArrowLeft') state.reticle.x = Math.max(8, state.reticle.x - step);
    if (key === 'ArrowRight') state.reticle.x = Math.min(SCENE_W - 8, state.reticle.x + step);
    if (key === 'ArrowUp') state.reticle.y = Math.max(8, state.reticle.y - step);
    if (key === 'ArrowDown') state.reticle.y = Math.min(SCENE_H - 8, state.reticle.y + step);
  } else if (key === 'Enter' || key === ' ') {
    event.preventDefault();
    if (state.overlay === 'pause') state.overlay = null;
    else applyGuess(state.reticle.side, state.reticle.x, state.reticle.y);
  } else if (key === 'h' || key === 'H') applyHint();
  else if (key === 'p' || key === 'P' || key === 'Escape') {
    if (state.overlay === 'help') state.overlay = null;
    else if (!state.run.finished) state.overlay = state.overlay === 'pause' ? null : 'pause';
  } else if (key === 'm' || key === 'M') audio.setMuted(!audio.muted);
});

// ------------------------------------------------------------- main loop

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!frozen) {
    state.time += dt;
    if (state.screen === 'play' && !state.overlay && state.run && !state.run.finished) {
      state.run.elapsed += dt;
    }
    if (state.hintDiff && state.time > state.hintUntil) state.hintDiff = null;
  }
  state.buttons = [];
  state.cards = [];
  drawBackdrop();
  if (state.screen === 'tanks') drawTankSelect();
  else drawPlay();
  if (state.overlay === 'pause') drawPauseOverlay();
  else if (state.overlay === 'help') drawHelpOverlay();
  else if (state.overlay === 'win') drawWinOverlay(false);
  else if (state.overlay === 'campaign') drawWinOverlay(true);
  requestAnimationFrame(frame);
}

if (shotMode) stageShot();
requestAnimationFrame(frame);

// A small handle for automated smoke tests; harmless in normal play.
window.__twinTanks = {
  state,
  startLevel,
  applyGuess,
  applyHint,
  summary() {
    return {
      screen: state.screen,
      overlay: state.overlay,
      level: level().id,
      found: state.run ? state.run.found.size : 0,
      left: state.run ? remaining(level(), state.run) : null,
      score: state.run ? state.run.score : 0,
      hintsLeft: state.run ? state.run.hintsLeft : null,
    };
  },
};
