# Groww Mutual Fund Pulse: PRD + Build Plan

**Milestone:** NextLeap M5 · **Owner:** Jesse Robert · **Due:** Sat 19 Dec 2026
**One line:** An n8n workflow that turns public Groww mutual fund reviews into a weekly product pulse and a facts-only fee explainer, then saves them to Google Docs and a Gmail draft only after human approval.

Independent student project. Not affiliated with Groww or any AMC.

---

## 1. Problem
- Product teams need a quick weekly read of what users are unhappy about.
- Support teams keep answering the same fee confusion one ticket at a time.
- Reviews hold both signals, but nobody reads 10,000 of them.

## 2. Scope
- **Product:** Groww app, mutual fund experience only.
- **Data:** public reviews, Mon 21 Sep – Sun 13 Dec 2026 (exactly 12 full weeks; 8–19 fund reviews per week).
  - Pulled: 10,650 Google Play + 211 App Store = 10,861 reviews.
  - Kept: **167 mutual fund reviews** (147 Play, 20 iOS; 64 rated ≤3★), 6+ words each, no reviewer names.
  - Stock, IPO and MTF reviews that only matched words like "units" or "mandate" were removed by hand (4 rows).
- **Out of scope:** stocks, F&O, US stocks, auto-sending email, live hosting.

## 3. What the workflow must produce (from the brief)

| Step | Output | Hard limits |
|---|---|---|
| 1. Review intelligence | Themes, top 3, quotes, fee confusion | Max 5 themes · top 3 · 3 real quotes · 1 fee issue |
| 2. Weekly pulse | Internal note | ≤250 words · themes, quotes, key observation, 3 action ideas |
| 3. Fee explainer | Support snippet | ≤6 bullets · neutral, facts only · 2 official links · "Last checked: <date>" |
| 4. Approval-gated actions | Doc append + Gmail draft | Nothing happens before Approve · no auto-send |

**Doc entry fields:** `date, top_themes, weekly_pulse, identified_fee_issue, explanation_bullets, source_links`
**Email subject:** `Weekly Product Pulse + Customer Clarification — <date>`

## 4. Fee issue identified
**SIP bounce / failed auto-debit charges.**
- **Theme it sits in: SIP auto-debit and mandate problems (5 reviews).**
  - 2 reviews directly about a charge: "300 per mf was charged back" after SIPs failed for low balance (the user adds "I know that is not groww"); and a "₹500 penalty" cut after an SIP auto-pay, where the user says they had balance.
  - 3 related: auto-pay fails with no retry; mandate setup stuck on "processing"; multiple SIP mandates debited as separate transactions on the same day (iOS).
- Facts: see section 4a (checked against the two AMC pages on 16 Dec 2026).
- **Honest limit:** direct evidence is small (2 charge reviews, 5 in the wider theme, out of 167). It's still the clearest mutual fund fee confusion in the data; exit load appears in 0 of 10,861 reviews.
- **Care in wording:** one user says they had balance, so the explainer must not tell anyone "it was your fault". It explains who can charge what, and what to check.
- Secondary observation for the pulse: 1 user wants expense ratio shown including GST.

## 4a. Verified facts for the explainer (checked 16 Dec 2026)
The explainer may only use these facts. Gemini is given this list; it adds nothing else.

| # | Fact | Source |
|---|---|---|
| F1 | Mutual fund companies do not charge a penalty for a missed SIP payment; existing investments stay untouched | Kotak Mutual Fund (14 Jul 2026) |
| F2 | Banks may charge a bounce/return fee when an auto-debit fails; there is no fixed universal charge, each bank sets its own | Kotak Mutual Fund; Aditya Birla Sun Life Mutual Fund (17 Aug 2026) |
| F3 | Repeated failures can be costly | Aditya Birla Sun Life Mutual Fund |
| F4 | Daily/weekly/fortnightly/monthly SIP: up to 3 consecutive failures allowed before it can be ceased; quarterly/bi-monthly: usually 2. A successful debit in between resets the count | Kotak Mutual Fund; Aditya Birla Sun Life Mutual Fund |
| F5 | Before the SIP date, check bank balance and that the NACH / UPI AutoPay mandate is active and covers the amount | Kotak Mutual Fund; Aditya Birla Sun Life Mutual Fund |
| F6 | If funds were available and the debit still failed, ask the bank why; check SIP and mandate status with the AMC or platform | Aditya Birla Sun Life Mutual Fund |
| F7 | A missed instalment can be invested manually; a ceased SIP needs a fresh registration/mandate | Kotak Mutual Fund; Aditya Birla Sun Life Mutual Fund |

