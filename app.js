/* State, rendering and keyboard handling for all three modes.
 *
 * Classic script, loaded after notes.js, questions.js and cards.js, wrapped in
 * an IIFE. It reads the globals NOTES, QUESTIONS and CARDS and never mutates
 * them.
 */

(function () {
  "use strict";

  /* The four SAA-C03 domains and their published exam weights. An item whose
     `domain` string is not in this list is still served and scored, but is
     omitted from the results breakdown — so keep the strings in sync.
     test/data.js fails on an unknown domain. */
  const DOMAINS = [
    { name: "Design Secure Architectures", weight: "30%" },
    { name: "Design Resilient Architectures", weight: "26%" },
    { name: "Design High-Performing Architectures", weight: "24%" },
    { name: "Design Cost-Optimized Architectures", weight: "20%" }
  ];

  /* Score bands as a fraction of the total, read top-down, first match wins —
     so this needs no editing when items are added. The bands are pitched at
     SAA-C03's 72% pass mark, which is higher than the associate exams people
     usually compare it to. */
  const VERDICTS = [
    { min: 1.00, text: "Clean sweep. Book the exam." },
    { min: 0.85, text: "Comfortably clear of the line. Spend what is left on the weakest domain below rather than on more breadth — at this level the marginal question is worth less than a second pass over what you already got wrong." },
    { min: 0.72, text: "Over the pass mark, but not by much. SAA-C03 draws on a far larger pool than this one and its wording is deliberately close-run, so treat a thin margin here as a fail there. Push the weakest domain up before booking." },
    { min: 0.55, text: "Under the line. The gap on this exam is almost never the services themselves — it is the constraint that picks between two of them. Work the study notes for the weakest domain below, paying attention to the *easily confused* panels, then come back." },
    { min: 0.00, text: "Early days. SAA-C03 assumes you already know roughly what each service does and asks which one a scenario is pointing at, so start with the study notes rather than the questions — every topic links the AWS page it came from." }
  ];

  const LETTERS = ["A", "B", "C", "D", "E"];
  const WORDS = ["", "ONE", "TWO", "THREE", "FOUR", "FIVE"];
  const READ_KEY = "awssaa-read";

  const $ = function (id) { return document.getElementById(id); };

  let mode = "quiz";   // "learn" | "quiz" | "cards"
  let items = [];      // the filtered, possibly shuffled working set
  let index = 0;
  let answers = [];    // quiz: array of chosen option indices. cards: true / false
  let picks = [];      // quiz, multiple response: what is ticked but not yet submitted
  let locked = false;  // answered / flipped
  let runStart = 0;

  /* Study notes are a reader, not a run, so they carry their own cursor. */
  let notes = [];
  let noteIndex = 0;
  let read = readSet();

  /* ─────────────────────────  helpers  ───────────────────────── */

  function pool(m) { return m === "cards" ? CARDS : m === "learn" ? NOTES : QUESTIONS; }

  function shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  function mmss(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  /* A question's answer may be a single index or a list of them. Everything
     downstream works on the sorted list, so this is the only place that
     difference is resolved. */
  function answerOf(q) {
    return (Array.isArray(q.answer) ? q.answer.slice() : [q.answer]).sort(function (a, b) { return a - b; });
  }

  function sameSet(a, b) {
    if (!a || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  /* Focusing a button scrolls it into view, which throws the top of a long
     explanation above the viewport. Focus without the scroll, then scroll to
     what the reader actually wants to see. */
  function focusQuietly(el) {
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }

  function bringIntoView(el) {
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function correct(i) {
    if (mode === "cards") return answers[i] === true;
    return sameSet(answers[i], answerOf(items[i]));
  }

  function label(item) {
    return mode === "cards" ? item.front : item.question;
  }

  function filtered(list) {
    const d = $("domain-filter").value;
    return d ? list.filter(function (x) { return x.domain === d; }) : list.slice();
  }

  /* ─────────────────────────  theme  ───────────────────────── */

  function initTheme() {
    let saved = null;
    try { saved = localStorage.getItem("awssaa-theme"); } catch (e) { /* private mode */ }
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    }
    $("theme-toggle").addEventListener("click", function () {
      const root = document.documentElement;
      const dark = root.getAttribute("data-theme")
        ? root.getAttribute("data-theme") === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
      const next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("awssaa-theme", next); } catch (e) { /* ignore */ }
    });
  }

  /* ─────────────────────────  read state  ─────────────────────────
     Which topics have been read, persisted across visits. Every accessor is
     wrapped — private browsing can make localStorage itself throw. */

  function readSet() {
    const set = {};
    let raw = null;
    try { raw = localStorage.getItem(READ_KEY); } catch (e) { return set; }
    if (!raw) return set;
    raw.split(",").forEach(function (id) { if (id) set[id] = true; });
    return set;
  }

  function saveRead() {
    const ids = Object.keys(read).filter(function (k) { return read[k]; });
    try { localStorage.setItem(READ_KEY, ids.join(",")); } catch (e) { /* ignore */ }
  }

  /* ─────────────────────────  screens  ───────────────────────── */

  const SCREENS = ["intro", "learn", "reader", "quiz", "cards", "results"];

  function show(id) {
    SCREENS.forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo(0, 0);
  }

  function renderIntro() {
    const sel = $("domain-filter");
    sel.innerHTML = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = "All domains";
    sel.appendChild(all);
    DOMAINS.forEach(function (d) {
      const o = document.createElement("option");
      o.value = d.name;
      o.textContent = d.name;
      sel.appendChild(o);
    });

    const list = $("intro-domains");
    list.innerHTML = "";
    DOMAINS.forEach(function (d) {
      const inDomain = function (x) { return x.domain === d.name; };
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = d.name;
      const right = document.createElement("span");
      right.className = "weight";
      right.textContent = d.weight + " · " + NOTES.filter(inDomain).length + " topics · " +
        QUESTIONS.filter(inDomain).length + " questions · " + CARDS.filter(inDomain).length + " cards";
      li.appendChild(name);
      li.appendChild(right);
      list.appendChild(li);
    });

    updateCounts();
    sel.addEventListener("change", updateCounts);
  }

  function updateCounts() {
    $("count-learn").textContent = filtered(NOTES).length + " topics";
    $("count-quiz").textContent = filtered(QUESTIONS).length + " questions";
    $("count-cards").textContent = filtered(CARDS).length + " cards";
  }

  /* ─────────────────────────  progress strip  ───────────────────────── */

  function renderProgress(el) {
    el.innerHTML = "";
    items.forEach(function (item, i) {
      const cell = document.createElement("span");
      if (answers[i] !== undefined) {
        cell.className = correct(i) ? "correct" : "wrong";
      } else if (i === index) {
        cell.className = "current";
      }
      el.appendChild(cell);
    });
  }

  /* ─────────────────────────  study notes: contents  ───────────────────────── */

  function renderContents() {
    notes = filtered(NOTES);
    const done = notes.filter(function (n) { return read[n.id]; }).length;

    $("learn-lede").textContent = notes.length
      ? done + " of " + notes.length + " topics read. Pick one, or start from the first you haven't."
      : "No topics in that domain.";

    const wrap = $("contents");
    wrap.innerHTML = "";

    DOMAINS.forEach(function (d) {
      const mine = notes.filter(function (n) { return n.domain === d.name; });
      if (!mine.length) return;

      const group = document.createElement("div");
      group.className = "contents-group";

      const head = document.createElement("h4");
      const name = document.createElement("span");
      name.textContent = d.name;
      const weight = document.createElement("span");
      weight.className = "weight";
      weight.textContent = d.weight + " of the exam";
      head.appendChild(name);
      head.appendChild(weight);
      group.appendChild(head);

      const ul = document.createElement("ul");
      ul.className = "toc";
      mine.forEach(function (n) {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "toc-item" + (read[n.id] ? " read" : "");

        const tick = document.createElement("span");
        tick.className = "tick";
        tick.textContent = read[n.id] ? "✓" : "○";

        const title = document.createElement("span");
        title.className = "title";
        title.textContent = n.title;

        const mins = document.createElement("span");
        mins.className = "mins";
        mins.textContent = n.minutes + " min";

        btn.appendChild(tick);
        btn.appendChild(title);
        btn.appendChild(mins);
        btn.addEventListener("click", function () { openNote(notes.indexOf(n)); });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      group.appendChild(ul);
      wrap.appendChild(group);
    });

    $("learn-start").disabled = !notes.length;
    $("learn-start").textContent = done && done < notes.length ? "Continue reading" : "Start reading";
    show("learn");
  }

  /* ─────────────────────────  study notes: reader  ───────────────────────── */

  function openNote(i) {
    if (i < 0 || i >= notes.length) return;
    noteIndex = i;
    const n = notes[noteIndex];

    const strip = $("reader-progress");
    strip.innerHTML = "";
    notes.forEach(function (x, j) {
      const cell = document.createElement("span");
      if (read[x.id]) cell.className = "correct";
      else if (j === noteIndex) cell.className = "current";
      strip.appendChild(cell);
    });

    $("reader-counter").textContent = "Topic " + (noteIndex + 1) + " of " + notes.length;
    $("reader-domain").textContent = n.domain;
    $("reader-minutes").textContent = n.minutes + " min read";
    $("reader-title").textContent = n.title;
    $("reader-body").innerHTML = n.body;

    const facts = $("reader-facts");
    facts.innerHTML = "";
    (n.facts || []).forEach(function (f) {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.innerHTML = f;
      li.appendChild(span);
      facts.appendChild(li);
    });

    $("reader-trap").hidden = !n.trap;
    $("reader-trap-body").innerHTML = n.trap || "";

    $("reader-source").innerHTML = n.source ? "Docs: " + n.source : "";
    $("reader-source").hidden = !n.source;

    $("reader-prev").disabled = noteIndex === 0;
    $("reader-next").textContent = noteIndex === notes.length - 1
      ? "Mark read & finish"
      : "Mark read & continue →";

    show("reader");
  }

  function advanceNote(step) {
    if (step > 0) {
      read[notes[noteIndex].id] = true;
      saveRead();
      if (noteIndex === notes.length - 1) { renderContents(); return; }
    }
    openNote(noteIndex + step);
  }

  /* ─────────────────────────  practice questions  ───────────────────────── */

  function renderQuestion() {
    const q = items[index];
    const key = answerOf(q);
    const multi = key.length > 1;
    locked = false;
    picks = [];

    renderProgress($("progress"));
    $("counter").textContent = "Question " + (index + 1) + " of " + items.length;
    $("domain").textContent = q.domain;
    $("pick-tag").hidden = !multi;
    $("pick-tag").textContent = "Choose " + WORDS[key.length];

    $("question").innerHTML = q.question;

    const snippet = $("snippet");
    snippet.hidden = !q.snippet;
    snippet.textContent = q.snippet || "";

    const list = $("options");
    list.innerHTML = "";
    q.options.forEach(function (text, i) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt";
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = LETTERS[i];
      const body = document.createElement("span");
      body.innerHTML = text;
      btn.appendChild(letter);
      btn.appendChild(body);
      btn.addEventListener("click", function () { tap(i); });
      li.appendChild(btn);
      list.appendChild(li);
    });

    /* Single response locks on the first click, exactly like the real exam's
       one-and-done feel here; multiple response needs a submit. */
    $("submit-row").hidden = !multi;
    $("submit-hint").textContent = "Pick " + key.length + ", then ↵";
    $("submit").disabled = true;

    $("explain").hidden = true;
    $("next").hidden = true;
    $("next").textContent = index === items.length - 1 ? "See results" : "Next";
  }

  function tap(i) {
    if (locked) return;
    const q = items[index];
    const need = answerOf(q).length;

    if (need === 1) { grade([i]); return; }

    const at = picks.indexOf(i);
    if (at > -1) picks.splice(at, 1);
    else if (picks.length < need) picks.push(i);
    else return;  /* at the limit — the exam will not let you pick a third either */

    const buttons = $("options").querySelectorAll(".opt");
    for (let j = 0; j < buttons.length; j++) {
      buttons[j].classList.toggle("picked", picks.indexOf(j) > -1);
    }
    $("submit").disabled = picks.length !== need;
  }

  function submit() {
    if (locked) return;
    const need = answerOf(items[index]).length;
    if (picks.length !== need) return;
    grade(picks.slice());
  }

  function grade(chosen) {
    locked = true;
    const sorted = chosen.slice().sort(function (a, b) { return a - b; });
    answers[index] = sorted;

    const q = items[index];
    const key = answerOf(q);
    const right = sameSet(sorted, key);
    const buttons = $("options").querySelectorAll(".opt");

    for (let i = 0; i < buttons.length; i++) {
      buttons[i].disabled = true;
      buttons[i].classList.remove("picked");
      if (key.indexOf(i) > -1) buttons[i].classList.add("correct");
      else if (sorted.indexOf(i) > -1) buttons[i].classList.add("wrong");
    }

    const names = key.map(function (i) { return LETTERS[i]; }).join(" and ");
    const line = $("verdict-line");
    line.className = "verdict-line " + (right ? "correct" : "wrong");
    line.textContent = right
      ? (key.length > 1 ? "Both right." : "Correct.")
      : "Not quite — the answer is " + names + ".";

    $("explanation").innerHTML = q.explanation;

    const notesEl = $("notes");
    notesEl.innerHTML = "";
    /* Sorted here rather than in the data file, so authoring order never leaks
       into the UI — rebalancing the answer key reorders options and letters. */
    const ordered = (q.notes || []).slice().sort(function (a, b) {
      return LETTERS.indexOf(a.letter) - LETTERS.indexOf(b.letter);
    });
    ordered.forEach(function (n) {
      const li = document.createElement("li");
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.textContent = n.letter;
      const text = document.createElement("span");
      text.innerHTML = n.text;
      li.appendChild(letter);
      li.appendChild(text);
      notesEl.appendChild(li);
    });

    $("source").innerHTML = q.source ? "Docs: " + q.source : "";
    $("source").hidden = !q.source;

    $("submit-row").hidden = true;
    $("explain").hidden = false;
    $("next").hidden = false;
    renderProgress($("progress"));
    focusQuietly($("next"));
    bringIntoView($("explain"));
  }

  /* ─────────────────────────  flashcards  ───────────────────────── */

  function renderCard() {
    const c = items[index];
    locked = false;

    renderProgress($("cards-progress"));
    $("cards-counter").textContent = "Card " + (index + 1) + " of " + items.length;
    $("cards-domain").textContent = c.domain;
    $("cards-category").textContent = c.category;
    $("cards-front").innerHTML = c.front;

    $("cards-answer").hidden = true;
    $("flip-row").hidden = false;
    focusQuietly($("flip"));
  }

  function flip() {
    if (locked) return;
    locked = true;

    const c = items[index];
    $("cards-service").textContent = c.service;
    $("cards-back").innerHTML = c.back;

    $("cards-versus").hidden = !c.versus;
    $("cards-versus").innerHTML = c.versus || "";

    $("cards-source").innerHTML = c.source ? "Docs: " + c.source : "";
    $("cards-source").hidden = !c.source;

    $("flip-row").hidden = true;
    $("cards-answer").hidden = false;
    focusQuietly($("cards-got"));
    bringIntoView($("cards-answer"));
  }

  function gradeCard(knewIt) {
    if (!locked) return;
    answers[index] = knewIt;
    renderProgress($("cards-progress"));
    advance();
  }

  /* ─────────────────────────  flow  ───────────────────────── */

  function advance() {
    if (index === items.length - 1) { renderResults(); return; }
    index += 1;
    if (mode === "cards") renderCard(); else renderQuestion();
  }

  function start(m) {
    mode = m || mode;

    if (mode === "learn") { renderContents(); return; }

    const set = filtered(pool(mode));
    if (!set.length) return;

    items = $("shuffle").checked ? shuffled(set) : set;
    index = 0;
    answers = [];
    runStart = Date.now();

    if (mode === "cards") { show("cards"); renderCard(); }
    else { show("quiz"); renderQuestion(); }
  }

  /* ─────────────────────────  results  ───────────────────────── */

  function renderResults() {
    const total = items.length;
    const got = items.reduce(function (n, _, i) { return n + (correct(i) ? 1 : 0); }, 0);
    const pct = total ? got / total : 0;

    $("results-mode").textContent = mode === "cards" ? "Flashcards" : "Practice questions";
    $("total-time").textContent = mmss(Date.now() - runStart) + " elapsed";
    $("score").textContent = got + " of " + total + " — " + Math.round(pct * 100) + "%";

    /* AWS reports a scaled 100–1000 score and does not publish the mapping, so
       this is a straight linear estimate anchored at 72% → 720, and is labelled
       as an estimate on screen. It is shown for questions only; flashcards are
       self-graded recall, not an exam simulation. */
    const scaled = $("scaled");
    scaled.hidden = mode !== "quiz";
    if (mode === "quiz") {
      const est = Math.max(100, Math.round(pct * 1000));
      scaled.className = "scaled " + (est >= 720 ? "pass" : "fail");
      scaled.innerHTML = "Roughly <strong>" + est + "/1000</strong> against a 720 pass mark — an " +
        "estimate only. AWS scales its scores and does not publish the mapping.";
    }

    $("verdict").textContent = VERDICTS.filter(function (v) { return pct >= v.min; })[0].text;

    const breakdown = $("breakdown");
    breakdown.innerHTML = "";
    DOMAINS.forEach(function (d) {
      const mine = [];
      items.forEach(function (x, i) { if (x.domain === d.name) mine.push(i); });
      if (!mine.length) return;
      const hits = mine.filter(correct).length;

      const li = document.createElement("li");
      const row = document.createElement("div");
      row.className = "row";
      const name = document.createElement("span");
      name.textContent = d.name;
      const tally = document.createElement("span");
      tally.className = "tally";
      tally.textContent = hits + "/" + mine.length + " · " + d.weight + " of the exam";
      row.appendChild(name);
      row.appendChild(tally);

      const bar = document.createElement("div");
      bar.className = "bar";
      const fill = document.createElement("i");
      fill.style.width = Math.round((hits / mine.length) * 100) + "%";
      if (hits / mine.length < 0.72) fill.classList.add("low");
      bar.appendChild(fill);

      li.appendChild(row);
      li.appendChild(bar);
      breakdown.appendChild(li);
    });

    const review = $("review");
    review.innerHTML = "";
    items.forEach(function (item, i) {
      const right = correct(i);
      const li = document.createElement("li");

      const text = document.createElement("span");
      text.className = "q";
      text.innerHTML = label(item);

      const verdict = document.createElement("span");
      verdict.className = "a " + (right ? "correct" : "wrong");
      if (mode === "cards") {
        verdict.textContent = right ? "Knew it — " + item.service : "Missed — " + item.service;
      } else {
        const key = answerOf(item).map(function (n) { return LETTERS[n]; }).join(" and ");
        const mineChosen = (answers[i] || []).map(function (n) { return LETTERS[n]; }).join(" and ");
        verdict.textContent = right
          ? "Correct — " + key
          : "You chose " + (mineChosen || "nothing") + ", the answer is " + key;
      }

      li.appendChild(text);
      li.appendChild(verdict);
      review.appendChild(li);
    });

    show("results");
  }

  /* ─────────────────────────  wiring  ───────────────────────── */

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const target = e.target || {};
    const tag = target.tagName || "";
    const inField = tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT";
    const key = (e.key || "").toUpperCase();

    if (!$("intro").hidden) {
      if (e.key === "Enter" && !inField) { e.preventDefault(); start("learn"); }
      return;
    }

    if (!$("learn").hidden) {
      if (e.key === "Enter" && !inField) { e.preventDefault(); $("learn-start").click(); }
      return;
    }

    if (!$("reader").hidden) {
      if (e.key === "ArrowLeft" && noteIndex > 0) { e.preventDefault(); advanceNote(-1); }
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); advanceNote(1); }
      return;
    }

    if (!$("results").hidden) {
      if (e.key === "Enter" && !inField) { e.preventDefault(); start(mode); }
      return;
    }

    if (!$("quiz").hidden) {
      if (!locked) {
        let pick = LETTERS.indexOf(key);
        if (pick === -1 && key >= "1" && key <= "5") pick = Number(key) - 1;
        if (pick > -1 && pick < items[index].options.length) { e.preventDefault(); tap(pick); return; }
        if (e.key === "Enter") { e.preventDefault(); submit(); }
      } else if (e.key === "Enter") {
        e.preventDefault();
        advance();
      }
      return;
    }

    if (!$("cards").hidden) {
      if (!locked) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
      } else {
        if (key === "Y" || key === "1") { e.preventDefault(); gradeCard(true); }
        else if (key === "N" || key === "2") { e.preventDefault(); gradeCard(false); }
        /* Revealing the answer focuses "I knew it", so without this a second
           Space or Enter — a double-tap of the very key that flipped the card —
           reaches that button's default activation and silently grades the card
           as known. Swallow both: grading is Y/N, and guessing which way the
           reader meant would quietly inflate the score. */
        else if (e.key === " " || e.key === "Enter") { e.preventDefault(); }
      }
    }
  });

  const cards = document.querySelectorAll(".mode-card");
  for (let i = 0; i < cards.length; i++) {
    cards[i].addEventListener("click", function () { start(this.getAttribute("data-mode")); });
  }

  $("learn-start").addEventListener("click", function () {
    let at = 0;
    for (let i = 0; i < notes.length; i++) { if (!read[notes[i].id]) { at = i; break; } }
    openNote(at);
  });
  $("learn-home").addEventListener("click", function () { show("intro"); });
  $("reader-prev").addEventListener("click", function () { advanceNote(-1); });
  $("reader-next").addEventListener("click", function () { advanceNote(1); });
  $("reader-contents").addEventListener("click", renderContents);

  $("submit").addEventListener("click", submit);
  $("next").addEventListener("click", advance);
  $("flip").addEventListener("click", flip);
  $("cards-got").addEventListener("click", function () { gradeCard(true); });
  $("cards-missed").addEventListener("click", function () { gradeCard(false); });
  $("restart").addEventListener("click", function () { start(mode); });
  $("home").addEventListener("click", function () { show("intro"); });

  initTheme();
  renderIntro();
})();
