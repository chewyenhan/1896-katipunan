const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const S = require('../js/scoring.js');

function loadStory() {
  const context = {};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('data/story.json', 'utf8') + ';this.loaded=storyData', context);
  return JSON.parse(JSON.stringify(context.loaded)); // 转成本 realm 对象，便于 deepEqual
}
const story = loadStory();
const byId = id => story.scenes.find(s => s.id === id);
const choiceScenes = story.scenes.filter(s => s.choices);

test('story v2 structure: 8 tasks, 7 choices, every next scene exists', () => {
  assert.equal(story.version, 2);
  const tasks = story.scenes.filter(s => s.task).map(s => s.task.id);
  assert.deepEqual(tasks, ['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']);
  assert.equal(choiceScenes.length, 7);
  for (const s of story.scenes) {
    if (s.next) assert.ok(byId(s.next), `${s.id} -> ${s.next}`);
    if (s.skipPrompt) assert.ok(byId(s.skipPrompt.skipTo));
    for (const c of s.choices || []) {
      assert.ok(S.PATHS.includes(c.path), `${s.id} path`);
      assert.ok(c.aftermath.length >= 1 && c.aftermath.length <= 2);
    }
    for (const d of s.dialogues || []) assert.ok(d.text.length <= 50, `${s.id}: ${d.text}`);
    if (s.archive) {
      const a = s.archive;
      assert.ok((a.textbook + a.why + a.think).length <= 120, `${s.id} archive too long`);
    }
  }
  assert.ok(byId('chapter5_01').optional, 'trial scene is optional');
  assert.ok(!byId('chapter5_01').task, 'trial scene is unscored');
});

test('every task answer is self-consistent and the key is accepted', () => {
  for (const { task } of story.scenes.filter(s => s.task)) {
    assert.ok(task.hint && task.explain && task.prompt, task.id);
    if (task.type === 'single') assert.ok(task.answer >= 0 && task.answer < task.options.length);
    if (task.type === 'order') assert.deepEqual([...task.answer].sort(), task.options.map((_, i) => i));
    if (task.type === 'match') assert.equal(task.answer.length, task.left.length);
    if (task.type === 'judge') assert.equal(task.answer.length, task.options.length);
    assert.equal(S.checkAnswer(task, task.answer), true, task.id);
  }
});

test('checkAnswer handles each task type', () => {
  const t = id => story.scenes.find(s => s.task && s.task.id === id).task;
  assert.equal(S.checkAnswer(t('T1'), 1), false);
  assert.equal(S.checkAnswer(t('T0'), [2, 0, 1]), true, 'multi ignores order');
  assert.equal(S.checkAnswer(t('T0'), [0, 1]), false, 'multi needs all');
  assert.equal(S.checkAnswer(t('T0'), [0, 1, 2, 3]), false, 'multi rejects extras');
  assert.equal(S.checkAnswer(t('T2'), [0, 2, 1]), false, 'order matters');
  assert.equal(S.checkAnswer(t('T3'), [0, 1]), false);
  assert.equal(S.checkAnswer(t('T4'), [true, true, true]), false, 'Rizal misconception');
  assert.equal(S.checkAnswer(null, 0), false);
});

test('stars: 3 first try, 2 after hint, 1 after reveal; max 24', () => {
  assert.equal(S.starsFor(1), 3);
  assert.equal(S.starsFor(2), 2);
  assert.equal(S.starsFor(3), 1);
  const all = Object.fromEntries(['T0','T1','T2','T3','T4','T5','T6','T7'].map(id => [id, { stars: 3 }]));
  const r = S.computeReport({ tasks: all, choices: [] }, story);
  assert.equal(r.stars, 24);
  assert.equal(r.maxStars, 24);
  assert.equal(r.complete, true);
  assert.equal(S.leaderboardScore(24, 24), 100);
  assert.equal(S.leaderboardScore(12, 24), 50);
});

test('stars do not depend on choices, ending does not depend on stars', () => {
  const tasks = { T0: { stars: 1 }, T1: { stars: 3 } };
  const rec = (scene, i) => ({ scene, choice: i, text: byId(scene).choices[i].text });
  const a = S.computeReport({ tasks, choices: [rec('prologue_01', 0)] }, story);
  const b = S.computeReport({ tasks, choices: [rec('prologue_01', 2)] }, story);
  assert.equal(a.stars, b.stars);
  assert.notEqual(a.endingKey, b.endingKey);
  assert.equal(a.complete, false);
});

test('ending ties go to the most recent path', () => {
  assert.equal(S.decideEnding(['A', 'B']), 'B');
  assert.equal(S.decideEnding(['B', 'A']), 'A');
  assert.equal(S.decideEnding(['A', 'A', 'B']), 'A');
  assert.equal(S.decideEnding([]), 'C');
});

test('all 2187 choice routes give a stable ending and all four are reachable', () => {
  const seen = new Set();
  const total = 3 ** choiceScenes.length;
  for (let n = 0; n < total; n++) {
    let k = n;
    const choices = choiceScenes.map(s => {
      const i = k % 3; k = Math.floor(k / 3);
      return { scene: s.id, choice: i, text: s.choices[i].text };
    });
    const r = S.computeReport({ tasks: {}, choices }, story);
    assert.ok(story.endings[r.endingKey]);
    seen.add(r.endingKey);
  }
  assert.deepEqual([...seen].sort(), ['A', 'B', 'C', 'D']);
});
