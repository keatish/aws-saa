/* Drives a full session through all three modes against the DOM shim.
 * Run from the repo root, under either runtime:
 *   jsc test/smoke.js
 *   node test/smoke.js
 */

/* ─────────────────────────  runtime shim  ─────────────────────────
   Runs under JavaScriptCore (`jsc test/smoke.js`) and under Node (`node test/smoke.js`).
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

/* domshim.js declares everything with `var` and `function`, both of which a
   direct eval hoists into *this* scope — which is what lets app.js, eval'd
   below, close over `document`, `window` and `localStorage`. So this one has to
   stay a bare top-level eval rather than go through source(). */
eval(readText("test/domshim.js"));

var NOTES     = source("notes.js");
var QUESTIONS = source("questions.js");
var CARDS     = source("cards.js");

eval(readText("app.js"));

var $ = function (id) { return document.getElementById(id); };
var fails = [];
function check(cond, msg) { if (!cond) fails.push("FAIL: " + msg); }

var NN = NOTES.length, NQ = QUESTIONS.length, NC = CARDS.length;

/* ─────────────────────────  intro  ───────────────────────── */

check($("count-learn").textContent === NN + " topics", "intro topic count, got: " + $("count-learn").textContent);
check($("count-quiz").textContent === NQ + " questions", "intro question count, got: " + $("count-quiz").textContent);
check($("count-cards").textContent === NC + " cards", "intro card count, got: " + $("count-cards").textContent);
check($("intro-domains").children.length === 4, "4 domains in legend, got " + $("intro-domains").children.length);
check($("domain-filter").children.length === 5, "domain filter options, got " + $("domain-filter").children.length);

/* ─────────────────────────  study notes  ─────────────────────────
   Read every topic front to back, then assert the read state persisted and the
   contents screen reflects it. */

$("shuffle").checked = false;
modeCards[0].fire("click");
check($("learn").hidden === false, "contents screen shown");
check($("intro").hidden === true, "intro hidden");
check($("contents").children.length === 4, "one contents group per domain, got " + $("contents").children.length);
check($("learn-lede").textContent.indexOf("0 of " + NN) === 0, "nothing read yet, got: " + $("learn-lede").textContent);
check($("learn-start").textContent === "Start reading", "start label, got: " + $("learn-start").textContent);

$("learn-start").fire("click");
check($("reader").hidden === false, "reader shown");
check($("reader-counter").textContent === "Topic 1 of " + NN, "reader counter, got: " + $("reader-counter").textContent);
check($("reader-prev").disabled === true, "previous disabled on the first topic");

var bodies = 0, factLists = 0, traps = 0;
for (var i = 0; i < NN; i++) {
  var note = NOTES[i];   // shuffle does not apply to notes, so the order mirrors NOTES
  check($("reader-counter").textContent === "Topic " + (i + 1) + " of " + NN, "reader counter at " + i);
  check($("reader-title").textContent === note.title, "title at " + i + ", got: " + $("reader-title").textContent);
  check($("reader-domain").textContent === note.domain, "domain tag at " + i);
  if ($("reader-body").innerHTML.length > 400) bodies++;
  if ($("reader-facts").children.length === note.facts.length) factLists++;
  if ($("reader-trap").hidden === !note.trap) traps++;
  check($("reader-next").textContent === (i === NN - 1 ? "Mark read & finish" : "Mark read & continue →"),
        "next label at " + i + ", got: " + $("reader-next").textContent);
  $("reader-next").fire("click");
}
check(bodies === NN, "all " + NN + " bodies rendered, got " + bodies);
check(factLists === NN, "all fact lists rendered, got " + factLists);
check(traps === NN, "trap panel shown exactly when a trap exists, got " + traps);

/* finishing the last topic returns to the contents, now fully ticked */
check($("learn").hidden === false, "returned to contents after the last topic");
check($("learn-lede").textContent.indexOf(NN + " of " + NN) === 0, "all read, got: " + $("learn-lede").textContent);
check(localStorage.getItem("awssaa-read").split(",").length === NN, "read state persisted for every topic");

/* going back in reverse must not re-mark anything, and must not run off the end */
$("learn-start").fire("click");
$("reader-prev").fire("click");
check($("reader-counter").textContent === "Topic 1 of " + NN, "previous from the first topic is a no-op");

/* ─────────────────────────  questions: answer everything correctly  ───────────────────────── */

