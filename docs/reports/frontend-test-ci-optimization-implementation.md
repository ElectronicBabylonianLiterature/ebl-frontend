# eBL frontend test and CI optimization implementation

## Scope and baseline

The isolated `perf/frontend-test-ci-optimization` branch starts from verified `origin/master` `2d8782b76101567c70ff2ab8ef67c4fb34ed10f4`, the same source revision as the historical audit. The original audit and measurements remain in the audit workspace. The historical medians were 17m 01s for successful PR CI and 17m 44s for successful master CI. The exact master run took 23m 07s, with 15m 30s in Jest. The historical warm local medians were 8m 43s for passing serial trials and 4m 27s for the two-worker trial group. Those local results describe the audit container. [Audited Actions run](https://github.com/ElectronicBabylonianLiterature/ebl-frontend/actions/runs/46964151064)

## Changes

The original CI command runs suites serially because it sets both `--runInBand` and `--detectOpenHandles`. Jest 27 also forces serial execution when only open-handle tracing is set. The staged worker command leaves tracing to the full serial diagnostic. The developer command remains serial for smaller machines.

- The existing SHA-pinned Node 24 setup in `test` caches Yarn Classic packages by `yarn.lock`. A separate step loads the native canvas module after the same frozen installation and patch lifecycle. The cache holds Yarn packages outside the installed `node_modules` tree.
- `test:ci:workers` runs two Jest processes with the same 1,536 MiB old-space cap and the same Babel coverage configuration. It exits naturally. The original `test:ci` remains the serial fallback. `test:diag` retains heap logging and `test:diag:handles` runs full coverage and tracing with natural exit. `test:fast` no longer advertises the worker memory option absent from Jest 27.
- The Corpus manuscript-save test uses a per-test manuscript read model that updates only when the existing fake save succeeds. The test still checks the unsaved warning before saving, the saved state, and clearance of the warning. It now also checks the save payload, re-read and persisted Notes value. The production implementation is unchanged.
- The required `test` job, triggers, production and test Docker publishing dependencies, protected check names, CodeQL, GitGuardian and Qlty upload events remain in place. The required job starts on the existing serial command and changes to two workers only after a same-revision hosted comparison.

## Corpus finding

The original fixture returned the pre-save Notes on every GET, including after a successful fake save. A read-after-write assertion reproduced that inconsistency even in a run where the existing assertion passed. Sixty repetitions with the original fixture produced three failures in serial diagnostic mode and three with two workers. On all six failures the save resolved, two manuscript reads completed, the warning was cleared and the editor still showed a draft. The corrected fixture passed 60 of 60 repeats in each mode. The precise React scheduling sequence behind the intermittent symptom remains unverified. These focused probes exercise the scenario and do not replace full covered validation. [Probe measurements](frontend-ci-benchmarks/corpus-save-probes.json)

## Validation and measurements

Local full checks use an offline Debian Linux container with Node 24.22.3, Yarn Classic 1.22.22, a four-CPU quota and 16 GiB memory. The proposed hosted comparison pairs three original-command and three two-worker jobs on fresh `ubuntu-latest` runners using the same commit, frozen dependencies and coverage configuration. The temporary, exact-branch trial jobs are separate from the protected `test` context. They run with read-only repository access.

`yarn lint`, `yarn tsc` and `yarn build:ci-stable` passed. The frozen install applied both existing patches and successfully loaded native canvas.

| Full covered invocation  | Transform cache     |    Wall | Sampled peak process-tree RSS | Result               |
| ------------------------ | ------------------- | ------: | ----------------------------: | -------------------- |
| `yarn test:ci`           | Fresh covered cache | 583.31s |                      1.90 GiB | Passed               |
| `yarn test:ci:workers`   | Fresh covered cache | 286.89s |                      3.44 GiB | Passed, natural exit |
| `yarn test:ci:workers`   | Warm covered cache  | 285.67s |                      3.62 GiB | Passed, natural exit |
| `yarn test:diag:handles` | Warm covered cache  | 523.64s |                      1.76 GiB | Passed, natural exit |

Both fresh-cache commands preloaded discovery with `--listTests` and `--showConfig`. The difference in that local pair is 296.42s, or 50.8% of the original time. Each configuration has one fresh trial. Filesystem state, scheduling history, and host activity limit this comparison. Process-tree RSS sums sampled RSS across descendants and may count shared pages more than once. Cgroup OOM kill counters stayed at zero. The non-forced checks emitted zero teardown, late-console or open-handle warnings. [Local command results](frontend-ci-benchmarks/local-implementation-results.json)

All four trials matched the complete manifest, normalized test identities and statuses, tracked snapshot file hashes, snapshot outcomes, and coverage source locations and zero/nonzero counter outcomes. All 1,125 suites, 9,248 tests and 46 snapshots passed in each trial without skips. All-files coverage was 99.03% statements, 97.48% branches, 98.96% functions and 99.11% lines. The test-support helper supplies one additional covered default-argument branch relative to the original audit. The coverage configuration and gates match master. The raw counters differ across the schedules while source locations and binary outcomes match.

## Hosted status

The first draft uses the existing serial command while the branch-scoped benchmark measures the worker candidate. Replace this status with the hosted results before enabling the candidate.

The required workflow still invokes the original `yarn test:ci`. Hosted worker timing, full PR elapsed, cache hit/miss and inclusive setup/install/save time, hosted memory, external check results and final PR review remain pending. Keep the required serial command until the hosted candidate passes all acceptance criteria. The candidate must pass the six bounded hosted trials before activation.

## Safety and rollback

Fresh protection data confirmed `test`, `docker-build`, `CodeQL`, `GitGuardian Security Checks`, `qlty coverage` and `qlty coverage diff` on master. Parsing and comparing the staged main workflow against master yielded identical jobs, triggers, dependencies and steps after accounting for the two Yarn cache inputs and native canvas check. The independent preflight found no blocker in the Corpus fixture or cache change. It identified a stale-summary edge and a tight job timeout in the benchmark harness. The hosted harness now clears derived summaries before each trial, has a 30-minute outer job limit, and captures observed worker children. Final review still requires the actual hosted results and PR feedback.

The benchmark checks the full discovery manifest, suite and test status multisets, snapshots, Babel source positions and covered/uncovered outcomes, the scoped coverage configuration and worker termination warnings. Case-name comparison strips framework runner stack frames only for four reviewed error-formatted test files and retains raw digests. Execution hit counts can differ while covered locations remain identical. Keep the current global 94% statement, 86% branch, 94% function and 94% line thresholds and all 147 scoped 100% threshold keys. `craco.config.js`, test discovery and snapshots are unchanged.

Revert the required workflow's unit command to `yarn test:ci` to restore the prior execution mode. Remove `cache: yarn` and `cache-dependency-path: yarn.lock` independently to stop Yarn cache restores while retaining the frozen install. Keep the native canvas verification, Corpus fixture correction and diagnostic commands independently reviewable.
