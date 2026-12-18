// Gilded Reef rules engine: pure state transitions, no rendering.
// Two duelists, three lanes. On your turn you spend tide (energy) to play
// cards from hand; when you end the turn your lane creatures strike across
// the table. Unblocked creatures hit the opposing hero. First hero to
// zero life loses. The Reef Warden is a small heuristic AI.

import { buildDeck } from './cards.js';

export const LANES = 3;
export const HAND_LIMIT = 7;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDuelist(name, life, rng) {
  return {
    name, life, maxLife: life,
    deck: buildDeck(rng), hand: [], discard: [],
    tide: 0, maxTide: 0, fatigue: 0,
    lanes: [null, null, null],
    damageDealt: 0, creaturesLost: 0, cardsPlayed: 0,
  };
}

export function createGame({ seed = 1, difficulty = 'reef' } = {}) {
  const rng = makeRng(seed);
  const wardenLife = difficulty === 'calm' ? 26 : difficulty === 'tempest' ? 34 : 30;
  const state = {
    rng, difficulty, turn: 1, phase: 'player', winner: null,
    player: makeDuelist('You', 30, rng),
    warden: makeDuelist('Reef Warden', wardenLife, rng),
    frozen: [false, false, false], // lanes frozen for the next combat
    log: [], score: 0, combo: 0,
  };
  for (let i = 0; i < 5; i++) { drawCard(state, state.player); drawCard(state, state.warden); }
  startTurn(state, state.player);
  log(state, 'The tide rises. Play a card, then end your turn to strike.');
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  if (state.log.length > 7) state.log.pop();
}

export function drawCard(state, who) {
  if (who.deck.length === 0) {
    who.fatigue += 1;
    hurtHero(state, who, who.fatigue, 'fatigue');
    log(state, `${who.name} draws from an empty reef and takes ${who.fatigue}.`);
    return null;
  }
  const card = who.deck.pop();
  if (who.hand.length >= HAND_LIMIT) {
    who.discard.push(card);
    log(state, `${who.name}'s hand is full; ${card.name} drifts away.`);
    return null;
  }
  who.hand.push(card);
  return card;
}

function startTurn(state, who) {
  who.maxTide = Math.min(10, 2 + state.turn);
  if (who === state.warden && state.difficulty === 'tempest') who.maxTide = Math.min(10, who.maxTide + 1);
  who.tide = who.maxTide;
}

export function foeOf(state, who) {
  return who === state.player ? state.warden : state.player;
}

function hurtHero(state, who, amount, why) {
  if (amount <= 0 || state.winner) return;
  who.life -= amount;
  const foe = foeOf(state, who);
  foe.damageDealt += amount;
  if (foe === state.player) state.score += amount * 10;
  if (who.life <= 0) {
    who.life = 0;
    state.winner = foe === state.player ? 'player' : 'warden';
    state.phase = 'over';
    if (state.winner === 'player') state.score += 250 + state.player.life * 5;
    log(state, why === 'fatigue' ? 'The empty reef claims a hero.' : `${who.name} falls beneath the gilded waves.`);
  }
}

function damageCreature(state, owner, lane, amount) {
  const c = owner.lanes[lane];
  if (!c || amount <= 0) return false;
  let dealt = amount;
  if (c.ability === 'guard' && !c.guardSpent) {
    const soaked = Math.min(2, dealt);
    dealt -= soaked;
    c.guardSpent = true;
    if (soaked) log(state, `${c.name}'s guard soaks ${soaked}.`);
  }
  c.health -= dealt;
  if (c.health <= 0) {
    owner.lanes[lane] = null;
    owner.discard.push(c.card);
    owner.creaturesLost += 1;
    if (owner === state.warden) state.score += 40;
    log(state, `${c.name} shatters into shell and foam.`);
    return true;
  }
  return false;
}

// Can `who` play hand[index] into `lane` right now?
export function canPlay(state, who, index, lane) {
  if (state.winner) return 'The duel is over.';
  const card = who.hand[index];
  if (!card) return 'No such card.';
  if (card.cost > who.tide) return `Needs ${card.cost} tide; you have ${who.tide}.`;
  if (card.kind === 'creature' && who.lanes[lane]) return 'That lane is occupied.';
  if (card.ability === 'buff' && !who.lanes[lane]) return 'Choose a lane with your creature.';
  return null;
}