$("reader-contents").fire("click");
$("learn-home").fire("click");
check($("intro").hidden === false, "home returns to intro");

modeCards[1].fire("click");
check($("quiz").hidden === false, "quiz screen shown");

var multiSeen = 0, singleSeen = 0;
for (var j = 0; j < NQ; j++) {
  var q = QUESTIONS[j];
  var key = Array.isArray(q.answer) ? q.answer : [q.answer];
  check($("counter").textContent === "Question " + (j + 1) + " of " + NQ, "quiz counter at " + j);
  var opts = $("options").querySelectorAll("opt");
  check(opts.length === q.options.length, "option buttons at q" + q.id + ", got " + opts.length);

  if (key.length > 1) {
    multiSeen++;
    check($("pick-tag").hidden === false, "pick tag shown for multi-response q" + q.id);
    check($("submit-row").hidden === false, "submit row shown for multi-response q" + q.id);
    check($("submit").disabled === true, "submit disabled before anything is picked, q" + q.id);
    /* picking beyond the required count must be refused, as the real exam does */
    var extra = -1;
    for (var e = 0; e < q.options.length; e++) if (key.indexOf(e) === -1) { extra = e; break; }
    key.forEach(function (k) { opts[k].fire("click"); });
    check($("submit").disabled === false, "submit enabled once the right number is picked, q" + q.id);
    opts[extra].fire("click");
    check(opts[extra].classes.picked !== true, "a pick beyond the limit was refused, q" + q.id);
    check($("explain").hidden === true, "picking alone does not grade a multi-response question");
    $("submit").fire("click");
  } else {
    singleSeen++;
    check($("pick-tag").hidden === true, "no pick tag on single-response q" + q.id);
    check($("submit-row").hidden === true, "no submit row on single-response q" + q.id);
    opts[key[0]].fire("click");
  }

  check($("explain").hidden === false, "explanation shown at q" + q.id);
  check($("verdict-line").classes.correct === true, "marked correct at q" + q.id);
  check($("explanation").innerHTML.length > 20, "explanation text at q" + q.id);
  $("next").fire("click");   // on the last one this reads "See results"
}
check(multiSeen > 0, "the bank contains at least one multiple-response question");
check(singleSeen > 0, "the bank contains single-response questions");

check($("results").hidden === false, "results after the last question");
check($("score").textContent === NQ + " of " + NQ + " — 100%", "perfect score, got: " + $("score").textContent);
check($("scaled").hidden === false, "scaled estimate shown for questions");
check($("scaled").classes.pass === true, "100% is marked a pass");
check($("results-mode").textContent === "Practice questions", "results mode label");
check($("breakdown").children.length === 4, "breakdown rows, got " + $("breakdown").children.length);
check($("review").children.length === NQ, "review rows, got " + $("review").children.length);
check($("total-time").textContent.indexOf("elapsed") > 0, "elapsed shown");

/* ─────────────────────────  questions: getting them wrong  ───────────────────────── */

$("home").fire("click");
modeCards[1].fire("click");
var wrongQ = QUESTIONS[0];
var wrongKey = Array.isArray(wrongQ.answer) ? wrongQ.answer : [wrongQ.answer];
var wrongPick = 0;
while (wrongKey.indexOf(wrongPick) > -1) wrongPick++;
$("options").querySelectorAll("opt")[wrongPick].fire("click");
if (wrongKey.length > 1) $("submit").fire("click");
check($("verdict-line").classes.wrong === true, "a wrong answer is marked wrong");
check($("options").querySelectorAll("opt")[wrongPick].classes.wrong === true, "the chosen option is marked wrong");
check($("options").querySelectorAll("opt")[wrongKey[0]].classes.correct === true, "the right option is marked correct");
check($("notes").children.length === (wrongQ.notes || []).length, "distractor notes rendered");

/* ─────────────────────────  flashcards  ───────────────────────── */

$("home").fire("click");
modeCards[2].fire("click");
check($("cards").hidden === false, "flashcard screen shown");
check($("cards-counter").textContent === "Card 1 of " + NC, "card counter, got: " + $("cards-counter").textContent);
check($("cards-answer").hidden === true, "answer hidden before the flip");

