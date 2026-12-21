# Reconcile public evidence

Run `node batch.mjs` to replay every project in this directory with Node.js 26.15.0.
Use `node --test` to run the scoped checks. No dependencies, live lookups or
accounts are required. Project-owned code uses Apache-2.0. External records retain
their source terms. These are research fixtures, with no operational use implied.

## Project coverage

The Searchright copy contains all three projects. RareBurden and the Atlas each
carry their own inputs. M covers age and mortality in DANISH. R covers Rett
syndrome outcome measures and follow-up. A covers andexanet efficacy, safety
and regulatory events. The cutoff for this exercise was 31 December 2025.
Run each command with an available project letter in place of M.

- [x] Compare the three independent decisions with three proposed contradictions.
- [x] Expose missing denominators, reused cohorts, changes in scope and uncertain results.
- [x] Keep the review disposition separate from automated screening.

## Workflow

1. Use a fresh working copy for a new exercise. Define the three questions, cutoff
   and independent evidence in `data/M.json`. Run `node run.mjs M direct` and
   freeze the file before reading any responses.
2. Collect public provider records independently. Run
   `node index-sources.mjs M articles.json YYYY-MM-DD` and save the output in
   `data/M.index.json`. Supply an array or an articles object containing pmid,
   doi, title, abstract and publication_date. Only the metadata, digest and
   numerical offsets survive. Never commit downloaded abstracts.
3. Copy three numbered, pipe-separated rows into a local file. Use the fields
   slot, estimates, interpretation, consequence and source locators. Remove
   rendered citation widgets and check transcription against the originals.
   Run `node prepare.mjs M input.txt` to see exceptions. Use the same command
   with `--text` for the normalized `data/M.txt` input.
4. Run `node run.mjs M screen` and `node run.mjs M template`. Review the suggested
   matches against the primary sources, add missed values and additional sources
   and record each judgement in `data/M.review.json`. A new source must be
   eligible at the cutoff. Retain differences in scope and unresolved evidence.
5. Run `node run.mjs M review` and `node batch.mjs`. Changed packet, reply or index
   content invalidates the stored review. Check the public SHA256SUMS for exact
   saved bytes. Never overwrite a previous experimental edition.

## Reading the results

Each source tuple gives a local identifier, public identifier, evidence family,
date and locator. A year-only date uses the last day of that year as an upper
bound. Dates can also describe historical events in an official record. An
undated source cannot establish eligibility. Families are reviewer annotations,
not a count of independent patient cohorts.

Each fact specifies an ID, source, population, endpoint, time, measure, analysis,
value and denominator. Unknown denominators remain null. Dated regulatory actions
have no population denominator. The review links selected points to the reported
unit, value and denominator. Scope overrides record a differing horizon or analysis.
The calculation treats different estimates as candidates for review. An exact
number or matching identifier cannot establish that a claim is true.

This edition uses concise manual transcriptions of Workbench proposals. They
retain the claims under review, including disputed claims. Read the disposition
and cited locators before reuse. Metadata came from public PubMed records
retrieved on 18 December 2026 UTC. The official-document entries record manual
inspection. No study text, private library, account link or individual data is
required. Source terms are unverified unless specified by the provider.
## Timing and interpretation

In the three-project copy, run `node trial/replay.mjs --check`. The inclusive
result charges the final citation review to Workbench. The main comparison ends
at the ninth decision. Each phase records a UTC start time, category, activity
and estimated seconds blocked on tools. Read D as direct research, W as setup
and monitoring, V as verification, I as implementation, S as common design and
E as the end. The allocation note and sensitivity results preserve the mixed
coding and retrieval interval. No overlap credit enters the subtraction.

A positive net means direct effort exceeds assisted effort. This assumes that
the nine direct answers could be replaced. For an independent second opinion
the entire assisted effort is additional. The same reviewer did both passes.
The experiment estimates agent effort, with no measure of personal staff time.
Replaying the completed code measures coverage of the saved comparisons.
Only a later prospective run can test the time saved by the new checks.
