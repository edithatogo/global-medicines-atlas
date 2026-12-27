# Plan: public Hugging Face federated data plane

## Phase 1: Freeze and remediate the current estate (AC-01, AC-02, AC-08)

- [x] Add regression tests for complete estate enumeration, exact revision and
  manifest allowlists, public/non-gated state, and anonymous restoration.
  Direct public dataset/collection scan tests now cover complete-list bounds,
  duplicate and malformed identities, exact immutable revisions, visibility,
  member-note preservation, deterministic order, and credential-free reads.
  `tests/test_hf_estate_visibility_workflow.py` retains exact manifest,
  anonymous restoration, and visibility containment checks. See the
  2026-10-01 estate scan test evidence record.
- [x] Record that the original Phase 1 intended-failure output was not retained
  and is irrecoverable; do not fabricate it from later green tests. The
  source-metadata slice retains its own reproducible collection failure and
  digest-bound negative controls in
  `quality/qualifications/hf-source-metadata-negative-controls-20260902.json`.
- [x] Generate a public-safe estate registry snapshot without credentials or
  restricted contents. (`f5d10ed`, permission hardening `31f2458`;
  93 entries from stable owner-filtered scans, six private identities redacted;
  local metadata observation only, not publication of the registry dataset.)
- [x] Add an exact-revision GitHub Actions workflow for the legacy composite;
  require the default head to equal the authorized revision, verify its
  manifest and sibling set against the public baseline, and persist a rollback
  intent on issue #340 before any visibility change.
- [x] Make the exact legacy composite public in the hosted workflow, download
  every manifest object anonymously, verify all 42 SHA-256 digests, and persist
  the receipt durably on issue #340 as well as a bounded Actions artifact.
- [x] Restore privacy from a separate cleanup job after failed or cancelled
  dispatches, and run an hourly watchdog that contains public visibility when
  no trusted exact success receipt exists or the dataset head has drifted.
- [x] Keep licensed ontology, rare-burden, unrelated Space, and empty collection
  states unchanged and record why.
- [x] Phase Verification & Checkpoint: one eligible legacy dataset is public and
  anonymously recoverable; no other private state was broadened.

## Phase 2: Contract v4 and public dataset topology (AC-03, AC-04, AC-09)

- [x] Write failing JSON Schema and semantic tests for all mandatory v4
  authority, location, digest, visibility, verification, rights, collection,
  replica, schema-era, comparison, lineage, and cache fields. (`6055379`)
- [x] Confirm the intended failure before implementation. (`6055379`;
  missing module, then three trailing-newline identity regressions)
- [x] Commit immutable v4 schema, valid/invalid fixtures, documentation, and
  cross-repository conformance canaries.
  Schema, offline semantic validation and portable canary fixtures implemented
  in `6055379`; 54 focused tests pass with 100% semantic-module branch coverage.
  reimbursement-atlas PR #816 merged at
  `a93516ed416118bc51c1db2b71ab540fa4d0fe52`; its binding requires the GMA
  producer, immutable revision, and content digest. The current GMA contract,
  compatibility-canary, and consumer suites pass (99 tests). This verifies
  one pinned consumer and synthetic canaries; live receipt emission and
  production admission remain open as separate qualification gates.
  This independent Phase 2 contract slice does not close the remaining Phase 1
  complete-estate inventory tasks.
- [x] Approve the stable `edithatogo/australian-mbs-source-archive` name and
  implement its create-private, publish, and anonymous-verification transaction
  entirely in GitHub Actions. The exact revision is public, non-gated, and
  anonymously digest verified. (`4d1dae4`, run `33244323861`)
- [x] Create the exact approved PBS source dataset from GitHub Actions.
  Run `33290449753`, public revision `31ec854ef9fc82f30a0dbe743fdf50a2e5bd24a7`;
  issue #340 receipt `5466488482` verifies ZIP/XML digests and hosted cleanup.
  Anonymous metadata recheck on 2026-08-31 confirms public/non-gated identity.
- [ ] Create the Australian benefits medallion dataset from GitHub Actions
  once its non-empty, independently admitted producer manifest exists.
