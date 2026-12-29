# Check the two texts on a single graphic

[Try the English desk](https://eazyhood.github.io/ledeturn/?lang=en&check=copy) · [Ejercicio en español](https://eazyhood.github.io/ledeturn/?lang=es&check=copy) · [Practice file](copy-check.tsv)

A picture showing one number may have two different descriptions in a publishing tool. An editor changes the visible caption when a new estimate arrives. The alt field may still describe an increase. The practice texts are fictional. Both changes in them can be reconstructed from [public records](../docs/THIRD-PARTY.md).

| Same dates in Hawaii | July 1, 2022 | July 1, 2023 | Difference |
| --- | ---: | ---: | ---: |
| Census vintage 2024 | 1,440,359 | 1,441,387 | +1,028 |
| Census vintage 2026 | 1,437,743 | 1,434,432 | −3,311 |

## Review a caption and its alternative

1. Pick a series, the releases to compare and the desk language. The last **selected** release is your target. An archive piece may still need its earlier wording. Read the surrounding story first.
2. Select **Check my caption and alt text**. Paste plain text into each field. If one is absent, leave it blank. The example button needs empty fields. For the practice link above, choose **Review both texts** to open the comparison.
3. Read both quotes. Two matching numbers can both be obsolete. Two releases can also give the same change. Open **Preview the graphic and check the source** to see the single-change image, table, file rows and the two agent readings.
4. Read the proposed lines in context. If the count matches, you can keep the original. Otherwise use the proposed replacement or **Edit the inputs** and check again. The desk can only recognize a few sentence forms. If it cannot interpret your wording, review it independently. Keep a copy of your draft outside this page.
5. Confirm the context and approve the pair. Paste each text into your editor. If clipboard access is unavailable, copy from the selected box. Bring the resulting texts back, then run the check. If you return to the original texts, the pasted-back fields stay available for a new comparison. Try changing a digit or adding a single space. The desk selects the changed range in the first field that differs. For a deletion it places the caret where the text is missing.
6. Once both match, you can save the graphic and a printable HTML record. The graphic is made from the selected data. The PNG does not set the alt field in your editor. The private record includes approved copy, initial count results and source evidence. It omits the discarded passages and the returned drafts. Keep it with the edit log.

A short alternative should serve the image's purpose in context. Avoid unnecessary repetition. Some images call for a different treatment or an empty alternative. Use editorial judgment in those cases. For a multi-edition comparison use **Prepare correction** for the full reading, accessible table and saved figure. [W3C guidance on complex images](https://www.w3.org/WAI/tutorials/images/complex/) explains why a longer description may be needed. Check the rendered page and how it is read in the intended environment.

## What a match means

- The first comparison extracts a single signed whole change. Try `−3,311`, `Hawaii lost 3,311 residents.` or, on the Spanish desk, `Hawái perdió 3.311 habitantes.` The desk uses English and Colombian Spanish grouping. `0` is a measurement. An empty field is missing. A number with no direction needs review unless it is zero.
- Short English or Spanish clauses can include a supported place and date form. Simple counts may leave these out. Read the highlighted words and check the place, unit, dates and release yourself. The count cannot establish a source, cause or full sentence meaning. For a private CSV, an explicit name or unit must preserve its case and accents. For example, `MW` and `mW` count as different units. A matching generated template from a selected older release is flagged even when its number still matches.
- Percentages, approximate wording, multiple changes and unfamiliar language need care. Expect unrecognized input to be marked for manual review. A whole count written as a rounded figure may be indistinguishable from an exact figure.
- Initial matching normalizes spacing and canonical composition. The final paste check compares Unicode code points after normalizing line endings. It retains case, punctuation, spaces, accents and differences between visually similar characters. It compares both returned strings with the approved pair. It cannot inspect a CMS, an image file or a screen reader.
- The limit is 1,600 UTF-16 units per field. Most common letters use one unit. Some characters use two. Control characters such as bidirectional overrides and zero-width joiners are rejected. Keep the original and review manually if a field requires them.
- The editor computes locally even if a provider was previously selected. The application keeps the fields in the open form and does not send them to agents. Close the form to discard them. The clipboard, browser, operating system and downloaded files have their own retention behavior.

## Check a list on disk

Use Node.js 22.16 or later in the project folder. No install or account is required.

```sh
node tools/check-copy.mjs guide/copy-check.tsv
node tools/check-copy.mjs clippings.tsv local-data.csv
```

The first command produces JSON with four rows. The expected exit status is 1. The second command shows how to supply the [same CSV format as the desk](../README.md#bring-a-revised-series).

| Input line | What to expect | What to do next |
| ---: | --- | --- |
| 2 | Opposite directions | Check the older alt text against the 2026 figure |
| 3 | Both counts match | Check the editorial context in Spanish |
| 4 | Two identical earlier counts | Review both fields |
| 5 | Unrecognized wording | Read the approximate caption by hand |

Make a copy of [copy-check.tsv](copy-check.tsv). Save plain UTF-8 with one header and 1–1,000 records. Separate columns with a single tab. Leave empty cells in place. Use no tabs or line breaks inside a field. Quotation marks are literal. Each file is limited to 256 KiB. Use a plain text editor if your spreadsheet rewrites dates or signs.

| Field | Meaning |
| --- | --- |
| `language` | `en` or `es`. Sets the text templates and numeric grouping |
| `entity`, `unit` | Exact source spelling, case and unit. Use `Hawaii` and `residents` even for the Spanish exercise |
| `start`, `end` | Source observation dates in `YYYY-MM-DD` |
| `edition` | Target release year, later than the first release in the series |
| `caption`, `alt` | The two texts to compare with that release |

Output uses `ledeturn/copy-check/1`. Lines are counted from one including the header. Each result is `counts-match` or `review`. A recognized row lists the pair decision, each field's status and possible matching editions between the first release and the target. A gap in intervening data appears as `intermediateGaps`. A missing endpoint prevents comparison. A row with a mismatched key, invalid language, wrong column count or unusable text has a reason instead. The output omits paths, excerpts and entity names. Even a list of decisions may be private.

| Exit status | Meaning |
| ---: | --- |
| 0 | All pairs matched their target counts. Editorial review still applies |
| 1 | At least one row needs attention |
| 2 | Arguments, file, header, limits or source prevent a run |

The batch check never changes the input or grants approval. Use the interactive desk for source inspection, editorial decisions and the final paste check. Use [Edition Watch](verify.md) for saved LedeTurn figures.
