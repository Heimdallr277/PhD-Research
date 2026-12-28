# [Interactive research portfolio →](https://heimdallr277.github.io/PhD-Research/)

**[Xinyi Mu, PhD (TU/e)](https://github.com/Heimdallr277)**<br>Computational Researcher & Modeler

[Voting demo](https://heimdallr277.github.io/PhD-Research/studies/voting.html#explore) · [Methods](https://heimdallr277.github.io/PhD-Research/#methods) · [Films](https://heimdallr277.github.io/PhD-Research/resources.html#film) · [Thesis](https://research.tue.nl/p/en/research-outputs/collective-decision-making-in-energy-transitions-modeling-socio-t)

[![Explore the interactive portfolio. A footbridge and homes along a Dutch river at sunrise.](docs/river-banner.jpg)](https://heimdallr277.github.io/PhD-Research/)

## Decisions no household can make alone

In an apartment building, one vote can decide how everyone heats their home. On a street, each household can choose independently, yet a heat network may only be viable if enough neighbors join.

I build **agent-based models** to study how individual choices become collective outcomes. During my PhD at Eindhoven University of Technology, I linked household decisions to social networks, voting rules, and the physical limits of energy systems.

> **What keeps a majority together?** In [Study 3](https://heimdallr277.github.io/PhD-Research/studies/learning.html#findings), I tracked how individual owners changed their votes between meetings. In the full simulation, a heat pump proposal passed in **70 of 100 runs** with a preliminary insulation vote and an active board, compared with **50 of 100** at baseline. Fewer supporters switched to “no.” Opponents were slightly less likely to switch to “yes.”

## Six studies along one river

Studies 1–5 form my doctoral thesis. Study 6 extends this work to retrofit program design. Select a scene or study title to open its interactive demonstration.

<p align="center"><a href="https://heimdallr277.github.io/PhD-Research/studies/review.html#explore"><img src="assets/img/place-1.webp" width="16%" alt="Study 1 — The field"></a><a href="https://heimdallr277.github.io/PhD-Research/studies/voting.html#explore"><img src="assets/img/place-2.webp" width="16%" alt="Study 2 — Forming support"></a><a href="https://heimdallr277.github.io/PhD-Research/studies/learning.html#explore"><img src="assets/img/place-3.webp" width="16%" alt="Study 3 — Keeping support"></a><a href="https://heimdallr277.github.io/PhD-Research/studies/delegation.html#explore"><img src="assets/img/place-4.webp" width="16%" alt="Study 4 — Representing owners"></a><a href="https://heimdallr277.github.io/PhD-Research/studies/neighborhood.html#explore"><img src="assets/img/place-5.webp" width="16%" alt="Study 5 — Meeting the system"></a><a href="https://heimdallr277.github.io/PhD-Research/studies/program-design.html#explore"><img src="assets/img/place-6.webp" width="16%" alt="Study 6 — Designing the offer"></a></p>

| Study | What you can explore | Research output |
| --- | --- | --- |
| [1. Evidence](https://heimdallr277.github.io/PhD-Research/studies/review.html#explore) | Compare how 84 studies model group decisions. | [Renewable and Sustainable Energy Reviews](https://doi.org/10.1016/j.rser.2026.116882) |
| [2. Social networks](https://heimdallr277.github.io/PhD-Research/studies/voting.html#explore) | Change who hears the news first and trace how support spreads. | [Energy Strategy Reviews](https://doi.org/10.1016/j.esr.2025.102001) |
| [3. Repeated votes](https://heimdallr277.github.io/PhD-Research/studies/learning.html#explore) | Follow 30 owners through ten meetings as they reconsider a proposal. | [Applied Energy](https://doi.org/10.1016/j.apenergy.2026.128482) |
| [4. Representation](https://heimdallr277.github.io/PhD-Research/studies/delegation.html#explore) | Change attendance and proxy voting to see whose preferences count. | [Energy and Buildings](https://doi.org/10.1016/j.enbuild.2026.118059) |
| [5. Heat networks](https://heimdallr277.github.io/PhD-Research/studies/neighborhood.html#explore) | Test how prices and a supplier’s response to early interest affect 52 homes. | Thesis Chapter 6 · Major revision submitted |
| [6. Retrofit offers](https://heimdallr277.github.io/PhD-Research/studies/program-design.html#explore) | Compare potential emissions savings with what households can afford and approve. | Follow-up research · Manuscript submitted |

## How I built and tested the models

I implemented the thesis models in **Python**. I used discrete choice models to represent preferences, Bayesian updating to track changing beliefs, and building simulation results to identify feasible heating options. I tested which assumptions mattered by varying parameters and removing model components.

- **Research code on TU/e GitLab** · [Social networks and voting](https://gitlab.tue.nl/a4e/a4e-public/social_network_model_heat_pump_adoption) · [Household heating adoption](https://gitlab.tue.nl/a4e/a4e-public/household_heating_adoption)
- **Website source in this repository** · [JavaScript demonstrations](assets/js/models.js) · [Research claims and sources](content/claims.json) · [Build script](build.py)

The [evidence guide](https://heimdallr277.github.io/PhD-Research/evidence.html) distinguishes published findings, thesis results, and manuscript results from simplified demonstrations. The models explore possible mechanisms under stated assumptions. They have not been validated against observed decisions.

## Run the website locally

Run this command from the repository root with Python 3.13. The build uses only the standard library.

```sh
python build.py --check --serve
```

Open `http://localhost:8000/` to explore the website and its demonstrations. Reproducing the research experiments requires the corresponding model code and inputs. See the [maintenance guide](docs/MAINTENANCE.md) for editing and deployment.

## Research materials

[Publications](https://heimdallr277.github.io/PhD-Research/resources.html#papers) · [Research poster (PDF)](assets/files/research-poster.pdf) · [ORCID](https://orcid.org/0009-0002-5657-5068) · [LinkedIn](https://www.linkedin.com/in/xinyi-m-357348254/)

**Research films** · [More Than the Sum of Its Parts](https://vimeo.com/1247678106/e51c22d3c0) · [Four Virtual Laboratories](https://vimeo.com/1247678107/edaa0ab65a)

## Citation and reuse

Cite the relevant article or the thesis using [CITATION.cff](CITATION.cff). The four published journal articles are available under CC BY 4.0. The thesis is copyright 2026 Xinyi Mu. Research materials retain their respective rights and licenses. This repository grants no additional reuse license. The fonts use the [SIL Open Font License](assets/fonts/OFL.txt).
