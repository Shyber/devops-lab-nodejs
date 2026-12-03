# CIRS — acceptance evidence and remaining human checks

This is the current MongoDB/React acceptance index. The earlier SQLite document is preserved as [historical Lab 6 evidence](history/ACCEPTANCE_LAB6.md). A new source change needs its own verification; old screenshots and counts keep their dates and source versions.

## Functional scope

| Area | Behavior to verify |
| --- | --- |
| Authentication | bcrypt; signed 30-minute sessions; logout/password-change revocation; current role/inactive account; browser memory-only token and re-login after refresh. |
| Setup | Local first administrator; successful creation is not repeated after failed auto-login; concurrent setup completion leads to sign-in. |
| Accounts | Uniqueness, last-admin/open-assignment guards; self role updates refresh navigation; demoted profiles are no longer active assignment targets. |
| Reporting | Guided form, validation, authenticated reporter/defaults, atomic history, foreign-ID 404. |
| Lists | Page 1/20 default, max 50; response arrays and total/page headers; filtered scope and owner privacy; visible reporter/assignee; deletion keeps page totals consistent. |
| Triage | Assignment, priority, permitted lifecycle, public resolution/rejection reason and final-state refusal. |
| Comments/history | IT-only note privacy, immutable history, actor/time/old/new, transaction rollback. |
| Categories | Case-insensitive uniqueness; deactivation preserves existing reports. |
| Demo isolation | Reject fixture writes to a client-like database; allow explicitly named isolated demo/test targets. |
| UI | React `/ui/`, build/deep links, truthful loading/error/empty states, controlled-form recovery; legacy `/app/` maintained. |

## Dated evidence already observed

The Lab 8 main commit `e64ef4e002632bfb690cd755ecf6ef39c251863d` passed [CI run 47136594580](https://github.com/Shyber/devops-lab-nodejs/actions/runs/47136594580): 254 backend tests and ten Playwright tests. These counts describe the pre-audit delivery, not a result inferred for future changes.

On 3 December 2026, the second audit compared the tested source files to that commit and ran isolated local checks:

| Criterion | Observed result and scope |
| --- | --- |
| NFR-02 | 100 reports created by five USER accounts; five distinct ANALYST clients each performed ten global list and ten detail requests. All 50 lists and 50 details completed under 3 s. List p95=225 ms/max=252 ms; detail p95=145 ms/max=164 ms. |
| NFR-06 | Chrome 158.0.8127.38, Edge 158.0.4370.45 and Firefox 159.0 each passed ten functional tests, zero failure/skip/flaky and zero unhandled page error. Initial viewport 1366×768 plus the existing mobile check. |
| NFR-07 | Three distinct application processes; real MongoDB stop/restart with a new PID and unchanged storage. All 100 incidents plus the selected comment and two history records persisted; existing session remained valid. |

Machine: Windows x64, Intel i7-11800H, 16 logical CPUs, 31.73 GiB RAM, Node 24.22.3, MongoDB 8.2.6. Requests include HTTP response-body parsing; warm-up and seeding are excluded. The tests used a disposable local replica set, no `.env`, Atlas or real customer accounts. This establishes local scenario evidence, not remote latency, crash/power-loss tolerance, exhaustive browser compatibility or accessibility certification.

The audit source identified concrete defects despite those passing scenarios. The follow-up branch adds targeted regression checks; report the new run/commit rather than renaming the original evidence. Local audit proof sources are `software_audit_20261203/second/perf-persistence.json`, `browsers.json` and the independent review result; these references identify the retained workspace records, not files claimed to exist inside this Git repository.

## Audit follow-up local verification: 3 December 2026

The working branch `fix/SCRUM-34-lab8-audit-followup` (remediation SCRUM-34) passed 278 backend tests across 22 files: 59 unit and 219 integration tests. Coverage was 92.8% lines, 89.85% branches, 92.48% functions and 91.7% statements. The expanded browser suite passed 15 tests each in Chrome, Edge and Firefox. The retained authenticated Newman collection passed 54 requests and 156 assertions. These are local results for the follow-up working source, not a claim that the changes are merged or that future PR CI has passed.

The full dependency audit decreased from 20 to six affected package entries; production remained zero. The remaining upstream tooling debt is tracked as SCRUM-35 and described in [DEPENDENCIES](DEPENDENCIES.md).

## Commands

From the root run `npm run lint`, `npm run practice`, `npm run modules`, `npm run test:coverage`, `npm run build:frontend` and `npm run test:e2e`. Backend integration tests and browser tests prepare isolated MongoDB replica sets. CI enforces all four 80% backend coverage gates. Existing Postman collections retain their original execution provenance; a new Newman replay must name its source version and isolated database.

## Still requiring genuine human evidence

The novice-use criterion (<2 minutes without help), actual Sprint 2 planning/work/review/retrospective and daily-board adoption remain pending genuine human evidence; use [the recording template](HUMAN_VALIDATION.md). The DVL submission receipt was verified privately on 3 December 2026; its details remain private and grading is not inferred. Do not invent meetings, attendance, timings or approvals.
