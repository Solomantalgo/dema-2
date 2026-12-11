# Dema production build and Make setup

The Vite, React and TypeScript project retains its approved homepage. `/services/`, `/languages/`, `/about/`, `/team/`, `/events/`, `/contact/` and `/privacy/` are prerendered pages. `npm run build` writes HTML and assets to `dist/`. `npm start` serves those files and the same-origin enquiry endpoint with Node.

## Local run

Use Node 22 or newer. Run `npm install`, `npm run build`, then `npm start`. Open `http://127.0.0.1:5190/`. The Vite development server does not provide `/api/enquiry`; test the form against the Node server. Run `npm test` for the React tests.

## Connect Make

1. The owner-controlled [Dema website enquiries scenario](https://eu1.make.com/3960955/scenarios/9117305/edit) now has **Webhooks > Custom webhook → Gmail > Send an email → Webhooks > Webhook response**. The Gmail connection sends from `demalanguage86@gmail.com` to `info@demalanguages.com`. Its subject includes the submitted service, and its raw HTML body maps the server-generated `emailHtml`, which contains the submitted fields with HTML escaping. The sender connection needs reauthorization by June 9, 2027. Do not add a second recipient for routine enquiries.
2. **Webhook response is last**, after Gmail. It returns status `200`, content type `application/json`, and body `{"delivered":true}`. Do not configure an error route that returns this body. Make's default `200 Accepted` only acknowledges queueing, so the site deliberately rejects it. A synthetic local test on December 11, 2026 ran all three modules successfully, returned the explicit JSON response, and appeared in the sender's Gmail Sent folder addressed to Dema and a temporary test recipient. The temporary recipient was then removed. Recipient inbox receipt has not yet been confirmed; the scenario remains inactive pending that check. Do not claim end-to-end delivery or turn it on until the recipient verifies the test and the old queued sample is reviewed.
3. Keep the webhook URL private. For local testing, copy `.env.example` to an ignored `.env.local`, replace `MAKE_WEBHOOK_URL` with the scenario's HTTPS webhook URL, and set `PUBLIC_ORIGIN=http://127.0.0.1:5190`. Restart `npm start` after editing this file; `npm start` reads `.env.local` on Node 22. Do not put the URL in chat, Vite variables, screenshots, Git, or a client-side script. For a future deployment, set `MAKE_WEBHOOK_URL` and `PUBLIC_ORIGIN` in the Node host's server-side environment instead; `PUBLIC_ORIGIN` must be the exact public scheme and hostname, for example `https://demalanguages.com`. `PORT` defaults to 5190. Set `TRUST_PROXY=true` only behind a trusted proxy that supplies `X-Forwarded-For`.
4. Use the built site at `http://127.0.0.1:5190/contact/` to submit a final real test enquiry after the scenario is activated. Confirm that the browser shows success, the Make run completed through Gmail and the final response, and the message reached `info@demalanguages.com` (check spam if necessary). The automated proxy test (`node qa/production-api-check.mjs`) verifies that a queue-only response is rejected. A timeout can occur after a send has happened, so check the Make run and inbox before retrying to avoid duplicate enquiries. Until inbox receipt is confirmed, delivery is **unverified**.

The server checks origin, validates fields and size, rejects a honeypot, limits requests per IP, and requires an explicit Make success JSON response. The rate limit is in memory, so a multi-instance deployment requires a shared limiter at the host or edge. File uploads are intentionally unavailable. Keep personal details out of host and Make execution logs where possible. The owner must decide retention and access settings before publication.

## Content and launch

- The existing Events entries remain owner-approved samples. New unverified details should have `TODO: placeholder` comments next to their source values, never a placeholder notice in the visitor interface.
- The owner confirmed the contact details and trust material in this project. The older public site may differ; do not overwrite the approved values from it.
- Client marks in `public/assets/clients/` are copies of the supplied `LOGOS-DEMA/` files. Confirm rights for public production use with Dema.
- The privacy notice needs owner and legal review of retention, hosting location, Make and mail handling, and Uganda PDPO obligations.
- Before launch, run `npm run build`, `npm test`, browser QA, real Make delivery tests, and a content review. Set the production host to run `npm start` behind HTTPS, retain a backup of the current live site, and plan a rollback to that version before switching the domain. Deployment is not part of this build task.
