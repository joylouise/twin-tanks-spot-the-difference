// Tank backdrops: water, light, floor and seeded decoration for each of the six
// tanks. Painted identically for Tank A and Tank B; only the difference elements
// (drawn last, from the level data) may change between the two panels.

import { makeRng, range, pick } from './rng.js';
import {
  SCENE_W, SCENE_H, circle, ellipse, drawElement, drawFish, drawKelp, drawJelly,
} from './painters.js';

function waterGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
}

function lightRays(ctx, rng, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#eafcff';
  for (let i = 0; i < 5; i++) {
    const x = range(rng, 30, SCENE_W - 90);
    const w = range(rng, 26, 64);
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + w, -10);
    ctx.lineTo(x + w + 90, SCENE_H * 0.78);
    ctx.lineTo(x + 40, SCENE_H * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function plankton(ctx, rng, n, color, maxR) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = range(rng, 0.15, 0.7);
    circle(ctx, range(rng, 4, SCENE_W - 4), range(rng, 4, SCENE_H - 30), range(rng, 0.8, maxR));
  }
  ctx.globalAlpha = 1;
}

function bubbleColumns(ctx, rng, t, n) {
  for (let c = 0; c < n; c++) {
    const bx = range(rng, 30, SCENE_W - 30);
    const count = 4 + Math.floor(rng() * 5);
    for (let i = 0; i < count; i++) {
      const rise = ((i * 53 + t * 26) % 380);
      const by = SCENE_H - 60 - rise;
      const r = range(rng, 2.5, 6);
      ctx.strokeStyle = 'rgba(210,245,255,0.5)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(bx + Math.sin(t * 2 + i) * 3, by, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function sandFloor(ctx, rng, top, light, dark) {
  const g = ctx.createLinearGradient(0, top, 0, SCENE_H);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, top + 18);
  for (let x = 0; x <= SCENE_W; x += 60) {
    ctx.quadraticCurveTo(x + 30, top + range(rng, -6, 14), x + 60, top + range(rng, 4, 20));
  }
  ctx.lineTo(SCENE_W, SCENE_H);
  ctx.lineTo(0, SCENE_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,70,40,0.35)';
  for (let i = 0; i < 130; i++) {
    circle(ctx, range(rng, 2, SCENE_W - 2), range(rng, top + 16, SCENE_H - 4), range(rng, 0.8, 2.2));
  }
}

function rocks(ctx, rng, n, baseY, color) {
  for (let i = 0; i < n; i++) {
    const x = range(rng, 10, SCENE_W - 10);
    const w = range(rng, 34, 96);
    const h = range(rng, 16, 44);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, baseY + range(rng, -4, 10), w / 2, h / 2, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(x, baseY + h * 0.4, x - w / 2, baseY);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(x - w * 0.14, baseY - h * 0.3, w * 0.26, h * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function grassTufts(ctx, rng, n, baseY, color, t) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = range(rng, 8, SCENE_W - 8);
    const h = range(rng, 22, 52);
    for (let b = -2; b <= 2; b++) {
      const sway = Math.sin(t * 1.4 + x * 0.05 + b) * 4;
      ctx.beginPath();
      ctx.moveTo(x + b * 4, baseY + range(rng, 0, 26));
      ctx.quadraticCurveTo(x + b * 7, baseY - h * 0.6, x + b * 10 + sway, baseY - h);
      ctx.stroke();
    }
  }
}

function fishSchool(ctx, rng, t, colors, n, size) {
  for (let i = 0; i < n; i++) {
    const x = range(rng, 40, SCENE_W - 40) + Math.sin(t * 0.7 + i * 1.9) * 7;
    const y = range(rng, 60, 330) + Math.cos(t * 0.9 + i * 2.3) * 4;
    drawFish(ctx, x, y, {
      color: pick(rng, colors),
      belly: 'rgba(255,255,255,0.65)',
      size: size * range(rng, 0.55, 0.95),
      flip: rng() > 0.5,
    });
  }
}

function distantSilhouettes(ctx, rng, color, baseY, n, tall) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = range(rng, -20, SCENE_W);
    const w = range(rng, 40, 110);
    const h = range(rng, tall * 0.4, tall);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.quadraticCurveTo(x - w * 0.3, baseY - h, x, baseY - h);
    ctx.quadraticCurveTo(x + w * 0.35, baseY - h * 0.9, x + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
  }
}

const BACKDROPS = {
  reef(ctx, rng, t) {
    waterGradient(ctx, [[0, '#3fb6c9'], [0.55, '#1d7f9e'], [1, '#0f5578']]);
    lightRays(ctx, rng, 0.13);
    distantSilhouettes(ctx, rng, 'rgba(16,90,110,0.55)', 486, 7, 190);
    sandFloor(ctx, rng, 462, '#f2dfae', '#d9b978');
    rocks(ctx, rng, 8, 500, '#7d8a94');
    grassTufts(ctx, rng, 16, 512, '#2e9e6b', t);
    for (let i = 0; i < 7; i++) {
      drawElement(ctx, { t: 'coral', color: pick(rng, ['#ff9e7a', '#c084fc', '#f472b6', '#fbbf24']), tip: '#fff1f2', size: range(rng, 0.5, 0.95), seed: 40 + i, branches: 2 }, range(rng, 24, SCENE_W - 24), 532, t);
    }
    for (let i = 0; i < 5; i++) {
      drawElement(ctx, { t: 'anemone', color: pick(rng, ['#f9a8d4', '#67e8f9', '#c4b5fd']), size: range(rng, 0.55, 0.85) }, range(rng, 30, SCENE_W - 30), 522, t);
    }
    for (let i = 0; i < 5; i++) {
      drawElement(ctx, { t: 'kelp', color: 'rgba(20,110,90,0.5)', leaf: 'rgba(30,140,110,0.5)', h: range(rng, 130, 230) }, range(rng, 24, SCENE_W - 24), 534, t);
    }
    fishSchool(ctx, rng, t, ['#ffd166', '#7dd3fc', '#fda4af', '#a7f3d0'], 15, 0.72);
    plankton(ctx, rng, 60, '#e0fbff', 2);
    bubbleColumns(ctx, rng, t, 3);
  },

  kelp(ctx, rng, t) {
    waterGradient(ctx, [[0, '#2fa08a'], [0.55, '#14707a'], [1, '#0a4757']]);
    lightRays(ctx, rng, 0.11);
    for (let i = 0; i < 9; i++) {
      drawKelp(ctx, range(rng, 16, SCENE_W - 16), 536, { color: 'rgba(18,90,70,0.55)', leaf: 'rgba(24,110,84,0.55)', h: range(rng, 300, 470) }, t);
    }
    sandFloor(ctx, rng, 468, '#e8d9a8', '#c2a468');
    rocks(ctx, rng, 9, 506, '#5f7268');
    grassTufts(ctx, rng, 12, 516, '#1f7a4d', t);
    for (let i = 0; i < 6; i++) {
      drawKelp(ctx, range(rng, 20, SCENE_W - 20), 534, { color: '#1c7a4e', leaf: '#2ea36b', h: range(rng, 170, 320), bulbs: rng() > 0.5 }, t);
    }
    fishSchool(ctx, rng, t, ['#fde68a', '#93c5fd', '#fca5a5'], 8, 0.6);
    plankton(ctx, rng, 40, '#d9fff2', 2);
    bubbleColumns(ctx, rng, t, 2);
  },

  jelly(ctx, rng, t) {
    waterGradient(ctx, [[0, '#2b2a6e'], [0.55, '#1b1e52'], [1, '#0c1038']]);
    const moon = ctx.createRadialGradient(492, 74, 6, 492, 74, 130);
    moon.addColorStop(0, 'rgba(230,240,255,0.9)');
    moon.addColorStop(0.25, 'rgba(170,190,255,0.35)');
    moon.addColorStop(1, 'rgba(170,190,255,0)');
    ctx.fillStyle = moon;
    circle(ctx, 492, 74, 130);
    ctx.fillStyle = '#eef3ff';
    circle(ctx, 492, 74, 30);
    ctx.fillStyle = 'rgba(190,205,240,0.7)';
    circle(ctx, 480, 64, 7);
    circle(ctx, 503, 84, 5);
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = 0.4;
      drawJelly(ctx, range(rng, 40, SCENE_W - 40), range(rng, 60, 330), { color: pick(rng, ['#7c6fd6', '#4a6fd4', '#9a5fc0']), size: range(rng, 0.45, 0.8) }, t);
      ctx.globalAlpha = 1;
    }
    distantSilhouettes(ctx, rng, 'rgba(14,16,52,0.8)', 512, 6, 130);
    sandFloor(ctx, rng, 478, '#3a3f78', '#23264e');
    rocks(ctx, rng, 7, 512, '#2c3060');
    plankton(ctx, rng, 110, '#cfe4ff', 2.4);
    for (let i = 0; i < 6; i++) {
      drawElement(ctx, { t: 'mushroom', color: pick(rng, ['#38bdf8', '#a78bfa', '#34d399']), size: range(rng, 0.5, 0.8) }, range(rng, 26, SCENE_W - 26), 528, t);
    }
    bubbleColumns(ctx, rng, t, 2);
  },

  koi(ctx, rng, t) {
    waterGradient(ctx, [[0, '#7fc8a9'], [0.5, '#3d9b7a'], [1, '#1d6a58']]);
    // rippled surface band
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 16; i++) {
      const x = range(rng, 10, SCENE_W - 70);
      const y = range(rng, 14, 62);
      ctx.beginPath();
      ctx.ellipse(x, y, range(rng, 18, 42), 4.5, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    lightRays(ctx, rng, 0.09);
    distantSilhouettes(ctx, rng, 'rgba(24,92,72,0.5)', 500, 6, 150);
    sandFloor(ctx, rng, 472, '#d8c493', '#b0945e');
    rocks(ctx, rng, 10, 508, '#6b7d74');
    // reeds at the edges
    ctx.strokeStyle = '#1f7a4d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const edge = i % 2 === 0 ? range(rng, 4, 52) : range(rng, SCENE_W - 52, SCENE_W - 4);
      const h = range(rng, 120, 250);
      ctx.beginPath();
      ctx.moveTo(edge, 536);
      ctx.quadraticCurveTo(edge + range(rng, -14, 14), 536 - h * 0.6, edge + range(rng, -22, 22), 536 - h);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      drawElement(ctx, { t: 'pad', size: range(rng, 0.6, 1) }, range(rng, 60, SCENE_W - 60), range(rng, 96, 440), t);
    }
    for (let i = 0; i < 5; i++) {
      drawElement(ctx, { t: 'koi', color: pick(rng, ['#f8fafc', '#fb923c', '#facc15']), patch: pick(rng, ['#e05252', '#334155', null]), size: range(rng, 0.55, 0.85), flip: rng() > 0.5, rot: range(rng, -0.25, 0.25) }, range(rng, 70, SCENE_W - 70), range(rng, 110, 420), t);
    }
    plankton(ctx, rng, 34, '#eafff2', 2);
    bubbleColumns(ctx, rng, t, 2);
  },

  penguin(ctx, rng, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, 380);
    sky.addColorStop(0, '#101d42');
    sky.addColorStop(0.6, '#274b7a');
    sky.addColorStop(1, '#7fb2d9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    // aurora ribbons
    for (let band = 0; band < 3; band++) {
      ctx.save();
      ctx.globalAlpha = 0.32 - band * 0.08;
      ctx.fillStyle = ['#4ade80', '#2dd4bf', '#a78bfa'][band];
      ctx.beginPath();
      ctx.moveTo(-20, 70 + band * 34);
      for (let x = 0; x <= SCENE_W + 40; x += 40) {
        ctx.lineTo(x, 58 + band * 34 + Math.sin(x * 0.012 + band * 1.7 + t * 0.25) * 26);
      }
      for (let x = SCENE_W + 40; x >= -20; x -= 40) {
        ctx.lineTo(x, 108 + band * 34 + Math.sin(x * 0.012 + band * 1.7 + t * 0.25) * 26);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    plankton(ctx, rng, 90, '#ffffff', 1.8);
    ctx.fillStyle = '#f4f9ff';
    circle(ctx, 84, 78, 24);
    ctx.fillStyle = 'rgba(180,205,235,0.8)';
    circle(ctx, 76, 70, 5);
    circle(ctx, 92, 86, 4);
    // mountains + ice
    distantSilhouettes(ctx, rng, 'rgba(70,110,160,0.75)', 420, 7, 210);
    ctx.fillStyle = 'rgba(240,248,255,0.9)';
    for (let i = 0; i < 7; i++) {
      const x = range(rng, 0, SCENE_W);
      ellipse(ctx, x, range(rng, 250, 330), range(rng, 22, 48), 9, 0);
    }
    const ice = ctx.createLinearGradient(0, 400, 0, SCENE_H);
    ice.addColorStop(0, '#eaf6ff');
    ice.addColorStop(1, '#b9dcf2');
    ctx.fillStyle = ice;
    ctx.beginPath();
    ctx.moveTo(0, 428);
    for (let x = 0; x <= SCENE_W; x += 60) ctx.quadraticCurveTo(x + 30, 414 + range(rng, 0, 16), x + 60, 426 + range(rng, 0, 12));
    ctx.lineTo(SCENE_W, SCENE_H);
    ctx.lineTo(0, SCENE_H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 90; i++) circle(ctx, range(rng, 2, SCENE_W - 2), range(rng, 436, SCENE_H - 4), range(rng, 0.8, 2));
    // background penguins
    for (let i = 0; i < 5; i++) {
      drawElement(ctx, { t: 'penguin', size: range(rng, 0.42, 0.62), flip: rng() > 0.5 }, range(rng, 40, SCENE_W - 40), range(rng, 392, 438), t);
    }
    // falling snow (positions wrap with time, identical in both tanks)
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 60; i++) {
      const x = (range(rng, 0, SCENE_W) + Math.sin(t + i) * 8 + SCENE_W) % SCENE_W;
      const y = (range(rng, 0, SCENE_H) + t * 22) % SCENE_H;
      circle(ctx, x, y, range(rng, 1, 2.6));
    }
  },

  trench(ctx, rng, t) {
    waterGradient(ctx, [[0, '#0a1c33'], [0.6, '#061224'], [1, '#030a18']]);
    // rock walls
    for (const side of [0, 1]) {
      ctx.fillStyle = '#12283f';
      ctx.beginPath();
      if (side === 0) {
        ctx.moveTo(0, 0);
        for (let y = 0; y <= SCENE_H; y += 54) ctx.lineTo(range(rng, 26, 84), y);
        ctx.lineTo(0, SCENE_H);
      } else {
        ctx.moveTo(SCENE_W, 0);
        for (let y = 0; y <= SCENE_H; y += 54) ctx.lineTo(SCENE_W - range(rng, 26, 84), y);
        ctx.lineTo(SCENE_W, SCENE_H);
      }
      ctx.closePath();
      ctx.fill();
    }
    // vent chimneys with drifting smoke
    for (let i = 0; i < 3; i++) {
      const x = range(rng, 90, SCENE_W - 90);
      ctx.fillStyle = '#1b324a';
      ctx.beginPath();
      ctx.moveTo(x - 26, 540);
      ctx.lineTo(x - 9, 452);
      ctx.lineTo(x + 11, 452);
      ctx.lineTo(x + 28, 540);
      ctx.closePath();
      ctx.fill();
      for (let p = 0; p < 6; p++) {
        const rise = (p * 34 + t * 30) % 190;
        ctx.fillStyle = `rgba(160,190,215,${0.24 - rise / 900})`;
        circle(ctx, x + Math.sin(t + p) * 7 + rise * 0.12, 446 - rise, 8 + rise * 0.09);
      }
      ctx.fillStyle = 'rgba(255,140,60,0.85)';
      ellipse(ctx, x, 454, 10, 3.6, 0);
    }
    sandFloor(ctx, rng, 486, '#27435e', '#16283c');
    rocks(ctx, rng, 8, 518, '#1d354e');
    plankton(ctx, rng, 130, '#9fe8ff', 2.6);
    for (let i = 0; i < 5; i++) {
      drawElement(ctx, { t: 'crystal', color: pick(rng, ['#22d3ee', '#818cf8', '#34d399']), size: range(rng, 0.4, 0.7) }, range(rng, 60, SCENE_W - 60), 536, t);
    }
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.55;
      drawElement(ctx, { t: 'lanternFish', color: '#274b6e', size: range(rng, 0.5, 0.75), flip: rng() > 0.5, spots: 4 }, range(rng, 90, SCENE_W - 90), range(rng, 80, 330), t);
      ctx.globalAlpha = 1;
    }
    bubbleColumns(ctx, rng, t, 2);
  },
};

export function paintScene(ctx, level, variant, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE_W, SCENE_H);
  ctx.clip();
  const rng = makeRng(level.seed);
  BACKDROPS[level.theme](ctx, rng, t || 0);
  // The difference elements: variant picks side A or side B of each one.
  for (const diff of level.differences) {
    const el = variant === 'B' ? diff.b : diff.a;
    if (!el) continue;
    const x = (variant === 'B' ? (diff.bx ?? diff.x) : diff.x) + (el.dx || 0);
    const y = (variant === 'B' ? (diff.by ?? diff.y) : diff.y) + (el.dy || 0);
    drawElement(ctx, el, x, y, t || 0);
  }
  // glass sheen
  const sheen = ctx.createLinearGradient(0, 0, SCENE_W, SCENE_H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  ctx.restore();
}
