import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const read = file => readFileSync(new URL('../dist/' + file, import.meta.url));
const context = createContext({ window: {} });
for (const filename of ['src/lessons.js', 'src/clips.js']) {
  runInContext(read(filename).toString(), context, { filename });
}
const { flights, names, prizeNames, topics, translateMood } = runInContext('lessons', context);
const { clips } = context.window;
const colors = { apple: 'red', lemon: 'yellow', cat: 'black', dog: 'brown', horse: 'brown', pig: 'pink' };
const moods = ['happy', 'sad', 'scared', 'sleepy', 'hungry', 'hot', 'cold'];
const actions = {
  dance: 'dance', sing: 'sing', bowling: 'go bowling', soccer: 'play soccer',
  basketball: 'play basketball', baseball: 'play baseball', football: 'play football'
};
const kinds = {
  plural: ['listen', 'gap', 'build', 'say'],
  words: ['listen', 'build', 'say'],
  size: ['compare'],
  mood: ['listen', 'feel'],
  play: ['listen', 'prefer'],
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
function recorded(line) {
  assert.ok(Object.hasOwn(clips, line), 'Missing recording for ' + line);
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
  if (['feel', 'prefer', 'say'].includes(q.kind)) {
    // Personal choices and self-reported speech must have no wrong answer.
    assert.equal(q.correct, undefined);
  } else if (q.kind === 'build') {
    const tiles = q.extra ? [...q.parts, q.extra] : [...q.parts];
    assert.equal(new Set(tiles).size, tiles.length);
    assert.equal(q.parts.join(' ') + '.', q.line);
  } else {
    assert.ok(q.options.length >= 2);
    assert.equal(new Set(q.options).size, q.options.length);
    assert.equal(q.options.filter(v => v === q.correct).length, 1, q.line);
  }
  if (q.id) word(q.id);
  if (q.kind !== 'match') recorded(q.line);
  if (q.kind !== 'feel') assert.match(q.translation, /[א-ת]/);
  if (q.kind === 'listen' && typeof q.correct === 'string') {
    assert.equal(q.correct, q.id);
    q.options.forEach(word);
  }
}

const checks = {
  plural(q) {
    assert.ok(Number.isInteger(q.n) && q.n >= 1 && q.n <= 3);
    assert.ok(colors[q.id]);
    const verb = q.n === 1 ? 'is' : 'are';
    const noun = q.id + (q.n === 1 ? '' : 's');
    assert.equal(q.line, `The ${noun} ${verb} ${colors[q.id]}.`);
    assert.equal(q.verb, verb);
    assert.deepEqual([...q.parts], ['The ' + noun, verb, colors[q.id]]);
    if (q.kind === 'gap') {
      assert.deepEqual(new Set(q.options), new Set(['is', 'are']));
      assert.equal(q.correct, verb);
    }
    if (q.kind === 'build') assert.equal(q.extra, q.n === 1 ? 'are' : 'is');
    if (q.kind === 'listen') {
      assert.equal(q.correct, q.n);
      // "The apples" describes any plural group, so two plural options would be ambiguous.
      assert.equal(q.options.filter(n => (n === 1) === (q.n === 1)).length, 1);
    }
    if (q.kind === 'say') assert.equal(q.question, `What color ${verb} the ${noun}?`);
  },
  words(q) {
    assert.ok(colors[q.id]);
    assert.equal(q.line, `I see a ${colors[q.id]} ${q.id}.`);
    assert.deepEqual([...q.parts], ['I see a', colors[q.id], q.id]);
    if (q.kind === 'say') assert.equal(q.question, 'What do you see?');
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
        word(id);
        recorded("I'm " + id + '.');
        assert.match(translateMood(id), /[א-ת]/);
      }
    } else {
      assert.ok(q.options.every(id => moods.includes(id)));
      assert.equal(q.line, "I'm " + q.id + '.');
      assert.equal(q.translation, translateMood(q.id));
    }
  },
  play(q) {
    assert.ok(actions[q.id]);
    const verb = actions[q.id];
    const noun = { dance: 'Dancing', sing: 'Singing' }[q.id] || q.id[0].toUpperCase() + q.id.slice(1);
    if (q.kind === 'prefer') {
      assert.equal(q.word, noun + '.');
      recorded(q.word);
      assert.equal(q.line, 'I like to ' + verb + '.');
      assert.equal(q.negative, "I don't like to " + verb + '.');
      assert.match(q.noText, /לא אוהבת/);
    } else {
      assert.ok(q.options.every(id => actions[id]));
      assert.ok([noun + '.', 'I like to ' + verb + '.'].includes(q.line));
    }
  },
  abc(q) {
    const lower = q.id[0], upper = lower.toUpperCase();
    assert.ok([lower, upper].includes(q.prompt));
    assert.equal(q.correct, q.prompt === lower ? upper : lower);
    assert.equal(q.options.filter(v => v.toLowerCase() === lower).length, 1);
    assert.equal(q.line, upper + lower + ' · ' + q.id);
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

test('the letter rounds span A–L and both cases', () => {
  const letters = flights.abc.flat();
  assert.equal(letters.map(q => q.id[0]).join(''), 'abcdefghijkl');
  assert.ok(letters.some(q => /[a-z]/.test(q.prompt)));
  assert.ok(letters.some(q => /[A-Z]/.test(q.prompt)));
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
