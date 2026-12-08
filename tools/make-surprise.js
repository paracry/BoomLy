#!/usr/bin/env node
// Builds surprise/index.html from index.html. Run it after editing index.html:
//   node tools/make-surprise.js
// The surprise page is the same app with:
//   - <base href="../"> so every file is loaded from the main folder
//   - link-preview tags that only say "surprise" (they never show what is inside a gift)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const swap = (re, to) => {
  if (!re.test(html)) throw new Error('make-surprise: pattern not found ' + re);
  html = html.replace(re, to);
};
swap(/<meta charset="UTF-8" \/>/, '<meta charset="UTF-8" />\n  <base href="../" />');
swap(/<title>[^<]*<\/title>/, '<title>Surprise 🎁</title>');
swap(/<meta name="description" content="[^"]*" \/>/, '<meta name="description" content="Someone made you a little surprise. Tap to open." />');
swap(/<meta property="og:title" content="[^"]*" \/>/, '<meta property="og:title" content="You\'ve got a surprise 🎁" />');
swap(/<meta property="og:description" content="[^"]*" \/>/, '<meta property="og:description" content="Someone made you something. Tap to open." />');
swap(/<meta name="twitter:title" content="[^"]*" \/>/, '<meta name="twitter:title" content="You\'ve got a surprise 🎁" />');
html = html.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- GENERATED from index.html by tools/make-surprise.js — edit index.html, then re-run the tool. -->');

fs.mkdirSync(path.join(ROOT, 'surprise'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'surprise', 'index.html'), html);
console.log('wrote surprise/index.html');
