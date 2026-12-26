# Publish and maintain the website

Edit text files in `content/`. `build.py` turns them into the website in `_site/`, which is never committed. It needs Python 3.9 or later and nothing else.

```
python build.py --serve    preview at http://localhost:8000
python build.py --check    build, then test files, links and publication rules
```

## Publish it the first time

1. Copy all files, including the hidden `.github` folder and `.gitignore`, into the `PhD-Research` repository and push to `main`. On the GitHub website, **Add file → Upload files** takes up to 100 files at a time, which is enough for this folder. Some computers hide files whose name starts with a dot, so check that `.github/workflows/pages.yml` has arrived.
2. On GitHub, open Settings, then Pages. Under Source, choose **GitHub Actions**.
3. Open the Actions tab and run the **Website** workflow, or push again. It checks the site and publishes it at `https://heimdallr277.github.io/PhD-Research/`.

After that, every push to `main` updates the site. If a check fails, the old version stays online and the Actions log names the problem.

If the address changes, update `url` in `content/site.json` and the links in `README.md` and `CITATION.cff`.

## Common changes

| What changed | Edit |
|---|---|
| Study 5 is accepted | In `content/studies.json`, set `status` to `accepted`, fill in `journal`, and remove `status_detail`. |
| Study 5 is published | Set `status` to `published` and fill in `journal`, `volume`, `article`, `year`, `doi` and `license`. Compare every number with the article. Then change `evidence` from `thesis` to `published` for its entries in `figures.json` and `claims.json`. |
| The author list of Study 6 is final | In `content/studies.json`, replace `Mu, X., and co-authors` in `authors` by the full list. |
| Study 6 is not submitted after all | Change its `status` from `submitted` back to `complete`. That one word updates the home page, the study page, the reference list and the note. Change the row in `README.md` too. |
| Study 6 goes under review | Set `status` to `under-review`. The `manuscript` labels stay as they are. |
| Study 6 is published | Do what is described for Study 5, and change `evidence` from `manuscript` to `published`. The build stops until this is done. |
| A code repository goes public | In `content/site.json`, add it under `code` with a `title`, `url`, `study` and `detail`. List only repositories that open without signing in. |
| The films are released | In `content/site.json`, add each film under `films` with a `title` and a public `url`. The Films section then appears by itself. |
| The poster changes | Replace `assets/files/research-poster.pdf` and `assets/img/research-poster.webp`. |
| You want an email address on the site | Fill in `email` in `content/site.json`. |
| The date in the footer | Change `updated` in `content/site.json`. |

A study has one of these statuses:

| `status` | On the page |
|---|---|
| `in-preparation` | In preparation |
| `complete` | Manuscript complete, to be submitted |
| `submitted` | Submitted for publication |
| `under-review` | Under review, with `status_detail` if there is one |
| `accepted` | Accepted |
| `published` | Published in the journal, with year and DOI |

Status marks, reference lists, the tinted note on a study page and the number of articles follow from `studies.json`. Also update the table in `README.md`, which is separate.

The home page shows each study through these fields of `studies.json`: `question`, `built`, `found`, `practice` and `handoff`. A field set to `null` is left out.

## Publication rules

The build stops when one of these is broken:

- A published study has a journal, year and DOI.
- Figures and claims of a study under review are marked `thesis` or `manuscript`, depending on where they come from.
- Figures and claims of a study that is complete or submitted are marked `manuscript`.
- A published study has no `manuscript` labels left.
- A study in preparation has no figures or claims yet.
- Every figure and claim names its source.

The results of Study 6 are public on this site before the article is. Check that the co-authors agree and that the journal allows it. To take them down for a while, set the status to `in-preparation`, remove the entries of `program-design` from `figures.json` and `claims.json`, and shorten `content/studies/program-design.html`.

## Labels for evidence

| In the files | On the page |
|---|---|
| `published` | Published result |
| `thesis` | Thesis finding |
| `manuscript` | Manuscript result |
| `simulation` | Simplified simulation |
| `illustration` | Conceptual illustration |

Put the label and one or two sentences in front of every interactive part:

```html
<p class="before">{{evidence:simulation}} <span>What it is based on, and how it differs from the study.</span></p>
```

## Templates

**A figure**, in `content/figures.json`. Show it on a page with `{{fig:my-figure}}`. The page draws the chart and adds the tooltips, the data table and the label.