**Explainer links (the 2 official sources):**
1. Kotak Mutual Fund: https://www.kotakmf.com/Information/blogs/why-did-sip-installment-failed
2. Aditya Birla Sun Life Mutual Fund: https://mutualfund.adityabirlacapital.com/blog/sip-instalment-failed-reasons-charges-what-to-do

**Full source list (for the deliverable):** the 2 links above, plus
3. Groww on Google Play: https://play.google.com/store/apps/details?id=com.nextbillion.groww
4. Groww on the App Store (India): https://apps.apple.com/in/app/id1404871703

F6 matters: one reviewer says they had balance and were still charged ₹500, so the explainer points them to their bank instead of blaming them.

## 5. Workflow (n8n, self-hosted)

```
Manual Trigger
 → Google Sheets: read "Groww Mutual Fund reviews" (167 rows, imported from the CSV)
 → Code: Prep (number reviews, weekly counts, rating split, build prompt text)
 → Gemini #1: Review intelligence  → JSON
 → Code: Check insights (≤5 themes, top 3, quotes must match review text word-for-word,
         theme counts recounted from the review numbers Gemini assigns)
 → Gemini #2: Pulse + fee explainer → JSON (facts + 2 links supplied, not invented)
 → Code: Check outputs (≤250 words, ≤6 bullets, exactly the 2 approved links, add "Last checked")
 → If ok = false → Stop and show the problems list (fix prompt or rerun); nothing goes to approval
 → Approval Form (n8n Wait node, "On Form Submitted") ← APPROVAL GATE
     shows the pulse + explainer, Approve / Reject; nothing is written before this
 → If Approved
     → Google Docs: append entry
     → Gmail: create draft (not sent)
   Else → Stop
```

**Why this design**
- Quotes are checked against the real review text, so the AI can't invent a quote.
- The AI never writes links; the workflow adds the 2 approved official URLs.
- Approval is a real stop: the run pauses until you click. The gate is an n8n form, not an email, so **no action at all** (not even an email) happens before approval, as the brief requires.
- **MCP note:** the brief allows "a tool like Zapier or Make" or a simulated approval step. n8n plays that role: the Docs and Gmail nodes are the tool calls, and the form is the approval gate. The README says this plainly.

## 5a. Event tracking (Run Log)
Every important step writes one row to the **Run Log** tab of the "Groww Mutual Fund reviews" sheet, so each run and every human decision is on record.

**Columns:** run_id, run_time (IST), event, reviews_analysed, themes_found, fee_issue, checks_passed, problems, pulse_words, approval, decided_at, outcome

| Event | When it's written |
|---|---|
| run_started | Right after the reviews are read |
| checks_failed | A check found problems; run stops before approval |
| sent_for_approval | Outputs passed checks; form is waiting |
| approved / rejected | You submitted the approval form |
| doc_appended | Google Doc entry added |
| draft_created | Gmail draft created (not sent) |

`run_id` is the n8n execution ID, so one run's events can be grouped. Tracks workflow actions and approval decisions only, not clicks inside Docs or Gmail.

## 6. Stack (₹0)
n8n (laptop) · Gemini Flash-Lite (free tier) · Google Sheets, Docs, Gmail (Job Scout credentials).

## 7. Deliverables checklist
- [ ] ≤3-min demo video
- [ ] Weekly pulse (MD)
- [ ] Doc snippet screenshot (appended entry)
- [ ] Email draft screenshot + text
- [ ] Reviews CSV sample
- [ ] Source list (4–6 URLs): the 4 URLs in section 4a
- [ ] README: how to run, where approval happens, which fee issue and why

## 8. Build plan

| Day | Work | Who |
|---|---|---|
| Wed 16 | PRD, CSV, Code node scripts, prompts (done; code nodes tested locally on the real CSV with sample AI replies, including planted errors) | Claude |
| Thu 17 | Import CSV to Sheets, build flow up to Check outputs, test | You + Claude (baby steps) |
| Fri 18 | Approval gate, Docs + Gmail, end-to-end run, deliverables | You + Claude |
| Sat 19 | Demo video, README, final check | You + Claude |

## 9. Risks
| Risk | Mitigation |
|---|---|
| Gemini returns bad JSON | Code node parses safely; one retry |
| Gemini free limit | Only 2 AI calls per run |
| Quote not word-for-word | Check node flags it; rerun |
| Thin fee evidence | Stated openly in pulse and README |
| Gemini inflates theme sizes | Counts come from the review numbers it assigns, recounted in code |
| Approval form can't show long text nicely | Not yet tested in your n8n version (2.50.8); fallback is a short summary on the form + full text in the execution view |
| Gemini model name differs | Copy the exact model from the Job Scout Gemini node |
