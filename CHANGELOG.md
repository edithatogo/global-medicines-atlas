# Changelog

All notable changes are recorded here. The format follows Keep a Changelog and
the project uses Semantic Versioning once stable release qualification begins.

## Unreleased

- Update the locked filelock dependency and import MeteorJSON directly for
  JSON serialization. Reinstall the locked environment. The Bronze scale
  receipt identifies the new library and preserves the speedup field name.
- Compare the ANVISA medicines CSV header when the server labels the file as
  binary. Preserve the visible mismatch on the reviewed transition from
  run 44984005223. Historical header parity remains unknown.

## [1.0.0] - 2026-11-14

This is a scoped software-only release of the Python package, CLI, read-only
API, Atlas and export tooling. It uses existing public archives and adds no
datasets. Australian federation requirements M-105 through M-112 remain open;
full historical coverage, a production service and clinical suitability are
not claimed.

### Security

- Update OpenTelemetry API to 1.45.2 and preserve locked dependency auditing.

## [1.0.0rc1] - 2026-08-01

This release candidate packages the independently reviewed global comparison
engine, evidence model, representative country adapters, read-only interfaces,
and maximal Test-Goblin quality harness. Live-source coverage and public derived
datasets remain separately qualified and are not claimed by this release.

### Added

- Evidence-first global medicines data platform and country-adapter framework.
- GitHub governance, dependency-review, source-onboarding, and incident controls.

### Security

- Immutable GitHub Action revisions and dependency-diff review.
