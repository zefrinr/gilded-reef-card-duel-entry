// Gilded Reef card pool. Four original suits: Tide, Ember, Shell and Bloom.
// Every card shows a cost, a suit and (for creatures) power / health, so a
// hand can be read at a glance. Effects are resolved in engine.js.

export const SUITS = {
  tide:  { label: 'Tide',  color: '#2e9db8', deep: '#14586e', glyph: 'wave' },
  ember: { label: 'Ember', color: '#e2703a', deep: '#8a3a17', glyph: 'flame' },
  shell: { label: 'Shell', color: '#d9a441', deep: '#8a5f16', glyph: 'shell' },
  bloom: { label: 'Bloom', color: '#7fb069', deep: '#3f6b35', glyph: 'leaf' },
};

// kind: 'creature' sits in a lane; 'spell' resolves at once on a chosen lane.
// ability keys are interpreted by engine.js resolveOnPlay / combat.
export const CARDS = [
  { id: 'pocket-crab',   name: 'Pocket Crab',    suit: 'shell', kind: 'creature', cost: 1, power: 2, health: 2, art: 'crab',    text: 'Snaps first, asks later.' },
  { id: 'lantern-fry',   name: 'Lantern Fry',    suit: 'ember', kind: 'creature', cost: 1, power: 2, health: 1, art: 'fish',    ability: 'surge', text: 'Surge: singe the foe for 1.' },
  { id: 'kelp-sprite',   name: 'Kelp Sprite',    suit: 'bloom', kind: 'creature', cost: 1, power: 1, health: 3, art: 'sprite',  ability: 'mend',  text: 'Mend: restore 2 life.' },
  { id: 'tide-pup',      name: 'Tide Pup',       suit: 'tide',  kind: 'creature', cost: 2, power: 3, health: 2, art: 'seal',    text: 'All splash, no apology.' },
  { id: 'brass-hermit',  name: 'Brass Hermit',   suit: 'shell', kind: 'creature', cost: 2, power: 1, health: 5, art: 'hermit',  ability: 'guard', text: 'Guard: soak 2 damage.' },
  { id: 'cinder-eel',    name: 'Cinder Eel',     suit: 'ember', kind: 'creature', cost: 2, power: 3, health: 3, art: 'eel',     text: 'Warm to the touch. Briefly.' },
  { id: 'pearl-diver',   name: 'Pearl Diver',    suit: 'tide',  kind: 'creature', cost: 3, power: 3, health: 3, art: 'diver',   ability: 'draw',  text: 'Draw a card when played.' },
  { id: 'coral-warden',  name: 'Coral Warden',   suit: 'bloom', kind: 'creature', cost: 3, power: 2, health: 6, art: 'golem',   ability: 'guard', text: 'Guard: soak 2 damage.' },
  { id: 'storm-ray',     name: 'Storm Ray',      suit: 'tide',  kind: 'creature', cost: 3, power: 4, health: 3, art: 'ray',     ability: 'pierce', text: 'Pierce: excess hits hero.' },
  { id: 'magma-turtle',  name: 'Magma Turtle',   suit: 'ember', kind: 'creature', cost: 4, power: 4, health: 6, art: 'turtle',  text: 'Slow, ancient, mildly volcanic.' },
  { id: 'gilded-octopus',name: 'Gilded Octopus', suit: 'shell', kind: 'creature', cost: 4, power: 5, health: 4, art: 'octopus', ability: 'draw',  text: 'Draw a card when played.' },
  { id: 'moon-jelly',    name: 'Moon Jelly',     suit: 'bloom', kind: 'creature', cost: 4, power: 3, health: 5, art: 'jelly',   ability: 'freeze', text: 'Freeze the opposing lane.' },
  { id: 'reef-lancer',   name: 'Reef Lancer',    suit: 'tide',  kind: 'creature', cost: 5, power: 6, health: 4, art: 'shark',   ability: 'pierce', text: 'Pierce: excess hits hero.' },
  { id: 'cinder-phoenix',name: 'Cinder Phoenix', suit: 'ember', kind: 'creature', cost: 5, power: 6, health: 5, art: 'phoenix', ability: 'surge', text: 'Surge: singe the foe for 2.' },
  { id: 'elder-leviathan',name:'Elder Leviathan',suit: 'tide',  kind: 'creature', cost: 7, power: 9, health: 9, art: 'whale',   text: 'The reef remembers its name.' },
  { id: 'sunken-bell',   name: 'Sunken Bell',    suit: 'shell', kind: 'creature', cost: 6, power: 5, health: 8, art: 'bell',    ability: 'guard', text: 'Guard: soak 2 damage.' },
  { id: 'brine-bolt',    name: 'Brine Bolt',     suit: 'tide',  kind: 'spell', cost: 1, art: 'bolt',   ability: 'zap',    text: 'Deal 3 to a creature, or 2 to the foe.' },
  { id: 'ember-rain',    name: 'Ember Rain',     suit: 'ember', kind: 'spell', cost: 3, art: 'rain',   ability: 'rain',   text: 'Deal 2 to every enemy creature.' },
  { id: 'bloom-feast',   name: 'Bloom Feast',    suit: 'bloom', kind: 'spell', cost: 2, art: 'feast',  ability: 'feast',  text: 'Restore 5 life and draw a card.' },
  { id: 'gild-the-tide', name: 'Gild the Tide',  suit: 'shell', kind: 'spell', cost: 2, art: 'gild',   ability: 'buff',   text: 'Your creature gains +2/+2.' },
  { id: 'undertow',      name: 'Undertow',       suit: 'tide',  kind: 'spell', cost: 2, art: 'wave',   ability: 'freeze', text: 'Freeze a lane: it skips combat.' },
  { id: 'cinder-kiss',   name: 'Cinder Kiss',    suit: 'ember', kind: 'spell', cost: 2, art: 'kiss',   ability: 'zap',    text: 'Deal 3 to a creature, or 2 to the foe.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 26-card duel deck: two copies of the commons, one of the legends.
export function buildDeck(rng) {
  const recipe = [
    'pocket-crab', 'pocket-crab', 'lantern-fry', 'lantern-fry',
    'kelp-sprite', 'kelp-sprite', 'tide-pup', 'tide-pup',
    'brass-hermit', 'cinder-eel', 'cinder-eel', 'pearl-diver',
    'coral-warden', 'storm-ray', 'magma-turtle', 'gilded-octopus',
    'moon-jelly', 'reef-lancer', 'cinder-phoenix', 'sunken-bell',
    'elder-leviathan', 'brine-bolt', 'ember-rain', 'bloom-feast',
    'gild-the-tide', 'undertow',
  ];
  const deck = recipe.map((id) => CARD_BY_ID[id]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
