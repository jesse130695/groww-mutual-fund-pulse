# Groww Mutual Fund Pulse

An n8n workflow that turns public Groww mutual fund reviews into a **weekly product pulse** for the product team and a **facts-only fee explainer** for the support team. It saves both to Google Docs and a Gmail draft **only after a human approves**.

**Live dashboard:** https://groww-mutual-fund-pulse.vercel.app

NextLeap PM programme, Milestone 5. Independent student project, not affiliated with Groww or any AMC.

---

## NextLeap deliverables map

| Brief asks for | Where it is |
|---|---|
| Working prototype link or ≤3-min demo video | Live dashboard: https://groww-mutual-fund-pulse.vercel.app · 34 s demo: `demo/Groww Mutual Fund Pulse demo.mp4` |
| Weekly product pulse (MD/PDF/Doc) | `docs/weekly_pulse.md` (234 words, limit 250) |
| Notes/Doc snippet showing appended entry | `docs/doc_entry_snippet.txt` + `screenshots/3a_doc_entry_appended.jpg` |
| Email draft screenshot/text | `screenshots/4_gmail_draft.jpg` + `docs/email_draft.txt` |
| Reviews CSV sample | `data/reviews_sample.csv` (full: `data/groww_mutual_fund_reviews.csv`) |
| Source list (4–6 URLs) | `docs/sources.md` (4 URLs) |
| README: how to run · where approval happens · fee issue | Sections below |
| Max 5 themes · top 3 · 3 real quotes · 1 fee confusion | Checked in code (`n8n/2_check_insights.js`) |
| ≤6 bullets · neutral · 2 official links · "Last checked" | Checked in code (`n8n/3_check_outputs.js`) |
| Approval before any action; Doc append + email draft, no auto-send | Approval Form node → Google Docs → Gmail draft |

## What it does

```
Manual Trigger
 → Google Sheets: read 167 mutual fund reviews
 → Prep (number reviews, weekly counts)
 → Gemini: themes (max 5), 3 quotes, fee confusion
 → Check insights (quotes word-for-word, counts recounted)
 → Gemini: pulse text + explainer bullets (only 7 verified facts allowed)
 → Check outputs (≤250 words, ≤6 bullets, 2 approved links, "Last checked")
 → If checks fail → log and stop
 → APPROVAL FORM (workflow pauses here)
 → If approved → append to Google Doc → create Gmail draft (not sent) → log
   If rejected → log and stop
```

Every run writes events to a **Run Log** sheet: run_id, time, event, checks, approval decision and outcome.

## Customer add-on: Telegram bot

A second, separate line in the same workflow. The dashboard is for the product team; this part is for the customer.

```
Customer messages the Telegram bot
 → Telegram Trigger
 → Send a document: SIP bounce charge explainer (1-page PDF) to the same chat
```

- The PDF: https://groww-mutual-fund-pulse.vercel.app/SIP-Bounce-Charge-Explainer.pdf
- It opens with the reassurance users need most: the app did not take the money; the charge comes from the bank.
- No AI and no approval step here: every customer gets the same fixed PDF.
- Tested 23 Dec 2026: message sent, PDF received in the same chat (`screenshots/6_telegram_bot_reply.jpg`).
- **Limit:** n8n runs on a laptop behind a temporary Cloudflare tunnel, so the bot replies only while both are running. It sends the PDF for any message; it does not read the question.

## Data

- Public reviews, Mon 21 Sep – Sun 13 Dec 2026 (12 full weeks).
- Pulled 10,650 Google Play + 211 App Store = **10,861 reviews**.
- Kept **167 mutual fund reviews** (6+ words, no reviewer names). File: `data/groww_mutual_fund_reviews.csv`, sample: `data/reviews_sample.csv`.

## Fee issue identified from the reviews

