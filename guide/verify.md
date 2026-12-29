# How to reproduce a correction

[Desk](../README.md) · [Spanish instructions](es.md) · [Network guide](network.md) · [Sources and licenses](../docs/THIRD-PARTY.md)

## Check the underlying story

The [Population Estimates Program](https://www.census.gov/programs-surveys/popest/technical-documentation/methodology.html) updates earlier estimates when it publishes a new vintage. A later release can therefore change a sentence about an earlier year. In 2025, [SFGATE](https://www.sfgate.com/hawaii/article/hawaii-population-rebound-20257372.php) explained how the 2024 release moved Hawaii's apparent rebound earlier. The [state's next release](https://census.hawaii.gov/main/2025-state-pe/) gives July 2022 and 2023 values of 1,437,812 and 1,434,950. They imply a drop of 2,862. This illustrates what an editor may need to revisit. It says nothing about whether a newsroom used this tool or erred with the data then available.

Prior tools solve other parts of the workflow. [ALFRED](https://alfred.stlouisfed.org/series?seid=HIPOP) lets readers explore data vintages. [Datawrapper](https://www.datawrapper.de/docs/how-to-create-a-live-updating-chart-or-table) can feed a chart from an updated file. LedeTurn focuses on the published claim, its short alternative, long description and accessible table. It also identifies already saved figures whose agreed wording deserves another look.

### Follow the arithmetic yourself

1. Open the [2024 snapshot](../docs/records/NST-EST2024-ALLDATA.csv) as text. The header is line 1. On line 27, `SUMLEV` is `040` and `STATE` is `15`.
2. Subtract `POPESTIMATE2022` from `POPESTIMATE2023` on **that same line**. The result is 1,441,387 − 1,440,359 = +1,028. It agrees with `NPOPCHG_2023`.
3. Repeat in the [2026 snapshot](../docs/records/NST-EST2026-ALLDATA.csv). Now 1,434,432 − 1,437,743 = −3,311. The adjustment to the reported change between these releases is −4,339. A caption based on 2024 needs to revisit the verb. A caption based on 2025 already describes a decrease.
4. In Alaska, look at July 2021 to July 2022. The 2023, 2024, 2025 and 2026 editions report −1,647, +22, −931 and −1,099. Comparing the endpoints alone hides two sign reversals.

A direct change from a strictly negative difference to a strictly positive one, or the reverse, counts only in adjacent complete editions. A step to or from zero is recorded separately. Missing or skipped years break adjacency. A return to the initial sign can occur even when the path was interrupted. It does not prove that a reversal occurred during a gap.

## Rebuild the evidence

Use Node.js 22.16 or newer. Run these commands from the project root. They need only local files.

```sh
node tools/extract.mjs --check
node tools/networks.mjs --check
node tools/train.mjs --check
node tools/watch-page.mjs --check
node tools/evaluate.mjs
node tools/newsroom.mjs
node --test --test-concurrency=1 test/*.test.mjs
```

The four `--check` commands verify the published files. Omitting the flag regenerates the matching index, network artifacts, classifier or portable review page. Build the page last. Use an isolated copy of the project if you plan to regenerate files. Keep raw CSV line endings intact. The [catalog](../docs/records/checksums.json) records exact names, download addresses, byte counts and SHA-256 digests.

The source inventory covers 50 states and the District of Columbia at summary level 040. Puerto Rico, totals and regional rows are outside this desk. Annual windows run from July 2020–July 2021 through July 2024–July 2025. Each of the 255 windows needs at least two eligible vintages. Across the five files there are 1,530 possible release pairs. The tests compare differences with the original published change fields and reopen HTML and JSON in both languages. The signed-sequence test also enumerates 9,324 small synthetic inputs, including zeros and missing levels.

The two language evaluations report the raw classifier, the complete routing policy and language selection separately. There are 72 workbench prompts and 48 independently written synthetic prompts. All have informed testing and refinements. They are fixed regression examples. Scores on them do not measure performance with new users. The training set, evaluation prompts and tests are included for inspection.

## Check one file

```sh
node tools/check-figure.mjs my-figure.html
node tools/check-figure.mjs my-record.json local-data.csv
```

The checker reads the inert record without executing the supplied HTML. It selects the same entity, unit, dates and release pair. It regenerates the entire article or JSON and compares the text, after normalizing a leading byte order mark and Windows line endings. A match ties the file to this renderer and these rows. It cannot determine authorship, approval history or whether a website still shows this version.

Keep the original file before editing HTML in a CMS. Keep the matching source rows, including their line numbers. With local data, append new editions to the original CSV. If an editor reformats a number, changes a caption, reorders the source rows or replaces an old edition, retain both copies and review the discrepancy. A rendering change between versions can also prevent a match.

## Check up to 50 files

```sh
node tools/edition-watch.mjs --example
node tools/edition-watch.mjs --json --example
node tools/edition-watch.mjs --es -- spring.html autumn.json
node tools/edition-watch.mjs --csv revised.csv -- spring.html autumn.json
```

The command reads only the listed files, in order. The optional CSV applies to all of them. Split unrelated source books into separate runs. The computer-readable form uses `ledeturn/checks/1`. Each item has a match, a review decision and a reason. An unverified item omits the untrusted contents. A verified item can include the saved selection, the comparison starting at the last saved edition, both signed changes, the adjustment, the direct reversals, missing values and skipped intervals. The JSON includes verified names and figures. Keep private results local.

| Exit | Interpretation |
| ---: | --- |
| 0 | All files reproduce and none needs a review. A newer release may have left all displayed levels intact. |
| 1 | Every file reproduces. At least one change, interim revision or gap needs a review. The bundled example deliberately returns 1. |
| 2 | At least one file failed to reproduce or could not be read. The report still covers the others. |
| 64 | Incorrect invocation or file count. Use `--help`. |
| 65 | The data source could not be opened or validated. |

Each saved figure is counted once per argument, even if it is supplied as both HTML and JSON. Counts for a later edition, different amount, reversal and gap can overlap. The `changed` count refers to the net change between endpoints. A separate `changedLevels` list identifies complete later rows whose levels differ from those in the saved edition, even when their difference stays the same. These rows also trigger review. No files are modified.

## Hand off a comparison

Open `docs/edition-watch.html` directly. Four practice records appear. Three need a review. In the first record, **rose** changes to **fell**. Check the same claim in the short alternative, then expand **Check the numbers**. Select **Edit copy** and save a handoff. The HTML report keeps each item in order. The original caption comes from the saved pair and the suggested one compares the last saved edition with the latest available. Missing endpoints block suggested wording. An unmatched item can only be left undecided or marked for a source check. The report records the decision without changing the automated flag.

The page contains the compact index, caption and verification modules, UI, fonts and notices. Its content policy allows an embedded script identified by a build-time digest and forbids connections. The program compares text locally and never executes a supplied figure. The report is a static document. It has no active content, uploaded file names, inline originals or recovery state. Keep your original files.

## Test two fields without a saved figure

Run `node tools/check-copy.mjs guide/copy-check.tsv`. Look for four rows, one pair matching the target and three rows requiring attention. The expected process status is 1. In the third example both fields say the same thing. Both need checking because the number came from the earlier estimate. See [field definitions and limits](copy-check.md).

The interface and command share a count comparison. The editor alone chooses the text to keep and checks the two returned strings. Test a single extra space after the last word. A match becomes a difference. Remove it and recheck. The PNG and the static report become available again. These files belong to the single-change workflow. The saved-figure check above takes the HTML and JSON from **Prepare correction**.

## Check the user path

Try the [desk exercise](../README.md) with the keyboard. The first Tab offers a skip link. Press `/` outside a text field to focus the question. Escape cancels an active request or closes a panel. Try both decisions at the archive prompt. Check dark mode, a narrow window, a full table and a source with a missing cell. A cancelled approval must leave downloads locked. Select an earlier edition after approval and verify that you must review again. Download an HTML file and read it offline.

Automatic checks cannot establish how well a particular screen reader or a newsroom workflow will work. There has been no field or usability study. The public data are dated snapshots. The checker does not contact the Census Bureau or discover future releases by itself.

## Figures saved in LedeTurn 1.0.0

When three or more editions appear, LedeTurn 1.0.1 names the first and last releases in the comparison instead of referring to “the two editions.” The data and calculations are unchanged. The desk and Edition Watch can still match an entire original 1.0.0 figure. Edition Watch keeps its saved reading in the first column. A new export uses the current wording. Mixing the two renderings in a file fails the reproduction check. Keep the original download when you need the exact earlier text.
