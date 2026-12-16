// My First Star — honest introduction generator.
// Pure functions, no DOM: browser + Node tests. Templates come from the
// language pack (ui.tpl*), so generated text follows the chosen language.
(function (global) {
  'use strict';
  function isStr(x) { return typeof x === 'string'; }
  function clean(s) { return isStr(s) ? s.trim().replace(/\s+/g, ' ') : ''; }

  function fill(tpl, project) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) {
      var v = project ? project[k] : '';
      return isStr(v) ? v.trim() : m;
    }).replace(/\s+/g, ' ').trim();
  }

  // GitHub topics: lowercase letters/numbers/hyphens, start with a letter or
  // number, max 50 chars each, max 20 topics. Persian keywords cannot be
  // topics, so they are dropped honestly instead of mangled.
  function normalizeTopics(input) {
    var raw = Array.isArray(input) ? input : String(input || '').split(/[,\n]/);
    var seen = {}, out = [];
    raw.forEach(function (item) {
      var t = String(item || '').trim().toLowerCase()
        .replace(/[\s_]+/g, '-')
        .replace(/[^a-z0-9-]/g, '')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 50)
        .replace(/-+$/g, '');
      if (t && /^[a-z0-9]/.test(t) && !seen[t] && out.length < 20) {
        seen[t] = true; out.push(t);
      }
    });
    return out;
  }

  function titleIdeas(project, ui) {
    return [ui.tplTitle1, ui.tplTitle2, ui.tplTitle3]
      .map(function (tpl) { return fill(tpl, project); })
      .filter(Boolean);
  }

  // GitHub About description limit is 350 characters.
  function aboutText(project, ui) {
    var text = fill(ui.tplAbout, project);
    if (text.length > 350) text = text.slice(0, 347).trim() + '…';
    return text;
  }

  function readmeMarkdown(project, ui) {
    var lines = [];
    lines.push('# ' + clean(project.name));
    lines.push('');
    lines.push(clean(project.tagline));
    lines.push('');
    if (clean(project.audience)) { lines.push(fill(ui.tplReadmeFor, project)); lines.push(''); }
    if (clean(project.problem)) { lines.push(fill(ui.tplReadmeProblem, project)); lines.push(''); }
    lines.push(clean(project.demo) ? fill(ui.tplReadmeDemo, project) : ui.tplReadmeNoDemo);
    lines.push('');
    if (clean(project.run)) { lines.push(fill(ui.tplReadmeRun, project)); lines.push(''); }
    if (clean(project.limits)) { lines.push(fill(ui.tplReadmeLimits, project)); lines.push(''); }
    if (clean(project.license)) { lines.push(fill(ui.tplReadmeLicense, project)); lines.push(''); }
    lines.push(ui.tplReadmeStar);
    lines.push('');
    return lines.join('\n');
  }

  function shareTexts(project, ui) {
    return {
      short: fill(ui.tplShareShort, project),
      friend: fill(ui.tplShareFriend, project),
      community: fill(ui.tplShareCommunity, project)
    };
  }

  function introductionKit(project, ui) {
    var titles = titleIdeas(project, ui);
    var topics = normalizeTopics(project.topics);
    var share = shareTexts(project, ui);
    var parts = [];
    parts.push('# ' + ui.outTitle + ' — ' + clean(project.name));
    parts.push('');
    parts.push('## ' + ui.titlesTitle);
    titles.forEach(function (t) { parts.push('- ' + t); });
    parts.push('');
    parts.push('## ' + ui.aboutTitle);
    parts.push(aboutText(project, ui));
    parts.push('');
    parts.push('## ' + ui.topicsTitle);
    parts.push(topics.join(', '));
    parts.push('');
    parts.push('## ' + ui.readmeTitle);
    parts.push(readmeMarkdown(project, ui));
    parts.push('## ' + ui.shareTitle);
    parts.push('');
    parts.push('### ' + ui.shareShort);
    parts.push(share.short);
    parts.push('');
    parts.push('### ' + ui.shareFriend);
    parts.push(share.friend);
    parts.push('');
    parts.push('### ' + ui.shareCommunity);
    parts.push(share.community);
    parts.push('');
    return parts.join('\n');
  }

  var api = {
    fill: fill, normalizeTopics: normalizeTopics, titleIdeas: titleIdeas,
    aboutText: aboutText, readmeMarkdown: readmeMarkdown,
    shareTexts: shareTexts, introductionKit: introductionKit
  };
  global.TINA_STAR_GENERATOR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
