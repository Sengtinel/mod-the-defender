/* config.js — every tunable number lives here. Change values to rebalance the game.
   All sizes are in "game units" on a fixed 480 x 854 portrait stage; the canvas is scaled to fit any screen. */
window.MTD = window.MTD || {};

MTD.CFG = {
  W: 480, H: 854,
  COLORS: {
    bgTop: '#fffaf0', bgBottom: '#ffdcc2',        // light, warm background so dark coffee drips stand out
    text: '#3a1450',                              // deep plum for all text
    accent: '#d6336c', gold: '#ffb703', heart: '#ff4d7e', ink: '#1d0a28'
  },
  FONT: '"Fredoka", "Baloo 2", "Trebuchet MS", system-ui, sans-serif',

  player:  { w: 112, h: 120, hitW: 54, hitH: 100, y: 732, scale: 1.3,   // scale enlarges the shooter on screen
            
             fireDelay: 0.2,        // seconds between shots (was 0.4, so twice as fast)
             maxBullets: 7,         // enough shots in flight to sustain the faster rate
             bulletSpeed: 620, lives: 3, invulnSeconds: 1.6, keySpeed: 420, margin: 72 },

  beans:   { cols: 8, rows: 5, gapX: 52, gapY: 46, w: 34, h: 42, top: 110, sideMargin: 16,
             stepDown: 22, baseSpeed: 30,
             speedPerKill: 2.2,     // formation speeds up as beans disappear (like the original)
             speedPerWave: 6,
             failY: 622 },          // if any bean reaches this height, the game is over

  bombs:   { baseDelay: 1.3, minDelay: 0.4, delayDropPerWave: 0.08, speed: 230, speedPerWave: 12 },
  pointsPerRow: 10,                                            // top row is worth the most
  storageKey: 'mod-the-defender-best'
};
