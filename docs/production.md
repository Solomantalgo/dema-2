# Dema production build and enquiry delivery

The Vite, React and TypeScript site has prerendered `/services/`, `/languages/`, `/about/`, `/team/`, `/events/`, `/contact/` and `/privacy/` routes. `npm run build` writes HTML and assets to `dist/`. Vercel serves those pages and runs the same-origin `/api/enquiry` Node function in `api/enquiry.mjs`. The standalone `npm start` server remains available for local testing.

## Local run

Use Node 22 or newer. Run `npm install`, `npm run build`, then `npm start`. Open `http://127.0.0.1:5190/`. The Vite development server does not provide `/api/enquiry`; test the form against the Node server. Run `npm test` and `node qa/production-api-check.mjs` for automated checks.

## Make delivery

The owner-controlled [Dema website enquiries scenario](https://eu1.make.com/3960955/scenarios/9117305/edit) is active. Its path is **Custom webhook → filter requiring `emailHtml` → Gmail Send an email → Webhook response**. Gmail sends from `demalanguage86@gmail.com` to **both** `info@demalanguages.com` and `demalanguage86@gmail.com`. The previous personal test recipient has been removed. The email subject includes the requested service. The server creates escaped, Dema-branded HTML, and Make maps `emailHtml` as the raw HTML body. The sender connection may need reauthorization by June 9, 2027.

The response module comes after Gmail and returns HTTP 200 with JSON `{"delivered":true}` only when Gmail succeeds. Do not replace it with Make's default `200 Accepted`, which confirms queueing rather than sending. The site rejects a queue-only response. A timeout may occur after Gmail sends; check Make and the inbox before retrying to avoid a duplicate.

On December 11, 2026, a synthetic POST through the Vercel preview function returned `{"delivered":true}`. The branded email reached `demalanguage86@gmail.com`; Gmail displayed both requested recipients in the To field. A synthetic form submission from the public Vercel production alias also returned explicit delivery success. Receipt of that production test in the inboxes, and receipt inside the `info@demalanguages.com` mailbox, have not been independently checked; the owner should confirm both.

## Vercel configuration

The project is `kisense-solomons-projects/dema-2`. `vercel.json` points to `dist/`; Vercel discovers `api/enquiry.mjs` as a Node function. Keep `MAKE_WEBHOOK_URL` encrypted in Vercel Preview and Production environments and in ignored `.env.local` locally. Never put it in a `VITE_` variable, source control, screenshots, or client code. The Vercel function derives the expected HTTPS origin from its request host. If a custom domain is attached, an explicit `PUBLIC_ORIGIN` may be set to that exact origin. The local server uses `PUBLIC_ORIGIN=http://127.0.0.1:5190`.

The endpoint validates and size-limits fields, rejects a honeypot and foreign origins, and requires explicit Make success. It also has a per-process rate limit. Vercel's published firewall rule **Limit website enquiries** supplies a shared edge limit: five requests per ten minutes per IP to the exact `/api/enquiry` path. Keep this rule enabled. File uploads are unavailable. Avoid retaining personal details in logs and review Make execution-data retention with the owner.

Deployment: run `npm run build`, `npm test`, and the API check; deploy with `vercel --prod --yes` or push the reviewed main branch if Git integration is active; inspect the production URL and submit a synthetic form enquiry. The Vercel preview URL may require team authentication. Roll back through Vercel's prior deployment if needed. `demalanguages.com` is not attached to this Vercel project; it now serves the React build from cPanel after the owner's 2026-12-12 request. Continue the content, privacy, and inbox reviews.

## CPanel deployment

The CPanel target uses static Vite output and a same-origin PHP enquiry endpoint. This is required because CPanel is not currently using a Node.js application.

### Current release state — December 12, 2026

| Item | Observed state |
| --- | --- |
| Source | `main`; `npm ci`, `npm test`, then `npm run build` produce `dist/` and prerendered route HTML. Commit `b957cdb` changes the displayed team name to **Dr. Deo Kawalya** on the homepage and Team page, the portrait alt text, and the Team page description. It was pushed and passed the build and six tests. |
| Live frontend | Push run #13 from `c065288` deployed successfully. The workflow compared live `index.html` with its build and checked that GET `/api/enquiry` returns 405. Direct public requests returned HTTP 200 for Home, Team, Services, Languages and Contact; Team HTML contains **Dr. Deo Kawalya** and its canonical URL. The homepage name is rendered by React, so the direct HTML request does not prove that specific homepage text. |
| Runtime | Apache serves static HTML/assets from `/home/demalanguages/public_html`; PHP serves `/api/enquiry` through `public/api/enquiry.php`. No application restart is needed for static file or PHP file changes. |
| Trigger | `.github/workflows/deploy-cpanel.yml` runs on pushes to `main` and by `workflow_dispatch`, with a deployment concurrency queue. It uses `SamKirkland/FTP-Deploy-Action@v4.3.5` over FTPS on port 21. Push run #13 passed end to end after the FTP password was synchronized. |
| Secrets and variables | GitHub secrets currently used by the workflow: `CPANEL_FTPS_PASSWORD` and `MAKE_WEBHOOK_URL`. The verified FTPS host and `github-live` username are explicit workflow inputs. PHP may use `PUBLIC_ORIGIN`; otherwise it derives the live request origin. Record names only, never values. |

### What failed and how it was resolved

| Attempt and observed result | Established cause | Fix and verification |
| --- | --- | --- |
| GitHub Actions run #9 reported a successful FTP upload, but `https://demalanguages.com/` still showed WordPress. The action uploaded to its FTP `/`; the live site did not change. | cPanel's FTP Accounts screen showed `github-deploy@demalanguages.com` rooted at `/home/demalanguages/home/demalanguages/public_html`. File Manager showed the React build there, while WordPress occupied `/home/demalanguages/public_html`. | File Manager moved the WordPress files into the dated backup directory and promoted the React build to the real document root. A subsequent uncached homepage request showed the new hero; the homepage and Services, Languages, About, Contact, and Privacy routes returned HTTP 200. DNS was unchanged. The FTP root itself is still wrong. |
| A direct GET to `/api/enquiry` returned 404. | `public/.htaccess` excluded that path from rewriting, but the handler exists at `api/enquiry.php`. | Added `RewriteRule ^api/enquiry/?$ api/enquiry.php [END]`. A GET then returned the handler's expected HTTP 405 JSON response. |
| The first synthetic POST to `/api/enquiry` returned HTTP 500 with an empty body. | The GitHub Actions generator wrote literal `\\n` tokens in `api/config.local.php`, yielding invalid PHP. The cPanel editor confirmed the literal tokens. | Repaired the existing live config without exposing or replacing the webhook value. Changed the workflow to generate valid single-line PHP and lint both PHP files before upload. A second synthetic POST returned HTTP 200 and `{ "delivered": true }`. This confirms Make's explicit response after its Gmail step; receipt in both destination inboxes is still pending owner confirmation. |
| A fresh headless Chrome screenshot run failed with `browserType.launch: spawn EPERM`. | This workspace blocked the browser process launch; it was not evidence of a layout defect. | Existing `qa/` captures remain the visual baseline. Public site HTML, routes, images in the interactive browser, and the enquiry endpoint were checked separately. Fresh live full-page captures remain pending in an environment that permits Chrome launch. |
| After creating `github-live@demalanguages.com` with the correct `/home/demalanguages/public_html` path, push runs #10, #11 and #12 failed at the FTPS step with `FTPError: 530 Login authentication failed`; live verification was skipped. Tests, build, PHP lint and nonempty-secret checks passed. | GitHub reads repository secrets when a run is queued, so rerunning #10 could have reused old values. Fresh runs #11 and #12 still failed. Run #12 used the verified host and username directly, leaving the password match as the likely issue; this was not independently proven. | The owner reset the `github-live` password in cPanel and updated GitHub's `CPANEL_FTPS_PASSWORD`. A fresh push run #13 completed the FTPS upload and live verification successfully. |

The cPanel File Manager was used to inspect paths, archive and move files, and edit the live `.htaccess` and PHP config. GitHub Actions job logs established what the FTPS step actually uploaded. `Invoke-WebRequest` checked the public routes and the synthetic enquiry. The client repository and this runbook are the operational record; the separate shared Home Finds cPanel guide is a historical case study for a different runtime.

- `public/.htaccess` provides clean directory routing and avoids PHP/API rewrite interception.
- `public/api/enquiry.php` validates enquiries, applies a small per-IP limit, and forwards them to Make.
- `.github/workflows/deploy-cpanel.yml` builds and tests `main`, creates the secret Make configuration during deployment, and uploads `dist/` over FTPS.

Keep these encrypted GitHub Actions repository secrets configured before the workflow can deploy:

| Secret | Purpose |
| --- | --- |
| `CPANEL_FTPS_PASSWORD` | Password for the `github-live` FTP account; must match the current cPanel value |
| `MAKE_WEBHOOK_URL` | Make custom webhook URL; never commit it |

Prepared CPanel values:

- FTP host: `ftp.demalanguages.com`
- FTP login used by the workflow: `github-live@demalanguages.com`
- FTP account root: `/` from the new FTP user's view, mapped in cPanel to `/home/demalanguages/public_html`. The older `github-deploy` account remains scoped to the wrong physical directory (`/home/demalanguages/home/demalanguages/public_html`) and is not used by the workflow.
- FTPS port: `21`

On December 12, 2026, the latest build was promoted from the nested FTP directory into the live document root through cPanel File Manager. The previous WordPress files were moved intact to `/home/demalanguages/wordpress-backups/wordpress-pre-react-2026-12-12`; `.well-known` was restored to the live root for certificate renewal. The domain now serves the React site. A synthetic enquiry through `https://demalanguages.com/api/enquiry` returned explicit `{ "delivered": true }`. Inbox receipt for this cPanel test should still be checked by the owner.

**For future automatic releases:** pushes to `main` run the workflow. Require both the GitHub job and its live-file comparison to pass before calling a release live. After any FTP password rotation, update `CPANEL_FTPS_PASSWORD` and start a **new** workflow run; rerunning one queued before the secret change may use its old secret snapshot. The workflow disables `dangerous-clean-slate` and compares the deployed `index.html` with the build, so a wrong-root upload fails visibly. Keep `.well-known` in the live root. Do not put a webhook URL into Git or client assets.

Rollback: in cPanel File Manager, move the React files out of `/home/demalanguages/public_html`, then move the archived WordPress files back from the backup folder. Keep the WordPress database in place. Recheck the domain and PHP version after restoration.

The Make scenario must remain a custom webhook → filter requiring `emailHtml` → Gmail send → explicit JSON `{ "delivered": true }` response. The PHP endpoint rejects queue-only or missing Make success responses.

The CPanel account needs PHP and outbound HTTPS/cURL for enquiries. Push run #13 verified automatic deployment through the live-site check. Direct public requests also confirmed the Team page's corrected name and expected route/endpoint status. Inbox receipt after this particular release was not retested.

Local browser QA on this release checked all production routes at 1440, 1024, 768, 390, 320 and 280 px, including overflow and broken images. The first sweep failed because it attempted a synthetic contact submission at every width and expected the unconfigured Make error state, while the local server had a configured Make connection. `qa/production-browser-check.mjs` now stops at client-side required-field and contact-method validation; `node qa/production-browser-check.mjs` then passed. It recaptured full-page Team screenshots at 1440, 390 and 280 px. The cPanel production enquiry was not resubmitted in this release, and owner inbox confirmation remains pending.

Add `PUBLIC_ORIGIN=https://demalanguages.com` through CPanel's PHP environment configuration if available. The PHP endpoint otherwise derives the origin from the live request host.

## Content review

- The Events entries remain approved samples. Put `TODO: placeholder` comments beside new unverified source values, never placeholder notices in visitor copy.
- The owner confirmed contact details and trust material in this project; older public-site conflicts do not override them.
- Client marks in `public/assets/clients/` were copied from supplied `LOGOS-DEMA/` files. Dema should confirm permission for public use.
- The privacy notice needs owner and legal review of retention, hosting location, Make and mail handling, and Uganda PDPO obligations.

## Content, search, and maintenance

- Update homepage copy and sections in `src/App.tsx`, inner pages in `src/ProductionPages.tsx`, events in `src/Events.tsx`, and the published district/place mapping in `data/dema-district-languages.json`. Check facts and asset permissions against `AGENTS.md` before editing. Keep the 93-place directory and reverse language search in sync with the data file; do not add unverified coverage claims.
- After content changes, run `npm test` and `npm run build`; inspect affected pages at desktop and mobile widths, check for horizontal overflow, and recapture QA screenshots for visual changes. A push to `main` now triggers the cPanel workflow. Confirm that its upload and live-file check passed, then compare affected live pages and metadata with the reviewed build.
- The build prerenders distinct titles, descriptions, Open Graph URLs, and canonicals for the inner pages via `scripts/prerender.mjs`; homepage metadata is in `index.html`. `public/robots.txt` points to `public/sitemap.xml`. These files are present in source, but live sitemap/robots responses, indexing, Search Console ownership, and old WordPress URL redirects have not been independently verified after the cPanel switch. No analytics setup is recorded. Review existing indexed WordPress URLs before adding redirects; do not invent redirect destinations.
- The React site has no application database or document upload store. `data/dema-district-languages.json` is a versioned source file. Enquiry details pass through the PHP endpoint to Make and the two recipient mailboxes; the retention period for Make execution data and email has not been confirmed. The archived WordPress files and existing database are retained for rollback; do not delete them as part of routine site maintenance.
- Monitor failed enquiry reports through the site's failure state and Make scenario history, then check both destination inboxes before retrying a timed-out request. Keep the Make scenario active and reauthorize its Gmail sender connection by June 9, 2027 if required. The owner has not assigned an ongoing monitoring schedule or support contact in this record; confirm these before handoff.