**SIP failure / bounce charges.**
- Gemini picked it in every run (each time citing 2 reviews); in the first run these were exactly the 2 reviews a manual search had found: one user was charged "300 per mf" when SIPs failed for low balance; another had "₹500" cut after an SIP auto-pay, while saying they had balance.
- Users connect the charge to the app. Fund houses don't charge it; banks may (facts below).
- **Honest limit:** direct evidence is small (2 reviews of 167). It is still the clearest mutual fund fee confusion in the data; "exit load" (the brief's example) appears in **0 of 10,861** reviews.

## Where the approval happens

The **Approval Form** node (n8n Wait node, "On Form Submitted"). The workflow pauses and shows the full pulse and explainer. Nothing is written to Docs or Gmail until you choose **Approve**. Choosing **Reject** stops the run and logs it.

**About "MCP":** the brief allows "a tool like Zapier or Make" with an approval step. n8n plays that role: the Google Docs and Gmail nodes are the tool calls, and the form is the approval gate.

## How to run

1. Install and start n8n (`n8n` in a terminal), open http://localhost:5678.
2. Import `n8n/Groww Mutual Fund Pulse.json` (Workflows → Import from file).
3. Connect credentials: Google Sheets, Google Docs, Gmail, Google Gemini (free API key).
4. Upload `data/groww_mutual_fund_reviews.csv` to Google Sheets; add a tab named `Run Log` with the headers in `docs/PRD.md` section 5a.
5. Point the Sheets, Docs and Gmail nodes at your own sheet, doc and email (the Gmail node's To address is `you@example.com` in the export).
6. Click **Execute workflow**, open the form link, choose **Approve**.
7. Allow pop-ups for localhost:5678 so the form opens by itself.
8. Optional, for the Telegram bot: create a bot with @BotFather and add its token as a Telegram credential; run `cloudflared tunnel --url http://localhost:5678`; start n8n with `WEBHOOK_URL` set to the tunnel link; then **Publish** the workflow.

## Safeguards

| Risk | Safeguard |
|---|---|
| AI invents a quote | Every quote is checked word-for-word against the review text |
| AI inflates theme sizes | Counts are recomputed from the review numbers |
| AI invents fee rules | Explainer may use only 7 facts verified on official AMC pages |
| AI writes wrong links | AI writes no links; the workflow adds the 2 approved URLs |
| Over-limit output | Code checks ≤250 words and ≤6 bullets |
| Gemini overloaded | Auto-retry: 3 tries, 5 s apart |
| Unapproved action | Nothing is written before the approval form |

## Results

- Pulse: 234 words, 3 themes, 3 verified quotes, 3 action ideas (`docs/weekly_pulse.md`, final run #80, 23 Dec 2026, approved by me).
- Doc entry: `docs/doc_entry_snippet.txt`; email draft text: `docs/email_draft.txt`; screenshots in `screenshots/` (form from run #80; Doc, Gmail and Run Log images from the earlier run #75, same steps).
- Explainer: 6 bullets covering who charges, the 3-failure rule, what to check, and "ask your bank if you had balance".
- Run Log shows both paths tested: Approve → doc + draft; Reject → stopped.

## Known limits

- **Themes vary between runs** even at temperature 0 (top theme across 4 approved runs: SIP mandate bugs, feature requests, missing features/portfolio tools, feature requests). The fee issue (SIP failure penalty) was the same in all 4 runs.
- Fee evidence is small (2 reviews).
- Reviews are a one-time public snapshot, not live data.
- Runs on a laptop; no hosted link.

## Future improvements

- Send the approval link by email or Telegram instead of opening it in the browser.
- Host n8n so the Telegram bot is always on, and match the reply to the question asked.
- Schedule a weekly run with fresh reviews.
- Run the theme step twice and keep only themes that appear both times.

## Files

| File | What |
|---|---|
| `n8n/Groww Mutual Fund Pulse.json` | The workflow |
| `n8n/*.js`, `n8n/prompt_*.txt` | Code nodes and prompts, readable |
| `docs/weekly_pulse.md` | Weekly pulse + fee explainer |
| `docs/doc_entry_snippet.txt` | The appended Google Doc entry |
| `docs/email_draft.txt` | The Gmail draft text |
| `screenshots/` | Form, workflow run, Doc, Gmail draft, Run Log |
| `docs/sources.md` | 4 sources |
| `dashboard/SIP-Bounce-Charge-Explainer.pdf` | Customer PDF sent by the Telegram bot |
| `docs/PRD.md` | Requirements and design |
| `dashboard/index.html` | Results dashboard (iPhone-style glass UI) built from run #80 |
| `data/` | Reviews CSV + sample |

**Stack (₹0):** n8n (self-hosted) · Gemini 3.5 Flash (free tier) · Google Sheets, Docs, Gmail · Telegram bot.
