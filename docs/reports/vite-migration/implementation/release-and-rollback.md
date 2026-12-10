# Release and rollback

The deployment unit is the existing static frontend image. The build stage runs TypeScript and Vite. The runtime serves `build/` on port 5000 with `serve -s` and the repository's `public/serve.json`. The external ingress owns the API prefix and the Auth0 tenant owns its redirect allowlist. No API or database migration accompanies an image change.

## Before rollout

1. Retain the immutable digest of the previous working frontend image and its public build configuration. Verify that the tagged release can be restored by digest through the established deployment system. Registry and ingress ownership sit outside this repository.
2. Verify the full covered Jest run, dependency installation, type-check, lint and production-image results in the validation report. Review the compressed entry and total JS costs. Two read-only routes passed on Chromium 109 and Firefox 120. Check the editing and map workflows at the agreed browser floors, including Edge 119, Safari/iOS 15.6 and required physical devices.
3. Use an authorized staging account and disposable scholarly data to exercise the actual ingress, hosted Auth0 login and logout, restricted routes, permission denial, expired-session behavior, and a revision-checked save followed by reload. Check the environment-specific API prefix, IIIF delivery, populated media, findspots, map overlays and same-origin worker under the exact production CSP.
4. Have a researcher check keyboard editing, scholarly glyphs, annotation, lemmatization and exports. Confirm a dirty chapter retains its edits if an old tab requests a chunk after deployment. Obtain operator and researcher signoff.

## Asset and source-map policy

The default production build omits JavaScript source maps. If Sentry needs symbolication, the operator should approve a separate private upload and removal step before static files are published. Do not copy secret material into browser configuration. Only the named public inputs in the Vite config are available to application code.

A previous tab can request a hashed lazy chunk after its image is retired. The local static server returns the SPA HTML with HTTP 200 for a missing asset. Across two image digests, request the old chunk URL and verify its JavaScript MIME type and original bytes. Keep previous hashed assets available for the agreed rollout window at the ingress or asset store. Confirm HTML revalidation and cache headers there. If that retention is unavailable, coordinate the deployment with active editors and verify a recovery path that preserves their unsaved text. The application does not automatically reload a dirty editor.

## Restore service

Restore the previous frontend image digest with its matching public configuration using the existing release process. Check the root, a direct fragment with escaped characters, a protected chapter, a same-origin worker and both the HTML and a referenced JavaScript file through the actual ingress. Keep compatible old assets during rollback as well. A frontend rollback cannot undo a researcher save.
