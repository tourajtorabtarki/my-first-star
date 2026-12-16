// My First Star — language-pack tools (download / edit / import).
// Pure functions, no DOM: browser + Node tests. Custom pack = untrusted:
// validate shape, escape text, English fallback, safety strings only after
// second-person review (meta.safetyReviewed === true).
(function (global) {
  'use strict';
  var CODE_RE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
  function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
  function isStr(x) { return typeof x === 'string'; }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/&lt;(\/?)(code|b)&gt;/g, '<$1$2>');
  }
  var EX_FIELDS = ['name', 'tagline', 'audience', 'problem', 'demo', 'repo',
                   'license', 'run', 'limits'];
  function validatePack(input, reference) {
    var errors = [], missing = [];
    if (!isObj(input)) return { ok: false, errors: ['pack is not a JSON object'], missing: [], pack: null };
    var meta = input.meta;
    if (!isObj(meta)) errors.push('meta is missing');
    else {
      if (!isStr(meta.code) || !CODE_RE.test(meta.code)) errors.push('meta.code must look like "tr", "ar" or "pt-BR"');
      if (!isStr(meta.name) || !meta.name.trim()) errors.push('meta.name is missing');
      if (meta.dir !== 'rtl' && meta.dir !== 'ltr') errors.push('meta.dir must be "rtl" or "ltr"');
    }
    if (input.ui !== undefined && !isObj(input.ui)) errors.push('ui must be an object');
    var ui = isObj(input.ui) ? input.ui : {};
    Object.keys(reference.ui).forEach(function (k) {
      var val = ui[k];
      if (val === undefined || val === '') missing.push('ui.' + k);
      else if (!isStr(val)) errors.push('ui.' + k + ' must be a string');
    });
    if (input.examples === undefined) missing.push('examples');
    else if (!Array.isArray(input.examples)) errors.push('examples must be a list');
    else {
      if (input.examples.length < reference.examples.length) missing.push('examples (short)');
      input.examples.forEach(function (m, i) {
        if (!isObj(m)) { errors.push('examples[' + i + '] must be an object'); return; }
        EX_FIELDS.forEach(function (k) {
          if (m[k] !== undefined && !isStr(m[k])) errors.push('examples[' + i + '].' + k + ' must be a string');
        });
        if (m.topics !== undefined &&
            (!Array.isArray(m.topics) || m.topics.some(function (x) { return !isStr(x); })))
          errors.push('examples[' + i + '].topics must be a list of strings');
      });
    }
    if (input.safety !== undefined && !isObj(input.safety)) errors.push('safety must be an object');
    return { ok: errors.length === 0, errors: errors, missing: missing, pack: errors.length === 0 ? input : null };
  }
  function mergePack(custom, fallback) {
    function pick(val, ref) { return isStr(val) && val ? val : ref; }
    var ui = {};
    Object.keys(fallback.ui).forEach(function (k) { ui[k] = pick(isObj(custom.ui) ? custom.ui[k] : undefined, fallback.ui[k]); });
    var examples = fallback.examples.map(function (ref, i) {
      var m = Array.isArray(custom.examples) && isObj(custom.examples[i]) ? custom.examples[i] : {};
      var out = { id: ref.id, icon: pick(m.icon, ref.icon) };
      EX_FIELDS.forEach(function (k) { out[k] = pick(m[k], ref[k]); });
      out.topics = Array.isArray(m.topics) && m.topics.length ? m.topics.slice() : ref.topics.slice();
      return out;
    });
    var reviewed = isObj(custom.meta) && custom.meta.safetyReviewed === true;
    return {
      meta: { code: custom.meta.code, name: custom.meta.name, dir: custom.meta.dir,
              reviewed: custom.meta.reviewed === true, safetyReviewed: reviewed, custom: true },
      ui: ui, examples: examples,
      safety: reviewed && isObj(custom.safety)
        ? { spam: pick(custom.safety.spam, fallback.safety.spam),
            secrets: pick(custom.safety.secrets, fallback.safety.secrets),
            reviewNote: pick(custom.safety.reviewNote, fallback.safety.reviewNote) }
        : JSON.parse(JSON.stringify(fallback.safety))
    };
  }
  function blankTemplate(reference) {
    function blank(v) {
      if (Array.isArray(v)) return v.map(blank);
      if (isObj(v)) { var o = {}; Object.keys(v).forEach(function (k) { o[k] = blank(v[k]); }); return o; }
      return '';
    }
    var t = blank(reference);
    t.meta = { code: 'xx', name: 'Your language', dir: 'ltr', reviewed: false, safetyReviewed: false };
    t.examples = reference.examples.map(function (m, i) {
      var b = t.examples[i]; b.id = m.id; b.icon = m.icon; b.topics = m.topics.slice(); return b;
    });
    return t;
  }
  // Project file validation (user's own saved introduction project).
  function validateProject(input) {
    var errors = [];
    if (!isObj(input)) return { ok: false, errors: ['project is not a JSON object'], project: null };
    ['name', 'tagline'].forEach(function (k) {
      if (!isStr(input[k]) || !input[k].trim()) errors.push(k + ' is missing');
    });
    ['audience', 'problem', 'demo', 'repo', 'license', 'run', 'limits'].forEach(function (k) {
      if (input[k] !== undefined && !isStr(input[k])) errors.push(k + ' must be a string');
    });
    if (input.topics !== undefined && !isStr(input.topics) &&
        (!Array.isArray(input.topics) || input.topics.some(function (x) { return !isStr(x); })))
      errors.push('topics must be a string or a list of strings');
    return { ok: errors.length === 0, errors: errors, project: errors.length === 0 ? input : null };
  }
  var api = { validatePack: validatePack, mergePack: mergePack, blankTemplate: blankTemplate,
              escapeHtml: escapeHtml, validateProject: validateProject };
  global.TINA_PACK_TOOLS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
