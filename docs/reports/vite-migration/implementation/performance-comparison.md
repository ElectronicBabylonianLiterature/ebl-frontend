# Production and development performance

CRA master `633c07e79` and reviewed Vite `ff5ac46c4` ran on the same Intel Core i9-12900KF host, Docker Desktop Linux / WSL2 6.6.87.2, Node 24.22.3 and Yarn 1.22.22. Each isolated checkout had four CPUs and 8 GiB. Dependency installation was excluded. Timed jobs were serialized after covered Jest. Cold runs cleared bundler caches and outputs. The OS page cache remained warm. Columns show median, observed range and sample size.

## Build and CI steps

| Measure | CRA | Vite |
|---|---:|---:|
| Checked production build, cold (s) | 66.029 (65.357–66.701, n=2) | 31.146 (28.174–34.117, n=2) |
| Checked production build, warm (s) | 35.198 (n=1) | 19.893 (n=1) |
| CI build step, cold (s) | 65.970 (n=1) | 4.662 (n=1) |
| CI build step, warm (s) | 35.284 (n=1) | 4.829 (n=1) |
| Checked cold sampled peak process-tree RSS (MiB) | 4,322.2 (4,310.4–4,333.9, n=2) | 1,685.2 (1,670.5–1,699.9, n=2) |

Both ordinary production commands type-check. CRA CI also type-checks internally. Vite’s CI build runs after a separate TypeScript step. The CI-step timings establish no end-to-end remote CI speedup. RSS sums the process tree at 250 ms intervals and may double count shared pages.

## No-map production artifacts

| Measure | CRA | Vite |
|---|---:|---:|
| Initial static JS raw (bytes) | 3,900,292 | 2,780,186 |
| Initial static JS gzip (bytes) | 1,034,383 | 806,451 |
| Initial static JS Brotli (bytes) | 885,375 | 700,310 |
| All JS files | 29 | 29 |
| All JS raw bytes | 11,408,464 | 11,177,200 |
| All JS gzip bytes | 3,686,304 | 3,784,369 |
| All JS Brotli bytes | 3,231,765 | 3,309,017 |
| All CSS files | 10 | 12 |
| All CSS raw bytes | 534,261 | 496,655 |
| All CSS gzip bytes | 87,823 | 77,990 |
| All CSS Brotli bytes | 79,765 | 70,241 |
| All files | 2,525 | 2,520 |
| All artifact bytes | 85,711,545 | 85,710,739 |
| Image bytes from docker image inspect | 474,115,447 | 436,647,626 |

Both compression measures use level 6 on each file. Initial static JS includes all scripts or preloads referenced by HTML and their static JS imports. The MapLibre worker is counted once in all JS. The runtime images retain their own production defaults. The recorded CRA image includes its production source maps.

## Local development and Jest

| Measure | CRA | Vite |
|---|---:|---:|
| cold startup until HTML (s) | 82.471 (n=1) | 4.321 (n=1) |
| cold startup until fixture render (s) | 83.824 (n=1) | 8.588 (n=1) |
| warm startup until HTML (s) | 11.637 (n=1) | 4.527 (n=1) |
| warm startup until fixture render (s) | 13.071 (n=1) | 7.905 (n=1) |
| TypeScript Fast Refresh, persistent writer (ms) | 1,160 (1,160–1,452, n=3) | 60 (60–67, n=3) |
| Sass update, persistent writer (ms) | 1,206 (1,156–1,209, n=3) | 60 (60–61, n=3) |
| Three-suite Jest sample, cold (s) | 19.867 (n=1) | 21.485 (n=1) |
| Three-suite Jest sample, warm (s) | 8.057 (n=1) | 7.626 (n=1) |

The dev browser blocked outside requests. A loopback TCP relay retained HTTP and HMR WebSockets for both dev servers. For the HMR comparison a persistent writer in each warm checkout applied three TSX and three Sass edits, and the browser checked every 50 ms for their corresponding markers in the original document. The research probe launched a new Docker process per edit. A no-op control had median launch times of 147 ms for CRA and 3,137 ms for Vite, making those original edit timings unsuitable for a bundler comparison. Both methods are preserved in raw data. The Jest sample covers a fragment link, unsaved chapter edits, and a chronology table.

## Production image routes

| Measure | CRA | Vite |
|---|---:|---:|
| /about/library rendered marker (ms) | 640 (612–747, n=3) | 528 (513–542, n=3) |
| /tools/dictionary rendered marker (ms) | 602 (533–607, n=3) | 541 (529–548, n=3) |
| /about/library observed entry and route JS encoded bytes | 1,034,485 (1,034,485–1,034,485, n=3) | 806,457 (806,457–806,457, n=3) |
| /tools/dictionary observed entry and route JS encoded bytes | 1,103,673 (1,103,673–1,103,673, n=3) | 1,260,551 (1,260,551–1,260,551, n=3) |

The static-image probe alternated order across three trials per route in fresh browser contexts. It used the real image on each side with local fixture responses and network isolation. Each marker measures visible local content and excludes hosted authentication, live API latency and real-world network conditions. Library transferred 228,028 fewer encoded JS bytes. Dictionary transferred 156,878 more. The dictionary loads the shared tools route, which also contains the bibliography editor and free-form parser.

For warm restarts we verified that both the internal app port and the external HTTP endpoint were down before starting the process. We recorded the new listener at route render and confirmed the port had been released after shutdown. The raw data retains an invalid preliminary CRA warm observation from an orphaned CRACO server and its superseded Vite counterpart under `discarded`.

## Comparison with the earlier prototype

The earlier PoC measured 23.038 s for one checked cold build and 1,196,389 gzipped entry bytes against CRA’s 48.482 s and 1,034,326 bytes. It recorded 20.456 s versus 74.408 s for cold fixture rendering. The historical library and dictionary markers were 512 and 440 ms for Vite versus 481 and 428 ms for CRA. The implementation separates synchronous CSL output from free-form bibliography input. Its attribution trial lowered the entry from 1,195,987 to 807,984 gzip bytes under the same fixture inputs. The measured final values above use the reviewed implementation and final dependencies.

## Reproduce

The [per-trial observations](benchmark-results.json) include build durations, peak memory, compressed sizes, route timings and same-document refresh measurements. On the investigation host, `vite-implementation-evidence/perf/final-benchmarks.json` retains full process arguments, per-file output, resources and discarded observations. The `run-final.cjs`, `verify-warm.cjs` and `verify-hmr.cjs` drivers there use the probes from `research/vite-migration-frontend`.

Use the two source revisions, quotas, checked caches and public fixture inputs recorded in the raw JSON and original research probes. Run each recorded command from the disposable directory where its lockfile was installed. For browser trials provide a headless Chromium binary and puppeteer-core. Raw per-run output includes file sizes, gzip/Brotli, route resources, peak memory, process exit status, startup and all HMR trials. Allocation of individual files may vary with public build values. Local file system locations and ports in reproduction commands are specific to this workspace.
