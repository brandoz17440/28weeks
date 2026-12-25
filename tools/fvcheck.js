/* Compares every combination of answers with the FV Pathway app's own rule (recOf). Usage: node tools/fvcheck.js path/to/fv/index.html */
var fs = require("fs"), vm = require("vm"), path = require("path");
var L = fs.readFileSync(process.argv[2], "utf8"), a = L.indexOf("/* ---------- helpers ---------- */"), pick = function (from, to) { var i = L.indexOf(from), j = L.indexOf(to, i); if (i < 0 || j < 0) throw new Error("not found: " + from); return L.slice(i, j); };
var src = "const any = o => !!o && Object.values(o).some(Boolean);\n" + pick("/* ---------- state ---------- */", "/* ---------- option data ---------- */") + "\nthis.recOf = recOf; this.blank = blank; this.REL = REL;";
var old = {}; vm.createContext(old); vm.runInContext(src, old);
var me = {}; vm.createContext(me); vm.runInContext(fs.readFileSync(path.join(__dirname, fs.existsSync(path.join(__dirname, "../app")) ? "../app/js/fv.js" : "../js/fv.js"), "utf8") + ";this.FV=FV", me);
var ids = {}, ruled = 0; var K = ["alert", "elder", "hbv", "child", "sfvo"], n = 0, bad = [], tally = {}, partial = 0;
Object.keys(old.REL).forEach(function (rel) { ["fvro", "po", "other"].forEach(function (inc) { ["yes", "no"].forEach(function (off) { ["yes", "no"].forEach(function (safe) { ["po", "tel", "fvro", "reasons"].forEach(function (act) { for (var m = 0; m < 32; m++) {
  var cat = old.REL[rel].cat, b = inc !== "other", s = old.blank(), x = { inc: inc, cat: cat, ftr: {} };
  K.forEach(function (k, i) { if (m >> i & 1) { s.ftr[k] = true; x.ftr[k] = true; } }); if (cat === "trust") { s.ftr.elder = true; x.ftr.elder = true; } if (!Object.keys(x.ftr).length) s.ftr.none = true;
  s.rel = rel; s.relCat = cat; s.incident = inc;
  if (b) { s.offence = "yes"; s.offences = [{ auto: true }]; if (inc === "po") { x.only = off; if (off === "no") s.offences.push({ auto: false }); } } else { s.offence = off; x.off = off; if (off === "yes") s.offences = [{ auto: false }]; }
  if (!b && cat !== "trust") { s.safety = safe; s.act62C = act; x.safe = safe; x.act = act; }
  if (me.FV.next(x)) partial++;
  var r1 = old.recOf(s), r2 = me.FV.result(x); n++; tally[r2] = (tally[r2] || 0) + 1; var only = inc === "po" && off === "yes"; if (only && r2 !== "ir") bad.push("breach only is not an IR: " + rel); if (only && r1 === "fvir" && r2 === "ir") { ruled++; } else if (r1 !== r2) bad.push([rel, inc, off, safe, act, Object.keys(x.ftr).join("+"), r1, r2].join(" "));
  me.FV.why(x, r2); me.FV.todo(x, r2).forEach(function (g) { g[3].filter(Boolean).forEach(function (e) { ids[e] = 1; }); });
} }); }); }); }); });
var G = JSON.parse(fs.readFileSync(path.join(__dirname, fs.existsSync(path.join(__dirname, "../app")) ? "../app/data/guide.json" : "../data/guide.json"), "utf8")), have = {}; G.entries.forEach(function (e) { have[e.id] = 1; });
console.log("combinations", n, "unanswered", partial, "outcomes", JSON.stringify(tally), "changed by the breach-only rule (now a normal IR)", ruled, "other differences from the FV app", bad.length); console.log(bad.slice(0, 10).join("\n"));
console.log("guide links", Object.keys(ids).length, "missing", Object.keys(ids).filter(function (i) { return !have[i]; }));
