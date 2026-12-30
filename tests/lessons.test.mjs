import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url));
const context = createContext({ window: {} });
for (const filename of ['src/lessons.js', 'src/clips.js']) {
  runInContext(read(filename).toString(), context, { filename });
}
const {
  flights, names, prizeNames, topics, translateMood, match, letterWords, hobby
} = runInContext('lessons', context);
const { clips } = context.window;
const colors = { apple: 'red', lemon: 'yellow', cat: 'black', dog: 'brown', horse: 'brown', pig: 'pink' };
const moods = ['happy', 'sad', 'scared', 'sleepy', 'hungry', 'hot', 'cold'];
const actions = {
  dance: 'dance', sing: 'sing', bowling: 'go bowling', soccer: 'play soccer',
  basketball: 'play basketball', baseball: 'play baseball', football: 'play football'
};
const kinds = {
  plural: ['quantity'],
  words: ['listen'],
  size: ['compare'],
  mood: ['listen', 'feel'],
  play: ['listen', 'favorite'],
  abc: ['match']
};

function picture(file) {
  const data = read('assets/' + file + '.webp');
  assert.equal(data.toString('ascii', 0, 4), 'RIFF', file);
  assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
  assert.equal(data.readUInt32LE(4) + 8, data.length, file);
}
function word(id) {
  assert.match(names[id], /[א-ת]/, id);
  picture('pics/' + id);
}

test('six topics have three flights each, with four turns and a distinct prize per flight', () => {
  assert.deepEqual(Array.from(topics, topic => topic.id).sort(), Object.keys(kinds).sort());
  assert.equal(prizeNames.length, 18);
  assert.equal(new Set(prizeNames).size, 18);
  for (const [i, { id, title }] of topics.entries()) {
    assert.match(title, /[א-ת]/);
    picture('badges/' + id);
    assert.equal(flights[id].length, 3, id);
    for (const [j, round] of flights[id].entries()) {
      assert.equal(round.length, 4, id);
      picture('prizes/' + (3 * i + j));
    }
    assert.deepEqual(new Set(flights[id].flat().map(q => q.kind)), new Set(kinds[id]));
  }
});

function checkAnswer(q) {
  // A learner can answer with a picture, a number or a single letter.
  for (const field of ['parts', 'extra', 'question', 'start']) assert.equal(q[field], undefined);
  assert.ok(q.options.length >= 2);
  assert.equal(new Set(q.options).size, q.options.length);
  if (q.kind === 'feel' || q.kind === 'favorite') {
    assert.equal(q.correct, undefined);
  } else {
    assert.equal(q.options.filter(v => v === q.correct).length, 1, q.line);
    assert.match(q.translation, /[א-ת]/);
  }
  if (q.id) word(q.id);
  if (q.kind === 'listen') assert.equal(q.correct, q.id);
  if (['listen', 'feel', 'favorite'].includes(q.kind)) q.options.forEach(word);
}

const checks = {
  plural(q) {
    assert.equal(q.options.length, 2);
    assert.ok(q.options.includes(1));
    assert.ok(q.options.every(n => Number.isInteger(n) && n >= 1 && n <= 3));
    assert.equal(q.correct, q.n);
    assert.ok(colors[q.id]);
    const verb = q.n === 1 ? 'is' : 'are';
    const noun = q.id + (q.n === 1 ? '' : 's');
    assert.equal(q.line, `The ${noun} ${verb} ${colors[q.id]}.`);
    assert.equal(q.verb, verb);
    const count = ['', 'אחד', 'שני', 'שלושה'][q.n];
    const plural = {apple:'תפוחים', lemon:'לימונים', dog:'כלבים', pig:'חזירים', horse:'סוסים', cat:'חתולים'};
    const phrase = q.n === 1 ? names[q.id]+' '+count : count+' '+plural[q.id];
    assert.equal(q.title, 'איפה יש '+phrase+'?');
  },
  words(q) {
    assert.ok(colors[q.id]);
    assert.equal(q.line, `I see a ${colors[q.id]} ${q.id}.`);
    assert.ok(q.options.every(id => colors[id]));
  },
  size(q) {
    assert.equal(q.options.length, 2);
    assert.ok(q.options.every(n => Number.isInteger(n) && n > 0 && n <= 30));
    if (q.id) assert.deepEqual(new Set(q.options), new Set([1, 2]));
    assert.match(q.line, /^This is (bigger|smaller)\.$/);
    const pick = q.line.includes('bigger') ? Math.max : Math.min;
    assert.equal(q.correct, pick(...q.options));
  },
  mood(q) {
    if (q.kind === 'feel') {
      assert.equal(q.line, 'How are you?');
      assert.deepEqual([...q.options].sort(), [...moods].sort());
      for (const id of q.options) {
        assert.match(translateMood(id), /[א-ת]/);
      }
    } else {
      assert.ok(q.options.every(id => moods.includes(id)));
      assert.equal(q.line, "I'm " + q.id + '.');
      assert.equal(q.translation, translateMood(q.id));
    }
  },
  play(q) {
    if (q.kind === 'favorite') {
      assert.equal(q.line, null);
      assert.deepEqual([...q.options].sort(), Object.keys(actions).sort());
      for (const id of q.options) {
        const answer = hobby(id);
        assert.equal(answer.id, id);
        assert.equal(answer.line, 'I like to ' + actions[id] + '.');
        assert.match(answer.translation, /אני אוהבת/);
      }
    } else {
      assert.ok(q.options.every(id => actions[id]));
      const noun = { dance: 'Dancing', sing: 'Singing' }[q.id] || q.id[0].toUpperCase() + q.id.slice(1);
      assert.ok([noun + '.', 'I like to ' + actions[q.id] + '.'].includes(q.line));
    }
  },
  abc(q) {
    const lower = 'abcdefghijklmnopqrstuvwxyz'[q.index], upper = lower.toUpperCase();
    assert.equal(q.id, letterWords[q.index]);
    assert.equal(q.id[0], lower);
    assert.equal(q.upper, upper);
    assert.equal(q.lower, lower);
    assert.equal(q.line, upper);
    assert.equal(q.translation, names[q.id]);
    assert.ok([lower, upper].includes(q.prompt));
    assert.equal(q.correct, q.prompt === lower ? upper : lower);
    assert.equal(q.options.length, 2);
    assert.ok(q.options.every(v => (q.prompt === lower ? /^[A-Z]$/ : /^[a-z]$/).test(v)));
    assert.equal(q.options.filter(v => v.toLowerCase() === lower).length, 1);
    const shown = [q.prompt, ...q.options];
    assert.ok(!(shown.includes('I') && shown.includes('l')), 'Ambiguous I / l');
  }
};

