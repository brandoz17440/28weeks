/* The question engine shared by Drink & drug driving, Young offenders and CIR & ODIR.
   A tool gives four things: next(x) the next question, ask(k, x) its wording, out(x) the outcome, and a title for the restart.
   {x} is a section reference. Answers live in memory only and go when the app closes. */
"use strict";
var FLOW = (function () {
  /* a reading as thousandths, so 0.085 is 85. Null when it is not clear what the officer means. */
  function reading(t) {
    t = String(t == null ? "" : t).trim().replace(",", "."); var m;
    if (/^0?(\.0+)?$/.test(t) && t) return 0;
    if ((m = /^0?\.(\d{2,3})$/.exec(t))) { var n = +(m[1] + "0").slice(0, 3); return n <= 600 ? n : null; }
    if (/^[0-5]\d\d$/.test(t)) return +t;
    return null;
  }
  function show(n) { return "0." + ("00" + n).slice(-3); }
  function liner(H, R) { return function (t) { return H(t).replace(/(\d) (g|PU)\b/g, "$1\u00a0$2").replace(/\{([^}]+)\}/g, function (m, r) { return R(r) ? '<em class="r">' + r + "</em>" : "<b>" + r + "</b>"; }); }; }
  function ul(a, line) { return a && a.length ? "<ul>" + a.map(function (t) { return "<li>" + line(t) + "</li>"; }).join("") + "</ul>" : ""; }
  /* links go to guide entries, or to another tool by its page name */
  var TOOL = { drive: "No Authority to Drive tool", ride: "E-scooters & e-bikes tool", drink: "Drink & drug driving tool", young: "Young offenders tool", cir: "CIR & ODIR check", youngsch: "Schedule 1 and 2 offences", drugs: "Drug lookup", drinkguide: "Drink & drug driving quick guide" };
  function links(l, H, T) { l = (l || []).filter(Boolean); return l.length ? '<p class="lk">' + l.map(function (e) { return '<a href="#' + e + '">' + H(TOOL[e] || T(e)) + "</a>"; }).join("") + "</p>" : ""; }
  /* rows: [what, detail, value, tone]. Tone: ct red, ok green, blank blue */
  function rows(a, H, line) { return '<ul class="fl">' + a.map(function (y) { return "<li><span>" + H(y[0]) + (y[1] ? "<small>" + line(y[1]) + "</small>" : "") + "</span><b" + (y[3] ? ' class="' + y[3] + '"' : "") + ">" + H(y[2]) + "</b></li>"; }).join("") + "</ul>"; }
  function card(c, H, I, T, line) { return '<div class="' + (c.c || "nx stp") + '"><h2>' + (c.i ? I[c.i] : "") + H(c.h) + "</h2>" + (c.yn ? '<b class="yn">' + H(c.yn) + "</b>" : "") + (c.p ? "<p>" + line(c.p) + "</p>" : "") + (c.f ? rows(c.f, H, line) : "") + ul(c.u, line) + links(c.l, H, T) + "</div>"; }
  function picks(a, w, H) {
    var g = "", n = 0, t = w.toLowerCase().replace(/[^a-z0-9.() ]/g, " ").split(/\s+/).filter(Boolean), h = "";
    a.forEach(function (o) {
      var hay = (o.t + " " + (o.s || "") + " " + (o.a || "") + " " + (o.g || "")).toLowerCase(); if (!t.every(function (x) { return hay.indexOf(x) > -1; })) return;
      if (o.g !== g) { if (n) h += "</ul>"; g = o.g; h += (g ? '<h2 class="sec">' + H(g) + "</h2>" : "") + '<ul class="rows pk">'; } else if (!n) h += '<ul class="rows pk">'; n++;
      h += "<li>" + (o.id ? '<button type="button" data-fl="' + o.id + '">' : "<div>") + "<b>" + H(o.t) + "</b>" + (o.s ? '<span class="rf">' + H(o.s) + "</span>" : "") + (o.n ? '<small class="tags"><i class="tg ' + (o.c || "b") + '">' + H(o.n) + "</i></small>" : "") + (o.id ? "</button>" : "</div>") + "</li>";
    });
    return n ? h + "</ul>" : '<p class="empty">Nothing matches. Try another word or the section number.</p>';
  }
  function make(def) {
    var s = {}, done = [], pick = {}, w = "", bad = false;
    function at() { return def.next(s); }
    function set(v) { var k = at(); s[k] = v; done.push(k); pick = {}; w = ""; bad = false; }
    function chosen(k) {
      var a = def.ask(k, s), v = s[k];
      if (a.type === "read") return v ? show(v) : "0.000";
      if (a.type === "ticks") { var h = a.opts.filter(function (o) { return v[o[0]]; }).map(function (o) { return o[1]; }); return h.length ? h.join(", ") : "None of these"; }
      if (a.type === "pick") { var p = a.list().filter(function (o) { return o.id === v; })[0]; if (p) return p.t + (p.s ? " (" + p.s + ")" : ""); }
      return a.opts.filter(function (o) { return o[0] === v; })[0][1];
    }
    function label() { var n = Object.keys(pick).filter(function (k) { return pick[k]; }).length; return n ? "Continue with " + n + " ticked" : "None of these apply"; }
    function buttons(a, H, I) { return '<div class="opts">' + a.map(function (o) { return '<button type="button" data-fl="' + o[0] + '"><span>' + H(o[1]) + "</span>" + (o[2] ? "<small>" + H(o[2]) + "</small>" : "") + I.next + "</button>"; }).join("") + "</div>"; }
    function page(H, I, T, R) {
      var line = liner(H, R), k = at(), h = "", path = done.length ? '<ol class="path">' + done.map(function (d) { return "<li>" + I.ok + '<button type="button" data-flback="' + d + '"><small>' + H(def.ask(d, s).q) + "</small>" + H(chosen(d)) + "</button></li>"; }).join("") + "</ol>" : "";
      if (k) {
        var a = def.ask(k, s); h = path + '<p class="ask"><small>Question ' + (done.length + 1) + "</small>" + H(a.q) + "</p>" + (a.hint ? '<p class="hint">' + line(a.hint) + "</p>" : "");
        if (a.type === "ticks") return h + '<p>Tick all that apply.</p><ul class="tick big">' + a.opts.map(function (t) { return '<li><label><input type="checkbox" data-flt="' + t[0] + '"' + (pick[t[0]] ? " checked" : "") + "><span><b>" + H(t[1]) + "</b>" + (t[2] ? "<small>" + H(t[2]) + "</small>" : "") + "</span></label></li>"; }).join("") + '</ul><div class="acts"><button type="button" class="btn go wide" id="flgo">' + label() + "</button></div>";
        if (a.type === "read") return h + '<form class="flt rdg" id="flform"><input id="flr" type="text" inputmode="decimal" autocomplete="off" placeholder="0.000" aria-label="Reading" value="' + H(w).replace(/"/g, "&quot;") + '"><button class="btn go" type="submit">Next</button></form>' + (bad ? '<p class="err" role="alert">Type the reading with a decimal point, like 0.085.</p>' : "") + (a.zero ? buttons([["zero", a.zero]], H, I) : "");
        if (a.type === "pick") return h + buttons(a.opts, H, I) + '<div class="flt"><input id="flw" type="search" placeholder="' + H(a.ph) + '" aria-label="' + H(a.ph) + '" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + H(w).replace(/"/g, "&quot;") + '"></div><div id="fll">' + picks(a.list(), w, H) + "</div>";
        return h + buttons(a.opts, H, I);
      }
      var o = def.out(s);
      h = '<div class="card"><div class="hd out"><h2>' + H(o.hd[0]) + "</h2><b>" + H(o.hd[1]) + "</b><p>" + line(o.hd[2]) + "</p></div>" + o.cards.filter(Boolean).map(function (c) { return card(c, H, I, T, line); }).join("") + "</div>";
      return h + '<h2 class="sec">Your answers</h2><p>Tap an answer to change it.</p>' + path + '<div class="acts">' + (def.more ? '<a class="btn" href="#' + def.more[0] + '">' + H(def.more[1]) + "</a>" : "") + '<button type="button" class="btn go" id="flnew">Start again</button></div>';
    }
    return {
      page: page, next: def.next, ask: def.ask, out: def.out, state: function () { return s; },
      answer: function (v) { var a = def.ask(at(), s); set(a.type === "read" ? 0 : v); },
      read: function (t) { var n = reading(t); w = t; bad = n === null; if (!bad) set(n); return !bad; },
      typed: function (t) { w = t; }, filter: function (t, H) { w = t; return picks(def.ask(at(), s).list(), t, H); },
      tick: function (k, on) { pick[k] = on; return label(); }, go: function () { var o = {}; Object.keys(pick).forEach(function (k) { if (pick[k]) o[k] = true; }); set(o); },
      back: function (k) { var i = done.indexOf(k), a = def.ask(k, s), v = s[k]; done.slice(i).forEach(function (d) { delete s[d]; }); done = done.slice(0, i); bad = false; pick = a.type === "ticks" ? v : {}; w = a.type === "read" && v ? show(v) : ""; },
      reset: function () { s = {}; done = []; pick = {}; w = ""; bad = false; }
    };
  }
  return { make: make, reading: reading, show: show, liner: liner, card: card, rows: rows, links: links, picks: picks, TOOL: TOOL };
})();
if (typeof module !== "undefined") module.exports = FLOW;
