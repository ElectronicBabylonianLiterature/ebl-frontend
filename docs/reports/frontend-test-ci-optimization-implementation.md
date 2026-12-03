# eBL frontend test and CI optimization implementation

## Scope and baseline

The isolated `perf/frontend-test-ci-optimization` branch starts from verified `origin/master` `2d8782b76101567c70ff2ab8ef67c4fb34ed10f4`, the same source revision as the historical audit. The original measurements remain in the audit workspace. [Archived audit](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/blob/ea85b96257d6d7d5a8825e299cd6b90841557fe7/docs/reports/frontend-test-ci-performance-audit.md) The historical medians were 17m 01s for successful PR CI and 17m 44s for successful master CI. The exact master run took 23m 07s, with 15m 30s in Jest. The historical warm local medians were 8m 43s for passing serial trials and 4m 27s for the two-worker trial group. Those local results describe the audit container. [Audited Actions run](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/actions/runs/46964151064)

## Changes

The original CI command runs suites serially because it sets both `--runInBand` and `--detectOpenHandles`. Jest 27 also forces serial execution when only open-handle tracing is set. The staged worker command leaves tracing to the full serial diagnostic. The developer command remains serial for smaller machines.

- The existing SHA-pinned Node 24 setup in `test` caches Yarn Classic packages by `yarn.lock`. A separate step loads the native canvas module after the same frozen installation and patch lifecycle. The cache holds Yarn packages outside the installed `node_modules` tree.
- `test:ci:workers` runs two Jest processes with the same 1,536 MiB old-space cap and the same Babel coverage configuration. It exits naturally. The original `test:ci` remains the serial fallback. `test:diag` retains heap logging and `test:diag:handles` runs full coverage and tracing with natural exit. `test:fast` no longer advertises the worker memory option absent from Jest 27.
- The Corpus manuscript-save test uses a per-test manuscript read model that updates only when the existing fake save succeeds. The test still checks the unsaved warning before saving, the saved state, and clearance of the warning. It now also checks the save payload, re-read and persisted Notes value. The production implementation is unchanged.
- The required `test` job, triggers, production and test Docker publishing dependencies, protected check names, CodeQL, GitGuardian and Qlty upload events remain in place. The final `test` job uses `yarn test:ci:workers` after the hosted comparison. The unit test step has a 23-minute timeout.

## Corpus finding

The original fixture returned the pre-save Notes on every GET, including after a successful fake save. A read-after-write assertion reproduced that inconsistency even in a run where the existing assertion passed. Sixty repetitions with the original fixture produced three failures in serial diagnostic mode and three with two workers. On all six failures the save resolved, two manuscript reads completed, the warning was cleared and the editor still showed a draft. The corrected fixture passed 60 of 60 repeats in each mode. The precise React scheduling sequence behind the intermittent symptom remains unverified. These focused probes exercise the scenario and do not replace full covered validation. [Probe measurements](frontend-ci-benchmarks/corpus-save-probes.json)

## Validation and measurements

Local full checks use an offline Debian Linux container with Node 24.22.3, Yarn Classic 1.22.22, a four-CPU quota and 16 GiB memory. The hosted comparison paired three original-command and three two-worker jobs on fresh `ubuntu-latest` runners using the same commit, frozen dependencies and coverage configuration. The temporary trial workflow ran with read-only access and was removed before activation.

`yarn lint`, `yarn tsc` and `yarn build:ci-stable` passed. The frozen install applied both existing patches and successfully loaded native canvas.

| Full covered invocation  | Transform cache     |    Wall | Sampled peak process-tree RSS | Result               |
| ------------------------ | ------------------- | ------: | ----------------------------: | -------------------- |
| `yarn test:ci`           | Fresh covered cache | 583.31s |                      1.90 GiB | Passed               |
| `yarn test:ci:workers`   | Fresh covered cache | 286.89s |                      3.44 GiB | Passed, natural exit |
| `yarn test:ci:workers`   | Warm covered cache  | 285.67s |                      3.62 GiB | Passed, natural exit |
| `yarn test:diag:handles` | Warm covered cache  | 523.64s |                      1.76 GiB | Passed, natural exit |

Both fresh-cache commands preloaded discovery with `--listTests` and `--showConfig`. The difference in that local pair is 296.42s, or 50.8% of the original time. Each configuration has one fresh trial. Filesystem state, scheduling history, and host activity limit this comparison. Process-tree RSS sums sampled RSS across descendants and may count shared pages more than once. Cgroup OOM kill counters stayed at zero. The non-forced checks emitted zero teardown, late-console or open-handle warnings. [Local command results](frontend-ci-benchmarks/local-implementation-results.json)

