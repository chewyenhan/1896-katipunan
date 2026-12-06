// UI 控制系统

class UISystem {
  constructor() {
    this.menuOverlay = document.getElementById('menu-overlay');
    this.settingsOverlay = document.getElementById('settings-overlay');
    this.historyPause = document.getElementById('history-pause');
    this.revolutionReport = document.getElementById('revolution-report');

    this.init();
  }

  init() {
    // 菜单按钮
    document.getElementById('btn-continue').addEventListener('click', () => {
      this.closeMenu();
    });

    document.getElementById('btn-save').addEventListener('click', () => {
      if (saver.save()) {
        this.closeMenu();
        saver.showNotification('进度已保存');
      } else {
        saver.showNotification('保存失败', 'error');
      }
    });

    document.getElementById('btn-load').addEventListener('click', () => {
      this.closeMenu();
      this.openSaveSelect();
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.openSettings();
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      if (confirm('确定要重新开始吗？进度将丢失。')) {
        game.resetState();
        this.closeMenu();
        sceneManager.loadScene('intro_01');
      }
    });

    document.getElementById('btn-exit').addEventListener('click', () => {
      if (confirm('确定要退出游戏吗？')) {
        location.reload();
      }
    });

    // 设置按钮
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.closeSettings();
    });

    document.getElementById('btn-close-save-list').addEventListener('click', () => {
      this.closeSaveSelect();
    });

    document.getElementById('tts-toggle').addEventListener('change', (e) => {
      game.state.settings.ttsEnabled = e.target.checked;
    });

    const lbToggle = document.getElementById('leaderboard-toggle');
    if (lbToggle) {
      lbToggle.checked = this.leaderboardEnabled();
      lbToggle.disabled = this.leaderboardForcedOff();
      lbToggle.addEventListener('change', (e) => {
        try { localStorage.setItem('1896_show_leaderboard', e.target.checked ? '1' : '0'); } catch (err) {}
      });
    }

    document.getElementById('music-toggle').addEventListener('change', (e) => {
      audio.toggleMusic();
    });

    document.getElementById('volume-slider').addEventListener('input', (e) => {
      const volume = parseInt(e.target.value);
      game.state.settings.volume = volume;
      audio.setVolume(volume / 100);
      document.getElementById('volume-value').textContent = volume;
      document.getElementById('hud-volume-slider').value = volume;
    });

    // HUD 音量滑条（与设置面板双向同步 + 持久化）
    const hudVolSlider = document.getElementById('hud-volume-slider');
    const hudVolBtn = document.getElementById('hud-volume-btn');

    hudVolSlider.addEventListener('input', (e) => {
      const volume = parseInt(e.target.value);
      game.state.settings.volume = volume;
      audio.setVolume(volume / 100);
      document.getElementById('volume-value').textContent = volume;
      document.getElementById('volume-slider').value = volume;
      game.saveState();
    });

    hudVolBtn.addEventListener('click', () => {
      const enabled = audio.toggleMusic();
      hudVolBtn.textContent = enabled ? '🔊' : '🔇';
      document.getElementById('music-toggle').checked = enabled;
      game.state.settings.musicEnabled = enabled;
      game.saveState();
    });

    // 初始化 HUD 音量控件状态
    this.syncHUDVolume();

    // History Pause 继续按钮
    document.getElementById('continue-history').addEventListener('click', () => {
      this.historyPause.classList.add('hidden');
    });

    // 革命报告完成按钮
    document.getElementById('btn-finish').addEventListener('click', () => {
      this.revolutionReport.classList.add('hidden');
    });

    // 革命报告：重新开始
    document.getElementById('btn-restart-report').addEventListener('click', () => {
      this.revolutionReport.classList.add('hidden');
      game.resetState();
      sceneManager.loadScene('intro_01');
    });

    // ESC 键
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.saveSelect && !this.saveSelect.classList.contains('hidden')) {
          this.closeSaveSelect();
        } else if (!this.menuOverlay.classList.contains('hidden')) {
          this.closeMenu();
        } else if (!this.settingsOverlay.classList.contains('hidden')) {
          this.closeSettings();
        } else {
          this.openMenu();
        }
      }
    });
  }

  // 打开菜单
  openMenu() {
    this.menuOverlay.classList.remove('hidden');
  }

  // 关闭菜单
  closeMenu() {
    this.menuOverlay.classList.add('hidden');
  }

  // 打开设置
  openSettings() {
    this.settingsOverlay.classList.remove('hidden');

    // 同步当前设置
    document.getElementById('tts-toggle').checked = game.state.settings.ttsEnabled;
    document.getElementById('music-toggle').checked = audio.musicEnabled;
    document.getElementById('volume-slider').value = game.state.settings.volume;
    document.getElementById('volume-value').textContent = game.state.settings.volume;
    this.syncHUDVolume();
  }

  // 同步 HUD 音量控件（数值 + 静音图标）
  syncHUDVolume() {
    const slider = document.getElementById('hud-volume-slider');
    const btn = document.getElementById('hud-volume-btn');
    if (!slider || !btn) return;
    slider.value = game.state.settings.volume;
    btn.textContent = audio.musicEnabled ? '🔊' : '🔇';
  }

  // 关闭设置
  closeSettings() {
    this.settingsOverlay.classList.add('hidden');
  }

  // ===== 存档选择面板 =====
  async openSaveSelect() {
    this.saveSelect = this.saveSelect || document.getElementById('save-select-overlay');
    const listBox = document.getElementById('save-list');
    listBox.innerHTML = `<p class="save-status">正在读取存档…</p>`;
    this.saveSelect.classList.remove('hidden');
    await saver.loadFromCloud(); // 先合并云端记录
    this.renderSaveList();
  }

  renderSaveList() {
    const records = saver.getRecords();
    const listBox = document.getElementById('save-list');
    if (!listBox) return;

    if (!records.length) {
      listBox.innerHTML = `<p class="save-empty">还没有存档，去开始一段革命吧！</p>`;
      return;
    }

    listBox.innerHTML = records.map(rec => {
      const scene = storyData.scenes.find(s => s.id === rec.currentScene);
      const title = scene ? `${this.chapterLabel(scene.chapter)} · ${scene.title}` : rec.currentScene;
      const isCurrent = rec.saveId === saver.getCurrentSaveId();
      return `
        <div class="save-row ${isCurrent ? 'save-current' : ''}">
          <div class="save-info">
            <div class="save-name">${this.escapeHtml(rec.playerName)}<span class="save-chapter">${title}</span></div>
            <div class="save-meta">${(rec.state && rec.state.version) === 2 ? `⭐ ${Object.values(rec.state.tasks || {}).reduce((n, t) => n + (Number(t && t.stars) || 0), 0)}` : '旧版进度'} · ${this.formatDate(rec.updatedAt)}${isCurrent ? ' · 当前' : ''}</div>
          </div>
          <div class="save-actions">
            <button class="save-enter" data-save-id="${rec.saveId}">进入</button>
            <button class="save-delete" data-save-id="${rec.saveId}">删除</button>
          </div>
        </div>
      `;
    }).join('');

    listBox.querySelectorAll('.save-enter').forEach(btn => {
      btn.addEventListener('click', async () => {
        const ok = await saver.selectSave(btn.dataset.saveId);
        if (!ok) { saver.showNotification('载入失败', 'error'); return; }
        this.saveSelect.classList.add('hidden');
        sceneManager.loadScene(game.state.currentScene);
      });
    });

    listBox.querySelectorAll('.save-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const rec = records.find(r => r.saveId === btn.dataset.saveId);
        if (!confirm(`确定删除「${rec ? rec.playerName : '这段'}」的进度吗？删除后不可恢复。`)) return;
        await saver.deleteSave(btn.dataset.saveId);
        this.renderSaveList();
      });
    });
  }

  closeSaveSelect() {
    if (this.saveSelect) this.saveSelect.classList.add('hidden');
    // 从开始画面进来的（游戏尚未开始）：返回开始画面，而不是停在空白场景
    if (!sceneManager.currentScene) {
      if (saver.hasSave()) gameInstance.showStartMenu();
      else gameInstance.showIntroduction();
    }
  }

  chapterLabel(ch) {
    if (ch === 0 || ch === 'prologue') return '开场';
    if (ch === 8 || ch === 'ending') return '结局';
    return `第${ch}章`;
  }

  formatDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 结局动画：按人格播放专属片尾（可跳过；视频失败回退静帧+Ken Burns）
  playEndingVideo() {
    const overlay = document.getElementById('ending-video-overlay');
    const video = document.getElementById('ending-video');
    const fallback = document.getElementById('ending-video-fallback');
    const titleEl = document.getElementById('ending-video-title');
    const subEl = document.getElementById('ending-video-subtitle');
    const skipBtn = document.getElementById('btn-skip-ending');

    // v2：四种人物结局（由个人选择累积决定，与星星无关）
    const report = this.getScoringReport();
    const meta = report.ending || { title: '', sub: '', video: '', frame: '' };
    const vidUrl = meta.video;
    const frameUrl = meta.frame;

    return new Promise((resolve) => {
      let done = false;
      let fallbackTimer = null;
      let playTimeout = null;

      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(playTimeout);
        clearTimeout(fallbackTimer);
        video.pause();
        video.removeAttribute('src'); // 释放内存
        video.load();
        fallback.classList.add('hidden');
        video.classList.remove('hidden');
        overlay.classList.add('hidden');
        resolve();
      };

      const fallbackToFrame = () => {
        if (done) return;
        video.classList.add('hidden');
        fallback.src = frameUrl;
        fallback.classList.remove('hidden');
        // 静帧模式 10 秒后自动进入结算（等同动画时长）
        fallbackTimer = setTimeout(finish, 10000);
      };

      overlay.classList.remove('hidden');
      titleEl.textContent = meta.title;
      this.typeText(subEl, meta.sub);

      skipBtn.onclick = finish;
      video.onended = finish;
      video.onerror = fallbackToFrame;
      video.onplaying = () => clearTimeout(playTimeout);

      video.src = vidUrl;
      const p = video.play();
      if (p && p.catch) p.catch(fallbackToFrame);
      // 5 秒内未开始播放 → 静帧回退（onplaying 会清掉这个 timeout）
      playTimeout = setTimeout(() => {
        if (!done && video.currentTime === 0) fallbackToFrame();
      }, 5000);
    });
  }

  // 打字机效果（副标题）
  typeText(el, text) {
    el.textContent = '';
    let i = 0;
    el.classList.add('type-cursor');
    const iv = setInterval(() => {
      el.textContent = text.slice(0, ++i);
      if (i >= text.length) {
        clearInterval(iv);
        el.classList.remove('type-cursor');
      }
    }, 60);
  }

  // 结算画面：星星 + 8 题一览 + 人物结局 + 课堂复盘
  showRevolutionReport() {
    const r = this.getScoringReport();
    const esc = t => this.escapeHtml(t);
    const starStr = n => n > 0 ? '⭐'.repeat(n) : '—';

    document.getElementById('report-score').innerHTML = `
      <div class="v2-score">⭐ ${r.stars} <span>/ ${r.maxStars}</span></div>
      <p class="v2-note">星星只来自 8 个课文任务；结局只说明人物命运，与星星无关。</p>`;

    document.getElementById('report-stats').innerHTML = `
      <table class="v2-table">${r.rows.map((row, i) => `
        <tr><td>${i}. ${esc(row.label)}</td><td>${starStr(row.stars)}</td></tr>`).join('')}
      </table>`;

    const e = r.ending || {};
    document.getElementById('report-personality').innerHTML = `
      <h3>你的结局：${esc(r.endingKey)} ${esc(e.title || '')}</h3>
      <p>${esc(e.fate || '')}</p>
      <div class="v2-row tb"><b>真实历史</b><span>${esc(e.real || '')}</span></div>`;

    document.getElementById('report-exam-mapping').innerHTML = `
      <h3>课堂复盘（不计分）</h3>
      <ol>${(storyData.review || []).map(q => `<li>${esc(q)}</li>`).join('')}</ol>
      <p class="v2-exam">出处：马来西亚华文独中教科书——初中历史第二册</p>`;

    this.revolutionReport.classList.remove('hidden');
    this.revolutionReport.querySelector('.report-content').scrollTop = 0;

    const box = document.getElementById('report-leaderboard');
    if (!this.leaderboardEnabled()) {
      box.innerHTML = '';
      return;
    }
    this.submitAndLoadLeaderboard(r);
  }

  getScoringReport() {
    return ScoringSystem.computeReport(game.state, storyData);
  }

  // 课堂模式：网址加 ?leaderboard=off 或在设置里关闭，即整个隐藏排行榜（也不上传）
  leaderboardForcedOff() {
    try { return new URLSearchParams(location.search).get('leaderboard') === 'off'; } catch (e) { return false; }
  }

  leaderboardEnabled() {
    if (this.leaderboardForcedOff()) return false;
    try { return localStorage.getItem('1896_show_leaderboard') !== '0'; } catch (e) { return true; }
  }

  // 提交成绩 + 拉取排行榜（Cloudflare KV）
  async submitAndLoadLeaderboard(report) {
    const base = (settingsData && settingsData.cloud && settingsData.cloud.baseUrl) || '';
    const box = document.getElementById('report-leaderboard');
    if (!base) {
      box.innerHTML = `<p class="lb-status">云端排行榜未启用</p>`;
      return;
    }
    box.innerHTML = `<p class="lb-status">正在保存成绩…</p>`;

    try {
      const res = await fetch(`${base}/v2/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: saver.getPlayerId(),
          name: game.state.playerName || '革命者',
          stars: report.stars,
          ending: report.endingKey,
        }),
      });
      await res.json();
      await this.loadLeaderboard();
    } catch (e) {
      box.innerHTML = `<p class="lb-status">云端暂不可用，成绩仅保存在本地</p>`;
    }
  }

  // 拉取并渲染排行榜（提交后 / 删除记录后都走这里）
  async loadLeaderboard() {
    const base = (settingsData && settingsData.cloud && settingsData.cloud.baseUrl) || '';
    const box = document.getElementById('report-leaderboard');
    if (!base) {
      box.innerHTML = `<p class="lb-status">云端排行榜未启用</p>`;
      return;
    }
    const lbRes = await fetch(`${base}/v2/leaderboard?me=${encodeURIComponent(saver.getPlayerId())}`);
    const lb = await lbRes.json();
    // 改版后的独立星星排行榜：只显示昵称和星星
    const rows = (lb && lb.leaderboard) || [];
    const medal = ['🥇', '🥈', '🥉'];
    const me = saver.getPlayerId();

    const rowsHTML = rows.slice(0, 10).map((e, i) => `
      <div class="lb-row ${e.me ? 'lb-me' : ''}">
        <span class="lb-rank">${medal[i] || (i + 1)}</span>
        <span class="lb-name">${this.escapeHtml(e.name)}</span>
        <span class="lb-score">⭐ ${Number(e.stars) || 0}</span>
        <button class="lb-del" data-ref="${this.escapeHtml(e.ref)}" data-mine="${e.me ? '1' : ''}" data-name="${this.escapeHtml(e.name)}" title="删除记录">×</button>
      </div>
    `).join('');

    const myIndex = rows.findIndex(e => e.me);
    const myRank = myIndex >= 0 ? myIndex + 1 : '-';

    box.innerHTML = `
      <h3>🏆 星星排行榜（前 10）</h3>
      <div class="lb-list">${rowsHTML || '<p class="lb-empty">还没有人上榜，快来争第一！</p>'}</div>
      <p class="lb-mine">${myRank === '-' ? '我的成绩已保存到云端' : `我的排名：#${myRank}`}</p>
    `;
    this.bindLeaderboardDelete(box, base, me);
  }

  // 删除按钮：删自己的记录用本机 playerId；删别人的凭 ref＋管理密码（教师用）
  bindLeaderboardDelete(box, base, me) {
    box.querySelectorAll('.lb-del').forEach(btn => {
      btn.onclick = async () => {
        const name = btn.dataset.name;
        let url;
        if (btn.dataset.mine) {
          if (!confirm(`确定删除「${name}」的排行榜记录吗？`)) return;
          url = `${base}/v2/leaderboard?id=${encodeURIComponent(me)}`;
        } else {
          const pwd = prompt(`删除「${name}」的记录需要管理密码（教师用）：`);
          if (!pwd) return;
          url = `${base}/v2/leaderboard?ref=${encodeURIComponent(btn.dataset.ref)}&admin=${encodeURIComponent(pwd)}`;
        }
        try {
          const res = await fetch(url, { method: 'DELETE' });
          const data = await res.json();
          if (data.ok) {
            if (data.removed === 0) alert('该记录不存在');
            else await this.loadLeaderboard();
          } else {
            alert(data.error || '删除失败');
          }
        } catch (e) {
          alert('网络错误，删除失败');
        }
      };
    });
  }

  // HTML 转义（排行榜姓名防注入）
  escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, m =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

}

// 全局 UI 实例
const ui = new UISystem();
