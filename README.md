# AWS Solutions Architect – Associate

Study notes, practice questions and decision flashcards for the [AWS Certified Solutions Architect –
Associate](https://aws.amazon.com/certification/certified-solutions-architect-associate/) exam
(SAA-C03).

**Live:** https://aws-saa.keatish.workers.dev · **Source:** https://github.com/keatish/aws-saa

SAA-C03 is **65 questions in 130 minutes**, scored 100–1000 with a **720 to pass**. Almost every
question is a scenario: a workload, a constraint, and four services that would all technically work.
What it rewards is knowing *which one the constraint points at* — and constraints on this exam are
specific, so the trick is reading for the words that eliminate. Hence three modes:

- **Study notes** (32) — exam-shaped explanations of each design decision, each ending with the
  facts that actually get tested and an *easily confused* panel naming the distinction the question
  writers lean on. Read-state is remembered between visits.
- **Practice questions** (80) — scenario questions in exam format, single and multiple response,
  with the reasoning behind every distractor and a docs link for every answer.
- **Flashcards** (90) — a requirement on the front, the service on the back, and the neighbouring
  service the wording would have to change to reach. On this exam the distractor is nearly always a
  real service solving an adjacent problem, so that `versus` panel is the point of the deck.

All three can be filtered to a single domain, so you can hammer whichever one the results screen
says is weakest.

No framework, no build step, no backend, no dependencies.

## Run it

Open `index.html` in a browser. That's it.

## Coverage

Weighted to the published SAA-C03 exam guide (version 1.1).

| Domain | Exam weight | Topics | Questions | Cards |
| --- | --- | --- | --- | --- |
| Design Secure Architectures | 30% | 10 | 24 | 24 |
| Design Resilient Architectures | 26% | 8 | 21 | 24 |
| Design High-Performing Architectures | 24% | 8 | 20 | 24 |
| Design Cost-Optimized Architectures | 20% | 6 | 15 | 18 |

## Files

| File | What's in it |
| --- | --- |
| `index.html` | Markup for the six screens: intro, contents, reader, quiz, flashcards, results |
| `styles.css` | Design tokens and layout; light and dark themes |
| `notes.js` | The study notes |
| `questions.js` | The practice question bank |
| `cards.js` | The flashcard deck |
| `app.js` | Mode selection, state, scoring, read-tracking, keyboard handling |
| `wrangler.jsonc` | Deploy config: assets directory, check gate, 404 handling |
| `.assetsignore` | Which files stay off the live site |
| `deploy.sh` | Manual deploy |
| `test/` | Two check scripts, runnable under Node or JavaScriptCore — see below |

## Keyboard

Questions: `A`–`E` or `1`–`5` to pick, `Enter` to submit a multiple-response question and to
advance. Flashcards: `Space` to flip, then `Y` or `N`. Notes: `←` `→` to move between topics.

## Editing the content

Each data file documents its own entry shape at the top. A question looks like this:

```js
{
  id: 42,
  domain: "Design Resilient Architectures",   // must appear in DOMAINS in app.js
  skills: ["SQS", "Visibility timeout"],
  question: "…",                              // HTML allowed
  options: ["…", "…", "…", "…"],              // 4 or 5, HTML allowed
  answer: 2,                                  // or [1, 3] for "Choose TWO"
  explanation: "…",                           // HTML allowed
  notes: [{ letter: "A", text: "…" }],        // why each *distractor* is tempting
  source: '<a href=…>Amazon SQS</a>'
}
```

Multiple response needs no separate flag: `app.js` derives the "Choose TWO" badge, the pick limit
and the submit button from the length of `answer`.

Add or remove entries freely — every counter, the progress strip, the per-domain breakdown and the
scoring all derive from the arrays. The one list to keep in step is `DOMAINS` in `app.js`: an item
whose `domain` string is not in it is still served and scored, but is left out of the results
breakdown. `test/data.js` fails on an unknown domain, so it will tell you.

## Checks

Both scripts run under **either** JavaScriptCore (which ships with macOS, so the site itself needs
no toolchain) or Node. Run them from the repo root:

```bash
node test/data.js     # data integrity: schemas, domains, duplicate ids, answer-key balance
node test/smoke.js    # drives a full session through all three modes against a minimal DOM shim

# or, with no Node installed:
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc
$JSC test/data.js && $JSC test/smoke.js
```

Both **exit nonzero** when a check fails, so `&&`, `set -e` and the deploy gate all work.
JavaScriptCore has no `process.exit`, so under jsc a failure is signalled by an uncaught throw
(exit 3); under Node it is `process.exit(1)`.

`test/data.js` enforces the content conventions worth keeping. The one that needs explaining is the
**answer-key balance**: no letter may hold more than 40% of the correct answers, *and none may hold
less than 10%*. The lower bound matters as much as the upper one — an option letter that is never
correct can be eliminated for free, which is a positional tell in the other direction. It also
requires that `E` be correct at least once across the five-option questions, and that no `notes`
entry point at a correct answer.

`test/smoke.js` closes the loop from the UI side: it reads all 32 topics and asserts the read-state
persisted, answers all 80 questions correctly and asserts a 100% result, checks that a
multiple-response question refuses a pick beyond its limit, flips all 90 flashcards, and exercises
the domain filter and every keyboard shortcut.

## Deploying

Hosted on Cloudflare Workers as an assets-only Worker — no `main`, no server-side code, no build
step. `wrangler.jsonc` is the whole configuration and names the Worker `aws-saa`.

**`git push` to `main` deploys.** The repo is connected to Cloudflare Workers Builds, which runs
`npx wrangler deploy` on every push. To ship without pushing, run `./deploy.sh`.

Nothing about the build is configured in the dashboard — the assets directory, the exclusions and
the check gate all come from `wrangler.jsonc` and `.assetsignore`, so they travel with the repo. The
dashboard build command is deliberately left empty, because `build.command` in `wrangler.jsonc`
already runs the checks and setting both would run them twice. The dashboard Worker name must match
`name` in `wrangler.jsonc` (both `aws-saa`) or the build fails.

Which files reach the site is controlled by `.assetsignore`, which uses gitignore syntax and keeps
`README.md`, `CLAUDE.md`, `test/`, `deploy.sh` and `.git` out. Unmatched paths return a real 404,
because `not_found_handling` is set to `none`.

Both check scripts run *inside* the deploy: `build.command` executes them under Node before any
asset is uploaded, so a failing check aborts the deploy.

## Caveats

AWS moves constantly, and so does the exam. Every topic, question and card links the page it came
from — check anything price-, limit- or quota-sensitive against it, and treat the content as a study
aid rather than an authority. The scaled-score estimate on the results screen is a straight linear
map anchored at 72% → 720; AWS does not publish its real scaling, and the screen says so.

Not affiliated with Amazon Web Services.
