# LedeTurn · Sources, credit and reuse

LedeTurn was created for EazyHood with OpenAI Codex during the Open Agentic Web Challenge. EazyHood set the quality goals, chose to enter and authorized the work. Codex developed the specific idea, research, application, examples, model, test plan, editorial templates, visuals and documentation. Only the public data are observational. The example captions are generated exercises. They are not quotations from a news organization. No reader study or endorsement is claimed.

## Public data

The [US Census Bureau Population Estimates Program](https://www.census.gov/programs-surveys/popest/data/tables.html) issues revised population estimates. This work uses the annual estimates of resident population as of July 1 in [state tables](https://www.census.gov/data/tables/time-series/demo/popest/2020s-state-total.html). Sources were retrieved on December 27, 2026 in Colombia.

| Vintage | Original table | Local file |
| --- | --- | --- |
| 2022 | [NST-EST2022-ALLDATA.csv](https://www2.census.gov/programs-surveys/popest/datasets/2020-2022/state/totals/NST-EST2022-ALLDATA.csv) | [Snapshot](records/NST-EST2022-ALLDATA.csv) |
| 2023 | [NST-EST2023-ALLDATA.csv](https://www2.census.gov/programs-surveys/popest/datasets/2020-2023/state/totals/NST-EST2023-ALLDATA.csv) | [Snapshot](records/NST-EST2023-ALLDATA.csv) |
| 2024 | [NST-EST2024-ALLDATA.csv](https://www2.census.gov/programs-surveys/popest/datasets/2020-2024/state/totals/NST-EST2024-ALLDATA.csv) | [Snapshot](records/NST-EST2024-ALLDATA.csv) |
| 2025 | [NST-EST2025-ALLDATA.csv](https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/state/totals/NST-EST2025-ALLDATA.csv) | [Snapshot](records/NST-EST2025-ALLDATA.csv) |
| 2026 | [NST-EST2026-ALLDATA.csv](https://www2.census.gov/programs-surveys/popest/datasets/2020-2026/state/totals/NST-EST2026-ALLDATA.csv) | [Snapshot](records/NST-EST2026-ALLDATA.csv) |

LedeTurn uses the 50 states and the District of Columbia. It calculates the change within each release and compares successive estimates for the same dates. The archive peer and the desk extract both start with these five files. They are separate readings of the same source. See the [file sizes and checksums](records/checksums.json). Federal government works are in the US public domain under [17 USC 105](https://www.law.cornell.edu/uscode/text/17/105). [Census citation guidance](https://www.census.gov/about/policies/citation.html). No seal, logos or endorsement.

## Software and typography

- The original work is under MIT. The site includes the [complete notices](notices.txt) for offline distribution.
- [Cognizant AI Lab · agentic-web](https://github.com/cognizant-ai-labs/agentic-web/tree/3655714f0182f834c561b78ba012a9c604b569c1/skills/agentify-website) supplies the browser runtime and action-discovery template under [Apache 2.0](runtime/LICENSE.txt). We use the unmodified upstream runtime. Its [README](runtime/README.md) identifies upstream changes. Our inference adapter, tab controls, location checks, graph definitions and action handlers are separate modules. The generated runner retains MIT notices for [JSON-Patch](https://github.com/Starcounter-Jack/JSON-Patch) and [js-sha256](https://github.com/emn178/js-sha256).
- [Newsreader](https://fontsource.org/fonts/newsreader) is © 2020 The Newsreader Project Authors. The Latin variable weight upright and italic files are distributed by @fontsource-variable/newsreader 6.0.0 under the [SIL Open Font License](type/newsreader-ofl.txt).
- [Public Sans](https://fontsource.org/fonts/public-sans) is © 2015 The Public Sans Project Authors. The Latin variable weight upright file comes from @fontsource-variable/public-sans 6.0.0 under the [SIL Open Font License](type/public-sans-ofl.txt).
- The wordmark, turn mark, control icons and plots were created for LedeTurn. All interface fonts are served locally. Reader exports use system fonts. No third-party script loads by default.

## Design context

The [WordPress image block reference](https://developer.wordpress.org/block-editor/reference-guides/core-blocks/core-blocks-media/core-block-image/) and [Datawrapper guidance on alternative descriptions](https://www.datawrapper.de/docs/how-to-write-good-alternative-descriptions-for-your-data-visualization) informed the exercise with two fields. Its conflicting texts are original practice copy. They do not describe an error by a publisher, WordPress or Datawrapper.

The [W3C WAI tutorial on complex images](https://www.w3.org/WAI/tutorials/images/complex/) and [Rich Screen Reader Experiences for Accessible Data Visualization](https://vis.csail.mit.edu/pubs/rich-screen-reader-vis-experiences/) informed the decision to combine a short alternative, an ordered reading and a data table. Existing tools such as [Datawrapper](https://www.datawrapper.de/accessibility) and [Olli](https://vis.csail.mit.edu/pubs/olli.pdf) address chart access and exploration. This project focuses on retaining that information when a later release revises the underlying numbers. No code, figures, art or text from those tools or papers is bundled.
