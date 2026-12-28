/* CIR & ODIR: can this person get a cannabis intervention requirement, an other drug intervention requirement, or neither?
   CIR rules: Part IIIA MDA. ODIR rules: WA Police policy as the guide sets it out, checked against the Mental Health Commission's public page.
   tools/flowcheck.js tests every path. */
"use strict";
var DIVERT = (function (FLOW) {
  var SRC = "Misuse of Drugs Act 1981 (08-i0-00, as at 13 May 2026); Young Offenders Act 1994 (07-w0-00, as at 31 Dec 2025); Mental Health Commission, Diversion Support page (updated 3 November 2026)";
  /* Schedule V MDA amounts in grams. An ODIR needs a quarter or less. */
  var AMT = [["Amphetamine", 2, "speed"], ["BZP", 2, "benzylpiperazine"], ["Cocaine", 2, "coke"], ["Codeine, Schedule 8", 10, ""], ["Dexamphetamine", 2, "dexies dexamfetamine"], ["DMT", 2, "dimethyltryptamine"], ["Fentanyl", 0.005, ""], ["GHB", 2, "fantasy liquid"], ["Heroin", 2, "smack diacetylmorphine"], ["Hydromorphone", 2, ""], ["LSD", 0.002, "acid"], ["MDA", 2, ""], ["MDMA", 2, "ecstasy molly"], ["MDPV", 2, ""], ["Mescaline", 7.5, ""], ["Methadone", 0.2, ""], ["Methcathinone", 2, ""], ["Methylamphetamine", 2, "meth ice crystal shard methamphetamine"], ["Methylphenidate", 2, "ritalin"], ["Morphine", 2, ""], ["Opium", 20, ""], ["Oxycodone", 5, "oxycontin endone"], ["Oxymorphone", 2, ""], ["PCP", 0.002, "phencyclidine angel dust"], ["Pethidine", 5, ""]];
  function grams(n) { var v = Math.round(n * 1e6) / 1e6; return v < 0.01 ? String(Math.round(v * 1e6) / 1e3) + " mg" : String(v) + " g"; }
  function quarter(id) { var d = AMT.filter(function (a) { return a[0] === id; })[0]; return d ? grams(d[1] / 4) : ""; }
  var CAN = { can: 1, imp: 1 };                                   /* minor cannabis offences: s.8B MDA */
  function next(x) {
    if (!x.use) return "use"; if (x.use === "no") return null; if (!x.item) return "item"; if (x.item === "plt") return null;
    if (x.item === "can" && !x.amt) return "amt";
    if (x.item === "oth") { if (!x.form) return "form"; if (x.form === "wt") { if (!x.drug) return "drug"; if (x.drug !== "none" && !x.amt) return "amt"; } if (x.form === "tab" && !x.amt) return "amt"; }
    if (!x.age) return "age"; if (x.age === "u14" || (x.age === "yp" && !CAN[x.item])) return null;
    if (x.item === "can" && x.amt === "gt") return null; if (x.item === "oth" && x.amt === "gt") return null;
    return x.hist ? null : "hist";
  }
  function ask(k, x) {
    var adult = x.age === "ad", cir = CAN[x.item];
    return {
      use: { q: "Is it for their own use?", opts: [["yes", "Yes, simple possession or use"], ["no", "No, or signs of dealing"]] },
      item: { q: "What did they have?", opts: [["can", "Cannabis", "Includes seeds"], ["imp", "A pipe, bong or other gear with traces of cannabis"], ["der", "Cannabis resin, oil or another derivative"], ["syn", "Synthetic cannabis"], ["plt", "A growing cannabis plant"], ["oth", "Another drug"], ["gear", "Gear with traces of another drug"]] },
      form: { q: "What form is it in?", opts: [["wt", "Something you weigh", "Powder, crystal or liquid"], ["tab", "Tablets or tabs"], ["amb", "Mushrooms or steroids"]] },
      drug: { q: "Which drug?", hint: "The limit is a quarter of the Schedule V amount.", type: "pick", ph: "Drug or street name", opts: [["none", "It is not in this list"]], list: function () { return AMT.map(function (a) { return { id: a[0], t: a[0], s: grams(a[1] / 4) + " or less", a: a[2] }; }); } },
      amt: { q: "How much?", opts: x.item === "can" ? [["le", "10 g or less"], ["gt", "More than 10 g"]] : x.form === "tab" ? [["le", "1 or 2"], ["gt", "More than 2"]] : [["le", quarter(x.drug) + " or less"], ["gt", "More than " + quarter(x.drug)]] },
      age: { q: "How old are they?", opts: [["u14", "Under 14"], ["yp", "14 to 17"], ["ad", "18 or over"]] },
      hist: { q: "Does any of this apply to them?", type: "ticks", opts: cir ? (adult ? [["cir", "Had a CIR as an adult"], ["conv", "Convicted as an adult of a minor cannabis offence", "10 g or less of cannabis, or gear with traces"]] : [["two", "Two or more CIRs or convictions for minor cannabis offences", "From separate incidents"]]).concat([["viol", "Convicted of a serious violent or sexual offence"], ["deal", "Convicted of a serious drug offence"], ["ro", "Breached a restraining order or police order"]]) : [["odir", "Had an ODIR before"], ["deal", "Convicted of a drug dealing offence"], ["viol", "Convicted of a serious violent or sexual offence", "Includes one as a juvenile"]] }
    }[k];
  }
  var LK = { cir: ["ss-cannabis-intervention-requirement", "ss-eligible-offences-personal-use", "ss-eligible-persons", "ss-procedure"], odir: ["ss-other-drug-intervention-requirement", "ss-eligible-drug-quantities", "ss-eligible-persons-2", "ss-procedure-2"] };
  var BOOK = "They book on 1800 722 362, 7 am to 7 pm every day.";
  function no(t, why, cards) { return { hd: ["Outcome", t, why], cards: cards }; }
  function young(x, cir) { return { i: "people", h: "Young person", u: ["Use the Young Offenders Act: consider no action or a caution first. {s.22B, 23(1) YOA}"].concat(cir ? ["If their CIR history rules out another CIR, refer them to a juvenile justice team where appropriate, in preference to a charge. {s.8H(1) MDA}"] : []), l: ["young", "ss-diversionary-options"] }; }
  function charge(x) { return { i: "off", h: "Court", u: [/^(imp|gear)$/.test(x.item) ? "Possessing gear with traces of a drug: 3 years, $36,000. {s.7B(6) MDA}" : "Possessing or using a prohibited drug: 2 years, $2,000. {s.6(2) MDA}"], l: [/^(imp|gear)$/.test(x.item) ? "ss-possess-drug-paraphernalia" : "ss-prohibited-drug-possess-or-uses"] }; }
  function out(x) {
    var h = x.hist || {}, l = [];
    if (x.use === "no") return no("No CIR or ODIR", "Both are for personal use only.", [{ i: "off", h: "Look at sell or supply", u: ["Possessing a prohibited drug with intent to sell or supply. {s.6(1)(a) MDA}", "At or above the Schedule V amount, the law presumes intent unless they prove otherwise. {s.11 MDA}", "A Schedule 1 offence for a person under 18. {s.25(1) YOA}"], l: ["ss-prohibited-drug-sell-supply-or-manufacture", "ss-presumption-of-sell-supply", "drugs"] }]);
    if (x.item === "plt") return no("No CIR or ODIR", "A plant under cultivation is outside the CIR scheme. {s.8B(1) MDA}", [{ i: "off", h: "Court", u: ["Possessing or cultivating a prohibited plant. {s.7(2) MDA}"], l: ["ss-prohibited-plant-possess-or-cultivate"] }]);
    if (CAN[x.item]) {
      if (x.age === "u14") return no("No CIR", "A CIR is for people aged 14 or over.", [young(x)]);
      if (x.amt === "gt") return no("No CIR", "The limit is 10 g. {s.8B(1) MDA}", [x.age === "yp" ? young(x) : { c: "pe nx", i: "flag", h: "Check before you rule out an ODIR", u: ["The public ODIR rules cover resin, oil and synthetic cannabis. They do not say whether an adult with more than 10 g of cannabis can have one.", "Ask the WA Police Drug Diversion Coordinator: 9454 1454."], l: ["ss-other-drug-intervention-requirement"] }, charge(x)]);
      if (h.cir || h.conv) l.push("An adult gets one CIR only. A past minor cannabis conviction as an adult also rules it out. {s.8E(4) MDA}");
      if (h.two) l.push("Two or more CIRs or convictions from separate incidents rule out another. {s.8G(1) MDA}");
      if (h.viol || h.deal || h.ro) l.push("WA Police policy rules out a CIR after a serious violent, sexual or drug conviction, or a breach of a restraining order or police order.");
      if (l.length) return no("No CIR", "Their history rules it out.", [{ c: "is nx", i: "flag", h: "Why", u: l, l: ["ss-eligible-persons"] }, x.age === "yp" ? young(x, h.two) : null, { i: "note", h: "Not an ODIR either", u: ["The ODIR scheme does not cover minor cannabis offences that fall under the CIR scheme."] }, charge(x)]);
      return { hd: ["Outcome", "You may give a CIR", "A minor cannabis offence, and nothing rules it out. {s.8E(1) MDA}"], cards: [
        { c: "is nx", i: "flag", h: "Time limits", u: ["Give it as soon as practicable, and within 60 days of the offence. {s.8E(3) MDA}", "They have 28 days to finish one cannabis intervention session. {s.8F(1) MDA}"] },
        { i: "speak", h: "Do this", u: ["Seize the cannabis and any gear.", "Record the evidence and get accurate contact details.", "Complete Form M.D. 16. Give it in person. {r.5AA(2) MDR}", "Tell them to book the session now. " + BOOK, "Tell them they may elect to go to court instead. {s.8F(1)(b) MDA}", "Add the IMS incident report with the CIR as the outcome, and post the yellow copy to the Drug Diversion Coordinator."].concat(x.age === "yp" ? ["Give a responsible adult a copy as soon as reasonably practicable. {s.8G(2) MDA}"] : []), l: ["ss-procedure"] },
        { i: "note", h: "Afterwards", u: ["Session done in time: the matter ends, and police cannot prosecute it. {s.8K(1) MDA}", x.age === "yp" ? "Not done: refer them to a juvenile justice team where appropriate, in preference to a charge. {s.8H MDA}" : "Not done: start the brief.", "More than one minor cannabis offence from the same incident: one CIR can cover them all. {s.8E(2) MDA}"] },
        x.age === "yp" ? young(x) : null, { i: "note", h: "In the guide", l: LK.cir }] };
    }
    /* everything else is ODIR ground */
    if (x.age !== "ad") return no("No ODIR", "An ODIR is for adults only.", [young(x), charge(x)]);
    if (x.item === "oth" && x.amt === "gt") return no("No ODIR", x.form === "tab" ? "The limit is 2 tablets or tabs." : "The limit for " + x.drug + " is " + quarter(x.drug) + ", a quarter of the Schedule V amount.", [charge(x), { i: "note", h: "In the guide", l: ["ss-eligible-drug-quantities", "ss-presumption-of-sell-supply"] }]);
    if (h.odir) l.push("A person can have one ODIR only."); if (h.deal) l.push("A drug dealing conviction rules it out."); if (h.viol) l.push("A serious violent or sexual conviction rules it out, including one as a juvenile.");
    if (l.length) return no("No ODIR", "Their history rules it out. This is WA Police policy.", [{ c: "is nx", i: "flag", h: "Why", u: l, l: ["ss-eligible-persons-2"] }, charge(x)]);
    l = []; if (x.item === "der") l.push("Check the amount. The guide’s limit is a quarter of the Schedule V amount: 5 g for resin.");
    if (x.item === "syn") l.push("Check the amount. The guide’s limit is a quarter of the Schedule V amount. For the synthetics Schedule V lists, that is 7.5 g of plant material or 0.5 g in any other form.");
    if (x.form === "amb") l.push("No set amount. You must be satisfied that it is simple possession.");
    if (x.drug === "none") l.push("Find the drug in Schedule V and take a quarter of that amount. If Schedule V does not list it, ask the Drug Diversion Coordinator: 9454 1454.", "Make sure it is a prohibited drug. Some medicines fall under the Medicines and Poisons Act instead.");
    if (x.form === "wt" && x.drug !== "none") l.push("The limit for " + x.drug + " is " + quarter(x.drug) + ".");
    l.push("A past CIR does not rule out an ODIR.", "The amount and history rules are WA Police policy, not legislation. If in doubt, ask the Drug Diversion Coordinator: 9454 1454.");
    return { hd: ["Outcome", "You may give an ODIR", "An adult, for personal use, and nothing in their history rules it out."], cards: [
      { c: "pe nx", i: "flag", h: "Check", u: l, l: ["ss-eligible-drug-quantities", x.drug === "none" && "drugs"] },
      { c: "is nx", i: "flag", h: "Time limit", u: ["They must finish 3 sessions within 42 days."] },
      { i: "speak", h: "Do this", u: ["Seize the drugs and any gear.", "Record the evidence, and check their ODIR and offending history.", "Complete the ODIR and give it in person. Write their verified phone number on it.", "Tell them to book the sessions now. " + BOOK, "Add the IMS incident report with the ODIR as the outcome. Post the yellow copy to the Drug Diversion Officer.", "Email the ODIR notice to the drug diversion inbox. The address is in the guide entry."], l: ["ss-procedure-2"] },
      { i: "note", h: "Afterwards", u: ["All 3 sessions done: no further action.", "Not done: the matter goes to court."] }, { i: "note", h: "In the guide", l: LK.odir }] };
  }
  var F = FLOW.make({ next: next, ask: ask, out: out }); F.AMT = AMT; F.quarter = quarter; F.SRC = SRC; return F;
})(typeof FLOW !== "undefined" ? FLOW : require("./flow.js"));
if (typeof module !== "undefined") module.exports = DIVERT;
