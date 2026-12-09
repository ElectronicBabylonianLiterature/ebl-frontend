# Search request lifecycle on representative local data

The two frontends used the same local API at 767f45105a3bd9f542e03d3b629f9a2472af8d72. The control used frontend master 633c07e79d9e189134c0583ef741c78d8c0b7391. Both started with `yarn start` in the retained Node 24.22.3 Dev Container environment, with identical dependency lockfiles and Chrome 158.0.8127.108. Each interaction sequence started with a fresh browser context. API and database caches were warm and other backend measurements shared the machine.

The order was control, candidate, candidate, control. Each paired cell lists individual observations. Counts include supporting endpoints and transport failures.

| Desktop workflow | Control | Candidate |
| --- | ---: | ---: |
| All API requests | 33 / 23 | 20 / 20 |
| Library searches | 4 / 4 | 5 / 5 |
| Corpus searches | 6 / 6 | 1 / 1 |
| Supporting requests | 23 / 13 | 14 / 14 |
| Chapter display requests | 4 / 4 | 2 / 2 |
| Score detail requests | 12 / 3 | 6 / 6 |
| Repeated URLs | 2 / 2 | 1 / 1 |
| Browser-aborted requests | 3 / 8 | 2 / 2 |
| Completed API response body bytes | 5,130,401 / 4,480,961 | 4,480,000 / 4,480,000 |
| First useful Library preview, ms | 4,097 / 3,928 | 4,208 / 3,916 |
| Corpus tab summary, ms | 274 / 294 | 920 / 911 |
| First useful Corpus result, ms | 1,114 / 309 | 965 / 920 |
| Library tab revisit to usable preview, ms | 340 / 313 | 301 / 400 |
| Final replacement to usable preview, ms | 5,861 / 6,026 | 5,809 / 5,688 |
| Back to abandoned query, ms | 713 / 747 | 4,529 / 4,929 |
| Forward to completed query, ms | 686 / 691 | 675 / 763 |
| Last observed completed API response from workflow start, ms | 14,526 / 13,835 | 16,411 / 15,995 |

The candidate saved thirteen requests in one run and three in the other. The Corpus summary starts loading on activation. Returning to the canceled Library query incurred a fresh request, while the completed forward page came from cache. Delaying chapter hydration to the viewport preserved automatically expanded scores. Scores fetched for nearby chapters vary with response order and scrolling. Response body bytes exclude incomplete transfers and headers. These four runs support a workload comparison. They do not establish latency percentiles, database cancellation, or production performance.

All four sequences displayed 2,753 Library hits across 1,416 documents for the initial query and 45 Corpus variants across 22 chapters. Expansion, replacement, back and forward displayed the expected results, including 87,628 and 172,662 Library hits on the history pages. The separate 390 by 844 browser run verified a Corpus deep link with zero Library searches, keyboard navigation to Library with focus on the active tab, second Library page and restoration of the first page. Account and permission transitions used service fixtures. Real migrated media and authenticated browser sessions were unavailable.

## Review regressions

A separate Chrome check held chapter display responses until after navigating from Corpus back to Library. The prior Library expansion survived navigation, no score requests started while Corpus was hidden, and the chapter display resumed on revisiting Corpus. Affected component tests also verified that hiding a pending display released its subscriber.

Real Auth0 adapter tests with fixture tokens verified that removing an OAuth scope alongside unchanged permissions cleared completed queries and mounted examples in search and Dictionary results. Further cases covered permission removal, idle expiry and narrow-to-broad-to-narrow transitions during an outstanding search. These checks used local tokens and simulated transport.

## Final desktop and mobile recheck

After the authorization and hidden-preview corrections at `2cf80c86`, a new
control, candidate, candidate, control sequence used the same local API. The
following test-only integration commit preserves that application code.

| Complete workflow metric | Control | Corrected candidate |
| --- | ---: | ---: |
| API requests | 33 / 33 | 20 / 20 |
| Main / supporting requests per run | 10 / 23 | 6 / 14 |
| Repeated URLs / aborted requests per run | 2 / 3 | 1 / 2 |
| Completed API response bytes per run | 5,130,401 | 4,480,000 |
| First useful Library preview, ms | 4,071 / 3,872 | 3,811 / 3,995 |
| Corpus summary on activation, ms | 320 / 322 | 939 / 939 |
| First useful Corpus result, ms | 663 / 1,174 | 948 / 946 |
| Back to abandoned search, ms | 770 / 761 | 4,844 / 4,350 |
| Forward to completed search, ms | 690 / 677 | 645 / 645 |
| Last observed completed API response, ms from workflow start | 14,088 / 14,212 | 16,180 / 15,716 |

All expected result summaries matched. The mobile deep link, tab focus,
pagination and history checks also passed on the corrected candidate.

## Reproduction

Use an isolated representative backend listening on 127.0.0.1:8001. Set the frontend's REACT_APP_DICTIONARY_API_URL to that origin before starting the Dev Container development server. Run each script from an environment with Playwright's chromium API and Chrome available. PLAYWRIGHT_CORE can specify the installed playwright-core package and CHROME_EXECUTABLE the Chrome executable. The scripts allow requests only to the frontend origin and the loopback API.

```sh
node browser.cjs 3000 desktop-trace.json
node mobile.cjs mobile-trace.json 3000
node delayed-display.cjs delayed-trace.json 3000
```

`browser.cjs` extends the retained representative follow-up browser sequence with Playwright response body sizes. The JSON files record request paths, errors, request and response times, and visible result summaries. Keep raw traces local to the benchmark.
