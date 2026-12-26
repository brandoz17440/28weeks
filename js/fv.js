/* FV Workflow: which report a family violence incident needs, and what to do next.
   The rules match the FV Pathway app and OneForce Core. Where a police order breach is the only offence, immediate family
   gives an Incident Report (Family Violence) - Breach Police Order only, without the 1-9's. Anyone else gives a normal IR.
   No names, no typing, no narrative. Answers live in memory only and go when the app closes. */
"use strict";
var FV = (function () {
  var YN = [["yes", "Yes"], ["no", "No"]];
  var CAT = { imm: "Immediate family", ext: "Extended family", trust: "Trust relationship, elder abuse" };
  var TR = [["alert", "An alert states an FVIR is required"], ["elder", "Elder abuse", "Aboriginal people 55 or over, non-Aboriginal people 60 or over"], ["hbv", "Honour based violence"], ["child", "A child is involved in or exposed to the violence", "Exposed: a child under 18 sees or hears it, or otherwise experiences its effects"], ["sfvo", "Declared SFVO warning", "Serial family violence offender"]];
  var TRT = { alert: "An alert states an FVIR is required", elder: "Elder abuse", hbv: "Honour based violence", child: "A child is involved in or exposed to family violence", sfvo: "Declared SFVO warning" };
  var ACT = { po: "police order issued", tel: "telephone application", fvro: "FVRO application", reasons: "reasons recorded for neither" };
  var Q = {
    inc: ["What type of incident is it?", [["fvro", "Breach of FVRO"], ["po", "Breach of police order"], ["other", "Other family violence incident"]]],
    cat: ["What is the relationship between the parties?", [["imm", "Immediate family", "Partner, ex-partner, current or previous intimate relationship, parent or guardian and child under 18"], ["ext", "Extended family", "Parent and adult child, adult siblings, cousins, grandparents, aunts and uncles, step-relatives, in-laws, relatives of a partner or ex-partner, casual or imagined relationships, flatmates, extended cultural relationships"], ["trust", "Elder abuse, not family", "An older person and a person they trust, such as a carer"]]],
    only: ["Is the police order breach the only offence?", YN],
    off: ["Is an offence being recorded for this incident?", YN],
    ftr: ["Do any of these apply?", null],
    safe: ["Are safety concerns held for the victim or children?", YN],
    act: ["What action did you take?", [["po", "Police order issued", "s.62C(b) ROA"], ["tel", "Telephone application to a magistrate", "s.18(1)(a), 62C(a) ROA"], ["fvro", "FVRO application for the person", "s.24A(1)(b), 62C(a) ROA"], ["reasons", "Neither, written reasons recorded", "s.62C(c) ROA"]]]
  };
  var s = {}, pick = {};
  var fam = function (x) { return x.cat === "imm" || x.cat === "ext"; }, breach = function (x) { return x.inc !== "other"; }, offence = function (x) { return breach(x) || x.off === "yes"; };
  var hits = function (x) { return TR.map(function (t) { return t[0]; }).filter(function (k) { return x.ftr && x.ftr[k]; }); };
  /* the questions this incident needs, in order */
  function order(x) {
    var l = ["inc", "cat"]; if (!x.inc || !x.cat) return l;
    if (x.inc === "po") l.push("only"); if (x.inc === "other") l.push("off");
    l.push("ftr"); if (fam(x) && !breach(x)) l.push("safe", "act"); return l;
  }
  function next(x) { return order(x).filter(function (k) { return !x[k]; })[0] || null; }
  /* the outcome, once every question is answered */
  function result(x) {
    if (next(x)) return null;
    if (x.cat === "trust") return "fvir";
    if (x.inc === "po" && x.only === "yes") return x.cat === "imm" ? "fvir" : "ir";
    if (hits(x).length) return "fvir";
    if (offence(x) || x.act === "po") return x.cat === "imm" ? "fvir" : "ir";
    return "cad";
  }
  function why(x, k) {
    var l = [CAT[x.cat]], bpo = x.inc === "po" && x.only === "yes", off = x.inc === "fvro" ? "Offence: breach of FVRO" : x.inc === "po" ? "Offence: breach of police order" : "An offence is being recorded";
    if (x.cat === "trust") return l.concat("Elder abuse needs an FVIR on every occasion");
    if (bpo) return l.concat("A police order breach is the only offence", k === "ir" ? "The parties are not immediate family" : [], hits(x).length ? "The conditions you ticked do not change this" : []);
    if (k === "cad") return l.concat("No offence", "No police order", "No alert stating an FVIR is required", "No elder abuse or honour based violence", "No child involved in or exposed to family violence", "No declared SFVO warning");
    if (k === "ir") { if (offence(x)) l.push(off); if (x.act === "po") l.push("Police order issued"); return l.concat("No FVIR trigger applies"); }
    if (x.cat === "imm" && offence(x)) l.push(off);
    hits(x).forEach(function (h) { l.push(TRT[h]); }); if (x.cat === "imm" && x.act === "po") l.push("Police order issued"); return l;
  }
  function warn(x) {
    var l = [];
    if (x.safe === "yes" && x.act === "reasons") l.push("You hold safety concerns but recorded no police order or restraining order application. Your written reasons must explain why. {s.62C(c) ROA}");
    if (x.safe === "no" && x.act === "po") l.push("You recorded no safety concerns but issued a police order. A police order needs a reasonable belief that it is necessary to ensure a person’s safety. {s.30A(1) ROA}");
    return l;
  }
  /* next steps: [heading, icon, lines, guide entries]. {x} is a section reference. */
  function todo(x, k) {
    var g = [], l, f = fam(x);
    if (k === "cad") g.push(["CAD write-off must include", "note", ["Full names and dates of birth", "The specific relationship between the parties", "Details of the incident", "Police actions taken", "The reason an FVRO or police order was not sought"], []]);
    if (x.inc === "po" && x.only === "yes" && x.cat === "imm") g.push(["1-9’s not required", "note", ["OneForce does not ask the 1-9’s for a breach-only report. The rest of the report is the same."], []]);
    if (k === "fvir" && !(x.inc === "po" && x.only === "yes" && x.cat === "imm")) g.push(["1-9’s", "note", ["OneForce asks the 1-9’s for this report."], ["fv19"]]);
    if (offence(x)) {
      l = ["Charge the perpetrator where the evidence supports it."];
      if (f) l.push(breach(x) ? "A breach of an FVRO, VRO or police order is a serious offence for arrest. {s.128(1)(b) CIA}" : "These family violence offences are serious offences for arrest: assault, sexual assault, damage to property, kidnapping or deprivation of liberty, or a threat to do any of them. {s.128(1)(c) CIA}");
      if (breach(x)) l.push("Defences to the breach: family dispute resolution, acting through a lawyer, action under a child welfare law, attending a court hearing, or an emergency. {s.62 ROA}");
      if (breach(x) && x.ftr.child) l.push("A child exposed to the violence is an aggravating factor if the offender is in a family relationship with the child. {s.61(4) ROA}");
      if (breach(x)) l.push("Bail: if the accused is already on bail for another serious offence, refuse it in an urban area. Outside an urban area, grant it only in exceptional circumstances.");
      if (x.ftr.sfvo) l.push("Police must refuse bail to a declared SFVO charged with a family violence offence (category B). {cl.3F BA}");
      g.push([breach(x) || x.ftr.sfvo ? "Offence and bail" : "Offence", "cuffs", l, [f && "ss-serious-offences-restraining-orders-act", breach(x) && (x.inc === "po" ? "ss-police-orders-2" : "ss-breach-of-fvro-or-vro"), x.ftr.sfvo && "ss-sfvo-family-violence-offence-category-b", (breach(x) || x.ftr.sfvo) && "ss-exceptions-to-grant-bail"]]);
    }
    if (x.inc === "fvro") g.push(["Firearms", "note", ["Every FVRO bars the person bound from possessing firearm items or a firearms authorisation. They must give up all of them. {s.14 ROA}", "If they do not, police may enter without a warrant, search for them and seize them. {s.62E ROA}"], ["ss-possess-firearm-under-vro-or-fvro", "ss-seizure-of-firearms-when-under-restraining-order"]]);
    if (f && !breach(x) && (offence(x) || x.safe === "yes")) g.push(["Investigate", "note", ["Investigate whether family violence is being, has been or is likely to be committed. {s.62A ROA}"], ["ss-police-roles-responsibilities-when-investigating", "ss-acts-of-family-violence-term-used"]]);
    if (x.act === "po") g.push(["Police order", "power", ["Consider the s.30B matters when you decide to make the order and set its terms. {s.30B ROA}", "Use the least restrictive terms that still protect the person. {s.30C(5) ROA}", "Explain the order to the person bound and the person protected: its purpose, duration, terms and effects, the consequences of a breach, and that counselling and support services may help. {s.30E(3) ROA}", "Serve it within 24 hours or it lapses. It runs for 72 hours from service, or a shorter period you set. {s.30F ROA}", "To serve it, you may order the person to remain, or to come with you and wait. If they do not comply, or you reasonably believe they will not, you may arrest and detain them for up to 2 hours. {s.62F(1) ROA}", "Police cannot extend it or make another on the same facts. {s.30H ROA}", "Once made, police must serve it, even if the circumstances change.", "Assess the firearms risk and give strong consideration to seizing firearms. {s.199, 346 FA}"], ["ss-matters-to-consider-by-police-issuing-police-ord", "ss-when-serving-a-police-order", "ss-detain-for-service-of-police-order", "ss-duration-of-police-order", "ss-firearms-and-police-orders"]]);
    if (x.act === "tel") g.push(["Telephone application", "say", ["You must reasonably believe the case meets the s.20(1)(a) or (b) criteria. {s.18(3) ROA}", "You may order the person to remain, or to come with you and wait. If they do not comply, or you reasonably believe they will not, you may arrest and detain them for up to 2 hours. {s.62F(1) ROA}"], ["ss-stop-and-detain-for-the-purpose-of-issuing-a-res", "ss-the-process-of-applying-for-a-restraining-order"]]);
    if (x.act === "fvro") g.push(["FVRO application", "power", ["Once the order is made but not served, you may order the person to remain, or to come with you and wait. If they do not comply, or you reasonably believe they will not, you may arrest and detain them for up to 2 hours. {s.62F(2) ROA}"], ["ss-stop-and-detain-for-the-purpose-of-issuing-a-res", "ss-service-of-vro", "ss-the-process-of-applying-for-a-restraining-order"]]);
    if (x.act === "reasons") g.push(["Written reasons", "note", ["Record why you did not make a police order or apply for a restraining order. {s.62C(c) ROA}"].concat(x.safe === "no" ? ["Standard wording: ‘No safety concerns held for <victim name> and/or children’."] : []), ["ss-action-to-be-taken-by-police"]]);
    if (x.ftr.child) g.push(["Children", "people", ["If you are concerned for a child’s wellbeing, contact Crisis Care to initiate DCP action: [9223 1111] or [1800 199 008]."].concat(f && !breach(x) ? ["Police order decisions must consider the wellbeing of children. {s.30B(c) ROA}"] : []), ["ss-aftercare", x.act === "po" && "ss-children-police-orders"]]);
    if (x.cat === "trust") g.push(["Orders", "power", ["Police orders and FVROs need a family relationship. A VRO covers personal violence by a person outside the family. {s.4, 6, 30A ROA}"], ["ss-elder-abuse", "ss-what-is-a-restraining-order"]]);
    if (f) g.push(["Support and referral", "say", ["Give the victim and the perpetrator referral information, including these 24-hour lines.", "Women’s Domestic Violence Helpline: [1800 007 339]", "Men’s Domestic Violence Helpline: [1800 000 599]", "Crisis Care: [1800 199 008]", "Take reasonable steps to give the victim the report number. {s.135 Police Act}"], ["ss-aftercare"]]);
    return g;
  }
  var OUT = { fvir: ["FVIR", "Incident Report (Family Violence)"], ir: ["IR", "Incident Report (non-Family Violence)"], cad: ["CAD write-off", "Finalise the incident in CAD"] };
  function said(k) { if (k !== "ftr") return Q[k][1].filter(function (o) { return o[0] === s[k]; })[0][1]; var h = hits(s).map(function (x) { return TRT[x]; }); return h.length ? h.join(", ") : "None of these"; }

  /* page: H escapes text, I holds the icons, T gives an entry's title, R says whether the guide covers a section */
  function page(H, I, T, R) {
    var h = "", at = next(s), ask = order(s), done = ask.slice(0, at ? ask.indexOf(at) : ask.length);
    var line = function (t) { return H(t).replace(/\{([^}]+)\}/g, function (m, r) { return R(r) ? '<em class="r">' + r + "</em>" : "<b>" + r + "</b>"; }).replace(/\[([\d ]+)\]/g, function (m, n) { return '<a class="tel" href="tel:' + n.replace(/ /g, "") + '">' + n + "</a>"; }); };
    var ul = function (a) { return "<ul>" + a.map(function (t) { return "<li>" + line(t) + "</li>"; }).join("") + "</ul>"; };
    var path = done.length ? '<ol class="path">' + done.map(function (k) { return "<li>" + I.ok + '<button type="button" data-fvback="' + k + '"><small>' + H(Q[k][0]) + "</small>" + H(said(k)) + "</button></li>"; }).join("") + "</ol>" : "";
    if (at) {
      h += path + '<p class="ask"><small>Question ' + (done.length + 1) + "</small>" + H(Q[at][0]) + "</p>";
      if (at !== "ftr") return h + '<div class="opts">' + Q[at][1].map(function (o) { return '<button type="button" data-fv="' + o[0] + '"><span>' + H(o[1]) + "</span>" + (o[2] ? "<small>" + H(o[2]) + "</small>" : "") + I.next + "</button>"; }).join("") + "</div>";
      if (s.cat === "trust") pick.elder = true;
      return h + (s.cat === "trust" ? "<p>Elder abuse already counts. Tick any others.</p>" : "<p>Tick all that apply.</p>") + '<ul class="tick big">' + TR.map(function (t) { return '<li><label><input type="checkbox" data-fvt="' + t[0] + '"' + (pick[t[0]] ? " checked" : "") + (s.cat === "trust" && t[0] === "elder" ? " disabled" : "") + "><span><b>" + H(t[1]) + "</b>" + (t[2] ? "<small>" + H(t[2]) + "</small>" : "") + "</span></label></li>"; }).join("") + '</ul><div class="acts"><button type="button" class="btn go wide" id="fvgo">' + label() + "</button></div>";
    }
    var k = result(s), w = warn(s);
    h += '<div class="card"><div class="hd out"><h2>Report</h2><b>' + OUT[k][0] + "</b><p>" + OUT[k][1] + (k === "fvir" && s.inc === "po" && s.only === "yes" && s.cat === "imm" ? " - Breach Police Order only" : "") + "</p></div>";
    h += "<div><h2>" + I.note + "Why</h2>" + ul(why(s, k)) + "</div>" + (w.length ? '<div class="is nx"><h2>' + I.flag + "Check</h2>" + ul(w) + "</div>" : "");
    h += todo(s, k).map(function (g) { var l = g[3].filter(Boolean); return '<div class="nx stp"><h2>' + I[g[1]] + g[0] + "</h2>" + ul(g[2]) + (l.length ? '<p class="lk">' + l.map(function (e) { return '<a href="#' + e + '">' + (e === "fv19" ? "Answer the 1-9’s" : H(T(e))) + "</a>"; }).join("") + "</p>" : "") + "</div>"; }).join("");
    return h + '</div><h2 class="sec">Your answers</h2><p>Tap an answer to change it.</p>' + path + '<div class="acts"><a class="btn" href="#' + (s.cat === "imm" ? "ss-immediate-family-reporting-requirements" : s.cat === "ext" ? "ss-extended-family-reporting-requirements" : "ss-elder-abuse") + '">Reporting requirements</a><button type="button" class="btn go" id="fvnew">Start again</button></div>';
  }
  function label() { var n = Object.keys(pick).filter(function (k) { return pick[k]; }).length; return n ? "Continue with " + n + " ticked" : "None of these apply"; }
  return {
    page: page, order: order, next: next, result: result, todo: todo, warn: warn, why: why,
    answer: function (v) { s[next(s)] = v; }, tick: function (k, on) { pick[k] = on; return label(); }, go: function () { s.ftr = {}; Object.keys(pick).forEach(function (k) { if (pick[k]) s.ftr[k] = true; }); },
    back: function (k) { var o = order(s); o.slice(o.indexOf(k)).forEach(function (x) { delete s[x]; }); if (o.indexOf(k) < o.indexOf("ftr")) pick = {}; }, reset: function () { s = {}; pick = {}; }
  };
})();

