# The site

Static HTML, CSS and JavaScript. No Jekyll, no bundler, no plugins, no build
step for the pages themselves. Open `index.html` in a browser and it works.

## Layout

    index.html                 the homepage
    publications.html          generated -- see below
    assets/css/site.css        every style for both pages
    assets/js/eliza.js         the chatbot: pure logic, touches no DOM
    assets/js/eggs.js          the page effects it can trigger
    assets/js/terminal.js      the prompt; wires the other two together
    assets/img/photo.jpg       portrait used on the homepage
    tools/build-publications.py   regenerates publications.html

Everything else in the repository is left over from the previous al-folio
theme. It is not served: the deploy workflow copies only `index.html`,
`publications.html` and `assets/`. It is kept because `assets/pdf/` and
`assets/img/` hold files linked from elsewhere, and those URLs still resolve.

## Publications

`publications.html` is generated from `_bibliography/papers.bib` and
`_data/coauthors.yml`, which stay the single source of truth:

    python3 tools/build-publications.py

Commit the result. CI regenerates it and fails the build if the committed file
does not match the bib, so the page cannot silently drift.

Two matching rules worth knowing, both of which caused real bugs:

- Surnames are compared with accents folded, so `akyurek` matches `Akyürek`.
- First names must match **exactly**. Prefix matching once linked
  "Yannis Yiming He" to Yunzhong He's page via the initial `Y.`.

To add a paper: add it to the bib, add an entry to the `VENUE` map in the
generator (it sets the short venue and sort year), then rerun the script.

## The chatbot

`ELIZA.respond(text)` returns a reply plus flags for the page effects:

    { text, storm, negate, desert, ego, hack, rgsd, onrub, mhr }

`terminal.js` prints the reply and calls `EGGS[flag]()` for whichever fired.
Rules are ranked; the highest-ranked match wins, which is how "online rubrics"
reaches the elicitation demo rather than the rubric storm.

Effects, and what triggers them:

| ask about        | effect                                            |
| ---------------- | ------------------------------------------------- |
| rubrics          | criteria scattered across the page                |
| negation         | every sentence in the bio rewritten, in red       |
| Arizona          | cacti growing out of the bottom edge              |
| Stanford         | norm inference over an egocentric scene           |
| reward hacking   | proxy vs reference reward curves                  |
| RGSD             | token-level teacher → student                     |
| online rubrics   | criteria read off pairwise comparisons            |

Naming TinkerBench, Tinker or Thinking Machines (including Thinky and TML)
in the question draws MHR over the photo for three seconds. Hovering over the
photo also reveals it. A click or tap opens the scorecard. Click outside it
or press Escape to close it. There's also a greeting in the console.

The bio negation is tuned to the sentences currently in `index.html`. After
rewriting that copy, ask the page about negation and check the inserted words
still read grammatically.

## Analytics

Umami Cloud, deferred, at the end of each page. No cookies, no consent
banner, nothing rendered.

Auto-tracking is switched off (`data-auto-track="false"`) so the pageview
can be sent with a normalized path: /publications, /publications/ and
/publications.html are one page and would otherwise be counted as three.
The normalizing call is in each page's inline script, using
`umami.track(props => ({...props, url}))`.

It is the only external request the site makes. Ad blockers block it, so
counts undercount real traffic.

A few events are sent alongside pageviews, each at most once per page load:

    chat-started          someone typed a first message to ELIZA
    egg-rubrics           ... and the effect each question triggered
    egg-negation
    egg-arizona
    egg-egonormia
    egg-reward-hacking
    egg-rgsd
    egg-online-rubrics
    egg-scorecard         the rubric panel on the photo

Deduped on purpose: `chat-started` counts visitors who engaged, not
conversations, and survives `clear`. No message text is ever sent — only the
name of the rule that matched.

## Deploying

Push to `main`. The workflow rebuilds publications, assembles `_site/` and
publishes it to the `gh-pages` branch — the same target the al-folio workflow
used, so no Pages setting needs changing.

## Known gaps

- Old al-folio URLs (`/cv/`, `/publications/`, `/news/`) no longer resolve.
  Files under `assets/` are unaffected.
- The other workflows in `.github/workflows/` are al-folio's and are untouched;
  several will fail or are pointless now.
