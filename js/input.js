/* input.js — turns mouse / finger / keyboard into one number: where the shooter wants to be (`x`).
   Mouse: the bottle follows the pointer. Touch: dragging moves it RELATIVELY, so your finger never hides it. */
MTD.Input = class {
  constructor(canvas, onTap) {
    const C = MTD.CFG;
    this.x = C.W / 2;
    this.keys = { left: false, right: false };
    let lastX = 0;
    const toGame = dx => dx * C.W / canvas.getBoundingClientRect().width;   // screen pixels -> game units

    canvas.addEventListener('pointerdown', e => {
      lastX = e.clientX; onTap();
      if (e.pointerType === 'mouse') this.setX((e.clientX - canvas.getBoundingClientRect().left) * C.W / canvas.getBoundingClientRect().width);
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') {
        this.setX((e.clientX - canvas.getBoundingClientRect().left) * C.W / canvas.getBoundingClientRect().width);
      } else {
        this.setX(this.x + toGame(e.clientX - lastX));
      }
      lastX = e.clientX;
    });
    window.addEventListener('keydown', e => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = true;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); onTap(); }
    });
    window.addEventListener('keyup', e => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
    });
  }
  /** Keep the shooter fully on screen. */
  setX(v) { const m = MTD.CFG.player.margin; this.x = Math.max(m, Math.min(MTD.CFG.W - m, v)); }
  /** Called every frame so held arrow keys keep moving the shooter. */
  update(dt) { this.setX(this.x + ((this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)) * MTD.CFG.player.keySpeed * dt); }
};