All four trials matched the complete manifest, normalized test identities and statuses, tracked snapshot file hashes, snapshot outcomes, and coverage source locations and zero/nonzero counter outcomes. All 1,125 suites, 9,248 tests and 46 snapshots passed in each trial without skips. All-files coverage was 99.03% statements, 97.48% branches, 98.96% functions and 99.11% lines. The test-support helper supplies one additional covered default-argument branch relative to the original audit. The coverage configuration and gates match master. The raw counters differ across the schedules while source locations and binary outcomes match.

## Hosted comparison

All six jobs passed on branch commit `ea85b96257d6d7d5a8825e299cd6b90841557fe7` with Node 24.22.3, Yarn Classic 1.22.22, Jest 27.5.1 and four available CPUs. The matrix used fresh runners without setup-node cache restores and primed test discovery. Every job matched the full test manifest, case and suite outcomes, snapshot file hashes, snapshot outcomes, Babel source and covered/uncovered locations, and the 147 scoped coverage gates. Raw counter hit counts varied while covered locations remained identical. [Benchmark workflow](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/actions/runs/47156047290) · [Hosted measurements](frontend-ci-benchmarks/hosted-implementation-results.json)

| Hosted mode     | Jest wall by trial        |  Median | Sampled peak process-tree RSS | Passed |
| --------------- | ------------------------- | ------: | ----------------------------- | -----: |
| Original serial | 592.71s, 933.17s, 923.19s | 923.19s | 1.94–1.99 GiB                 |    3/3 |
| Two workers     | 373.15s, 399.26s, 366.19s | 373.15s | 3.56–3.69 GiB                 |    3/3 |

The observed median fell by 550.04s (59.6%). The fastest serial run used image build `20261122.9.1`. The other five used `20261129.15.1`, where two serial runs had a 928.18s median and three worker runs had a 373.15s median. CPU models varied, including within the same-image subset. This comparison measures the rollout on the standard hosted runner pool. The fixed-hardware fresh-cache local pair provides separate evidence for the worker effect. Every worker run observed two Jest children, 249–258% aggregate CPU use, zero OOM kills, clean natural exit and zero teardown warnings. RSS sums sampled process memory and can count shared pages more than once.

The [staged required CI](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/actions/runs/47156060674) passed all six protection contexts with the serial command. Full CI elapsed was 20m 29s and the Unit Tests step took 970s. The Yarn archive cache missed and saved 228,634,254 bytes. Setup, frozen install and cache save took 4s, 71s and 7s respectively, totaling 82s. Native canvas loaded and both patches applied. The final full CI time, cache-hit timing, and current required check states are tracked on [PR #875](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/pull/875).

## Safety and rollback

Fresh protection data confirmed `test`, `docker-build`, `CodeQL`, `GitGuardian Security Checks`, `qlty coverage` and `qlty coverage diff` on master. Parsing and comparing the staged main workflow against master yielded identical jobs, triggers, dependencies and steps after accounting for the two Yarn cache inputs and native canvas check. The independent preflight found no blocker in the Corpus fixture or cache change. It identified a stale-summary edge and a tight job timeout in the benchmark harness. The hosted harness now clears derived summaries before each trial, has a 30-minute outer job limit, and captures observed worker children. The historical report copy was removed from the final change set because its original companion datasets are held in the audit workspace. The archived audit link keeps the text accessible without adding incomplete relative links to the final PR.

The benchmark checks the full discovery manifest, suite and test status multisets, snapshots, Babel source positions and covered/uncovered outcomes, the scoped coverage configuration and worker termination warnings. Case-name comparison strips framework runner stack frames only for four reviewed error-formatted test files and retains raw digests. Execution hit counts can differ while covered locations remain identical. Keep the current global 94% statement, 86% branch, 94% function and 94% line thresholds and all 147 scoped 100% threshold keys. `craco.config.js`, test discovery and snapshots are unchanged.

Restore the required workflow's unit command to `yarn test:ci` to return to serial execution. Keep the 23-minute cap or adjust it separately using observed serial runtimes. The temporary comparison workflow was removed, so reverting the entire activation commit would also restore that workflow. Remove `cache: yarn` and `cache-dependency-path: yarn.lock` independently to stop Yarn cache restores while retaining the frozen install. Keep the native canvas verification, Corpus fixture correction and diagnostic commands independently reviewable.