```json
"my-figure": {
  "study": "neighborhood",
  "type": "ranges",
  "evidence": "published",
  "title": "What the figure shows",
  "caption": "What was measured, over how many runs.",
  "source": "Article Table 3",
  "columns": ["Variant", "Share", "Low", "High"],
  "rows": [["Full model", 87.2, 86.3, 88.1]],
  "unit": "%",
  "highlight": "Full model",
  "domain": [0, 100]
}
```

Chart types are drawn in `assets/js/charts.js`. Each belongs to one kind of question. Copy an existing entry of the same type to see its fields.

| Type | What it shows | Used for |
|---|---|---|
| `flow` | Records that reach each stage and what was removed before it. `sources` gives the three database totals | Records of a review |
| `coverage` | Layers of a framework, and what each study models in them | MICED |
| `scenarios` | One line of time per campaign, with its events and its outcome | Campaigns |
| `pairs` | Small networks above a bar from a shared zero line | Kinds of network |
| `components` | Parts that are switched on, beside the result and its 95% interval | Build-up experiments |
| `camps` | Two groups and the traffic between them; widths follow the percentages | Switching |
| `slopes` | Before and after on one scale | Groups |
| `procedures` | Range and mean by decision rule. Diamonds indicate individual benchmarks | Voting procedures |
| `slip` | Paired mean support by option set with a shared 70% reference | Option sets |
| `ablation` | Distance to a reference when one thing changes | Ablations |
| `sweeps` | One input per panel, every tested value named | Sensitivity |
| `bars2` | Two measures, back to back | Trade-offs |
| `expected` | What a designer expects against what is obtained | Study 6 |
| `leftout` | What is lost without one part, with its 95% interval | Study 6 |
| `table` | Only a data table, for an interactive picture that reads it. Show it with `{{data:my-figure}}` | Studies 1 and 6 |

The figures share one visual grammar, so readers have to learn it only once. Keep to it in a new figure:

| Mark | Meaning |
|---|---|
| Lilac | The reference or a no. Also the second heat pump |
| Blue | The change under study, or a yes. Also district heating and savings that remain |
| Gold | Look here: good news and its first recipients, the best-connected homes, a default setting, a benchmark, the largest losses, a choice that changed |
| Ice blue and cyan | An additional option or comparison, households that cannot pay, and owners who leave the yes group |
| Pale yellow | A shared decision in Study 6 and small highlights as labeled |
| Grey | Still waiting, or the rest |
| Filled disc | A mean, or one run in the charts of the models |
| Open ring | A starting point, a benchmark, or a no among single votes, as labeled |
| Pale bar | A range or a 95% interval; the text says which |
| Line with small ends | A 95% interval on top of a bar |
| Dashed line | A threshold or a reference value, always with its name |
| Sentence in italics | A note, never data |

Bars start at zero or at a named reference. Large fills use the soft step of a color, carry a faint wash and have no outline; positions and lengths are exact. `Art.key` draws a legend with the same marks as the figure.

The shared chart colors are in `C` in `assets/js/core.js`. Every hue has steps: `gold` for marks, `goldInk` for text, `goldSoft` for large fills and `goldPale` for ranges. Blue has `primaryMark` for discs and lines, and `primaryInk`, `primarySoft` and `primaryPale` for the rest. Individual studies also use local colors. Check labels, color contrast and distinguishability after each change.

The cover and link preview show the apartment building and the row of houses from the introduction. On the home page, `assets/js/conversation.js` powers a separate 30-window illustration. The assumed decision threshold is 21 out of 30. Each action updates views over 12 local discussion steps. No outcome is used by a study model.

In `assets/js/demo-voting.js`, the default hue identifies a community. The alternate view shows opinion, from lilac to blue. At the ballot it shows vote instead. Size indicates commitment before the ballot and yes or no at the ballot. A minus sign indicates a no vote in community view. The color switch redraws the current round without rerunning the model. A small diamond marks a recipient. The selected home has a short underline. The curves are the contacts in the model's own list, and they are dotted where two views are more than 0.2 apart. `arrange` only chooses where the homes stand. The small dots that travel during play are exchanges of that round, taken from `talk` in the model. Bad news has blue marks instead of gold ones.

**A number in the text** can point at its mark. The mark lights up when a reader points at the number, and a click leads to the figure. `data-mark` is the start of the title that the tooltip shows:

