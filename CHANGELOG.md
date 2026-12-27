# Changelog

All notable changes to this project are documented here. This project follows [Semantic Versioning](https://semver.org/).

## [0.1.1] - 2026-12-27

### Fixed

- A number too long to keep its digits, such as a 18-digit id, is no longer turned into a string with the wrong digits. It's reported as an issue instead.
- `enum-case` no longer drops a leading minus, so `"-date"` doesn't become `"date"`.
- JSON Schema: `patternProperties` is checked. Keys it allows were reported as "not allowed" and could lose a `null`.
- JSON Schema: a percent-encoded `$ref` such as `#/definitions/Page%3CUser%3E` is followed instead of skipped.
- A complaint about a key inside a string or number no longer burns through `maxChanges` with fixes that don't help.
- A missing required property named like something on `Object.prototype`, such as `constructor`, is reported.

## [0.1.0] - 2026-10-31

### Added

- `coerce()` and `coerceSync()` for any Standard Schema or JSON Schema.
- Thirteen rules for wrong types, enum case, JSON strings, stray whitespace, arrays and nulls.
- Every fix is reported with its path, old value, new value and rule.
- `skip` and `maxChanges` options.