for (const [id, rounds] of Object.entries(flights)) {
  for (const [index, round] of rounds.entries()) {
    test(`${id} flight ${index + 1} uses valid prompts, answers and media`, () => {
      for (const q of round) {
        assert.match(q.title, /[א-ת]/);
        checkAnswer(q);
        checks[id](q);
      }
    });
  }
}

test('each noun has adjacent singular and plural turns with the same two pictures', () => {
  const seen = [];
  for (const round of flights.plural) {
    for (const offset of [0, 2]) {
      const [a, b] = round.slice(offset, offset + 2);
      assert.equal(a.id, b.id);
      assert.deepEqual(new Set(a.options), new Set(b.options));
      assert.deepEqual(new Set([a.n, b.n]), new Set(a.options));
      seen.push(a.id);
    }
  }
  assert.deepEqual(seen.sort(), Object.keys(colors).sort());
});

test('the guided letter rounds span A–L and both cases', () => {
  const letters = flights.abc.flat();
  assert.equal(letters.map(q => q.id[0]).join(''), 'abcdefghijkl');
  assert.ok(letters.some(q => /[a-z]/.test(q.prompt)));
  assert.ok(letters.some(q => /[A-Z]/.test(q.prompt)));
});

test('free practice matches every letter A–Z in both directions to its own picture', () => {
  assert.equal(letterWords.length, 26);
  for (let i = 0; i < 26; i++) {
    for (const reverse of [false, true]) {
      const q = match(i, reverse);
      assert.equal(q.kind, 'match');
      assert.equal(q.index, i);
      assert.equal(q.prompt, String.fromCharCode((reverse ? 97 : 65) + i));
      checkAnswer(q);
      checks.abc(q);
    }
  }
});

test('all listening prompts and personal responses have recordings', () => {
  const lines = new Set(Object.values(flights).flat(2).filter(q=>q.kind!=="match").map(q => q.line).filter(Boolean));
  for (const id of moods) lines.add("I'm " + id + '.');
  for (const id of Object.keys(actions)) {
    lines.add(hobby(id).line);
    lines.add(hobby(id, [], true).line);
  }
  assert.equal(lines.size,42);
  const missing = [...lines].filter(line => !Object.hasOwn(clips, line));
  assert.deepEqual(missing, [], 'Missing recording(s): ' + missing.join(', '));
});

test('every recorded line has its own local MP3 with an MPEG frame after any ID3 tag', () => {
  const paths = Object.values(clips);
  assert.equal(new Set(paths).size, paths.length);
  for (const file of paths) {
    assert.match(file, /^assets\/speech\/[\w-]+\.mp3$/);
    const data = read(file);
    const id3 = data.toString('ascii', 0, 3) === 'ID3';
    const offset = id3 ? 10 + data.subarray(6, 10).reduce((s, b) => 128 * s + b, 0) : 0;
    assert.ok(data.length > offset + 1024, file);
    assert.equal(data.readUInt16BE(offset) & 0xffe0, 0xffe0, file);
  }
});
