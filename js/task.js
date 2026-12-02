// v2 卡片系统：课文任务（五种题型）、历史档案、延伸幕提示
class CardSystem {
  constructor() {
    this.overlay = document.getElementById('v2-overlay');
    this.card = document.getElementById('v2-card');
  }

  esc(str) {
    return String(str).replace(/[&<>"']/g, m =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  open(html) {
    this.card.innerHTML = html;
    this.overlay.classList.remove('hidden');
    this.card.scrollTop = 0;
  }

  close() {
    this.overlay.classList.add('hidden');
    this.card.innerHTML = '';
    this.card.onclick = null;
  }

  sfx() { try { audio.playSFX('click'); } catch (e) {} }

  examLine(task) {
    const note = task && task.exam ? `初二笔记 ${this.esc(task.exam)} ｜ ` : '';
    return `<div class="v2-exam">${note}考纲 2.4.2.2 菲律宾宣传运动和卡地普南武装斗争</div>`;
  }

  // 延伸幕：进入 / 跳过
  ask(prompt) {
    return new Promise(resolve => {
      this.open(`
        <h2>🔍 延伸幕</h2>
        <p class="v2-lead">${this.esc(prompt.text)}</p>
        <div class="v2-btn-row">
          <button class="v2-btn" data-v="1">${this.esc(prompt.enter)}</button>
          <button class="v2-btn ghost" data-v="0">${this.esc(prompt.skip)}</button>
        </div>`);
      this.card.onclick = e => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        this.sfx();
        this.close();
        resolve(b.dataset.v === '1');
      };
    });
  }

  // 历史档案：课文原句 / 为什么 / 想一想 / 延伸（默认收起）
  showArchive(a, task) {
    return new Promise(resolve => {
      const badge = a.extendOnly ? '<span class="v2-badge">课外延伸 · 不计分</span>' : '';
      this.open(`
        <h2>📜 历史档案 · ${this.esc(a.title)} ${badge}</h2>
        <div class="v2-row tb"><b>📘 课文</b><span>${this.esc(a.textbook)}</span></div>
        <div class="v2-row"><b>🔎 为什么</b><span>${this.esc(a.why)}</span></div>
        <div class="v2-row"><b>❓ 想一想</b><span>${this.esc(a.think)}</span></div>
        ${a.extend ? `<details class="v2-ext"><summary>延伸阅读（课外，可不读）</summary><p>${this.esc(a.extend)}</p></details>` : ''}
        ${a.extendOnly ? '' : this.examLine(task)}
        <button class="v2-btn" data-go>继续 ▶</button>`);
      this.card.onclick = e => {
        if (!e.target.closest('[data-go]')) return;
        this.sfx();
        this.close();
        resolve();
      };
    });
  }

  // 课文任务：第一次答错给提示，第二次答错讲解；返回 { stars, attempt }
  runTask(task) {
    const TYPE = { single: '单选', multi: '多选', order: '排序', match: '配对', judge: '史实还是误解？' };
    const blank = () => {
      if (task.type === 'single') return null;
      if (task.type === 'match') return task.left.map(() => null);
      if (task.type === 'judge') return task.options.map(() => null);
      return [];
    };
    let attempt = 1;
    let sel = blank();
    let result = null; // { correct, stars }

    const ready = () => {
      if (task.type === 'multi') return sel.length > 0;
      if (task.type === 'order') return sel.length === task.options.length;
      if (task.type === 'match' || task.type === 'judge') return sel.every(v => v !== null);
      return false;
    };

    const answerText = () => {
      const o = task.options;
      switch (task.type) {
        case 'single': return this.esc(o[task.answer]);
        case 'multi': return task.answer.map(i => this.esc(o[i])).join('；');
        case 'order': return task.answer.map((i, k) => `${k + 1}. ${this.esc(o[i])}`).join('<br>');
        case 'match': return task.left.map((l, r) => `${this.esc(l)} ↔ ${this.esc(o[task.answer[r]])}`).join('<br>');
        case 'judge': return o.map((s, r) => `${this.esc(s)} —— <b>${task.answer[r] ? '史实' : '误解'}</b>`).join('<br>');
      }
      return '';
    };

    const body = () => {
      const o = task.options;
      switch (task.type) {
        case 'single':
          return o.map((t, i) => `<button class="v2-opt" data-i="${i}">${this.esc(t)}</button>`).join('');
        case 'multi':
          return o.map((t, i) => `<button class="v2-opt ${sel.includes(i) ? 'sel' : ''}" data-i="${i}">${sel.includes(i) ? '☑' : '☐'} ${this.esc(t)}</button>`).join('');
        case 'order':
          return o.map((t, i) => {
            const pos = sel.indexOf(i);
            return `<button class="v2-opt ${pos >= 0 ? 'sel' : ''}" data-i="${i}"><span class="v2-num">${pos >= 0 ? pos + 1 : '·'}</span>${this.esc(t)}</button>`;
          }).join('') + `<button class="v2-link" data-reset>↺ 重新点选</button>`;
        case 'match':
          return task.left.map((l, r) => `
            <div class="v2-pair"><div class="v2-pair-l">${this.esc(l)}</div>
              ${o.map((t, i) => `<button class="v2-opt small ${sel[r] === i ? 'sel' : ''}" data-r="${r}" data-i="${i}">${this.esc(t)}</button>`).join('')}
            </div>`).join('');
        case 'judge':
          return o.map((t, r) => `
            <div class="v2-judge"><span>${this.esc(t)}</span>
              <button class="v2-tf ${sel[r] === true ? 'sel' : ''}" data-r="${r}" data-v="1">史实</button>
              <button class="v2-tf ${sel[r] === false ? 'sel' : ''}" data-r="${r}" data-v="0">误解</button>
            </div>`).join('');
      }
      return '';
    };

    const render = () => {
      const head = `<h2>⭐ 课文任务 · ${TYPE[task.type]}</h2><p class="v2-lead">${this.esc(task.prompt)}</p>`;
      if (result) {
        const stars = '⭐'.repeat(result.stars);
        const msg = result.correct
          ? `<div class="v2-ok">✅ 答对了！获得 ${stars}</div>`
          : `<div class="v2-no">再看一次正确答案（获得 ${stars}）</div>`;
        this.open(`${head}${msg}
          <div class="v2-answer"><b>正确答案</b><div>${answerText()}</div></div>
          <div class="v2-row"><b>🔎 说明</b><span>${this.esc(task.explain)}</span></div>
          <button class="v2-btn" data-go>继续 ▶</button>`);
        return;
      }
      const hint = attempt === 2
        ? `<div class="v2-hint">💡 还不对。提示：${this.esc(task.hint)}<br>再试一次，答对仍可得 ⭐⭐。</div>` : '';
      const submit = task.type === 'single' ? ''
        : `<button class="v2-btn" data-submit ${ready() ? '' : 'disabled'}>提交答案</button>`;
      this.open(`${head}${hint}<div class="v2-opts">${body()}</div>${submit}`);
    };

    const submit = (response) => {
      const correct = ScoringSystem.checkAnswer(task, response);
      if (correct) {
        result = { correct: true, stars: ScoringSystem.starsFor(attempt) };
      } else if (attempt === 1) {
        attempt = 2;
        sel = blank();
      } else {
        result = { correct: false, stars: ScoringSystem.starsFor(3) };
      }
      render();
    };

    return new Promise(resolve => {
      render();
      this.card.onclick = e => {
        const t = e.target.closest('button');
        if (!t || t.disabled) return;
        this.sfx();
        if (t.hasAttribute('data-go')) {
          this.close();
          resolve({ stars: result.stars, attempt: result.correct ? attempt : 3 });
          return;
        }
        if (result) return;
        if (t.hasAttribute('data-submit')) { submit(sel); return; }
        if (t.hasAttribute('data-reset')) { sel = []; render(); return; }
        const i = t.dataset.i !== undefined ? Number(t.dataset.i) : null;
        const r = t.dataset.r !== undefined ? Number(t.dataset.r) : null;
        switch (task.type) {
          case 'single': submit(i); return;
          case 'multi': sel = sel.includes(i) ? sel.filter(x => x !== i) : sel.concat(i); break;
          case 'order': if (!sel.includes(i)) sel = sel.concat(i); break;
          case 'match': sel[r] = i; break;
          case 'judge': sel[r] = t.dataset.v === '1'; break;
        }
        render();
      };
    });
  }
}

const cards = new CardSystem();
