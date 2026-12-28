/* Drink & drug driving: from a test, a result, signs of impairment or a refusal to the offence, the penalty and what to do next.
   Read on 28 December 2026 against the Acts and Regulations listed in SRC. tools/flowcheck.js tests every path and compares the penalties with the guide. */
"use strict";
var DRINK = (function (FLOW) {
  var SRC = "Road Traffic Act 1974 (14-u0-00, as at 28 Oct 2026); Road Traffic (Administration) Regulations 2014 (00-ay0-00, as at 9 Jul 2026); Road Traffic (Authorisation to Drive) Act 2008 (01-o0-00, as at 28 Oct 2026) and Regulations (00-bc0-00, as at 1 Dec 2026); Young Offenders Act 1994 (07-w0-00, as at 31 Dec 2025)";
  function m(pu) { return "$" + String(pu * 50).replace(/\B(?=(\d{3})+$)/g, ","); }                    /* 1 PU = $50 */
  function band(t, b) { for (var i = t.length - 1; i > -1; i--) if (b >= t[i][0]) return t[i]; }

  /* fines in penalty units: [min, max, months off the road, months in prison instead]. P = permanent. n first, 1 second, 2 subsequent,
     a = first, with a previous s.64; b = first, with a previous s.64B(3) */
  var P = "P", T64 = [[80, { n: [15, 45, 6], 1: [32, 45, 8], 2: [32, 45, 10] }], [90, { n: [17, 45, 7], 1: [34, 45, 10], 2: [34, 45, 13] }], [110, { n: [20, 45, 8], 1: [36, 60, 14], 2: [36, 60, 17] }], [130, { n: [23, 45, 9], 1: [48, 75, 18], 2: [48, 90, 30] }]];
  var T64B = [[80, { n: [23, 68, 9], 1: [48, 68, 12], 2: [48, 68, 15] }], [90, { n: [26, 68, 11], 1: [51, 68, 15], 2: [51, 68, 20] }], [110, { n: [30, 68, 12], 1: [54, 90, 21], 2: [54, 90, 26] }], [130, { n: [35, 68, 14], 1: [72, 113, 27], 2: [72, 135, 42] }]];
  var DUI1 = { n: [34, 75, 10], a: [48, 75, 18], b: [54, 75, 27], 1: [63, 105, 30, 9], 2: [63, 150, P, 18] }, DUI2 = { n: [41, 113, 15], a: [48, 113, 18], b: [72, 113, 27], 1: [95, 158, 42, 9], 2: [95, 225, P, 18] }, IMP = { n: [34, 75, 10], 1: [63, 105, 30, 9], 2: [63, 150, P, 18] };
  function first(b) { return b < 70 ? { n: [0, 25, 0], p: [0, 25, 0], 1: [25, 40, 6], 2: [25, 40, 8] } : { n: [0, 25, 0], p: [0, 25, 0], 1: [30, 40, 8], 2: [30, 40, 10] }; }

  /* each offence: t title, s section, ar arrest section, dn disqualification notice, h history question, c what counts, pen(bac), lk guide entry, sc on Schedule 1 YOA, il interlock offence every time */
  var O = {
    dui: { t: "DUI: alcohol", s: "s.63(1)(a) RTA", ar: "s.63(3A) RTA", dn: 1, h: "dui", c: "s.63, 64AB, 67, 67AA or 67AD(6)", pen: function () { return DUI1; }, lk: ["ss-dui", "ss-penalty-table-court-penalties-for-drink-driving-"], sc: 1, il: 1 },
    duid: { t: "DUI: alcohol and a drug", s: "s.63(2) RTA", ar: "s.63(3A) RTA", dn: 1, h: "dui", c: "s.63(2), 64AB, 67, 67AA or 67AD(6)", pen: function () { return DUI2; }, lk: ["ss-dui-with-prescribed-illicit-drug", "ss-penalty-table-court-penalties-for-drink-drug-dri"], sc: 1, il: 1 },
    e08: { t: "0.08 or above", s: "s.64(1) RTA", ar: "s.64(1) RTA", dn: 1, h: "std", c: "s.63, 64, 64B(3), 67 or 67AD(4) or (6)", pen: function (b) { return band(T64, b)[1]; }, lk: ["ss-excess-0-08", "ss-penalty-table-court-penalties-for-drink-driving-"], sc: 1 },
    e05: { t: "0.05 or above", s: "s.64AA(1) RTA", h: "inf", c: "s.63, 64, 64AA, 64B, 67 or 67AD", pen: first, lk: ["ss-excess-0-05", "ss-no-traffic-infringements-for-previous-offence", "ss-penalty-table-bac-of-0-05-0-08-first-offence-inf"], sc: 1 },
    e02: { t: "0.02 or above, zero limit applies", s: "s.64A(1) RTA", v: "s.64A(4) RTA", pen: function () { return { n: [8, 15, 3] }; }, lk: ["ss-excess-0-02", "ss-penalty-table-person-subject-to-a-zero-bac"], sc: 1 },
    e00: { t: "Any alcohol, zero limit applies", s: "s.64AAA(1) RTA", v: "s.64AAA(2) RTA", pen: function () { return { n: [8, 15, 0] }; }, lk: ["ss-excess-0-00", "ss-penalty-table-person-subject-to-a-zero-bac"] },
    d08: { t: "0.08 or above with an illicit drug", s: "s.64B(3) RTA", ar: "s.64B(6) RTA", dn: 1, h: "std", c: "s.63, 64, 64AB, 64B(3), 67, 67AA or 67AD(4) or (6)", pen: function (b) { return band(T64B, b)[1]; }, lk: ["ss-excess-0-08-with-prescribed-illicit-drug", "ss-penalty-table-court-penalties-for-drink-drug-dri"], sc: 1 },
    d05: { t: "0.05 or above with an illicit drug", s: "s.64B(1) RTA", ar: "s.64B(6) RTA", h: "std", c: "s.63, 64, 64AA, 64AB, 64AC, 64B, 67, 67AA or 67AD", pen: function (b) { return b < 70 ? { n: [0, 38, 3], 1: [38, 60, 9], 2: [38, 60, 12] } : { n: [0, 38, 3], 1: [45, 60, 12], 2: [45, 60, 15] }; }, lk: ["ss-excess-0-05-with-prescribed-illicit-drug", "ss-penalty-table-court-penalties-for-drink-drug-dri"], sc: 1 },
    d02: { t: "0.02 or above with an illicit drug, zero limit applies", s: "s.64C(4) RTA", h: "two", c: "s.63, 64, 64AA, 64A, 64AAA, 64AB, 64AC, 64B, 64C, 67, 67AA, 67AB, 67AC or 67AD", pen: function () { return { n: [12, 38, 6], 1: [38, 60, 10] }; }, lk: ["ss-excess-0-02-with-prescribed-illicit-drug", "ss-penalty-table-court-penalties-for-drink-drug-dri"], sc: 1 },
    d00: { t: "Any alcohol with an illicit drug, zero limit applies", s: "s.64C(1) RTA", h: "two", c: "s.63, 64, 64AA, 64A, 64AAA, 64AB, 64AC, 64B, 64C, 67, 67AA, 67AB, 67AC or 67AD", pen: function () { return { n: [12, 38, 3], 1: [38, 60, 9] }; }, lk: ["ss-excess-0-00-with-prescribed-illicit-drug", "ss-penalty-table-court-penalties-for-drink-drug-dri"], sc: 1 },
    drug: { t: "Prescribed illicit drug in oral fluid or blood", s: "s.64AC RTA", h: "two", c: "s.64AB, 64AC, 64B, 64C, 67AB or 67AD", pen: function () { return { n: [0, 25, 0], 1: [25, 40, 6] }; }, lk: ["ss-driving-with-prescribed-illicit-drug-in-oral-flu"], sc: 1 },
    r15: { t: "0.15 or above, and refused or failed the drug test requirement", s: "s.67AD(6) RTA", ar: "s.67AE(1) RTA", dn: 1, h: "dui", c: "s.63, 64AB, 67, 67AA or 67AD(6)", pen: function () { return DUI2; }, lk: ["ss-driving-under-the-influence-of-alcohol-and-faili"], sc: 1, il: 1, rf: 1 },
    r08: { t: "0.08 or above, and refused or failed the drug test requirement", s: "s.67AD(4) RTA", ar: "s.67AE(1) RTA", dn: 1, h: "std", c: "s.63, 64AB, 64B(3), 67, 67AA or 67AD(4) or (6)", pen: function (b) { return band(T64B, b)[1]; }, lk: ["ss-driving-under-the-influence-of-alcohol-and-faili"], sc: 1, rf: 1 },
    r05: { t: "0.05 or above, and refused or failed the drug test requirement", s: "s.67AD(2) RTA", ar: "s.67AE(1) RTA", h: "std", c: "s.63, 64AB, 64B, 67, 67AA or 67AD", pen: function (b) { return b < 70 ? { n: [0, 38, 3], 1: [38, 60, 9], 2: [38, 60, 12] } : { n: [0, 38, 3], 1: [38, 60, 12], 2: [38, 60, 15] }; }, lk: ["ss-driving-under-the-influence-of-alcohol-and-faili"], sc: 1, rf: 1 },
    r02: { t: "0.02 or above, zero limit, and refused or failed the drug test requirement", s: "s.67AC(4) RTA", ar: "s.67AE(1) RTA", h: "two", c: "s.63, 64, 64AA, 64AB, 64B, 67, 67AA, 67AB, 67AC or 67AD", pen: function () { return { n: [12, 38, 6], 1: [38, 60, 10] }; }, lk: ["ss-driving-under-the-influence-of-alcohol-and-faili"], sc: 1, rf: 1 },
    r00: { t: "Any alcohol, zero limit, and refused or failed the drug test requirement", s: "s.67AC(2) RTA", ar: "s.67AE(1) RTA", h: "two", c: "s.63, 64, 64AA, 64AB, 64B, 67, 67AA, 67AB, 67AC or 67AD", pen: function () { return { n: [12, 38, 3], 1: [38, 60, 9] }; }, lk: ["ss-driving-under-the-influence-of-alcohol-and-faili"], sc: 1, rf: 1 },
    ofl: { t: "Refused or failed to give oral fluid or blood, or to accompany", s: "s.67AB(1) RTA", ar: "s.67AB(2) RTA", h: "two", c: "s.63, 64AB, 64AC, 64B, 64C, 67, 67AA, 67AB, 67AC or 67AD", pen: function () { return { n: [0, 25, 0], 1: [25, 40, 6] }; }, lk: ["ss-failure-to-accompany-wait-provide-oral-fluid-or-"], sc: 1, rf: 1 },
    ba: { t: "Refused or failed to give breath or blood, or to accompany", s: "s.67(2) RTA", ar: "s.67(3A) RTA", dn: 1, h: "dui", c: "s.63, 67 or 67AD(6)", pen: function () { return DUI2; }, lk: ["ss-fail-to-comply-with-requirement-to-provide-sampl", "ss-fail-to-accompany"], sc: 1, il: 1, rf: 1 },
    as: { t: "Refused or failed a driver assessment, or its blood sample", s: "s.67AA(1) RTA", ar: "s.67AA(2) RTA", h: "std", c: "s.63, 64AB, 67, 67AA or 67AD(6)", pen: function () { return IMP; }, lk: ["ss-driving-whilst-drug-impaired"], sc: 1, rf: 1 },
    pre: { t: "Refused or failed a preliminary test", s: "s.67A(1) RTA", h: "two", c: "s.63, 64, 64AB, 64AC, 64B(3), 67, 67A, 67AA, 67AB or 67AD(4) or (6)", pen: function () { return { n: [9, 24, 3], 1: [18, 42, 6] }; }, lk: ["ss-offence-for-failing-to-provide-preliminary-breat"], sc: 1, rf: 1 }
  };

  /* the offence that fits a result */
  function pickOff(x) {
    var b = x.bac || 0, z = x.lim === "per" || x.lim === "veh", d = x.what === "ref" ? "ref" : x.drug;
    if (x.what === "ref" && x.rwhat !== "ofl") return { pb: "pre", po: "pre", ba: "ba", as: "as" }[x.rwhat];
    if (d === "pos") return b >= 150 ? "duid" : b >= 80 ? "d08" : b >= 50 ? "d05" : z && b >= 20 ? "d02" : z && b ? "d00" : "drug";
    if (d === "ref") return b >= 150 ? "r15" : b >= 80 ? "r08" : b >= 50 ? "r05" : z && b >= 20 ? "r02" : z && b ? "r00" : "ofl";
    return b >= 150 ? "dui" : b >= 80 ? "e08" : b >= 50 ? "e05" : z && b >= 20 ? "e02" : z && b ? "e00" : "";
  }
  function needLim(x) { return x.bac > 0 && x.bac < 80 && !x.lim; }
  function next(x) {
    if (!x.what) return "what";
    if (x.what === "pre") { if (!x.ptest) return "ptest"; if (x.ptest === "ora") return x.ores ? null : "ores"; if (x.bac == null) return "bac"; return x.bac > 0 && x.bac < 50 && !x.lim ? "lim" : null; }
    if (x.what === "imp") return x.sus ? null : "sus";
    if (x.what === "ref") { if (!x.rwhat) return "rwhat"; if (x.rwhat === "ba" && !x.inj) return "inj"; if (x.rwhat === "ofl") { if (x.bac == null) return "bac"; if (needLim(x)) return "lim"; } if (x.inj === "warn") return null; }
    else { if (x.bac == null) return "bac"; if (needLim(x)) return "lim"; if (!x.drug) return "drug"; }
    var o = pickOff(x); return o && O[o].h && !x.hist ? "hist" : null;
  }
  function ask(k, x) {
    var o;
    if (k === "hist") {
      o = O[pickOff(x)];
      return { q: "What previous offences count?", hint: "These count: " + o.c + " RTA.", opts: o.h === "inf" ? [["n", "None", "No notice or conviction under s.63, 64, 64A, 64AA, 67 or 67A"], ["1", "One"], ["2", "Two or more"], ["p", "Only a past notice, or s.64A or 67A", "WAPOL policy: court brief, no infringement"]] : o.h === "dui" ? [["n", "None"], ["a", "None, but a previous 0.08 offence", "s.64 RTA"], ["b", "None, but a previous 0.08 with a drug", "s.64B(3) RTA"], ["1", "One"], ["2", "Two or more"]] : o.h === "two" ? [["n", "None"], ["1", "One or more"]] : [["n", "None"], ["1", "One"], ["2", "Two or more"]] };
    }
    return {
      what: { q: "What do you have?", opts: [["pre", "A preliminary test", "Roadside breath or oral fluid"], ["res", "An evidentiary result", "Breath analysis, oral fluid or blood"], ["imp", "Signs of impairment", "You suspect DUI, or a driver affected by drugs"], ["ref", "A refusal or failure", "They did not give a sample, do a test or accompany you"]] },
      ptest: { q: "Which preliminary test?", opts: [["bre", "Breath"], ["ora", "Oral fluid"]] },
      ores: { q: "What did the oral fluid test show?", opts: [["pos", "Positive for a prescribed illicit drug"], ["neg", "Negative"]] },
      bac: { q: x.what === "pre" ? "What was the preliminary reading?" : x.what === "ref" ? "What did the breath analysis show?" : "What was the alcohol reading?", type: "read", zero: x.what === "pre" ? "No alcohol, 0.000" : x.what === "ref" ? "No alcohol, or no breath analysis" : "No alcohol, or not tested" },
      lim: { q: "Does a zero limit apply?", opts: [["none", "No, the 0.05 limit applies"], ["per", "Yes, because of the driver", "Learner, novice (licensed for less than 2 years in total), extraordinary licence, alcohol offender, or disqualified or cancelled for DUI, a refusal or a repeat 0.08, now or in the last 3 years"], ["veh", "Yes, because of the vehicle", "Seats more than 12 and carrying passengers, carrying passengers for hire or reward, GCM of 22.5 t or more, or carrying dangerous goods"]] },
      drug: { q: "What about drugs?", opts: [["none", "Not tested, or nothing found"], ["pos", "A prescribed illicit drug was found", "In oral fluid or blood"], ["ref", "They refused or failed the drug test requirement", "No oral fluid or blood sample, or did not accompany you"]] },
      sus: { q: "What do you think is affecting them?", opts: [["alc", "Alcohol, or alcohol and drugs"], ["dru", "Drugs, or something other than alcohol alone"]] },
      rwhat: { q: "What did they refuse or fail to do?", opts: [["pb", "Preliminary breath test"], ["ba", "Breath analysis or blood", "Or to accompany you for it"], ["po", "Preliminary oral fluid test"], ["ofl", "Oral fluid or blood sample for drugs", "Or to accompany you for it"], ["as", "Driver assessment for drugs", "Or its blood sample, or to accompany you for it"]] },
      inj: { q: "Did an incident kill or injure someone else?", opts: [["no", "No"], ["warn", "Yes, and police gave the warning", "Told them about the death or injury, and explained the consequences of refusing"], ["not", "Yes, but nobody gave the warning"]] }
    }[k];
  }

  function money(p) { return p[0] ? m(p[0]) + " to " + m(p[1]) : "Up to " + m(p[1]); }
  function off(p) { return p[2] === P ? "Permanent" : p[2] ? "At least " + p[2] + " months" : "No minimum"; }
  function points(b) { var n = b < 60 ? 3 : b < 70 ? 4 : 5; return [n, n * 2]; }
  function arrest(o) { return o.ar ? { c: "is", i: "cuffs", h: "Arrest", yn: "Yes, you may", u: ["No warrant needed. {" + o.ar + "}"] } : { c: "", i: "cuffs", h: "Arrest", yn: "Only if a condition is met", u: ["The RTA gives no arrest power for this offence. One of the s.128(3) conditions must apply. {s.128(3) CIA}"], l: ["ss-cia-non-serious-offences"] }; }
  function dn() { return { c: "is nx", i: "drive", h: "Disqualification notice", yn: "Yes, you may give one", u: ["Give it to them in person. It takes effect at once and lasts 2 months. {s.71C(2), (3) RTA}", "Give it within 10 days of the driving or refusal. If police took blood, count 10 days from the day you get the result. {s.71C(6) RTA}", "Lay the charge within 1 month, or you must revoke the notice. {s.71E(1) RTA}"], l: ["ss-disqualification-by-a-police-officer-disqualific"] }; }

  function out(x) {
    if (x.what === "pre") return x.ptest === "bre" ? preBreath(x) : preOral(x);
    if (x.what === "imp") return x.sus === "alc" ? susAlcohol() : susDrugs();
    if (x.inj === "warn") return crime();
    var id = pickOff(x), b = x.bac || 0;
    if (!id) return nothing(x);
    var o = O[id], h = x.hist || "n", p = o.pen(b)[h], ref = x.lim === "veh" && o.v ? o.v : o.s, cards = [], inf = id === "e00" || (id === "e05" && h === "n"), pos = id === "e05" ? points(b) : null, l = [], tested = x.bac != null && b > 0;
    /* penalty */
    l = [["Fine", "", money(p)]]; if (p[3]) l.push(["Or prison", "Instead of the fine", p[3] + " months", "ct"]);
    l.push(["Disqualification", "", off(p), p[2] ? "ct" : ""]);
    cards.push({ c: "pe", i: "off", h: inf ? "Court penalty" : "Penalty", f: l, u: h === "a" ? ["At least 30 months off the road if they have two or more previous s.64 offences."] : h === "b" ? ["At least 42 months off the road if they have two or more previous s.64B(3) offences."] : [] });
    /* infringement */
    if (id === "e05" && h === "n") cards.push({ c: "in", i: "fine", h: "Infringement", yn: "Yes, once only", f: [["Amount", "{r.23 RT (Admin) Regs}", "$1,000"], ["Demerit points", "{r.65 RT (AtD) Regs}", String(pos[0])], ["Demerit points, holiday period", "", String(pos[1])]], l: ["ss-penalty-table-bac-of-0-05-0-08-first-offence-inf"] });
    else if (id === "e00") cards.push({ c: "in", i: "fine", h: "Infringement", yn: "Yes", f: [["Amount", "{r.23 RT (Admin) Regs}", "$400"], ["Demerit points", "{r.65 RT (AtD) Regs}", "3"]], l: ["ss-penalty-table-person-subject-to-a-zero-bac"] });
    else cards.push({ c: "in", i: "fine", h: "Infringement", yn: "No, court only", u: [id !== "e05" ? "This offence is not on the infringement list. {r.23 RT (Admin) Regs}" : h === "p" ? "WAPOL policy: no infringement after an earlier notice or conviction on that list." : "You can infringe this offence once only. Summons them for any later one. {r.23 RT (Admin) Regs}"], l: [id === "e05" && "ss-no-traffic-infringements-for-previous-offence"] });
    cards.push(arrest(o)); if (o.dn) cards.push(dn());
    /* keep them off the road */
    l = []; if (!o.rf || tested) l.push("You may require them to hand over their keys, if it is necessary and in their interest, another person’s or the public’s. {s.71B(1), (2) RTA}");
    if (x.drug === "pos") l.push("If an oral fluid test found the drug, you may give a prohibition notice: no driving for 24 hours. {s.71BA(1) RTA}");
    if (x.drug === "ref" || x.rwhat === "ofl" || x.rwhat === "po") l.push("You may give a prohibition notice: no driving for 24 hours. {s.71BA(1)(d) RTA}");
    if (tested && !o.dn && id !== "e00") l.push("No disqualification notice. The reading is under 0.08. {s.71C(1) RTA}");
    if (l.length) cards.push({ i: "drive", h: "Stop them driving", u: l, l: ["ss-seizure-of-keys", (x.drug === "pos" || x.drug === "ref" || x.rwhat === "ofl" || x.rwhat === "po") && "ss-driving-with-prescribed-illicit-drug-24hr-prohib"] });
    /* what to do next */
    l = [];
    if (x.rwhat === "pb") l.push("Now require a breath analysis or blood sample, and require them to accompany you for it. {s.66(2)(b) RTA}", "If they then refuse that, it is a separate offence with an arrest power. {s.67(2), (3A) RTA}");
    if (x.rwhat === "po") l.push("Now require an oral fluid sample, and require them to accompany you for it. {s.66D(1)(b) RTA}", "If they then refuse that, it is a separate offence with an arrest power. {s.67AB RTA}");
    if (x.inj === "not") l.push("Tell them you believe the vehicle was in an incident that killed or injured someone, explain the consequences, then make the requirement again. A refusal after that is a crime. {s.67(3) RTA}");
    if (x.rwhat === "as") l.push("If they refuse the assessment, you may still require blood. {s.66B(1)(b) RTA}");
    if (/^d0|^duid/.test(id)) l.push("Wait for the Chemistry Centre result before you start the prosecution. If it finds no illicit drug, charge the alcohol offence alone.");
    if (tested && x.what === "res" && x.drug === "none") l.push("You may also require a preliminary oral fluid test, whatever the reading. {s.66C(1) RTA}");
    if (id === "dui" || id === "duid") l.push("0.15 or above counts as DUI without other proof. {s.63(5) RTA}", "If they are in custody when you charge them, tell them at once that they may be examined by a medical practitioner of their choice, and may contact a lawyer and one other person. The medical right does not apply if police already took blood. {s.63(4) to (4b) RTA}");
    if (l.length) cards.push({ i: "speak", h: "Next", u: l, l: x.rwhat === "pb" ? ["ss-requirement-to-accompany-3", "ss-requirement-to-accompany"] : x.rwhat === "po" ? ["ss-requirement-to-accompany-2"] : x.inj === "not" ? ["ss-requirement-following-traffic-crash"] : /^d0|^duid/.test(id) ? ["ss-preliminary-oral-fluid-test-alcohol-drug-procedu"] : tested && x.drug === "none" ? ["ss-power-to-request-preliminary-oral-fluid-test"] : [] });
    /* check */
    l = [];
    if (tested) l.push("The reading stands as the level while driving if the sample was taken within 4 hours. For blood after a serious crash it is 12 hours. {s.71(2) RTA}");
    if (id === "e05" && (x.lim === "per" || x.lim === "veh")) l.push("The zero limit offence at 0.02 or above is also open: court only, $400 to $750 and at least 3 months off the road. {" + (x.lim === "veh" ? "s.64A(4)" : "s.64A(1)") + " RTA}");
    if (id === "e00" || id === "d00") l.push("It is a defence to prove the alcohol did not come from a drink, or from anything taken for its alcohol. {" + (id === "e00" ? "s.64AAA(3)" : "s.64C(2)") + " RTA}");
    if (x.lim === "veh" && /^e0[02]$/.test(id)) l.push("Some emergency drivers responding to an incident are exempt. {" + (id === "e00" ? "s.64AAA(2A)" : "s.64A(4A)") + " RTA}");
    if (x.lim === "per" && p[2]) l.push("If the court disqualifies a novice driver, their licence is cancelled.");
    if (o.rf) l.push("It is a defence if they had a substantial reason for refusing, other than to avoid giving evidence. {" + (id === "ba" ? "s.67(5)" : id === "as" ? "s.67AA(5)" : id === "ofl" ? "s.67AB(5)" : id === "pre" ? "s.67A(5)" : "s.67AE(3)") + " RTA}");
    if (x.rwhat === "pb") l.push("It is also a defence if they later gave breath or blood for analysis. {s.67A(6) RTA}");
    if (o.il) l.push("A conviction puts them in the alcohol interlock scheme."); else if (/^(e08|e05|e02|d08|d05|d02|r08|r05|r02)$/.test(id)) l.push("A conviction can put them in the alcohol interlock scheme if they had a relevant conviction in the 5 years before it.");
    l.push(o.sc ? "Under 18: no caution and no juvenile justice team referral. This is a Schedule 1 offence. {s.22(3), 25(1) YOA}" : "Under 18: this offence is on neither Schedule, so a caution is open. {s.22(1) YOA}");
    cards.push({ c: "pe nx", i: "flag", h: "Check", u: l, l: [(o.il || /interlock/.test(l.join())) && "ss-alcohol-interlock", x.lim === "per" && "ss-novice-drivers", "young"] });
    cards.push({ i: "note", h: "In the guide", l: o.lk });
    return { hd: ["Offence", o.t, "{" + ref + "}" + (x.bac != null && (x.what !== "ref" || b) ? " Reading " + FLOW.show(b) + "." : "")], cards: cards };
  }
  function nothing(x) {
    return { hd: ["Offence", "None on this result", "Reading " + FLOW.show(x.bac) + ", and no illicit drug found."], cards: [
      { i: "note", h: "Before you let them go", u: ["If you still suspect DUI, you may require breath for analysis or blood. {s.66(2)(c) RTA}", "If breath analysis does not explain how they are driving or behaving, you may require blood. {s.66(11) RTA}", "If you have reasonable grounds to believe something other than alcohol alone impairs them, you may require a driver assessment. {s.66A(1) RTA}", "You may require a preliminary oral fluid test, whatever the reading. {s.66C(1) RTA}"], l: ["ss-driving-whilst-drug-impaired", "ss-power-to-request-preliminary-oral-fluid-test", "ss-dui"] }] };
  }
  function limits(a) { return { c: "is nx", i: "flag", h: "Time limits", u: a }; }
  function preBreath(x) {
    var b = x.bac, z = x.lim === "per" || x.lim === "veh", go = b >= 50 || (b > 0 && z);
    if (!go) return { hd: ["What to do", "No breath analysis on this reading", "Preliminary reading " + FLOW.show(b) + ". " + (b ? "It is under 0.05 and no zero limit applies." : "No alcohol shown.")], cards: [
      { i: "note", h: "You can still", u: ["Require a preliminary oral fluid test, whatever the reading. {s.66C(1) RTA}", "Require breath for analysis or blood if you have reasonable grounds to believe they were DUI. {s.66(2)(c) RTA}", "Require a driver assessment if you have reasonable grounds to believe something other than alcohol alone impairs them. {s.66A(1) RTA}"], l: ["ss-power-to-request-preliminary-oral-fluid-test", "ss-driving-whilst-drug-impaired"] }] };
    return { hd: ["What to do", "Require a breath analysis", "Preliminary reading " + FLOW.show(b) + ". {" + (b >= 50 ? "s.66(2)(a)(i)" : "s.66(2)(a)(ii)") + " RTA}"], cards: [
      { i: "speak", h: "Next", u: ["Require them to give a sample of breath for analysis, to accompany you to a police station or other place, and to wait there. {s.66(2) RTA}", "If their physical condition stops them giving breath, require blood. {s.66(4), (5) RTA}", "You may require an oral fluid test as well, at the roadside or the station. {s.66C(1) RTA}"], l: ["ss-requirement-to-accompany-3", "ss-requirement-to-accompany", "ss-blood-requirement"] },
      limits(["Breath analysis: within 4 hours of the driving. {s.66(4)(b) RTA}", "Blood: within 4 hours. {s.66(6) RTA}", "Blood after a crash that killed someone, or hurt them badly enough to need hospital: within 12 hours. {s.66(7) to (8) RTA}"]),
      { c: "is", i: "cuffs", h: "If they refuse", u: ["You may arrest without a warrant, and give a disqualification notice. {s.67(2), (3A), 71C(1)(b) RTA}", "Choose “A refusal or failure” at the first question for the penalties."], l: ["ss-fail-to-comply-with-requirement-to-provide-sampl"] },
      { i: "note", h: "After the analysis", u: ["Come back, choose “An evidentiary result” and enter the reading."] }] };
  }
  function preOral(x) {
    if (x.ores === "neg") return { hd: ["What to do", "No oral fluid sample needed", "The preliminary test showed no prescribed illicit drug."], cards: [{ i: "note", h: "You can still", u: ["Require a driver assessment if you have reasonable grounds to believe something other than alcohol alone impairs them. The oral fluid test finds prescribed illicit drugs only. {s.66A(1) RTA}"], l: ["ss-driving-whilst-drug-impaired"] }] };
    return { hd: ["What to do", "Require an oral fluid sample", "The preliminary test showed a prescribed illicit drug. {s.66D(1)(a) RTA}"], cards: [
      { i: "speak", h: "Next", u: ["Require them to give oral fluid for drug testing, to accompany you to a place, and to wait there. {s.66D(1) RTA}", "If their physical condition stops them giving oral fluid, require blood. {s.66E(1) RTA}", "If the second test also shows the drug, you may give a prohibition notice: no driving for 24 hours. {s.71BA(1)(a) RTA}"], l: ["ss-requirement-to-accompany-2", "ss-blood-sample-instead-of-oral-fluid-sample", "ss-driving-with-prescribed-illicit-drug-24hr-prohib"] },
      limits(["Oral fluid: within 4 hours of the driving. {s.66D(3)(a) RTA}", "Blood instead: within 4 hours. {s.66E(4) RTA}"]),
      { c: "is", i: "cuffs", h: "If they refuse", u: ["You may arrest without a warrant. {s.67AB(2) RTA}", "You may give a prohibition notice. {s.71BA(1)(d) RTA}"], l: ["ss-failure-to-accompany-wait-provide-oral-fluid-or-"] }] };
  }
  function susAlcohol() {
    return { hd: ["What to do", "Require breath for analysis, or blood", "You need reasonable grounds to believe they committed DUI. No preliminary test needed. {s.66(2)(c) RTA}"], cards: [
      { i: "speak", h: "Next", u: ["Require breath for analysis, and require them to accompany you and wait. {s.66(2) RTA}", "If the analysis shows no alcohol, or not enough to explain what you see, you may require blood. {s.66(11) RTA}", "Without a reading of 0.15 or above, you need visual evidence that they could not control the vehicle, and expert opinion that alcohol or drugs caused it."], l: ["ss-requirement-to-accompany-3", "ss-blood-requirement", "ss-dui"] },
      { c: "is", i: "cuffs", h: "Arrest", yn: "Yes, you may", u: ["DUI: no warrant needed. {s.63(3A) RTA}"] },
      limits(["Breath and blood: within 4 hours of the driving. {s.66(4), (6), (12) RTA}"]),
      { i: "off", h: "What you must prove", u: ["The alcohol or drugs left them incapable of proper control of the vehicle. {s.63(1), (2) RTA}", "0.15 or above proves it without more. {s.63(5) RTA}"] },
      { i: "note", h: "After the analysis", u: ["Come back, choose “An evidentiary result” and enter the reading."] }] };
  }
  function susDrugs() {
    return { hd: ["What to do", "Require a driver assessment", "You need reasonable grounds to believe something other than alcohol alone impairs them. {s.66A(1) RTA}"], cards: [
      { i: "speak", h: "Next", u: ["Require them to do the assessment, to wait, and to leave the vehicle. {s.66A(1), (3), (4) RTA}", "Require blood, and require them to accompany you, if the assessment shows drug impairment, they refuse it, or their physical condition stops them doing it. {s.66B(1) RTA}", "Record it on Form 4, Assessment of Driver’s Conduct, Condition and Appearance."], l: ["ss-driving-whilst-drug-impaired"] },
      limits(["Assessment: within 4 hours of the driving. {s.66A(6)(a) RTA}", "Blood: within 4 hours. {s.66B(4) RTA}"]),
      { c: "is", i: "cuffs", h: "Arrest", yn: "Yes, you may", u: ["Driving while impaired by drugs: no warrant needed. {s.64AB(1) RTA}", "DUI by drugs: no warrant needed. {s.63(3A) RTA}", "Refusing the assessment or the blood sample: no warrant needed. {s.67AA(2) RTA}"] },
      { c: "pe", i: "off", h: "Penalty, impaired by drugs", f: [["First offence", "At least 10 months off the road", money(IMP.n)], ["Second", "Or 9 months in prison. At least 30 months off the road", money(IMP[1])], ["Third or later", "Or 18 months in prison. Permanent disqualification", money(IMP[2])]], p: "{s.64AB(2) RTA}" },
      { c: "pe nx", i: "flag", h: "Check", u: ["If you cannot show impairment, an illicit drug in oral fluid or blood is its own offence. {s.64AC RTA}", "It is a defence to prove all of this: the drug was prescribed or given for treatment, any packaging had no warning about driving, and they could not reasonably have known its effect. {s.64AB(8) RTA}", "Under 18: no caution and no juvenile justice team referral. {s.22(3), 25(1) YOA}"], l: ["ss-driving-with-prescribed-illicit-drug-in-oral-flu", "young"] }] };
  }
  function crime() {
    return { hd: ["Offence", "Refused after a crash that killed or injured someone", "{s.67(3) RTA} This is a crime."], cards: [
      { c: "pe", i: "off", h: "Penalty", f: [["Prison", "", "14 years", "ct"], ["Disqualification", "", "At least 2 years", "ct"], ["Dealt with summarily", "Only if nobody died. At least 18 months off the road", "18 months or $8,000"]] },
      { c: "is", i: "cuffs", h: "Arrest", yn: "Yes, you may", u: ["No warrant needed. {s.67(3A) RTA}"] }, dn(),
      { i: "speak", h: "What you must prove", u: ["You made the requirement.", "You told them you believed the vehicle was in an incident that killed someone, or caused them grievous or bodily harm.", "You explained the consequences of refusing. {s.67(3)(b) RTA}"], l: ["ss-requirement-following-traffic-crash"] },
      { c: "pe nx", i: "flag", h: "Check", u: ["You may require blood within 12 hours if the crash killed someone or hurt them badly enough to need hospital. {s.66(7) to (8) RTA}", "It is a defence if they had a substantial reason for refusing, other than to avoid giving evidence. {s.67(5) RTA}", "Under 18: no caution and no juvenile justice team referral. {s.22(3), 25(1) YOA}"], l: ["ss-fail-to-comply-with-requirement-to-provide-sampl", "young"] }] };
  }

  /* the quick guide */
  function guide(H, I, T, R) {
    var line = FLOW.liner(H, R), c = function (x) { return FLOW.card(x, H, I, T, line); }, sec = function (t, a) { return '<h2 class="sec">' + H(t) + '</h2><div class="card">' + a.map(c).join("") + "</div>"; };
    return sec("Which offence?", [
        { c: "", h: "Alcohol only", f: [["0.15 or above", "{s.63(1) RTA} DUI", "Court", "ct"], ["0.08 to under 0.15", "{s.64(1) RTA}", "Court", "ct"], ["0.05 to under 0.08", "{s.64AA RTA}", "$1,000 first offence"], ["0.02 to under 0.05, zero limit", "{s.64A(1), (4) RTA}", "Court", "ct"], ["Under 0.02, zero limit", "{s.64AAA RTA}", "$400"]] },
        { c: "", h: "With a prescribed illicit drug", f: [["0.15 or above", "{s.63(2) RTA} DUI", "Court", "ct"], ["0.08 to under 0.15", "{s.64B(3) RTA}", "Court", "ct"], ["0.05 to under 0.08", "{s.64B(1) RTA}", "Court", "ct"], ["0.02 to under 0.05, zero limit", "{s.64C(4) RTA}", "Court", "ct"], ["Under 0.02, zero limit", "{s.64C(1) RTA}", "Court", "ct"], ["Drug only", "{s.64AC RTA}", "Court", "ct"]] }]) +
      '<div class="acts"><a class="btn go wide" href="#drink">Start the workflow</a></div>' +
      sec("Who has a zero limit?", [
        { i: "people", h: "The driver", u: ["Learners and novice drivers: licensed for less than 2 years in total. {s.40(2) RT (AtD) Act}", "Extraordinary licence holders.", "Alcohol offenders, including interlock drivers. {r.69C RT (AtD) Regs}", "Disqualified for DUI, for refusing breath analysis or blood, or for a repeat 0.08 offence, now or in the last 3 years. {s.64A(2), (3) RTA}", "Licence cancelled because a court disqualified them. {s.64A(2)(d) RTA}"], l: ["ss-excess-0-02"] },
        { i: "drive", h: "The vehicle", u: ["Seats more than 12 adults and is carrying passengers.", "Carrying passengers for hire or reward.", "GCM of 22.5 t or more.", "Carrying dangerous goods, in a prescribed class of vehicle. {s.64A(5) RTA}"] }]) +
      sec("How long do you have?", [limits(["Breath analysis, blood, oral fluid and driver assessment: within 4 hours of the driving. {s.66, 66A, 66B, 66D, 66E RTA}", "Blood after a crash that killed someone, or hurt them badly enough to need hospital: within 12 hours. {s.66(8) RTA}", "Disqualification notice: within 10 days. Charge within 1 month of giving it. {s.71C(6), 71E(1) RTA}"])]) +
      sec("Can you arrest?", [
        { c: "is", i: "cuffs", h: "Yes, without a warrant", u: ["DUI. {s.63(3A) RTA}", "0.08 or above. {s.64(1) RTA}", "Impaired by drugs. {s.64AB(1) RTA}", "0.05 or above with an illicit drug. {s.64B(6) RTA}", "Refusing breath analysis, blood, oral fluid, an assessment, or to accompany you. {s.67(3A), 67AA(2), 67AB(2), 67AE(1) RTA}"] },
        { c: "", i: "cuffs", h: "Only if a s.128(3) condition applies", u: ["0.05 to under 0.08. {s.64AA RTA}", "Zero limit offences, with or without a drug. {s.64A, 64AAA, 64C RTA}", "Illicit drug in oral fluid or blood. {s.64AC RTA}", "Refusing a preliminary test. {s.67A RTA}"], l: ["ss-cia-non-serious-offences"] }]) +
      sec("Keep them off the road", [
        { c: "is nx", i: "drive", h: "Disqualification notice: 2 months", u: ["DUI, or 0.08 or above, on a breath or blood analysis.", "Refusing breath analysis, blood or to accompany you.", "0.08 or above and failing the drug test requirement. {s.71C(1) RTA}"], l: ["ss-disqualification-by-a-police-officer-disqualific"] },
        { i: "drive", h: "Prohibition notice: 24 hours", u: ["Oral fluid test shows a prescribed illicit drug, or they refuse one. {s.71BA(1) RTA}", "Driving in breach: $600 infringement. {r.23 RT (Admin) Regs}"], l: ["ss-driving-with-prescribed-illicit-drug-24hr-prohib"] },
        { i: "drive", h: "Take the keys", u: ["When you suspect a drink or drug driving offence and it is necessary. {s.71B RTA}"], l: ["ss-seizure-of-keys"] }]) +
      sec("Also covered by the guide", [{ i: "note", h: "Special cases", u: ["Driving instructors have their own limits. {s.62B, 62C RTA}", "An e-scooter is a motor vehicle for these offences. A legal e-bike is not."], l: ["ss-driving-instructor-alcohol-drugs", "ride", "ss-alcohol-interlock", "ss-rise-and-fall-of-alcohol-in-the-blood"] }]) +
      '<p class="foot">Law checked on 28 December 2026: ' + H(SRC) + ".</p>";
  }
  var F = FLOW.make({ next: next, ask: ask, out: out, more: ["drinkguide", "Quick guide"] });
  F.guide = guide; F.OFF = O; F.pickOff = pickOff; F.SRC = SRC; return F;
})(typeof FLOW !== "undefined" ? FLOW : require("./flow.js"));
if (typeof module !== "undefined") module.exports = DRINK;
