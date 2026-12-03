# Dependency remediation — audit follow-up

On 3 December 2026, the initial full dependency audit reported 20 vulnerable package entries (6 moderate, 12 high, 2 critical). The production-only audit reported zero. The audit follow-up keeps Newman 6.2.3 and the application React/MongoDB dependency declarations, and applies explicit root overrides to compatible corrective releases.

The selected overrides update cross-spawn 7.1.2, Handlebars 4.7.10, lodash 4.18.1, node-forge 1.4.4, httpntlm 1.8.15, jose 4.15.9 for old major versions, flatted 3.5.1, qs 6.17.1, underscore 1.13.8 and UUID 11.1.1 for older versions. The Postman runtime 7.57.0, sandbox 6.9.0 and collection 5.3.1 are updated together: mixing the modern runtime with the older SDK caused a real `event.script.isEmpty` incompatibility during the isolated smoke check, so that mismatched state was not retained.

After the corrective dependency resolution, the full audit reports **six remaining package entries: five high and one moderate; zero critical**. Production remains **zero known vulnerabilities** at this observation. This is a package-advisory count, not a count of demonstrated exploitable CIRS HTTP endpoints.

## Why six entries remain

The remaining alerts derive from two unresolved upstream dependencies and their parent-package chains:

- Postman Collection 5.3.1 still uses Faker 5.5.3 and imports `@faker-js/faker/locale/en`, with old `name`, `address`, `random` and `datatype` APIs. Forcing Faker 10 would break the SDK instead of providing a supported security update.
- Newman 6.2.3 imports CSV Parse 4 as a callable CommonJS module. The patched CSV Parse 7 API exports `parse`; forcing its major version would break iteration-data loading.
- Newman, Postman Collection, Runtime and Sandbox are consequently included as affected parent packages in npm's report. No claim is made that these alerts disappeared.

`npm audit fix --force` recommends a major Newman downgrade in the observed report. That downgrade was not applied. Nor were alerts hidden with audit exclusions or dependencies moved outside the audit to make the count look clean. Resolving the two remaining upstream incompatibilities needs a supported upstream release or a separately reviewed tooling replacement; it remains open work tracked as SCRUM-35.

## Compatibility evidence

An isolated Newman smoke run after the update exercised two CSV iterations, HTTP requests, Postman dynamic first-name variables and sandbox assertions: **two requests and six assertions passed**. It used a local HTTP server with generated fixture data, no `.env`, MongoDB or Atlas.

The retained authenticated `CIRS_Lab6_Full.postman_collection.json` was then replayed against the follow-up workspace with the updated dependency tree: **54 requests and 156 assertions passed, zero failures**. That replay used an explicitly named `cirs_test_newman_*` MongoDB replica set, the real Express application, a dynamic loopback port and demo fixtures; it did not read an environment file or contact Atlas. The temporary server/database were cleaned after the run. The coordinator must still check the final frozen source/CI before publication, because later code changes are not covered by an earlier execution.

Run `npm ci` to reproduce the lockfile, `npm audit --json` for all tooling and `npm audit --omit=dev --json` for production. Record the date and source commit of future results. This file is a transparent remediation record, not an exemption or a vulnerability-free certification.

The remaining advisories are [@faker-js/faker](https://github.com/advisories/GHSA-qxc2-j82w-r537), [csv-parse](https://github.com/advisories/GHSA-8cw4-87c7-c6xx). Version and audit observations above were obtained from the npm registry on 3 December 2026; later advisory databases may differ.
