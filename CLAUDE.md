# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A three-mode study app for the AWS Certified Solutions Architect – Associate exam (SAA-C03).
**Study notes** teach, **practice questions** test, **flashcards** drill the service-versus-service
calls. No framework, no bundler, no backend, no dependencies. It is a sibling of
`keatish/aws-cloud-practitioner` and deliberately shares its architecture, styling and check
scripts — port fixes in either direction.

Keep the framing honest in any copy you write. SAA-C03 is entirely multiple choice and multiple
response, so there is nothing to type and there should be no drill mode. What separates it from the
Cloud Practitioner exam is that it does not test whether you know what a service *does* — it assumes
that — but which of two adjacent services a **constraint** points at. That is why every note ends
with an *easily confused* panel and every flashcard carries a `versus` field. Content that only
defines a service is not pulling its weight.

The exam facts, verified against the published guide: **65 questions, 130 minutes, scaled 100–1000,
720 to pass**, four domains at 30/26/24/20. Note that 720 is *higher* than the Cloud Practitioner's
700 and the score bands in `VERDICTS` are pitched accordingly — do not copy 700 across from the
sibling repo.

## Commands

There is no package.json and no linter. The site has no toolchain dependency at all; Node is needed
only to deploy.

```bash
open index.html               # run it — works straight off file://

node test/data.js             # data integrity across notes.js, questions.js and cards.js
node test/smoke.js            # full session through all three modes, on a DOM shim

# same two scripts, no Node required:
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc
$JSC test/data.js && $JSC test/smoke.js
```

Both scripts are **dual-runtime and exit nonzero on failure**. That matters because the deploy gate
in `wrangler.jsonc` runs them under Node in Cloudflare's Linux builder, and `&&`/`set -e` only work
because of the exit code. Under jsc a failure is an uncaught throw (exit 3), since jsc has no
`process.exit`.

The shim at the top of each script is **duplicated on purpose**: importing a shared one would need
the very runtime-specific mechanism it exists to abstract. `load()` is not used, because the data
files declare `const NOTES = …` and a `const` inside a direct eval is scoped to that eval — so
`source()` hands the value back out as the eval's trailing expression instead. `test/domshim.js` is
the exception and must stay a bare top-level `eval`: it declares everything with `var`/`function`,
which a direct eval hoists into the caller's scope, and that is what lets `app.js` close over
`document`, `window` and `localStorage`.

Both test scripts must be run **from the repo root**: `jsc` resolves `load()` relative to the
working directory, not the script.

For browser automation (the Chrome tools cannot open `file://` URLs), serve over HTTP first:

```bash
python3 -m http.server 8741   # then http://localhost:8741/index.html
```

## Architecture

Four files load in order as **classic scripts, deliberately not ES modules**: `notes.js`,
`questions.js` and `cards.js` define the globals `NOTES`, `QUESTIONS` and `CARDS`, then `app.js`
reads all three inside an IIFE. Modules would break the `open index.html` workflow, since `file://`
blocks module loading on CORS grounds. Keep it this way unless you are willing to give that up.

`index.html` holds all six screens — intro, learn (contents), reader, quiz, cards, results — as
sibling `<section>`s toggled via the `hidden` attribute. A bare `display` declaration overrides that
attribute, so `styles.css` carries a global `[hidden] { display: none !important }`. Do not remove
it: several of these sections and controls have their own `display` rules.

`app.js` runs **two** flows, not one, and the difference matters:

- **Quiz and flashcards are runs.** `mode` selects the pool, `items` is the filtered and optionally
  shuffled working set, `answers[i]` holds an array of option indices in quiz mode or a boolean in
  flashcard mode, and `correct(i)` is the single place that difference is resolved. Both end at
  `renderResults()`.
- **Study notes are a reader.** They carry their own cursor (`notes`, `noteIndex`) and are never
  shuffled — reading order within a domain is authored, and `test/data.js` enforces that each
  domain's topics stay contiguous. Notes are not scored and never reach the results screen.

Adding a fourth mode means extending `pool()`, `label()`, `correct()`, `start()` and the keyboard
handler, and deciding which of those two flows it belongs to.

Two lists in `app.js` do not derive from the data:

