# LeadRevive AI

[Try the live AI demo on Vercel](https://leadrevive-ai-ashy.vercel.app/) · [Source code](https://github.com/AndrewAthanasiadis/leadrevive-ai)

LeadRevive AI helps sales teams decide which deals to follow up on and what to say next. It ranks open deals by sales stage, value and time since last contact, then uses OpenAI to draft replies in English or Greek.

**Try it without signing up**

1. Open **AI Assistant**, select a sample lead and choose English or Greek.
2. Select **Analyze lead** to see buying signals, objections and a suggested next step.
3. Ask a question such as “How should I address the budget concern?”
4. Select **Generate email** → **Review draft** to edit the reply. Guest mode saves drafts without sending email.

The Vercel demo uses OpenAI with shared usage limits. Use fictional data only. AI requests send lead details and relevant conversation history to OpenAI.

![Overview](overview.png)

## Run locally

This repository contains the Next.js, TypeScript and React app with local AI support. The hosted demo uses a separate production configuration. To rebuild the rule-based static preview in `docs/`, run `npm run demo`.

Use Node 24 and npm. Run `npm ci`, then `npm run dev`. Visit http://127.0.0.1:3000. No account or API key is required. Run `npm test` for rule tests and `node tests/browser.mjs` with the server running and Chrome installed for the demo flow.

## How prioritization works

Open deals enter the queue after seven days by default. A scheduled date overrides inactivity. Stage contributes 30–72 points, days since contact up to 17, and deal size up to 10. The resulting score ranks work. Revenue at risk sums queued deal values, with no claim of predicted or recovered revenue. Measure impact by comparing closed revenue per eligible lead against a randomized holdout over the same sales cycle.

## Data and AI

Guest data stays in browser storage. Signed-in data is stored in Supabase. Use synthetic data. Reset demo replaces all local records. CSV imports append unique contacts. Use whole euros and elapsed days.

```csv
name,company,email,value,stage,days,notes
Jane Doe,Acme,jane@example.com,4000,Proposal,8,Asked about pricing
```

## AI Sales Assistant

Set ENABLE_LOCAL_AI=true and OPENAI_API_KEY in .env.local, then restart development at http://127.0.0.1:3000. Choose **AI Assistant**, select an open lead and pick English or Greek for the next response. Analyze the deal, ask a follow-up question and generate an email. **Review draft** opens an editable copy. Save or approve to replace the saved email. Approval alone does not send an email.

Each analysis, chat request (including suggested questions) or email generation uses API credits. Requests send the selected name, company, notes, stage, value, days since contact and scheduled date to OpenAI. Chat and email generation also include the latest analysis and up to four exchanges. Keep sensitive data out of notes and chat. The workspace keeps the latest 12 exchanges per lead. Changing notes, stage, last contact or scheduled date clears the assistant session for that lead.

The API key stays on the server. In this repository, the OpenAI endpoint runs only in local development. Lead scoring and rule-based templates work without an API key.

Run `node tests/assistant.mjs` with Chrome and the local server running for the opt-in live test. It uses three paid API requests with synthetic data.

![AI Assistant](assistant.png)

## Supabase accounts

Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local. Apply supabase/setup.sql once in the project SQL editor and allow http://127.0.0.1:3000/ in Authentication → URL Configuration. Keep email confirmation enabled. Open confirmation and recovery links on the computer running the app. Before deploying, configure the production Site URL and exact allowed redirect.

Guests can use the local demo without registration. Each confirmed account starts empty. RLS restricts workspace reads and writes to the authenticated owner. Leads, drafts, assistant conversations and follow-up settings are saved as one versioned snapshot per account. Changes from another device are loaded on refresh. Conflicting revisions block overwrites. Wait for Cloud synced before leaving. Sign out on shared devices.

Run node tests/account.mjs for mocked browser tests without sending email. For a live check, confirm a new account, save a synthetic lead, reload, sign out, then sign back in to verify persistence.

## Lead management and email

Review a lead to edit details, confirm deletion or expand Communication history. Logging an interaction updates last contact and clears the previous reminder. Deletion also removes the lead's history and drafts from this workspace. The Supabase JSON workspace requires no migration.

Outbound mail is restricted to the verified account matching LEADREVIVE_OWNER_EMAIL on http://127.0.0.1:3000 in development. Set RESEND_API_KEY to a sending-only key in .env.local. For a self-test use RESEND_FROM=onboarding@resend.dev and the same email for the workspace owner and Resend account. For other recipients use a sender on a verified domain. Restart after changing settings. Never commit secrets.

Approve a subject and body, reopen the saved lead, select Review & send and confirm the recipient. The server checks the persisted approval and sends plain text. The approval ID is reused for retries. Resend keeps idempotency keys for 24 hours. An accepted request is recorded in history, not proof of delivery. If the result is uncertain or the history write fails, check the Resend dashboard before taking further action. No delivery webhook is configured.

Run npm test with Node 24 for the mocked provider and model tests. Browser tests in tests/account.mjs intercept Supabase and email requests.
