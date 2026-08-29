/* Data integrity checks for notes.js, questions.js and cards.js.
 * Run from the repo root, under either runtime:
 *   jsc test/data.js
 *   node test/data.js
 */

/* ─────────────────────────  runtime shim  ─────────────────────────
   Runs under JavaScriptCore (`jsc test/data.js`) and under Node (`node test/data.js`).
   jsc supplies load/readFile/print as globals; Node supplies none of them.

   The shim is duplicated in both check scripts rather than factored into a
   module, because importing it would itself need the runtime-specific mechanism
   it exists to paper over.

   `load()` is deliberately not used. The data files declare `const NOTES = …`,
   and a const declared inside a direct eval is scoped to that eval rather than
   to the enclosing scope — so the value has to be handed back out as the eval's
   trailing expression. That is what source() does. */

var IS_NODE = typeof process !== "undefined" && !!(process.versions && process.versions.node);
var readText = typeof readFile === "function"
  ? readFile
  : function (p) { return require("fs").readFileSync(p, "utf8"); };
var say = typeof print === "function" ? print : console.log;

/* Exits nonzero, so a shell `&&` or `set -e` actually gates on the result.
   jsc has no process.exit but exits 3 on an uncaught exception — before this,
   both scripts printed their failures and then exited 0, which made the gate in
   deploy.sh decorative. */
function die(message) {
  say(message);
  if (IS_NODE) process.exit(1);
  throw new Error(message);
}

/* "notes.js" -> the NOTES array it declares. */
function source(file) {
  return eval(readText(file) + "\n;" + file.replace(/\.js$/, "").toUpperCase());
}

var NOTES     = source("notes.js");
var QUESTIONS = source("questions.js");
var CARDS     = source("cards.js");

/* Must stay in step with DOMAINS in app.js. An item with a domain outside this
   list is still served and scored, but is silently dropped from the results
   breakdown — which is exactly the sort of thing nobody notices. */
var DOMAINS = [
  "Design Secure Architectures",
  "Design Resilient Architectures",
  "Design High-Performing Architectures",
  "Design Cost-Optimized Architectures"
];

var LETTERS = "ABCDE";
var fails = [];
function fail(m) { fails.push(m); }

function present(obj, field, label) {
  if (!obj[field] || !String(obj[field]).trim()) fail(label + " missing " + field);
}

/* ─────────────────────────  study notes  ───────────────────────── */

var noteIds = {};
NOTES.forEach(function (n) {
  var label = "note " + n.id;
  if (!n.id) fail("a note has no id");
  if (noteIds[n.id]) fail("duplicate note id " + n.id);
  noteIds[n.id] = 1;

  if (DOMAINS.indexOf(n.domain) === -1) fail(label + " unknown domain: " + n.domain);
  ["title", "body", "source"].forEach(function (f) { present(n, f, label); });

  if (!(n.minutes >= 2 && n.minutes <= 6)) fail(label + " minutes out of range: " + n.minutes);
  if (!n.facts || !n.facts.length) fail(label + " has no facts");
  (n.facts || []).forEach(function (f, i) {
    if (!f || !String(f).trim()) fail(label + " fact " + i + " is empty");
  });

  /* The body is the teaching; a stub would render as an empty screen. */
  if (String(n.body).length < 400) fail(label + " body is too short to teach anything");

  /* Every topic links the page it derives from — that is how the content gets
     re-verified as AWS moves. */
  if (String(n.source).indexOf("<a href=") === -1) fail(label + " source is not a link");
});

/* Notes are read front to back, so each domain's topics must be contiguous —
   otherwise the reader jumps between domains mid-run. */
var seenDomains = [];
NOTES.forEach(function (n) {
  if (seenDomains[seenDomains.length - 1] !== n.domain) {
    if (seenDomains.indexOf(n.domain) > -1) fail("notes for " + n.domain + " are not contiguous");
    seenDomains.push(n.domain);
  }
});

/* ─────────────────────────  questions  ───────────────────────── */

var key = { A: 0, B: 0, C: 0, D: 0, E: 0 };
var picks = 0;
var qIds = {};

