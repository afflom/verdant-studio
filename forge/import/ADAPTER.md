# GitHub import adapter (one-time), Studio.Import

GitHub's REST OpenAPI description (github/rest-api-description) is read only by this adapter.
Its output uses Studio's own constructs, never GitHub shapes. One JSON object per line, UTF-8, fields exactly as below.
Logins are linked identities (service "github"); the Prism ID of a seated maintainer comes from ../seats.jsonl at bind time.

| kind | from (OpenAPI operation) | fields |
| --- | --- | --- |
| change | pulls/get | alias "github:pull/N", title, body, by (login), at (created_at), base (sha), head (sha), baseRef, headRef, state: open, finalized (merged), withdrawn (closed unmerged), finalizedAt, finalizedBy, finalizedCommit (merge_commit_sha if given) |
| revision | pulls/list-commits | change alias, commit (sha), parent shas, by (author login or null), at (commit date). One record per commit, in order |
| verdict | pulls/list-reviews | change alias, id (review id), by, commit (commit_id), verdict: approve (APPROVED), reject (CHANGES_REQUESTED), comment (COMMENTED), dismissed (DISMISSED), at (submitted_at), body |
| annotation | pulls/list-review-comments (threads) | change alias, thread (thread id), id, by, commit (commit_id or original), path, lines "line=FROM,TO" (RFC 5147, 0-based line positions: FROM = start_line-1 or line-1, TO = line), outdated (bool), resolved (bool), replyTo (id or null), at, body |
| message | issues/list-comments | conversation (change alias or ticket alias), id, by, at, body |
| ticket | issues/get | alias "github:issue/N", title, body, by, at, state: open or closed, closedAt, labels [names] |

Tiers. Tier 1 (now, through the GitHub MCP read tools): every record with its identity, author, time, state and commit fields, and "body": null, "bodyPending": true. Text never passes through an agent's context, because copying it would be a lossy retype. Tier 2: the in-browser adapter (import-adapter.mjs, run on Verdant's browser forge page under Alex's linked GitHub identity) fetches the same operations and fills every body byte-for-byte, matched by kind + id.
Revisions come from Verdant, not GitHub: refs/pull/N/head in the Verdant-hosted pin stitch://verdant/lexlean (hosting/lexlean.pin.json) names each change's head commit, and its history gives the commits. No revision records are fetched from GitHub.

Rules (tier 2): copy text verbatim; do not summarize; null for absent values; skip nothing. Bodies may be long, keep them whole.
Files: changes-<range>.jsonl, tickets-<range>.jsonl in import/<repo>/. A worker also writes done-<range>.json: {"range", "numbers": [...imported], "missing": [...numbers that returned 404 or are issues], "counts": {kind: n}}.
