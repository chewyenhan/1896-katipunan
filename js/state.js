// 游戏状态管理

class GameState {
  constructor() {
    this.defaultState = {
      // 基础信息（v2：删除希望/恐惧等装饰数值）
      version: 2,
      playerName: '',
      currentScene: 'intro_01',
      currentChapter: 0,

      // 个人选择 [{scene, choice, text, path}] → 人物结局
      choices: [],
      // 课文任务 {T0: {stars, attempt}} → 星星
      tasks: {},
      unlockedHistory: [],

      // 设置
      settings: {
        ttsEnabled: true,
        musicEnabled: true,
        volume: 50,
        fastForward: false
      },

      // 进度
      chapterProgress: {},
      gameStartTime: Date.now(),
      totalPlayTime: 0
    };

    // 不再自动读取本地存档——多存档由 saver.selectSave() 在进入时载入具体记录
    this.state = Utils.deepClone(this.defaultState);
  }

  // 多存档：载入由 saver.selectSave() 负责，这里不直接读 localStorage
  loadState() {
    return null;
  }

  saveState() {
    try {
      if (typeof saver !== 'undefined') {
        saver.save();
        return true;
      }
      return false;
    } catch (e) {
      console.error('保存存档失败:', e);
      return false;
    }
  }

  resetState() {
    const name = this.state.playerName;
    this.state = Utils.deepClone(this.defaultState);
    this.state.playerName = name; // 重新开始保留昵称
    if (typeof saver !== 'undefined') {
      saver.startNewGame(); // 重新开始 = 开一个新存档槽（旧记录保留在列表）
    }
  }

  // 记录选择
  recordChoice(sceneId, choiceIndex, choiceText, path) {
    // 读档后重玩同一幕：以最新选择为准
    this.state.choices = this.state.choices.filter(c => c.scene !== sceneId);
    this.state.choices.push({
      path: path || null,
      scene: sceneId,
      choice: choiceIndex,
      text: choiceText,
      timestamp: Date.now()
    });
  }

  // 解锁历史档案
  unlockHistory(historyId) {
    if (!this.state.unlockedHistory.includes(historyId)) {
      this.state.unlockedHistory.push(historyId);
    }
  }

  // 获取当前章节
  getCurrentChapter() {
    const scene = storyData.scenes.find(s => s.id === this.state.currentScene);
    return scene ? scene.chapter : 0;
  }
}

// 全局状态实例
const game = new GameState();