/* The 1-9's: the FV information questions as OneForce Core asks them, and the text they make.
   Same questions, options and output as the FV Pathway app. Details are optional. Answers live in memory only. */
var F19 = (function () {
  var G = [
    { k: "ever", sec: "", short: "Violence ever experienced", q: "Detail the violence EVER experienced in this relationship", out: "Violence ever experienced in this relationship", items: ["FV ever been reported to Police previously", "Victim ever been choked / strangled / suffocated", "Victim ever been assaulted / hurt", "Weapons / objects ever been used", "A child / dependant ever been hurt", "A family pet / animal ever been hurt", "Victim ever been threatened", "A child / dependant ever been threatened", "Other family member ever been threatened", "Another person ever been threatened"] },
    { k: "cc", sec: "Coercion & Control", short: "Coercion and control", q: "What methods of coercion and control are being used?", out: "Coercion and control", items: ["Controls some / all of the things", "Tracks / monitors / stalks / harasses", "Verbally abuses / demeans / gaslights", "Is excessively jealous", "Isolates from family / friends", "Unwanted sexual behaviours", "Creates conflict over children", "Financial control / conflict", "Culture / religion conflict", "Suspect might kill themself", "Suspect might injure themself"] },
    { k: "risk", sec: "Risk Identifiers", short: "Risk identifiers", q: "Which of these have changed or happened in the last 12-18 months?", out: "Risk identifiers (changed or happened in the last 12-18 months)", items: ["Pregnancy", "Recent birth", "Alcohol issues", "Drug issues", "Mental health issues", "Other health issues", "Separation", "Attempts to separate", "Happening more often", "Getting worse"] },
    { k: "fear", sec: "Causes for Fear & Safety", short: "Causes for fear and safety", q: "What is the victim scared of, or fears might happen?", out: "Causes for fear and safety", items: ["Victim might be killed", "Child / children might be killed", "Victim might be injured", "Child / children might be injured", "Suspect has access to firearms"] }
  ], LAST = G.length + 1, NONE = "None identified or reported";
  function blank() { var o = { now: "", nowD: "" }; G.forEach(function (g) { o[g.k] = { sel: {}, det: {}, none: false }; }); return o; }
  var f = blank(), at = 0, text = "", edited = false, stale = false, armed = false;
  function ticked(x, g) { return g.items.map(function (t, i) { return { t: t, i: i }; }).filter(function (y) { return x[g.k].sel[y.i]; }); }
  function done(i) { return i === 0 ? !!f.now : f[G[i - 1].k].none || ticked(f, G[i - 1]).length > 0; }
  function sentence(t) { t = String(t || "").trim(); return !t || /[.!?]$/.test(t) ? t : t + "."; }
  function make(x) {
    var l = []; if (x.now === "yes") l.push("Violence or threats of violence at this incident" + (x.nowD.trim() ? ": " + sentence(x.nowD) : "."));
    G.forEach(function (g) { var p = ticked(x, g); if (p.length) l.push(g.out + ":"); p.forEach(function (y) { l.push("- " + y.t + (String(x[g.k].det[y.i] || "").trim() ? ": " + sentence(x[g.k].det[y.i]) : ".")); }); });
    return "FV INFORMATION:\n" + (l.length ? l.join("\n") : "Nil");
  }
  function changed() { armed = false; if (edited) stale = true; }
  function forward() { for (var i = 0; i < LAST; i++) if (!done(i)) return i; return LAST; }
  function said(i) { if (i === 0) return f.now === "yes" ? "Yes" : "No"; var g = G[i - 1]; return f[g.k].none ? NONE : ticked(f, g).map(function (y) { return y.t; }).join(", "); }

  function page(H, I) {
    var h = "", n = at === LAST ? LAST : at, path = "", i, g;
    for (i = 0; i < n; i++) if (done(i)) path += "<li>" + I.ok + '<button type="button" data-f19at="' + i + '"><small>' + (i ? H(G[i - 1].short) : "Violence or threats at this incident") + "</small>" + H(said(i)) + "</button></li>";
    if (path) path = '<ol class="path">' + path + "</ol>";
    var det = function (id, val, label, hint) { return '<textarea class="det" rows="2" data-f19d="' + id + '" aria-label="' + H(label) + '" placeholder="' + H(hint) + '">' + H(val || "") + "</textarea>"; };
    if (at < LAST) {
      g = G[at - 1];
      h += path + '<p class="ask"><small>Question ' + (at + 1) + " of " + LAST + (at === 0 ? ": Violence or Threat of Violence" : g.sec ? ": " + H(g.sec) : "") + "</small>" + (at === 0 ? "Has there been any violence or threats of violence at this incident?" : H(g.q)) + "</p>";
      if (at === 0) {
        h += '<div class="opts yn">' + [["yes", "Yes"], ["no", "No"]].map(function (o) { return '<button type="button" data-f19now="' + o[0] + '" aria-pressed="' + (f.now === o[0]) + '"><span>' + o[1] + "</span>" + I.next + "</button>"; }).join("") + "</div>";
        if (f.now === "yes") h += det("now", f.nowD, "Details of the violence or threats", "What violence or threats, by whom, towards whom (optional)");
      } else {
        h += '<ul class="tick big f19">' + g.items.map(function (t, j) { var on = !!f[g.k].sel[j]; return '<li><label><input type="checkbox" data-f19="' + j + '"' + (on ? " checked" : "") + "><span><b>" + H(t) + "</b></span></label>" + (on ? det(j, f[g.k].det[j], "Details: " + t, "Details (optional)") : "") + "</li>"; }).join("") + '<li><label><input type="checkbox" data-f19="none"' + (f[g.k].none ? " checked" : "") + "><span><b>" + NONE + "</b></span></label></li></ul>";
      }
      if (at > 0 || f.now === "yes") { var ok = done(at), left = 0; for (i = 0; i < LAST; i++) if (i !== at && !done(i)) left++; h += '<div class="acts"><button type="button" class="btn go wide" id="f19go"' + (ok ? "" : " disabled") + ">" + (!ok ? "Tick an option to continue" : left ? "Continue" : "Show the text") + "</button></div>"; }
      return h;
    }
    if (!edited) text = make(f);
    h += '<label class="lab" for="f19out">Generated text</label><p>Edit it here if needed, then copy it across.</p>' + (stale ? '<div class="box nt">' + I.note + "<p>You changed an answer after you edited the text. Rebuild the text to include the change. This replaces your edits.</p></div>" : "") + '<textarea class="det out19" id="f19out" rows="12">' + H(text) + "</textarea>";
    h += '<div class="acts"><button type="button" class="btn go wide" id="f19copy">' + I.copy + "Copy text</button>" + '<button type="button" class="btn" id="f19build"' + (edited ? "" : " hidden") + ">Rebuild from answers</button></div>";
    return h + '<h2 class="sec">Your answers</h2><p>Tap an answer to change it.</p>' + path + '<div class="acts"><button type="button" class="btn" id="f19new">Clear the 1-9’s</button></div>';
  }
  return {
    page: page, make: make, groups: G, blank: blank, text: function () { return text; },
    now: function (v) { if (f.now !== v) changed(); f.now = v; if (v === "no") { at = forward(); return true; } return false; },
    tick: function (j, on) { var x = f[G[at - 1].k]; changed(); if (j === "none") { x.none = on; if (on) x.sel = {}; } else { x.sel[j] = on; if (on) x.none = false; } },
    detail: function (j, v) { changed(); if (j === "now") f.nowD = v; else f[G[at - 1].k].det[j] = v; },
    go: function () { at = forward(); }, open: function (i) { at = i; armed = false; },
    edit: function (v) { var first = !edited; text = v; edited = true; return first; }, build: function () { edited = stale = false; },
    clear: function () { if (!armed) { armed = true; return false; } f = blank(); at = 0; text = ""; edited = stale = armed = false; return true; }
  };
})();
