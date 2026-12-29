# LedeTurn

**When a number changes, who fixes what the chart says?**

A chart editor replaces a bar. The caption written last year, its short alternative and the text available to a screen reader can still tell three different stories. LedeTurn lets a newsroom check a saved graphic, see the exact revisions, and approve one consistent set of words and figures. It runs in English and Spanish in a browser.

[Open the desk](https://eazyhood.github.io/ledeturn/?lang=en) · [Abrir en español](https://eazyhood.github.io/ledeturn/?lang=es) · [Guía en español](guide/es.md) · [How the agents work](guide/network.md) · [Data and tests](guide/verify.md)

## Catch the correction a reader might miss

[Open the two conflicting texts](https://eazyhood.github.io/ledeturn/?lang=en&check=copy) · [Probar en español](https://eazyhood.github.io/ledeturn/?lang=es&check=copy)

The visible caption says Hawaii **lost 3,311** residents. The image description still says **gained 1,028**. Both numbers appear in the source files for the same dates. Choose **Review both texts** and open **Preview the graphic and check the source**. The older reading fits the 2024 estimate. The editor is preparing a graphic for the 2026 release.

Check the subject, dates and unit. Choose what to keep, confirm your review and approve the two lines. Copy them into a draft, then paste both fields back. Deliberately leave the old alternative in place once. LedeTurn selects the difference. When both texts match, save the **1600 × 900 PNG** and the private HTML check. Add the alt text separately in your publishing tool.

This exercise uses invented copy and public estimates. For your own work, select the series and releases first and choose **Check my caption and alt text**. Pasted text stays in the page until you clear it or leave. The [copy guide](guide/copy-check.md) covers which whole counts it reads, how to run a batch on disk and what still needs an editor.

## Try a story where the two ends agree

Open Hawaii. The dates stay fixed at July 1, 2022 and July 1, 2023. Every row below estimates the change between those same two dates, in residents.

| Census vintage | Net change | Wording for that vintage |
| --- | ---: | --- |
| 2023 | −4,261 | Fell |
| 2024 | +1,028 | Rose |
| 2025 | −2,862 | Fell |
| 2026 | −3,311 | Fell |

A reader comparing just the first and last editions could easily miss the two sign reversals. The desk makes the intermediate story visible. These are [real Census estimates](docs/THIRD-PARTY.md) and illustrative captions. Revisions alone cannot establish what caused a change.

1. Select **Table**. Inspect the two levels used for each row. Switch to **Sources** for the arithmetic, release file, line and column names.
2. Ask **Which states reversed?** Follow a result or keep Hawaii on screen. A question alone leaves your controls where they were.
3. Click **Check source rows**. Inspect the exact public lookup. Cancel once. Try again and choose **Allow once**. This requests a second agent network and compares it with the local index and source CSV files. Both networks read the same original snapshots.
4. Choose **Prepare correction**. Inspect the short alternative, the complete reading, the accessible table, the note for readers and the calculation. Select **Approve this copy** and save both files. The HTML opens without a server. The JSON is a structured record of the same comparison.
5. Try the exercise below to see what gets flagged when a later edition arrives.

Use short English or Spanish questions about one figure at a time. Select the place, dates and unit first. Read the place shown in each permission request. A check for another place will not certify the chart on screen. A draft and its files use the **desk language**, even if the question uses another language. Opening a saved figure, individually or from a list, sets that language to the one in the file.

## Audit an archive without uploading it

Choose **Open data** → **Review saved figures** → **Try four practice files**. The first example used the 2024 estimate of +1,028 in its caption. Select **Review later editions**. The desk now starts at that published change and shows how it became −3,311. **Back to list** takes you to the same control. The second Hawaii file used the 2025 estimate of −2,862. An editor would check both the verb and the number in the first piece, and the number in the second. The Alaska example shows why an intermediate change matters even when the signs at both ends agree.

Use the same panel for up to 50 saved LedeTurn files. Results keep input order. A file must first reproduce against the active source and this version of the renderer. Only then does the desk compare its last edition with newer ones. It flags even an intermediate change that has since disappeared. If a revised table moves both levels by the same amount, the tool asks an editor to check the table even though the net change still matches. Missing cells and skipped editions remain explicit. Opening a file never approves a revision. Keep the original HTML or JSON before copying text into a publishing system. A typographic change can break reproduction. LedeTurn checks the saved file and has no access to your published story.

### Send another editor a list of changes

[Edition Watch](https://eazyhood.github.io/ledeturn/edition-watch.html?lang=en) is a portable HTML file. You can download it under **Review saved figures**. It includes the reference tables and practice files. It runs directly from disk, without a server or a network request. You can also select a revised private CSV together with figures made against earlier editions of it.

Switch between the caption, short alternative and long description. Highlighting shows changed words, not the meaning of a sentence. Original files keep their language. Mark a decision for each item and save one readable HTML handoff for the next editor. The report includes reproduced text, suggested revisions, arithmetic, source lines and decisions. It omits file names and unverified content. Treat the report as private if you used private data. Decisions last in this tab only. An exported report is a record, not a saved workspace.

The [command-line checker](tools/edition-watch.mjs) uses the same logic without a browser. It supports human-readable output in either language and JSON for publication checks.

```sh
node tools/edition-watch.mjs --example
node tools/edition-watch.mjs --es --json --example
node tools/edition-watch.mjs --csv reports.csv -- spring.html autumn.json
```

The example intentionally exits with status 1 because it finds work for an editor. Status 0 means clear, 2 means at least one file failed to reproduce, 64 indicates incorrect arguments and 65 an unreadable source. See the [verification guide](guide/verify.md) for details.

Changes in Edition Watch live in memory. Before navigating away, closing or reloading the tab, save the handoff and confirm that the download is present. Keep reports private when they include figures from your own data.

## Run the complete desk offline

Use Node.js 22.16 or newer. No package installation is needed. In the project folder run

```sh
node tools/serve.mjs
```

Open the **first** printed loopback URL. Choose **EN** for English. The launcher uses two ephemeral ports to keep the archive on a separate origin. Only one tab is needed. Save before leaving. Enter `q` in the terminal to stop both servers. Opening the editor directly from a file will prevent its worker and modules from loading.

**No sign-in or provider key is needed.** The local text model routes a limited set of questions. Tools compute every number. An optional provider can be selected for public examples. It can charge you. Leave **Local model** selected to work without it. Local CSV data disables external models and the archive. Downloads contain the chosen data, so share them deliberately.

## Bring a revised series

Start with **Open data** → **Sample CSV**. The sample counts are invented. Each row gives two whole-number levels within a single release. Preserve the entity, unit and dates across releases. The file is UTF-8, with this exact header.

```csv
edition,entity,unit,start,end,before,after
2023,"Pier 3, north",visits,2020-10-01,2021-10-01,150,112
2024,"Pier 3, north",visits,2020-10-01,2021-10-01,120,120
2025,"Pier 3, north",visits,2020-10-01,2021-10-01,99,147
```

The file limit is 256 KiB, with 2–1,000 data rows and 2–12 editions per series. Use a blank cell for a missing level. Zero is a measurement. A missing endpoint prevents export. For a later check, keep the original lines in place and append new releases below.

## Reproduce and reuse

[Verify the snapshots and test the project](guide/verify.md) · [Explore the archive](https://eazyhood.github.io/ledeturn/archive/) · [Public agent manifest](docs/agent-manifest.json) · [Network graph](docs/ledeturn.network.json) · [Read-only actions](docs/actions.js) · [Runtime](docs/runtime/README.md)

EazyHood set the brief and quality goals and authorized publication. OpenAI Codex developed the specific concept, editorial templates, code, data checks, interface, tests and documentation. Original work is released under [MIT](LICENSE). The [source and credit register](docs/THIRD-PARTY.md) lists upstream software, typography, data and design references. No newsroom adoption, reader testing or independent verification of authorship is claimed.