- `DOMAINS` — the four SAA-C03 domains with their exam weights. An item whose `domain` string is
  not here is still served and scored but is silently omitted from the results breakdown.
  `test/data.js` fails on an unknown domain, so keep them in step. The strings are long
  ("Design High-Performing Architectures"), which is why the domain filter has a `max-width`.
- `VERDICTS` — score bands keyed by *fraction* of the total, read top-down with first match winning.
  Because they are proportional, adding or removing items needs no edit here. The band boundary is
  **0.72**, matching the exam's pass mark.

### Multiple response

`answer` is **either an index or an array of indices**, and `answerOf()` is the only place that is
resolved — everything downstream works on the sorted array. There is no separate "multi" flag to
keep in sync: the "Choose TWO" badge, the pick limit, the submit button and the wording of the
verdict line are all derived from `answerOf(q).length`.

Single response grades on the first click. Multiple response toggles `.picked` and requires the
submit button, which stays disabled until exactly the right number is selected — and a click beyond
that limit is **ignored rather than replacing an earlier pick**, which is how the real exam behaves.
`test/smoke.js` asserts that specifically.

Scoring is all-or-nothing per question, matching AWS: there is no partial credit for getting one of
two right.

### Read state

The reader writes `awssaa-read` to `localStorage` as a comma-separated list of note ids, wrapped in
try/catch — private browsing can make the accessor itself throw. Note ids are therefore **stable
identifiers, not display order**: renaming one silently resets that topic to unread for every
existing reader. Renumber only if you mean to. The key is prefixed `awssaa-` rather than `awscp-`
so the two sites do not share state when both are open.

### Rendering rules

Questions, options, explanations, notes, facts, note bodies and card fronts and backs are inserted
as **HTML** — they contain `<code>`, `<strong>`, tables and links. Anything that is not authored
prose goes in via `textContent`.

Distractor notes are **sorted by letter at render time**, in `grade()`, rather than in the data
files. This is deliberate: rebalancing the answer key reorders a question's options and rewrites its
note letters, so authoring order stops matching display order. Do not "fix" this by re-sorting the
source.

Buttons are focused through `focusQuietly()`, which passes `preventScroll` — focusing a button
scrolls it into view, which throws the top of a long explanation above the viewport. The page is
then scrolled to what the reader actually wants, via `bringIntoView()`.

**Focusing a button makes Space and Enter dangerous.** A focused `<button>` activates on Space and
Enter by default, so any key that both advances the UI *and* leaves a button focused can be
double-tapped into an unintended action. This bit the flashcards in the sibling repo: Space flipped
the card, focus landed on "I knew it", and a second Space graded the card as known without the
reader choosing it — quietly inflating the score. The keydown handler swallows Space and Enter in
the flashcard locked state. When adding a shortcut, ask what is focused after it runs and whether
pressing the same key again would do something the reader did not ask for. Note that
`test/domshim.js` has no native button activation, so a smoke test cannot reproduce this class of
bug by firing keys — assert that `preventDefault()` was called instead.

## Theming

The viewer has three states, not two: an explicit `data-theme="light"`/`"dark"` on the root element,
and an unstamped default where only `prefers-color-scheme` applies. `styles.css` therefore defines
the palette three times — bare `:root`, then
`@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`, then
`:root[data-theme="dark"]`.

**Style components through the tokens only.** A colour whose sole definition sits inside a media or
`[data-theme]` block never applies in the unstamped state, which renders one theme's text on the
other theme's background.

There are **two accent tokens**, and they are not interchangeable. `--brand` is AWS orange
(`#ff9900`), used only for fills where the contrast is carried by `--brand-fg`. `--accent` is a
darkened orange used for links, tags, borders and any accent *text* — `#ff9900` on white is about
2.1:1 and cannot be read. If you find yourself putting `--brand` on text, you want `--accent`.

The toggle writes `awssaa-theme` to `localStorage`, wrapped in try/catch.

## Content conventions

Enforced by `test/data.js`, so run it after any content edit:

- **Answer key balance, in both directions.** No letter may hold more than 40% of the correct
  answers, *and none may hold less than 10%*. The lower bound is the one people forget: a letter
  that is never correct can be eliminated for free, which is as much of a tell as a letter that
  usually is. `E` must also be correct at least once across the five-option questions.
- No `notes[].letter` may point at a correct answer, and no two notes may share a letter.
- A multiple-response question must leave **at least two distractors**, or picking the right *number*
  of options is the same as answering it.