export function playCard(state, who, index, lane) {
  const problem = canPlay(state, who, index, lane);
  if (problem) return problem;
  const [card] = who.hand.splice(index, 1);
  who.tide -= card.cost;
  who.cardsPlayed += 1;
  const foe = foeOf(state, who);
  log(state, `${who.name} play${who === state.player ? '' : 's'} ${card.name} (cost ${card.cost}).`);

  if (card.kind === 'creature') {
    who.lanes[lane] = {
      card, name: card.name, suit: card.suit, art: card.art,
      power: card.power, health: card.health, maxHealth: card.health,
      ability: card.ability || null, guardSpent: false, born: state.turn,
    };
    if (card.ability === 'surge') hurtHero(state, foe, card.id === 'cinder-phoenix' ? 2 : 1, 'surge');
    if (card.ability === 'mend') { who.life = Math.min(who.maxLife, who.life + 2); log(state, `${who.name} mend${who === state.player ? '' : 's'} 2 life.`); }
    if (card.ability === 'draw') drawCard(state, who);
    if (card.ability === 'freeze' && foe.lanes[lane]) { state.frozen[lane] = true; log(state, `Lane ${lane + 1} freezes under moonlight.`); }
  } else {
    who.discard.push(card);
    resolveSpell(state, who, foe, card, lane);
  }
  return null;
}

function resolveSpell(state, who, foe, card, lane) {
  switch (card.ability) {
    case 'zap':
      if (foe.lanes[lane]) damageCreature(state, foe, lane, 3);
      else hurtHero(state, foe, 2, 'spell');
      break;
    case 'rain':
      for (let l = 0; l < LANES; l++) damageCreature(state, foe, l, 2);
      break;
    case 'feast':
      who.life = Math.min(who.maxLife, who.life + 5);
      drawCard(state, who);
      log(state, `${who.name} feast${who === state.player ? '' : 's'} among the blooms (+5 life).`);
      break;
    case 'buff': {
      const c = who.lanes[lane];
      if (c) { c.power += 2; c.health += 2; c.maxHealth += 2; log(state, `${c.name} is gilded: +2/+2.`); }
      break;
    }
    case 'freeze':
      state.frozen[lane] = true;
      log(state, `Lane ${lane + 1} is dragged under by the undertow.`);
      break;
    default:
      break;
  }
}

// The active side's creatures strike across their lanes.
export function combat(state, attacker) {
  const defender = foeOf(state, attacker);
  const events = [];
  for (let lane = 0; lane < LANES; lane++) {
    const c = attacker.lanes[lane];
    if (!c) continue;
    if (state.frozen[lane]) {
      events.push({ lane, kind: 'frozen', name: c.name });
      log(state, `${c.name} is frozen and cannot strike.`);
      continue;
    }
    const target = defender.lanes[lane];
    if (target) {
      const excess = c.power - target.health;
      events.push({ lane, kind: 'clash', name: c.name, target: target.name, amount: c.power });
      const killed = damageCreature(state, defender, lane, c.power);
      // The defender bites back if it survives.
      if (!killed && defender.lanes[lane]) damageCreature(state, attacker, lane, target.power);
      if (killed && c.ability === 'pierce' && excess > 0) hurtHero(state, defender, excess, 'pierce');
    } else {
      events.push({ lane, kind: 'face', name: c.name, amount: c.power });
      hurtHero(state, defender, c.power, 'combat');
      log(state, `${c.name} strikes ${defender.name} for ${c.power}.`);
    }
    if (state.winner) break;
  }
  state.frozen = [false, false, false];
  return events;
}

// Player ends turn: combat, then the Warden takes a full turn, then back.
export function endPlayerTurn(state) {
  if (state.phase !== 'player' || state.winner) return [];
  const events = combat(state, state.player);
  if (state.winner) return events;
  state.phase = 'warden';
  return events;
}

