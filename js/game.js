/* game.js — rules, update loop and drawing. Structure:
   state: 'ready' (title) -> 'playing' -> 'over' (game over) -> 'playing' ...
   Each frame: update(dt) moves things and checks collisions, then draw() paints the scene. */
MTD.Game = class {
  constructor(canvas, sprites) {
    const C = MTD.CFG;
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.sp = sprites;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);           // sharp on retina, capped for speed
    canvas.width = C.W * dpr; canvas.height = C.H * dpr; this.ctx.scale(dpr, dpr);
    this.input = new MTD.Input(canvas, () => this.onTap());
    this.best = 0; try { this.best = Number(localStorage.getItem(C.storageKey)) || 0; } catch (e) {}
    this.stars = Array.from({ length: 45 }, () => ({ x: Math.random() * C.W, y: Math.random() * C.H, r: .6 + Math.random() * 1.2, p: Math.random() * 6.28 }));
    this.state = 'ready'; this.t = 0; this.overT = 0;
    this.newGame();
  }

  // ---------- setup ----------
  /** Reset score, lives and wave. */
  newGame() {
    const C = MTD.CFG;
    this.score = 0; this.lives = C.player.lives; this.wave = 1;
    this.px = C.W / 2; this.input.x = C.W / 2;
    this.fireTimer = .3; this.invuln = 0; this.moving = false; this.particles = [];
    this.spawnWave();
  }

  /** Fill the screen with a fresh grid of beans. */
  spawnWave() {
    const C = MTD.CFG.beans;
    this.beans = [];
    for (let r = 0; r < C.rows; r++) for (let c = 0; c < C.cols; c++) this.beans.push({ c, r, alive: true });
    this.fx = C.sideMargin; this.fy = C.top + Math.min(this.wave - 1, 4) * 14; this.dir = 1;
    this.bullets = []; this.bombs = []; this.bombTimer = 1;
    this.banner = { text: 'Wave ' + this.wave, t: 1.5 };
    if (this.wave > 1) MTD.Sound.wave();
  }

  start() {
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;            // clamp so a tab switch doesn't cause a jump
      this.update(dt); this.draw(); requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  onTap() {
    MTD.Sound.unlock();
    if (this.state === 'ready' || (this.state === 'over' && this.overT > .8)) { this.newGame(); this.state = 'playing'; }
  }

  // ---------- helpers ----------
  beanRect(b) { const C = MTD.CFG.beans; return { x: this.fx + b.c * C.gapX, y: this.fy + b.r * C.gapY, w: C.w, h: C.h }; }
  static overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  /** Spray little particles (bean bits, vegetable splats). */
  burst(x, y, colors, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 40 + Math.random() * 160;
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: .5 + Math.random() * .4, max: .9, r: 1.5 + Math.random() * 2.5, color: colors[i % colors.length] });
    }
  }
  gameOver() {
    this.state = 'over'; this.overT = 0;
    if (this.score > this.best) { this.best = this.score; try { localStorage.setItem(MTD.CFG.storageKey, this.best); } catch (e) {} }
  }

  // ---------- update ----------
  update(dt) {
    this.t += dt;
    this.updateParticles(dt);
    if (this.state === 'over') this.overT += dt;
    this.canvas.style.cursor = this.state === 'playing' ? 'none' : 'pointer';
    if (this.state !== 'playing') return;

    this.input.update(dt);
    this.moving = Math.abs(this.input.x - this.px) > 1.5;                    // drives the leg animation
    this.px += (this.input.x - this.px) * Math.min(1, dt * 30);              // slight smoothing
    if (this.invuln > 0) this.invuln -= dt;
    if (this.banner.t > 0) this.banner.t -= dt;                              // beans wait while the wave banner shows

    this.autoFire(dt);
    if (this.banner.t <= 0) { this.moveBeans(dt); this.dropBombs(dt); }
    this.bullets.forEach(b => { b.y += b.vy * dt; b.rot += dt * 9; }); this.bullets = this.bullets.filter(b => b.y > -30);
    this.bombs.forEach(b => b.y += b.vy * dt);   this.bombs = this.bombs.filter(b => b.y < MTD.CFG.H + 30);
    this.collide();
  }

  /** Mod fires on her own (needed for touch screens, where there's no fire button). */
  autoFire(dt) {
    const P = MTD.CFG.player; this.fireTimer -= dt;
    if (this.fireTimer <= 0 && this.bullets.length < P.maxBullets && this.banner.t <= 0) {
      this.bullets.push({ x: this.px, y: P.y - P.h * P.scale / 2 + 8, vy: -P.bulletSpeed, kind: Math.floor(Math.random() * 4), rot: Math.random() * 6 });
      this.fireTimer = P.fireDelay; MTD.Sound.shoot();
    }
  }

  /** Slide the formation sideways; at an edge, drop down a row and reverse. Faster when fewer beans remain. */
  moveBeans(dt) {
    const B = MTD.CFG.beans, W = MTD.CFG.W, alive = this.beans.filter(b => b.alive);
    if (!alive.length) return;
    const speed = B.baseSpeed + (B.cols * B.rows - alive.length) * B.speedPerKill + (this.wave - 1) * B.speedPerWave;
    this.fx += this.dir * speed * dt;
    const minC = Math.min(...alive.map(b => b.c)), maxC = Math.max(...alive.map(b => b.c));
    const left = this.fx + minC * B.gapX, right = this.fx + maxC * B.gapX + B.w;
    if (this.dir > 0 && right > W - B.sideMargin) { this.fx -= right - (W - B.sideMargin); this.dir = -1; this.fy += B.stepDown; }
    else if (this.dir < 0 && left < B.sideMargin) { this.fx += B.sideMargin - left; this.dir = 1; this.fy += B.stepDown; }
    const lowest = Math.max(...alive.map(b => this.beanRect(b).y + B.h));
    if (lowest > B.failY) this.gameOver();                                   // the beans landed!
  }

  /** Beans fire back: a random column's lowest bean drops a coffee drip. */
  dropBombs(dt) {
    const K = MTD.CFG.bombs, B = MTD.CFG.beans; this.bombTimer -= dt;
    if (this.bombTimer > 0) return;
    this.bombTimer = Math.max(K.minDelay, K.baseDelay - this.wave * K.delayDropPerWave) * (.6 + Math.random() * .6);
    const alive = this.beans.filter(b => b.alive); if (!alive.length) return;
    const col = alive[Math.floor(Math.random() * alive.length)].c;
    const lowest = alive.filter(b => b.c === col).sort((a, b) => b.r - a.r)[0], r = this.beanRect(lowest);
    this.bombs.push({ x: r.x + r.w / 2, y: r.y + r.h, vy: K.speed + this.wave * K.speedPerWave });
  }

  collide() {
    const C = MTD.CFG, P = C.player, G = MTD.Game, rows = C.beans.rows;
    // Vegetables vs beans and vs coffee drips
    for (const bl of this.bullets) {
      const rect = { x: bl.x - 6, y: bl.y - 9, w: 12, h: 18 };
      const bean = this.beans.find(b => b.alive && G.overlap(rect, this.beanRect(b)));
      if (bean) {
        bean.alive = false; bl.dead = true; this.score += (rows - bean.r) * C.pointsPerRow;
        const r = this.beanRect(bean); this.burst(r.x + r.w / 2, r.y + r.h / 2, ['#7a3e1d', '#c9834e', '#8bc34a', '#ff8a1f'], 14); MTD.Sound.hit();
        continue;
      }
      const bomb = this.bombs.find(b => G.overlap(rect, { x: b.x - 8, y: b.y - 10, w: 16, h: 20 }));
      if (bomb) { bomb.dead = true; bl.dead = true; this.burst(bl.x, bl.y, ['#8bc34a', '#4a1d08'], 8); }
    }
    // Coffee drips vs the player (ignored briefly after a hit)
    const me = { x: this.px - P.hitW / 2, y: P.y - P.hitH / 2, w: P.hitW, h: P.hitH };
    for (const bm of this.bombs) {
      if (bm.dead || this.invuln > 0) continue;
      if (G.overlap({ x: bm.x - 7, y: bm.y - 9, w: 14, h: 18 }, me)) {
        bm.dead = true; this.lives--; this.invuln = P.invulnSeconds; MTD.Sound.hurt();
        this.burst(this.px, P.y, ['#ff4d7e', '#3a1450', '#ffb703'], 24);
        if (this.lives <= 0) { this.gameOver(); return; }
      }
    }
    this.bullets = this.bullets.filter(b => !b.dead); this.bombs = this.bombs.filter(b => !b.dead);
    if (this.beans.every(b => !b.alive)) { this.wave++; this.spawnWave(); }     // wave cleared -> next, faster
  }

  updateParticles(dt) {
    for (const p of this.particles) { p.life -= dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.particles = this.particles.filter(p => p.life > 0);
  }

  // ---------- drawing ----------
  text(str, x, y, size, color, align, weight) {
    const c = this.ctx; c.font = (weight || 700) + ' ' + size + 'px ' + MTD.CFG.FONT;
    c.textAlign = align || 'left'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(str, x, y);
  }

  draw() {
    const c = this.ctx, C = MTD.CFG, K = C.COLORS, S = MTD.Sprites;
    // Background: light warm gradient with faint coffee-coloured specks
    const g = c.createLinearGradient(0, 0, 0, C.H); g.addColorStop(0, K.bgTop); g.addColorStop(1, K.bgBottom);
    c.fillStyle = g; c.fillRect(0, 0, C.W, C.H);
    for (const s of this.stars) { c.globalAlpha = .12 + .1 * Math.sin(this.t * 1.5 + s.p); c.fillStyle = '#b07a4f'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.28); c.fill(); }
    c.globalAlpha = 1;

    // Beans (each wobbles a little, out of step with its neighbours)
    for (const b of this.beans) if (b.alive) {
      const r = this.beanRect(b); c.save(); c.translate(r.x + r.w / 2, r.y + r.h / 2); c.rotate(Math.sin(this.t * 4 + b.c * .8 + b.r) * .12);
      S.stamp(c, this.sp.bean, 0, 0); c.restore();
    }
    for (const b of this.bombs) S.stamp(c, this.sp.bomb, b.x, b.y, 1.2);
    for (const b of this.bullets) { c.save(); c.translate(b.x, b.y); c.rotate(b.rot); S.stamp(c, this.sp.veg[b.kind], 0, 0, 1.25); c.restore(); }
    for (const p of this.particles) { c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.28); c.fill(); }
    c.globalAlpha = 1;

    // The shooter (legs shuffle while moving; blinks while briefly invulnerable after a hit)
    if (this.state !== 'over' && !(this.invuln > 0 && Math.floor(this.t * 14) % 2)) {
      const frame = this.moving ? Math.floor(this.t * 12) % 2 : 0;
      S.stamp(c, this.sp.shooter[frame], this.px, C.player.y, C.player.scale);
    }

    this.drawHud();
    if (this.state === 'ready') this.drawPanel('Mod', 'the Defender', ['Steer with your mouse or finger.', 'Mod shoots tiny vegetables on her own.', 'Stop the coffee beans from landing!'], 'Tap to start');
    if (this.state === 'over') this.drawPanel('Game over', '$' + this.score, ['Best: $' + this.best], this.overT > .8 ? 'Tap to play again' : '');
    if (this.state === 'playing' && this.banner.t > 0) {
      c.globalAlpha = Math.min(1, this.banner.t * 2); this.text(this.banner.text, C.W / 2, 440, 52, K.accent, 'center'); c.globalAlpha = 1;
    }
  }

  drawHud() {
    const c = this.ctx, C = MTD.CFG, K = C.COLORS;
    this.text('$' + this.score, 22, 42, 32, K.text, 'left');
    this.text('Wave ' + this.wave, C.W - 22, 36, 18, K.text, 'right', 500);
    this.text('Best $' + this.best, C.W - 22, 58, 14, K.text, 'right', 500);
    for (let i = 0; i < C.player.lives; i++) MTD.Sprites.drawHeart(c, 34 + i * 34, C.H - 28, 24, i < this.lives ? K.heart : 'rgba(58,20,80,.15)');
  }

  /** Dimmed full-screen card used for the title and game-over screens. */
  drawPanel(big, medium, lines, button) {
    const c = this.ctx, C = MTD.CFG, K = C.COLORS, cx = C.W / 2;
    c.fillStyle = 'rgba(255,248,236,.84)'; c.fillRect(0, 0, C.W, C.H);
    c.shadowColor = 'rgba(255,183,3,.7)'; c.shadowBlur = 24;
    this.text(big, cx, 270, big.length > 5 ? 64 : 124, K.text, 'center');
    c.shadowBlur = 0;
    this.text(medium, cx, big.length > 5 ? 345 : 355, big.length > 5 ? 56 : 46, K.accent, 'center');
    lines.forEach((l, i) => this.text(l, cx, 460 + i * 34, 20, K.text, 'center', 500));
    if (button) {
      const pulse = 1 + Math.sin(this.t * 4) * .04;
      c.save(); c.translate(cx, 640); c.scale(pulse, pulse);
      c.fillStyle = K.text; MTD.Sprites.roundRectPath(c, -120, -30, 240, 60, 30); c.fill();
      this.text(button, 0, 2, 24, '#fff4e0', 'center'); c.restore();
    }
  }
};
