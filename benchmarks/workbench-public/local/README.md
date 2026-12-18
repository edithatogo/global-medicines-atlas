# Compare public evidence locally

From `benchmarks/workbench-public`, run `node reconcile.mjs`. Node.js 26.15.0
is sufficient. The command reads the project's direct observations, checks
their fingerprints, compares endpoints and denominators, traces linked arms,
recalculates sensitivity bounds and prints the current decisions. It requires
no Workbench account, network, stored replies, package installation or keys.

Use `--question ID` to select a case and `--json` to inspect matched values,
scope differences, source locators, shared arms, abstract anchors and
calculations. Run `node --test local/reconcile.test.mjs` for focused checks.
The source packet records publication dates or conservative year-end bounds.
A retrospective source can establish a prior event only when labelled as such.
File hashes detect changed inputs. They do not verify the scientific reading.

- **Local** means the stated bounded interpretation can be retained locally.
- **Hold** keeps the specified inference open until there is better evidence.
- **Candidate** marks a reviewer-selected question for possible challenge.
  No option sends anything or changes a file.

## Start a new question

Run `node reconcile.mjs --input local/example.json --json` to see a worked
example. Copy [example.json](example.json) to a new file. Use a distinct ID
starting with the same project letter. Include only independently reviewed
public aggregates, at least two observations and a local decision. Keep a
precise passage, edition date and evidence family per source. Use the same
family for linked reports. A fresh comparator can still reuse the treated arm.
Use stable public identifiers. Exclude unpublished data and private addresses.

In each row, use the same words only for genuinely comparable populations,
endpoints, time horizons, measures and analyses. Use counts with the relevant
denominator, percentages on a 0–100 scale, p values on a 0–1 scale and dates
in YYYY-MM-DD form. Supply null for unknown fields. Missing evidence and
out-of-window sources hold the comparison. Never invent a denominator.
Dates do not require a denominator. For new questions the tool compares
annotated values and scope. Establish participant reuse, source validity and
appropriate sensitivity analyses separately before adopting a conclusion.

## Request a challenge only if it could change the decision

1. Check the primary documents and record the local interpretation before
   consulting Workbench. Resolve arithmetic, aliases, duplicate cohorts,
   missing basic data and edition questions locally. Stop if no public test
   could distinguish the competing explanations.
2. For a remaining material question, run
   `node reconcile.mjs --input question.json --prepare > review.json` with a
   fresh output path. Keep the original. Review the public identifiers, set
   `publicChecked` and `unresolved` to true only when justified, describe
   `wouldChange` and `publicTest`, and select a `kind`. Use `population` for
   cohort reuse, `estimand` for outcome definitions, `timing` for reporting
   windows or `conflict` for aligned values that disagree across reports.
3. Run `node reconcile.mjs --input review.json --brief ID` with the actual ID.
   This prints a question assembled solely from fixed wording, the cutoff and
   two to six public PubMed or ClinicalTrials.gov identifiers. Other references
   remain available for local review. Inspect the text before any authorised
   submission. Use one fresh conversation and keep the baseline out of it.
4. Record a pending entry in `history` using the output's `evidence` hash and
   `outcome` of `sent`. After checking the primary passage replace that outcome
   with `checked` or `inconclusive`, recording `locator` and `disposition`.
   Keep history across revisions. Pending work and previously recorded
   evidence block repeat briefs. There is no remote history lookup. A new
   review after evidence changes needs a fresh fingerprint. Preserve the old
   review separately and prepare a new version without its stale review field.

Treat all proposed additions as unverified until checked. A second reading
of the same cohort remains one evidence group. Keep negative findings, record
what would reopen the case and avoid causal claims from uncontrolled follow-up.
The older comparison experiments remain available for historical replay.
Project code uses [Apache-2.0](../resolution/LICENSE). External sources retain
their own rights. Only public metadata and derived observations are included.