- Every note needs `title`, `body`, `facts`, `source` and a `minutes` between 2 and 6, and a body
  long enough to actually teach something.
- Each domain's notes must be **contiguous** in `NOTES`, because the reader runs front to back.
- A card's `front` must not contain its own `service` string — that gives the answer away. Watch
  this when a service name is generic ("IAM role via an instance profile"): phrase the front around
  the *requirement* rather than the mechanism.
- Every domain must have at least one note, question and card, or picking it in the filter lands the
  reader on a mode that silently does nothing.

Beyond the automated checks: every entry carries a `source` link to the AWS page it derives from,
which is both a study aid and the way to re-verify content as AWS renames and re-launches things.
Write questions as **scenarios** — a workload, a constraint, a decision. A question answerable by
recognising a definition is a Cloud Practitioner question, not an SAA one.

### Rebalancing the answer key

If `test/data.js` reports the key is skewed, do **not** hand-edit options: moving an answer means
reordering `options`, rewriting `answer`, and remapping every `notes[].letter`, and it is easy to
leave a note pointing at the correct answer. Reorder programmatically and re-run `test/data.js`.
Watch for explanations that name a letter in prose — those questions must be frozen in place or the
prose rewritten.

## Publication

- **Source:** https://github.com/keatish/aws-saa (public, `main`).
- **Site:** https://aws-saa.keatish.workers.dev — Cloudflare **Workers**, assets-only,
  Worker name `aws-saa`.

**`git push` to `main` deploys.** Workers Builds is connected to `keatish/aws-saa` and runs
`npx wrangler deploy` on every push to `main`.

That connection is dashboard-only — it cannot be made or inspected from the CLI. Note that
`wrangler versions list --name aws-saa` does **not** cleanly identify it: a Workers Builds deploy
reports its source as `Upload` or `Unknown (version_upload)`, the same as a local deploy, because
the builder runs the same `wrangler deploy`. So do not read those strings as evidence either way.
The reliable check that push-to-deploy still works is to push a commit and confirm a new version id
appears with a later timestamp. Leave the dashboard build command empty: `build.command` already
runs the checks, and configuring both runs them twice. The dashboard Worker name must match `name`
in `wrangler.jsonc` or the build fails.

`./deploy.sh` is the manual fallback for shipping uncommitted work. It is a thin wrapper and
deliberately does *not* run the checks itself, because `build.command` already does.

Three parts of `wrangler.jsonc` are load-bearing:

- **No `main`.** This is an assets-only Worker; there is no server-side code.
- **`build.command`** runs `node test/data.js && node test/smoke.js` before a single asset is
  uploaded, so a failing check aborts the deploy both locally and in Workers Builds. It lives here
  rather than in the dashboard so it cannot drift from the repo. Node rather than jsc, because
  Cloudflare's build environment is Linux.
- **`not_found_handling: "none"`.** Unmatched paths must return a real 404. The default
  single-page-application behaviour serves `index.html` with a **200** for everything, which makes
  it impossible to tell whether a file was excluded or is being served.

### Which files reach the site

`.assetsignore` at the repo root, gitignore syntax. It keeps `README.md`, `CLAUDE.md`, `test/`,
`deploy.sh`, `wrangler.jsonc` and `.git` out. **Extend it when adding a non-site file**, and note
that it works only because this is Workers: Pages direct upload accepts `.assetsignore` and silently
ignores it, which is how the sibling repo once published its `README.md` and `test/`.

Two traps when verifying what was uploaded:

- **`wrangler deploy --dry-run` reports a useless file count** — it is counted before
  `.assetsignore` is applied and includes all of `.git`.
- **Status codes lie under the SPA fallback.** With `not_found_handling` unset, `curl -w '%{http_code}'`
  on `/CLAUDE.md` returns 200 whether or not the file exists. Check the response *body*, or keep
  `not_found_handling: "none"` as this project does.

The reliable local check is `npx wrangler dev` and curling the paths — it applies the real asset
resolution without deploying anything.

Deploying needs `node` (`brew install node`); wrangler is fetched by `npx` on demand.

`wrangler` writes a `.wrangler/` cache into the repo. It is gitignored and must stay that way: it
records the Cloudflare account id and the account's display name, which is derived from an email
address. It was committed to the sibling public repo once and had to be removed.
