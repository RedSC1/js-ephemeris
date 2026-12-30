# Changelog

## 1.6.0

- Use Taiyin C++ 1.6.0 (C ABI 11), including local-midnight TT comparisons and an optional `utcBoundaryEndJd` for fixed-offset lunar calendars.
- Adopt the updated future ΔT forecast and preserve fractional-day precision in distant new moon searches.
- Add leap-second-preserving UtcDateTime conversions and HamburgPlanet IDs for explicit TKC1 loading.

## 1.4.1

- Upgrade the native WebAssembly core to Taiyin C++ 1.4.1 (C ABI 11),
  including solar eclipse map geometry, future ΔT prediction, and UTC civil
  calendar day-boundary fixes. Synchronize all three packages.

## 1.4.0

- Upgrade the shared WebAssembly core to the published Taiyin C++ 1.4.0 (C ABI 11).
- Add geometric and sidereal house options, lunar tidal acceleration model selection,
  reference-epoch ayanamsha registration and precise local eclipse visibility.
- Validate the pinned core notice as an immutable package input.
- Align all three npm package versions with the native core.

## 1.1.2 — 2026-10-21

- Use absolute GitHub links in both languages of all three package READMEs, fixing npm links to root documentation, translations, changelogs and license notices.
- Add offline tracked-file checks, online HTTP link checks and installed-package README link validation.
- Synchronize package versions and core peer dependencies at 1.1.2. No calculation or API changes; the C++ core remains at v1.1.0.

## 1.1.1 — 2026-10-21

- Correct the English and Chinese npm READMEs: remove stale pre-publication wording and update installation examples.
- Synchronize all three package versions and extension peer dependencies at 1.1.1.
- Documentation and package metadata only; calculation APIs and the pinned Taiyin C++ 1.1.0 core are unchanged.

## 1.1.0 — 2026-10-20

- Split the npm distribution into `js-ephemeris`, `js-bazi` and `js-ziwei`, matching the Dart package boundaries. Optional imports augment the existing context; extensions share one core/Wasm and do not duplicate binaries.
- Verify core-only, each extension separately, and combined offline installs, including installed TypeScript consumers and lifecycle checks.
- Prepare public npm metadata for all three packages, with explicit registry/access, monorepo source directories and matching core peer dependencies. The tooling workspace remains private and CI does not publish.
- JavaScript/TypeScript bindings to the Taiyin C++ 1.1.0 WebAssembly core,
  shared by Node.js, browsers and Workers. Initialization is asynchronous;
  calculations are synchronous and return named `{ value, flags }` results.
- Planetary and fixed-star positions, observed coordinates, time scales,
  solar/lunar eclipses, astronomical searches and astrology extensions.
- Chinese calendars, solar terms, four pillars, BaZi and Ziwei, including
  chart clocks, reverse lookup, custom catalogs and rule options.
- Caller-owned runtimes and contexts, typed errors, explicit UTC/EOP estimate
  policy, and `Uint8Array` loading for external ephemerides and other resources.
- Verified npm packaging pinned to an immutable public C++ revision and
  Emscripten 6.0.12, with artifact hashes and bundled third-party/runtime notices.
- Installed-package tests for Node, browser engines, independent Workers and
  Vite development/production builds. A compatibility CI workflow builds Wasm
  once and reuses its artifacts across test jobs; it never publishes packages.

Original binding code is MPL-2.0; third-party materials retain their notices.
Precise DE datasets and fixed-star catalogs are not bundled or downloaded.

### Upgrade from 0.0.x

The earlier pure-JavaScript API is not compatible with the WebAssembly API.
Adapt imports and calculations using the current README and API guides.
The earlier releases retain their original Apache-2.0 license in Git history.
