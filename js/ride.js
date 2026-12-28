/* E-scooters & e-bikes: what the device is in law, the offences, whether to seize it, and how to deal with the rider.
   Two parts: a workflow (questions, then an outcome) and a quick guide.
   Checked on 28 December 2026 against the Acts and Regulations listed in SRC. tools/ridecheck.js tests every path and amount.
   {x} is a section reference. Answers live in memory only and go when the app closes. */
"use strict";
var RIDE = (function () {
  var SRC = "Road Traffic Code 2000 (05-aa0-00, as at 14 May 2026); Road Traffic Act 1974 (14-u0-00, as at 28 Oct 2026); Road Traffic (Administration) Act 2008 (02-m0-00, as at 10 Jan 2025) and Regulations (00-ay0-00, as at 9 Jul 2026); Road Traffic (Authorisation to Drive) Regulations 2014 (00-bc0-00, as at 1 Dec 2026); Road Traffic (Vehicles) Act 2012 (01-j0-00, as at 7 Oct 2024) and Regulations (01-aw0-00, as at 12 Nov 2026); Young Offenders Act 1994 (07-w0-00, as at 31 Dec 2025); Control of Vehicles (Off-road Areas) Act 1978 (05-n0-01, as at 28 Jun 2026)";
  var NAME = { erd: "Electric rideable device (ERD)", papc: "Power assisted pedal cycle", ms: "Motorised scooter", mv: "Unlicensed motor vehicle" };
  var LIM = [["v", "The motor can take it past 25 km/h", "On level ground, without help from the rider"], ["s", "Bigger than 1250 x 700 x 1350 mm", "Length, width, height"], ["w", "Heavier than 25 kg", "Without the rider or a load"], ["p", "Built for more than one person"], ["b", "No effective stopping system", "Brakes, gears or motor control"]];
  var BL = [["o250", "Motor output over 250 W", "Add all motors together"], ["o200", "Motor output over 200 W and not a pedalec", "A pedalec meets EN 15194. Its motor stops helping at 25 km/h."], ["ped", "Not built to be pedalled", "For example, no working pedals"]];
  var KL = [["w200", "Motor output over 200 W", "Add all motors together"], ["v10", "The motor can take it past 10 km/h", "On level ground, without help from the rider"], ["cert", "No maker’s power rating on the motor", "It must be on a plate or engraved"]];
  var AGE = [["u16", "Under 16"], ["16", "16 or 17"], ["ad", "18 or over"]];
  var LIC = [["none", "None, never held one"], ["car", "Car or truck licence", "Class C, LR, MR, HR, HC or MC"], ["moto", "Motorcycle licence", "Class R"], ["lost", "Disqualified, suspended, cancelled or refused"], ["fine", "Fines suspension"], ["other", "Expired, learner, interstate or overseas"]];
  var PATH = [["path", "Footpath, shared path or bicycle path"]], PARK = [["park", "Park, beach, car park or other public place", "Not part of a road"]];
  var SPD = [["r50", "Road with a limit of 50 km/h or less"], ["r70", "Road with a limit over 50 and up to 70 km/h"], ["r80", "Road with a limit over 70 km/h"]];
  /* what else the officer saw: [key, label, detail, classes it applies to, needs a road] */
  var SEEN = [
    ["helmet", "No helmet", "", "erd papc ms mv", 1], ["speed", "Over the speed limit for the path or road", "10 km/h on a footpath, 25 km/h elsewhere", "erd", 1], ["pax", "Carried a passenger or animal", "", "erd", 1], ["bpax", "Carried more people than it is built for", "", "papc", 1],
    ["phone", "Used a mobile phone", "", "erd papc ms mv", 1], ["lights", "No lights or reflectors at night", "Or in weather that cuts visibility", "erd papc ms", 1], ["bell", "No working bell or warning device", "", "erd", 1], ["bbell", "No effective brake, or no working bell", "", "papc", 1],
    ["keep", "Did not keep left or give way to a pedestrian", "On a path", "erd papc ms", 1], ["abreast", "Rode side by side on a path", "", "erd papc", 1], ["sign", "Ignored a “no bicycles” sign or marking", "", "erd papc", 1], ["nwd", "Rode past a “no wheeled devices” sign", "", "erd ms", 1],
    ["line", "Used a road with a dividing line or median", "Or a one-way road with more than one marked lane", "ms", 1], ["tow", "Held on to another vehicle", "", "erd papc ms", 1], ["hands", "No hand on the handlebars", "", "erd papc", 1], ["red", "Rode through a red light", "", "erd papc ms mv", 1],
    ["ad", "Affected by alcohol or drugs", "", "erd papc ms mv"], ["care", "Careless or dangerous riding", "", "erd papc ms mv"], ["reck", "Reckless riding", "Wilful, and dangerous to the public or any person", "erd papc ms mv"], ["stop", "Did not stop when directed", "", "erd papc ms mv"], ["crash", "Crash with injury or damage", "", "erd papc ms mv"]];
  var s = {}, pick = {};

  /* what the device is: erd, papc (legal e-bike), ms (low-powered scooter), mv (over the limits) */
  function any(o) { return !!o && Object.keys(o).some(function (k) { return o[k]; }); }
  function kind(x) {
    if (x.type === "dirt") return "mv";
    if (x.type === "bike") return x.bl && (any(x.bl) ? "mv" : "papc");
    if (x.type === "kids") return x.kl && (!any(x.kl) ? "ms" : x.lim && (any(x.lim) ? "mv" : "erd"));
    return x.lim && (any(x.lim) ? "mv" : "erd");
  }
  function cycle(x) { return x.type === "dirt" || x.type === "bike" || x.wheels === "two"; }
  function motor(k) { return k !== "papc"; }                 /* a motor vehicle for the Road Traffic Act: s.4 RT (Admin) Act */
  function order(x) {
    var l = ["type"], k; if (!x.type) return l;
    if (x.type === "bike") l.push("bl"); if (x.type === "kids") { l.push("kl"); if (any(x.kl)) l.push("lim"); } if (x.type === "board") l.push("lim");
    k = kind(x); if (!k) return l;
    if (k === "mv" && x.type !== "dirt" && x.type !== "bike") l.push("wheels");
    l.push("age", "where"); if (k === "mv" && x.where && x.where !== "park") l.push("lic"); if (x.where) l.push("seen"); return l;
  }
  function next(x) { return order(x).filter(function (k) { return !x[k]; })[0] || null; }
  function ask(k, x) {
    var c = kind(x);
    return {
      type: ["What are they riding?", [["board", "E-scooter or e-skateboard", "Also hoverboards and e-unicycles. No pedals."], ["bike", "E-bike", "Has pedals and a motor"], ["dirt", "Electric dirt bike or motorbike", "Built like a motorcycle"], ["kids", "Low-powered kids’ scooter", "200 W or less, no faster than 10 km/h"]]],
      lim: ["Does it break any of these limits?", LIM], bl: ["Does any of this apply to the e-bike?", BL], kl: ["Does any of this apply to the scooter?", KL],
      wheels: ["How many wheels does it have?", [["two", "Two", "Or three, ridden like a two-wheeler"], ["oth", "One, or four or more"]]], age: ["How old is the rider?", AGE],
      where: ["Where were they riding?", c === "erd" ? [["foot", "Footpath"], ["shared", "Shared path or bicycle path"]].concat(SPD, PARK) : c === "ms" ? PATH.concat(SPD, PARK) : PATH.concat([["road", "Road"]], PARK)],
      lic: ["What licence does the rider have?", LIC], seen: ["What else did you see?", SEEN.filter(function (t) { return t[3].split(" ").indexOf(c) > -1 && !(t[4] && x.where === "park") && !(t[0] === "helmet" && c === "mv" && !cycle(x)); })]
    }[k];
  }
  var TICK = { lim: 1, bl: 1, kl: 1, seen: 1 };

  /* offences: [what, section, amount, kind]. kind: c = court only, 1 = Schedule 1 YOA, 2 = Schedule 2 YOA */
  function off(x) {
    var k = kind(x), n = x.seen || {}, l = [], road = x.where !== "park", path = /^(path|foot|shared)$/.test(x.where), add = function (a, b, c, d) { l.push([a, b, c, d || ""]); };
    if (k === "mv") {
      if (road) add("Unlicensed vehicle", "s.4(2) RT (Vehicles) Act", "$250");
      if (road && x.lic === "none") add("No Authority to Drive (never held)", "s.49(1)(a) RTA", "Summons brief", "c1");
      if (road && x.lic === "lost") add("No Authority to Drive, disentitled", "s.49(1)(a), 49(3) RTA", "Summons or arrest brief", "c1");
      if (road && x.lic === "fine") add("No Authority to Drive, fines suspension", "s.49(1)(a), 49(3)(d) RTA", "Summons or arrest brief", "c1");
      if (path) add("Drove a vehicle on a path", "r.253(1) RTC", "$100");
      if (!road) add("Drove off-road outside a permitted area", "s.6(1) Control of Vehicles (Off-road Areas) Act", "Up to $5,000");
    }
    if (road && k === "erd") {
      if (x.age === "u16") add("Under 16 with the motor on", "r.228(2) RTC", "$50");
      if (x.where === "r70") add("On a road over 50 km/h", "r.210B(1) RTC", "$100"); if (x.where === "r80") add("On a road over 70 km/h", "r.210B(1) RTC", "$500");
    }
    if (road && k === "papc" && x.age === "u16") add("Under 16 with the motor on", "r.228(1) RTC", "$50");
    if (road && k === "ms") { if (x.where === "r70" || (n.line && !path && x.where !== "r80")) add("On a road where scooters are not allowed", "r.206(1) RTC", "$50"); if (x.where === "r80") add("On a road over 70 km/h", "r.206(1) RTC", "$500"); }
    if (n.helmet) add("No helmet", { erd: "r.223B(2) RTC", papc: "r.222(2) RTC", ms: "r.209A(2) RTC", mv: "r.244(2) RTC" }[k], k === "mv" ? "$550, 4 points" : "$50");
    if (n.speed) x.where === "foot" ? add("Over 10 km/h on a footpath", "r.15(3) RTC", "$100") : add("Over 25 km/h", "r.15(2) RTC", "$100");
    if (n.pax) add("Carried a passenger or animal", "r.212(5) RTC", "$50"); if (n.bpax) add("Carried too many people", "r.212(1) RTC", "$50");
    if (n.phone) add("Used a phone: audio call", "r.265(2) RTC", "$500" + (k === "mv" ? ", points" : "")), add("Used a phone: any other use", "r.265(2A) RTC", "$1,000" + (k === "mv" ? ", points" : ""));
    if (n.lights) { if (k === "ms") add("No lights or reflectors", "r.209B(2) RTC", "$50"); else { add("No front light, rear light or red reflector", "r.224(1) RTC", "$100"); add("No yellow side reflectors", k === "erd" ? "r.224(3) RTC" : "r.224(2A) RTC", "$50"); } }
    if (n.bell) add("No working bell or warning device", "r.224(4) RTC", "$100"); if (n.bbell) add("No effective brake or working bell", "r.224(2) RTC", "$100");
    if (n.keep) k === "ms" ? add("Did not keep left or give way on a path", "r.208 RTC", "$50") : (add("Did not give way to a pedestrian", "r.216(2) RTC", "$50"), add("Did not keep left on a path", "r.216(3) RTC", "$50"));
    if (n.abreast) add("Rode side by side on a path", "r.216(4) RTC", "$50"); if (n.sign) add("Ignored a “no bicycles” sign", "r.218(1) RTC", "$50"); if (n.nwd) add("Rode past a “no wheeled devices” sign", k === "ms" ? "r.206(3) RTC" : "r.218A RTC", "$50");
    if (n.tow) add("Held on to another vehicle", k === "ms" ? "r.210(1) RTC" : "r.220(1) RTC", "$100"); if (n.hands) add("No hand on the handlebars", k === "erd" ? "r.211(2) RTC" : "r.211(1) RTC", "$50");
    if (n.red) add("Rode through a red light", "r.40(1) RTC", "$300" + (k === "mv" ? ", points" : ""));
    if (n.ad && road && k !== "mv") add("Affected, no proper control", k === "ms" ? "r.210A(a) RTC" : "r.229(a) RTC", "$100");
    if (n.ad && motor(k)) add("Drink or drug driving", "s.63 to 64B RTA", "Varies", "1");
    if ((n.care || n.reck) && road && k !== "mv") add("Reckless or careless riding", k === "ms" ? "r.210A(b) RTC" : "r.229(b) RTC", "$100");
    if (n.care && motor(k)) add("Careless driving", "s.62 RTA", "$300", "1"), add("Dangerous driving", "s.61 RTA", "Court", "c1");
    if (n.reck && motor(k)) add("Reckless driving", "s.60(1A) RTA", "Court", "c1");
    if (n.stop) add("Did not comply with a direction to stop", "s.44 RT (Admin) Act", "$600"), add("Did not stop, to escape pursuit", "s.44 RT (Admin) Act", "Court", "c");
    if (n.crash) add("Did not stop or help after an injury crash", "s.54 RTA", "Court", "c2"), add("Did not stop after property damage", "s.55 RTA", "$500"), add("Did not report the crash", "s.56 RTA", "Court", "c");
    return l;
  }

  /* seizure: [must | may | no, lines, guide entries] */
  function seize(x) {
    var k = kind(x), n = x.seen || {}, road = x.where !== "park", l = [], must = false, may = false, e = [];
    if (n.reck && motor(k)) { must = true; l.push("Reckless driving is an impounding offence. You must seize and impound the device unless that is impracticable. {s.79(1) RTA}", "28 days, or 3 months if the rider has a previous conviction or pending charge for an impounding offence (driving). {s.79(2), (3A) RTA}"); }
    if (k === "mv" && road && x.lic === "lost") { must = true; l.push("Driving while disqualified, suspended, cancelled or refused is an impounding offence. You must seize and impound the device for 28 days unless that is impracticable. {s.79A(1), (2) RTA}"); }
    if (must) e.push("ss-impounding-vehicles-2", "ss-impound-procedure");
    if (k === "mv" && road && cycle(x)) {
      may = true;
      l.push((must ? "s.80O also applies. " : "") + "You may seize and impound an unlicensed motor cycle used on a road, within 28 days of the use. It must not have been licensed, or had a permit or plates under s.13 RT (Vehicles) Act, at any time in the last 2 years. {s.80O(1), (2) RTA}", "You may take the keys and use reasonable force. {s.78C(3), (5) RTA}", "Give the P380 notice (s.80O Notice of Impounding) to the person responsible for it. If they are under 18, give it to a responsible adult too. {s.80O(3) RTA}", "If you cannot impound it at the time, give a surrender notice within 28 days of the use. {s.80P(1) to (3) RTA}", "Tell an inspector or above as soon as practicable: the date, your grounds, and whether you hold the motor cycle. {s.80R(1) RTA}", "It is confiscated on the 14th day after impounding if nobody lodges a claim. A claim must be lodged within 10 days. {s.80S(1), 80T(1) RTA}");
      e.push("ss-impounding-motorcycles"); if (!must) e.push("ss-impound-procedure");
    }
    if (!must && !may) {
      l.push(k === "papc" ? "The RTA impounding offences need a motor vehicle. This e-bike is not one." : k === "mv" && !road ? "s.80O needs use on a road." : k === "mv" ? "s.80O covers motor cycles only: two wheels, or three ridden like a two-wheeler." : "s.80O does not apply. This device needs no vehicle licence.");
      l.push("If the device is relevant to an offence, consider the CIA seizure grounds. {s.146 CIA}"); e.push("ss-things-relevant-to-offence-grounds-for-seizing");
    }
    return [must ? "must" : may ? "may" : "no", l, e];
  }

  function why(x) {
    var k = kind(x), l = [], t = function (a, o) { return a.filter(function (y) { return o && o[y[0]]; }).map(function (y) { return y[1]; }); };
    if (k === "erd") l.push("It is within every e-rideable limit. {r.3A RTC}", "No driver’s licence needed, so No Authority to Drive does not apply. {r.55(2)(h) RT (AtD) Regs}", "No vehicle licence needed. {r.15(2)(e) RT (Vehicles) Regs}", "Its offences carry no demerit points. {r.65(4) RT (AtD) Regs}");
    if (k === "papc") l.push("It is within the power limits: 250 W for a pedalec, 200 W for any other kind. {r.4 RT (Admin) Regs}", "The Code treats it as a bicycle. {r.3 RTC}", "No driver’s licence needed. {r.55(2)(d) RT (AtD) Regs}", "It is not a motor vehicle, so it needs no vehicle licence. {s.4 RT (Admin) Act}");
    if (k === "ms") l.push("200 W or less, no faster than 10 km/h, with the maker’s rating on the motor. {r.3 RTC}", "Children under 16 may ride it.", "No driver’s licence or vehicle licence needed. {r.55(2)(c) RT (AtD) Regs} {r.15(2)(e) RT (Vehicles) Regs}");
    if (k === "mv") {
      l = t(BL, x.bl).concat(t(LIM, x.lim)); if (x.type === "dirt") l.push("Built like a motorcycle, with no pedals");
      l.push(x.type === "bike" ? "It is not a power assisted pedal cycle, so the bicycle rules do not cover it. {s.4 RT (Admin) Act}" : x.type === "dirt" ? "It is not an ERD unless it meets every limit in r.3A. {r.3A RTC}" : "It is not an ERD. {r.3A RTC}", "It needs a vehicle licence to be used on a road. {r.15(1) RT (Vehicles) Regs}");
      if (cycle(x)) l.push("It is a motor cycle: two wheels, or three ridden like a two-wheeler. {s.49AAA RTA}");
    }
    return l;
  }
  function warn(x) {
    var k = kind(x), n = x.seen || {}, l = [], path = /^(path|foot|shared)$/.test(x.where);
    if (k === "mv" && x.lic === "car") l.push(cycle(x) ? "A car or truck licence covers a moped: a motor cycle built not to exceed 50 km/h, with no piston engine. If this device fits that, No Authority to Drive does not apply. If it is built to exceed 50 km/h, No Authority to Drive applies. {r.3, Sch 2 RT (AtD) Regs}" : "With one wheel, or four or more, it is a class C vehicle. A car licence covers it. {Sch 1 RT (AtD) Regs}");
    if (k === "mv" && x.lic === "moto") l.push(cycle(x) ? "Check the conditions. N covers mopeds only. E covers mopeds and learner approved motor cycles. {RT (AtD) Regs}" : "Class R covers motor cycles and motor carriers. With one wheel, or four or more, this is a class C vehicle. {Sch 1 RT (AtD) Regs}");
    if (k === "mv" && x.lic === "other") l.push("Use the No Authority to Drive tool for the licence outcome.");
    if (k === "mv" && /^(none|lost|fine|other)$/.test(x.lic || "")) l.push("Check the motor rating. A motor of 200 W or less needs no driver’s licence. {r.55(2)(c) RT (AtD) Regs}");
    if (k === "mv" && x.age === "u16" && /^(car|moto)$/.test(x.lic || "")) l.push("Check the licence. The minimum age is 16 for a moped licence and 17 for any other. {r.15(1) RT (AtD) Regs}");
    if (k === "erd" && /^r[78]0$/.test(x.where)) l.push("No offence if they only crossed by the shortest safe route, or used the road no longer than needed to avoid an obstruction. {r.210B(3), (4) RTC}");
    if (k === "ms" && /^r/.test(x.where) && (n.line || x.where !== "r50")) l.push("No offence if they only crossed by the shortest safe route, or used the road no longer than needed to avoid an obstruction. {r.206(4), (5) RTC}");
    if (path) l.push("The Code covers a path only where it forms part of a road. {r.4(2) RTC}");
    if (x.where === "park") l.push("The Code applies to roads only. {r.4(1) RTC}", motor(k) ? "Drink and drug driving, careless, dangerous and reckless driving, and the crash offences also apply in places open to the public. {s.73 RTA}" : "");
    if (n.speed) l.push("Do not infringe on an estimated speed.");
    return l.filter(Boolean);
  }
  /* next steps: [heading, icon, lines, guide entries] */
  function todo(x) {
    var g = [], k = kind(x), n = x.seen || {}, o = off(x), road = x.where !== "park", young = x.age !== "ad", l, court = o.some(function (y) { return /^No Auth|^Reckless driving/.test(y[0]); }), s1 = o.some(function (y) { return /1/.test(y[3]); }), s2 = o.some(function (y) { return /2/.test(y[3]); });
    if (young) {
      l = []; if (x.age === "u16") l.push("Do not issue an infringement to a person under 16.");
      l.push("Before you start a proceeding you must first consider taking no action or giving a caution. {s.22B YOA}");
      if (x.age === "16" && o.length) l.push("Where an infringement fits, prefer it to a juvenile justice team referral. {s.25(2) YOA}");
      if (s1) l.push("No caution and no juvenile justice team referral for a Schedule 1 offence. That includes No Authority to Drive, careless, dangerous or reckless driving, and drink or drug driving. {s.22(3), 25(1) YOA}");
      if (s2) l.push("s.54 RTA is a Schedule 2 offence, so the same applies to it.");
      l.push("Notify a responsible adult before you question a young person you have apprehended. {s.20(1) YOA}");
      if (x.age === "u16") l.push("Under 14: prove the child had the capacity to know they ought not to do it. Under 10: not criminally responsible. {s.29 CC}");
      g.push(["Young rider", "people", l, ["ss-diversionary-options", x.age === "u16" && "ss-do-not-issue-infringement-notices-in-the-followi", "ss-child-interview-questioning", x.age === "u16" && "ss-immature-age"]]);
    }
    l = []; if (court && x.age !== "u16") l.push("At least one offence here goes to court. Do not infringe the others if the rider committed them at the same time.");
    if (!court && x.age !== "u16" && o.length > 1) l.push("Issue no more than two infringements at the same time.");
    if (n.crash) l.push("Do not infringe an offence that caused a crash with serious injury or death.");
    if (l.length) g.push(["Infringements", "fine", l, [x.age !== "u16" && "ss-do-not-issue-infringement-notices-in-the-followi"]]);
    if (n.ad) g.push(["Alcohol and drugs", "power", motor(k) ? ["It is self-propelled, so it is a motor vehicle under the road traffic Acts. {s.4 RT (Admin) Act}", "You may require a preliminary breath test. {s.66(1) RTA}"].concat(k !== "mv" && road ? ["The Code has its own offence for a rider who cannot properly control the device. {" + (k === "ms" ? "r.210A(a)" : "r.229(a)") + " RTC}"] : []) : ["This e-bike is not a motor vehicle, so the RTA drink and drug driving offences do not apply. {s.4 RT (Admin) Act}"].concat(road ? ["Use the Code offence. {r.229(a) RTC}"] : []), motor(k) ? ["ss-power-to-request-preliminary-breath-test", "ss-power-to-request-preliminary-oral-fluid-test", "ss-dui", "ss-electric-rideable-device-proper-control"] : ["ss-electric-rideable-device-proper-control"]]);
    if (n.reck && motor(k)) g.push(["Reckless driving", "cuffs", ["You may arrest without a warrant. {s.60C RTA}"], ["ss-reckless-driving", "ss-dangerous-driving", "ss-careless-driving"]]);
    else if (n.care && motor(k)) g.push(["Careless or dangerous driving", "off", ["Careless: a lack of due care and attention. {s.62 RTA}", "Dangerous: dangerous to the public or to any person. {s.61 RTA}"], ["ss-careless-driving", "ss-dangerous-driving"]]);
    if (k === "mv" && road && x.lic === "lost") g.push(["Disqualified, suspended, cancelled or refused", "cuffs", ["You may arrest without a warrant. {s.49(3) RTA}"], ["drive"]]);
    if (k === "mv" && road && x.lic === "fine") g.push(["Fines suspension", "cuffs", ["You may arrest without a warrant. {s.49(3)(d) RTA}", "It is not an impounding offence. {s.78A(1) RTA}"], ["drive"]]);
    if (n.crash) g.push(["Crash", "flag", ["The crash duties cover every vehicle, including this one. The rider must stop, help, give details and report. {s.54, 55, 56 RTA}"], ["ss-fail-to-stop-to-render-assistance", "ss-fail-to-stop-after-damage-to-property", "ss-fail-to-report-accident"]]);
    if (k === "mv" && road) g.push(["Owner or parent", "people", ["The person responsible for the device also commits an offence when it is used unlicensed. {s.4(2) RT (Vehicles) Act}", "If it was never licensed, that is the person entitled to immediate possession. {s.6(2) RT (Admin) Act}", "Anyone who permits an unauthorised person to drive it commits an offence. {s.49(1)(b) RTA}", "They must help identify the rider when asked. {s.34(2) RT (Admin) Act}"], ["ss-driving-unlicensed-vehicle", "ss-owner-must-identify-driver"]]);
    l = ["Direct the rider to stop. {s.39(2) RT (Admin) Act}", "Direct them to give their name, date of birth and address. Warn them that it is an offence not to. {s.32 RT (Admin) Act}"];
    if (k === "mv") l.push("Direct them to produce their licence. {s.33(1) RT (Admin) Act}");
    if (motor(k)) l.push("When you inspect a vehicle for a defect you may examine, weigh, measure, test and photograph it. {s.52(5) RT (Admin) Act}");
    g.push(["Your powers", "power", l, ["ss-power-to-stop-a-vehicle", "ss-request-personal-details", "ss-power-to-inspect-vehicles"]]);
    return g;
  }

  function said(k) {
    var a = ask(k, s)[1]; if (!TICK[k]) return a.filter(function (o) { return o[0] === s[k]; })[0][1];
    var h = a.filter(function (o) { return s[k][o[0]]; }).map(function (o) { return o[1]; }); return h.length ? h.join(", ") : k === "seen" ? "Nothing else" : "None of these";
  }
  function units(H) { return function (t) { return H(t).replace(/(\d) (km\/h|mm|kg|W|m)\b/g, "$1\u00a0$2"); }; }   /* keep a number and its unit on one line */
  function liner(H, R) { return function (t) { return H(t).replace(/\{([^}]+)\}/g, function (m, r) { return R(r) ? '<em class="r">' + r + "</em>" : "<b>" + r + "</b>"; }); }; }
  function ul(a, line) { return "<ul>" + a.map(function (t) { return "<li>" + line(t) + "</li>"; }).join("") + "</ul>"; }
  function links(l, H, T) { l = l.filter(Boolean); return l.length ? '<p class="lk">' + l.map(function (e) { return '<a href="#' + e + '">' + (e === "drive" ? "No Authority to Drive tool" : H(T(e))) + "</a>"; }).join("") + "</p>" : ""; }
  function fines(o, H, line) { return '<ul class="fl">' + o.map(function (y) { return "<li><span>" + H(y[0]) + "<small>" + line("{" + y[1] + "}") + "</small></span><b" + (/^(Court|Arrest|Summons|Varies|Up)/.test(y[2]) ? ' class="ct"' : "") + ">" + H(y[2]) + "</b></li>"; }).join("") + "</ul>"; }

  /* page: H escapes text, I holds the icons, T gives an entry's title, R says whether the guide covers a section */
  function page(H, I, T, R) {
    H = units(H); var h = "", at = next(s), l = order(s), done = l.slice(0, at ? l.indexOf(at) : l.length), line = liner(H, R);
    var path = done.length ? '<ol class="path">' + done.map(function (k) { return "<li>" + I.ok + '<button type="button" data-rdback="' + k + '"><small>' + H(ask(k, s)[0]) + "</small>" + H(said(k)) + "</button></li>"; }).join("") + "</ol>" : "";
    if (at) {
      var q = ask(at, s); h += path + '<p class="ask"><small>Question ' + (done.length + 1) + "</small>" + H(q[0]) + "</p>";
      if (!TICK[at]) return h + '<div class="opts">' + q[1].map(function (o) { return '<button type="button" data-rd="' + o[0] + '"><span>' + H(o[1]) + "</span>" + (o[2] ? "<small>" + H(o[2]) + "</small>" : "") + I.next + "</button>"; }).join("") + "</div>";
      return h + "<p>Tick all that apply." + (at === "lim" ? " Hire scooters can have other approved size and weight limits " + line("{r.3A(4) RTC}") + "." : "") + '</p><ul class="tick big">' + q[1].map(function (t) { return '<li><label><input type="checkbox" data-rdt="' + t[0] + '"' + (pick[t[0]] ? " checked" : "") + "><span><b>" + H(t[1]) + "</b>" + (t[2] ? "<small>" + H(t[2]) + "</small>" : "") + "</span></label></li>"; }).join("") + '</ul><div class="acts"><button type="button" class="btn go wide" id="rdgo">' + label() + "</button></div>";
    }
    var k = kind(s), o = off(s), z = seize(s), w = warn(s);
    h += '<div class="card"><div class="hd out"><h2>What it is</h2><b>' + NAME[k] + "</b><p>" + { erd: "A legal e-rideable", papc: "A legal e-bike, treated as a bicycle", ms: "Outside the e-rideable rules", mv: cycle(s) ? "A motor cycle, outside the e-rideable and e-bike rules" : "Outside the e-rideable and e-bike rules" }[k] + "</p></div>";
    h += "<div><h2>" + I.note + "Why, and what it means</h2>" + ul(why(s), line) + "</div>";
    h += '<div class="in"><h2>' + I.fine + "Offences</h2>" + (o.length ? fines(o, H, line) + (s.age === "u16" ? "<p>Amounts are infringement penalties. Do not infringe a person under 16.</p>" : "<p>Dollar amounts are infringement penalties.</p>") : "<p>None from these answers.</p>") + "</div>";
    h += '<div class="' + (z[0] === "no" ? "" : "is ") + 'nx"><h2>' + I.drive + 'Seizure</h2><b class="yn">' + { must: "Yes, you must", may: "Yes, you may", no: "No RTA power to impound" }[z[0]] + "</b>" + ul(z[1], line) + links(z[2], H, T) + "</div>";
    if (w.length) h += '<div class="pe nx"><h2>' + I.flag + "Check</h2>" + ul(w, line) + (s.lic === "other" ? links(["drive"], H, T) : "") + "</div>";
    h += todo(s).map(function (g) { return '<div class="nx stp"><h2>' + I[g[1]] + g[0] + "</h2>" + ul(g[2], line) + links(g[3], H, T) + "</div>"; }).join("");
    return h + '</div><h2 class="sec">Your answers</h2><p>Tap an answer to change it.</p>' + path + '<div class="acts"><a class="btn" href="#rideguide">Quick guide</a><button type="button" class="btn go" id="rdnew">Start again</button></div>';
  }
  function label() { var n = Object.keys(pick).filter(function (k) { return pick[k]; }).length; return n ? "Continue with " + n + " ticked" : next(s) === "seen" ? "Nothing else" : "None of these apply"; }

  /* the quick guide */
  var FINES = [["Under 16 with the motor on", "r.228(2) RTC", "$50"], ["No helmet", "r.223B(2) RTC", "$50"], ["Passenger or animal", "r.212(5) RTC", "$50"], ["Over 10 km/h on a footpath", "r.15(3) RTC", "$100"], ["Over 25 km/h anywhere else", "r.15(2) RTC", "$100"], ["On a road over 50 km/h", "r.210B(1) RTC", "$100"], ["On a road over 70 km/h", "r.210B(1) RTC", "$500"],
    ["Affected, no proper control", "r.229(a) RTC", "$100"], ["Reckless or careless", "r.229(b) RTC", "$100"], ["No lights or red reflector at night", "r.224(1) RTC", "$100"], ["No yellow side reflectors at night", "r.224(3) RTC", "$50"], ["No working bell or warning device", "r.224(4) RTC", "$100"], ["Did not give way to a pedestrian on a path", "r.216(2) RTC", "$50"], ["Did not keep left on a path", "r.216(3) RTC", "$50"], ["Side by side on a path", "r.216(4) RTC", "$50"],
    ["“No bicycles” sign", "r.218(1) RTC", "$50"], ["“No wheeled devices” sign", "r.218A RTC", "$50"], ["Did not use a bicycle lane", "r.213 RTC", "$50"], ["Held on to another vehicle", "r.220(1) RTC", "$100"], ["Within 2 m of a vehicle for over 200 m", "r.221 RTC", "$100"], ["Left it obstructing a road", "r.219(2) RTC", "$50"], ["Sharp edge or point", "r.229A RTC", "$100"], ["Phone: audio call", "r.265(2) RTC", "$500"], ["Phone: any other use", "r.265(2A) RTC", "$1,000"], ["Screen in view", "r.264(1) RTC", "$300"], ["Red light", "r.40(1) RTC", "$300"]];
  function guide(H, I, T, R) {
    H = units(H); var line = liner(H, R), box = function (c, i, t, a, l) { return '<div class="' + c + '"><h2>' + I[i] + t + "</h2>" + ul(a, line) + links(l || [], H, T) + "</div>"; };
    var kv = function (a) { return '<ul class="fl">' + a.map(function (y) { return "<li><span>" + H(y[0]) + "</span><b" + (y[2] ? ' class="no"' : "") + ">" + H(y[1]) + "</b></li>"; }).join("") + "</ul>"; };
    return '<h2 class="sec">Which one is it?</h2><div class="card">' +
      box("nx stp", "ride", "E-rideable (ERD)", ["E-scooter, e-skateboard, hoverboard or e-unicycle. No pedals.", "Motor alone no faster than 25 km/h on level ground.", "No more than 25 kg and 1250 x 700 x 1350 mm. Built for one person. {r.3A RTC}", "Rider 16 or over. No licence, no registration, no demerit points."], ["ss-electric-rideable-device-erd"]) +
      box("nx stp", "ride", "Legal e-bike", ["Built to be pedalled, with a motor to assist.", "Up to 250 W for a pedalec (EN 15194), or 200 W for any other kind. {r.4 RT (Admin) Regs}", "Rider 16 or over with the motor on. {r.228(1) RTC}", "Bicycle rules apply. Not a motor vehicle. {s.4 RT (Admin) Act}"]) +
      box("nx stp", "ride", "Motorised scooter", ["Low-powered kids’ scooter. 200 W or less and no faster than 10 km/h.", "The maker’s power rating must be on the motor. {r.3 RTC}", "Under 16s may ride it. Helmet required. {r.209A(2) RTC}", "Not on a road over 50 km/h, or one with a dividing line or median. {r.206(1) RTC}"]) +
      box("is nx", "drive", "Over the limits", ["An unlicensed motor vehicle. With two wheels it is a motor cycle.", "Unlicensed vehicle: $250 infringement, or $500 and 6 months of licence charges in court. {s.4(2) RT (Vehicles) Act}", "No Authority to Drive, unless their licence covers it. {s.49(1)(a) RTA}", "Not allowed on a path: $100. {r.253(1) RTC}", "Two wheels: you may seize it. {s.80O RTA}"], ["ss-driving-unlicensed-vehicle", "ss-impounding-motorcycles"]) + "</div>" +
      '<div class="acts"><a class="btn go wide" href="#ride">Start the workflow</a></div>' +
      '<h2 class="sec">Where an e-rideable can go</h2><div class="card"><div>' + kv([["Footpath", "10 km/h"], ["Children’s, marked foot or pedestrian crossing", "10 km/h"], ["Shared path or bicycle path", "25 km/h"], ["Road with a limit of 50 km/h or less", "25 km/h"], ["Road with a limit over 50 km/h", "Not allowed", 1]]) + "<p>" + line("{r.15, 210B, 214 RTC}") + "</p></div></div>" +
      '<h2 class="sec">E-rideable infringements</h2><div class="card"><div class="in">' + fines(FINES, H, line) + "</div></div>" +
      '<h2 class="sec">Seizure</h2><div class="card">' +
      box("is nx", "drive", "You must, unless impracticable", ["Reckless driving, on any of these except a legal e-bike. 28 days, or 3 months for a previous offender. {s.79 RTA}", "Over the limits, and the rider is disqualified, suspended, cancelled or refused. 28 days. {s.79A RTA}"], ["ss-impounding-vehicles-2"]) +
      box("is nx", "drive", "You may", ["Over the limits, two wheels, used on a road and not licensed in the last 2 years. {s.80O RTA}", "Confiscated on the 14th day if nobody lodges a claim. {s.80T RTA}"], ["ss-impounding-motorcycles", "ss-impound-procedure"]) + "</div>" +
      '<h2 class="sec">Alcohol and drugs</h2><div class="card">' + box("nx stp", "power", "Which law applies", ["E-rideable, motorised scooter or over the limits: a motor vehicle, so breath and drug tests and the RTA drink and drug driving offences apply. {s.4 RT (Admin) Act}", "Legal e-bike: not a motor vehicle, so those offences do not apply. {s.4 RT (Admin) Act}", "The Code offence covers an e-rideable or legal e-bike rider who cannot properly control it: $100. {r.229(a) RTC}"], ["ss-power-to-request-preliminary-breath-test", "ss-electric-rideable-device-proper-control"]) + "</div>" +
      '<h2 class="sec">Young riders</h2><div class="card">' + box("nx stp", "people", "Under 18", ["Under 16: no infringement.", "First consider no action or a caution. {s.22B YOA}", "No caution for No Authority to Drive, careless, dangerous or reckless driving, or drink or drug driving. {s.22(3) YOA}"], ["ss-diversionary-options", "ss-jjt-diversion"]) + "</div>" +
      '<h2 class="sec">Not covered above</h2><div class="card">' + box("nx stp", "note", "Segways and wheelchairs", ["Segway (electric personal transporter): only in a declared use area. {r.230C RTC}", "Motorised wheelchair no faster than 10 km/h: the user is a pedestrian. {r.3 RTC}"]) + '</div><p class="foot">Law checked on 28 December 2026: ' + H(SRC) + ".</p>";
  }
  return {
    page: page, guide: guide, order: order, next: next, ask: ask, kind: kind, cycle: cycle, off: off, seize: seize, why: why, warn: warn, todo: todo, fines: FINES, TICK: TICK,
    answer: function (v) { s[next(s)] = v; pick = {}; }, tick: function (k, on) { pick[k] = on; return label(); }, go: function () { var o = {}; Object.keys(pick).forEach(function (k) { if (pick[k]) o[k] = true; }); s[next(s)] = o; pick = {}; },
    back: function (k) { var o = order(s); pick = TICK[k] ? s[k] : {}; o.slice(o.indexOf(k)).forEach(function (x) { delete s[x]; }); }, reset: function () { s = {}; pick = {}; }
  };
})();
if (typeof module !== "undefined") module.exports = RIDE;
