# Vite implementation

The frontend runs on Vite 8.4.2 with the React plugin 6.3.1, React and React DOM 18.3.1, TypeScript 5.9.3, Sass 1.97.3, Node 24 and Yarn Classic 1.22.22. The implementation branch is `feature/vite-migration`, based on frontend master `633c07e79d9e189134c0583ef741c78d8c0b7391`. Its source is independently reviewable from the preserved prototype `b5bb2eaed80cb749c3758a653e36121eda2b836d`.

| Area | Behavior |
|---|---|
| Browser build | Root HTML uses the original React entry. Vite resolves the existing TypeScript paths, processes Sass/PostCSS and produces `build/static/`. Seven scholarly font references use resolvable source paths. The annotation component uses JSX, browser code uses a browser global, and MapLibre loads its same-origin worker as a URL asset. |
| Public settings | The shared loader preserves existing shell and dotenv precedence. Ten named browser inputs are explicitly substituted. The default development port remains 3000. HTTPS supports a generated certificate or the existing certificate/key pair. API traffic continues to use the configured public URL. |
| Developer and CI checks | Standalone Jest 27.5.1 owns its Babel, jsdom, asset transformations, coverage and watch configuration. CI still runs separate lint, TypeScript and two-worker covered Jest checks. The ordinary production build includes type-checking. |
| Dependencies | Removed react-scripts, CRACO, eject, obsolete resolutions and both CRA patches. Retained the independently used Babel/ESLint presets, browser stream support and patch-package. A version-pinned DOCX 5.5.0 patch uses the global object directly under the original CSP. |
| Bundle cost | Rendering known CSL data imports the formatting plugins. Free-form bibliography editing still loads the full Citation.js parser. All four formatting paths retained their outputs in the browser fixture. |
| Production image | The checked Docker build serves static files on port 5000 and includes a third-party notice file. See the release report for external asset retention, source maps and rollback. |

Backend master `325ed59f780c925c0b42956dedf085fa1503f320` served real revision-checked writes through Falcon into disposable MongoDB. Auth0, bearer headers, URL encoding and API data shapes did not require a backend change. Real hosted identity and deployment ingress remain operator checks.

The work is intended for one frontend PR after lead review. Compare changes with open frontend PR #835 before merging its overlapping tooling or README changes. Keep the React major upgrade under #806 separate.

[Validation results](validation-results.md) · [Performance](performance-comparison.md) · [Acceptance ledger](acceptance-ledger.md) · [Independent review](independent-review.md) · [Release and rollback](release-and-rollback.md)
