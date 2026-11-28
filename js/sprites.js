/* sprites.js — draws every picture in the game with code (only the head photo is a real image).
   Each sprite is painted ONCE onto a hidden canvas, then stamped many times per frame: fast, even on phones. */
(function () {
  const C = MTD.CFG;

  /** Make a hidden canvas. `scale` renders it at higher resolution so it stays sharp when stamped. */
  function makeCanvas(w, h, scale) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * scale); canvas.height = Math.ceil(h * scale);
    const ctx = canvas.getContext('2d'); ctx.scale(scale, scale);
    return { canvas, ctx, w, h };
  }

  /** Path for a rounded rectangle (manual version, works in every browser). */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);         ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** A coffee bean: glossy brown oval with the classic S-shaped crease. */
  function makeBean() {
    const { w, h } = C.beans, s = makeCanvas(w, h, 3), x = s.ctx;
    const g = x.createRadialGradient(w * .38, h * .3, 2, w / 2, h / 2, h * .55);
    g.addColorStop(0, '#c9834e'); g.addColorStop(.6, '#7a3e1d'); g.addColorStop(1, '#3a1a09');
    x.fillStyle = g; x.beginPath(); x.ellipse(w / 2, h / 2, w / 2 - 1, h / 2 - 1, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#220f05'; x.lineWidth = 3.2; x.lineCap = 'round';          // the crease
    x.beginPath(); x.moveTo(w / 2, 5); x.bezierCurveTo(w / 2 + 10, h * .33, w / 2 - 10, h * .66, w / 2, h - 5); x.stroke();
    x.fillStyle = 'rgba(255,225,190,.35)';                                      // shine
    x.beginPath(); x.ellipse(w * .32, h * .25, 4, 7, -.4, 0, Math.PI * 2); x.fill();
    return s;
  }

  /** The coffee drip the beans fire: dark, outlined and highlighted so it reads clearly on the light background. */
  function makeBomb() {
    const pad = 4, s = makeCanvas(14 + pad * 2, 28 + pad * 2, 3), x = s.ctx;
    x.translate(pad, pad);
    x.beginPath(); x.moveTo(7, 0); x.bezierCurveTo(9, 8, 14, 13, 14, 19);
    x.arc(7, 19, 7, 0, Math.PI); x.bezierCurveTo(0, 13, 5, 8, 7, 0); x.closePath();
    x.fillStyle = '#4a1d08'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#1f0a02'; x.stroke();
    x.fillStyle = 'rgba(255,220,180,.55)'; x.beginPath(); x.ellipse(4.6, 19, 1.6, 3.2, .2, 0, Math.PI * 2); x.fill();
    return s;
  }

  /** Four tiny vegetables, drawn on an 18 x 26 canvas: carrot, pea, broccoli, tomato. */
  function makeVeg() {
    const make = fn => { const s = makeCanvas(18, 26, 3); fn(s.ctx); return s; };
    const dot = (x, cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); };
    return [
      make(x => {                                                     // carrot
        x.fillStyle = '#3e9b3a';
        [[6, 4, -.5], [9, 3, 0], [12, 4, .5]].forEach(l => { x.beginPath(); x.ellipse(l[0], l[1], 1.8, 4, l[2], 0, Math.PI * 2); x.fill(); });
        x.fillStyle = '#ff8a1f'; x.beginPath(); x.moveTo(4.5, 7); x.quadraticCurveTo(9, 4.5, 13.5, 7);
        x.lineTo(10, 24.5); x.quadraticCurveTo(9, 26, 8, 24.5); x.closePath(); x.fill();
        x.strokeStyle = '#d96a00'; x.lineWidth = 1; x.beginPath(); x.moveTo(6.5, 10); x.lineTo(9, 10); x.moveTo(9.5, 15); x.lineTo(11.8, 15); x.stroke();
      }),
      make(x => { dot(x, 9, 13, 7, '#4caf50'); dot(x, 9, 13, 7, 'rgba(0,0,0,0)'); dot(x, 7, 10.5, 2.2, 'rgba(255,255,255,.45)'); }),   // pea
      make(x => {                                                     // broccoli
        x.fillStyle = '#9ccc65'; roundRectPath(x, 7, 15, 4, 10, 1.5); x.fill();
        dot(x, 5.5, 11, 5, '#2e8b46'); dot(x, 12.5, 11, 5, '#2e8b46'); dot(x, 9, 6.5, 5.5, '#37a050');
        dot(x, 7.5, 5, 1.6, 'rgba(255,255,255,.35)');
      }),
      make(x => {                                                     // tomato
        dot(x, 9, 15, 7.5, '#e53935'); dot(x, 6.5, 12.5, 2, 'rgba(255,255,255,.4)');
        x.fillStyle = '#2e7d32'; x.beginPath(); x.moveTo(9, 8); x.lineTo(5.5, 6.5); x.lineTo(8, 9.2); x.lineTo(9, 5); x.lineTo(10, 9.2); x.lineTo(12.5, 6.5); x.closePath(); x.fill();
      })
    ];
  }

  /** The shooter: the friend's head with six ant legs and a cannon sticking out the top.
      `head` is the cut-out photo (may be null); `phase` (0/1) shifts the legs for a little walking animation. */
  function makeShooter(head, phase) {
    const P = C.player, w = P.w, h = P.h, mx = w / 2, s = makeCanvas(w, h, 2), x = s.ctx;
    const HW = 50, HH = 72, HX = mx - HW / 2, HY = 34;                  // where the head sits inside the sprite
    const LEG = '#2b0f3f';

    // 1) Legs: three per side, each [body joint, knee, foot]. Mirrored for the right side.
    const legs = [[[36, 54], [14, 48], [6, 26]], [[33, 78], [12, 80], [3, 90]], [[38, 100], [20, 104], [12, 113]]];
    const trace = pts => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
    x.lineCap = 'round'; x.lineJoin = 'round';
    [0, 1].forEach(side => legs.forEach((leg, i) => {
      const sh = ((i + side) % 2 === phase) ? 3 : -3;                     // alternate legs step in opposite directions
      const pts = leg.map((p, j) => [side ? w - p[0] : p[0], p[1] + (j ? sh * (j === 2 ? 1 : .5) : 0)]);
      trace(pts); x.strokeStyle = LEG; x.lineWidth = 6.5; x.stroke();      // dark outline
      trace(pts); x.strokeStyle = '#6a3a8c'; x.lineWidth = 3.6; x.stroke(); // body of the leg
      trace(pts); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; x.stroke();
      x.fillStyle = LEG; x.beginPath(); x.arc(pts[2][0], pts[2][1], 3.6, 0, Math.PI * 2); x.fill();   // foot
    }));

    // 2) Cannon: a short barrel protruding from the top of the head, with a dark muzzle opening.
    const g = x.createLinearGradient(mx - 8, 0, mx + 8, 0);
    g.addColorStop(0, '#6a3a8c'); g.addColorStop(.45, '#a47bc7'); g.addColorStop(1, '#5a2d7a');
    x.fillStyle = g; x.strokeStyle = LEG; x.lineWidth = 2;
    roundRectPath(x, mx - 8, 10, 16, 36, 4); x.fill(); x.stroke();
    x.fillStyle = '#4a2268'; roundRectPath(x, mx - 11, 3, 22, 12, 4); x.fill(); x.stroke();
    x.fillStyle = '#12061b'; x.beginPath(); x.ellipse(mx, 5.5, 6.5, 2.3, 0, 0, Math.PI * 2); x.fill();

    // 3) Head: a plum "sticker" outline (the photo's silhouette stamped around it) so it matches the legs, then the photo.
    if (head) {
      const sil = makeCanvas(HW, HH, 3); sil.ctx.drawImage(head, 0, 0, HW, HH);
      sil.ctx.globalCompositeOperation = 'source-in'; sil.ctx.fillStyle = LEG; sil.ctx.fillRect(0, 0, HW, HH);
      for (let a = 0; a < 16; a++) x.drawImage(sil.canvas, HX + Math.cos(a * Math.PI / 8) * 2.4, HY + Math.sin(a * Math.PI / 8) * 2.4, HW, HH);
      x.drawImage(head, HX, HY, HW, HH);
    } else {                                                            // fallback if the photo is missing
      x.fillStyle = '#e8b896'; x.strokeStyle = LEG; x.lineWidth = 2.4;
      x.beginPath(); x.ellipse(mx, HY + HH / 2, HW / 2, HH / 2, 0, 0, Math.PI * 2); x.fill(); x.stroke();
    }
    return s;
  }

  /** A heart. Used for lives. */
  function drawHeart(ctx, cx, cy, size, fill) {
    const s = size / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy + s * .9);
    ctx.bezierCurveTo(cx - s * 1.9, cy - s * .2, cx - s * .9, cy - s * 1.3, cx, cy - s * .45);
    ctx.bezierCurveTo(cx + s * .9, cy - s * 1.3, cx + s * 1.9, cy - s * .2, cx, cy + s * .9);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  MTD.Sprites = {
    roundRectPath, drawHeart,
    loadImage(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); },
    build(head) {
      return { bean: makeBean(), bomb: makeBomb(), veg: makeVeg(), shooter: [makeShooter(head, 0), makeShooter(head, 1)] };
    },
    /** Stamp a sprite centred on (x, y), optionally enlarged by `k`. */
    stamp(ctx, s, x, y, k) { k = k || 1; ctx.drawImage(s.canvas, x - s.w * k / 2, y - s.h * k / 2, s.w * k, s.h * k); }
  };
})();
