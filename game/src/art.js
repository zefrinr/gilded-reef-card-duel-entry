// Procedural reef art: every card face, creature and backdrop is drawn
// with canvas shapes at runtime. No image files, no network requests.

import { SUITS } from './cards.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSuitGlyph(ctx, suit, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  const s = size / 2;
  if (suit === 'tide') {
    for (const dy of [-s * 0.45, s * 0.35]) {
      ctx.beginPath();
      ctx.moveTo(-s, dy);
      ctx.bezierCurveTo(-s * 0.4, dy - s * 0.7, s * 0.4, dy + s * 0.7, s, dy);
      ctx.stroke();
    }
  } else if (suit === 'ember') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.6, s * 0.8, 0, s);
    ctx.bezierCurveTo(-s * 0.6, s * 0.8, -s * 0.9, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,.9)';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.35, s * 0.32, s * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'shell') {
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 4.4; a += 0.25) {
      const r = s * (a / (Math.PI * 4.4));
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.8);
    ctx.bezierCurveTo(-s * 0.8, -s * 0.5, s * 0.2, -s, s * 0.85, -s * 0.85);
    ctx.bezierCurveTo(s * 0.8, s * 0.3, -s * 0.1, s * 0.85, -s * 0.7, s * 0.8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = size * 0.09;
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.65);
    ctx.quadraticCurveTo(0, 0, s * 0.65, -s * 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

function eye(ctx, x, y, r) {
  ctx.fillStyle = '#fff8e7';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#17323b';
  ctx.beginPath(); ctx.arc(x + r * 0.25, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

// Stylised creature portraits, one small painter per art key.
export function drawCreatureArt(ctx, art, suit, x, y, w, h) {
  const suitInfo = SUITS[suit];
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, suitInfo.color);
  grad.addColorStop(1, suitInfo.deep);
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  // light rays and bubbles
  ctx.fillStyle = 'rgba(255,255,255,.13)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + w * (0.15 + i * 0.3), y);
    ctx.lineTo(x + w * (0.35 + i * 0.3), y);
    ctx.lineTo(x + w * (0.2 + i * 0.3), y + h);
    ctx.lineTo(x + w * i * 0.3, y + h);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 7; i++) {
    const bx = x + ((i * 37) % 90) / 100 * w;
    const by = y + ((i * 53) % 85) / 100 * h;
    ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  const cx = x + w / 2;
  const cy = y + h / 2;
  const u = Math.min(w, h) / 100;
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';

  const body = (color, rx, ry, dy = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, dy * u, rx * u, ry * u, 0, 0, Math.PI * 2); ctx.fill();
  };
  const fin = (color, pts) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * u, py * u) : ctx.moveTo(px * u, py * u)));
    ctx.closePath(); ctx.fill();
  };

  switch (art) {
    case 'crab':
      body('#d95f43', 34, 24, 8);
      for (const s of [-1, 1]) {
        ctx.strokeStyle = '#b84a32'; ctx.lineWidth = 6 * u;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(s * 26 * u, (14 + i * 8) * u);
          ctx.lineTo(s * 48 * u, (26 + i * 10) * u);
          ctx.stroke();
        }
        ctx.fillStyle = '#e2703a';
        ctx.beginPath(); ctx.arc(s * 42 * u, -14 * u, 15 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = suitInfo.deep;
        ctx.beginPath();
        ctx.moveTo(s * 42 * u, -14 * u);
        ctx.lineTo(s * 56 * u, -24 * u);
        ctx.lineTo(s * 50 * u, -6 * u);
        ctx.closePath(); ctx.fill();
      }
      eye(ctx, -11 * u, -8 * u, 6 * u); eye(ctx, 11 * u, -8 * u, 6 * u);
      break;
    case 'fish':
      fin('#f2b04e', [[-8, 0], [-42, -24], [-38, 0], [-42, 24]]);
      body('#f6c453', 34, 22);
      fin('#e2703a', [[-6, -18], [10, -34], [18, -14]]);
      ctx.fillStyle = 'rgba(255,240,190,.95)';
      ctx.beginPath(); ctx.arc(24 * u, 2 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      eye(ctx, 14 * u, -6 * u, 5.5 * u);
      break;
    case 'sprite':
      body('#9ccc7a', 20, 30, 4);
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = '#5d8f4c'; ctx.lineWidth = 7 * u;
        ctx.beginPath();
        ctx.moveTo(i * 9 * u, -22 * u);
        ctx.quadraticCurveTo(i * 16 * u, -44 * u, i * 7 * u, -52 * u);
        ctx.stroke();
      }
      eye(ctx, -8 * u, -4 * u, 5 * u); eye(ctx, 8 * u, -4 * u, 5 * u);
      ctx.strokeStyle = '#3f6b35'; ctx.lineWidth = 3 * u;
      ctx.beginPath(); ctx.arc(0, 8 * u, 8 * u, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      break;
    case 'seal':
      fin('#7fb8c9', [[-30, 10], [-52, 30], [-24, 34]]);
      body('#a8d3de', 38, 24);
      body('#e8f4f6', 26, 15, 8);
      fin('#7fb8c9', [[-4, 16], [16, 36], [26, 14]]);
      eye(ctx, 22 * u, -7 * u, 5.5 * u);
      ctx.fillStyle = '#17323b';
      ctx.beginPath(); ctx.arc(36 * u, 2 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'hermit': {
      ctx.fillStyle = '#c98f3d';
      ctx.beginPath(); ctx.arc(-6 * u, 0, 36 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a5f16'; ctx.lineWidth = 5 * u;
      for (const r of [26, 17, 9]) { ctx.beginPath(); ctx.arc(-6 * u, 0, r * u, 0.4, Math.PI * 1.7); ctx.stroke(); }
      body('#d95f43', 16, 13, 16);
      ctx.save(); ctx.translate(24 * u, 14 * u); eye(ctx, 0, 0, 5 * u); ctx.restore();
      break;
    }
    case 'eel':
      ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 17 * u;
      ctx.beginPath();
      ctx.moveTo(-46 * u, 26 * u);
      ctx.bezierCurveTo(-20 * u, -30 * u, 12 * u, 34 * u, 34 * u, -16 * u);
      ctx.stroke();
      ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 6 * u;
      ctx.beginPath();
      ctx.moveTo(-46 * u, 20 * u);
      ctx.bezierCurveTo(-20 * u, -36 * u, 12 * u, 28 * u, 34 * u, -22 * u);
      ctx.stroke();
      eye(ctx, 36 * u, -18 * u, 5 * u);
      break;
    case 'diver':
      body('#2e6f8e', 17, 30, 8);
      ctx.fillStyle = '#f0c8a0';
      ctx.beginPath(); ctx.arc(0, -26 * u, 14 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.arc(0, -30 * u, 15 * u, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(24 * u, 16 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      eye(ctx, -5 * u, -26 * u, 3.5 * u); eye(ctx, 6 * u, -26 * u, 3.5 * u);
      break;
    case 'golem':
      body('#e58e8e', 30, 34, 6);
      for (const [px, py, r] of [[-26, -22, 13], [0, -34, 15], [26, -22, 13], [-34, 8, 11], [34, 8, 11]]) {
        ctx.fillStyle = '#f0a6a0';
        ctx.beginPath(); ctx.arc(px * u, py * u, r * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c96f6f';
        ctx.beginPath(); ctx.arc(px * u, py * u, r * 0.45 * u, 0, Math.PI * 2); ctx.fill();
      }
      eye(ctx, -10 * u, -2 * u, 5 * u); eye(ctx, 10 * u, -2 * u, 5 * u);
      break;
    case 'ray':
      fin('#4a7fa5', [[0, -34], [52, 6], [18, 20], [0, 12], [-18, 20], [-52, 6]]);
      fin('#6fa8c9', [[0, -24], [34, 4], [0, 10], [-34, 4]]);
      ctx.strokeStyle = '#4a7fa5'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(0, 16 * u); ctx.quadraticCurveTo(8 * u, 38 * u, -6 * u, 52 * u); ctx.stroke();
      eye(ctx, -9 * u, -14 * u, 4.5 * u); eye(ctx, 9 * u, -14 * u, 4.5 * u);
      break;
    case 'turtle':
      body('#5d8f4c', 38, 28, 8);
      ctx.fillStyle = '#7fb069';
      ctx.beginPath(); ctx.ellipse(0, 2 * u, 30 * u, 22 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3f6b35'; ctx.lineWidth = 3 * u;
      for (const dx of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(dx * u, -18 * u); ctx.lineTo(dx * u, 22 * u); ctx.stroke(); }
      ctx.fillStyle = '#e2703a';
      ctx.beginPath(); ctx.arc(0, -24 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      body('#8fbf7a', 13, 11, 0);
      ctx.save(); ctx.translate(42 * u, 2 * u);
      ctx.fillStyle = '#8fbf7a';
      ctx.beginPath(); ctx.arc(0, 0, 12 * u, 0, Math.PI * 2); ctx.fill();
      eye(ctx, 3 * u, -3 * u, 4 * u);
      ctx.restore();
      break;
    case 'octopus':
      body('#b565a7', 30, 28, -8);
      ctx.strokeStyle = '#9b4d8f'; ctx.lineWidth = 9 * u;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9 * u, 14 * u);
        ctx.quadraticCurveTo(i * 15 * u, 34 * u, i * 8 * u, 46 * u);
        ctx.stroke();
      }
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath(); ctx.arc(0, -38 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
      eye(ctx, -11 * u, -10 * u, 6 * u); eye(ctx, 11 * u, -10 * u, 6 * u);
      break;
    case 'jelly':
      ctx.fillStyle = 'rgba(240,220,255,.92)';
      ctx.beginPath(); ctx.arc(0, -6 * u, 32 * u, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,170,240,.9)'; ctx.lineWidth = 6 * u;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9 * u, -4 * u);
        ctx.bezierCurveTo(i * 14 * u, 16 * u, i * 4 * u, 30 * u, i * 10 * u, 48 * u);
        ctx.stroke();
      }
      eye(ctx, -10 * u, -16 * u, 5 * u); eye(ctx, 10 * u, -16 * u, 5 * u);
      break;
    case 'shark':
      fin('#5b7d99', [[-16, 0], [-48, -26], [-42, 2], [-48, 26]]);
      body('#7d9db5', 40, 21);
      body('#eef4f7', 30, 12, 9);
      fin('#5b7d99', [[-8, -16], [6, -38], [16, -14]]);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) fin('#ffffff', [[24 + i * 6, 8], [27 + i * 6, 16], [30 + i * 6, 8]]);
      eye(ctx, 24 * u, -6 * u, 5 * u);
      break;
    case 'phoenix':
      fin('#e2703a', [[0, -6], [-50, -34], [-38, 8], [-14, 2]]);
      fin('#f2a65a', [[0, -6], [50, -34], [38, 8], [14, 2]]);
      body('#d95f43', 17, 27, 4);
      body('#f6c453', 11, 18, 8);
      ctx.fillStyle = '#f6c453';
      ctx.beginPath(); ctx.arc(0, -28 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      fin('#e2703a', [[8, -28], [24, -22], [8, -18]]);
      eye(ctx, 3 * u, -30 * u, 4 * u);
      break;
    case 'whale':
      fin('#3d6b8e', [[-34, 0], [-56, -22], [-50, 4], [-56, 26]]);
      body('#4a7fa5', 44, 27);
      body('#dbeaf2', 34, 15, 11);
      ctx.strokeStyle = '#dbeaf2'; ctx.lineWidth = 3 * u;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo((8 + i * 12) * u, 16 * u); ctx.lineTo((8 + i * 12) * u, 24 * u); ctx.stroke(); }
      eye(ctx, 30 * u, -6 * u, 5 * u);
      break;
    case 'bell':
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.moveTo(-26 * u, 26 * u);
      ctx.bezierCurveTo(-24 * u, -18 * u, -12 * u, -34 * u, 0, -34 * u);
      ctx.bezierCurveTo(12 * u, -34 * u, 24 * u, -18 * u, 26 * u, 26 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b57f24';
      ctx.fillRect(-30 * u, 24 * u, 60 * u, 9 * u);
      ctx.beginPath(); ctx.arc(0, 42 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a5f16'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.arc(0, -38 * u, 8 * u, 0, Math.PI * 2); ctx.stroke();
      eye(ctx, -9 * u, 2 * u, 5 * u); eye(ctx, 9 * u, 2 * u, 5 * u);
      break;
    default: {
      // Spell emblems: a glowing suit sigil over waves.
      ctx.fillStyle = 'rgba(255,248,231,.92)';
      ctx.beginPath(); ctx.arc(0, -4 * u, 30 * u, 0, Math.PI * 2); ctx.fill();
      drawSuitGlyph(ctx, suit, 0, -4 * u, 42 * u, suitInfo.deep);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(-44 * u, 38 * u);
      ctx.bezierCurveTo(-22 * u, 26 * u, 22 * u, 50 * u, 44 * u, 38 * u);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines) return;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

// A full readable card face: cost gem, suit, art, name, rules, power/health.
export function drawCardFace(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.lift) { ctx.translate(0, -opts.lift); }
  ctx.shadowColor = 'rgba(0,0,0,.45)';
  ctx.shadowBlur = opts.selected ? 22 : 10;
  ctx.shadowOffsetY = 5;
  roundRect(ctx, x, y, w, h, 12);
  const paper = ctx.createLinearGradient(x, y, x, y + h);
  paper.addColorStop(0, '#fff6dd');
  paper.addColorStop(1, '#f3dfae');
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.strokeStyle = opts.selected ? '#ffd95e' : suit.deep;
  ctx.stroke();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = suit.color;
  ctx.stroke();

  drawCreatureArt(ctx, card.art, card.suit, x + 8, y + 30, w - 16, h * 0.42);

  // name banner, inset so the cost gem and suit glyph never cover it
  ctx.fillStyle = suit.deep;
  roundRect(ctx, x + 25, y + 6, w - 50, 21, 6);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  const nameSize = card.name.length > 13 ? w * 0.082 : w * 0.098;
  ctx.font = `700 ${Math.max(9.5, nameSize)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.name, x + w / 2, y + 17, w - 54);

  // cost gem (top-left) and suit (top-right)
  ctx.fillStyle = '#1d7f9e';
  ctx.beginPath(); ctx.arc(x + 15, y + 17, 12, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#bfe9f5'; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(String(card.cost), x + 15, y + 18);
  drawSuitGlyph(ctx, card.suit, x + w - 15, y + 17, 17, '#fff8e7');

  // type line
  const typeY = y + 38 + h * 0.42;
  ctx.fillStyle = suit.deep;
  ctx.font = `700 ${Math.max(9, w * 0.082)}px Georgia, serif`;
  const typeText = card.kind === 'creature'
    ? `${suit.label} creature${card.ability ? ` · ${card.ability}` : ''}`
    : `${suit.label} spell`;
  ctx.fillText(typeText.toUpperCase(), x + w / 2, typeY, w - 14);

  ctx.fillStyle = '#4a3a22';
  ctx.font = `${Math.max(9, w * 0.082)}px Georgia, serif`;
  wrapText(ctx, card.text, x + w / 2, typeY + 14, w - 16, 11.5, 3);

  if (card.kind === 'creature') {
    const power = opts.power ?? card.power;
    const health = opts.health ?? card.health;
    // power sword badge, health heart badge
    ctx.fillStyle = '#b84a32';
    ctx.beginPath(); ctx.arc(x + 16, y + h - 15, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f7d4c';
    ctx.beginPath(); ctx.arc(x + w - 16, y + h - 15, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 15px Georgia, serif';
    ctx.fillText(String(power), x + 16, y + h - 14);
    ctx.fillText(String(health), x + w - 16, y + h - 14);
    ctx.font = '700 8px Georgia, serif';
    ctx.fillText('PWR', x + 16, y + h - 30);
    ctx.fillText('HP', x + w - 16, y + h - 30);
  } else {
    ctx.fillStyle = suit.deep;
    ctx.font = `italic 700 ${Math.max(9, w * 0.085)}px Georgia, serif`;
    ctx.fillText('— spell —', x + w / 2, y + h - 14);
  }
  if (opts.dim) {
    roundRect(ctx, x, y, w, h, 12);
    ctx.fillStyle = 'rgba(10,35,45,.45)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,.4)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, -w / 2, -h / 2, w, h, 10);
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  grad.addColorStop(0, '#17617c');
  grad.addColorStop(1, '#0a3448');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  roundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 8);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawSuitGlyph(ctx, 'shell', 0, 0, Math.min(w, h) * 0.55, '#f2c14e');
  drawSuitGlyph(ctx, 'tide', 0, h * 0.32, Math.min(w, h) * 0.4, 'rgba(191,233,245,.85)');
  ctx.restore();
}

// The drowned table backdrop: deep water, god rays, coral silhouettes.
export function drawReefBackdrop(ctx, w, h, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0d4356');
  grad.addColorStop(0.55, '#08303f');
  grad.addColorStop(1, '#051e29');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,236,180,.07)';
  for (let i = 0; i < 5; i++) {
    const sway = Math.sin(t * 0.4 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(120 + i * 260 + sway, 0);
    ctx.lineTo(210 + i * 260 + sway, 0);
    ctx.lineTo(120 + i * 260, h);
    ctx.lineTo(-40 + i * 260, h);
    ctx.closePath(); ctx.fill();
  }
  // distant coral and kelp silhouettes
  for (let i = 0; i < 26; i++) {
    const x = (i * 97) % w;
    const tall = 40 + ((i * 61) % 90);
    ctx.strokeStyle = i % 3 ? 'rgba(20,90,80,.55)' : 'rgba(150,80,70,.5)';
    ctx.lineWidth = 5 + (i % 4);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.quadraticCurveTo(x + Math.sin(t + i) * 12, h - tall * 0.6, x + Math.sin(t * 0.7 + i * 2) * 16, h - tall);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 40; i++) {
    const bx = (i * 173 + Math.sin(t * 0.8 + i) * 8) % w;
    const by = h - ((i * 89 + t * 22) % (h + 40));
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  // vignette
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}
