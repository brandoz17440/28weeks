/* Search for the guide. No network and no AI: it matches words, sections and codes in the guide's own text. */
"use strict";
var Search = (function () {
  /* Act abbreviations used in the guide, with the full name. */
  var ACTS = [
    ["AWA", "Animal Welfare Act 2002"], ["BA", "Bail Act 1982"], ["CC", "Criminal Code"], ["CCSA", "Children and Community Services Act 2004"],
    ["CIA", "Criminal Investigation Act 2006"], ["CIIPA", "Criminal Investigation (Identifying People) Act 2002"], ["CPA", "Community Protection (Offender Reporting) Act 2004"],
    ["EPA", "Environmental Protection Act 1986"], ["FA", "Firearms Act 2024"], ["GRA", "Government Railways Act 1904"], ["GVA", "Graffiti Vandalism Act 2016"],
    ["HRSO Act", "High Risk Serious Offenders Act 2020"], ["LCA", "Liquor Control Act 1988"], ["LCR", "Liquor Control Regulations 1989"], ["MDA", "Misuse of Drugs Act 1981"],
    ["MDR", "Misuse of Drugs Regulations 1982"], ["MHA", "Mental Health Act 2014"], ["MPA", "Medicines and Poisons Act 2014"], ["MPR", "Medicines and Poisons Regulations 2016"],
    ["PCA", "Protective Custody Act 2000"], ["RBO Act", "Retail Barring Orders Act 2026"], ["RBO Regs", "Retail Barring Orders Regulations 2026"], ["ROA", "Restraining Orders Act 1997"], ["RT (Admin) Act", "Road Traffic (Administration) Act 2008"], ["RT (AtD) Act", "Road Traffic (Authorisation to Drive) Act 2008"],
    ["RT (Vehicles) Act", "Road Traffic (Vehicles) Act 2012"], ["RTA", "Road Traffic Act 1974"], ["RTC", "Road Traffic Code 2000"], ["SA", "Sentencing Act 1995"], ["SAA", "Sentence Administration Act 2003"],
    ["TOPCA", "Tobacco and Other Products Control Act 2006"], ["WA", "Weapons Act 1999 (after a section number)"], ["YOA", "Young Offenders Act 1994"]
  ];
  /* What officers type -> what the guide says. */
  var SAME = {
    "dv": "family violence", "domestic violence": "family violence", "domestic": "family violence|domestic", "fdv": "family violence", "fv": "family violence|fv",
    "vro": "vro|violence restraining order", "fvro": "fvro|family violence restraining order", "mro": "misconduct restraining order", "dvo": "restraining order", "po": "police order", "rbo": "rbo|retail barring", "retail barring": "retail barring", "shop ban": "retail barring", "shop barring": "retail barring",
    "natd": "no authority to drive", "no mdl": "no authority to drive", "unlicensed driver": "no authority to drive|driving while unlicensed", "mdl": "mdl|driver's licen|drivers licen", "disqualified": "disqualif", "suspended": "suspen",
    "drink driving": "dui|excess 0|breath", "drunk driving": "dui|excess 0|breath", "dui": "dui|under the influence", "rbt": "breath test", "breatho": "breath test", "0.05": "0.05|excess 05", "0.08": "0.08|excess 08",
    "drug driving": "illicit drug|drug impaired", "burnout": "hoon|reckless", "burnouts": "hoon|reckless", "hooning": "hoon", "evade": "evad|escape pursuit", "pursuit": "pursuit",
    "phone": "mobile phone", "seatbelt": "seatbelt|seat belt", "scooter": "electric rideable", "e-scooter": "electric rideable", "escooter": "electric rideable", "ebike": "electric rideable", "e-bike": "electric rideable", "erd": "electric rideable|erd",
    "rego": "vehicle licen|unlicensed vehicle|number plate", "yellow sticker": "defect notice", "work order": "defect notice", "defect": "defect", "impound": "impound|seiz",
    "gun": "firearm", "guns": "firearm", "rifle": "firearm", "ammo": "ammunition", "silencer": "silencer|prohibited accessor", "knife": "knife|edged weapon", "taser": "electric shock", "machete": "edged weapon|machete",
    "break in": "burglary", "home invasion": "burglary", "shoplifting": "steal", "theft": "steal|theft", "stolen car": "stealing|conveyance", "car theft": "stealing|conveyance", "vandalism": "damage|graffiti", "glassing": "wound|bodily harm",
    "spit": "public officer|assault", "strangle": "strangulation|suffocation", "choke": "strangulation|suffocation", "choking": "strangulation|suffocation", "rape": "sexual penetration", "revenge porn": "intimate image", "nudes": "intimate image", "cem": "child exploitation",
    "abh": "bodily harm", "gbh": "gbh|grievous bodily harm", "aobh": "bodily harm", "obstruct": "obstruct|hinder", "resist": "resist|obstruct", "public nuisance": "disorderly", "disorderly": "disorderly", "swearing": "disorderly",
    "vape": "vape|vaping", "vapes": "vape|vaping", "smokes": "tobacco|cigarette", "chop chop": "illicit tobacco", "nangs": "nitrous oxide", "weed": "cannabis", "marijuana": "cannabis", "meth": "methylamphetamine", "ice": "methylamphetamine", "ecstasy": "mdma",
    "pipe": "paraphernalia", "bong": "paraphernalia", "cir": "cannabis intervention|cir", "script": "prescription", "scripts": "prescription", "needle": "syringe|needle",
    "kid": "child|juvenile", "kids": "child|juvenile", "juvenile": "juvenile|child", "teenager": "juvenile", "lawyer": "lawyer|legal", "swab": "swab|identifying particular", "dna": "dna|identifying particular", "fingerprints": "fingerprint|identifying particular", "prints": "fingerprint|identifying particular",
    "warrant": "warrant", "search warrant": "search warrant", "strip search": "strip search", "pat down": "basic search|frisk", "frisk": "frisk|basic search", "crime scene": "protected forensic area", "pfa": "protected forensic area",
    "mental health": "mental health|mental illness", "form 1a": "form 1a|referral", "bail": "bail", "train": "railway", "trains": "railway", "party": "gathering|noisy part", "noise": "noise|noisy", "dog": "animal", "dogs": "animal", "tag": "graffiti", "tagging": "graffiti",
    "fake id": "false evidence|acceptable form of id", "loud party": "noisy part", "child in car": "child unsupervised in vehicle", "kid in car": "child unsupervised in vehicle", "handcuff": "use of force", "handcuffs": "use of force", "cuffs": "use of force",
    "moveon": "move on order", "move-on": "move on order", "crash": "crash|incident|accident", "hit and run": "fail to stop", "licence plate": "number plate|plate", "plates": "plate"
  };
  var STOP = { the: 1, a: 1, an: 1, of: 1, to: 1, "for": 1, and: 1, or: 1, "in": 1, on: 1, is: 1, "do": 1, i: 1, can: 1, my: 1, at: 1, by: 1, what: 1, how: 1, when: 1, "with": 1, act: 1 };
  var idx = [], vocab = {};
  function norm(s) { return s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }
  function strip(h) { return h.replace(/<br\s*\/?>/g, " ").replace(/<\/(p|li|td|th|h4|tr|ul)>/g, " $&").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").replace(/ ([,.;:)])/g, "$1").trim(); }
  function build(entries, chapters) {
    idx = entries.map(function (e, i) {
      var x = strip(e.h);
      (e.t + " " + e.t + " " + x).toLowerCase().split(/[^a-z]+/).forEach(function (w) { if (w.length > 3) vocab[w] = (vocab[w] || 0) + 1; });
      return { i: i, log: /change-log/.test(e.id), o: !!e.o, t: norm(e.t), g: norm((e.g || "") + " " + chapters[e.c].t), r: norm(e.r || ""), x: norm(x), raw: x };
    });
  }
  function at(hay, needle, from) {               /* match at the start of a word */
    var k = hay.indexOf(needle, from || 0);
    while (k > 0 && /[a-z0-9]/.test(hay[k - 1]) && /[a-z0-9]/.test(needle[0]) && !(/\d/.test(needle[0]) && /(^|[^a-z0-9])[sr]$/.test(hay.slice(Math.max(0, k - 2), k)))) k = hay.indexOf(needle, k + 1);
    return k;
  }
  function whole(hay, w) { var k = at(hay, w); while (k > -1 && /[a-z0-9]/.test(hay[k + w.length] || "")) k = at(hay, w, k + 1); return k; }
  function dist(a, b, max) {                      /* edit distance, stops early */
    var p = [], c, i, j, lo; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; lo = i; for (j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], (p.pp || p)[j - 2] + 1); if (c[j] < lo) lo = c[j]; } if (lo > max) return 99; c.pp = p; p = c; }
    return p[b.length];
  }
  function near(w) {                              /* closest word in the guide for a misspelling */
    if (w.length < 5 || vocab[w] || SAME[w]) return w; var max = w.length > 6 ? 2 : 1, best = w, bs = 1e9;
    Object.keys(vocab).forEach(function (v) { if (Math.abs(v.length - w.length) > max || v[0] !== w[0]) return; var d = dist(w, v, max); if (d <= max && d * 1000 - vocab[v] < bs) { bs = d * 1000 - vocab[v]; best = v; } });
    return best;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function act(s) {
    s = norm(s).replace(/[.,]/g, "").trim(); if (!s) return "";
    for (var i = 0; i < ACTS.length; i++) {
      var ab = ACTS[i][0].toLowerCase(), full = ACTS[i][1].toLowerCase();
      if (s === ab || s === full || s === full.replace(/ \d{4}.*$/, "") || s.replace(/[()]/g, "") === ab.replace(/[()]/g, "")) return ab;
    }
    return null;
  }
  function tidy(q) {                              /* "$36000" -> "$36,000", "s128CIA" -> "s128 CIA" */
    q = norm(q).replace(/\$(\d{4,})(?![\d,])/g, function (m, n) { return "$" + n.replace(/\B(?=(\d{3})+$)/g, ","); });
    return q.replace(/^((?:s|r)?\.? ?\d+[a-z]*?)([a-z]{2,5})$/, function (m, n, a) { var k = new RegExp("(^|[^a-z0-9])[sr]?" + m.replace(/^[sr]?\.? ?/, "") + "(?![a-z0-9])"); return act(a) && !idx.some(function (d) { return k.test(d.x) || k.test(d.r); }) ? n + " " + a : m; });
  }
  function section(q) {                           /* "s68 CIA", "s.68 CIA", "section 128(3)", "r265", "378 cc" */
    var m = /^(?:(ss?|sec|section|sections|r|reg|regulation)\.?\s*)(\d+[a-z]{0,5})((?:\s?\([0-9a-z]+\))*)(.*)$/.exec(q), a;
    if (m) { a = act(m[4].replace(/^[\s,]*(?:of the|of)?\s*/, "").replace(/^(?:[+&,]|to|and|or)[^a-z]*(?:\([0-9a-z]+\)|\d+[a-z]*)*\s*/, "")); return { k: /^r/.test(m[1]) ? "r" : "s", n: m[2], p: m[3].replace(/\s/g, ""), a: a || "" }; }
    m = /^(\d+[a-z]{0,5})((?:\([0-9a-z]+\))*)\s+(.+)$/.exec(q);
    if (m && (a = act(m[3]))) return { k: "", n: m[1], p: m[2], a: a };
    return null;
  }
  function bySection(s) {
    var n = esc(s.n), a = s.a, out = [], k = s.k === "r" ? "r(?:eg)?\\.? ?" : s.k === "s" ? "s\\.? ?" : "[sr]\\.? ?";
    var inRef = new RegExp("(^|[^0-9a-z.])" + n + "(?![0-9a-z])"), cite = new RegExp("(^|[^a-z])" + k + n + "(?![0-9a-z])", "g");
    idx.forEach(function (d) {
      if (d.log) return; var sc = 0, p = -1, m;
      if (inRef.test(d.r.replace(/\b[sr]\.?(?=\d)/g, " ")) && (!a || d.r.indexOf(a) > -1) && !(s.k === "r" && !/\br\.?\d/.test(d.r))) { sc += 100; if (s.p && d.r.replace(/ /g, "").indexOf(s.n + s.p) > -1) sc += 40; }
      cite.lastIndex = 0;
      while ((m = cite.exec(d.x))) {
        var tail = d.x.slice(m.index, m.index + 64);
        if (a && !(at(tail, a) > -1)) continue;
        if (p < 0) p = m.index + m[1].length; sc += sc < 100 ? 8 : 1;
        if (s.p && tail.replace(/ /g, "").indexOf(s.n + s.p) > -1) { sc += 10; p = m.index + m[1].length; }
      }
      if (sc) out.push({ i: d.i, s: sc, p: p, w: [s.n] });
    });
    return out;
  }
  function terms(q) {
    var T = [], left = " " + q + " ";
    Object.keys(SAME).filter(function (k) { return /[ -]/.test(k); }).sort(function (a, b) { return b.length - a.length; }).forEach(function (k) {
      if (left.indexOf(" " + k + " ") > -1) { left = left.replace(" " + k + " ", " "); T.push([k].concat(SAME[k].split("|"))); }
    });
    left.split(/[\s,;]+/).forEach(function (w) {
      w = w.replace(/^["'(]+|["')?!.]+$/g, ""); if (!w || STOP[w]) return;
      var alt = [w]; if (SAME[w]) alt = alt.concat(SAME[w].split("|"));
      if (w.length > 4 && /[^s]s$/.test(w)) alt.push(w.slice(0, -1));
      if (w.length > 6 && /ing$/.test(w)) alt.push(w.slice(0, -3));
      T.push(alt);
    });
    return T;
  }
  function run(q) {
    q = tidy(q); var r = go(q), f; if (r.list.length && !r.loose || r.sec) return r;
    f = norm(q).split(" ").map(function (w) { return /^[a-z]+$/.test(w) && !STOP[w] && !idx.some(function (d) { return at(d.x, w) > -1 || at(d.t, w) > -1; }) ? near(w) : w; }).join(" ");
    if (f !== norm(q)) { var n = go(f); if (n.list.length) { n.fixed = f; return n; } }
    return r;
  }
  function go(q) {
    if (!q) return { list: [], loose: false, words: [] };
    var s = section(q), out, loose = false, T;
    if (s) { out = bySection(s); if (!out.length && s.a) { out = bySection({ k: s.k, n: s.n, p: s.p, a: "" }); } return { list: sort(out), loose: false, words: [s.n + s.p, s.n], sec: s }; }
    T = terms(q); if (!T.length) return { list: [], loose: false, words: [] };
    function pass(all) {
      var r = [];
      idx.forEach(function (d) {
        if (d.log) return; var tot = 0, hit = 0, pos = -1, w = [];
        T.forEach(function (alt) {
          var best = 0, bp = -1, bw = "";
          alt.forEach(function (a, n) {
            var f = n ? .82 : 1, v = 0, look = !n && SAME[a] ? whole : at, k = look(d.t, a), p;
            if (k === 0) v = d.t.length - a.length < 5 ? 95 : 70; else if (k > 0) v = 48;
            if (k > -1 && !/[a-z0-9]/.test(d.t[k + a.length] || "")) v += 14;
            if (d.r && look(d.r, a) > -1) v += 14;
            if (look(d.g, a) > -1) v += 12;
            p = look(d.x, a); if (p > -1) { v += 8; var c = 0, z = p; while (c < 6 && (z = at(d.x, a, z + 1)) > -1) c++; v += c * 1.5; }
            v *= f; if (v > best) { best = v; bp = p; bw = a; }
          });
          if (best) { hit++; tot += best; w.push(bw); if (bp > -1 && (pos < 0 || bp < pos)) pos = bp; }
        });
        if (!hit || (all && hit < T.length)) return;
        if (d.t === q) tot += 120; else if (at(d.t, q) > -1) tot += 40; if (T.length > 1) { var e = at(d.x, q); if (e > -1) { tot += 22; pos = e; } }
        if (d.o) tot += 6; tot -= Math.min(d.t.length / 9, 6);
        r.push({ i: d.i, s: tot * (hit / T.length), p: pos, w: w });
      });
      return r;
    }
    out = pass(true); if (!out.length && T.length > 1) { out = pass(false); loose = out.length > 0; }
    var words = []; T.forEach(function (a) { words = words.concat(a); });
    return { list: sort(out), loose: loose, words: words };
  }
  function sort(l) { return l.sort(function (a, b) { return b.s - a.s || a.i - b.i; }); }
  function html(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function rx(words) { var w = words.filter(Boolean).map(function (x) { return esc(x).replace(/'/g, "['’]"); }).sort(function (a, b) { return b.length - a.length; }); return w.length ? new RegExp("(^|[^A-Za-z0-9])((?:[sr](?=\\d))?(?:" + w.join("|") + "))", "gi") : null; }
  function mark(s, words) { var r = rx(words); s = html(s); return r ? s.replace(r, "$1<mark>$2</mark>") : s; }
  function snip(hit) {
    var raw = idx[hit.i].raw, p = hit.p; if (p < 0) return raw.slice(0, 120) + (raw.length > 120 ? "…" : "");
    var a = Math.max(0, p - 42); if (a) { a = raw.indexOf(" ", a) + 1; if (a > p) a = p; }
    return (a ? "…" : "") + raw.slice(a, a + 150) + (a + 150 < raw.length ? "…" : "");
  }
  return { build: build, run: run, mark: mark, snip: snip, rx: rx, strip: strip, html: html, norm: norm, ACTS: ACTS, text: function (i) { return idx[i].raw; } };
})();
if (typeof module !== "undefined") module.exports = Search;
