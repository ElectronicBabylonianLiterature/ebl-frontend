# Independent code and release review

Two agents who did not implement the migration reviewed the integrated branch against frontend master `633c07e79`. There was no remote PR or review thread. The code review followed the application, package and test entry points. The release reviewer inspected Docker outputs and made loopback HTTP requests. Commit `ff5ac46c4` contains the resulting code corrections.

| Severity | Finding and impact | Resolution and verification |
|---|---|---|
| P1 | CRA distributed dependency license files. The first Vite image omitted them. | Enabled Vite's generated `third-party-licenses.md`. Both rebuilt images serve 290,545 bytes as Markdown, including React 18.3.1, React DOM 18.3.1 and MapLibre 6.13.0 notices. The reviewer found no tested absolute build paths. |
| P2 | The real shutdown test named the prototype `.mjs` config. Linux resolved the typed file by fallback. | Explicitly reference `vite.config.mts`. A focused Linux test observed server startup, termination and successful rebinding of the same port. |
| P2 | Renaming the annotation component to JSX lost the staged JS lint glob. Flat ESLint also required an explicit JSX match. | Updated both staged and full lint, including the flat config. Direct JSX lint ran with zero warnings and the full lint command passed. |
| P2 | Interactive Jest selected changed-file watch even in a source archive without SCM. | Restored the Git/Mercurial check before selecting watch mode. The independent probe observed changed-file watch in Git and watch-all in an archive. |
| P2 | Docker did not expose the documented historical-map build argument. | Accepted the existing public argument. The default image includes the catalog fetch and the explicit false variant omits it. The four configured security headers match on both. |
| P2 | A missing hashed JavaScript file returns HTTP 200 and the SPA HTML, which can fool a rollout health check. | The release procedure requires matching the old chunk's MIME type and bytes across two digests. The operator must rehearse retention and unsaved editor recovery at the actual ingress. |

Both reviewers confirmed their substantive corrections. The default reviewed image differs from the previously browser-tested optimized image by exactly one additional file, the dependency notices, in a complete SHA-256 comparison. The repeated real browser save used the reviewed image. Production approval depends on the external checks in the [release report](release-and-rollback.md).
