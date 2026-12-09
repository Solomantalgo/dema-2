# Dema production build and Make setup

The Vite, React and TypeScript project retains its approved homepage. `/services/`, `/languages/`, `/about/`, `/team/`, `/events/`, `/contact/` and `/privacy/` are prerendered pages. `npm run build` writes HTML and assets to `dist/`. `npm start` serves those files and the same-origin enquiry endpoint with Node.

## Local run

Run `npm install`, `npm run build`, then `npm start`. Open `http://127.0.0.1:5190/`. The Vite development server does not provide `/api/enquiry`; test the form against the Node server. Run `npm test` for the React tests.

## Connect Make

1. In an owner-controlled Make account, create an active scenario: **Custom webhook → email send to `info@demalanguages.com` → Webhook response**. Put the response module last, after the email step. Configure status `200`, content type `application/json`, and response body `{"delivered":true}`. Failure must not return that body. Make's default `200 Accepted` only acknowledges queueing.
2. Set `MAKE_WEBHOOK_URL` in the Node host's server-side environment to the scenario's HTTPS webhook URL. Set `PUBLIC_ORIGIN` to the exact public scheme and hostname, for example `https://demalanguages.com`. Do not commit the webhook, API keys or a filled `.env` file. `PORT` defaults to 5190. Set `TRUST_PROXY=true` only behind a trusted proxy that supplies `X-Forwarded-For`.
3. Submit a real test enquiry and confirm it arrives in Dema's inbox. Check the error state by temporarily disabling the Make email step. Until this receipt test is complete, delivery is **unverified**.

The server checks origin, validates fields and size, rejects a honeypot, limits requests per IP, and requires an explicit Make success JSON response. The rate limit is in memory, so a multi-instance deployment requires a shared limiter at the host or edge. File uploads are intentionally unavailable. Keep personal details out of host and Make execution logs where possible. The owner must decide retention and access settings before publication.

## Content and launch

- The existing Events entries remain owner-approved samples. New unverified details should have `TODO: placeholder` comments next to their source values, never a placeholder notice in the visitor interface.
- The owner confirmed the contact details and trust material in this project. The older public site may differ; do not overwrite the approved values from it.
- Client marks in `public/assets/clients/` are copies of the supplied `LOGOS-DEMA/` files. Confirm rights for public production use with Dema.
- The privacy notice needs owner and legal review of retention, hosting location, Make and mail handling, and Uganda PDPO obligations.
- Before launch, run `npm run build`, `npm test`, browser QA, real Make delivery tests, and a content review. Set the production host to run `npm start` behind HTTPS, retain a backup of the current live site, and plan a rollback to that version before switching the domain. Deployment is not part of this build task.
