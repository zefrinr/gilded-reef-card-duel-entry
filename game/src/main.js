// Gilded Reef — Salt & Cinder Duel. Canvas front-end: title screen, the
// three-lane table (your hand below, the Warden's above), help overlay and
// win / loss screens. Rules live in engine.js; art in art.js.

import { CARDS, CARD_BY_ID, SUITS } from './cards.js';
import {
  createGame, playCard, canPlay, endPlayerTurn, runWardenTurn, stageShowcase,
} from './engine.js';
import { drawCardFace, drawCardBack, drawCreatureArt, drawReefBackdrop, drawSuitGlyph, roundRect } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const W = 1280;
const H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261218);

let mode = 'title'; // title | playing | over
let difficulty = 'reef';
let state = null;
let selected = -1;
let hoverLane = -1;
let hoverCard = -1;
let helpOpen = false;
let busy = false;
let message = '';
let messageUntil = 0;
let buttons = [];
let particles = [];
let floaters = [];
let startTime = performance.now();

function now() { return (performance.now() - startTime) / 1000; }

function startGame(diff = difficulty, gameSeed = seed + Math.floor(Math.random() * 100000)) {
  difficulty = diff;
  state = createGame({ seed: gameSeed, difficulty });
  mode = 'playing';
  selected = -1;
  busy = false;
  helpOpen = false;
  message = '';
  sfx.turn();
}

function stageShot(kind) {
  state = createGame({ seed, difficulty: 'reef' });
  if (kind === 'title') { mode = 'title'; return; }
  stageShowcase(state);
  selected = 2; // Gilded Octopus lifted, ready to play
  if (kind === 'table') { mode = 'playing'; return; }
  if (kind === 'win') {
    state.warden.life = 0;
    state.winner = 'player';
    state.phase = 'over';
    state.score = 1185;
    state.player.damageDealt = 30;
    state.warden.creaturesLost = 6;
    mode = 'over';
  }
  if (kind === 'loss') {
    state.player.life = 0;
    state.winner = 'warden';
    state.phase = 'over';
    state.score = 460;
    state.player.damageDealt = 17;
    state.warden.creaturesLost = 3;
    mode = 'over';
  }
}

function say(text) {
  message = text;
  messageUntil = now() + 2.6;
}

function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      life: 0.7 + Math.random() * 0.5, color, r: 2 + Math.random() * 3.5,
    });
  }
}

function floater(x, y, text, color = '#ffd95e') {
  floaters.push({ x, y, text, color, life: 1.25 });
}

const LANE_X = [86, 366, 646];
const LANE_W = 252;
const ENEMY_Y = 152;
const PLAYER_Y = 332;
const SLOT_H = 142;

function laneCenter(lane) { return LANE_X[lane] + LANE_W / 2; }

function tryPlay(lane) {
  if (!state || mode !== 'playing' || busy || selected < 0) return;
  const card = state.player.hand[selected];
  if (!card) return;
  const problem = canPlay(state, state.player, selected, lane);
  if (problem) { say(problem); sfx.error(); return; }
  const err = playCard(state, state.player, selected, lane);
  if (err) { say(err); sfx.error(); return; }
  if (card.kind === 'spell') sfx.spell(); else sfx.play();
  burst(laneCenter(lane), card.kind === 'creature' ? PLAYER_Y + 70 : ENEMY_Y + 70, SUITS[card.suit].color);
  floater(laneCenter(lane), PLAYER_Y - 14, card.name, '#fff3d6');
  selected = -1;
  checkOver();
}

function checkOver() {
  if (state && state.winner && mode === 'playing') {
    mode = 'over';
    if (state.winner === 'player') { sfx.win(); burst(640, 300, '#ffd95e', 70); }
    else sfx.lose();
  }
}

function endTurn() {
  if (!state || mode !== 'playing' || busy) return;
  selected = -1;
  busy = true;
  const events = endPlayerTurn(state);
  showCombat(events, 'player');
  if (state.winner) { busy = false; checkOver(); return; }
  say('The Reef Warden stirs…');
  setTimeout(() => {
    const result = runWardenTurn(state);
    for (const play of result.plays) {
      floater(laneCenter(play.lane), ENEMY_Y - 12, play.name, '#ffb59e');
      burst(laneCenter(play.lane), ENEMY_Y + 70, '#e2703a', 14);
    }
    showCombat(result.events, 'warden');
    busy = false;
    if (state.winner) checkOver();
    else { sfx.turn(); say(`Turn ${state.turn} — your tide is ${state.player.tide}.`); }
  }, 1150);
}

