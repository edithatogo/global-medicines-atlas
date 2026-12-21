# Prospective public evidence reconciliation

This directory is an offline evaluation with three questions per project. Research
Methods Laboratory (M) tests endpoint definitions in left main disease.
RareBurden Commons (R) traces AMX0035 participants across analyses. Global
Medicines Atlas (A) separates voxelotor response, safety and regulatory actions.
The evidence cutoff was 31 December 2025. A historical date verified through a
later register is identified separately. These are research examples only.

- [x] Freeze the previous matcher and independent assessments before opening returns.
- [x] Screen three proposals per project and adjudicate against public records.
- [x] Exercise missing outcomes, changing comparators and definition sensitivity.

## Run the saved cases

Use Node.js 26.15.0 and run these commands from this directory. There are no
external dependencies. Select an included project letter for the last three
commands. The Searchright edition contains all three projects and the timing
ledger. Each of the other editions contains one project.

```sh
node --test
node queue.mjs data
node batch.mjs
node coverage.mjs
node run.mjs M review
node lineage.mjs M
node bounds.mjs M
node candidate.mjs M
```

In a copy containing project A, run `node periods.mjs` to compare the
RESOLVE registry safety periods with the shorter regulator summary.
`node periods.mjs STUDY.json` extracts the aggregate counts from a public
ClinicalTrials.gov v2 study file for NCT05561140. Check the edition before
replacing a snapshot. This diagnostic followed the Atlas review.

In the combined copy, `node estimators.mjs` distinguishes raw event fractions
from time-to-event estimates for M1. It requires a reviewer-supplied method per
reported pair. This diagnostic followed review of M1 and earns no prospective
credit. For the combined timing record, run `node trial/replay.mjs --check` to recompute the
comparison and validate the eight startup file hashes. The public repository
manifest in the parent directory covers all published inputs and code.

## Use the queue on a new batch

1. Start a new edition. Preserve the previous evidence. Set the projects,
   cutoff, three questions per subject and credit criteria before dispatch.
2. Record the independent evidence in `data/M.json`. Sources contain a local
   key, public identifier, family, date and locator. The last day of a year can
   serve as an upper bound for publication within that year. Each fact gives
   a unique key, source, population, endpoint, time, unit, analysis, value and
   denominator. Use null for unknown values and denominators. Keep design,
   enrolment, assessed participants and analysis populations separate.
3. Run `node run.mjs M direct` and freeze the packet. Use
   `node index-sources.mjs M articles.json YYYY-MM-DD` to create the index.
   Supply public PubMed records with pmid, doi, title, publication_date and
   abstract. Keep downloaded abstracts outside the repository. The saved index
   includes hashes and numerical offsets. Official records need manual review.
4. Annotate reused cohorts in `data/M.groups.json`. The direct digest is the
   SHA-256 of the parsed packet serialised with JSON.stringify. Use the same
   stable arm identifiers across reports. Override a source profile for points
   with a different study or design. Missing links leave independence open.
5. In a separate input folder, put three plain lines per project in M.txt,
   R.txt or A.txt. Each line has the number, estimates, explanation, consequence
   and source locators separated by pipes. Remove citation widgets, preserve
   signs and units, and record any transcription. Inspect each set with
   `node queue.mjs INPUT M`. This reads the existing matcher and proposes
   review rows. It cannot submit Workbench requests or accept evidence.
6. Save the checked normalised lines and complete the template in
   `data/M.review.json`. The decisions need source links, typed checks,
   explicit repair status, reasons and dispositions. Use scope overrides for
   mismatched comparisons. Retain unresolved evidence and do not manufacture
   a value to force a match. Run the review and batch commands again.

## Interpretation

Credit at most one new verified decision or check per question. An overlapping
result can also require correction. A proposed number must still be checked
against its source, unit, arm and period. A reference match alone earns no
credit. New sources and explanatory hypotheses require judgement. All recorded
proposals are condensed transcriptions, including statements under dispute.

The coverage command counts proposed fields, retained numerical matches, exact
measurement and denominator tuples, and fully aligned checks separately.
None of these imply acceptance of the source interpretation. Use the same
frozen independent packet for both passes. Additional project-specific
assumptions belong in the linked *.bounds.json files.

The lineage module describes links between aggregate records. A shared arm
indicates a common source cohort, which may have different analysis subsets.
The bounds module computes consequences of stated assumptions using public
aggregates. Its inputs carry locators and limitations. The typography diagnostic
compares numerical offsets after replacing a middle dot between digits.
It can be regenerated with `node typography.mjs M articles.json` using the
same provider records. The candidate command applies
those offsets to an in-memory copy for comparison. It lists additions and
withdrawals without changing any scores. It only adjusts numeric offsets.
It does not revise denominator counts or resolve ambiguous endpoint labels.

The timing ledger distinguishes direct research (D), Workbench access and
coordination (W), verification (V), implementation (I) and shared design (S).
Positive D minus W minus V would indicate a substitution saving. When an
independent review is required either way, W plus V is additional. Sampled
busy intervals cannot identify the exact time a service was computing.

Project-owned code is licensed under Apache-2.0. External records remain
subject to their respective source terms. No participant-level material,
private library content or service credentials are needed.

## Measurement limits in this edition

A browser interruption separated the last active observation and recovery.
The combined timing file records both timestamps and the activity estimates
reconstructed from the recorded phase boundaries. The gap is excluded from
active work. Recovery effort is charged to coordination. The last answer was
collected on reconnection. Its exact completion time is unknown. The ALS
thread received one request to finish its original questions from public
evidence already obtained. It did not receive a second research assignment.

The score is based on the value of each proposal after evidence review.
A correction can preserve a useful test without validating the original
claim. The programme identifies agreement on the supplied checks. It cannot
assess the completeness of a search or independently validate a causal claim.
The trial data files contain condensed, manually checked transcriptions.
No credit is assigned for a suggestion in the separate diagnostic modules.