QUESTIONS.forEach(function (q) {
  var label = "q" + q.id;
  if (qIds[q.id]) fail("duplicate question id " + q.id);
  qIds[q.id] = 1;

  if (DOMAINS.indexOf(q.domain) === -1) fail(label + " unknown domain: " + q.domain);
  ["question", "explanation", "source"].forEach(function (f) { present(q, f, label); });

  if (q.options.length < 4 || q.options.length > 5) {
    fail(label + " has " + q.options.length + " options, want 4 or 5");
  }
  q.options.forEach(function (o, i) {
    if (!o || !String(o).trim()) fail(label + " option " + LETTERS[i] + " is empty");
  });

  var answer = Array.isArray(q.answer) ? q.answer : [q.answer];
  if (!answer.length) fail(label + " has no answer");
  var seen = {};
  answer.forEach(function (a) {
    if (!(a >= 0 && a < q.options.length)) fail(label + " answer index " + a + " out of range");
    if (seen[a]) fail(label + " repeats answer index " + a);
    seen[a] = 1;
    key[LETTERS[a]]++;
    picks++;
  });

  /* A multiple-response question needs distractors left over, or picking the
     right number of options is the same as answering it. */
  if (answer.length > 1 && q.options.length - answer.length < 2) {
    fail(label + " is multiple response with fewer than two distractors");
  }

  var noteLetters = {};
  (q.notes || []).forEach(function (n) {
    var at = LETTERS.indexOf(n.letter);
    if (at === -1 || at >= q.options.length) fail(label + " note letter " + n.letter + " is not an option");
    if (answer.indexOf(at) > -1) fail(label + " note " + n.letter + " points at a correct answer");
    if (noteLetters[n.letter]) fail(label + " has two notes for " + n.letter);
    noteLetters[n.letter] = 1;
    present(n, "text", label + " note " + n.letter);
  });

  if (String(q.source).indexOf("<a href=") === -1) fail(label + " source is not a link");
});

/* The key must carry no positional signal in either direction: no letter may
   dominate, and no letter may be so rare that eliminating it is free. E only
   exists on five-option questions, so it is measured against those. */
var fiveOptionPicks = 0;
QUESTIONS.forEach(function (q) {
  if (q.options.length === 5) fiveOptionPicks += (Array.isArray(q.answer) ? q.answer.length : 1);
});
["A", "B", "C", "D"].forEach(function (L) {
  var share = key[L] / picks;
  if (share > 0.40) fail("answer key is " + Math.round(share * 100) + "% " + L + " — reorder some options");
  if (share < 0.10) fail("answer key is only " + Math.round(share * 100) + "% " + L + " — " + L + " reads as never correct");
});
if (fiveOptionPicks && key.E === 0) fail("E is never a correct answer on any five-option question");

/* ─────────────────────────  flashcards  ───────────────────────── */

var cardIds = {};
CARDS.forEach(function (c) {
  var label = "card " + c.id;
  if (cardIds[c.id]) fail("duplicate card id " + c.id);
  cardIds[c.id] = 1;
  if (DOMAINS.indexOf(c.domain) === -1) fail(label + " unknown domain: " + c.domain);
  ["category", "front", "service", "back"].forEach(function (f) { present(c, f, label); });
  if (String(c.front).indexOf(c.service) > -1) fail(label + " gives the answer away in the front");
});

/* ─────────────────────────  coverage  ───────────────────────── */

/* Every domain must be answerable in every mode, or picking that domain in the
   filter lands the reader on a mode that silently does nothing. */
DOMAINS.forEach(function (d) {
  var inD = function (x) { return x.domain === d; };
  if (!NOTES.filter(inD).length) fail("no study notes for " + d);
  if (!QUESTIONS.filter(inD).length) fail("no questions for " + d);
  if (!CARDS.filter(inD).length) fail("no flashcards for " + d);
});

/* ─────────────────────────  report  ───────────────────────── */

if (fails.length) {
  fails.forEach(function (f) { say("FAIL: " + f); });
  die(fails.length + " FAILURES");
}

say("data ok — " + NOTES.length + " notes, " + QUESTIONS.length + " questions, " +
    CARDS.length + " cards");
say("answer key  A:" + key.A + "  B:" + key.B + "  C:" + key.C + "  D:" + key.D + "  E:" + key.E +
    "  (" + picks + " picks across " + QUESTIONS.length + " questions)");
