// 游戏主循环

class Game {
  constructor() {
    this.isRunning = false;
    this.startTime = null;
  }

  async start() {
    console.log('🇵🇭 1896: Revolution of Choice 启动');

    this.isRunning = true;
    this.startTime = Date.now();

    // 合并云端记录（静默，失败则只用本地）
    await saver.loadFromCloud();

    // 检查是否有存档（本地或云端）
    if (saver.hasSave()) {
      await this.showStartMenu();
    } else {
      await this.showIntroduction();
    }
  }

  // 显示开始菜单
  async showStartMenu() {
    const menu = document.createElement('div');
    menu.id = 'start-menu';
    menu.innerHTML = `
      <div class="start-content">
        <h1>🇵🇭 1896: Revolution of Choice</h1>
        <h2>选择与革命</h2>
        <p>菲律宾独立运动沉浸体验</p>
        <button id="btn-pick-save">📜 选择进度（${saver.getRecords().length}）</button>
        <button id="btn-new-game">新的冒险</button>
        <p class="app-credit">v2.0.0 · 2026-12-03<br>背景音乐：Kevin MacLeod（incompetech.com），CC BY 4.0<br>© 2026 华联中学 Hua Lian High School · CHEW YEN HAN</p>
      </div>
    `;
    document.body.appendChild(menu);

    document.getElementById('btn-pick-save').addEventListener('click', () => {
      menu.remove();
      ui.openSaveSelect();
    });

    document.getElementById('btn-new-game').addEventListener('click', () => {
      menu.remove();
      this.showIntroduction();
    });
  }

  // 显示介绍
  async showIntroduction() {
    const intro = document.createElement('div');
    intro.id = 'intro-screen';
    intro.innerHTML = `
      <div class="intro-content">
        <h1>1896: Revolution of Choice</h1>
        <h2>选择与革命</h2>
        <div class="intro-text">
          <p>你将扮演一名1892年的菲律宾青年，经历宣传运动、卡地普南起义，直到美西战争。</p>
          <p>⭐ <strong>星星</strong>只来自每章的课文任务：第一次答对 3 颗，看提示后答对 2 颗。</p>
          <p>🧭 <strong>你的选择</strong>不计分，只决定你这个人物的结局。<strong>命运不同，历史不变。</strong></p>
        </div>
        <input type="text" id="player-name-input" placeholder="请输入昵称（不要用真实姓名）" maxlength="20">
        <button id="btn-start-game">开始革命</button>
        <p class="app-credit">v2.0.0 · 2026-12-03<br>背景音乐：Kevin MacLeod（incompetech.com），CC BY 4.0<br>© 2026 华联中学 Hua Lian High School · CHEW YEN HAN</p>
      </div>
    `;
    document.body.appendChild(intro);

    document.getElementById('btn-start-game').addEventListener('click', () => {
      const name = document.getElementById('player-name-input').value.trim() || '革命者';
      game.state.playerName = name;
      saver.startNewGame(); // 开一个新存档槽（此时名字已写入，记录带正确姓名）
      intro.remove();
      sceneManager.loadScene('intro_01');
    });

    // 回车确认
    document.getElementById('player-name-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('btn-start-game').click();
      }
    });
  }

  // 结束游戏
  end() {
    this.isRunning = false;

    // 计算游戏时间
    const playTime = Math.floor((Date.now() - this.startTime) / 60000);
    game.state.totalPlayTime = playTime;
    game.saveState();

    // 显示革命报告
    ui.showRevolutionReport();
  }

  // 检查游戏状态
  checkGameState() {
    // 检查是否到达结局
    if (sceneManager.checkEnding()) {
      this.end();
    }
  }
}

// 全局游戏实例
const gameInstance = new Game();

// 页面加载完成后启动游戏
window.addEventListener('DOMContentLoaded', () => {
  gameInstance.start();
});