function showCombat(events, side) {
  for (const ev of events || []) {
    const x = laneCenter(ev.lane);
    if (ev.kind === 'clash') {
      sfx.clash();
      burst(x, side === 'player' ? ENEMY_Y + 76 : PLAYER_Y + 76, '#ffd95e', 26);
      floater(x, side === 'player' ? ENEMY_Y + 40 : PLAYER_Y + 40, `-${ev.amount}`, '#ff9d7a');
    } else if (ev.kind === 'face') {
      sfx.face();
      burst(side === 'player' ? 180 : 1080, side === 'player' ? 62 : 640, '#ff7a5c', 30);
      floater(x, side === 'player' ? 118 : 512, `${ev.name} hits for ${ev.amount}!`, '#ff9d7a');
    } else if (ev.kind === 'frozen') {
      floater(x, 300, `${ev.name} frozen`, '#bfe9f5');
    }
  }
}

// ---------- drawing helpers ----------

function panel(x, y, w, h, fill = 'rgba(6,38,50,.82)', stroke = 'rgba(217,164,65,.65)') {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function text(str, x, y, size = 16, color = '#fff3d6', align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawButton(x, y, w, h, label, action, primary = false, sub = '') {
  buttons.push({ x, y, w, h, action });
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  if (primary) { grad.addColorStop(0, '#f2c14e'); grad.addColorStop(1, '#c98f3d'); }
  else { grad.addColorStop(0, '#1d5a70'); grad.addColorStop(1, '#123f50'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = primary ? '#fff3d6' : 'rgba(217,164,65,.8)';
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 - (sub ? 9 : 0), primary ? 21 : 17, primary ? '#3a2a10' : '#fff3d6', 'center', 800);
  if (sub) text(sub, x + w / 2, y + h / 2 + 15, 12.5, primary ? '#5c4315' : '#bfe9f5', 'center', 600);
}

function tidePips(x, y, tide, maxTide, alignRight = false) {
  for (let i = 0; i < maxTide; i++) {
    const px = alignRight ? x - i * 17 : x + i * 17;
    ctx.beginPath();
    ctx.arc(px, y, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < tide ? '#39b6d9' : 'rgba(120,160,175,.35)';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#bfe9f5';
    ctx.stroke();
  }
}

function lifeBadge(x, y, life, label) {
  ctx.fillStyle = '#b83a3a';
  ctx.beginPath();
  ctx.moveTo(x, y + 13);
  ctx.bezierCurveTo(x - 22, y - 4, x - 12, y - 20, x, y - 8);
  ctx.bezierCurveTo(x + 12, y - 20, x + 22, y - 4, x, y + 13);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffd9d9';
  ctx.stroke();
  text(String(life), x, y - 3, 17, '#ffffff', 'center', 800);
  text(label, x, y + 26, 11, '#ffd9d9', 'center', 700);
}

// ---------- screens ----------

function drawTitle(t) {
  drawReefBackdrop(ctx, W, H, t);
  text('GILDED REEF', W / 2, 92, 84, '#ffd95e', 'center', 800);
  text('—  S A L T   &   C I N D E R   D U E L  —', W / 2, 148, 24, '#bfe9f5', 'center', 700);
  text('A three-lane card duel against the Reef Warden. Spend tide, play creatures,', W / 2, 188, 18, '#e8f4f6', 'center', 600);
  text('strike across the table — and sink the Warden before the reef sinks you.', W / 2, 214, 18, '#e8f4f6', 'center', 600);

  const fan = ['elder-leviathan', 'cinder-phoenix', 'gilded-octopus', 'storm-ray', 'magma-turtle'];
  fan.forEach((id, i) => {
    const x = W / 2 - 330 + i * 138;
    const y = 248 + Math.abs(i - 2) * 16 + Math.sin(t * 1.4 + i) * 4;
    ctx.save();
    ctx.translate(x + 62, y + 88);
    ctx.rotate((i - 2) * 0.07);
    drawCardFace(ctx, CARD_BY_ID[id], -62, -88, 124, 176);
    ctx.restore();
  });

  drawButton(W / 2 - 430, 500, 260, 64, 'CALM REEF', () => startGame('calm'), false, 'Warden life 26 · gentle');
  drawButton(W / 2 - 130, 500, 260, 64, '▶  DUEL', () => startGame('reef'), true, 'Warden life 30 · the true reef');
  drawButton(W / 2 + 170, 500, 260, 64, 'TEMPEST', () => startGame('tempest'), false, 'Warden life 34 · +1 tide');
  drawButton(W / 2 - 130, 584, 260, 48, 'HOW TO PLAY  (H)', () => { helpOpen = true; });

  text('Mouse: click a card, then a lane · Keys: 1–7 select, ←/→ lane, Enter play, E end turn, M mute', W / 2, 672, 15, '#9fc6d4', 'center', 600);
  if (helpOpen) drawHelp();
}

function drawHelp() {
  ctx.fillStyle = 'rgba(3,20,28,.72)';
  ctx.fillRect(0, 0, W, H);
  panel(300, 92, 680, 536, 'rgba(7,44,58,.97)');
  text('HOW TO PLAY', W / 2, 140, 36, '#ffd95e', 'center', 800);
  const lines = [
    ['Goal', 'Reduce the Reef Warden from 30 life to 0 before it does the same to you.'],
    ['Tide', 'Each turn your tide refills and grows (3, 4, 5 … up to 10). Cards cost tide.'],
    ['Lanes', 'Play creatures into your three lanes. One creature per lane.'],
    ['Strike', 'End your turn and your creatures strike across: they fight the creature'],
    ['', 'opposite them, or hit the Warden directly if that lane is open.'],
    ['Suits', 'Tide pierces and draws · Ember surges and burns · Shell guards · Bloom mends and freezes.'],
    ['Spells', 'Select a spell, then click a lane: bolts zap, rain burns every enemy,'],
    ['', 'feasts heal, gilding buffs your creature, undertow freezes a lane.'],
    ['Keys', '1–7 select a card · ←/→ choose lane · Enter play · E end turn'],
    ['', 'H help · M mute · Esc deselect · R rematch after the duel'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 196 + i * 38;
    if (head) text(head, 356, y, 17, '#f2c14e', 'left', 800);
    text(body, 448, y, 16.5, '#e8f4f6', 'left', 500);
  });
  drawButton(W / 2 - 110, 556, 220, 50, 'BACK TO THE REEF', () => { helpOpen = false; }, true);
}

function drawTable(t) {
  drawReefBackdrop(ctx, W, H, t);
  const p = state.player;
  const w = state.warden;

  // Warden header: portrait, life, hand of card backs, deck.
  panel(28, 18, 300, 102);
  drawCreatureArt(ctx, 'octopus', 'shell', 42, 30, 74, 78);
  text('REEF WARDEN', 130, 44, 18, '#ffd95e', 'left', 800);
  text(`Deck ${w.deck.length} · Discard ${w.discard.length}`, 130, 72, 14.5, '#bfe9f5', 'left', 600);
  tidePips(136, 98, w.tide, Math.max(w.maxTide, 1));
  lifeBadge(284, 56, w.life, 'LIFE');

  text(`WARDEN'S HAND · ${w.hand.length}`, 612, 30, 14, '#9fc6d4', 'center', 800);
  w.hand.forEach((_, i) => {
    const spread = Math.min(74, 430 / Math.max(1, w.hand.length));
    const x = 612 - ((w.hand.length - 1) * spread) / 2 + i * spread - 34;
    drawCardBack(ctx, x, 40, 64, 80, (i - (w.hand.length - 1) / 2) * 0.06);
  });

  // Lanes
  for (let lane = 0; lane < 3; lane++) {
    const x = LANE_X[lane];
    const highlighted = selected >= 0 && !canPlay(state, p, selected, lane);
    panel(x, ENEMY_Y - 24, LANE_W, SLOT_H + 218,
      hoverLane === lane && highlighted ? 'rgba(24,86,80,.75)' : 'rgba(8,44,58,.55)',
      highlighted ? '#ffd95e' : 'rgba(120,180,195,.4)');
    text(`LANE ${lane + 1}`, x + LANE_W / 2, ENEMY_Y - 12, 13, '#9fc6d4', 'center', 800);
    drawSlot(w.lanes[lane], x, ENEMY_Y, lane, true);
    // clash divider
    const dividerY = ENEMY_Y + SLOT_H + 19;
    ctx.strokeStyle = 'rgba(217,164,65,.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(x + 18, dividerY);
    ctx.lineTo(x + LANE_W - 18, dividerY);
    ctx.stroke();
    ctx.setLineDash([]);
    drawSuitGlyph(ctx, ['tide', 'shell', 'ember'][lane], x + LANE_W / 2, dividerY, 22, '#f2c14e');
    drawSlot(p.lanes[lane], x, PLAYER_Y, lane, false);
    if (state.frozen[lane]) text('❄ FROZEN', x + LANE_W / 2, dividerY - 24, 14, '#bfe9f5', 'center', 800);
  }

  // Your hand
  text(`YOUR HAND`, 86, 506, 14.5, '#9fc6d4', 'left', 800);
  text(`click a card, then a lane`, 898, 506, 13.5, '#9fc6d4', 'right', 600);
  const handW = 122;
  const spread = p.hand.length > 1 ? Math.min(128, 820 / p.hand.length) : 0;
  const startX = 492 - ((p.hand.length - 1) * spread) / 2 - handW / 2;
  p.hand.forEach((card, i) => {
    const x = startX + i * spread;
    const lift = selected === i ? 26 : hoverCard === i ? 12 : 0;
    drawCardFace(ctx, card, x, 532, handW, 172, {
      selected: selected === i,
      lift,
      dim: card.cost > p.tide && mode === 'playing',
    });
    text(String(i + 1), x + handW / 2, 712, 12, '#9fc6d4', 'center', 800);
  });
  if (p.hand.length === 0) text('Your hand is empty — end the turn and draw.', 492, 610, 18, '#e8f4f6', 'center', 600);

  drawSidebar(t);

  if (message && now() < messageUntil) {
    panel(282, 466, 420, 40, 'rgba(58,42,16,.92)', '#ffd95e');
    text(message, 492, 487, 16.5, '#fff3d6', 'center', 700);
  }
  if (helpOpen) drawHelp();
}

function drawSlot(creature, laneX, y, lane, enemy) {
  const cardW = 116;
  const x = laneX + (LANE_W - cardW) / 2;
  if (!creature) {
    roundRect(ctx, x, y, cardW, SLOT_H, 12);
    ctx.fillStyle = 'rgba(10,50,66,.5)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = enemy ? 'rgba(226,112,58,.55)' : 'rgba(120,200,180,.6)';
    ctx.stroke();
    ctx.setLineDash([]);
    drawSuitGlyph(ctx, enemy ? 'ember' : 'tide', x + cardW / 2, y + SLOT_H / 2 - 12, 40,
      enemy ? 'rgba(226,112,58,.5)' : 'rgba(120,200,180,.55)');
    text(enemy ? 'open water' : 'play here', x + cardW / 2, y + SLOT_H / 2 + 30, 13.5, '#9fc6d4', 'center', 600);
    return;
  }
  drawCardFace(ctx, creature.card, x, y, cardW, SLOT_H, {
    power: creature.power,
    health: creature.health,
  });
  if (creature.health < creature.maxHealth) {
    text(`-${creature.maxHealth - creature.health} HP`, x + cardW + 34, y + 18, 12.5, '#ff9d7a', 'left', 800);
  }
}

function drawSidebar(t) {
  const p = state.player;
  const w = state.warden;
  panel(946, 18, 306, 684);
  text('SCORE', 1099, 48, 15, '#9fc6d4', 'center', 800);
  text(String(state.score), 1099, 86, 44, '#ffd95e', 'center', 800);
  text(`TURN ${state.turn} · ${difficulty.toUpperCase()} REEF`, 1099, 122, 15, '#bfe9f5', 'center', 700);

  ctx.strokeStyle = 'rgba(217,164,65,.4)';
  ctx.beginPath(); ctx.moveTo(976, 146); ctx.lineTo(1222, 146); ctx.stroke();

  drawCreatureArt(ctx, 'diver', 'tide', 976, 164, 62, 66);
  text('YOU', 1052, 182, 20, '#fff3d6', 'left', 800);
  text(`Deck ${p.deck.length} · Discard ${p.discard.length}`, 1052, 208, 13.5, '#bfe9f5', 'left', 600);
  lifeBadge(1192, 190, p.life, 'LIFE');
  text('YOUR TIDE', 976, 252, 13, '#9fc6d4', 'left', 800);
  tidePips(982, 276, p.tide, Math.max(p.maxTide, 1));
  text(`${p.tide} / ${p.maxTide}`, 1222, 276, 16, '#bfe9f5', 'right', 800);

  text(`Warden life ${w.life} · Your life ${p.life}`, 1099, 312, 15.5, '#e8f4f6', 'center', 700);
  text(`Damage dealt ${p.damageDealt} · Warden creatures sunk ${w.creaturesLost}`, 1099, 338, 13.5, '#9fc6d4', 'center', 600);

  panel(966, 362, 266, 168, 'rgba(5,30,42,.85)', 'rgba(120,180,195,.35)');
  text('REEF LOG', 1099, 384, 13, '#f2c14e', 'center', 800);
  state.log.slice(0, 6).forEach((line, i) => {
    text(line, 982, 410 + i * 20, 12.8, i === 0 ? '#fff3d6' : '#a9c9d4', 'left', 500);
  });

  const canEnd = mode === 'playing' && !busy && !state.winner;
  if (canEnd) drawButton(966, 548, 266, 62, 'END TURN  ⚔', endTurn, true, 'your creatures strike');
  else if (mode === 'playing') drawButton(966, 548, 266, 62, busy ? 'WARDEN MOVES…' : 'DUEL OVER', () => {}, false);
  drawButton(966, 624, 128, 48, 'HELP (H)', () => { helpOpen = true; });
  drawButton(1104, 624, 128, 48, isMuted() ? 'SOUND OFF' : 'SOUND ON', () => { ensureAudio(); toggleMute(); });
  void t;
}

function drawOver(t) {
  drawTable(t);
  ctx.fillStyle = 'rgba(3,20,28,.62)';
  ctx.fillRect(0, 0, W, H);
  const won = state.winner === 'player';
  panel(340, 128, 600, 464, won ? 'rgba(46,54,20,.96)' : 'rgba(52,26,24,.96)', won ? '#ffd95e' : '#e2703a');
  drawSuitGlyph(ctx, won ? 'shell' : 'ember', W / 2, 196, 64, won ? '#ffd95e' : '#ff9d7a');
  text(won ? 'VICTORY' : 'DEFEAT', W / 2, 262, 64, won ? '#ffd95e' : '#ff9d7a', 'center', 800);
  text(won ? 'The Warden sinks. The gilded reef is yours.' : 'The reef closes over you… this time.',
    W / 2, 308, 19, '#e8f4f6', 'center', 600);
  const rows = [
    ['Final score', String(state.score)],
    ['Your life', `${state.player.life} / ${state.player.maxLife}`],
    ['Warden life', `${state.warden.life} / ${state.warden.maxLife}`],
    ['Damage dealt', String(state.player.damageDealt)],
    ['Cards played', String(state.player.cardsPlayed)],
    ['Turns', String(state.turn)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 352 + i * 30;
    text(label, 500, y, 17, '#bfe9f5', 'left', 600);
    text(value, 780, y, 18, '#fff3d6', 'right', 800);
  });
  drawButton(430, 540, 200, 54, 'REMATCH (R)', () => startGame(difficulty), true);
  drawButton(650, 540, 200, 54, 'TITLE SCREEN', () => { mode = 'title'; helpOpen = false; });
}

function drawFx(dt) {
  particles = particles.filter((pt) => (pt.life -= dt) > 0);
  for (const pt of particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
    ctx.globalAlpha = Math.min(1, pt.life * 1.6);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  floaters = floaters.filter((f) => (f.life -= dt) > 0);
  for (const f of floaters) {
    f.y -= 34 * dt;
    ctx.globalAlpha = Math.min(1, f.life);
    text(f.text, f.x, f.y, 19, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

let lastFrame = performance.now();
function frame() {
  const t = now();
  const dt = Math.min(0.05, (performance.now() - lastFrame) / 1000);
  lastFrame = performance.now();
  buttons = [];
  if (mode === 'title') drawTitle(t);
  else if (mode === 'over') drawOver(t);
  else drawTable(t);
  drawFx(dt);
  requestAnimationFrame(frame);
}

// ---------- input ----------

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

function handIndexAt(x, y) {
  if (!state || mode !== 'playing') return -1;
  const p = state.player;
  const handW = 122;
  const spread = p.hand.length > 1 ? Math.min(128, 820 / p.hand.length) : 0;
  const startX = 492 - ((p.hand.length - 1) * spread) / 2 - handW / 2;
  for (let i = p.hand.length - 1; i >= 0; i--) {
    const cx = startX + i * spread;
    if (x >= cx && x <= cx + handW && y >= 500 && y <= 712) return i;
  }
  return -1;
}

function laneAt(x, y) {
  if (y < ENEMY_Y - 40 || y > PLAYER_Y + SLOT_H + 16) return -1;
  for (let lane = 0; lane < 3; lane++) {
    if (x >= LANE_X[lane] && x <= LANE_X[lane] + LANE_W) return lane;
  }
  return -1;
}

canvas.addEventListener('pointermove', (event) => {
  const { x, y } = canvasPos(event);
  hoverCard = handIndexAt(x, y);
  hoverLane = laneAt(x, y);
  canvas.style.cursor = hoverCard >= 0 || hoverLane >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const { x, y } = canvasPos(event);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.action(); return; }
  }
  if (mode !== 'playing' || busy || helpOpen) return;
  const hand = handIndexAt(x, y);
  if (hand >= 0) {
    if (selected === hand) {
      const card = state.player.hand[hand];
      if (card.kind === 'spell' && (card.ability === 'rain' || card.ability === 'feast')) tryPlay(0);
      else selected = -1;
    } else {
      selected = hand;
      sfx.select();
      const card = state.player.hand[hand];
      say(card.kind === 'creature'
        ? `${card.name}: click an open lane to play (cost ${card.cost}).`
        : `${card.name}: click a target lane (cost ${card.cost}).`);
    }
    return;
  }
  const lane = laneAt(x, y);
  if (lane >= 0 && selected >= 0) tryPlay(lane);
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { helpOpen = !helpOpen; return; }
  if (helpOpen) { if (key === 'escape') helpOpen = false; return; }
  if (mode === 'title') {
    if (key === 'enter' || key === ' ') startGame('reef');
    if (key === '1') startGame('calm');
    if (key === '3') startGame('tempest');
    return;
  }
  if (mode === 'over') {
    if (key === 'r' || key === 'enter') startGame(difficulty);
    if (key === 'escape') mode = 'title';
    return;
  }
  if (busy) return;
  if (key >= '1' && key <= '7') {
    const i = Number(key) - 1;
    if (state.player.hand[i]) { selected = i; sfx.select(); }
  } else if (key === 'arrowleft') {
    hoverLane = Math.max(0, (hoverLane < 0 ? 1 : hoverLane) - 1);
  } else if (key === 'arrowright') {
    hoverLane = Math.min(2, (hoverLane < 0 ? 1 : hoverLane) + 1);
  } else if (key === 'enter') {
    if (selected >= 0) tryPlay(hoverLane >= 0 ? hoverLane : 0);
  } else if (key === 'e' || key === ' ') {
    event.preventDefault();
    endTurn();
  } else if (key === 'escape') {
    selected = -1;
  }
});

// ---------- boot ----------

if (shot) stageShot(shot);
else state = createGame({ seed, difficulty });
requestAnimationFrame(frame);

// Test / screenshot hook: the real engine state and actions.
window.GildedReef = {
  get state() { return state; },
  get mode() { return mode; },
  startGame, endTurn, tryPlay, stageShot,
  select(i) { selected = i; },
  cards: CARDS,
};
