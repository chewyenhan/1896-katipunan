// 选择系统（v2）：显示 3 个个人选择，返回所选序号。个人选择不计分，只累积人物结局。

class ChoiceSystem {
  constructor() {
    this.container = document.getElementById('choices-container');
    this.buttons = this.container.querySelectorAll('.choice-btn');
    this._resolve = null;
    this.buttons.forEach((btn, index) => {
      btn.addEventListener('click', () => this.pick(index));
    });
  }

  showChoices(list) {
    return new Promise(resolve => {
      this._resolve = resolve;
      this.buttons.forEach((btn, index) => {
        const choice = list[index];
        btn.classList.remove('slide-up');
        btn.textContent = choice ? choice.text : '';
        btn.classList.toggle('hidden', !choice);
        if (choice) setTimeout(() => btn.classList.add('slide-up'), index * 100);
      });
      this.container.classList.remove('hidden');
    });
  }

  pick(index) {
    if (!this._resolve) return;
    try { audio.playSFX('choice'); } catch (e) {}
    const resolve = this._resolve;
    this._resolve = null;
    this.hideChoices();
    resolve(index);
  }

  hideChoices() {
    this.container.classList.add('hidden');
  }
}

// 全局选择实例
const choices = new ChoiceSystem();