```html
<a href="#fig-my-figure" data-mark="Full model">87.2%</a>
```

**A claim**, in `content/claims.json`. It appears on the Sources page.

```json
{ "study": "neighborhood", "claim": "One checkable statement", "source": "Article Section 4.2", "evidence": "published" }
```

**An equation**, in `content/equations.json`. `mathml` can be made from TeX with [Temml](https://temml.org). Show it with `{{eq:my-equation}}`.

**A study.** Copy an entry in `content/studies.json`, give it a new `slug` and `number`, and create `content/studies/<slug>.html`. A section with an `id` and `data-toc` appears in the page menu.

```html
<section class="prose" id="problem" data-toc="The problem">
  <h2>The problem</h2>
  <p>Why it matters.</p>
</section>

{{ notice }}

<section class="works" id="model" data-toc="How the model works">
  <h2>How the model works</h2>
  <ol class="layers">
    <li><h3>First part</h3><p>What it does.</p></li>
  </ol>
</section>

<section class="limits" id="limits" data-toc="What to keep in mind">
  <h2>What to keep in mind</h2>
  <ul><li>A limitation.</li></ul>
</section>

<section class="mine" id="mine" data-toc="My part">
  <h2>My part</h2>
  <div><h3>Contribution</h3><p>What you did.</p></div>
  <div><h3>Skills used</h3><p>Which methods.</p></div>
  <div><h3>Where it is useful</h3><p>For whom.</p></div>
</section>
```

A new study also needs a painting of 1400 by 700 pixels, named in its `image` field, and an entry in the `PLACES` list of `assets/js/valley.js`.

## Interactive models

`assets/js/models.js` holds the small models, and `assets/js/demo-*.js` draws them. The buildings, houses and trees are painted images that `assets/js/drawings.js` puts together (`Draw.terrace`, `Draw.gable`, `Draw.flats`, `Draw.tree`); `Art.touch` tints a single brush mark. The network of Study 2 shows the contacts and the five communities of the model; `arrange` in `demo-voting.js` only chooses where they stand. The two pictures of Study 6 read their numbers from the data tables below them. `Art.transport` gives a model its play button and timeline, and `Art.choice` and `Art.range` its settings. Three rules keep them honest:

- They use random, made-up households. Do not add survey records, building-simulation output or code from the institutional repositories.
- Settings are compared with the same random draws. In the voting model, the neighborhood, the talks and the choice of recipients each have their own random stream, so recipients cannot matter when there is no message.
- A discussion that breaks off has no ballot. Count it separately and leave it out of averages.

### Screening and delegation displays

The screening chart and its data table use the same rows of `content/figures.json`: the records that reach a stage, and what is removed after it. The chart shows that removal in the next row, as the pale tip of the bar. `insight` holds the sentence below the chart, for the types `flow`, `procedures` and `slip`.

In Study 4 each grid cell represents a fixed owner, in index order. Occupied and proxy shares use the representative's current choice. The handover sequence displays the precomputed assignments in owner order. Once the handovers finish, all counts are calculated from the model path. The matched trials use seeds 7000 through 7059. The page opens with meeting 10, in which four owners change their choice, the median of sixty such meetings. Changing the comparison threshold reclassifies the final support levels without changing the model's stopping rule. A separate table contains all pairs.

Keep the oil-paint assets on landscape and building layers. For quantitative marks, use SVG shapes, solid CSS bars or `Art.node`. Use the original count and a text alternative for each graphic.

### Reading the interactive figures

The five-level matrix reads the layer and scale labels directly from the MICED table. The entries follow Section 7.2.5 of the thesis and mark where a study concentrates, so an empty cell does not mean that a model lacks that level. Each illustration identifies a level and has no numerical meaning.

The vote flows compare the first and selected rounds using the same represented owners. Each band carries one unit per share. Its color follows the destination. Changes are measured between endpoints, so a change that is later reversed does not count. The diagram appears only when the distribution of individual choices changes.

The nine Study 6 illustrations share one transparent image, `assets/img/retrofit.webp`. The first four select stages and the remaining five illustrate model levels. The positions in `site.css` follow the three rows of artwork. Each illustration has a visible text label.

The waterfall uses the Study 6 manuscript table for all stage totals and percentages. Its differences in tonnes are calculated from rounded stage totals. Use the separately reported analysis of additional savings for precise program effects.
