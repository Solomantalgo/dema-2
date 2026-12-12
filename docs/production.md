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

- `public/.htaccess` provides clean directory routing and avoids PHP/API rewrite interception.
- `public/api/enquiry.php` validates enquiries, applies a small per-IP limit, and forwards them to Make.
- `.github/workflows/deploy-cpanel.yml` builds and tests `main`, creates the secret Make configuration during deployment, and uploads `dist/` over FTPS.

Configure these encrypted GitHub Actions repository secrets before the workflow can deploy:

| Secret | Purpose |
| --- | --- |
| `CPANEL_FTPS_HOST` | CPanel FTP hostname, commonly the domain or server hostname |
| `CPANEL_FTPS_USER` | CPanel FTP account username |
| `CPANEL_FTPS_PASSWORD` | CPanel FTP account password |
| `MAKE_WEBHOOK_URL` | Make custom webhook URL; never commit it |

Prepared CPanel values:

- FTP host: `ftp.demalanguages.com`
- FTP login: `github-deploy@demalanguages.com`
- FTP account root: `/` from the FTP user's view. **The current `github-deploy` account is scoped to the wrong physical directory** (`/home/demalanguages/home/demalanguages/public_html`), so its `/` is not the live site. The live document root is `/home/demalanguages/public_html`.
- FTPS port: `21`

On December 12, 2026, the latest build was promoted from the nested FTP directory into the live document root through cPanel File Manager. The previous WordPress files were moved intact to `/home/demalanguages/wordpress-backups/wordpress-pre-react-2026-12-12`; `.well-known` was restored to the live root for certificate renewal. The domain now serves the React site. A synthetic enquiry through `https://demalanguages.com/api/enquiry` returned explicit `{ "delivered": true }`. Inbox receipt for this cPanel test should still be checked by the owner.

**Before the next automated release:** replace the GitHub FTP credential with an FTP account whose directory is exactly `public_html` relative to `/home/demalanguages` (not an absolute path typed into cPanel's prefixed Directory field). Update `CPANEL_FTPS_USER` and `CPANEL_FTPS_PASSWORD` together. Automatic push deployment is paused until that path is fixed; the workflow is manual only. It now disables `dangerous-clean-slate` and compares the deployed `index.html` with the build, so a wrong-root upload fails visibly. Keep `.well-known` in the live root. Do not put a webhook URL into Git or client assets.

Rollback: in cPanel File Manager, move the React files out of `/home/demalanguages/public_html`, then move the archived WordPress files back from the backup folder. Keep the WordPress database in place. Recheck the domain and PHP version after restoration.

The Make scenario must remain a custom webhook → filter requiring `emailHtml` → Gmail send → explicit JSON `{ "delivered": true }` response. The PHP endpoint rejects queue-only or missing Make success responses.

The CPanel account needs PHP and outbound HTTPS/cURL for enquiries. After the FTP account path and GitHub secrets are corrected, run the workflow manually and confirm its live-site verification step. Restore the `push` trigger only after that succeeds.

Add `PUBLIC_ORIGIN=https://demalanguages.com` through CPanel's PHP environment configuration if available. The PHP endpoint otherwise derives the origin from the live request host.

## Content review

- The Events entries remain approved samples. Put `TODO: placeholder` comments beside new unverified source values, never placeholder notices in visitor copy.
- The owner confirmed contact details and trust material in this project; older public-site conflicts do not override them.
- Client marks in `public/assets/clients/` were copied from supplied `LOGOS-DEMA/` files. Dema should confirm permission for public use.
- The privacy notice needs owner and legal review of retention, hosting location, Make and mail handling, and Uganda PDPO obligations.
