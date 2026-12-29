# Sources

See [sources and release files](docs/THIRD-PARTY.md) for primary links and rights. The [catalog](docs/records/checksums.json) binds raw names, direct download URLs, sizes and digests. Re-download the exact historical releases from the catalog into `docs/records` to restore missing inputs. Do not substitute the newest vintage for a missing year.

Run `node tools/extract.mjs --check` to validate each file, all source deltas and the compact index. Use `node tools/networks.mjs --check` to reproduce the second network directly from the unmodified tables. Both commands work offline.

The miniature pier traffic spreadsheet is invented for testing. The two-field practice texts and the rows in [the tab-separated file](guide/copy-check.tsv) are original examples using the release files above. The English and Spanish intent phrases are synthetic examples created for this project. Neither corpus was collected from website visitors. There is no pretrained language model to download. [Training data](tools/phrases.mjs) and [additional examples](tools/additional.mjs) are included under MIT.

The browser runtime is copied from the exact upstream revision credited in [THIRD-PARTY](docs/THIRD-PARTY.md). The optional Windows launcher in the desktop package reuses offline staging code from EazyHood’s own Risolark distribution under MIT. Nothing in the LedeTurn network or chart editor requires that application.
