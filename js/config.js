// App-wide settings and wording. Safe to tweak; nothing else needs to change.
'use strict';

const CONFIG = {
  appName: 'BoomLy',
  siteUrl: 'https://paracry.github.io/BoomLy/',   // used for link previews (WhatsApp etc.)
  startFlower: 'lilies',      // flower shown when someone opens the page without a link
  density: 750000,            // point budget per bouquet (quality vs. speed)
  build: {                    // how a bouquet assembles itself when you pick a flower
    growSec: 1.1,             // how long each piece takes to bloom
    gapSec: 0.10,             // pause between one piece starting and the next
    foldSec: 0.45,            // how long the old bouquet takes to fold away
    minPiece: 15000,          // builder never sends pieces smaller than this (points)
    maxPiece: 100000          // ...or bigger than this
  },
  limits: { to: 24, msg: 140, note: 140, from: 24 },  // max characters on the card
  photo: { width: 1800, height: 3200 },               // saved photo size (9:16)
  vibrateOnOpen: [18, 40, 26],                        // Android only; [] to turn off

  // ---- wording (kept here so it can be changed without touching the code) ----
  text: {
    createTitle: 'BoomLy \u2014 make a bouquet \uD83D\uDC90',
    surpriseTitle: 'Surprise \uD83C\uDF81',
    shareTitle: 'A little surprise \uD83C\uDF81',
    shareText: (from) => (from ? `\uD83C\uDF81 ${from} made you a little surprise \u2014 tap to open` : '\uD83C\uDF81 Someone made you a little surprise \u2014 tap to open'),
    trustLine: 'A gift page \u00B7 no login, no payment',
    tapToOpen: 'tap to open',
    receiverHintNote: 'There\u2019s a note on the back of the card \u2014 spin the bouquet \u21BB',
    receiverHint: 'Drag to spin it around \u2022 pinch to zoom',
    brokenTitle: 'This link looks incomplete',
    brokenText: 'Part of it may have been cut off while copying. Ask the sender to share it again.',
    welcomeTitle: 'Welcome to BoomLy',
    welcomeText: 'Make a 3D bouquet, write a card, and send it as a surprise link.',
    // first-visit tips: each one waits for its `done` action (doing a later one first skips ahead)
    tips: [
      { target: 'flower-pill', text: 'Browse flowers with \u2039 \u203A', done: ['flower', 'closed:sheet-flower'] },
      { target: 'color-pill', text: 'Change their colour with \u2039 \u203A', done: 'colour' },
      { target: 'btn-wrap', text: 'Pick the wrapping paper here', done: 'closed:sheet-wrap' },
      { target: 'btn-card', text: 'Write your card here', done: 'closed:sheet-card' },
      { target: 'btn-send', text: 'All set? Send it as a surprise \uD83C\uDF81', done: 'send' }
    ]
  }
};
