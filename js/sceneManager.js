// 场景管理器

class SceneManager {
  constructor() {
    this.currentScene = null;
    this.background = document.getElementById('bg-image');
    this.characterLayer = document.getElementById('character-layer');

    this.init();
  }

  init() {
    // 预加载图片
    this.preloadImages();
  }

  // 预加载背景图片
  preloadImages() {
    const images = [];
    storyData.scenes.forEach(scene => {
      if (scene.background) {
        images.push(scene.background);
      }
    });

    images.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }

  // 加载场景（v2 固定节奏：剧情 → 个人选择 → 后果 → 课文任务 → 历史档案 → 下一幕）
  async loadScene(sceneId) {
    const scene = storyData.scenes.find(s => s.id === sceneId);
    if (!scene) {
      console.error('场景不存在:', sceneId);
      return;
    }
    const run = this.runId = (this.runId || 0) + 1;
    const alive = () => run === this.runId;

    this.currentScene = scene;
    game.state.currentScene = sceneId;
    game.state.currentChapter = scene.chapter;
    cards.close();
    choices.hideChoices();
    this.updateHUD(scene);

    if (scene.background) await this.loadBackground(scene.background);
    if (!alive()) return;
    game.saveState();

    // 延伸幕：可跳过、不计分
    if (scene.skipPrompt) {
      const enter = await cards.ask(scene.skipPrompt);
      if (!alive()) return;
      if (!enter) { this.goToScene(scene.skipPrompt.skipTo); return; }
    }

    if (scene.dialogues && scene.dialogues.length) {
      await dialogue.startDialogue(scene.dialogues, scene.id);
      if (!alive()) return;
    }

    if (scene.choices && scene.choices.length) {
      const index = await choices.showChoices(scene.choices);
      if (!alive()) return;
      const choice = scene.choices[index];
      game.recordChoice(scene.id, index, choice.text, choice.path);
      game.saveState();
      if (choice.aftermath && choice.aftermath.length) {
        await dialogue.startDialogue(choice.aftermath, `${scene.id}_c${index}`);
        if (!alive()) return;
      }
    }

    // 已作答的任务（读档重玩）不再重答，保留第一次的星星
    if (scene.task && !game.state.tasks[scene.task.id]) {
      const result = await cards.runTask(scene.task);
      if (!alive()) return;
      game.state.tasks[scene.task.id] = result;
      this.updateStars();
      game.saveState();
    }

    if (scene.archive) {
      await cards.showArchive(scene.archive, scene.task);
      if (!alive()) return;
      game.unlockHistory(scene.id);
    }

    if (scene.isEnding) {
      await ui.playEndingVideo();
      if (!alive()) return;
      gameInstance.end();
      return;
    }

    if (scene.next) this.goToScene(scene.next);
  }

  // 加载背景
  loadBackground(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.background.src = src;
        this.background.classList.add('fade-in');
        setTimeout(() => this.background.classList.remove('fade-in'), 500);
        resolve();
      };
      img.onerror = () => {
        // 如果图片加载失败，使用渐变色背景
        this.background.style.background = 'linear-gradient(135deg, #2c1810, #5d4037)';
        resolve();
      };
      img.src = src;
    });
  }

  // 更新 HUD
  updateHUD(scene) {
    const total = storyData.totalChapters || 8;
    document.getElementById('chapter-display').textContent =
      scene.chapter === 0 ? '开场' : scene.chapter >= total ? '结局' : `第 ${scene.chapter} / ${total} 章`;
    document.getElementById('year-display').textContent = scene.year || '';
    document.getElementById('location-display').textContent = scene.location || '马尼拉';

    // 播放对应 BGM（键 = scene.chapter，值 = audio.js 的 track 名）
    const bgmTrack = this.bgmTracks[scene.chapter] || 'colonial_atmosphere';
    if (bgmTrack) {
      audio.switchBGM(bgmTrack);
    }

    this.updateStars();
  }

  // HUD：章节进度 + 星星
  updateStars() {
    const r = ScoringSystem.computeReport(game.state, storyData);
    document.getElementById('star-display').textContent = `⭐ ${r.stars} / ${r.maxStars}`;
  }

  // 跳转场景
  goToScene(sceneId) {
    this.loadScene(sceneId);
  }

  // 检查是否到达结局
  checkEnding() {
    if (this.currentScene && this.currentScene.isEnding) {
      return true;
    }
    return false;
  }
}

// 全局场景管理实例
const sceneManager = new SceneManager();

// BGM 映射（值必须是 audio.js bgmTracks 的 track 名）
sceneManager.bgmTracks = {
  0: 'colonial_atmosphere',
  1: 'colonial_atmosphere',
  2: 'revolutionary_march',
  3: 'revolutionary_march',
  4: 'sad_tragedy',
  5: 'sad_tragedy',
  6: 'revolutionary_march',
  7: 'sad_tragedy',
  8: 'colonial_atmosphere'
};
