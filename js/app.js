/* 28 Weeks Of Legislation: views, saved entries and the tools. Guide text lives in data/guide.json. FV Workflow rules and the 1-9's live in js/fv.js, e-scooters and e-bikes in js/ride.js, drink and drug driving in js/drink.js, young offenders in js/young.js, CIR & ODIR in js/divert.js. The last three share js/flow.js. */
"use strict";
(function () {
  var BUILD = "2027-01-02a";
  var $ = function (s, r) { return (r || document).querySelector(s); }, view = $("#view"), q = $("#q"), G, E, C, BY = {}, words = null, query = "", fwd = false, move = "", pos = {}, cur = "", ticks = {}, steps = [];
  var H = Search.html;
  var S = { saved: [], recent: [] };
  try { var o = JSON.parse(localStorage.getItem("28w") || "{}"); if (o && typeof o === "object") { S = o; S.saved = S.saved || []; S.recent = S.recent || []; } } catch (e) {}
  function keep() { try { localStorage.setItem("28w", JSON.stringify(S)); } catch (e) {} }
  var I = {
    say: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5zM16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11"/></svg>',
    drive: '<svg viewBox="0 0 24 24"><path d="M3 13l2-6a2 2 0 012-1.5h10A2 2 0 0119 7l2 6v5h-3v-2H6v2H3zM3 13h18M7 13v.01M17 13v.01"/></svg>',
    off: '<svg viewBox="0 0 24 24"><path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z"/></svg>',
    drug: '<svg viewBox="0 0 24 24"><rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-40 12 12)"/><path d="M9.4 9.1l5.2 6"/></svg>',
    save: '<svg viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4.5L6 20z"/></svg>', copy: '<svg viewBox="0 0 24 24"><path d="M9 8h11v12H9zM5 16H4V4h11v1"/></svg>', flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4h13l-3 4.5 3 4.5H5"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 2.7v5.6c0 4.6-3.1 7.9-7.5 9.7-4.4-1.8-7.5-5.1-7.5-9.7V5.7zM8.8 12l2.3 2.3 4.2-4.4"/></svg>',
    ride: '<svg viewBox="0 0 24 24"><circle cx="5" cy="18" r="2.2"/><circle cx="18.8" cy="18" r="2.2"/><path d="M7.2 18h6.3c0-2.8 1.9-4.9 4.6-5.2M12.6 5h3.6l2.2 10.8"/></svg>',
    drink: '<svg viewBox="0 0 24 24"><path d="M7 3h10l-.9 7.2a4.13 4.13 0 01-8.2 0zM7.6 8h8.8M12 14v6.5M8 20.5h8"/></svg>',
    young: '<svg viewBox="0 0 24 24"><circle cx="8" cy="6" r="2.8"/><path d="M3 20v-4.5a5 5 0 018.3-3.7"/><circle cx="16.5" cy="11.5" r="2.3"/><path d="M12.3 20v-1.2a4.2 4.2 0 018.4 0V20"/></svg>',
    crash: '<svg viewBox="0 0 24 24"><path d="M3.2 18H1.8v-5l2.3-1.2 2.4-4.9h6.3l3 4.9 1.7 1.2v5h-1.3M7.9 18h3.7M9.4 6.9v4.9M4.1 11.8h11.7M18 7.6l1.4-3.4M19.8 11l3-1.6M20.2 14.6l2.8.8"/><circle cx="5.6" cy="18" r="2.3"/><circle cx="13.9" cy="18" r="2.3"/></svg>',
    warrant: '<svg viewBox="0 0 24 24"><path d="M9 4.5H6.5A1.5 1.5 0 005 6v13.5A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H15M9 3h6v3.5H9zM8.6 12.2l1.3 1.3 2.4-2.6M8.6 17l1.3 1.3 2.4-2.6M14.6 12.5h1.4M14.6 17.2h1.4"/></svg>',
    people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.3"/><path d="M3 19.5c0-3.4 2.6-5.6 6-5.6s6 2.2 6 5.6M16 5.2a3.2 3.2 0 010 5.9M17.6 14.4c2.1.7 3.4 2.5 3.4 5.1"/></svg>',
    fine: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5"/></svg>', cuffs: '<svg viewBox="0 0 24 24"><path d="M8 13V6.4a1.5 1.5 0 013 0V11 4.5a1.5 1.5 0 013 0V11 6a1.5 1.5 0 013 0v8.6c0 3.7-2.2 6.1-5.6 6.1-2.7 0-4.1-1.2-5.3-3.4l-2.2-4c-.8-1.6 1.3-2.7 2.3-1.3L8 14.2"/></svg>',
    note: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/></svg>', speak: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11h-8.5L7 20v-4H4zM8 9h8M8 12.3h5"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'
  };
  I.crime = I.off; I.road = I.drive;
  /* each chapter's subject: sets its colour and icon */
  var FAM = ["power", "power", "power", "power", "power", "power", "power", "crime", "crime", "crime", "crime", "drug", "drug", "drug", "drug", "crime", "crime", "crime", "people", "people", "power", "people", "road", "road", "road"];
  function badge(f, i) { return '<span class="bd" data-f="' + f + '">' + (i || I[f]) + "</span>"; }

  /* ---------- small builders ---------- */
  function row(e, small, extra) { return '<li><a class="row" href="#' + e.id + '" data-f="' + FAM[e.c] + '"><b>' + H(e.t) + "</b>" + (e.r ? '<span class="rf">' + H(e.r) + "</span>" : "") + (small ? "<small>" + small + "</small>" : "") + (extra || "") + "</a></li>"; }
  function head(t, p, i) { return '<div class="ph' + (i ? " ico" : "") + '">' + (i ? '<span class="bd">' + i + "</span>" : "") + "<h1>" + t + "</h1>" + (p ? "<p>" + p + "</p>" : "") + "</div>"; }
  function where(e) { return H(C[e.c].t) + (e.g && e.g !== C[e.c].t ? ", " + H(e.g) : ""); }
  function penShort(e) { if (!e.o || !e.o.p) return ""; var d = document.createElement("div"); d.innerHTML = e.o.p; var n = d.querySelectorAll("li"), t = Search.strip((n.length ? n[0] : d).innerHTML).replace(/ - s[\d.()a-zA-Z, &]+$/, ""); if (t.length > 96) t = t.slice(0, 92).replace(/\s\S*$/, "") + "…"; return t + (n.length > 1 ? " (+" + (n.length - 1) + " more)" : ""); }
  function toast(t, btn, fn) { var x = $("#toast"); x.innerHTML = "<span>" + H(t) + "</span>"; if (btn) { var b = document.createElement("button"); b.type = "button"; b.textContent = btn; b.onclick = fn; x.appendChild(b); } x.hidden = false; clearTimeout(toast.t); if (!btn) toast.t = setTimeout(function () { x.hidden = true; }, 2400); }
  function copy(t, done) {
    function old() { var a = document.createElement("textarea"); a.value = t; a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} a.remove(); toast(ok ? done : "Copy failed. Press and hold the text to copy it."); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast(done); }, old); else old();
  }
  function go(h) { fwd = true; if (location.hash.slice(1) === h) { fwd = false; show(); } else location.hash = h; }

  /* ---------- pages ---------- */
  var P = {};
  /* the buttons on Home: page, colour, icon, name, and a note if it is not ready */
  var HOME = [["Powers", [["rights", "power", "say", "Rights and requirements"], ["warrant", "power", "warrant", "Search warrant"]]],
    ["Road", [["drive", "road", "drive", "No Authority to Drive"], ["drink", "road", "drink", "Drink &amp; drug driving"], ["ride", "road", "ride", 'E-scooters &amp; <span class="nw">e-bikes</span>'], ["crash", "road", "crash", "Crashes", "Coming soon"]]],
    ["People", [["fv", "people", "people", 'FV Workflow &amp; <span class="nw">1-9’s</span>'], ["young", "people", "young", "Young offenders"]]],
    ["Offences and drugs", [["offences", "crime", "off", "Offences"], ["drugs", "drug", "drug", "Drugs, CIR &amp; ODIR"]]]];
  P.home = function () {
    var h = HOME.map(function (g) { return '<h2 class="sec hg">' + g[0] + '</h2><div class="tools">' + g[1].map(function (x) { return '<a href="#' + x[0] + '" data-f="' + x[1] + '"' + (x[4] ? ' class="soon"' : "") + '><span class="bd">' + I[x[2]] + "</span><span>" + x[3] + (x[4] ? "<small>" + x[4] + "</small>" : "") + "</span></a>"; }).join("") + "</div>"; }).join("");
    var sv = S.saved.filter(function (i) { return BY[i]; }), rc = S.recent.filter(function (i) { return BY[i]; }).slice(0, 4);
    if (sv.length) h += '<h2 class="sec">Saved</h2><ul class="rows">' + sv.slice(0, 4).map(function (i) { return row(BY[i]); }).join("") + "</ul>";
    if (rc.length) h += '<div class="sh"><h2 class="sec">Recent</h2><button type="button" class="clr" data-do="forget" aria-label="Clear recent">Clear</button></div><ul class="rows">' + rc.map(function (i) { return row(BY[i]); }).join("") + "</ul>";
    h += '<h2 class="sec" data-f="power">Quick guide</h2><ul class="rows">' + E.filter(function (e) { return e.c === 0 && (!e.g || /power of arrest|CIA (non-)?serious|non-serious/i.test(e.t)); }).map(function (e) { return row(e); }).join("") + '<li><a class="row" href="#' + C[0].id + '"><b>All quick guide entries</b></a></li></ul>';
    return h + '<p class="foot">Version ' + G.version + ', law checked to 28 December 2026. <a href="#about" id="abl">' + H(ABT.link) + "</a></p>";
  };
  P.chapters = function () {
    return head("Chapters") + [["power", "Powers and procedure"], ["crime", "Crime"], ["drug", "Drugs, liquor and tobacco"], ["people", "People"], ["road", "Road"]].map(function (g) { return '<h2 class="sec ci" data-f="' + g[0] + '">' + badge(g[0]) + g[1] + '</h2><ul class="rows">' + C.map(function (c, i) { return FAM[i] !== g[0] ? "" : '<li><a class="row" href="#' + c.id + '" data-f="' + FAM[i] + '"><b>' + H(c.t) + '</b><span class="rf">' + E.filter(function (e) { return e.c === i; }).length + "</span></a></li>"; }).join("") + "</ul>"; }).join("");
  };
  function chapter(i) {
    var g = null, open = false, h = head(H(C[i].t), C[i].src ? "Checked against: " + H(C[i].src) : "", I[FAM[i]]);
    E.forEach(function (e) { if (e.c !== i) return; if ((e.g || "") !== g) { g = e.g || ""; if (open) h += "</ul>"; if (g) h += '<h2 class="sec">' + H(g) + "</h2>"; h += '<ul class="rows">'; open = true; } h += row(e); });
    return h + "</ul>";
  }
  function card(e) {
    var o = e.o, h = '<div class="card">';
    if (o.p) h += '<div class="pe"><h2>' + I.off + "Penalty</h2>" + o.p + (o.l ? "<p>" + o.l.map(function (l) { return '<a href="#' + l + '">' + H(BY[l].t) + "</a>"; }).join("<br>") + "</p>" : "") + "</div>";
    if (o.i) h += '<div class="in"><h2>' + I.fine + "Infringement</h2>" + (o.i.length > 1 ? "<ul>" + o.i.map(function (x) { return "<li>" + H(x) + "</li>"; }).join("") + "</ul>" : "<p>" + H(o.i[0]) + "</p>") + "</div>";
    return h + '<div class="' + (o.s === "serious" || o.s === "some" ? "is" : "") + '"><h2>' + I.cuffs + "Arrest</h2><p>" + o.a + "</p></div></div>";
  }
  function entry(e) {
    var i = E.indexOf(e), a = E[i - 1], b = E[i + 1], on = S.saved.indexOf(e.id) > -1, body = e.o && e.o.b != null ? e.o.b : e.h;
    S.recent = [e.id].concat(S.recent.filter(function (x) { return x !== e.id; })).slice(0, 12); keep();
    function pn(x, l) { return x && x.c === e.c ? '<a href="#' + x.id + '"><small>' + l + "</small>" + H(x.t) + "</a>" : "<span></span>"; }
    return '<div class="top2"><p class="crumb"><a href="#' + C[e.c].id + '">' + badge(FAM[e.c]) + H(C[e.c].t) + '</a></p><button type="button" class="bm" data-do="save" aria-pressed="' + on + '" aria-label="Save">' + I.save + '</button></div><h1 class="et">' + H(e.t) + "</h1>" + (e.r || e.g ? '<p class="sub2">' + (e.r ? '<span class="er">' + H(e.r) + "</span>" : "") + (e.g ? "<span>" + H(e.g) + "</span>" : "") + "</p>" : "") +
      (/^ss-(electric-rideable|impounding-motorcycles)/.test(e.id) ? rideRow() : toolFor(e)) + (e.o ? card(e) : "") + '<div class="doc" id="doc">' + body + '</div><div class="acts end"><button type="button" class="btn" data-do="copy">' + I.copy + 'Copy entry</button><button type="button" class="btn" data-do="flag">' + I.flag + 'Report an error</button></div><div class="pn2">' + pn(a, "Previous") + pn(b, "Next") + "</div>";
  }
  P.saved = function () {
    var sv = S.saved.filter(function (i) { return BY[i]; }), rc = S.recent.filter(function (i) { return BY[i]; });
    return head("Saved") + (sv.length ? '<ul class="rows">' + sv.map(function (i) { return row(BY[i], where(BY[i])); }).join("") + "</ul>" : '<p class="empty big">' + I.save + 'Tap the bookmark at the top of an entry to keep it here. Saved entries stay on this phone.</p>') +
      (rc.length ? '<h2 class="sec">Recent</h2><ul class="rows">' + rc.map(function (i) { return row(BY[i], where(BY[i])); }).join("") + '</ul><p class="foot"><button class="btn" data-do="forget">Clear recent</button></p>' : "");
  };

  /* offences */
  var F = { k: "all", c: "", w: "", o: {} };
  P.offences = function () {
    var cs = []; E.forEach(function (e) { if (e.o && cs.indexOf(e.c) < 0) cs.push(e.c); });
    return head("Offences", "Penalty, arrest and infringement for each offence.", I.off) + '<div class="seg" role="group" aria-label="Show">' + [["all", "All"], ["s", "Serious"], ["i", "Infringement"]].map(function (x) { return '<button type="button" data-k="' + x[0] + '" aria-pressed="' + (F.k === x[0]) + '">' + x[1] + "</button>"; }).join("") + '</div><div class="flt"><select id="fc" aria-label="Chapter"><option value="">All chapters</option>' + cs.map(function (c) { return '<option value="' + c + '"' + (String(c) === F.c ? " selected" : "") + ">" + H(C[c].t) + "</option>"; }).join("") + '</select><input id="fw" type="search" placeholder="Offence name" aria-label="Offence name" value="' + H(F.w).replace(/"/g, "&quot;") + '"></div><div id="ol">' + offs() + "</div>";
  };
  function inf(e) { return (e.o.i && !/^No infringement/.test(e.o.i[0])) || e.o.inP || (e.o.l && e.o.l.some(function (l) { return /infringement|zero-bac/.test(l); })); }
  function tags(e) { var h = (e.o.s === "serious" ? '<i class="tg r">Serious offence</i>' : e.o.s === "some" ? '<i class="tg rl">Serious at 5 years or more</i>' : "") + (inf(e) ? '<i class="tg b">Infringement</i>' : ""); return h && '<small class="tags">' + h + "</small>"; }
  function offs() {
    var g = -1, n = 0, h = "", w = Search.norm(F.w), cn = {};
    E.forEach(function (e) {
      if (!e.o || (F.c !== "" && String(e.c) !== F.c) || (F.k === "s" && e.o.s !== "serious" && e.o.s !== "some") || (F.k === "i" && !inf(e)) || (w && Search.norm(e.t + " " + e.r).indexOf(w) < 0)) return;
      if (e.c !== g) { if (g > -1) h += "</ul></details>"; g = e.c; cn[g] = 0; h += '<details class="fo" data-c="' + g + '" data-f="' + FAM[g] + '"' + (w || F.c !== "" || F.o[g] ? " open" : "") + '><summary><b>' + H(C[g].t) + '</b><span class="rf">@' + g + '@</span></summary><ul class="rows">'; } n++; cn[g]++;
      h += row(e, penShort(e) ? '<span class="pn">' + H(penShort(e)) + "</span>" : "", tags(e));
    });
    return n ? (h + "</ul></details>").replace(/@(\d+)@/g, function (m, c) { return cn[c]; }) : '<p class="empty">No offence matches. Clear the name or choose All.</p>';
  }

  document.addEventListener("toggle", function (ev) { var d = ev.target; if (d.dataset && d.dataset.c && !F.w && F.c === "") F.o[d.dataset.c] = d.open; }, true);

  /* rights and requirements */
  var SAY = [
    ["Arrest", ["ss-caution", "ss-s-137-s-138-cia-rights", "ss-waiving-right-to-communicate-with-family-or-frie"]],
    ["Person accompanying police", ["ss-person-accompanying-police"]],
    ["Search of a person", ["ss-rules-for-searching-s-70-rights", "ss-additional-rules-for-strip-searches"]],
    ["Entry to a place", ["ss-occupiers-rights-before-entering-a-place", "ss-informed-consent"]],
    ["Breath test requirements", ["ss-initial-requirement", "ss-requirement-to-leave-the-vehicle-and-wait", "ss-requirement-and-demonstration-to-do-the-prelimin", "ss-requirement-to-accompany-3", "ss-requirement-following-traffic-crash"]],
    ["Orders", ["ss-oral-order-example", "ss-when-serving-a-police-order"]]
  ];
  P.rights = function () {
    return head("Rights and requirements", "Large text to read from, word for word from the guide.", I.say) + SAY.map(function (g) { return '<h2 class="sec">' + g[0] + '</h2><ul class="rows">' + g[1].map(function (i) { return '<li><a class="row" href="#say-' + i + '"><b>' + H(BY[i].t) + "</b>" + (BY[i].r ? '<span class="rf">' + H(BY[i].r) + "</span>" : "") + "</a></li>"; }).join("") + "</ul>"; }).join("");
  };
  function say(e) {
    var d = document.createElement("div"), h = "", n = 0; d.innerHTML = e.h;
    var only = e.id === "ss-caution";                      /* the caution alone; the rest is one tap away */
    Array.prototype.forEach.call(d.children, function (x, k) {
      if (only && k) return;
      if (x.tagName === "UL") h += '<ul class="tick">' + Array.prototype.map.call(x.children, function (li) { var id = e.id + n++; return '<li><label><input type="checkbox" data-t="' + id + '"' + (ticks[id] ? " checked" : "") + "><span>" + li.innerHTML + "</span></label></li>"; }).join("") + "</ul>";
      else h += /^[“"]/.test(x.textContent.trim()) ? "<blockquote>" + x.innerHTML + "</blockquote>" : "<p>" + x.innerHTML + "</p>";
    });
    return '<p class="crumb"><a href="#rights">' + badge("power", I.say) + 'Rights and requirements</a></p><h1 class="et">' + H(e.t) + "</h1>" + (e.r ? '<p class="er">' + H(e.r) + "</p>" : "") + (n > 1 ? '<div class="prog" id="prog"><span></span><i></i></div>' : "") + '<div class="say">' + h + '</div><div class="acts">' + (n ? '<button class="btn" data-do="untick">Clear ticks</button>' : "") + '<a class="btn" href="#' + e.id + '">Open full entry</a></div>';
  }

  function prog() { var p = $("#prog"); if (!p) return; var a = document.querySelectorAll("[data-t]"), n = 0; a.forEach(function (x) { if (x.checked) n++; }); p.style.setProperty("--n", n / a.length); p.classList.toggle("all", n === a.length); p.firstChild.textContent = n === a.length ? "All " + n + " ticked" : n + " of " + a.length + " ticked"; }

  /* No Authority to Drive: questions lead to one row of the field guide */
  var D = {
    start: ["What licence does the driver hold?", [["None, and never held one", "never"], ["WA licence, current", "wa"], ["WA licence, not valid", "inv", "Disqualified, suspended, cancelled, refused or expired"], ["Learner’s permit", "learn"], ["Interstate licence", "inter"], ["Overseas licence", "over"], ["Extraordinary licence", "ext"]]],
    never: ["Is the driver also disqualified, or refused a licence?", [["No", "=never0"], ["Disqualified (not fines suspension)", "=never1"], ["Applied for a licence and refused", "=disq6"]]],
    wa: ["What did the driver do?", [["Drove a class the licence does not cover", "=cond0"], ["Breached a Schedule 7 condition", "=cond1"], ["Breached another licence condition", "=cond2"], ["Drove between midnight and 5 am on red P plates", "=novice0"], ["Carried more than 1 passenger on red P plates", "=novice1"], ["Did not display P plates", "=other4"], ["Breached condition I (alcohol interlock)", "=disq7"]]],
    inv: ["Why is the licence not valid?", [["Disqualified", "=disq0", "By a court, or by a police disqualification notice"], ["Fines suspension", "=disq1"], ["Demerit point suspension", "=disq2"], ["Suspended by the CEO of DoT", "=disq3", "Includes medical conditions"], ["Cancelled", "=disq4"], ["Cancelled, disqualification over, not renewed", "=disq5"], ["Applied for a licence and refused", "=disq6"], ["Alcohol offender with no authority to drive", "=disq7"], ["Expired", "=other0"]]],
    learn: ["What did the learner do?", [["Drove without an instructor", "=novice3"], ["Drove with the instructor in the wrong seat", "=novice4"], ["Drove over 100 km/h", "=novice2"], ["Breached another permit condition", "=novice5"], ["Did not display L plates", "=other5"]]],
    inter: ["Is the interstate licence current?", [["Yes, current", "inter2"], ["No, expired", "=never4"]]],
    inter2: ["Has the driver usually lived in WA for more than 3 months?", [["Yes", "=never2"], ["No", "carry"]]],
    over: ["Is the overseas licence current?", [["Yes, current", "over2"], ["No, expired", "=never4"]]],
    over2: ["Does the driver hold a permanent visa, and have they usually lived in WA for more than 3 months since it was granted?", [["Yes", "=never3"], ["No", "carry"]]],
    carry: ["Did the driver carry the licence and produce it when directed?", [["No", "=other6"], ["Yes", "!"]]],
    ext: ["What did the driver do?", [["Drove outside the set time, purpose, locality or roads", "=other1"], ["Drove a vehicle the licence does not authorise", "=other2"], ["Breached another condition", "=other3"]]]
  };
  P.drive = function () {
    var at = "start", h = head("No Authority to Drive", "Answer the questions to reach the field guide outcome.", I.drive), done = "";
    steps.forEach(function (n, k) { var s = D[at], a = s[1][n]; done += "<li>" + I.ok + '<button type="button" data-step="' + k + '"><small>' + H(s[0]) + "</small>" + H(a[0]) + "</button></li>"; at = a[1]; });
    if (done) h += '<ol class="path">' + done + "</ol>";
    if (at === "!") return h + '<p class="ask">The field guide lists no licence offence for these answers.</p><p>Read <a href="#ss-interstate-overseas-drivers">Interstate and overseas drivers</a> for the rules that apply.</p>' + again();
    if (at[0] === "=") { var r = G.drive[at.slice(1)]; return h + '<div class="card"><div class="hd"><h2>Offence</h2><b>' + r.c[0] + "</b><p>" + r.c[1] + '</p></div><div><h2>Action</h2><p class="pills">' + r.c[2].split(/<br\/?>/).map(function (x) { return x === "or" ? "<b>or</b>" : "<span>" + x + "</span>"; }).join("") + '</p></div><div class="' + (r.c[3] === "Yes" ? "is" : "") + '"><h2>' + I.drive + "Vehicle seizure</h2><b>" + r.c[3] + '</b></div><div class="doc desc"><h2>Description</h2>' + r.c[4] + "</div></div>" + '<div class="acts"><a class="btn" href="#' + r.e + '">Open field guide</a><a class="btn" href="#ss-driving-while-unlicensed-suspended-or-disqualifi">s49 penalties</a></div>' + again(); }
    return h + '<p class="ask"><small>Question ' + (steps.length + 1) + "</small>" + H(D[at][0]) + '</p><div class="opts">' + D[at][1].map(function (a, n) { return '<button type="button" data-opt="' + n + '"><span>' + H(a[0]) + "</span>" + (a[2] ? "<small>" + H(a[2]) + "</small>" : "") + I.next + "</button>"; }).join("") + "</div>";
  };
  function again() { return '<div class="acts"><button class="btn go" data-step="0">Start again</button></div>'; }

  /* E-scooters & e-bikes: one page, two tabs */
  var RDT = "E-scooters &amp; e-bikes";
  function rideRow() { return '<ul class="rows ic1 hit"><li><a class="row" href="#ride" data-f="road">' + badge("road", I.ride) + "<b>" + RDT + "</b><small>What it is, the offences and whether to seize it</small></a></li></ul>"; }
  function rideTabs(n) { return '<div class="seg two"><a href="#ride"' + (n ? "" : ' aria-current="page"') + '>Workflow</a><a href="#rideguide"' + (n ? ' aria-current="page"' : "") + ">Quick guide</a></div>"; }
  P.ride = function () { return head(RDT, "Answer the questions to see what the device is, the offences and whether to seize it.", I.ride) + rideTabs(0) + RIDE.page(H, I, title, covered); };
  P.rideguide = function () { return head(RDT, "The rules on one page.", I.ride) + rideTabs(1) + RIDE.guide(H, I, title, covered); };
  function rideStep(k) { view.innerHTML = P.ride(); finish("ride"); enter(k); var a = $(".ask"), n = view.querySelectorAll(".path li").length; window.scrollTo(0, a && n > 1 ? a.getBoundingClientRect().top + window.scrollY - $("#top").offsetHeight - 10 : 0); }

  /* Drink & drug driving, Young offenders, CIR & ODIR: questions on js/flow.js */
  var FL = { drink: DRINK, young: YOUNG, cir: DIVERT }, ysw = "";
  function two(n, a, b) { return '<div class="seg two">' + [a, b].map(function (x, k) { return '<a href="#' + x[0] + '"' + (k === n ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("") + "</div>"; }
  var TB = { drink: [["drink", "Workflow"], ["drinkguide", "Quick guide"]], young: [["young", "Workflow"], ["youngsch", "Scheduled offences"]], drugs: [["drugs", "Drug lookup"], ["cir", "CIR &amp; ODIR"]] };
  function tabs2(k, n) { return two(n, TB[k][0], TB[k][1]); }
  var DDT = "Drink &amp; drug driving";
  P.drink = function () { return head(DDT, "Answer the questions to see the offence, the penalty and what to do next.", I.drink) + tabs2("drink", 0) + DRINK.page(H, I, title, covered); };
  P.drinkguide = function () { return head(DDT, "The rules on one page.", I.drink) + tabs2("drink", 1) + DRINK.guide(H, I, title, covered); };
  P.young = function () { return head("Young offenders", "Answer the questions to see which options are open before court.", I.young) + tabs2("young", 0) + YOUNG.page(H, I, title, covered); };
  P.youngsch = function () { return head("Young offenders", "Schedule 1 and 2 offences under the Young Offenders Act.", I.young) + tabs2("young", 1) + YOUNG.lists(H, I, title, covered, ysw); };
  P.cir = function () { return head("CIR &amp; ODIR", "Answer the questions to see if they can have a drug diversion notice.", I.drug) + tabs2("drugs", 1) + DIVERT.page(H, I, title, covered); };
  function flStep(k) { view.innerHTML = P[cur](); finish(cur); enter(k); var a = $(".ask"), n = view.querySelectorAll(".path li").length; window.scrollTo(0, a && n > 1 ? a.getBoundingClientRect().top + window.scrollY - $("#top").offsetHeight - 10 : 0); }
  function hit(id, f, i, t, s) { return '<ul class="rows ic1 hit"><li><a class="row" href="#' + id + '" data-f="' + f + '">' + badge(f, I[i]) + "<b>" + t + "</b><small>" + s + "</small></a></li></ul>"; }
  var HIT = { drink: ["drink", "road", "drink", DDT, "The offence, the penalty and what to do next"], young: ["young", "people", "young", "Young offenders", "Which options are open before court"], cir: ["cir", "drug", "drug", "CIR &amp; ODIR", "Check if they can have one"], warrant: ["warrant", "power", "warrant", "Search warrant", "Checklist from briefing to paperwork, with the words to say"], crash: ["crash", "road", "crash", "Crashes (coming soon)", "The guide’s crash entries in one place"] };
  function hits(k) { return hit.apply(null, HIT[k]); }
  /* Crashes: a holding page until the workflow is written. It lists what the guide already has */
  var CRASH = [["What drivers must do", ["ss-fail-to-stop-to-render-assistance", "ss-fail-to-stop-after-damage-to-property", "ss-fail-to-report-accident", "ss-owner-must-identify-driver"]],
    ["Breath and blood", ["ss-power-to-require-preliminary-breath-test-accompa", "ss-power-to-request-preliminary-breath-from-driver-", "ss-requirement-following-traffic-crash", "ss-blood-requirement", "ss-time-of-occurrence"]],
    ["Offences", ["ss-dangerous-driving-causing-bodily-injury-gbh-or-d", "ss-careless-driving-causing-death-gbh-or-bodily-har", "ss-careless-driving", "ss-do-not-issue-infringement-notices-in-the-followi"]],
    ["Crashes involving police", ["ss-police-crashes"]]];
  P.crash = function () {
    return head("Crashes", "Coming soon. This guide is being written.", I.crash) + '<div class="card"><div class="nx stp"><h2>' + I.note + 'What it will cover</h2><ul><li>What to do at the scene</li><li>When you can take blood</li><li>What makes a crash serious</li><li>When Major Crash (MCIS) gets involved, and how to contact them</li></ul></div></div><p class="foot">Until then, these guide entries cover crashes.</p>' +
      CRASH.map(function (g) { return '<h2 class="sec">' + H(g[0]) + '</h2><ul class="rows">' + g[1].map(function (i) { return row(BY[i]); }).join("") + "</ul>"; }).join("") + hits("drink");
  };
  /* Search warrant: ticks live in S.w and lapse 12 hours after the last change */
  function wst() { return S.w = WARRANT.fresh(S.w, Date.now()); }
  P.warrant = function () { return head("Search warrant", "Tick off each step as you go. Words to say are in quote marks.", I.warrant) + WARRANT.page(H, I, title, FLOW.liner(H, covered), FLOW.links, wst()); };
  function wset(k, v) { var w = wst(); w[k] = v; w.d = Date.now(); keep(); }
  function wStep(k) { view.innerHTML = P.warrant(); finish("warrant"); enter(k); if (k) window.scrollTo(0, 0); }
  function wCount() { var w = wst(); $("#wn").textContent = WARRANT.count(w); document.querySelectorAll("[data-wc]").forEach(function (x) { var d = WARRANT.done(+x.dataset.wc, w); x.textContent = d[0] + " of " + d[1]; x.classList.toggle("all", d[0] === d[1]); }); document.querySelectorAll(".wb i").forEach(function (x, k) { var d = WARRANT.done(k, w); x.style.setProperty("--n", d[0] / d[1]); }); }
  function wClock() { var n = new Date(); document.querySelectorAll("[data-ck]").forEach(function (x) { x.textContent = x.dataset.ck === "t" ? WARRANT.clock(n) : WARRANT.day(n); }); }
  setInterval(function () { if (cur === "warrant") wClock(); }, 5000);
  function toolFor(e) { return /^ss-(occupiers-right|search-with-warrant|search-warrant|application-for-search-warrant|ancillary-search-warrant|warrant-to-cease)/.test(e.id) ? hits("warrant") : /alcohol|drink|drug/i.test(e.g || "") && C[e.c].id === "ch-road-policing" || /^ss-(disqualification-by-a-police|excess-0)/.test(e.id) ? hits("drink") : /^ss-(diversionary|jjt|juveniles-bail|immature|child-interview)/.test(e.id) ? hits("young") : /^ss-(cannabis-intervention|other-drug-intervention|eligible-|procedure(-2)?$)/.test(e.id) ? hits("cir") : ""; }

  /* FV Workflow & 1-9's: one page, two tabs */
  var FVT = "FV Workflow &amp; 1-9’s";
  function fvTabs(n) { return '<div class="seg two"><a href="#fv"' + (n ? "" : ' aria-current="page"') + '>FV Workflow</a><a href="#fv19"' + (n ? ' aria-current="page"' : "") + ">1-9’s</a></div>"; }
  P.fv19 = function () { return head(FVT, "Tick what applies and add details if you have them. Your answers clear when the app closes, so copy the text first.", I.people) + fvTabs(1) + F19.page(H, I); };
  function grow(a) { a.style.height = "auto"; a.style.height = a.scrollHeight + 2 + "px"; }
  function f19Step(k) { var y = window.scrollY; view.innerHTML = P.fv19(); finish("fv19"); enter(k); if (!k) { window.scrollTo(0, y); return; } var a = $(".path + .ask"); window.scrollTo(0, a ? a.getBoundingClientRect().top + window.scrollY - $("#top").offsetHeight - 10 : 0); }
  P.fv = function () { return head(FVT, "Answer the questions to see which report to submit and what to do next.", I.people) + fvTabs(0) + FV.page(H, I, title, covered); };
  function title(i) { return BY[i].t; }
  function covered(r) { if (!(r in seen)) { var x = Search.run(r).list[0], e = x && E[x.i], m = /^[a-z]*\.?(\d+[A-Z]*)\S*(?:, \S+)* (.+)$/.exec(r); seen[r] = !!(e && m && new RegExp("\\b[sr]?" + m[1] + "\\b[^.;]{0,25}\\b" + m[2] + "\\b").test((e.r || "") + " . " + e.h.replace(/<[^>]+>/g, ""))); } return seen[r]; }
  var seen = {};
  function fvStep(k) { view.innerHTML = P.fv(); finish("fv"); enter(k); var a = $(".ask"), n = view.querySelectorAll(".path li").length; window.scrollTo(0, a && n > 2 ? a.getBoundingClientRect().top + window.scrollY - $("#top").offsetHeight - 10 : 0); }

  /* drugs */
  var dw = "", A = function (i, t) { return '<a href="#' + i + '">' + t + "</a>"; };
  var SN = { 3: "Pharmacist only medicine", 4: "Prescription only medicine", 6: "Poison", 8: "Controlled drug", 9: "Prohibited substance" };
  function drug(d) {
    var h = "<p><b>Schedule " + d.s + ":</b> " + SN[d.s] + "</p>";
    if (d.s === "8" || d.s === "9") h += "<p>Prohibited drug under the MDA.</p><p>" + A("ss-prohibited-drug-possess-or-uses", "Possess or use, s6(2) MDA") + "<br>" + A("ss-prohibited-drug-sell-supply-or-manufacture", "Sell, supply or manufacture, s6(1) MDA") + (/^Cannabis, other/.test(d.n) ? "<br>" + A("ss-prohibited-plant-possess-or-cultivate", "Plants: possess or cultivate, s7(2) MDA") + "<br>" + A("ss-cannabis-intervention-requirement", "Cannabis intervention requirement") : "") + "<br>" + (d.s === "8" ? A("ss-possess-schedule-4-or-8-poison", "Possess Schedule 8 poison, s14(4) MPA") : A("ss-schedule-9-poisons-prohibited-substances", "Schedule 9 poisons, s17 MPA")) + "</p>";
    if (d.q) h += '<p class="amt"><b>Presumed sell or supply</b> at or above <b class="fig">' + H(d.q[0]) + "</b> (s11(a), Schedule V MDA)." + (d.q.length > 1 ? "<br>" + d.q.slice(1).map(H).join("<br>") : "") + "</p>";
    if (d.s === "4") h += "<p>" + A("ss-possess-schedule-4-or-8-poison", "Possess, s14(4) MPA") + "<br>" + A("ss-manufacture-or-supply-schedule-4-or-8-poison", "Manufacture or supply, s14(1) MPA") + '</p><p class="amt"><b>Penalty</b> ' + (d.rep ? "3 years, $45,000 (Schedule 4 reportable poison, s115(1)(a) MPA)" : "$45,000 (s115(1)(b) MPA)") + "</p>";
    if (d.s === "4" || d.s === "8") h += '<p class="pre">A person who possesses a poison prescribed for them, to use as the prescriber instructed, commits no s14(4) MPA offence' + (d.s === "8" ? " and has a defence to s6 MDA (s14(4)(d) MPA, s5B(5) and 6(3)(a) MDA)." : " (s14(4)(d) MPA).") + "</p>";
    if (d.s === "3") h += "<p>" + A("ss-supply-schedule-2-or-3-poison", "Supply, s13 MPA") + "<br>" + A("ss-pseudoephedrine", "Pseudoephedrine sale rules") + "</p>";
    if (/^Nitrous/.test(d.n)) h += "<p>" + A("ss-nitrous-oxide", "Nitrous oxide supply rules") + "</p>";
    return h;
  }
  function drugRow(d, open) { return '<li><details class="dg"' + (open ? " open" : "") + '><summary class="row"><b>' + H(d.n) + '</b><span class="sch s' + d.s + '">Sch ' + d.s + "</span><small>" + H(d.o) + "</small></summary>" + drug(d) + "</details></li>"; }
  function drugHits(w) {
    w = Search.norm(w); if (!w) return G.drugs;
    function has(d, k) { return (" " + Search.norm(d.n).replace(/[(),]/g, " ") + " " + (d.a || "") + " ").indexOf(k) > -1; }
    var full = G.drugs.filter(function (d) { return has(d, " " + w + " "); }); return full.length ? full : G.drugs.filter(function (d) { return has(d, " " + w); });
  }
  P.drugs = function () { return head("Drug lookup", "Schedules from the Poisons Standard, December 2026.", I.drug) + tabs2("drugs", 0) + '<div class="flt"><input id="dw" type="search" placeholder="Drug, brand or street name" aria-label="Drug, brand or street name" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + H(dw).replace(/"/g, "&quot;") + '"></div><div id="dl">' + drugList() + "</div>"; };
  function drugList() { var l = drugHits(dw); return l.length ? '<ul class="rows">' + l.map(function (d) { return drugRow(d, l.length === 1); }).join("") + "</ul>" : '<p class="empty">Not in the guide’s list. ' + A("ss-poison-schedules", "Poison Schedules") + " explains how a substance is classified.</p>"; }

  /* about */
  /* About page wording lives in about.md so it can be edited on GitHub. The app reads it fresh whenever there is signal. */
  var ABT = { html: "", steps: "", privacy: "", link: "About, text size and offline use" };
  function aboutText(t) {
    var o = { html: "", steps: "", privacy: "", link: "" }, para = [], list = [], m;
    function line(s) { return H(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
    function flush() { if (para.length) o.html += "<p>" + para.join("<br>") + "</p>"; if (list.length) o.html += "<ul><li>" + list.join("</li><li>") + "</li></ul>"; para = []; list = []; }
    t.replace(/^\uFEFF/, "").split(/\r?\n/).forEach(function (s) {
      s = s.trim(); if (/^\/\//.test(s)) return;
      if ((m = /^(iphone steps|privacy note|main screen link)\s*:\s*(.*)$/i.exec(s))) { flush(); o[{ i: "steps", p: "privacy", m: "link" }[m[1].charAt(0).toLowerCase()]] = m[2]; }
      else if ((m = /^(#+)\s*(.+)$/.exec(s))) { flush(); o.html += m[1].length === 1 ? '<h1 class="about">' + line(m[2]) + "</h1>" : "<h4>" + line(m[2]) + "</h4>"; }
      else if ((m = /^[-•*]\s+(.+)$/.exec(s))) { if (para.length) flush(); list.push(line(m[1])); }
      else if (!s) flush(); else { if (list.length) flush(); para.push(line(s)); }
    });
    flush(); o.link = o.link || "About"; return o;
  }
  function loadAbout() {                                     /* the stored copy straight away, then the newest one */
    var fresh = false;
    if (window.caches) caches.match("about.md").then(function (r) { return r && r.text(); }).then(function (t) { if (t !== undefined && !fresh) setAbout(t); }).catch(function () {});
    fetch("about.md", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { fresh = true; setAbout(t); }).catch(function () {});
  }
  function setAbout(t) {
    if (t === setAbout.t) return; setAbout.t = t; ABT = aboutText(t); if (!G) return; var l = $("#abl"), y = window.scrollY; if (l) l.textContent = ABT.link; if (cur === "about") { view.innerHTML = P.about(); finish("about"); window.scrollTo(0, y); }
  }
  P.about = function () {
    var solo = navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    function seg(k, l) { return '<div class="seg" role="group" aria-label="' + l + '">' + (k === "size" ? [["", "Standard"], ["l", "Large"], ["xl", "Largest"]] : [["", "Auto"], ["light", "Day"], ["dark", "Night"]]).map(function (x) { return '<button type="button" data-set="' + k + '" data-v="' + x[0] + '" aria-pressed="' + ((S[k] || "") === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>"; }
    return head("About") + '<h2 class="sec" style="padding-top:6px">Text size</h2>' + seg("size", "Text size") + '<h2 class="sec">Colours</h2>' + seg("theme", "Colours") +
      '<h2 class="sec">Offline use</h2><p id="off">' + offText() + "</p>" + (solo || !ABT.steps ? "" : "<p style=\"margin-top:8px\">" + H(ABT.steps) + "</p>") +
      (ABT.privacy ? '<p class="foot">' + H(ABT.privacy) + "</p>" : "") + (ABT.html ? '<div class="doc" style="border-top:1px solid var(--line);margin-top:14px">' + ABT.html + "</div>" : "") + '<h2 class="sec">Act abbreviations</h2><dl class="kv">' + Search.ACTS.map(function (a) { return "<dt>" + H(a[0]) + "</dt><dd>" + H(a[1]) + "</dd>"; }).join("") + '</dl><h2 class="sec">Change log</h2><ul class="rows">' + E.filter(function (e) { return /change-log/.test(e.id); }).map(function (e) { return row(e); }).join("") + '</ul><p class="foot">Guide ' + G.version + " (" + G.date + "), app build " + BUILD + "</p>";
  };
  var ready = false, noOff = false; function offText() { return ready ? "Ready. The whole guide is stored on this phone and opens with no signal."   : !noOff && "serviceWorker" in navigator && location.protocol === "https:" ? "Saving the guide to this phone." : "This copy needs signal to open."; }

  /* search */
  P.search = function () {
    var r = Search.run(query), h = "", l = r.list, d = query.trim().length > 2 && !r.sec ? drugHits(query) : [], w = Search.norm(query); words = r.words;
    if (!query.trim()) return '<p class="empty">Type a word, a section such as s68 CIA, a drug or an infringement code.</p>';
    if (r.fixed) h += '<p class="foot" style="padding-bottom:0">Showing results for <b>' + H(r.fixed) + "</b>.</p>";
    if (d.length && d.length < 5) h += '<div data-f="drug"><h2 class="sec">Drugs</h2><ul class="rows">' + d.map(function (x) { return drugRow(x, d.length === 1); }).join("") + "</ul></div>";
    if (/licen|mdl|natd|authority to drive|disqual|suspend|demerit/.test(w)) h += '<ul class="rows ic1 hit"><li><a class="row" href="#drive" data-f="road">' + badge("road") + '<b>No Authority to Drive</b><small>Answer questions to reach the outcome</small></a></li></ul>';
    if (/family violence|domestic|\b(fv|fdv|dv|fvir|fvro)\b|police order|cad write/.test(w)) h += '<ul class="rows ic1 hit"><li><a class="row" href="#fv" data-f="people">' + badge("people") + '<b>' + FVT + '</b><small>Answer questions to see which report to submit</small></a></li></ul>';
    if (/scooter|e ?-?bikes?\b|e ?-?ride|rideable|\berds?\b|skateboard|unicycle|hoverboard|dirt ?bike|moped|pedalec|electric (bi|mo)|segway/.test(w)) h += rideRow();
    if (/drink|drunk|\bdui\b|\bbac\b|breath|\brbt\b|oral fluid|drug driv|0\.0\d|disqualification notice|\bdn\b/.test(w)) h += hits("drink");
    if (/young|juvenile|\bkids?\b|child offend|caution|\bjjt\b|juvenile justice|schedule [12]\b|scheduled? off|diversion/.test(w)) h += hits("young");
    if (/\bcirs?\b|\bodirs?\b|intervention|diversion|cannabis/.test(w)) h += hits("cir");
    if (/\b(crash(es)?|accidents?|collision|mcis|major crash|hit (and|&) run)\b/.test(w)) h += hits("crash");
    if (/^(?!.*\b(arrest|entry|bench)\b).*warrant|search of (a )?(house|place|premises)|house search|\bs ?\.?(31|42|43|44|45) ?cia\b/.test(w)) h += hits("warrant");
    if (/\b1(?: ?(?:-|–|to) ?| )9|coerci|risk identif|fv information/.test(w)) h += '<ul class="rows ic1 hit"><li><a class="row" href="#fv19" data-f="people">' + badge("people") + '<b>1-9’s</b><small>Answer the questions and copy the text</small></a></li></ul>';
    if (/^(caution|rights?|read .*rights)/.test(w)) h += '<ul class="rows ic1 hit"><li><a class="row" href="#rights" data-f="power">' + badge("power", I.say) + '<b>Rights and requirements</b><small>Large text to read from</small></a></li></ul>';
    if (l.length) h += '<h2 class="sec">' + (r.loose ? "No entry has every word. Closest matches" : l.length + (l.length === 1 ? " entry" : " entries")) + '</h2><ul class="rows">' + l.slice(0, 60).map(function (x) { var e = E[x.i]; return row(e, '<span class="ch" data-f="' + FAM[e.c] + '">' + H(C[e.c].t) + "</span>", "<small>" + Search.mark(Search.snip(x), r.words) + "</small>" + (e.o && penShort(e) ? '<small class="pn">Penalty: ' + H(penShort(e)) + "</small>" : "")); }).join("") + "</ul>" + (l.length > 60 ? '<p class="foot">Showing the first 60. Add a word to narrow the search.</p>' : "");
    else if (!d.length) h += '<p class="empty">Nothing in the guide matches “' + H(query) + '”. Try fewer words, or a section number such as s128 CIA.</p>';
    return h;
  };
  function paint(root) {                                     /* highlight the search inside an opened entry */
    var r = words && words.length && Search.rx(words); if (!r || !root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, l = []; while ((n = w.nextNode())) { r.lastIndex = 0; if (r.test(n.nodeValue)) l.push(n); }
    l.forEach(function (n) { var s = document.createElement("span"); s.innerHTML = H(n.nodeValue).replace(r, "$1<mark>$2</mark>"); while (s.firstChild) n.parentNode.insertBefore(s.firstChild, n); n.remove(); });
  }

  /* ---------- emphasis: marks up what is already in the guide's text and adds no words ---------- */
  var KEY = /\b(must not|cannot|shall not|must|reasonably (?:suspects?|believes?)|reasonable (?:suspicion|grounds)|as soon as (?:reasonably )?practicable|immediately(?! (?:before|after|preceding|prior))|(?:within |at least |no more than |not more than |up to )?(?:\d+(?:\.\d+)?|one|two|three|six) (?:minutes?|hours?|days?)|within \d+ (?:months?|years?|km|m|met(?:er|re)s?))\b/gi, FIG = /(\$\d+(?:,\d{3})*(?:\.\d\d)?|\b\d+ (?:years?|months?|PU|points?)\b(?! (?:of age|old|or over|or older|and over))|\blife imprisonment\b)/gi;
  function wrap(root, rx, skip, cls) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, l = [];
    while ((n = w.nextNode())) { rx.lastIndex = 0; if (rx.test(n.nodeValue) && !n.parentNode.closest(skip)) l.push(n); }
    l.forEach(function (n) { var s = document.createElement("span"); s.innerHTML = H(n.nodeValue).replace(rx, function (m) { return '<b class="' + cls(m) + '">' + m + "</b>"; }); while (s.firstChild) n.parentNode.insertBefore(s.firstChild, n); n.remove(); });
  }
  function joiners(root) {                                   /* the closing "and" / "or" of a list item decides whether all or any must apply */
    root.querySelectorAll("li").forEach(function (li) {
      li = li.querySelector("label > span") || li; var n = li.lastChild, m; while (n && (/^[OU]L$/.test(n.nodeName) || (n.nodeType === 3 && !n.nodeValue.trim()))) n = n.previousSibling;
      if (!n || n.nodeType !== 3 || !(m = /^([\s\S]*[\s;,])(and\/or|and|or)(\s*)$/i.exec(n.nodeValue))) return;
      var b = document.createElement("b"); b.className = "jn"; b.textContent = m[2]; n.nodeValue = m[1]; li.insertBefore(b, n.nextSibling); if (m[3]) li.insertBefore(document.createTextNode(m[3]), b.nextSibling);
    });
  }
  function dress(root) {
    if (!root) return;
    root.querySelectorAll("em.r").forEach(function (x) { if (x.textContent.length > 20) x.classList.add("lg"); });
    Array.prototype.slice.call(root.querySelectorAll("p")).forEach(function (p) {
      var x = p.textContent.trim(), nx = p.nextElementSibling, list = nx && /^[OU]L$/.test(nx.tagName), k = /^[“"]/.test(x) ? "quo" : /^(it is (also )?a defen[cs]e|defences? to\b|a number of defences|however, a person has a defence|you may have a defence)/i.test(x) ? "def" : p.className === "note" || /^(note|nb)\b/i.test(x) ? "nt" : "";
      if (/[:;]$/.test(x) && list && x.length < 190) p.classList.add("lead");
      if (!k || p.parentNode !== root) return;
      var d = document.createElement("div"); d.className = "box " + k; d.innerHTML = k === "quo" ? I.speak : k === "def" ? I.power : I.note; root.insertBefore(d, p); d.appendChild(p); if (list && /[:;]$/.test(x)) d.appendChild(nx);
    });
    root.querySelectorAll("table.fg td:nth-child(4)").forEach(function (c) { if (c.textContent.trim() === "Yes") c.classList.add("yes"); });
    joiners(root); wrap(root, KEY, "em.r, a, h1, h4, th, .quo, b", function (m) { return /not$/i.test(m) ? "no" : /^(must$|reason)/i.test(m) ? "mu" : "tm"; });
  }

  /* ---------- routing ---------- */
  function enter(k) { view.removeAttribute("data-in"); clearTimeout(enter.t); if (k !== "launch") document.documentElement.classList.remove("launch"); if (!k) return; void view.offsetWidth; view.setAttribute("data-in", k); enter.t = setTimeout(function () { view.removeAttribute("data-in"); document.documentElement.classList.remove("launch"); }, 900); }
  function finish(h) {                                       /* colour of the page, emphasis, progress bar */
    var id = h.replace(/^say-/, ""), f = { rights: "power", drive: "road", offences: "crime", drugs: "drug", fv: "people", fv19: "people", ride: "road", rideguide: "road", drink: "road", drinkguide: "road", young: "people", youngsch: "people", cir: "drug", warrant: "power", crash: "road" }[h] || (h !== id ? "power" : "") || (BY[id] ? FAM[BY[id].c] : "") || FAM[C.findIndex(function (c) { return c.id === h; })] || "";
    view.setAttribute("data-f", f); if (/^ch-|^ss-/.test(h) || h === "drive") dress($("#doc") || $(".desc")); if (h !== id) joiners($(".say")); if (h === "fv" || h === "ride" || h === "rideguide" || FL[h] || h === "drinkguide" || h === "warrant") view.querySelectorAll(".nx").forEach(dress); if (h === "fv19") view.querySelectorAll(".det").forEach(grow);
    var pe = $(".card .pe"); if (pe) wrap(pe, FIG, "em.r, a, h2, .fl", function () { return "fig"; }); prog();
  }
  function show() {
    var h = decodeURIComponent(location.hash.slice(1)) || "home", back = !fwd, i, out, from = cur; fwd = false;
    if (from) pos[from] = window.scrollY; if (h !== "search" && from !== "search") words = null;
    if (P[h]) out = P[h](); else if (h.slice(0, 4) === "say-" && BY[h.slice(4)]) out = say(BY[h.slice(4)]); else if ((i = C.findIndex(function (c) { return c.id === h; })) > -1) out = chapter(i); else if (BY[h]) out = entry(BY[h]); else { h = "home"; out = P.home(); }
    cur = h; view.innerHTML = out; finish(h); enter(from ? move : "launch"); if (!from && h === "home") document.documentElement.classList.add("launch"); move = ""; $("#toast").hidden = !$("#toast button");
    document.documentElement.classList.toggle("at-home", h === "home"); $("#back").hidden = /^(home|chapters|offences|saved)$/.test(h);
    if (h !== "search") { if (document.activeElement === q) q.blur(); q.value = words && BY[h] ? query : ""; $("#clear").hidden = !q.value; } else if (h === "search") { if (q.value !== query) q.value = query; $("#clear").hidden = !query; }
    var tab = h === "home" || h === "chapters" || h === "offences" || h === "saved" ? h : BY[h] || /^ch-/.test(h) ? "chapters" : "";
    document.querySelectorAll(".tabs a").forEach(function (a) { if (a.dataset.tab === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    var ti = ["home", "chapters", "offences", "saved"].indexOf(tab), ind = $(".tabs i"); ind.className = ti < 0 ? "no" : ""; if (ti > -1) ind.style.setProperty("--t", ti);
    if (BY[h] && words) { paint($("#doc")); paint($(".card")); }
    window.scrollTo(0, back ? pos[h] || 0 : 0); if (from && h !== "search") view.focus({ preventScroll: true });
  }
  function find(t) { query = t; $("#clear").hidden = !t; if (cur !== "search") { move = "tab"; go("search"); } else { view.innerHTML = P.search(); window.scrollTo(0, 0); } }

  document.addEventListener("click", function (ev) {
    var t = ev.target, a, b, e;
    if ((a = t.closest(".seg.two a"))) { ev.preventDefault(); if (a.getAttribute("href") !== "#" + cur) { fwd = true; move = "tab"; location.replace(a.getAttribute("href")); } return; }
    if ((a = t.closest('a[href^="#"]'))) { fwd = true; move = a.closest(".tabs") ? "tab" : "fwd"; if (a.getAttribute("href") === "#" + cur) { fwd = false; move = ""; window.scrollTo(0, 0); } return; }
    if ((a = t.closest("em.r"))) { if (a.closest("label")) ev.preventDefault(); q.value = a.textContent.trim(); find(q.value); return; }
    if (!(b = t.closest("button"))) return; e = BY[cur];
    if (b.id === "back") { move = "back"; if (history.length > 1) history.back(); else go("home"); }
    else if (b.id === "clear") { q.value = ""; query = ""; if (cur === "search") view.innerHTML = P.search(); b.hidden = true; q.focus(); }
    else if (b.dataset.do === "save") { var k = S.saved.indexOf(e.id); if (k > -1) S.saved.splice(k, 1); else S.saved.unshift(e.id); keep(); b.setAttribute("aria-pressed", k < 0); toast(k < 0 ? "Saved" : "Removed from Saved"); b.classList.toggle("bump", k < 0); }
    else if (b.dataset.do === "copy") copy(e.t + (e.r ? " (" + e.r + ")" : "") + "\n" + plain(e.h) + "\n\n28 Weeks Of Legislation " + G.version, "Copied");
    else if (b.dataset.do === "flag") { var m = "28 Weeks Of Legislation " + G.version + ": error report\nEntry: " + e.t + (e.r ? " (" + e.r + ")" : "") + "\nChapter: " + C[e.c].t + "\nWhat is wrong: \nSource: "; if (navigator.share && !window.claude) navigator.share({ text: m }).catch(function () {}); else copy(m, "Report copied. Paste it into a message and add the details."); }
    else if (b.dataset.do === "forget") { S.recent = []; keep(); show(); toast("Recent list cleared"); }
    else if (b.dataset.do === "untick") { ticks = {}; document.querySelectorAll("[data-t]").forEach(function (x) { x.checked = false; }); prog(); }
    else if (b.dataset.k) { F.k = b.dataset.k; b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); $("#ol").innerHTML = offs(); }
    else if (b.dataset.opt) { steps.push(+b.dataset.opt); view.innerHTML = P.drive(); finish("drive"); enter("fwd"); window.scrollTo(0, 0); }
    else if (b.dataset.step) { steps = steps.slice(0, +b.dataset.step); view.innerHTML = P.drive(); finish("drive"); enter("back"); window.scrollTo(0, 0); }
    else if (b.dataset.fv) { FV.answer(b.dataset.fv); fvStep("fwd"); }
    else if (b.dataset.fvback) { FV.back(b.dataset.fvback); fvStep("back"); }
    else if (b.id === "fvgo") { FV.go(); fvStep("fwd"); }
    else if (b.id === "fvnew") { FV.reset(); fvStep("back"); }
    else if (b.dataset.rd) { RIDE.answer(b.dataset.rd); rideStep("fwd"); }
    else if (b.dataset.rdback) { RIDE.back(b.dataset.rdback); rideStep("back"); }
    else if (b.id === "rdgo") { RIDE.go(); rideStep("fwd"); }
    else if (b.id === "rdnew") { RIDE.reset(); rideStep("back"); }
    else if (b.dataset.fl) { FL[cur].answer(b.dataset.fl); flStep("fwd"); }
    else if (b.dataset.flback) { FL[cur].back(b.dataset.flback); flStep("back"); }
    else if (b.id === "flgo") { FL[cur].go(); flStep("fwd"); }
    else if (b.dataset.wat) { wset("at", +b.dataset.wat); wStep(b.textContent === "Back" ? "back" : "fwd"); }
    else if (b.dataset.wway) { wset("way", b.dataset.wway); wStep(""); }
    else if (b.id === "wnew") { if (b.dataset.sure) { delete S.w; keep(); wStep("back"); toast("Ticks cleared"); } else { b.dataset.sure = 1; b.textContent = "Tap again to clear every tick"; } }
    else if (b.id === "flnew") { FL[cur].reset(); flStep("back"); }
    else if (b.dataset.f19now) f19Step(F19.now(b.dataset.f19now) ? "fwd" : "");
    else if (b.dataset.f19at) { F19.open(+b.dataset.f19at); f19Step("back"); }
    else if (b.id === "f19go") { F19.go(); f19Step("fwd"); }
    else if (b.id === "f19copy") copy($("#f19out").value, "1-9’s copied");
    else if (b.id === "f19build") { F19.build(); f19Step(""); toast("Text rebuilt from your answers"); }
    else if (b.id === "f19new") { if (F19.clear()) f19Step("back"); else b.textContent = "Tap again to clear every answer"; }
    else if (b.dataset.set) { S[b.dataset.set] = b.dataset.v; keep(); if (b.dataset.v) document.documentElement.setAttribute("data-" + b.dataset.set, b.dataset.v); else document.documentElement.removeAttribute("data-" + b.dataset.set); b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); }
  });
  function plain(h) { var d = document.createElement("div"); d.innerHTML = h.replace(/<li>/g, "<li>\n- ").replace(/<\/(p|tr|h4)>/g, "$&\n").replace(/<(p|ul|h4)[ >]/g, "\n$&").replace(/<\/t[dh]>/g, "$& | ").replace(/<br\/?>/g, " "); return d.textContent.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}/g, "\n").trim(); }
  document.addEventListener("change", function (ev) { var t = ev.target; if (t.dataset.t) { ticks[t.dataset.t] = t.checked; prog(); } else if (t.dataset.w) { var w = wst(); if (t.checked) w.t[t.dataset.w] = 1; else delete w.t[t.dataset.w]; wset("t", w.t); wCount(); } else if (t.dataset.f19) { F19.tick(t.dataset.f19, t.checked); f19Step(""); var c = $('[data-f19="' + t.dataset.f19 + '"]'); if (c) c.focus({ preventScroll: true }); } else if (t.dataset.fvt) $("#fvgo").textContent = FV.tick(t.dataset.fvt, t.checked); else if (t.dataset.rdt) $("#rdgo").textContent = RIDE.tick(t.dataset.rdt, t.checked); else if (t.dataset.flt) $("#flgo").textContent = FL[cur].tick(t.dataset.flt, t.checked); else if (t.id === "fc") { F.c = t.value; $("#ol").innerHTML = offs(); } });
  document.addEventListener("input", function (ev) { var t = ev.target; if (t.dataset.f19d) { F19.detail(t.dataset.f19d, t.value); grow(t); } else if (t.id === "f19out") { if (F19.edit(t.value)) $("#f19build").hidden = false; grow(t); } else if (t.id === "fw") { F.w = t.value; $("#ol").innerHTML = offs(); } else if (t.id === "flr") FL[cur].typed(t.value); else if (t.id === "flw") $("#fll").innerHTML = FL[cur].filter(t.value, H); else if (t.id === "ysw") { ysw = t.value; $("#ysl").innerHTML = YOUNG.filter2(ysw, H); } else if (t.id === "dw") { dw = t.value; $("#dl").innerHTML = drugList(); } else if (t === q) { clearTimeout(find.t); find.t = setTimeout(function () { find(q.value); }, 90); } });
  view.addEventListener("submit", function (ev) { ev.preventDefault(); if (ev.target.id === "flform") { var ok = FL[cur].read($("#flr").value); flStep(ok ? "fwd" : ""); if (!ok) $("#flr").focus(); } });
  $("#find").addEventListener("submit", function (ev) { ev.preventDefault(); clearTimeout(find.t); find(q.value); q.blur(); });
  window.addEventListener("hashchange", show);
  ["gesturestart", "gesturechange"].forEach(function (n) { document.addEventListener(n, function (ev) { ev.preventDefault(); }, { passive: false }); });   /* no pinch to zoom; About has text sizes */

  /* ---------- start ---------- */
  loadAbout(); document.addEventListener("visibilitychange", function () { if (!document.hidden) loadAbout(); });
  fetch("data/guide.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    G = d; E = d.entries; C = d.chapters; E.forEach(function (e) { BY[e.id] = e; }); Search.build(E, C); show();
  }).catch(function () { view.innerHTML = '<p class="empty">The guide did not load. Check your signal, then <a href="">open it again</a>.</p>'; });

  if ("serviceWorker" in navigator && location.protocol === "https:" || /^(localhost|127\.)/.test(location.hostname)) try {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      function offer(w) { if (w && navigator.serviceWorker.controller) toast("New version ready", "Update", function () { w.postMessage("go"); }); }
      offer(reg.waiting);
      reg.addEventListener("updatefound", function () { var w = reg.installing; if (w) w.addEventListener("statechange", function () { if (w.state === "installed") offer(w); }); });
      document.addEventListener("visibilitychange", function () { if (!document.hidden) reg.update().catch(function () {}); });
      return navigator.serviceWorker.ready;
    }).then(function () { ready = true; var p = $("#off"); if (p) p.textContent = offText(); }).catch(function () { noOff = true; var p = $("#off"); if (p) p.textContent = offText(); });
    var had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", function () { if (had) location.reload(); had = true; });
  } catch (e) { noOff = true; }
})();
