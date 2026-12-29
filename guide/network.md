# How a question reaches the page

[Desk](../README.md) · [Agent manifest](../docs/agent-manifest.json) · [Desk graph](../docs/ledeturn.network.json) · [Archive graph](../docs/archive/editions.network.json) · [Read-only actions](../docs/actions.js)

## Follow a single revision

Leave **Local model** selected. In the desk, ask **What changed in New York?**. Expand **How the desk answered**. You can see the model, the selected task, the agents entered and the tools requested. The answer is for New York on the current observation dates. The editor stays on Hawaii until you choose the result. A request to prepare a correction for a different place asks you to select it first.

Try **Prepare correction**. Folio asks Reporter to compare the editions, then Reader for a complete verbal description. The assembly action requires receipts for both reads in this turn. The page shows a draft. The agent catalog contains no function to accept it, change a source, publish or write a file. An approval applies only to the current comparison in the chosen language. Changing the selection or switching languages clears it.

| Path through the graph | Page capability | Evidence |
| --- | --- | --- |
| Folio → Reporter | `compare` | Two captions, the path of signs, arithmetic or interpretation limits |
| Folio → Reader | `describe` | Concise alternative or long reading with the scale and values |
| Folio → Scout | `scan` | Sign changes and adjustments across comparable series |
| Folio after Reporter and Reader | `assemble` | Proposed wording, subject to human review |
| Folio → Shelf → Ledger → Folio | `confirm` | Matching state rows, release checks and arithmetic |
| Folio | `howto` | Instructions for opening, checking and saving a figure |

The graph uses the [Cognizant browser engine](../docs/runtime/README.md). The [runner](../docs/agents/runner.js) binds the six capabilities to the selected site data, scopes the tools for each agent, handles consent and checks receipts. The original runtime is distributed separately from the LedeTurn code. Each request gets a short-lived worker. An expired, stopped or replaced request cannot approve an edit. A cancelled operation does not recall data that has already left the device.

## Reproduce a cross-site check

With the 2023 and 2026 editions of Hawaii selected, click **Check source rows**. Cancel once. Try again and choose **Allow once**. The lookup is

```text
STATE=15 END=2023 VINTAGES=2023-2026
```

The lookup requests July 1, 2022 and July 1, 2023 in each of four releases. The [archive](../docs/archive/agent-manifest.json) exports a data-only network. Its Shelf agent delegates the fixed request to Ledger. The reply is a JSON array in the order `[vintage, source line, earlier level, later level]`.

```json
[
  [2023, 27, 1439399, 1435138],
  [2024, 27, 1440359, 1441387],
  [2025, 27, 1437812, 1434950],
  [2026, 27, 1437743, 1434432]
]
```

On the published site the archive files live on `raw.githubusercontent.com`. With the local launcher they live on a second loopback port. The runner allows a single set of three GETs for an approved archive operation. Those requests have no query, prompt, authorization header, cookies, body or referrer. The file host still receives ordinary connection metadata. The query is evaluated in the browser by default. No third-party archive script is run.

The worker checks the three network files against the bundled [fingerprints](../docs/agents/fingerprints.js), normalizing CRLF in their text. The page independently checks the [index](../docs/records/index.json), the differently generated ledger, and selected CSV snapshots. Each file has a fixed byte count and digest. The [verification step](../docs/agents/verify.js) checks the row, state code, name, both levels and published change. It rejects unexpected values and stops on an incomplete response. These checks can catch inconsistent representations. All three readings derive from one public source. They cannot establish the accuracy of a Census estimate or prove a publisher's identity.

## Local inference

Pencil 1 maps a single English or Spanish request to one of twelve operations. The [training code](../tools/train.mjs) builds a vocabulary from synthetic phrases. Features include whole words, four-letter prefixes and character trigrams. Inverse document frequency weights rare features. Normalized sparse vectors are stored with the site. The six closest examples vote with cubed cosine similarity. Language cues, scope limits and explicit wording can override that prediction. A low-scoring request can be declined. Archive review requires explicit wording and a human decision even if the classifier suggests it.

The [adapter](../docs/agents/adapter.js) uses the selected topic and the tools offered by the current graph node. It makes structured calls and passes tool evidence back up the graph. Templates and arithmetic govern the factual output. The default local model is a compact classifier with a programmed tool policy. It cannot carry a conversation, answer arbitrary questions or infer why a population changed. Use the place menu for ambiguous names, then ask one question at a time.

## Where the pasted text goes

**Check my caption and alt text** starts a local preparation turn for the selected source, even if a provider is selected for separate questions. Folio calls Reporter for the change and Reader for the reading. The desk waits for both outputs for the selected series, language and editions. They are shown with the source table. The page terminates that worker before opening the paste fields. The optional model setting remains available for later public questions.

A [limited parser](../docs/press/paste.js) compares the two pasted fields in page memory. A [separate step](../docs/press/handoff.js) checks the editor’s choices, then compares the returned fields against the two approved strings. The report requires both matches. The [graphic](../docs/press/plate.js) takes its figures from the selected release. A pasted line cannot overwrite a source row, change a graphic, grant network permission or issue an agent instruction.

## Optional provider

For public Census examples an editor can choose the OpenAI provider in **AI model settings** and supply a key. The models offered by this build are `gpt-4.1-mini` and `gpt-4.1-nano`. The engine then uses the provider for generation and tool calls. The provider can receive questions, instructions, public network content and results of actions. Charges may apply. The worker permits at most twelve model POSTs in a turn and rejects redirects. Provider commentary, if present, is marked unverified. A number in that commentary cannot become a chart value or enter the saved record. The requested operation must return a structured result.

Keep credentials out of questions and files. The app retains a supplied key only in page memory. Use **Forget key**, load a local CSV, or leave the page to disconnect. The site has no account, analytics, advertising, session database or transcript upload. Files, their names and the list of checks are handled in the page. A private CSV disables remote models and the archive network. Downloaded figures, JSON and any copied text include data. Browser downloads and clipboard history are under the user's control.

The [conformance checker](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance) distinguishes a scripted browser pass from confirmation that a live model accepts the request. The included tests require no funded key. They do not establish provider availability, costs or live-model behavior.