var known = 0, versusShown = 0;
for (var k = 0; k < NC; k++) {
  var card = CARDS[k];
  check($("cards-counter").textContent === "Card " + (k + 1) + " of " + NC, "card counter at " + k);
  check($("cards-front").innerHTML === card.front, "front at " + k);
  check($("cards-answer").hidden === true, "answer hidden before the flip at " + k);
  $("flip").fire("click");
  check($("cards-answer").hidden === false, "answer shown after the flip at " + k);
  check($("cards-service").textContent === card.service, "service named at " + k);
  if ($("cards-versus").hidden === !card.versus) versusShown++;
  var knewIt = k % 4 !== 0;   // three quarters known
  if (knewIt) known++;
  $(knewIt ? "cards-got" : "cards-missed").fire("click");
}
check(versusShown === NC, "versus panel shown exactly when the card has one, got " + versusShown);
check($("results").hidden === false, "results after the last card");
check($("score").textContent === known + " of " + NC + " — " + Math.round(known / NC * 100) + "%",
      "flashcard score, got: " + $("score").textContent);
check($("results-mode").textContent === "Flashcards", "flashcard results label");
check($("scaled").hidden === true, "no scaled exam estimate for flashcards");

/* ─────────────────────────  filtering and the keyboard  ───────────────────────── */

$("home").fire("click");
$("domain-filter").value = "Design Cost-Optimized Architectures";
$("domain-filter").fire("change");
var nCost = QUESTIONS.filter(function (q) { return q.domain === "Design Cost-Optimized Architectures"; }).length;
check($("count-quiz").textContent === nCost + " questions", "counts follow the filter, got: " + $("count-quiz").textContent);

modeCards[1].fire("click");
check($("counter").textContent === "Question 1 of " + nCost, "quiz filtered, got: " + $("counter").textContent);
check($("domain").textContent === "Design Cost-Optimized Architectures", "filtered to the right domain");

/* keyboard: a letter answers a single-response question */
var kq = QUESTIONS.filter(function (q) { return q.domain === "Design Cost-Optimized Architectures"; })[0];
var kKey = Array.isArray(kq.answer) ? kq.answer : [kq.answer];
document.fire("keydown", { key: "ABCDE"[kKey[0]], preventDefault: function () {} });
if (kKey.length === 1) {
  check($("explain").hidden === false, "a letter key answered a single-response question");
  check($("verdict-line").classes.correct === true, "the keyboard answer was graded correct");
} else {
  check($("explain").hidden === true, "a letter key only ticks a multi-response option");
}

/* keyboard: space flips a flashcard, then N grades it as missed and advances */
$("home").fire("click");
$("domain-filter").value = "";
modeCards[2].fire("click");
document.fire("keydown", { key: " ", preventDefault: function () {} });
check($("cards-answer").hidden === false, "Space flipped the card");

/* A second Space or Enter must NOT grade the card. Revealing the answer focuses
   "I knew it", so in a real browser a double-tap of the flip key reached that
   button's default activation and silently marked the card known.

   The shim has no native button activation, so it cannot reproduce that directly
   — the counter below is the actual guard. It asserts the handler called
   preventDefault() for both keys, which is what stops the browser activating the
   focused button. Do not "simplify" this to only checking the counter text: that
   passes even with the fix removed. */
var swallowed = 0;
[" ", "Enter"].forEach(function (k) {
  document.fire("keydown", { key: k, preventDefault: function () { swallowed++; } });
  check($("cards-counter").textContent === "Card 1 of " + NC,
        "a second " + (k === " " ? "Space" : "Enter") + " did not grade the card");
});
check(swallowed === 2, "both repeat keys were swallowed, got " + swallowed);

document.fire("keydown", { key: "n", preventDefault: function () {} });
check($("cards-counter").textContent === "Card 2 of " + NC, "N graded and advanced");

/* keyboard: arrows move through the study notes */
$("home").fire("click");
modeCards[0].fire("click");
$("learn-start").fire("click");
var startedAt = $("reader-counter").textContent;
document.fire("keydown", { key: "ArrowRight", preventDefault: function () {} });
check($("reader-counter").textContent !== startedAt, "ArrowRight advanced the reader");
document.fire("keydown", { key: "ArrowLeft", preventDefault: function () {} });
check($("reader-counter").textContent === startedAt, "ArrowLeft went back");

/* a modifier must not trigger any of the above */
var before = $("reader-counter").textContent;
document.fire("keydown", { key: "ArrowRight", metaKey: true, preventDefault: function () {} });
check($("reader-counter").textContent === before, "Cmd+ArrowRight was ignored");

if (fails.length) {
  fails.forEach(function (f) { say(f); });
  die(fails.length + " FAILURES");
}
say("all smoke checks pass");
