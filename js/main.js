/* main.js — start-up: load the head photo, build the sprites, launch the game. */
(async function () {
  const head = await MTD.Sprites.loadImage('assets/head.png');   // null if missing: the shooter still works, just without a photo
  const sprites = MTD.Sprites.build(head);
  new MTD.Game(document.getElementById('game'), sprites).start();
})();