- [x] Require source-specific data cards, Croissant, citations, provenance,
  coverage, rights/permission, withdrawal/correction, and version histories.
  The offline MBS/PBS contract, valid/invalid fixtures, and intended-red receipt
  are implemented. PBS metadata was appended and anonymously verified at
  revision `48fd7345fb09277bb5b85644dba72804633a2abb` (run
  `36520821504`; issue #340 comment `5883538920`). MBS metadata was appended
  and anonymously verified at revision
  `243f9ff5498816af6e4d9ae4db60528728f01834` (run `36532129354`; issue #340
  comments `5885053897`, `5885054280`, and `5885067299`). The MBS document
  retains source release `75f9f20a36ddb829dfe0ca88660664570782be02`, with
  exact CAS parent `ba82cd1d0f9b0f28514df431b8da3a6c207d76fa`; its 2,900-byte
  object SHA-256 is
  `1067278e06e40edc15994dedc9789f5130aea4727c9dcf3be276f475743e896e`.
  The hosted verifier preserved and anonymously rehashed all 49 baseline
  objects; the archive remains public and non-gated. See
  `docs/qualification/source-metadata-append.md` for both hosted receipts.
- [ ] Phase Verification & Checkpoint: datasets exist publicly but contain only
  exact approved manifests; empty repositories are not claimed as data.

## Review Fixes: v4 federation foundation

- [x] Reject B0 projections, blank or padded mandatory text, null independent
  replica RPO/RTO, and case/whitespace aliases of the same recovery domain.
  (`7ac4ada`; nine intended regression failures before correction)
- [x] Requalify the corrected contract through focused tests and exact-head
  hosted checks; retain partial local full-suite evidence separately.
  (`0e2a818`, PR #369; reviewed `648d32b`, all 38 checks passed; 62 focused tests)

## Phase 3: Publish the donor and continuing raw corpus (AC-03, AC-06)

- [x] Write failing hosted-workflow tests for exact donor digests, duplicate or
  missing files, path traversal, private/gated output, local upload attempts,
  partial uploads, anonymous digest mismatch, and premature cleanup. The first
  slice covers exact payloads, Actions-only transport, public/non-gated state,
  anonymous digests, and privacy containment; archive hardening remains open.
- [x] Confirm the intended failure before implementation.
- [x] Implement hosted publication of the July 2025 MBS XML and July 2024 P7
  workbook as separate exact B2 objects with provenance, authorization, and
  manifest material. (`4d1dae4`, run `33244323861`)
- [ ] Publish continuing MBS/PBS exact source manifests only after acquisition,
  admission, authorization, and source-version gates pass.
  Exact August 2026 MBS release is now public at `75f9f20a36ddb829dfe0ca88660664570782be02`
  (run `33296983154`), alongside the previously verified April 2026 PBS archive.
  This does not authorize future unenumerated releases or complete v4 emission.
- [x] Retain the two donor Git ancestry bundles, source bytes, licences, and
  donor inventory; never replace the XML/XLSX raw objects with Parquet.
- [ ] Retain continuing archive/container bytes as well as member manifests;
  never replace
  an XML/ZIP/XLSX raw object with Parquet.
- [x] Remove the hosted temporary source-byte workspace only after token-free
  clean-room verification succeeds and its cleanup receipt is durable. (run
  `33244323861`)
- [x] Phase Verification & Checkpoint: every approved donor raw object and both
  complete histories are public, non-gated, and token-free digest verified;
  no durable workstation-only copy is required. (`4d1dae4`)

## Phase 4: Publish derived medallion products (AC-04, AC-06)

- [x] Implement an offline v4 referenced-receipt byte-closure checker. Validate
  the existing contract, enumerate every named receipt role, require exact
  caller-supplied bytes and SHA-256 agreement, and bound count and byte sizes.
  Reject missing/extra/conflicting references; allow one exact object to serve
  multiple explicit roles. Return immutable role/digest inventory only: this
  is neither independent authority nor admission, publication or qualification.
  Test hostile copied inputs, metadata-only output, role coverage and no I/O.
  Implemented `84c844a` (agent `294b506`): 22 new and 156 broader tests pass,
  full module coverage; duplicate JSON-key regression failed before repair.
  Root integrated all three evidence slices: 414 tests pass, 100% statement
  and branch coverage for the three affected modules before the review fix.
  Review correction `6bb351b` (agent `3e797a2`) adds structural bounds before
  schema uniqueness validation: 256 container entries/references, 8,192 nodes,
  depth 32. Four oversized/malformed-reference regressions failed before repair;
  210 integrated tests and 28 independent review tests pass, 99.08% closure
  coverage. PR #403 merged as `44a603d` after all 38 hosted checks passed;
  reviewed/merged trees match. Actual admission remains separately pending.
- [~] Add independently trusted typed admission adapters after byte closure;
  validate subject/layer/lineage and authorization rather than treating
  self-consistent or digest-matched receipts as authority. Existing public
  archives must not be retroactively labelled v4-admitted.
  Offline exact-profile adapter implemented with immutable admission records;
  actual producer trust profiles and live archive admission remain pending and
  require complete v4 evidence rather than retroactive relabelling.
  - [x] Preserve the complete contract authority, exact object byte count,
    source representation/era/cohort, and temporal identity in independently
    profiled admission records. Twenty-three focused admission tests pass with
    100% statement and branch coverage; all 380 federation tests and full local
    Test-Goblin pass on pinned uv 0.11.29. Synthetic fixture only. Independently
    configured production profiles and live archive admission remain pending;
    this change does not alter the publication/rights boundary. PR #830 merged
    as `f70b2419864ef2db1cc740006f9e3e4aa04a5675` on 2026-10-06 after all 39
    hosted checks passed, including Codecov; see the append-only merge receipt.

- [x] Write failing tests that map every produced Bronze/Silver/Gold/Platinum
  object to one public destination and reject mutable/unpinned references.
  (`620aaf7`; synthetic caller-owned denominator, 32 cases, all four layers.)
- [x] Confirm the intended failure before implementation. (`620aaf7`;
  test collection failed because the distribution module did not exist.)
- [~] Qualify offline distribution-inventory reconciliation and integrate the
  complete producer denominator. (`620aaf7`; 123 focused federation tests pass,
  new module 100% coverage; full harness and hosted qualification pending.
  Receipt admission and live producer integration remain open.)
  - [x] Strictly load the bounded synthetic-only producer inventory and
    reconcile every Bronze/Silver/Gold/Platinum row against a matching pinned
    v4 contract; reject a partial object or contract denominator. Local E2E
    uses no network or source bytes, and the inventory is explicitly
    non-publishable. Full hosted qualification and real producer integration
    remain open.
  - [x] Integrate actual synthetic Bronze B1 receipt metadata, Silver Parquet,
    Gold node/edge Parquet, and Platinum research-package bytes with the strict
    non-publishable producer inventory loader and v4 distribution reconciler.
    Every emitted object is matched to its immutable destination, path, digest,
    byte count, source/acquisition identity, layer, and Bronze stratum. PR #836
    merged as `08a08a0f8662fefe8cc473272f6cbe2e2252ba68` after all 38 hosted
    checks passed. This is synthetic qualification only; it does not publish,
    admit real data, or close the live producer integration gate.
  - [x] Read every exact reconciled synthetic B1, Silver, Gold, and Platinum
    object through the typed-admission federated reader; prove anonymous
    remote verification, exact offline cache replay, fail-closed cache
    eviction, and remote refetch preserve each object's digest and byte count.
    Keep B2 raw payloads in the separate source-archive denominator. Code
    `eceae48`; 136 affected federation/E2E tests and 31 governed E2E tests pass;
    routine and typing gates pass. Mock transport only; no live admission or
    publication. PR #840 merged as `71d567f6e4a0346702a38000e9381f96438c97c2`
    after all 37 hosted checks passed. See the append-only evidence entry.
  - [x] Add byte-closed synthetic receipt evidence and caller-owned exact
    admission profiles to the same actual-output journey before reader setup.
    The B1, Silver, Gold nodes/edges, and Platinum export are independently
    checked for contract digest, authority, path, object digest/size, source and
    acquisition, layer/cohort, and receipt roles. Changed contract bytes and a
    forged expected path are rejected. The resulting records drive the
    FederatedReader and PBS identity/Atlas path. No source coverage, rights
    clearance, live admission, or publication is established. PR #972 merged
    as `1b5c38ed00d549b2b994a9898b9868b2482f0575` from exact head
    `44c107bb707458d98d73a9f260fbb457b8328d81`; the merge tree matches the
    qualified head. All 28 distinct required contexts and Codecov patch passed.
- [x] Reject duplicate JSON member names consistently at v4 distribution,
  admission, reader, receipt-closure, and consumer boundaries. Three synthetic
  regressions failed before the shared strict parser; 436 affected federation
  and Platinum tests pass. The new parser has 100% statement and branch
  coverage; Ruff, `ty`, and BasedPyright pass. The full Test-Goblin profile
  reports 5,867 passed, 2 existing clean-clone reproducibility failures caused
  by local `uv 0.12.23` versus the CI-pinned `0.11.29`, 1 optional PyIceberg
  skip, and 96.80% coverage. No source bytes, network reads, admission, or
  publication were involved. This does not close distribution integration.
  See `quality/qualifications/federation-v4-strict-json-observation-20261006.json`.
- [ ] Publish source-faithful Parquet, typed tables, graph edge/node tables,
  products, coverage, lineage, and promotions with v4 identities.
- [x] Implement remote-first readers with bounded cache and offline behavior;
  verify local cache eviction cannot change content identity.
  The complete synthetic B1/Silver/Gold/Platinum journey verifies anonymous
  remote reads against exact digest and byte count, exact offline cache replay,
  fail-closed behavior after eviction without a request, and remote refetch with
  unchanged digest and byte count. The existing MBS and PBS synthetic fixtures
  were rerun locally (2 passed; one existing Starlette/httpx deprecation
  warning). The broader journey records 136 affected tests and 31 governed E2E
  tests passing; PR #840 merged at
  `71d567f6e4a0346702a38000e9381f96438c97c2` after all 37 hosted checks passed.
  No new sources, production source bytes, live admission, or publication were
  involved. See the append-only reconciliation evidence entry. Live producer
  admission and publication remain separate open tasks.
- [ ] Phase Verification & Checkpoint: exact remote revisions reproduce all
  products and local storage is demonstrably transient.

### M-108 live Australian product reconciliation (2026-10-05)

- [x] Inventory the anonymous public Australian dataset heads, accepted Bronze
  projection executions, and public MBS Silver v4 candidate. Bind current
  paths, byte counts, digests, source rights receipts, v4 identity/admission,
  data-card, and readback evidence in
  `docs/qualification/australian-m108-derived-products.md` and
  `quality/qualifications/australian-m108-derived-products-20261005.json`.
- [~] Keep M-108 blocked: Bronze parser acceptance is not typed federation-v4
  admission; the July 2025 MBS Silver v4 package remains candidate-only and
  lacks a product-specific card, output-specific v4 rights admission, and
  independent-replica evidence. Do not publish or relabel these products
  until their exact per-product gates are satisfied.
- [ ] Publish newly admitted products through their authorized protected-main
  workflow, anonymously restore and digest-check every object, and persist
  readback receipts before removing hosted temporary bytes.

### M-108 exact-current-head metadata refresh (2026-10-17)

- [x] Reconcile the current anonymous public heads and refresh the M-108
  product inventory. The current MBS archive has three distinct accepted
  August acquisition records for one source content ID; the third acquisition
  was missing from the 2026-10-05 inventory. Record the separate public MBS
  projection whose manifest has no admission state and whose prefix has no
  admission sidecar, without counting it as accepted. See
  `docs/qualification/australian-m108-derived-products-20261017.md` and
  `quality/qualifications/australian-m108-derived-products-20261017.json`.
- [~] Keep M-108 blocked: all four accepted Bronze projections and the public
  MBS Silver candidate still lack a complete output-specific rights and typed
  federation-v4 admission bundle, product-specific card, and independent
  replica evidence. The unadmitted MBS prefix also needs an explicit
  disposition. No publication, visibility change, or admission was performed.

### M-108 MBS archive head refresh after M-107 publication (2026-10-17)

- [x] Reconcile the MBS root manifest at the exact revision produced by hosted
  M-107 run `38993834387`. Anonymous manifest readback at revision
  `52ad5c31cfe101c487a4c7a9c382540642e6110a` (SHA-256
  `9f9dbe6f5ccf3a6119177bbcbb5d942ce9e9db5ea35d2142c7696a3139cab796`)
  contains 40 entries. Full comparison with prior revision
  `3d2d528439bddf6f42e8e700c88917f0960a9f38` finds 12 additions, no changed
  existing rows, and no removals: four monthly schedule XML payloads, two
  November 2025 Basic Service Description payloads, and their six B1 receipt
  sidecars. Per-object metadata and the prior observation are retained in
  `quality/qualifications/australian-m108-derived-products-20261017.json`;
  the hosted anonymous digest and cleanup receipt remains the raw-byte proof.
  No raw or Parquet payload was fetched for this refresh.
- [~] M-108 remains blocked. The additive Bronze archive change does not alter
  the four accepted Bronze product admissions or the MBS Silver candidate;
  output-specific derived rights, typed federation-v4 admission, product
  cards, independent replica evidence, and disposition of the unadmitted MBS
  projection remain unresolved.

### M-108 exact MBS archive refresh after collision-page append (2026-10-17)

- [x] Refresh only the MBS source archive's current metadata references in the
  2026-10-17 M-108 inventory after the final M-107 append. Current revision
  `da83cad9116e2f9a5b927be7b080e9a5e5ea6998` has a 212-object root manifest
  with SHA-256
  `68e6bb97ee43117b860ff1c57e625a00075c734e933d08b3cd67de673432d055`.
  Compared with the preserved prior current observation at `52ad5c31` (40
  objects), this adds 172 manifest entries without changing or removing prior
  entries. The MBS Silver candidate's nine-file tree remains visible in the
  exact current dataset tree metadata. The derivative publication revision,
  candidate manifest digest, output digests, admission, and rights findings
  are unchanged. No raw source or Parquet bytes were read.
- [~] M-108 remains blocked by output-specific derived rights, typed
  federation-v4 admission, product cards, independent replica evidence, and
  disposition of the unadmitted MBS projection.

## Review fixes: runtime reader

- [x] Admit the exact observed `us.aws.cdn.hf.co` delivery host, with signed
  redirect/no-auth/no-cookie canaries, hostile lookalike negatives and the
  same DNS-bound destination policy. `96fcb40` (agent original `4534d21`):
  two intended red regressions; 134 federation tests pass, reader coverage
  100%; 39 source-acquisition safety tests pass. PR #401 delivered at reviewed
  `f0799c4`, merged `2543720`, 38 successful checks and matching trees.
  This does not admit caller-supplied v4 receipts or publish derived data.

- [x] Reject writes through verified result streams without breaking seek/read
  or active-result lifetime. (`2787188`; intended writable-stream regression
  failed first, then 90 focused tests passed with reader 100% branch coverage.)
- [x] Qualify the corrected reader through exact-head hosted checks and retain
  local full-harness limitations separately. (`5d4f382`, PR #375; reviewed
  `96ac770`, all 38 checks passed; exact reviewed/merge trees match.)
- [x] Require installed date/date-time/URI validators and bind generated lock
  receipts to the optional-extra change. (`637ab07`; isolated missing-format
  observation and guard regression failed first; 91 reader/contract tests and
  39 receipt/matrix tests pass, reader 100% branch coverage.)
- [x] Wire exact-profile `AdmissionRecord` identities through the Platinum
  resolver and bounded reader; compare the complete authority, source, temporal
  and object identity before remote or cache I/O. The operator trust document
  now carries the record under configuration version 1.1. Synthetic regression
  rejects a digest-matched substituted path before any request. Focused reader,
  admission, resolver, API, configuration and medallion E2E tests pass (168);
  routine and strict production typing pass. A first combined Darwin
  Test-Goblin attempt encountered a native subprocess segmentation fault in
  the mutation lane; the ordinary product-performance test and isolated
  gremlin lane passed, then a clean full retry passed. It records 97.91% line /
  93.22% branch coverage, 1,885 killed / 364 survived / 5 suspicious / 2
  untested mutations, 324 gremlins passed with one warning, randomized suites
  184/184 each, package, regeneration, Scalene and security lanes passed.
  Linux remains authoritative for mutation. This connects the offline trust
  result to the consumer read boundary; configured production profiles, live
  archive admission and public product publication remain open. PR #832 merged
  as `ed38571146de342db5f243ea435e6b331ad57112` after all 39 hosted checks
  passed; the exact receipt is in the append-only evidence log.

- [x] Reject boolean and nonnumeric timeout budgets at reader construction.
  Failing-first cases reproduced acceptance of `True` and raw `TypeError` for
  string/`None` values; all invalid budgets now fail with the documented
  `ValueError`. The focused reader/admission/contract suites pass (129 tests).
  The pinned full Test-Goblin profile passes with 6,105 tests, one optional
  PyIceberg skip, 97.92% line coverage and 93.27% branch coverage; 1,960/2,338
  mutations killed (367 survived, 4 timed out, 5 suspicious, 2 untested), 353
  Gremlins passed, both randomized 184-test runs passed, and package/API/CLI,
  routine, typing, security, and regeneration checks passed. Darwin mutation is
  advisory; Linux hosted mutation remains authoritative. Synthetic contracts
  only; no source reads, admission, publication, licensing conclusion, or
  source-coverage claim. PR #939 merged as
  `6c785f6fed362d9f45a2de57a7b77aa071938206` from exact head
  `5f7617e6025cd04e720f3d1626736b6f3b9bc4a2` after all 39 hosted checks
  passed, including Codecov patch and Linux/macOS/Windows consumer lanes.
- [x] Reject integer timeout budgets too large for Python's finite-float check.
  The failing-first `10**1000` case reproduced raw `OverflowError`; it now
  follows the same typed `ValueError` path as other invalid budgets. Reader,
  admission and contract tests pass (130). The pinned full profile passes with
  6,106 tests, one optional PyIceberg skip, 97.92% line and 93.27% branch
  coverage; 1,960/2,338 mutations killed (367 survived, 4 timed out, 5
  suspicious, 2 untested), 353 Gremlins passed and both randomized 184-test
  runs passed. Package/API/CLI, typing, security and regeneration pass. Darwin
  mutation is advisory; Linux hosted mutation is authoritative. Synthetic
  contract only; no source bytes, admission, publication, rights conclusion or
  coverage claim. PR #941 merged as `b402191d55ea99bf51562d4a216e0c2053919268`
  from exact head `73e4f54931f01a167204fa399618ff05585ac978` after all 39
  hosted checks passed; the merge tree matches the qualified head.

### Source-metadata review fixes

- [x] Replace placeholder MBS/PBS payload, B1 receipt, retrieval, and Hub
  revision identities with the exact anonymously verified archive identities.
  (`54cea68`; both valid fixtures now describe the observed public revisions.)
- [x] Bind each permission reference and review date to its source-specific
  authorization evidence and reject jointly mutated revision aliases.
  (`54cea68`; 59 focused and 172 affected tests pass; no Hub mutation or new
  rights conclusion.) PR #427 merged as `9ea3b0d` from reviewed head
  `c4ef596` after all 38 hosted checks passed and all review threads resolved.

- [x] Close expired cache spools on open and occupancy inspection. (`9f2b929`;
  automated P2 review; regression failed first, then 91 tests and 100% coverage.)
- [x] Declare format plugins in the CI test group as well as the optional runtime
  extra. (`66561b2`; exact unit-job failure reproduced in isolated test group;
  corrected locked isolated reader/contract/receipt/matrix suite: 130 passed.)

## Phase 5: Collections, estate registry, and recovery (AC-05, AC-07)

- [x] Restore AC-05 public discovery above the one-page limit. Follow bounded
  Hub pagination for datasets and collections, retain duplicate, access and
  two-scan checks, then compare the live public IDs against a pinned registry.
  Two stable scans found 108 public datasets and 18 mixed collections.
  The pinned registry lacked 31 public IDs. Reconciliation preserves model,
  Space and nested collection membership without treating them as datasets.
  This restores the inventory reader only. The shared Unity Catalog pilot in
  repository-standards consumes public metadata. Publication and Australian
  data admission retain their separate gates.

- [x] Recheck the missing public IDs after [Hub PR #2](https://huggingface.co/datasets/edithatogo/dataset-estate-registry/discussions/2).
  On 27 December 2026 the [merged registry](https://huggingface.co/datasets/edithatogo/dataset-estate-registry/commit/15be17e7d05ef184cc0b2078bfae29dbdca3f8f6)
  matched all 108 public IDs, up from 77. Two anonymous scans agreed on
  105 open and three gated listings. No public entries were missing,
  unmatched or mislabelled. Metadata for all 18 public collections was
  unchanged. The [audit receipt](evidence.jsonl) covers public registry
  identity and access only. Collection notes, rights, admission and
  recovery retain their own checks.

### Distribution review correction

- [x] Preserve Bronze stratum in the producer-to-contract identity comparison.
  (`ac31ecb`; P1 regression accepted substituted B1/B2 before correction;
  124 focused federation tests passed, new module 100% branch coverage.)
- [x] Requalify the corrected distribution inventory through exact-head hosted
  checks. PR #377 merged as `eaac37c` after all 38 checks passed on `63afa0b`.
  Prior local full run: 3052 passed, 3 failed, 1 skipped, 96.60%; two
  pinned Python mismatch failures and a product-runner failure whose isolated
  rerun passed. No full exact-corrected-head pass is claimed.

### Discovery and recovery

- [x] Write failing reconciliation tests for collection visibility, item
  membership, notes, revisions, estate-registry identity, and stale entries.
  (`1aefa79`; 24 synthetic offline cases bind a complete caller-owned scoped
  denominator without reading or mutating Hub state.)
- [x] Confirm the intended failure before implementation. (`1aefa79`;
  collection failed with `ModuleNotFoundError` before the pure reconciler was
  added.)
- [x] Implement pure collection/registry reconciliation with exact public
  visibility, immutable dataset revisions, notes, member bijections, registry
  identity, cross-membership, and stale-entry rejection. (`1aefa79`; 215
  affected federation/estate tests pass; Ruff and BasedPyright pass.) This is
  metadata consistency only, not live observation, publication, admission,
  rights authority, or a collection mutation.

### Collection reconciliation review fixes

- [x] Bound caller-supplied collection counts, member counts, and public text
  before denominator reconciliation. (`fc449e5`; one structural hostile-input
  regression, 25 focused tests pass.)
- [x] Apply repository formatting after the exact hosted routine lane identified
  the two unformatted collection files. (`737e93f`; format check and 25 focused
  tests pass; no quality gate or behavior changed.)
- [x] Require every collection member to declare the `dataset` resource type;
  reject model/Space aliases that reuse the same owner/name identity. (`8015cd4`;
  hosted P2 review correction.)
- [x] Bound estate-registry entries and each entry's collection-membership tuple
  before dictionary/set allocation or iteration. (`8015cd4`; hosted P2 review
  correction; 26 focused and 141 affected tests pass.)

- [x] Reobserve live collections and the owner dataset estate on 2026-09-30.
  `Policy AUS` remains private and empty. The public HEOR collection has four
  dataset members, including the MBS/PBS source archives, reimbursement-atlas,
  and a separate New Zealand health-funding dataset. The authenticated owner
  snapshot contains 81 datasets; the public registry contains 52 entries and
  omits 26 current public and 3 current private datasets. See the Australian
  M-112 scope assessment and owner snapshot in the dependent track receipts.
- [x] Refresh the public registry comparison through anonymous stable Hub API
  scans on 2026-10-01. The live public denominator is 76 datasets and eight
  collections. The pinned public catalog has 52 rows (47 public, three gated,
  two private); 26 live public datasets are absent, two catalog access states
  conflict with live visibility/gating, and one public catalog row has no
  matching live public dataset. The unmatched row is preserved for owner review;
  private registry identities are excluded from this observation. Conservative
  placeholder entries for the 26 missing public datasets record unknown family,
  role, source and rights rather than inventing claims; all 26 validate against
  the schema pinned to the observed registry revision. This is preparation only;
  catalog publication and collection mutation remain behind explicit approval.
  See `quality/qualifications/hf-public-registry-gap-20261001.json` and
  `scripts/qualify_hf_public_registry_gap.py`.
- [x] Verify the public metadata reader rejects redirects away from the
  official HTTPS Hub host and responses larger than its 8 MiB bound. Both
  focused regressions pass; BasedPyright, Ruff, and the 61-test affected set
  pass locally. Test-only PR #679 passed all 37 protected checks and merged at
  `9647d2878e0c5ebe101bb01437209e40eaea3080`; the publisher workflow's
  publish step was skipped. No Hub state or source payload was changed.
- [x] Reconcile the post-merge evidence for PR #678 and PR #679 on main.
  PR #680 merged as `3044a3340179820055e279ab58eaa5e87507ee91` after all 37
  hosted checks passed; its exact-head changes record the two prior merge
  receipts and their passing check totals. The PR was documentation/evidence
  only; no Hub state or source payload changed. This entry records PR #680's
  own exact merge receipt.
- [x] Apply the approved public registry and HEOR source-note changes, then
  verify the complete public state anonymously. The maintainer approved the
  exact 146-character Policy AUS description and full caveat in all five
  member notes on 2026-10-01. After PR #691 merged as
  `aaa181938f8cf7b4f9ef790fc93ac86b41988e1a`, hosted run
  `36816927372` applied the registry and collection metadata and produced a
  receipt. PR #692 (`1b64c9bb`) corrected the independent scanner to dereference
  each public collection's canonical detail endpoint because the owner-list
  endpoint embedded a stale four-member preview. A stable anonymous double
  scan from the merged scanner confirms 76 public datasets, 9 public
  collections, all five approved Policy AUS members/notes, and all six HEOR
  members with the five approved notes and the pre-existing NZ member
  preserved. The owner-list and detail-endpoint collection digests differ
  because they represent the stale preview and complete current detail
  respectively; the direct detail readback matches the approved target.
  Durable hosted receipt and full anonymous readback are preserved in
  `quality/qualifications/hf-public-metadata-publication-receipt-20261001.json`
  and `quality/qualifications/hf-public-metadata-readback-20261001.json`.
  No source payload bytes or values were read; no rights conclusion, v4
  admission, or federation acceptance is claimed. See the append-only evidence
  record for exact digests and run/commit identities.
- [x] Reconcile candidate raw paths against pinned public manifests using
  metadata only. All 1,736 Australian MBS/PBS candidate paths map to pinned
  manifests or the exact August 2026 MBS hosted receipt; 1,735 appear in root
  manifests, and available tree SHA-256 values match manifest digests. The MBS
  root manifest omitted the August XML at the time of this inventory;
  exact-revision metadata readback confirms
  its two unreviewed B1 records are distinct append-only events for the same
  raw source identity. Their different source-Parquet digests still require
  separate lineage. The approved candidate denominator does not resolve
  per-object source rights, root-manifest completeness, or v4 admission. See the dependent
  track's `quality/qualifications/australian-m112-manifest-join-audit-20260930.json`.
- [x] Reconcile the later exact-main MBS root-manifest append against the
  anonymous public state. After PR #1067 merged at
  `320112b821e861c19f4065f550273119ac219831` with all 39 required checks
  passing, hosted run `38939963456` appended the existing content-addressed
  August XML identity and anonymously verified public revision
  `3d2d528439bddf6f42e8e700c88917f0960a9f38`. The pinned parent manifest had
  27 rows; the new manifest has 28, with only the approved path added, no rows
  removed or existing rows changed, and the historical alias retained. Both
  paths bind SHA-256
  `c5c04792cbdc7017589b4453aa4506f26b6cfcbfeaee3b0d6c866a8050b06565` and
  8,293,331 bytes. This is a metadata-only reconciliation: no source payload
  bytes were read or uploaded, and rights, admission, and the approved
  denominator did not change. Durable receipt:
  https://github.com/edithatogo/global-medicines-atlas/issues/340#issuecomment-6221047682 .
  It closes the root-manifest path omission only; M-112 rights, lineage,
  admission, full-denominator, and consumer-canary gates remain open.
- [x] Join the MBS/PBS source and utilisation receipt metadata to pinned raw
  paths and existing authorization scopes. All 20 utilisation sidecars match
  path/source/category/digest/size and remain within recorded authorization
  bounds; all eight MBS source candidates map to exact receipt/authorization/
  hosted-publication identities. The PBS archive receipt agrees with its
  manifest; Decision 0009 and issue #340 establish maintainer authorization and
  historic anonymous verification for the same digest. Upstream terms remain
  unresolved in the older source-rights ledger, and no v4 admission follows.
  See `quality/qualifications/australian-m112-receipt-sidecar-join-audit-20260930.json`
  and `quality/qualifications/australian-m112-source-archive-receipt-join-audit-20260930.json`.
- [ ] Configure an approved independent public recovery target, checksum
  inventory, RPO/RTO, and clean-room restore rehearsal; do not mislabel an HF
  duplicate as independent.
- [ ] Phase Verification & Checkpoint: collections are accurate discovery views
  and both primary and independent restore evidence are observable.

## Phase 6: Integrated qualification (AC-09)

- [x] Separate successful upload from verified public availability. The
  publication receipt records `uploaded` after gated transport and permits
  `public` only after anonymous readback confirms every planned file's exact
  path, SHA-256 digest, and byte count. Preparation and upload reject unbound
  files; Hugging Face reads are credential-free, host-pinned, bounded, and
  accept signed query strings only on allow-listed delivery redirects. The
  archive workflow retains the post-upload receipt separately. The focused
  publication/archive suite passes (117), routine and static checks pass, and
  PR #1030 merged with all 29 required checks passing and 100% Codecov diff
  coverage. The final full Test-Goblin run completed successfully on macOS with
  97.93% line and 93.36% branch coverage. Two earlier standalone browser tests
  had intermittent `browser.close()` timeouts; the final full run and hosted
  cross-platform E2E lane passed. No live upload or public data change was
  performed; external publication remains subject to its explicit maintainer
  gate.

- [x] Prepare and execute append-only donor-history preservation as a
  separate public archive transaction: exact heads, CAS, unchanged previous
  sibling objects, baseline/delta reconstruction, clean restoration, and
  durable anonymous verification before cleanup. GitHub Actions run
  [34005721959](https://github.com/edithatogo/global-medicines-atlas/actions/runs/34005721959)
  succeeded for the exact approved graph and scraper heads. The durable issue
  [#340 receipt](https://github.com/edithatogo/global-medicines-atlas/issues/340#issuecomment-5556271994)
  records public revision `97038008d17a48f620302f04fe6a3156fb8d5d57`, preserves
  the 26-object baseline, verifies both appended histories, and records clean
  restoration of both exact heads. Receipt SHA-256:
  `835e2532ae88bb38b13a78f54f00f526906c5eaf7071411ec3d92b903b754df0`.
  This reconciles the already completed, specifically authorized transaction;
  it does not authorize another publication, confer source admission or
  rights clearance, or change the separate publication gate for future data.

- [ ] Run focused tests, schema validation, Ruff, `ty`, BasedPyright, security,
  provenance, rights, deterministic regeneration, and full Test-Goblin where
  supported.
- [ ] Run Conductor review, repair findings, open scoped pull requests, wait for
  hosted checks and publication workflows, merge, and reconcile exact receipts.

## Raw B2 field-lineage contract gap (2026-10-18)

- [x] Add an immutable federation v4.1 schema that records field-lineage
  applicability explicitly. Raw Bronze B2 objects may carry a null v2
  field-lineage receipt only with `not_applicable_raw_b2`; all other layers and
  representations still require a receipt. Keep the v4.0 schema and digest
  unchanged. Bind the new pin through semantic validation, typed admission,
  receipt closure, the anonymous reader, consumer binding, distribution
  reconciliation, and the MBS profile.
- [ ] M-112 remains unaccepted. This change removes a contract-level blocker
  for raw B2 identity only; it does not supply source rights, object receipts,
  v1/v3 receipts, full-denominator admission, independent recovery, or consumer
  canaries. The approved 1,759-path denominator and all source-specific gates
  remain in force.
- [x] Complete Conductor review and exact-head hosted checks before merging.
  PR #1142 merged as `fa2091d`; all 39 required check rows passed on
  `47042af`, and the merge tree matches the tested head tree
  (`c4832b6fe8cb07724c9c17e26da874303e934992`).

## M-112 August alias anonymous digest readback (2026-10-18)

- [x] Stream the approved August MBS alias from its exact immutable public
  revision without credentials or local retention. The 8,293,331-byte
  response returned HTTP 200 and SHA-256
  `c5c04792cbdc7017589b4453aa4506f26b6cfcbfeaee3b0d6c866a8050b06565`,
  matching the existing source receipt and content-addressed object. No source
  values were inspected.
- [x] Bind the path-specific readback in
  `quality/qualifications/australian-m112-august-alias-anonymous-readback-20261018.json`
  and the reproducible 1,759-path crosswalk. Anonymous digest readbacks rise
  from 28 to 29; the denominator remains 1,759, both August paths remain
  deferred, complete raw B1/B2 lineage remains one path, and v4 admissions and
  consumer canaries were zero at this 2026-10-18 checkpoint. The current
  2026-10-21 readback below records seven admissions and seven canaries. The
  alias's B1/B2 lifecycle gap is unchanged.
- [x] Verify the focused crosswalk tests (6 passed), broader M-112/rights
  tests (78 passed), routine profile, Ruff, `ty`, and BasedPyright. The full
  Test-Goblin run's pytest stage passed (6,682 passed, 3 skipped; 96.89%
  coverage); Gremlins recorded one unrelated PERF-QUERY failure at 266.068 ms
  against 250 ms in `test_direct_runner_cli_from_repository_root`. Its isolated
  serialized rerun passed (1 test, 7.52 s). Preserve the full-profile result
  as failed; do not infer a full pass from the isolated timing rerun.
- [x] Conductor review found no findings: the alias readback is pinned to the
  exact dataset revision/path, the digest and byte count bind to the approved
  source receipt, the report preserves deferral, and the negative revision
  test verifies fail-closed behavior.
- [~] Open a scoped PR and reconcile hosted exact-head checks before merging
  this crosswalk update. M-112 remains unaccepted until per-object lineage,
  v4 admission, recovery, and consumer-canary gates pass.

## M-112 August alias shared raw B1/B2 identity (2026-10-18)

- [x] Reconcile the alias path against the canonical August raw object using the
  exact pinned Git blob identity, byte count, SHA-256, source receipt, landed to
  accepted B1 lifecycle, immutable B2 reference, and the alias's own anonymous
  digest receipt. Keep historical producer-archive records intact; their
  separate projection lineage remains unqualified.
- [x] Refresh the path ledger: both August raw paths now bind to one qualified
  raw B1/B2 payload identity. The approved denominator remains 1,759; all
  1,759 paths remain deferred; v4 admissions and consumer canaries were zero
  at this 2026-10-18 checkpoint. See the current 2026-10-21 readback below.
- [x] Verify focused tests (7 passed), broader M-112/rights tests (79 passed),
  routine Test-Goblin, Ruff, `ty`, BasedPyright, context/ecosystem checks, and
  `git diff --check`. The previously recorded full profile remains failed for
  its isolated performance-threshold finding; it was not repeated.
- [~] Reconcile hosted exact-head checks on PR #1144 before merging. This
  identity join does not resolve projection lineage or admit either path.

## M-112 frozen inventory B1/B2 lineage completion (2026-10-19)

- [x] Reconcile all 1,759 frozen object identities against exact B1/B2 and
  projection evidence without changing the denominator or adding sources:
  1,736 raw paths and 23 projection paths now have complete recorded lineage.
  The 12 reimbursement-atlas producer projections were checked against pinned
  dataset and producer revisions; the remaining PBS Parquet projection was
  bound to its existing admitted raw archive and receipt.
- [x] Record the existing July 2026 CMS HCPCS source-version readback as
  reference-only B1/B2 evidence. Its 2,499,217-byte digest matches the pinned
  source version; payload bytes were not retained and payload values were not
  inspected. Rights remain unknown and reviewer state remains unreviewed.
- [x] Preserve the 1,759-object deferral, zero v4 admissions, zero consumer
  canaries, and existing rights conclusions at this 2026-10-19 checkpoint.
  The current 2026-10-21 readback below records seven admissions and seven
  canaries. Exact raw digest/path joins rise to 118, with one same-content alias
  counted separately (119 path identities).
- [x] Verify 5 focused tests, the routine Test-Goblin profile, Ruff, `ty`, and
  BasedPyright. Full inventory report and the appended source receipt bindings
  pass local readback checks.
- [x] Complete exact-head hosted checks, merge PR #1182, and verify the merged
  qualification on `main` at `7f40710996fa36495377b0fdf8c5ca3c82fb99af`.
  This lineage checkpoint does not complete
  rights/release evidence, v4 admission, graph screening/calibration, recovery,
  or consumer canaries; M-112 remains unaccepted until those gates pass.

## M-112 July group CSV consumer canary (2026-10-20)

- [x] Attempt the bounded exact-main consumer workflow for the already-admitted
  `raw/mbs/utilisation/group/mbs-group-2016-july.csv` contract on main commit
  `537ec7aee25f2677a30d5f72bfb473445ba6fd43` (run
  [39371086605](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39371086605)).
  The workflow stopped before the reader because `--check` rebuilt mutable
  candidate-role URLs and rejected the exact immutable contract digest.
- [x] Correct the check path to validate the persisted canonical contract,
  bind its exact target identity, and compare receipt-role digests against the
  qualified local evidence. Keep the already-admitted contract bytes and digest
  unchanged. Validate the precise Q1 replay idempotency false positive without
  weakening full-history secret scanning.
- [x] Run affected M-112 tests (44 passed), Gitleaks allowlist tests (4 passed),
  local full-history Gitleaks scan (0 findings across 7 PR commits), Ruff,
  formatting, exact contract validation, and local receipt closure (12 roles,
  10 unique verified receipts; original contract digest unchanged).
- [x] Merge the scoped correction as PR #1232 at `4255ae0d187413d24a9055f33bd13f08b73e396e`
  after all 39 exact-head checks passed, then rerun the group CSV canary on that
  exact `main` head. Run [39375423835](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39375423835)
  passed through the production `FederatedReader`; its remote and streamed
  digests matched, the cache was empty after close, and the original contract
  digest remained `d1924c8c21a52baff437dcf0ec55e7abffe599bf091bdaea082bc020c203aab7`.
- [x] Qualify the separate Q1 March demographics contract on the same exact
  main head. Its 12 roles and 10 unique receipts passed local closure; hosted
  run [39375704078](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39375704078)
  admitted and canaried contract digest
  `3f4794f92a33b9e77950b2c864c7f4ae8a331a43b80297a15e73f1967814f6ce` with a
  remote digest and consumer-stream match and zero retained cache bytes.
- [x] Record the two exact metadata-only workflow receipts and refresh the
  role qualification: 5 unique v4 admissions and 5 unique consumer canaries
  across the approved 1,759 paths. The denominator is unchanged; 1,754 paths
  remain unadmitted. The wider M-112 gate remains open for source-specific
  schema, semantic, publication, recovery and consumer requirements.
- [x] Verify the refreshed role qualification in check mode, then run the
  affected admission/role tests (27 passed), Ruff checks, formatting, and
  `git diff --check`.
- [x] Correct the dependent current-rights reconciliation for the fifth exact
  v4 admission/canary and the 1,754 remaining paths. The affected suite passed
  37 tests; two copied-checkout tests hit the 30-second filesystem timeout
  during the suite and each passed in isolated reruns (one with a 90-second
  timeout). Ruff, format, qualification check, and `git diff --check` passed;
  exact-head hosted checks are pending on PR #1235.

## M-112 Q2 May replay and v4 admission (2026-10-20)

- [x] Run the exact-object hosted v3 replay for the Q2 May demographics CSV.
  Run [39414292406](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39414292406)
  on `295160bab1e694f9a01a70e0befc5f7e5bf660de` verified the pinned digest,
  read no source rows, and removed temporary payload bytes. Its plan and
  execution receipt are recorded under `quality/qualifications/`.
- [x] Reconcile the replay receipt against the frozen identity and regenerate
  the v4 role qualification. The candidate role set now has six v3 replay/cache
  receipts; the admitted count remains five and the approved 1,759-path
  denominator is unchanged.
- [x] Bind the complete exact Q2 May role closure into a live v4.1 contract
  and verify admission using the pinned trusted profile. Contract digest
  `cd7ccdce266d1d42fa658abe4b097c207627d80943b01c198f7d844c16241152`
  closes 12 roles with 10 verified receipts; source-native schema stays
  explicitly unqualified. The admission is now backed by an exact hosted
  consumer canary; the native source layout remains unqualified.
- [x] Run the bounded hosted consumer canary against exact `main` commit
  `516d56e8fd5274b37d65a2192257a41e7cb8cb94`. Workflow run
  [39419974066](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39419974066)
  passed: the FederatedReader streamed and remotely verified the exact digest,
  retained no source rows or bytes, and held zero cache bytes after close.
- [x] Refresh the Q2 admission receipt, role qualification, and current-rights
  reconciliation from the hosted canary readback. Current M-112 totals are six
  unique v4 admissions and six canaries out of the unchanged 1,759-path
  denominator; 1,753 remain unadmitted.
- [x] Bind the Q2 admission/canary receipt digest, exact hosted run and main
  commit, contract/object identity, consumer digest results, and no-retention
  boundaries into the current-rights reconciliation. A fail-closed regression
  now rejects a missing or malformed Q2 consumer-canary record.
- [x] Refresh the rights reconciliation on the latest main after PR #1236.
  The Q2 receipt remains explicitly bound; six admissions and six canaries are
  reconciled, with 1,753 paths deferred. The broader rights report records
  authorized payload screening separately from the Q2 canary, which interpreted
  no source rows and retained no payload or reader cache.
- [x] Refresh the dependent M-112 rights release preflight as snapshot #13,
  binding the current 6/6 admission/canary totals and exact Q2 receipt while
  preserving snapshot #12 and its 6/5 state as historical evidence.
- [x] Reconcile the consumer role against the six exact admitted-object
  canary receipts. The role qualification now reports six canaries for six
  current admissions instead of a stale zero; release preflight snapshot #14
  binds the refreshed qualification and preserves snapshot #13. The bounded
  checks used the FederatedReader and verified both digests plus zero cache
  bytes after close.
- [x] Verify a metadata-only v3 replay for the exact Q3 July HR workbook.
  Hosted run [39431880718](https://github.com/edithatogo/global-medicines-atlas/actions/runs/39431880718)
  matched the 7,316,301-byte pinned identity, read no source values, and
  removed temporary source bytes. The replay is candidate evidence only;
  admission and canary counts remain six pending a complete v4 contract.
- [x] Resolve the exact-history scanner finding for that replay. The redacted
  report showed the planner-derived `idempotency_key` in its plan and receipt.
  A first allowlist entry had a two-character mismatch; the corrected value is
  now read directly from the replay plan in the regression test, and only that
  exact field/value is covered.
- [x] Add Q2 May's exact frozen identity to the bounded v4 contract builder
  and hosted consumer-canary input. The two missing-target regressions failed
  first; the affected admission, role, and rights reconciliation tests then
  passed (40 passed), with Ruff, formatting, actionlint, ty, role-qualification
  check, and `git diff --check` passing.

## M-112 current qualification readback (2026-10-21)

The latest bound preflight records 1,759/1,759 frozen objects with resolved
rights, seven exact v4 admissions and seven admitted-object canaries, and 1,752
deferred objects. The previous six-admission/six-canary checkpoint in this plan
is historical and superseded by preflight snapshot 20261021-7. This is not full
federation acceptance: source-native layout, complete per-object roles, recovery,
and product consumer qualification remain separate gates. No public dataset
mutation or external publication was performed. Current evidence:
`quality/qualifications/australian-m112-rights-release-preflight-20261021-11.json`,
`quality/qualifications/australian-m112-current-rights-reconciliation-20261021.json`,
`quality/qualifications/australian-m112-v4-contract-role-evidence-qualification-20261020.json` (the role report bound by this preflight),
the later candidate-role refresh
`quality/qualifications/australian-m112-v4-contract-role-evidence-qualification-20261021.json`,
and the reviewed MBS lineage overlay. The later role refresh preserves the same
7/7 counts and 1,752 deferrals without changing the preflight admission or
canary evidence. That overlay closes the July 2025 XML and
legacy P7 B1/B2 joins and reports 22 complete raw lineages; it does not change
the 1,759 denominator or imply broader federation acceptance.

## 2026-10-23 primary recovery identity reconciliation

- [x] Reconcile each of the eight current M-112 v4 admissions to its exact
  contract-pinned clean-room anonymous restore receipt and current immutable
  HF manifest identity. The live pinned 28-file manifest digest matches all
  eight object paths, byte counts, and SHA-256 values; the hosted restore
  receipt body digest and successful workflow run were independently read
  back. See
  `quality/qualifications/australian-m112-primary-recovery-readback-20261023.json`.
- [x] Keep this evidence classified as primary-only recovery: the same HF
  administrative domain is used, `independent=false`, region is unverified,
  and RPO/RTO are null. The 1,759 denominator, 8 admissions, 8 reader canaries,
  and 1,751 deferrals are unchanged.
- [x] Reconcile the complete 28-file public-primary checksum inventory and
  existing clean-room restore at the pinned M-112 revision, plus the six
  July 2025 Silver outputs at their separately pinned revision. Both inventories
  bind path, SHA-256, bytes, and Hub blob identity; the source inventory also
  binds the eight admitted-object contracts. Hosted runs `36333396964` and
  `40469072111` provide the existing primary restores. See
  `quality/qualifications/australian-m112-recovery-readiness-20261027/`.
- [ ] Configure and rehearse an approved geographically and administratively
  independent recovery target with target-specific checksum verification and
  qualified RPO/RTO. Blocked: no approved target or authority is represented
  in checked repository configuration or retained receipts. Do not treat the
  same-account HF copy as independent.

## System completion execution focus (2026-10-25)

Select the next task through the [system completion charter](../../system-completion.md)
and [validated scheduling plan](../../system-completion.json). Name its shared
capability or gate, concrete failure, bounded frozen-inventory scope, expected
proof, and targeted validation. Advance the system lanes when prerequisites
permit; perform dataset semantics or coverage work only when needed for a
named gate. Preserve unresolved fields and all mandatory eligible-object
identity, lineage, rights, admission, recovery, and consumer evidence. Broader
coverage, new sources/terminology, and optional experiments remain deferred.
This scheduling direction changes no acceptance criterion, current M-105/M-107
disposition, or conditional release approval; current states come from the
authoritative contract, reconciliation, and bound receipts.

### Shared admitted delivery: existing July 2025 MBS Silver cohort (2026-10-25)

The selected system task traces the six already published July 2025 MBS v3
Silver Parquet outputs through producer roles, v4 admission, and the remote
reader, then exercises the actual API, CLI, and Atlas against the same admitted
revision. It adds no source and keeps the M-112 frozen inventory unchanged.

- [x] Implement a bounded, aggregate-only hosted qualifier for exact source
  identity, six published object identities, source replay/value parity,
  deterministic replay, primary restoration, and explicit memory-cache
  eviction. Require exact main commit identity and anonymous guarded reads.
  Local focused tests cover success and fail-closed replay mismatch; live roles
  are not claimed until the manual hosted workflow succeeds.
- [x] Implement an independently profiled typed admission adapter and bounded
  API/CLI/Atlas/JSONL delivery canary. Local evidence uses synthetic fixtures
  and does not admit or publish the real cohort.
- [x] Run and retain the exact hosted role receipts for the six objects; bind
  them to immutable commits and check each receipt against the applicable
  schemas and existing semantic, lineage, rights, and publication evidence.
  PR #1346 merged as `8558ba0ee07c459f41030ee254d068e0b77b062b`; hosted role
  qualification run `40176576600` passed for all six published objects. The
  seven aggregate-only reports and byte-digest manifest are retained under
  `quality/qualifications/australian-mbs-silver-delivery-role-qualification-20261025-40176576600/`.
  v1/v2/v3 schemas, role semantics, and all four pinned input document digests
  validate. This qualification performed no v4 admission, consumer canary, or
  publication.
- [x] Configure six exact v4.1 product profiles from the pinned role, source,
  semantic, lineage, rights, and publication evidence; close all required
  receipt bytes; qualify each exact revision and digest through the remote
  reader; retain primary-only recovery as such. Hosted run `40469072111` passed
  against exact main commit `c6ee1e35d77f3f28ed9b3056804e7e83557de391`.
  All six products carry 11 receipt roles and match the retained role
  qualification on path, digest, byte count, and row count. The report and its
  GitHub artifact digest are retained under
  `quality/qualifications/australian-mbs-silver-v4-admission-remote-read-20261027-40469072111/`.
  Primary restore evidence remains primary-only; independent recovery is not
  claimed.
- [x] Run six bounded API, CLI, Atlas, and deterministic-export canaries over
  the admitted MBS service-benefit resources. Hosted run `40469072111` passed
  six requests per surface through API, CLI JSON, CLI JSONL, and Atlas, with two
  rows per request. The aggregate report contains no source values. Browser
  qualification and source completeness remain unestablished.

This completes the bounded six-table candidate delivery qualification. It does
not change M-112 federation acceptance, source membership, public objects, or
release authority, and it does not by itself complete Stable v1 release
qualification.

### Phase 4 eligible-output reconciliation (2026-10-27)

The existing July 2025 MBS Silver six-table delivery is complete. Reconcile
other currently recorded derived-output candidates against the same identity,
lineage, rights, qualification, admission, and delivery gates before extending
the cohort. The bounded reconciliation is retained in
`quality/qualifications/phase4-mandatory-output-delivery-reconciliation-20261027.json`;
the 2026-10-28 successor incorporates the later exact workbook header-semantic
receipt without changing admission or publication status:
`quality/qualifications/phase4-mandatory-output-delivery-reconciliation-20261028.json`.

- [x] Confirm the six July 2025 MBS Silver tables have exact hosted admission,
  remote-read, and API/CLI/Atlas/export receipts. No public release or new
  publication was performed.
- [x] Reconcile the other recorded output candidates against existing exact
  identity, lineage, rights, semantics, and qualification evidence without
  changing the frozen inventory or adding sources.
- [ ] Qualify the 91 historical workbook Parquet outputs. The cohort receipt
  covers all 91 candidate identities and the exact-output rights attestation
  is recorded. Bounded label meanings are qualified for eight supported header
  roles across 91 verified profiles (728 bindings); the separate header
  adjudication does not interpret underlying values. Date/period basis,
  currency/benefit basis, and historical-to-current era rules remain
  unqualified. The exact field-state receipt leaves 310,176,929 non-header
  cells `native_unresolved`, excludes legacy P7, and records zero formula and
  source-error cells for this cohort. Keep these outputs candidate-only until
  remaining supported value meanings and exact v4 role evidence are qualified.
- [x] Reconcile the 91-workbook Phase 4 blocker to the exact existing header
  evidence: 91 verified profiles and 728 bounded header-role meanings are
  qualified; 310,176,929 non-header values remain unresolved; no formula or
  source-error cells were observed. Refresh the candidate report and
  append-only evidence without changing the object denominator, adding sources,
  or promoting any output.
- [ ] Admit and deliver the PBS native Silver candidate. Its exact derived
  output rights attestation and bounded field-state receipt are recorded, but
  the field-state report is candidate-only, domain semantics are incomplete,
  and independent pipeline builds have not passed. Preserve current-status,
  payable-benefit, patient-cost, clinical, and cross-era uncertainty.
- [ ] Close the separate four-object August 2026 MBS Bronze M-108 obligation.
  Exact identities, lineage, and the bounded public-release rights attestation
  are recorded, but these objects are outside the frozen M-112 inventory and
  still lack product-specific v4 admission/card and independent-replica
  evidence; resolve the unadmitted MBS prefix under M-108 as well.
- [x] Confirm the historical 1993–2015 and July 2016 group inputs already have
  admitted-object canary receipts. They are raw B2 deliveries, not additional
  derived Silver outputs; this reconciliation did not rerun them.

No additional derived output cleared every gate in this reconciliation. The
three object-scoped blockers are recorded; the generic Phase 4 publication and
integrated verification tasks above remain open. CMS HCPCS remains outside the
M-112 inventory and its current record does not authorize processing or v4
admission. No publication, promotion, or public release occurred.

## Receipt transport and outbound-message remediation (2026-10-28)

- [x] Remove active issue-comment writes from hosted publication and metadata
  receipt paths. Preserve exact metadata receipts in 90-day run artifacts,
  retain read-only recovery for historical comment IDs, and authenticate new
  artifact recovery against the exact main-branch workflow run. Extend the
  workflow/script guard and focused transaction tests.
- [ ] Qualify artifact upload and artifact-based recovery in an authorized
  exact-main hosted transaction. Run artifacts are temporary evidence and do
  not replace repository-versioned qualification receipts or any required
  admission, rights, recovery, or consumer evidence.
- [x] Review the local receipt-transport implementation after focused
  verification; no code findings remain. Implementation commit: `507ec28e`.

The local change sends no messages and performs no dataset publication or
append. The Stable v1 Australian federation gate remains blocked.

## M-108 August out-of-inventory scope reconciliation (2026-10-28)

- [x] Correct the 2026-10-28 Phase 4 reconciliation, which had mislabeled the
  in-inventory `6bc9`/`99fada` objects as the separate M-108 out-of-inventory
  set. The successor binds the exact `d781`/`f9f9` paths, digests, byte counts,
  scope exception, and four-object rights attestation. It records `d781` as
  Bronze-parser accepted and `f9f9` as lacking an admission sidecar; neither is
  v4-admitted. Stable contract and readiness evidence were rebound without
  changing gate state or inventory membership. Focused Phase 4, Stable v1
  contract, and release-authority checks pass (71 tests); context validation
  and diff checks pass. Commit: `9afe8cd3`.
- [ ] Complete the exact M-108 product-card, v4 admission, independent-replica,
  and unadmitted-prefix disposition requirements under their existing gates.

### Existing eligible delivery: exact-cohort browser canary (2026-10-28)

- [x] After the browser canary code and CI repair merged, exact-main workflow
  `40653807510` qualified all six existing July 2025 MBS Silver objects through
  the remote reader and Chromium Atlas rendering. The report binds the unchanged
  Hugging Face revision and six object identities. API, CLI JSON, CLI JSONL, and
  Atlas HTML canaries also passed.
- [x] Reconcile the receipt into M-111, Phase 4 delivery, Stable v1 evidence, and
  the public federation acceptance table. No additional object was admitted or
  published; other candidate outputs retain their object-specific blockers.

## Exact PBS utilisation raw-B2 replay qualification (2026-10-28)

- [x] Extend the existing metadata-only replay path to the six exact frozen PBS
  utilisation identities. This addresses the missing M-112 `lineage.v3_replay`
  role, using existing rights, B1/B2, publication and anonymous-restore evidence.
  Bind every source input and local lifecycle record by digest. Fail before a
  network read when a target, revision, identity, or evidence binding differs.
- [x] Qualify the executor with synthetic download controls and unchanged MBS
  replay checks; verify anonymous access, byte identity and temporary cleanup.
- [x] Review and merge after protected checks, then execute the exact-main
  hosted replay and retain its aggregate artifact. No admission or consumer
  canary follows from preparation alone. Keep the full federation acceptance
  and track archival pending their remaining requirements.

## Exact PBS utilisation v1 conformance role (2026-10-28)

- [x] Reuse the exact PBS identity/rights/B1/B2 validation from PR #1361 to
  produce a six-object medallion-v1 conformance manifest. This closes the
  missing local `lineage.v1_conformance` candidate role without claiming v4
  admission, inferred meanings, completed replay, or consumer acceptance.
- [x] Verify the existing 16-object MBS conformance remains byte-identical and
  does not accept the PBS-specific attestation as a new MBS rights basis.
- [~] Review, retain the candidate manifest, and qualify its durable exact-main
  readback after the replay implementation merges. Remaining v4 roles stay open.

## Exact PBS discovery-role metadata readback (2026-10-28)

- [x] Confirm the frozen PBS-utilisation revision is public and ungated using
  the qualified anonymous HF CLI metadata route. Bind all six retained object
  identities without reading their source payloads.
- [x] Verify public HEOR collection membership and the exact estate-registry
  entry at the checksum-pinned catalog revision; preserve its `not_assessed`
  status and keep source rights, sensitivity and admission separate.
- [ ] Bind this candidate receipt from durable main into complete v4 contracts
  only after their remaining required evidence qualifies. No admission or
  consumer canary is supplied by the discovery readback.

## Exact-main six-object PBS raw replay receipts (2026-10-28)

- [x] Execute each of the six exact PBS raw-B2 replay targets once and serially
  at main `8343d511179e71adea825a5f46e7c6cd60b16373`; verify successful native
  runs, jobs and aggregate-artifact identities before advancing the next target.
- [x] Retain the unmodified metadata receipts and normalized replay manifest.
  All 191,047,619 bytes match the pinned identities, expected plans and producer
  commit; all replay workspaces were removed and no source values were parsed.
- [x] Independently derive the additional five public idempotency digests and
  retain exact field/value leak-detector exceptions with negative controls.
- [ ] Bind these candidate roles into complete v4 contracts after all remaining
  required evidence qualifies. This does not add an admission, consumer canary,
  independently durable copy or federation acceptance.

## Exact PBS raw-B2 role readiness (2026-10-28)

- [x] Bind the existing six-object header/context screens, identity, rights,
  lineage, v1, hosted v3 and discovery evidence into a source-specific
  role-readiness report. The existing patient-header review resolves generic
  token flags as aggregate measures; the source-profile sensitivity assessment
  is `non_sensitive`, with exhaustive privacy and semantic limits retained.
- [~] Assemble complete exact raw-B2 contracts and bind durable role receipts;
  execute receipt closure, trusted admission and reader canaries after the
  required exact-head checks pass. Six hosted replays do not equal admission.
- [ ] Complete independent recovery under the existing separate contract;
  primary-copy restoration is not independent durability.

## Exact PBS v4 contract configurations and receipt closure (2026-10-28)

- [x] Assemble six exact raw-B2 v4.1 contract configurations using existing
  schema/semantic validation and distinct publication, object verification,
  source-profile assessment, lineage, discovery and primary recovery roles.
- [x] Fetch and verify every referenced receipt anonymously through the shared
  guarded transport: all six pass thirteen roles and ten unique URLs each.
  Receipt bytes are not persisted; source payloads are not downloaded.
- [~] Qualify the independent exact-source producer trust profile and execute
  exact-main admission and consumer canaries. Configuration and opaque byte
  closure alone do not change the eight recorded raw-object admissions.

## Exact PBS admission and reader runner (2026-10-28)

- [x] Implement independent exact-source trust profiles for the six pinned
  raw-B2 configurations, using the shared closure/admission/reader engines.
  Local policy checks perform no admission or network read.
- [x] Register an exact-main, dispatch-only, six-target read-only hosted
  qualification route retaining metadata-only admission and reader artifacts.
- [x] Complete implementing-agent review and merge PR #1365 after all 38
  exact-head checks passed. The one local full attempt passed coverage/package
  checks but terminated with exit 138 during pytest-gremlins; it is not recorded
  as a local full pass. The exact-head hosted lanes passed.
- [x] Dispatch each exact object once on main `10b104417ccb37da6ec20b8e7151c6486a787eec`;
  all six native jobs and receipts passed. Reconcile raw totals to 14 admissions,
  14 admitted-object reader canaries and 1,745 deferred out of 1,759. Broader
  consumers, derived delivery and independent recovery remain separate.

## PBS derived-output independent-build prerequisite (2026-10-28)

- [~] Qualify two complete isolated PBS producer executions using the existing
  value-package route. This addresses the named independent-build blocker for
  the exact native Silver candidate, without adding sources or publishing.
- [ ] Bind the resulting proof only if both native builds and the existing
  exact candidate identities match; keep unsupported semantics, v4 roles,
  publication and actual table consumers independently gated.

## Actual isolated PBS pipeline builds (2026-10-29)

- [x] Retain and validate two distinct successful complete pipeline jobs and
  their artifact/envelope digests from exact-main run 40700877242. The current
  outputs agree, including complete native-core and restore checks.
- [ ] Resolve eligible output identity and rights binding before publication
  or admission: new output `8e8bacdc…d23fc` has Parquet `86d65b14…6a88c`,
  while the prior exact rights attestation binds `842f4130…17503` /
  `e122b50a…bb1b2`. The old candidate is not independently reproduced.
  No new rights conclusion, admission or consumer success is asserted.

## Approved exact PBS publication closeout (2026-11-02)

- [x] Publish the separately approved reproduced April 2026 PBS Silver object
  once from protected main `fc42041037b4ae4133acc1ef361dbb4543df201f`.
  Hosted run `41395493749`, attempt 1, appended at approved parent
  `208f0b0f1db7768018b3c50929596d63d16e3392` and retained the prior nine blobs.
  Resulting public revision: `3995deb3e2a82f09472d6a78020fb13bbbc96056`.
- [x] Verify the object anonymously in the hosted transaction and through an
  independent streaming read: 637,012,122 bytes, SHA-256
  `86d65b147dc95787c5e3f14b13abe2630562f050e2221a1340939dcc7776a88c`.
- [x] Authenticate and retain the preparation, publication and independent
  verification receipts in `quality/qualifications/pbs-reproduced-publication-20261102-41395493749/`;
  reconcile them with the branch/worktree audit in scoped closeout PR #1393.

This closes the exact approved append and digest-verification work. It does
not perform v4 admission, consumer canaries or independent recovery, and does
not close the broader incomplete track tasks above. No additional append is
authorized by this transaction.

## Australian MBS and PBS archive reconciliation (2026-11-13)

- [x] Reconcile the frozen inventory and exact schedule and utilisation outputs
  against the public Hub revisions. Record archive identity, product
  qualification and remaining gaps in a public discovery record.
- [x] Link the record from GitHub and the Hugging Face catalogue, using one
  hosted exact-parent card update and anonymous readback. Align the local
  checkout with protected GitHub main at the terminal checkpoint. PR #1428 and
  catalogue workflow run `43420305199` completed these steps.

Owner: Codex chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, checkout
`/Volumes/PortableSSD/GitHub/global-medicines-atlas`, branch
`codex/reconcile-australian-hf-archive`. Owned paths are the reconciliation
record, discovery links, this track increment and the existing project-page
publisher and its focused tests. Native write scope is the catalogue README.
The owned test scope also includes the incremental archive publication fixture,
whose workflow-attempt assumptions caused reproducible failures on a CI rerun.

## Recovered AIHW ATC2 monthly archive (2026-11-13)

- [x] Verify the recovered public ZIP digest and CRC, inspect its six worksheet
  headers and compare the archive manifest and the existing environmental file.
- [~] Qualify one exact PBS archive append, retain source rights and attribution,
  then publish from protected main and verify anonymously before local cleanup.

The current chat prepared the exact ATC2 contract in the reconciliation
checkout. Hosted run `43420355656` could not acquire the reviewed publisher ZIP
and left the PBS archive unchanged. The workflow returned to its disabled state.

Owner: Codex chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/recover-aihw-atc2-draft-transport`. Scope is the PBS workflow
route, exact ATC2 contract, documentation, and focused tests. The native write
scope is one append to the PBS archive and temporary unpublished GitHub draft
`444173498` with asset `743483280`. The subsequent hosted publication completed
and is recorded by
`quality/qualifications/aihw-atc2-publication-20261114-43565582684.json`;
the preceding text is the historical pending state.

## Existing-archive per-object qualification (2026-11-15)

The maintainer explicitly resumed a bounded M-112 increment: batch per-object
qualification and consumer checks for already archived data, without adding
sources or publishing datasets. Individual participant and cohort-derived data
remain private. The frozen 1,759-object inventory, its original requirement
states and all rights, sensitivity, admission and recovery gates are unchanged.

Owner: Codex chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/federation-batch-existing-20261115`, based on merged main
`ab69da47d7c338e3a3aecb8bcaec9757989403b6`. The scope is exact frozen-object
metadata qualification, sensitivity and remaining-role gap accounting,
focused synthetic negative controls, and read-only reruns of six previously
admitted, source-profiled non-sensitive PBS objects. No publication workflow,
shared authentication change or private dataset access is authorized.

- [x] Bind 1,719 reimbursement-archive candidates to frozen identities and
  retained rights/lineage metadata. Verify each of 1,707 raw objects' B1, B2 and
  landed records against their pinned digests. All 1,707 have unknown source
  sensitivity and all 12 projections lack an object-specific sensitivity
  assessment in this evidence. Their payload reads, consumer checks and new
  admissions therefore remain blocked. Nine projection relationships are
  byte-identical and three are recorded layer partitions.
- [x] Reconcile the other 26 raw-ledger-deferred frozen paths against the
  retained overlay. Six also have earlier, separately scoped MBS Silver
  admission and API, CLI, Atlas and export evidence at a distinct immutable
  revision; they do not add six raw admissions. No new payload read is claimed
  for these 26 paths.
- [x] Rerun the existing hosted reader once for each of six already admitted,
  source-profiled PBS aggregate/reference objects. All six runs passed on
  exact main; metadata-only receipts establish digest and cache cleanup. The
  repeat checks did not create additional unique admissions.
- [~] Focused failure-closed, federation reader, admission, consumer and
  context tests passed: 170 tests on Python 3.15.1. Integrate after exact-head
  protected checks. Stop at unqualified privacy and per-object gates; do not
  infer independent recovery or acceptance.

The reproducible [per-object metadata report](../../../quality/qualifications/australian-m112-reimbursement-batch-readiness-20261115.json)
has SHA-256 `0969afcd6152cd73f5ff53f28ccb6fb9315090a71ba302ebbee74efaf32db4f5`.
The [PBS reader manifest](../../../quality/qualifications/australian-m112-pbs-reader-recheck-20261115/manifest.json)
binds all six hosted receipts. No source rows, individual participant data,
cohort-derived data, new source or dataset publication were added.

PR #1435 passed 29 reported required checks on head
`24404455b9abe2987c00b1c697f22931098e9bc4` and merged as
`ab69da47d7c338e3a3aecb8bcaec9757989403b6`, tree
`f94c78f72f84d7fb0b7fc06806b523cfa0b032c1`. The automatically triggered
unrelated data-layer run `43613625929` was canceled with no runner, executed
step or artifact. The regular workflow remains enabled; no data was acquired
or published by that run.

## Existing PBS crosswalk and admitted-object consumers (2026-11-15)

The maintainer requested the existing PBS metadata crosswalk, investigation of
four unmatched publisher links, and continued privacy, admission and consumer
checks, with no new or published data. Owner: chat
`01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/pbs-federation-metadata-20261115`, base
`1abd398b97f230ebfdf6729bfb1dd6f4c9f4dfac`. The Australian Silver/Gold track
owns the metadata-only crosswalk and link investigation; this track owns
read-only rechecks of already admitted, source-profiled public objects.

- [x] Verify each of the eight existing MBS contracts identifies the exact
  non-sensitive, previously admitted public aggregate object. The 311 distinct
  reimbursement B1 candidates retain unknown sensitivity and remain blocked
  from payload reads and new v4 admission.
- [x] Recheck all eight objects through the bounded hosted reader, retaining
  value-free receipts. One GitHub receipt request was rate-limited before its
  reader ran; its one bounded retry passed. Repeat checks are not new admissions.
- [x] Reconcile the consumer and admission evidence without adding sources,
  publishing datasets or accepting the full federation. Effective raw counts
  remain 14 admitted, 14 checked and 1,745 deferred.

The preceding batch was integrated as PR #1437 after the required checks
passed on head `11644ac00f77993adc06e1c79ab0dc4f39fb108a`; its squash merge
`1abd398b97f230ebfdf6729bfb1dd6f4c9f4dfac` has the same checked tree
`649fe7404027d7c183a138405f8e2f97bbddab09`. No dataset publication or
acquisition workflow was run as part of that integration.

## Existing derived-output privacy and delivery checks (2026-11-15)

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-federation-evidence-20261115`, base
`036fd0f998fb3feb8722cff347b4179228b8a21f`. Reconcile the four already-public
August MBS projections and the previously published reproduced PBS Silver
output against retained identity, privacy, rights and admission evidence. Reuse
the existing six-object MBS consumer evidence; check missing gates without
reading unassessed source payloads or adding or publishing datasets.

- [x] Bind each candidate to exact retained identity, rights, privacy and
  delivery evidence, including the later PBS publication receipt; preserve
  incomplete privacy, semantics, replica, admission and consumer gates.
- [x] Verify the existing six-object MBS consumer receipts and focused
  fail-closed controls; do not count repeated checks as new admission.
- [~] Refresh the six existing MBS Silver profiles and run API, CLI, Atlas and
  export checks in hosted exact-main execution with no external browser. The
  local replay of the old contracts failed closed because their temporary cache
  had expired; preserve that failure and do not extend its historical expiry.
- [~] Integrate only the metadata and test packet after protected checks.

The preceding crosswalk was merged as PR #1438: checked head
`48cf2df3460c91d3c0a1127438761d955b85c233`, squash merge
`036fd0f998fb3feb8722cff347b4179228b8a21f`, matching tree
`42b40a438f934306bc2a601d8ce632d671aa1662`, with 29 required checks passed.
Post-merge Test-Goblin run `43645937655` succeeded with 29 successful jobs and
one skipped optional Hudi preview. The acquisition workflow did not run.

## Four existing MBS projection dossiers (2026-11-15)

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-projection-dossiers-20261115`, base
`d86cd8eb1268a15c912ce36f7017b5ad22ca6316`. Reconcile the four exact public
August MBS projection identities, their retained producer metadata and code,
rights, source privacy and existing admission states. Stop at a documented,
reproducible disposition for each object. Do not inspect source or projection
payloads, admit outputs, run consumer canaries, add datasets, publish dataset
bytes, change the frozen inventory or access participant or cohort data.

- [x] Bind four separate objects to their exact producer manifests, source
  receipts, published-byte verification and pinned tree metadata. Check the
  twelve relevant historical workflow and code blobs against their commits.
- [x] Reconcile the legacy accepted-unreviewed sidecar and the later accepted
  raw lifecycle without mistaking either for projection-v4 admission. Record
  the source sensitivity and the distinct unqualified output privacy state.
- [x] Verify the metadata-only report with 46 focused tests, fail-closed
  controls, Ruff, both type checkers and the context validator on Python
  3.15.1. The [dossiers](../../../quality/qualifications/australian-mbs-four-projection-dossiers-20261115.json)
  and [explanation](../../../docs/qualification/australian-mbs-four-projection-dossiers-20261115.md)
  preserve the provenance and remaining gates.
- [~] All four output privacy assessments, v4 contracts and separate
  admission decisions, authorized consumer checks and independent recovery
  remain open. The dossiers do not change the M-112 denominator or admit data.
- [x] Integrate PR #1441 after all 29 reported required checks passed on
  head `27faa31495877d403b66ebc7d5394f0d54440450`. Squash merge
  `83be6caa502e37081bdc09e578a6d9e37b6f1568` has the checked tree
  `d82c990b65498eb41ae0682304c6a8dfe979d0e0`. The acquisition workflow
  remained enabled afterward and did not run for the merge; the ordinary
  post-merge test and security workflows were queued at this checkpoint.

## Batched Australian privacy assessments (2026-11-15)

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-privacy-batch-20261115`, started from the exact
dossier head `27faa31495877d403b66ebc7d5394f0d54440450`, now merged with the
same tree as `83be6caa502e37081bdc09e578a6d9e37b6f1568`. Group existing
frozen objects and four separately scoped MBS outputs by exact
source and transformation evidence, then record an individual, fail-closed
privacy disposition for each. A bounded in-memory replay may read only the
already-classified public August MBS schedule at its exact archived digest;
source rows and reconstructed output bytes are not retained or emitted.
Stop at missing evidence. Do not read unclassified payloads or participant or
cohort-derived data, add sources, publish datasets, change rights or admission,
or alter the frozen inventory.

- [x] Assess 11 exact MBS source and projection identities as non-sensitive
  source profiles: seven frozen objects and the four separately scoped outputs.
  The latter match their prior digests after one explicitly recorded,
  equal-length writer-version substitution in the regenerated Parquet footer;
  the historical PyArrow 25 writer was not run.
- [x] Preserve the six prior separate Silver profiles and retain 1,732 frozen
  objects and one outside output as unassessed. Group the 1,707 historical PBS
  schedule files by exact source metadata and type without promoting them.
  Bind five historical MBS ZIPs and one workbook to their existing structural
  profiles while retaining their unassessed privacy states.
- [x] Check the value-free [per-object privacy report](../../../quality/qualifications/australian-existing-archive-privacy-batch-20261115.json),
  the [footer-adjusted replay receipt](../../../quality/qualifications/australian-privacy-batch-20261115/mbs-outside-frozen-replay.json)
  and 61 focused tests on Python 3.15.1. Ruff, both type checkers and the
  context validator pass. No archived unclassified payload was read.
- [~] Keep rights, v4 admissions, consumer checks and independent recovery
  separate. Integrate this packet after its own exact-head protected checks.

## Existing MBS object gates and PBS privacy metadata — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-existing-object-gates-20261115`, base
`6bcd02a850837ea73acb4b84734754bf0f352199`. This lane owns the exact-object
readiness reconciliation, privacy-metadata crosswalk, affected tests and this
handoff. Prior assignments remain history; no native mutation is in scope.

- [x] Bind the seven newly source-profile-assessed frozen MBS objects and four
  outside projections to their exact existing rights, lineage, privacy and v4
  evidence. Record distinct role and admission gaps without inferring an
  authorization, admitting an object or running an unapproved consumer. All
  11 have retained scoped rights and lineage evidence; two August raw aliases
  have candidate v4 roles at a different revision. Four outside projections
  retain the footer-adjusted replay and historical-writer limitation.
- [x] Compare the unassessed PBS schedule objects and projections against
  retained source-specific privacy metadata and the six separately qualified
  PBS utilisation objects. Do not propagate an assessment across a different
  digest, source scope or transformation; do not read unassessed payloads. The
  1,722 PBS-related and reimbursement candidates include 1,707 schedule B1
  records with unknown sensitivity; none matches the six screened utilisation
  objects by both digest and size. Zero new privacy assessments were made.
- [~] Test and review the bounded value-free packet, then integrate it without
  adding or publishing data. Stop at genuinely missing evidence or authority;
  preserve the frozen denominator and independent-recovery gate. The 103
  focused tests, report regeneration, Ruff, ty, basedpyright and context
  validator passed on Python 3.15.1; exact-head protected CI remains required.
- [~] Repair the synthetic installed-consumer readiness-file race exposed by
  the first PR head's Windows check. The readiness JSON is now published by
  atomic replacement; 33 consumer tests, the deterministic partial-write
  regression and a browser-free synthetic service probe pass locally. The
  full local medallion test stopped before this path because the separate
  Playwright browser was unavailable. The exact final head still needs the
  protected Windows and other required checks.

Prior PR #1443 passed 29 reported required checks on head
`28a52abde16fbdcd112e2bd1b19782bde8bd4c86` and merged as
`6bcd02a850837ea73acb4b84734754bf0f352199` with identical tree
`c251f16927bdbeec224893be1816d12cc6f87ed4`. Both post-merge workflows
`43670986718` and `43670986774` passed; no acquisition workflow ran.

## Existing-object v4, recovery and PBS privacy follow-up — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-v4-privacy-recovery-20261115`, base
`eba2ecaebd822f0efa8e314d5ca5ab35c8c94efa`. This lane owns the existing-object
qualification and privacy evidence packet, its focused tests and this handoff.
Prior assignments remain history; no dataset mutation is in scope.

- [~] Check the 11 MBS identities at their exact archived revisions, bind
  independently supported v4 contract roles, and test admission prerequisites.
  Preserve missing receipts, actual producer and reader chronology, and the
  four outside projections' historical-writer limitation. Exact tree metadata
  matches eight LFS digests and three historical non-LFS Git blob identities.
  The read-only hosted exact-digest workflow is prepared but has not yet run;
  v4 receipt closure and admission remain unestablished.
- [x] Check retained primary and independent recovery evidence for those exact
  objects. Do not infer an independent replica from a primary restore or add
  a copy. The selected prior restores cover another raw dataset and six
  separate Silver paths, none of these 11 objects; independent recovery remains
  unestablished and the frozen denominator is unchanged.
- [~] Assess remaining PBS-related objects against existing source-specific
  privacy evidence. Keep participant and cohort-derived material private;
  unknown classifications do not authorize reading unassessed payloads.
  Of 1,707 schedule files, 311 match official link metadata. Two archive
  identities share one profiled XML member with 5,163 schema paths. Neither a
  link nor that member profile clears a whole archive or its values; all 1,722
  PBS-related or reimbursement objects retain their prior privacy dispositions.
- [~] Verify and review the bounded packet on Python 3.15.1, then integrate it
  only after exact-head protected checks; add or publish no datasets. The 117
  focused tests, report regeneration, Ruff, ty, basedpyright, actionlint and
  context validator passed locally. Hosted exact-digest execution and its
  native receipt remain pending until this packet is merged.

PR #1444 passed all 28 configured required contexts on head
`3594e6c7c9cf9a177d9d7414a0f0cbad2c203431`; squash merge
`eba2ecaebd822f0efa8e314d5ca5ab35c8c94efa` has matching tree
`34c86c187eef72f8e6fe70075378ac751d06313a`. Both post-merge workflows
`43681149885` and `43681149888` passed, and the acquisition workflow did not run.

### Exact-digest workflow entry point

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-v4-hosted-entrypoint-20261115`, base
`f3e30e31b39213d23aa75d454bafcc5fedfe5372`.

- [~] Correct the hosted command to invoke the qualified module entry point.
  First run `43686413520` failed during imports before any source read and
  produced no artifact. Verify the module command and workflow configuration,
  merge after required CI, then dispatch exactly once on the corrected main.
- [x] Bind the September 2025 PBS API ZIP's retained 33-member inventory and
  prior digest to its later frozen identity and acquisition receipt. The
  member names do not assess fields or values, so privacy remains unassessed.

PR #1445 passed all 28 configured required contexts on head
`f34f27049728373589a1ee558f53b87af464dbf0`; squash merge
`f3e30e31b39213d23aa75d454bafcc5fedfe5372` has matching tree
`cf5274914fece907a289a615cd1ad8c2dbf1cd7f`. The acquisition workflow did not
run for the PR or merge; the repository's automatic post-merge checks were in
progress at the first hosted-digest failure.

### Exact hosted digest binding

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-v4-digest-binding-20261115`, base
`1a63753104b87f0ad929dd977f0c24ae14fe839f`. This lane owns the exact hosted
receipt binding, affected tests and this handoff; no dataset mutation is in scope.

- [x] Dispatch the corrected exact-main workflow once. Run `43687742836`
  verified SHA-256 and byte count for all 11 exact MBS identities without
  persisting or emitting payloads. Artifact `14150709884` passed its native
  digest, ZIP CRC and exact-member checks; its value-free receipt is retained.
- [x] Bind all 11 observations as v4 verification evidence candidates with
  exact run, artifact, receipt and object identities. The binding regenerates
  deterministically; 124 focused tests, Ruff, ty, basedpyright and the context
  validator pass on Python 3.15.1.
- [~] Close the remaining contract receipt roles, trusted admissions and reader
  canaries only when their exact evidence exists. Independent recovery and the
  remaining PBS privacy decisions stay open. Preserve the frozen denominator
  and do not add or publish data.

PR #1446 passed all 28 configured required contexts on head
`e0611c586a83756033ee635b00a42ecbcccea4f0`; squash merge
`1a63753104b87f0ad929dd977f0c24ae14fe839f` has matching tree
`94d5cb322397b214a9be38274df49eba97afd724`. Post-merge Test-Goblin
`43687693342` and Security and Context `43687693319` passed. The acquisition
workflow remained active and did not run for the PR or merge.

PR #1447 passed all 28 required contexts on head
`53b320311c4006f0d5ee9cb0012930015bc3d2da`; squash merge
`d052c5e087eb8f00220e89e88a36f92ad7dd3d32` has the same tree
`6a8e775e1d9d1f66a44d66d729117d312ec0623e`. Post-merge Test-Goblin
`43689047538` and Security and Context `43689047467` passed.

### Frozen MBS raw lineage and replay — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-frozen-lineage-replay-20261115`, base
`d052c5e087eb8f00220e89e88a36f92ad7dd3d32`. This lane owns the three frozen
raw MBS schedule identities, their existing lineage and digest bindings,
candidate v1/v3 artifacts, affected replay code and tests, and this handoff.
The user requested lineage, replay, admission and consumer checks using the
existing archive. No dataset addition or publication is authorized.

- [x] Bind each frozen revision to its historical source, B1/B2 reference,
  exact observed digest and scoped rights. Preserve the earlier reference
  revisions and the August alias; do not rewrite acquisition history.
- [x] Prepared candidate v1 conformance and v3 plans for the three identities,
  then ran each once on exact main. Runs `43695553608`, `43695688398` and
  `43695816820` passed; their metadata-only receipts and artifact digests are
  bound in the replay manifest without claiming admission or recovery.
- [~] Advance trusted v4 admission and reader checks only where their remaining
  exact roles are supported. Keep unsupported roles and independent recovery
  open. Continue PBS privacy work without reading unassessed payloads or
  exposing participant or cohort-derived material.

PR #1448 passed all 28 required contexts on head
`5fabc5fcd1fe84d2c9cb442f1e4624bdcb750304`; squash merge
`0c34250f931bc457193eb59da04e9e20107c6600` has the same tree
`85c69ed44ca7a94b16528c64135604736522f241`. Codecov patch coverage and the
full-history security scan passed. The automatic data archive was disabled
for the PR and merge to prevent acquisition, and no archive run was triggered.

### PBS privacy metadata context — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/pbs-schema-privacy-context-20261115`, started from
`d052c5e087eb8f00220e89e88a36f92ad7dd3d32` and rebased onto PR #1448's merge.
This lane owns a bounded PBS
schema-context report, its tests and this handoff. It uses retained metadata;
unassessed PBS payloads and participant or cohort-derived material are outside
the read scope. No dataset addition or publication is authorized.

- [x] Reconcile the already recorded April 2026 member schema paths to their
  structural contexts and the exact existing archive aliases. Preserve the
  distinction between schema labels, source values and privacy decisions.
- [~] Validate and integrate the metadata-only result after protected checks.
  Keep the wider PBS archive and any unassessed payload blocked; do not infer a
  privacy clearance from absent lexical markers or a public URL.

### Frozen MBS replay receipt binding — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-frozen-replay-receipts-20261115`, base
`0c34250f931bc457193eb59da04e9e20107c6600`. This lane owns the three hosted
value-free replay receipts, their native artifact bindings, focused tests and
this handoff. It does not add or publish dataset objects.

- [x] Bind each exact-main replay run, job, artifact digest, receipt and
  registration to its corresponding frozen plan. Verify no source payloads or
  participant or cohort-derived data were retained or emitted.
- [~] Preserve the separate v4 contract, admission, consumer and independent
  recovery gates; merge only after the exact-head protected checks pass.
- [~] Prepare a bounded exact-revision primary restore into memory for the
  same three assessed objects. Verify digest, size and buffer closure and
  retain metadata only. A primary read does not establish an independent copy.

PBS metadata PR #1449 passed required checks including Codecov on head
`31faa2521676d61f6c5075bac4db0814c08f6a06`; merge
`e644c8804980df92ad85e594eaf534c60d71d5dd` retained the tested tree
`9fb03dc3d4bfdc8e3c11b4a369daacdced9d4c79`. No PBS payload was cleared.

### Frozen MBS primary restore reconciliation — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-frozen-primary-history-20261115`. This lane owns only
public workflow and inventory metadata, exact primary-restore receipts,
focused tests and this handoff. It adds or publishes no dataset.

- [x] Reconcile historical run `36532129354` to all seven frozen exact
  objects, preserving the prior publication and acquisition chronology. The
  four outside projections do not match this receipt's exact scope.
- [x] Verify new run `43697888963` and its metadata artifact for the same three
  raw objects. It reconstructs only the primary in memory and retains no
  source payload files or values. Independent recovery remains open.
- [~] Preserve the separate v4 admission, consumer and independent-replica
  gates; integrate after the exact-head checks pass.

### Frozen July MBS v4 admission and reader check — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-july-frozen-v4-check-20261115`. This lane owns only the
existing July raw object's v4 candidate, bounded admission and reader workflow,
focused tests and this handoff. No dataset mutation is authorized.

- [x] Bind the July exact identity, previously assessed non-sensitive source,
  scoped rights and existing source profile to its immutable v4 role evidence.
  The metadata-only local closure verified 13 roles at 10 distinct locations
  and the independently configured candidate admission passed locally.
- [x] Run the guarded exact-main workflow and verify its value-free artifact.
  Run `43699976886` passed trusted admission and the remote reader against the
  approved frozen revision; its 13 receipt roles and cache cleanup were checked.
- [~] Keep August and projection contracts, independent recovery and overall
  federation acceptance separate and open until their own evidence is qualified.

### Frozen July MBS hosted admission ledger — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-july-frozen-v4-ledger-20261115`. This lane owns the hosted
metadata receipt, exact-member delivery reconciliation, focused tests and
this handoff. No dataset mutation is authorized.

- [x] Verify native artifact digest, ZIP CRC, exact member, v4 closure, trusted
  admission, remote reader digest and zero cache after close.
- [x] Confirm the approved frozen dataset revision is `243f9ff5498816af6e4d9ae4db60528728f01834`;
  the later `40891976f77ee5e7688edceed25c9ac98a77547e` is a separate
  reconciliation revision. The approved membership key is dataset plus path.
- [~] Integrate the 15-admitted, 15-reader, 1,744-deferred ledger only after
  required exact-head CI. Preserve independent recovery and broader federation
  acceptance as open.

The first ledger PR head triggered an unintended automatic archive run after
the workflow was restored. Run `43700614570` was cancelled after its retrieval
step started; per-file retrieval cannot be determined from its log. Packaged
archive and Hugging Face uploads were skipped, and its synthetic-fixture CI
artifact was removed. Its first unit lane also exposed a stale 14/1,745
acceptance-note assertion; the updated 15/1,744 assertion passes locally. Hold
the archive workflow disabled until the next head's CI events are observed,
then restore it and check for unintended runs.

### No-acquisition CI guard — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/archive-ci-no-acquisition-20261115`. This lane owns the
data-layer archive workflow guard, focused tests and this handoff. It does not
acquire or publish datasets.

- [x] Require a manual event and an explicit, default-off acquisition input for
  the live retrieval job. Preserve the separate publication condition.
- [x] Keep the synthetic Bronze exercise and checksum on PR and main events,
  but restrict its artifact upload to manual events. Focused structural
  checks and actionlint pass.
- [x] Temporarily guard the old default workflow while integrating this change.
  PR #1454 and both post-merge workflows passed; no archive run was triggered
  for the PR head or merge. The workflow was restored active.
- [~] Verify an automatic PR or push run skips the live job and fixture upload
  when a subsequent substantive change triggers it; do not dispatch it.

### August frozen MBS profiles and PBS member triage — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-august-v4-profiles-20261115`. This lane owns only the two
August raw profiles, their bounded reader workflow and tests, PBS metadata-only
triage, and this handoff. No data acquisition or publication is authorized.

- [x] Validate two distinct frozen-path v4 candidates and close 14 receipt
  roles per object in local offline trusted-profile admission. Preserve the
  July–August comparison scope and the unresolved field semantics.
- [x] Check exact consumer bindings and local refusal of live raw reads; the
  protected hosted remote-reader canaries have not yet run.
- [x] Reconcile the 1,722 unassessed PBS/reimbursement paths and triage the 33
  recorded API member names without reading unassessed bytes or clearing any
  privacy disposition.
- [~] Integrate and run the exact-main hosted reader workflow after Git storage
  returns. `/Volumes/PortableSSD` is not currently detected, so the worktree's
  shared Git directory is unavailable; preserve these owned local edits.

### Storage recovery handoff — 15 November 2026

The same chat remains the sole integrator. A separate temporary **Git clone**,
not an app-managed worktree, is at
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas/build/no-data-recovery-repo`,
branch `codex/mbs-august-pbs-no-data-recovery-20261115`, based on main merge
`9839417e3b61ecbe521a035341ddc6dda4c9aaa0`. The managed-worktree attempt could
not resolve the disconnected Git store. Only the explicitly owned source,
tests, metadata reports and handoff were copied, with byte comparisons; the
original worktree was preserved. This clone owns the next PR and hosted check.
When storage returns, reconcile the original owned changes against the merged
commit before cleaning either checkout. No native dataset object is owned or
mutated by this lane.

PR #1455's first head exposed two unassigned test files in the shared test
inventory. Their cases were moved into the already registered MBS and PBS test
files, preserving the separate workstream's ownership of `scripts/test_goblin.py`.
The corrected local inventory and 35 focused cases pass; final-head hosted
checks remain required.

### August frozen MBS hosted ledger — 15 November 2026

The same chat owns the temporary recovery clone at
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas/build/no-data-recovery-repo`,
branch `codex/mbs-august-frozen-v4-ledger-20261115`. It owns the hosted
metadata receipt, frozen-ledger reconciliation, focused tests and this
handoff. No dataset mutation is authorized.

- [x] Merge PR #1455 after all exact-head required checks pass. Its post-merge
  Test-Goblin and Security and Context workflows pass. The automatic archive
  workflow ran only the synthetic checks and skipped both live retrieval and
  the synthetic artifact upload.
- [x] Verify run `43705630353`: the native artifact digest, ZIP CRC and exact
  metadata member match; both distinct paths pass independently configured
  admission and remote reader checks with an empty cache after close.
- [~] Integrate the 17-admitted, 17-reader, 1,742-deferred frozen ledger after
  its final-head checks. Preserve the separate projection, independent recovery
  and federation acceptance gates.

### August projection field lineage and delivery — 15 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/mbs-august-projection-lineage-20261115`. This lane owns only
the eight already-archived August MBS projection identities, their retained
lineage and v4 evidence, bounded consumer checks, PBS privacy metadata, tests
and this handoff. It acquires and publishes no dataset and must not read
unassessed PBS, participant or cohort-derived payloads.

- [x] Bind each exact projection and producer code to source-native field
  lineage; preserve frozen versus outside-frozen revisions and the adjusted
  writer limitation of the later four projections.
- [~] Check product-specific admission and consumers only where all existing
  prerequisites are met. The two `f9f9` outputs retain their separately
  recorded independent-replica prerequisite; do not waive it.
- [~] Continue PBS privacy assessments using retained metadata; keep unknown
  objects blocked when source-specific evidence remains insufficient.
- [x] Merge the field-lineage changes in PR #1457 after focused and protected
  checks. Its automatic CI also read existing public MBS payloads, as recorded
  in the later live-check correction; no participant or cohort data was read.

### August projection replay and PBS acquisition metadata — 15 November 2026

The same chat continues in branch `codex/mbs-august-projection-v4-20261115`
in the worktree above. It owns only retrospective source metadata, projection
registration plans, scoped admission and consumer checks, PBS privacy metadata,
their tests and this handoff. The existing parallel publication-workflow lane
retains its own files and checkout.

- [x] Reconstruct two missing source-event and external-reference pairs from
  retained receipts, preserving the later reconstruction chronology.
- [x] Replay all eight exact projection registrations twice using metadata;
  retain the four later outputs' writer-footer qualification and the two
  `f9f9` independent-replica prerequisites.
- [x] Join the unassessed PBS paths to the 1,702 retained acquisition events;
  preserve all unknown privacy dispositions and the 19 unmatched paths.
- [~] Prepare and check v4 admissions and consumers only where their exact
  prerequisites can be closed. Metadata replay is not an admission or reader.
- [x] Merge the metadata replay and PBS assessment in PR #1458 after focused
  and protected checks. The later bounded public-MBS read had separate approval.

### Projection offline consumer preflight — 16 November 2026

The same chat owns the scoped consumer-preflight source and tests in the
worktree above. The PortableSSD holding its shared Git directory was unavailable
during the preflight and was reconnected before integration.

- [x] Exercise synthetic v4-shape and consumer-identity probes for all eight
  projection paths. Verify that each reader rejects an unadmitted probe before
  network access. These are not production contracts, receipt closures or
  payload canaries.
- [~] Complete exact production admission and consumer evidence only when the
  missing roles and the current no-acquisition boundary permit it. The `f9f9`
  independent-replica prerequisites remain unchanged.
- [x] Integrate the replay, PBS metadata and synthetic consumer preflight in
  PR #1458 after Git storage returned, without changing any dataset.

### PBS privacy and provenance continuation — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/pbs-privacy-provenance-20261116`, base `f498a7e5`. This lane owns
the value-free crosswalk, its focused tests, this handoff and the previous
privacy-workflow integration receipt. It reads only retained repository
metadata; no dataset, participant or cohort payload, source acquisition,
publication, new rights conclusion or admission is in scope.

- [x] Bind the 19 paths unmatched by the earlier `au-pbs` acquisition-event
  directory to any exact pre-existing archived-PDF, projection or reproduced
  output evidence: five archived-PDF events, nine byte-identical projections,
  three layer partitions, one PBS Bronze projection and one reproduced Silver
  output. Eighteen belong to the frozen inventory and one is outside it. All
  remain privacy-blocked. Keep historical and current rights/admission records
  distinct; do not open payloads to resolve the remaining assessment gaps.
- [x] Deterministic regeneration, scoped review and negative controls passed.
  The affected and related metadata tests passed in a 157-test selection before
  the final frozen-membership check; the final 32-test affected file, Ruff,
  BasedPyright, ty and context checks passed. PR #1462 merged after protected
  checks; the final integration receipt is appended to the evidence log.
- [x] Bind the reproduced Silver output's recorded source-member digest to the
  earlier XML schema-context receipt. Its 5,163 schema paths include 224
  patient/person-related and 44 contact-related lexical paths; these counts are
  not people, identifiers or value screening. The final affected file now has
  34 passing tests, including wrong-member and false-clearance controls.

### Automatic live-check correction — 16 November 2026

The #1457 PR and post-merge Test-Goblin runs executed the existing public MBS
Parquet and six-table parity fetches. The first #1458 test run was cancelled
before those steps. This was a missed automatic acquisition route; its source
was previously public MBS data, with no participant or cohort data involved.
The same integrator owns the Test-Goblin workflow guard and its focused test.

- [x] Add a fail-closed guard requiring explicit manual-dispatch authorization
  before either public MBS payload check. Automatic runs fail that live
  job instead of silently skipping or claiming it passed.
- [x] Merge the guard in PR #1458. Its live job is not among the configured
  required branch-protection contexts, so its failure alone does not block a
  merge. The separately authorized run `43772565576` passed both existing
  public-MBS checks; that authorization does not cover further payload reads.
- [x] Remove duplicate serialized replay plans from the PR history after the
  secret scanner flagged their deterministic hashes. Preserve in-memory v3
  schema validation and do not add a scanner exception.

### Manual CI failures and MBS guard readback — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/ci-hudi-regeneration-20261116`. This lane owns the OpenAPI
baseline and synthetic Hudi experiment fixes, their focused tests, and this
handoff. The parallel bulk-publication lane retains its own checkout and files.
No dataset acquisition, publication, participant data or cohort data is in scope.

- [x] Fix the manually dispatched regeneration and synthetic Hudi failures from
  run `43772565576` without weakening their behavioral gates. The subsequent
  Hudi schema failure and its correction remain in the evidence log.
- [x] Verify regeneration and real synthetic Hudi execution in manual run
  `43776510954` with public MBS acquisition disabled; merge PR #1459 after all
  configured required checks passed. Its post-merge Test-Goblin run passed 28
  jobs, skipped the manual-only Hudi job and failed the guarded MBS job before
  either payload step. Security and Context and the data-layer archive passed.
- [x] Reconcile the earlier description of the MBS job with the observed
  branch-protection configuration and the separately authorized bounded run.
  That job is not a required context, despite the earlier description; its
  two checks passed in the authorized run, whose other two jobs failed.

### Federation status and evidence reconciliation — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-soupsieve-evidence/global-medicines-atlas`,
branch `codex/australian-status-reconciliation-20261116`. This lane owns the
current federation summary, scheduling metadata, Stable contract evidence
links and their focused validation. The parallel bulk-publication lane retains
its own checkout and files. No dataset acquisition or publication, payload
read, participant or cohort-derived data access, rights change, or gate waiver
is in scope.

- [x] Reconcile current M-105 and M-113 dispositions, the M-106–M-112 blocked
  states, the 17-object raw-v4 ledger and the latest metadata-only evidence.
- [x] Preserve the historical October readiness and November software-release
  approval bytes while making their chronology clear in current summaries.
- [x] Refresh the hash-bound project overview for 16 November, distinguish the
  federation gate and Stable qualification from the released software scope,
  and preserve the separately approved Hub publication packet unchanged.
- [~] The affected 225 contract, context, federation and release-authority
  tests pass locally; validate the final patch and integrate after required
  hosted checks. The public-MBS no-read guard remains unchanged.

### August projection admission preparation — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/mbs-august-admission-preparation-20261116`, base `79fd5963`.
This lane owns the eight-object draft packet, its bounded metadata generator,
focused tests and this handoff. It performs no payload read, acquisition,
publication, new rights or privacy decision, admission or consumer canary.

- [x] Assemble exact-revision draft components and link each object's existing
  digest, source, field-lineage, privacy and rights evidence. Preserve the four
  outside-inventory revisions and the footer-adjusted reproduction limitation.
- [x] Check that mismatched identity, privacy, rights chronology, field lineage
  or independent-replica requirements fail closed and the builder uses no network.
- [~] Resolve the actual v4 roles, separate admission decisions and permitted
  consumer checks in a later authorized operation. The two `f9f9` paths still
  require independently verifiable replica evidence before admission; none of
  the eight drafts is an admission or complete contract.

### August bounded semantics and consumer checks — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/mbs-bounded-semantics-consumers-20261116`, base `f1ebc2aa`.
This lane owns only the metadata-only profile comparison, offline consumer
isolation tests, their report and this handoff. No source or projection payload,
participant or cohort data, acquisition, publication or new admission is in scope.

- [x] Reconcile all 40 native-field presence and null totals between the two
  retained source/candidate Silver profiles, and bind each field's name/value
  lineage to the eight prepared projection identities. Preserve provisional
  semantics and the `ItemChange` and `EMSNCap` documentation conflicts.
- [x] Exercise eight synthetic identities against the six prior July Silver
  admissions and an in-memory rekeyed mismatch; require rejection before I/O.
- [~] Keep actual output privacy, v4 receipt closure, typed admission, payload
  consumer canaries and independent recovery separate. The `f9f9` replica
  prerequisite remains in force; this check changes no federation gate.

### Historical coverage reconciliation — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/australian-historical-coverage-20261116`, base `e55bfb4f`.
This lane owns the retained PBS/MBS metadata crosswalk, its offline generator,
focused tests and this handoff. No payload, participant or cohort-derived data
is read; no dataset acquisition, publication or gate decision is in scope.

- [x] Reconcile all 505 retained PBS discovery resources to 508 archive paths
  and paired receipt paths, keeping the three multiple-path identities distinct.
  Separate LFS digest checks from Git blob/size metadata and prior receipts.
- [x] Compare 82 indexed MBS XML objects and receipts at the two recorded archive
  revisions, and carry forward the seven-tree search for 91 workbook outputs
  only across the observed, screened tree deltas.
- [x] Record the historical period labels, the specific December 1993 evidence,
  the 1993 age-label uncertainty, the four unresolved PBS schedule occurrences
  and the unidentified September 2025 AIHW ATC2 edition. M-107 remains blocked.
- [~] Required hosted checks and integration are recorded at the final PR head;
  this metadata reconciliation does not establish historical completeness,
  rights, privacy, admission or independent recovery.

### Existing-evidence admission, privacy and recovery — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/australian-evidence-closure-20261116`, base `1d8e699c`.
This lane owns only the eight existing August projection dossiers, bounded PBS
privacy metadata, recovery and consumer checks, focused tests and this handoff.
It must not read participant or cohort-derived data, acquire or publish data,
change rights or bypass separate admission and independent-recovery gates.

- [x] Reconcile per-object v4 role candidates and gaps for all eight projections
  against existing receipts. Bind the four frozen projections to the earlier
  primary full-inventory restore and the four outside projections to their
  historical publication records without equating them to v4 admissions.
- [x] Join 312 exact PBS schedule paths to existing official-link and privacy
  evidence, including the two April XML aliases and September API member-name
  context. All 1,722 paths in the assessed cohort remain privacy-blocked.
- [x] Exercise existing synthetic recovery and consumer safeguards and verify
  fail-closed projection role and privacy behavior. No actual payload canary,
  independent restore, output privacy clearance or admission is claimed.
- [x] Check the previous merge's hosted workflows: privacy, security and the
  archive workflow passed; Test-Goblin passed 28 jobs and its live MBS job
  stopped at the no-read guard before either payload step. The manual Hudi job
  was skipped. Required final-head CI for this change remains separate.
- [x] Register the new reconciliation tests in the unit lane after the first
  hosted attempt rejected the unassigned test file. The inventory and affected
  tests passed locally; final-head hosted checks remain required.

### Four frozen MBS projection roles and privacy — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, managed worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/frozen-mbs-projection-roles-20261116`, base `cfbae964`.
The selected gate is four frozen August Bronze projections' v1/v2/v3 role
evidence and output privacy, with PBS privacy assessment from existing
evidence. No source or projection payload, participant or cohort-derived data,
new acquisition, dataset publication or expanded frozen inventory is in scope.

- [~] Validate and bind the four existing v2 field-lineage sets and reproduce
  their v3 metadata plans in memory. The pinned v1 lacks a
  representation field and B2-to-B2 transition; an executable guard treats
  a v1 B2 label alone as insufficient. The retained source v1 receipt has
  target-layer mismatches. Projection v1 remains open.
- [x] Assess output privacy from the source schema and fixed producer code;
  native text is retained and all four output clearances remain unknown.
- [x] Bind the reproduced PBS Silver output to its producer and source-member
  metadata; its native value retention leaves output privacy unknown.
- [~] Run focused negative controls and protected CI, record evidence, and
  retain separate v4 admission, consumer and independent-recovery gates.
  Full v3 plan JSON triggered the generic-secret rule on hash fields and is
  not retained; the existing digest-bound replay report remains the evidence.

### Projection v1 profile, durable v3 and privacy — 16 November 2026

Owner: chat `01a1aa8f-ba44-78f1-a79b-e14bd3e07236`, worktree
`/Users/doughnut/.codex/worktrees/gma-issue-reconciliation/global-medicines-atlas`,
branch `codex/mbs-projection-v1-v3-20261116`, base `6cf454da`. The shared
capability is exact-object federation lineage: pinned v1 cannot distinguish a
B2 projection or express B2-to-B2 production, and full v3 plan JSON triggered
the scanner. Scope is the same four frozen MBS projections plus PBS privacy
review using retained evidence. No payload reads, participant or cohort data,
new datasets, acquisition, publication, new rights or admission are allowed.

- [x] Implement and verify a representation-aware v1 projection profile and
  a schema- and semantics-valid restatement of the existing raw B1-to-B2
  decision. Preserve the original schema, old receipt and distinct acquisition
  chronology; no new admission or rights decision is made.
- [x] Implement and verify four compact v3 metadata-registration receipts,
  pinning reconstruction inputs and code. Reconstructed plans match the
  existing digests; synthetic v4 closure passes, with no scanner suppression.
- [x] Review PBS and MBS privacy context using existing source receipts and
  producer code. The PBS readback does not include sensitivity; source rights
  and classifications do not clear any output. Privacy remains unknown.
- [x] Run affected negative controls and protected CI, and record exact
  post-merge workflow outcomes. The retained focused run passed 154 tests.
  All 28 required contexts passed on PR #1469 head `cb1a6bb8`. The merge
  `f79c1137` produced the following terminal outcomes.

  - Push [Test-Goblin](https://github.com/edithatogo/global-medicines-atlas/actions/runs/43883793561)
    had 28 successful jobs and one skipped job. Existing public Parquet /
    Iceberg REST failed at the explicit payload authorization guard before
    any live MBS fetch.
  - Push Security and Context, Privacy and secrets, and Data-layer Hugging
    Face archive passed. The archive acquisition job was skipped.
  - Scheduled Security and Context passed. Scheduled
    [Source health and schema drift](https://github.com/edithatogo/global-medicines-atlas/actions/runs/43986620240)
    failed while retrieving the prior metadata baseline, before source
    observation. The failure step returned exit 1 without a specific cause
    in the retained log.

  The verification task is complete. Output privacy remains unknown. The
  four projections still require their existing exact-object admission and
  actual consumer evidence. Independent recovery and M-108/M-112 remain
  blocked. The governed recovery CI job records a rehearsal.

### Test-Goblin live MBS dispatch — 22 November 2026

Owner: chat `01a1fc13-09a0-7961-8c2d-388111230f3d`, standard Git worktree
`/Volumes/PortableSSD/GitHub/gma-pr-1469-workflow-receipt`, branch
`codex/test-goblin-manual-mbs`. Scope is the live MBS job's scheduling rule,
its existing test, and the PR #1469 workflow receipt.

- [x] Require manual dispatch with explicit opt-in before scheduling live
  MBS registration and parity. Focused tests and workflow lint pass. Verify
  required checks and the skipped live job in hosted CI. Exact admission,
  actual consumer verification and independent recovery remain required.
