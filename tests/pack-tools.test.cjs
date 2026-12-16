// Node tests for locales/pack-tools.js — run: node tests/pack-tools.test.cjs
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../locales/pack-tools.js');
const en = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'locales', 'en.json'), 'utf8'));
const fa = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'locales', 'fa.json'), 'utf8'));
let n = 0;
function ok(cond, name) { assert(cond, name); n++; console.log('ok -', name); }

// 1. Built-in packs validate clean against English reference.
ok(T.validatePack(en, en).ok, 'en pack validates');
ok(T.validatePack(fa, en).ok, 'fa pack validates');
ok(T.validatePack(fa, en).missing.length === 0, 'fa pack has no missing keys');
ok(en.examples.length === 3 && fa.examples.length === 3, 'three real gift examples');

// 2. Partial custom pack: missing keys fall back to English.
const partial = { meta: { code: 'tr', name: 'Türkçe', dir: 'ltr', safetyReviewed: false },
                  ui: { title: 'İlk Yıldızım' } };
const v = T.validatePack(partial, en);
ok(v.ok && v.missing.length > 0, 'partial pack ok with missing reported');
const merged = T.mergePack(partial, en);
ok(merged.ui.title === 'İlk Yıldızım', 'custom title applied');
ok(merged.ui.makeBtn === en.ui.makeBtn, 'missing ui key stays English');
ok(merged.examples[0].name === en.examples[0].name, 'missing examples stay English');

// 3. Safety strings held in English until second-person review.
const sneaky = JSON.parse(JSON.stringify(partial));
sneaky.safety = { spam: 'translated without review', secrets: 'x', reviewNote: 'y' };
ok(T.mergePack(sneaky, en).safety.spam === en.safety.spam,
   'unreviewed safety strings stay English');
sneaky.meta.safetyReviewed = true;
ok(T.mergePack(sneaky, en).safety.spam === 'translated without review',
   'reviewed safety strings apply');

// 4. Bad packs rejected.
ok(!T.validatePack({ meta: { code: '!!', name: 'x', dir: 'up' } }, en).ok, 'bad meta rejected');
ok(!T.validatePack({ meta: { code: 'tr', name: 'x', dir: 'ltr' }, ui: { title: 5 } }, en).ok,
   'non-string ui rejected');
ok(!T.validatePack({ meta: { code: 'tr', name: 'x', dir: 'ltr' },
                     examples: [{ topics: 'github' }] }, en).ok,
   'non-list example topics rejected');
ok(!T.validatePack('nope', en).ok, 'non-object rejected');

// 5. Blank template shape + safetyReviewed false.
const tpl = T.blankTemplate(en);
ok(tpl.meta.safetyReviewed === false && tpl.ui.title === '', 'template blank + unreviewed');
ok(tpl.examples.length === en.examples.length && tpl.examples[0].id === en.examples[0].id,
   'template keeps example ids');
ok(JSON.stringify(tpl.examples[0].topics) === JSON.stringify(en.examples[0].topics),
   'template keeps topics (not translated)');

// 6. Project validation.
const project = { name: 'x', tagline: 'does y', topics: ['github'] };
ok(T.validateProject(project).ok, 'valid project accepted');
ok(T.validateProject({ name: 'x', tagline: 'y', topics: 'github, persian' }).ok,
   'string topics accepted');
ok(!T.validateProject({ name: 'x' }).ok, 'project without tagline rejected');
ok(!T.validateProject({ name: 'x', tagline: 'y', topics: [5] }).ok,
   'project with non-string topics rejected');
const example = JSON.parse(fs.readFileSync(
  path.join(__dirname, '..', 'examples', 'my-project.json'), 'utf8'));
ok(T.validateProject(example).ok, 'shipped example project validates');

// 7. Escaping: custom pack text cannot inject markup.
ok(T.escapeHtml('<script>alert(1)</script>') === '&lt;script&gt;alert(1)&lt;/script&gt;',
   'escapeHtml neutralizes script tags');

console.log('PASS: ' + n + ' pack/project tests');
