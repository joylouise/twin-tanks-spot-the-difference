// Procedural tank art: every creature, plant and backdrop is drawn with Canvas 2D.
// No images, no fonts, no network. A scene is painted twice (Tank A / Tank B);
// the only differences between the two are the level's difference elements.

import { makeRng, range, pick } from './rng.js';

export const SCENE_W = 600;
export const SCENE_H = 540;

function ellipse(ctx, x, y, rx, ry, rot) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { roundRect, circle, ellipse };

// ---------------------------------------------------------------- creatures

export function drawFish(ctx, x, y, o) {
  const s = o.size || 1;
  const dir = o.flip ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  // tail
  ctx.fillStyle = o.fin || o.color;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-46, -20, -44, -26);
  ctx.quadraticCurveTo(-34, -6, -34, 0);
  ctx.quadraticCurveTo(-34, 6, -44, 26);
  ctx.quadraticCurveTo(-46, 20, -26, 0);
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -22, 0, 22);
  grad.addColorStop(0, o.color);
  grad.addColorStop(1, o.belly || o.color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-8, -24, 18, -16);
  ctx.quadraticCurveTo(36, -6, 36, 0);
  ctx.quadraticCurveTo(36, 6, 18, 16);
  ctx.quadraticCurveTo(-8, 24, -30, 0);
  ctx.fill();
  // stripes clipped to the body
  if (o.stripes) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = o.stripeColor || 'rgba(255,255,255,0.85)';
    for (let i = 0; i < o.stripes; i++) {
      const sx = 14 - i * 16;
      ctx.beginPath();
      ctx.ellipse(sx, 0, 5.5, 24, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // dorsal + pectoral fins
  ctx.fillStyle = o.fin || o.color;
  ctx.beginPath();
  ctx.moveTo(-12, -16);
  ctx.quadraticCurveTo(2, -30, 14, -17);
  ctx.quadraticCurveTo(0, -12, -12, -16);
  ctx.fill();
  ctx.globalAlpha = 0.75;
  ctx.beginPath();
  ctx.ellipse(2, 8, 12, 5, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // eye + smile
  ctx.fillStyle = '#fff';
  circle(ctx, 24, -5, 5);
  ctx.fillStyle = '#10222e';
  circle(ctx, 25.5, -5, 2.8);
  ctx.fillStyle = '#fff';
  circle(ctx, 26.5, -6.2, 1.1);
  ctx.strokeStyle = 'rgba(10,30,40,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(31, 3, 4.5, 0.15 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawKoi(ctx, x, y, o) {
  const s = o.size || 1;
  const dir = o.flip ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  ctx.scale(dir * s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.quadraticCurveTo(-52, -22, -50, -4);
  ctx.quadraticCurveTo(-44, 0, -50, 4);
  ctx.quadraticCurveTo(-52, 22, -30, 0);
  ctx.fill();
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.quadraticCurveTo(-10, -19, 20, -13);
  ctx.quadraticCurveTo(40, -5, 40, 0);
  ctx.quadraticCurveTo(40, 5, 20, 13);
  ctx.quadraticCurveTo(-10, 19, -34, 0);
  ctx.fill();
  if (o.patch) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = o.patch;
    ellipse(ctx, -6, -6, 15, 9, 0.4);
    ellipse(ctx, 16, 7, 11, 7, -0.3);
    ellipse(ctx, -24, 5, 9, 6, 0.2);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(4, 12, 13, 5, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14242e';
  circle(ctx, 29, -5, 3);
  circle(ctx, 29, 5, 3);
  ctx.strokeStyle = 'rgba(20,36,46,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(38, -3);
  ctx.quadraticCurveTo(46, -7, 48, -12);
  ctx.moveTo(38, 3);
  ctx.quadraticCurveTo(46, 7, 48, 12);
  ctx.stroke();
  ctx.restore();
}

export function drawJelly(ctx, x, y, o, t) {
  const s = o.size || 1;
  const pulse = 1 + Math.sin((t || 0) * 2 + x * 0.05) * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * pulse, s / pulse);
  // tentacles
  ctx.strokeStyle = o.color;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 8, 8);
    const sway = Math.sin((t || 0) * 1.6 + i) * 6;
    ctx.bezierCurveTo(i * 8 + sway, 30, i * 10 - sway, 52, i * 9 + sway, 74);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // bell
  const grad = ctx.createRadialGradient(-8, -18, 4, 0, 0, 42);
  grad.addColorStop(0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.35, o.color);
  grad.addColorStop(1, o.deep || o.color);
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(-34, 10);
  ctx.quadraticCurveTo(-36, -30, 0, -34);
  ctx.quadraticCurveTo(36, -30, 34, 10);
  for (let i = 0; i < 5; i++) {
    ctx.quadraticCurveTo(27 - i * 14, 20, 20 - i * 14, 10);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  if (o.spots) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const spots = [[-16, -14, 4], [4, -22, 5], [18, -8, 3.4], [-4, -6, 3], [12, -18, 2.6]];
    for (let i = 0; i < Math.min(o.spots, spots.length); i++) {
      circle(ctx, spots[i][0], spots[i][1], spots[i][2]);
    }
  }
  // face
  ctx.fillStyle = 'rgba(20,20,50,0.8)';
  circle(ctx, -9, -8, 2.6);
  circle(ctx, 9, -8, 2.6);
  ctx.strokeStyle = 'rgba(20,20,50,0.7)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -4, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawPenguin(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((o.flip ? -1 : 1) * s, s);
  // feet
  ctx.fillStyle = '#f59e0b';
  ellipse(ctx, -11, 44, 11, 4.5, 0);
  ellipse(ctx, 12, 44, 11, 4.5, 0);
  // body
  ctx.fillStyle = o.body || '#22364a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // flippers
  ctx.fillStyle = o.body || '#22364a';
  ctx.beginPath();
  ctx.ellipse(-30, 6, 9, 26, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(30, 6, 9, 26, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // belly
  ctx.fillStyle = '#f4fbff';
  ctx.beginPath();
  ctx.ellipse(0, 12, 20, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  // face
  ctx.fillStyle = '#f4fbff';
  ellipse(ctx, -11, -30, 10, 12, 0.2);
  ellipse(ctx, 11, -30, 10, 12, -0.2);
  ctx.fillStyle = '#10222e';
  circle(ctx, -10, -31, 3.2);
  circle(ctx, 10, -31, 3.2);
  ctx.fillStyle = '#fff';
  circle(ctx, -9, -32.2, 1.2);
  circle(ctx, 11, -32.2, 1.2);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(6, -24);
  ctx.lineTo(0, -16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,150,170,0.55)';
  circle(ctx, -19, -21, 4.5);
  circle(ctx, 19, -21, 4.5);
  if (o.scarf) {
    ctx.fillStyle = o.scarf;
    roundRect(ctx, -24, -17, 48, 11, 5);
    ctx.fill();
    roundRect(ctx, 12, -8, 11, 30, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(12, 14, 11, 3);
    ctx.fillRect(12, 19, 11, 3);
  }
  if (o.hat) {
    ctx.fillStyle = o.hat;
    ctx.beginPath();
    ctx.ellipse(0, -43, 24, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, -26, -46, 52, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    circle(ctx, 0, -52, 7);
  }
  ctx.restore();
}

export function drawTurtle(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((o.flip ? -1 : 1) * s, s);
  ctx.fillStyle = '#5da271';
  ellipse(ctx, -28, 18, 16, 7, 0.6);
  ellipse(ctx, 26, 19, 16, 7, -0.5);
  ellipse(ctx, -34, -8, 13, 6, -0.7);
  ellipse(ctx, 47, -3, 13, 10.5, 0);
  ctx.fillStyle = '#7cc48f';
  ellipse(ctx, 50, -6, 8, 6, 0);
  ctx.fillStyle = o.shell || '#3f7d4e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 27, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(42, 14, 0, 15);
  ctx.quadraticCurveTo(-42, 14, -42, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,50,30,0.5)';
  ctx.lineWidth = 2;
  for (const [px, py, pr] of [[-20, -12, 10], [2, -17, 12], [22, -10, 9], [-4, -2, 10]]) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#10222e';
  circle(ctx, 52, -6, 3);
  ctx.fillStyle = '#fff';
  circle(ctx, 53, -7.2, 1.2);
  ctx.restore();
}

export function drawCrab(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((o.flip ? -1 : 1) * s, s);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-18, 6 + i * 4);
    ctx.quadraticCurveTo(-34, 10 + i * 6, -40, 20 + i * 5);
    ctx.moveTo(18, 6 + i * 4);
    ctx.quadraticCurveTo(34, 10 + i * 6, 40, 20 + i * 5);
    ctx.stroke();
  }
  // claws
  for (const side of [-1, 1]) {
    ctx.fillStyle = o.color;
    ctx.beginPath();
    ctx.ellipse(side * 34, -14, 13, 10, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(side * 40, -20, 8, 5, side * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.ellipse(0, 2, 28, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(-6, -6, 16, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // eye stalks
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-10, -26);
  ctx.moveTo(8, -14);
  ctx.lineTo(10, -26);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  circle(ctx, -10, -28, 5.5);
  circle(ctx, 10, -28, 5.5);
  ctx.fillStyle = '#10222e';
  circle(ctx, -10, -28, 2.8);
  circle(ctx, 10, -28, 2.8);
  ctx.restore();
}

export function drawSeahorse(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((o.flip ? -1 : 1) * s, s);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -34);
  ctx.bezierCurveTo(-16, -18, -14, 8, 2, 24);
  ctx.bezierCurveTo(16, 38, 2, 52, -10, 46);
  ctx.stroke();
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.ellipse(10, -38, 13, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  roundRect(ctx, 16, -42, 20, 7, 3.5);
  ctx.fill();
  // coronet + dorsal fin
  ctx.beginPath();
  ctx.moveTo(-2, -48);
  ctx.lineTo(3, -60);
  ctx.lineTo(8, -48);
  ctx.lineTo(13, -58);
  ctx.lineTo(16, -46);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(-18, -2, 13, 7, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-4 + i * 1.5, -20 + i * 13, 9, -0.6, 1.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#10222e';
  circle(ctx, 12, -40, 2.8);
  ctx.restore();
}

export function drawLanternFish(ctx, x, y, o, t) {
  const s = o.size || 1;
  const dir = o.flip ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  // glow spots
  ctx.fillStyle = 'rgba(140,240,255,0.9)';
  for (let i = 0; i < (o.spots ?? 5); i++) {
    circle(ctx, -18 + i * 11, 12 - Math.abs(i - 2) * 2, 2.6);
  }
  ctx.fillStyle = o.fin || '#1d3550';
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.quadraticCurveTo(-48, -18, -46, -4);
  ctx.quadraticCurveTo(-42, 0, -46, 6);
  ctx.quadraticCurveTo(-46, 20, -28, 2);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, -24, 0, 24);
  grad.addColorStop(0, o.color);
  grad.addColorStop(1, '#0e2238');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.quadraticCurveTo(-6, -27, 22, -17);
  ctx.quadraticCurveTo(42, -7, 42, 2);
  ctx.quadraticCurveTo(40, 16, 16, 22);
  ctx.quadraticCurveTo(-14, 26, -32, 0);
  ctx.fill();
  // teeth grin
  ctx.fillStyle = '#e8fbff';
  for (let i = 0; i < 5; i++) {
    const tx = 14 + i * 6;
    ctx.beginPath();
    ctx.moveTo(tx, 9);
    ctx.lineTo(tx + 4, 9);
    ctx.lineTo(tx + 2, 15);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#c9f4ff';
  circle(ctx, 24, -7, 6);
  ctx.fillStyle = '#08182a';
  circle(ctx, 25.5, -7, 3.2);
  // lure
  ctx.strokeStyle = 'rgba(160,230,255,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(8, -22);
  ctx.quadraticCurveTo(26, -44, 44, -38);
  ctx.stroke();
  const glowR = 15 + Math.sin((t || 0) * 3 + x) * 3;
  const glow = ctx.createRadialGradient(46, -36, 1, 46, -36, glowR);
  glow.addColorStop(0, 'rgba(255,246,180,0.95)');
  glow.addColorStop(0.4, 'rgba(255,220,120,0.55)');
  glow.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = glow;
  circle(ctx, 46, -36, glowR);
  ctx.fillStyle = '#fff3b0';
  circle(ctx, 46, -36, 5.5);
  ctx.restore();
}

// ---------------------------------------------------------------- flora & props

export function drawStarfish(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  ctx.scale(s, s);
  ctx.fillStyle = o.color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? 26 : 12;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.quadraticCurveTo(Math.cos(ang - 0.31) * rad * 1.05, Math.sin(ang - 0.31) * rad * 1.05, px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circle(ctx, Math.cos(ang) * 15, Math.sin(ang) * 15, 2.6);
    circle(ctx, Math.cos(ang) * 8, Math.sin(ang) * 8, 2);
  }
  circle(ctx, 0, 0, 3);
  ctx.restore();
}

export function drawShell(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.rot || 0);
  ctx.scale(s, s);
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.quadraticCurveTo(-26, 8, -24, -10);
  ctx.quadraticCurveTo(-14, -26, 0, -26);
  ctx.quadraticCurveTo(14, -26, 24, -10);
  ctx.quadraticCurveTo(26, 8, 0, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,40,0.35)';
  ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(i * 6, -6, i * 7.5, -20 + Math.abs(i) * 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawClam(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#8b6fb8';
  ctx.beginPath();
  ctx.ellipse(0, 8, 34, 16, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#a586cc';
  ctx.beginPath();
  ctx.ellipse(0, 6, 34, 15, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9c8f2';
  ctx.beginPath();
  ctx.ellipse(0, 4, 27, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  if (o.pearl) {
    const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, 11);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#cbb8e8');
    ctx.fillStyle = g;
    circle(ctx, 0, 0, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    circle(ctx, -3.5, -3.5, 2.6);
  }
  ctx.restore();
}

export function drawCoral(ctx, x, y, o) {
  const s = o.size || 1;
  const rng = makeRng(o.seed || 7);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = o.color;
  ctx.lineCap = 'round';
  const branch = (bx, by, ang, len, width, depth) => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + Math.cos(ang + 0.3) * len * 0.6, by + Math.sin(ang + 0.3) * len * 0.6, ex, ey);
    ctx.stroke();
    ctx.fillStyle = o.tip || '#ffd9ec';
    circle(ctx, ex, ey, width * 0.62);
    if (depth <= 0) return;
    branch(ex, ey, ang - range(rng, 0.25, 0.6), len * 0.72, width * 0.7, depth - 1);
    branch(ex, ey, ang + range(rng, 0.25, 0.6), len * 0.72, width * 0.7, depth - 1);
  };
  branch(0, 0, -Math.PI / 2, 34, 9, o.branches ?? 3);
  ctx.restore();
}

export function drawAnemone(ctx, x, y, o, t) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = o.base || '#7c4a8c';
  ctx.beginPath();
  ctx.ellipse(0, 4, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const ang = Math.PI + (i / 13) * Math.PI;
    const sway = Math.sin((t || 0) * 1.8 + i * 1.3) * 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 12, Math.sin(ang) * 5);
    ctx.quadraticCurveTo(Math.cos(ang) * 24, Math.sin(ang) * 20 - 8, Math.cos(ang) * 30 + sway, Math.sin(ang) * 26 - 16);
    ctx.stroke();
    ctx.fillStyle = o.tip || '#ffe3f2';
    circle(ctx, Math.cos(ang) * 30 + sway, Math.sin(ang) * 26 - 16, 3.4);
  }
  ctx.restore();
}

export function drawKelp(ctx, x, y, o, t) {
  const h = o.h || 220;
  const sway = Math.sin((t || 0) * 0.9 + x * 0.04) * 10;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(sway * 0.4, -h * 0.35, -sway * 0.5, -h * 0.7, sway, -h);
  ctx.stroke();
  ctx.fillStyle = o.leaf || o.color;
  const leaves = Math.floor(h / 34);
  for (let i = 1; i <= leaves; i++) {
    const f = i / (leaves + 0.5);
    const lx = sway * f * f * 1.4 - sway * 0.3 * f;
    const ly = -h * f;
    const side = i % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(side * (0.7 + Math.sin((t || 0) + i) * 0.08));
    ctx.beginPath();
    ctx.ellipse(side * 17, 0, 19, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (o.bulbs && i % 2 === 1) {
      ctx.fillStyle = '#d9b45b';
      circle(ctx, lx + side * 6, ly - 4, 5);
      ctx.fillStyle = o.leaf || o.color;
    }
  }
  ctx.restore();
}

export function drawPad(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 40, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = o.color || '#2e8b57';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 17, 0, 0.35, Math.PI * 2 - 0.35);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,60,35,0.45)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const ang = 0.6 + i * 0.85;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * 38, Math.sin(ang) * 15);
    ctx.stroke();
  }
  if (o.flower) drawLotus(ctx, 10, -8, { color: o.flower, size: 0.8 });
  ctx.restore();
}

export function drawLotus(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (const [dx, rot, scale] of [[-14, -0.6, 0.85], [14, 0.6, 0.85], [-7, -0.3, 1], [7, 0.3, 1], [0, 0, 1.1]]) {
    ctx.save();
    ctx.translate(dx, 0);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    const g = ctx.createLinearGradient(0, 6, 0, -26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, o.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(-10, -8, 0, -27);
    ctx.quadraticCurveTo(10, -8, 0, 6);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd94d';
  circle(ctx, 0, -4, 4.5);
  ctx.restore();
}

export function drawCrystal(ctx, x, y, o, t) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const shards = [[0, 58, 15], [-24, 38, 11], [24, 42, 12], [-42, 24, 8], [42, 26, 9]];
  for (const [dx, h, w] of shards) {
    const g = ctx.createLinearGradient(dx - w, 0, dx + w, -h);
    g.addColorStop(0, o.deep || '#155e75');
    g.addColorStop(0.55, o.color);
    g.addColorStop(1, '#e0fbff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(dx - w, 0);
    ctx.lineTo(dx - w * 0.35, -h * 0.72);
    ctx.lineTo(dx, -h);
    ctx.lineTo(dx + w * 0.4, -h * 0.66);
    ctx.lineTo(dx + w, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tw = 0.5 + Math.sin((t || 0) * 2.4 + x) * 0.5;
  ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.5})`;
  circle(ctx, 2, -46, 3);
  circle(ctx, -22, -28, 2.2);
  ctx.restore();
}

export function drawUrchin(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = o.color;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
    ctx.lineTo(Math.cos(ang) * 24, Math.sin(ang) * 24);
    ctx.stroke();
  }
  ctx.fillStyle = o.color;
  circle(ctx, 0, 0, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  circle(ctx, -4, -4, 3);
  ctx.restore();
}

export function drawBubbles(ctx, x, y, o, t) {
  const n = o.n || 4;
  const rng = makeRng(o.seed || 3);
  for (let i = 0; i < n; i++) {
    const bx = x + range(rng, -16, 16);
    const by = y - i * 17 + Math.sin((t || 0) * 2 + i * 1.7) * 2;
    const r = range(rng, 4, 9) * (o.size || 1);
    ctx.strokeStyle = 'rgba(200,240,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    circle(ctx, bx - r * 0.35, by - r * 0.35, r * 0.22);
  }
}

export function drawEgg(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = o.color || '#eaf6ff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,190,220,0.5)';
  circle(ctx, -5, -6, 3.4);
  circle(ctx, 6, 3, 2.6);
  circle(ctx, -2, 9, 2.2);
  ctx.restore();
}

export function drawSign(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-4, -6, 8, 52);
  ctx.fillStyle = o.color || '#a9743f';
  roundRect(ctx, -38, -34, 76, 30, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,15,0.6)';
  ctx.lineWidth = 2;
  roundRect(ctx, -38, -34, 76, 30, 5);
  ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(o.text || 'COVE', 0, -18);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 0, -36, 40, 7, 0);
  ctx.restore();
}

export function drawBucket(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = o.color || '#e05252';
  ctx.beginPath();
  ctx.moveTo(-22, -18);
  ctx.lineTo(22, -18);
  ctx.lineTo(17, 22);
  ctx.lineTo(-17, 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-22, -18, 44, 7);
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -18, 21, Math.PI, Math.PI * 2);
  ctx.stroke();
  if (o.fish) drawFish(ctx, 0, -24, { color: '#ffb347', belly: '#ffe0ae', size: 0.42, flip: true });
  ctx.restore();
}

export function drawLantern(ctx, x, y, o, t) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const flicker = 0.85 + Math.sin((t || 0) * 5 + x * 0.1) * 0.15;
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
  g.addColorStop(0, `rgba(255,214,120,${0.75 * flicker})`);
  g.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = g;
  circle(ctx, 0, 0, 46);
  ctx.strokeStyle = '#5b4632';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, -22);
  ctx.stroke();
  ctx.fillStyle = '#3d2c1e';
  roundRect(ctx, -13, -24, 26, 7, 3);
  ctx.fill();
  roundRect(ctx, -13, 17, 26, 7, 3);
  ctx.fill();
  ctx.fillStyle = o.color || '#ffd678';
  roundRect(ctx, -11, -17, 22, 34, 6);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 0, 0, 5.5, 10, 0);
  ctx.restore();
}

export function drawMushroom(ctx, x, y, o) {
  const s = o.size || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#e8dcc8';
  roundRect(ctx, -7, -16, 14, 20, 5);
  ctx.fill();
  ctx.fillStyle = o.color;
  ctx.beginPath();
  ctx.ellipse(0, -16, 30, 17, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(0, -4, -30, -16);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  circle(ctx, -13, -24, 4);
  circle(ctx, 8, -29, 5);
  circle(ctx, 19, -19, 3.2);
  ctx.restore();
}

const ELEMENT_DRAWERS = {
  fish: drawFish,
  koi: drawKoi,
  jelly: drawJelly,
  penguin: drawPenguin,
  turtle: drawTurtle,
  crab: drawCrab,
  seahorse: drawSeahorse,
  lanternFish: drawLanternFish,
  star: drawStarfish,
  shell: drawShell,
  clam: drawClam,
  coral: drawCoral,
  anemone: drawAnemone,
  kelp: drawKelp,
  pad: drawPad,
  lotus: drawLotus,
  crystal: drawCrystal,
  urchin: drawUrchin,
  bubbles: drawBubbles,
  egg: drawEgg,
  sign: drawSign,
  bucket: drawBucket,
  lantern: drawLantern,
  mushroom: drawMushroom,
};

export function drawElement(ctx, el, x, y, t) {
  if (!el) return;
  const drawer = ELEMENT_DRAWERS[el.t];
  if (drawer) drawer(ctx, x, y, el, t);
}

export function elementTypes() {
  return Object.keys(ELEMENT_DRAWERS);
}