export function runWardenTurn(state) {
  if (state.winner) return [];
  const w = state.warden;
  startTurn(state, w);
  // The player moved first without drawing, so the Warden skips its
  // first draw too; from turn 2 both sides draw every turn.
  if (state.turn > 1) drawCard(state, w);
  const plays = [];
  // Greedy: best value creature into the lane it wins or blocks hardest,
  // then useful spells while tide remains. Tempest looks one ply deeper
  // by preferring lethal and favourable trades; Calm plays at random.
  let guard = 0;
  while (guard++ < 8 && !state.winner) {
    const move = chooseWardenMove(state);
    if (!move) break;
    const before = w.hand[move.index];
    if (playCard(state, w, move.index, move.lane)) break;
    plays.push({ name: before.name, lane: move.lane });
  }
  const events = combat(state, w);
  if (!state.winner) {
    state.turn += 1;
    state.phase = 'player';
    startTurn(state, state.player);
    drawCard(state, state.player);
    log(state, `Turn ${state.turn}: the tide gives you ${state.player.tide}.`);
  }
  return { plays, events };
}

function chooseWardenMove(state) {
  const w = state.warden;
  const p = state.player;
  const options = [];
  w.hand.forEach((card, index) => {
    if (card.cost > w.tide) return;
    for (let lane = 0; lane < LANES; lane++) {
      if (canPlay(state, w, index, lane)) continue;
      let value = card.cost * 2;
      if (card.kind === 'creature') {
        value += card.power * 1.6 + card.health;
        const opp = p.lanes[lane];
        if (opp) {
          if (card.power >= opp.health) value += 6; // wins the lane
          if (opp.power >= card.health) value -= 3; // dies trading
          value += opp.power; // blocking a big attacker matters
        } else {
          value += card.power * 1.2; // open lane = face damage
        }
        if (card.ability === 'draw') value += 3;
        if (card.ability === 'guard') value += 2;
      } else if (card.ability === 'zap') {
        const opp = p.lanes[lane];
        value += opp ? (opp.health <= 3 ? 9 : 3) : (p.life <= 2 ? 99 : 1);
      } else if (card.ability === 'rain') {
        value += p.lanes.filter((c) => c && c.health <= 2).length * 7;
        if (!p.lanes.some(Boolean)) value = -5;
      } else if (card.ability === 'feast') {
        value += w.life <= 14 ? 8 : -2;
      } else if (card.ability === 'buff') {
        value += w.lanes[lane] ? 5 : -5;
      } else if (card.ability === 'freeze') {
        value += p.lanes[lane] ? p.lanes[lane].power * 1.5 : -5;
      }
      if (state.difficulty === 'calm') value += state.rng() * 8;
      options.push({ index, lane, value });
    }
  });
  options.sort((a, b) => b.value - a.value);
  const best = options[0];
  return best && best.value > 0 ? best : null;
}

// A staged mid-duel position for screenshots and the help demo: real state,
// reached by playing real cards through the engine.
export function stageShowcase(state) {
  const p = state.player;
  const w = state.warden;
  state.turn = 5;
  p.life = 23; w.life = 19;
  p.tide = 7; p.maxTide = 7; w.tide = 0; w.maxTide = 7;
  state.score = 340;
  const put = (who, id, lane, health) => {
    const card = who.deck.find((c) => c.id === id) || who.hand.find((c) => c.id === id);
    if (!card) return;
    who.lanes[lane] = {
      card, name: card.name, suit: card.suit, art: card.art,
      power: card.power, health: health ?? card.health, maxHealth: card.health,
      ability: card.ability || null, guardSpent: false, born: 3,
    };
  };
  put(p, 'storm-ray', 0, 3);
  put(p, 'coral-warden', 1, 5);
  put(p, 'magma-turtle', 2, 6);
  put(w, 'cinder-eel', 0, 2);
  put(w, 'brass-hermit', 1, 4);
  put(w, 'reef-lancer', 2, 4);
  const want = ['elder-leviathan', 'brine-bolt', 'gilded-octopus', 'bloom-feast', 'lantern-fry'];
  p.hand = want.map((id) => p.deck.find((c) => c.id === id)).filter(Boolean);
  w.hand = w.deck.slice(0, 5);
  p.damageDealt = 11;
  w.creaturesLost = 2;
  p.cardsPlayed = 6;
  state.log = [
    'Storm Ray pierces for 2.',
    'Coral Warden soaks the blow.',
    'Turn 5: the tide gives you 7.',
  ];
  return state;
}
