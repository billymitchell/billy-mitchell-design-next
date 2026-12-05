# Implementation plan

Open items for the contact-form spam protection and site launch.

## To do

- [ ] **Vercel: add `ANTHROPIC_WORKSPACE_ID`** (Settings → Environment Variables, Production).
  Same `wrkspc_…` value as `.env.local`. Without it, live inquiries arrive as "Spam check: not scored".
- [ ] **Deploy** the share cards, spam protection, and divider-line changes.
- [ ] **Live test:** send one real inquiry from the production contact page to confirm Vercel BotID
  and spam scoring work in production (BotID always passes in local development).
- [ ] **Vercel Firewall: rate-limit the contact form.** Production has no rate limiting today.
  In the project: Firewall → Configure → + New Rule.
  - Name: `Contact form rate limit`
  - If **Request Path** equals `/api/inquiries` **and** **Method** equals `POST`
  - Then **Rate Limit**: Fixed Window, 600 seconds, 5 requests, keyed on IP Address,
    exceeded → Too Many Requests (429)
  - Save Rule → Review Changes → Publish
- [ ] Optional: delete the unused `public/files/open-graph.png` (replaced by the generated share cards).

## Done

- [x] Honeypot, minimum fill time, and Vercel BotID on `/api/inquiries`.
- [x] Claude spam score in the notification email, with `[Likely spam N]` / `[Check N]` subject flags.
  Tested locally end to end.
- [x] `ANTHROPIC_API_KEY` added in Vercel.
- [x] New social share cards for home, portfolio, and contact.
