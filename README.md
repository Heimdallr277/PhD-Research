[![A Dutch canal, apartment building and terraced houses alongside the title Decisions no household can make alone](assets/img/share.jpg)](https://heimdallr277.github.io/PhD-Research/)

# Decisions no household can make alone

Doctoral research by **Xinyi Mu**, Eindhoven University of Technology, 2022-2026.

When an apartment building or a street moves off natural gas, someone has to bring dozens of owners to a shared decision. Six studies model how that support forms, why it slips away, and what turns it into an outcome. Five of them form the PhD thesis. The sixth followed it and brings the levels together in the design of a retrofit program.

**[Open the website](https://heimdallr277.github.io/PhD-Research/)** for the research story, six case studies with interactive models, and sources for the research findings.

## Explore the evidence

**Home.** The apartment building and terraced houses illustrate two different ways of reaching a collective outcome. Expand **What if neighbors talk before the vote?** below the comparison to try a discussion in a building with 30 owners. The windows are a conceptual illustration. The study pages present the research findings separately.

**[Study 1](https://heimdallr277.github.io/PhD-Research/studies/review.html#explore)** Select an entry in the five-level framework to highlight the other levels covered by the same study. Select a screening stage to see how many records reached it, as a share of the stage before and of the full search. The data table below the chart uses the same names and counts.

**[Study 4](https://heimdallr277.github.io/PhD-Research/studies/delegation.html#explore)** Replay a meeting to follow proxy assignments and then the discussion. A gold diamond marks an owner who changed their choice during the talks. Select any of the 50 owners to see who casts their vote. Use the arrow keys to move and Escape to clear. The paired comparison below it applies a threshold to 60 completed simulations per rule. It keeps turnout matched. The comparison slider changes only the threshold for counting those outcomes. The meeting above and saved settings use the original 70% criterion.

In the meeting that opens Study 4, four attendees change their choices. Together they carry seven shares. Select a flow below the meeting to see the owners it represents.

**[Study 6](https://heimdallr277.github.io/PhD-Research/studies/program-design.html#explore)** Select one of the four illustrations or a column in the waterfall to see how each decision affects annual CO₂ savings. Play the sequence, pause it or resume from the same step. The chart uses the quantities in the manuscript. The locations of the homes are illustrative.

## Try the voting model

Open [Study 2](https://heimdallr277.github.io/PhD-Research/studies/voting.html#explore) and press play. The network shows the forty homes, their five communities and the contacts of the model. Community colors distinguish the five groups. Switch to Opinion to follow views from lilac (against) to blue (in favor). Size shows commitment. At the ballot, the second view shows yes in blue and no in lilac. In the community view, a small circle with a minus sign marks a no vote. A diamond identifies a first recipient. Select a home to see its contacts. Solid lines lead to homes it listens to, dotted lines to homes whose views are too far from its own. The charts beside the network show the mean opinion and commitment of every community and the path of the selected home. In the network, the arrow keys move between homes and Escape clears the selection.

Until the final round the model counts firm commitments. The ballot also checks the previous ten opinions. The comparison below the network uses 40 matched neighborhoods and leaves discussions without a ballot out of the mean.

## The six studies

| | Question it takes up | Approach | Status |
|---|---|---|---|
| 1 | How should collective decision-making in energy be defined, and how has it been modeled? | Systematic review of 84 studies and the MICED framework | Published in *Renewable and Sustainable Energy Reviews*, 2026. [DOI](https://doi.org/10.1016/j.rser.2026.116882) |
| 2 | How does support form before a vote? | Opinion-to-vote agent-based model | Published in *Energy Strategy Reviews*, 2026. [DOI](https://doi.org/10.1016/j.esr.2025.102001) |
| 3 | What keeps support from slipping between meetings? | Agent-based model with Bayesian learning and discrete choice | Published in *Applied Energy*, 2026. [DOI](https://doi.org/10.1016/j.apenergy.2026.128482) |
| 4 | Who speaks for the owners who stay home? | Two-stage model of delegation and consensus | Published in *Energy and Buildings*, 2026. [DOI](https://doi.org/10.1016/j.enbuild.2026.118059) |
| 5 | What happens when support meets pipes, prices and the grid? | Building simulation coupled to an agent-based model | Under review, major revision submitted |
| 6 | When does a retrofit program designer need to represent how households and associations respond? | Integrated socio-technical framework: building physics, household finance and choice, and an association's vote | Follow-up research after the thesis. Manuscript submitted: *From Household Choice to Collective Action: An Integrated Socio-Technical Framework for Residential Retrofit Program Design* |

Studies 1 to 5 are Chapters 2 to 6 of the [thesis](https://research.tue.nl/p/en/research-outputs/collective-decision-making-in-energy-transitions-modeling-socio-t), which is open access at TU/e. Study 6 is follow-up research and not part of it.

Studies 2 to 4 model an explicit collective choice, a vote that binds everyone. Study 5 models an emergent outcome, where separate choices settle whether a heat network can exist. Study 6 combines both: households choose for themselves, an association votes, and a program designer has to anticipate the two.

## Methods

Agent-based modeling, opinion dynamics, Bayesian updating, latent-class discrete choice, fuzzy inference on survey data, group decision and consensus methods, exact voting models, building energy modeling, household finance, coupling to building simulation, ablation, Morris screening and global sensitivity analysis.

## How results are labeled

| Label | Meaning |
|---|---|
| Published result | From a peer-reviewed article |
| Thesis finding | From the public thesis; the article is still under review |
| Manuscript result | From the submitted manuscript of Study 6; not peer reviewed yet |
| Simplified simulation | A small model that runs in the browser on made-up households |
| Conceptual illustration | Shows an idea; its numbers are invented |

The label and a short explanation come before every interactive part. The simulations contain no survey data, no building-simulation data and no institutional code. The code and data of Study 6 are not part of this repository.

None of the models has been validated against observed decisions. Read their results as conditional on stated assumptions.

## In this repository

[docs/MAINTENANCE.md](docs/MAINTENANCE.md) explains how to publish the site, change a publication status, and add links.

The research code is kept in the [ALIGN4energy group on the TU/e GitLab](https://gitlab.tue.nl/a4e/a4e-public). My independent projects have their own repositories on [my profile](https://github.com/Heimdallr277).

## Reuse and attribution

The four journal articles are available under CC BY 4.0. The thesis is copyright 2026 Xinyi Mu. Research papers, figures, and third-party materials remain subject to their respective publishers', authors', and collaborators' rights. No additional reuse license is implied by their appearance in this repository. The fonts carry the SIL Open Font License ([assets/fonts/OFL.txt](assets/fonts/OFL.txt)).

To cite the research, use the article concerned or the thesis (see [CITATION.cff](CITATION.cff)).
