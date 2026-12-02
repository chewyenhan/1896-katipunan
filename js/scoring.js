// v2 计分：星星只来自课文任务；人物结局只看个人选择（两者互不影响）
// 纯函数，浏览器与 Node 测试共用
const ScoringSystem = (() => {
  const PATHS = ['A', 'B', 'C', 'D'];

  function sameArray(a, b) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);
  }

  // 判断一次作答是否正确
  function checkAnswer(task, response) {
    if (!task) return false;
    switch (task.type) {
      case 'single':
        return response === task.answer;
      case 'multi': {
        if (!Array.isArray(response)) return false;
        const sort = arr => [...new Set(arr)].sort((x, y) => x - y);
        return sameArray(sort(response), sort(task.answer));
      }
      case 'order':
      case 'match':
      case 'judge':
        return sameArray(response, task.answer);
      default:
        return false;
    }
  }

  // 第一次答对 3 星；看提示后答对 2 星；两次都错 1 星（已看过正确答案）
  function starsFor(correctOnAttempt) {
    if (correctOnAttempt === 1) return 3;
    if (correctOnAttempt === 2) return 2;
    return 1;
  }

  // 选择累积成结局：次数最多者胜；同分看谁最近被选过
  function decideEnding(paths) {
    const count = { A: 0, B: 0, C: 0, D: 0 };
    const last = { A: -1, B: -1, C: -1, D: -1 };
    (paths || []).forEach((p, i) => {
      if (!(p in count)) return;
      count[p]++;
      last[p] = i;
    });
    const best = PATHS.slice().sort((a, b) => count[b] - count[a] || last[b] - last[a])[0];
    return count[best] > 0 ? best : 'C';
  }

  function resolvePath(record, story) {
    if (record && PATHS.includes(record.path)) return record.path;
    const scene = story && story.scenes && story.scenes.find(s => s.id === (record && record.scene));
    if (!scene || !Array.isArray(scene.choices)) return null;
    const choice = scene.choices.find(c => c.text === record.text) || scene.choices[record.choice];
    return choice && PATHS.includes(choice.path) ? choice.path : null;
  }

  function tasksOf(story) {
    return ((story && story.scenes) || []).filter(s => s.task).map(s => s.task);
  }

  function computeReport(state, story) {
    const results = (state && state.tasks) || {};
    const rows = tasksOf(story).map(t => ({
      id: t.id,
      label: t.label || t.id,
      exam: t.exam || '',
      stars: results[t.id] ? Number(results[t.id].stars) || 0 : 0
    }));
    const stars = rows.reduce((sum, r) => sum + r.stars, 0);
    const maxStars = rows.length * 3;
    const paths = ((state && state.choices) || []).map(r => resolvePath(r, story)).filter(Boolean);
    const endingKey = decideEnding(paths);
    return {
      stars,
      maxStars,
      rows,
      complete: rows.length > 0 && rows.every(r => r.stars > 0),
      endingKey,
      ending: (story && story.endings && story.endings[endingKey]) || null
    };
  }

  // 沿用现有 Worker 的 0–100 分字段：星星按比例换算
  function leaderboardScore(stars, maxStars) {
    if (!maxStars) return 0;
    return Math.round(Math.max(0, Math.min(stars, maxStars)) / maxStars * 100);
  }

  return { checkAnswer, starsFor, decideEnding, resolvePath, computeReport, leaderboardScore, PATHS };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = ScoringSystem;
