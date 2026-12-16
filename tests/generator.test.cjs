// Node tests for generator.js — run: node tests/generator.test.cjs
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const G = require('../generator.js');
const en = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'locales', 'en.json'), 'utf8'));
const fa = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'locales', 'fa.json'), 'utf8'));
const project = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', 'examples', 'my-project.json'), 'utf8'));
let n = 0;
function ok(cond, name) { assert(cond, name); n++; console.log('ok -', name); }

// 1. Topics follow GitHub rules.
ok(JSON.stringify(G.normalizeTopics('GitHub, Beginners, github, آموزش, my app!, -x-')) ===
   JSON.stringify(['github', 'beginners', 'my-app', 'x']),
   'topics normalized, deduped, non-ASCII dropped honestly');
ok(G.normalizeTopics(Array.from({ length: 30 }, (_, i) => 't' + i)).length === 20,
   'topics capped at 20');
ok(G.normalizeTopics(['a'.repeat(80)])[0].length === 50, 'topic capped at 50 chars');
ok(JSON.stringify(G.normalizeTopics(project.topics)) === JSON.stringify(project.topics),
   'example topics already valid');

// 2. Titles and About in both languages.
ok(G.titleIdeas(project, fa.ui).length === 3, 'three Persian title ideas');
ok(G.titleIdeas(project, fa.ui)[0].includes(project.name), 'title carries the name');
const aboutFa = G.aboutText(project, fa.ui);
ok(aboutFa.includes(project.name) && aboutFa.length <= 350, 'Persian About within 350 chars');
const longProject = Object.assign({}, project, { tagline: 'x'.repeat(600) });
ok(G.aboutText(longProject, en.ui).length <= 350, 'long About truncated to 350');

// 3. README: honest demo handling.
const readmeFa = G.readmeMarkdown(project, fa.ui);
ok(readmeFa.startsWith('# ' + project.name), 'README starts with the name');
ok(readmeFa.includes(fa.ui.tplReadmeNoDemo), 'no demo is stated honestly in Persian');
ok(readmeFa.includes(project.limits), 'honest limit is in the README');
ok(readmeFa.includes('MIT'), 'license is in the README');
const withDemo = Object.assign({}, project, { demo: 'https://example.com/demo' });
ok(G.readmeMarkdown(withDemo, en.ui).includes('https://example.com/demo'),
   'real demo link appears in English README');

// 4. Share texts carry name and repo, ask honestly.
const shareFa = G.shareTexts(project, fa.ui);
ok(shareFa.short.includes(project.repo), 'short share carries the repo link');
ok(shareFa.friend.includes(project.name), 'friend message carries the name');
ok(shareFa.community.includes(project.problem), 'community post names the problem');
const shareEn = G.shareTexts(en.examples[0], en.ui);
ok(shareEn.community.includes('more than a star'), 'English share asks for opinion over star');

// 5. Whole kit assembles every section.
const kit = G.introductionKit(project, fa.ui);
[fa.ui.titlesTitle, fa.ui.aboutTitle, fa.ui.topicsTitle, fa.ui.readmeTitle,
 fa.ui.shareTitle, fa.ui.shareShort, fa.ui.shareFriend, fa.ui.shareCommunity]
  .forEach((h) => ok(kit.includes(h), 'kit has section: ' + h));

// 6. Fill leaves unknown placeholders visible instead of inventing values.
ok(G.fill('{name} {unknown}', project).includes('{unknown}'),
   'unknown placeholder stays visible');

console.log('PASS: ' + n + ' generator tests');
