// n8n Code node "Check insights" — Run Once for All Items
// Reads Gemini #1 output from the previous node, and reviews from node "Prep".
function findText(o) { // collect every string in the Gemini response, whatever its shape
  if (typeof o === 'string') return o;
  if (Array.isArray(o)) return o.map(findText).join('\n');
  if (o && typeof o === 'object') return Object.values(o).map(findText).join('\n');
  return '';
}
function parseJson(raw) {
  const t = raw.replace(/```json|```/g, '');
  const s = t.indexOf('{'), e = t.lastIndexOf('}');
  if (s < 0 || e < s) throw new Error('Gemini #1 returned no JSON');
  return JSON.parse(t.slice(s, e + 1));
}
const prep = $('Prep').first().json;
const byN = Object.fromEntries(prep.reviews.map(r => [r.n, r]));
const out = parseJson(findText($input.first().json));
const problems = [];
const norm = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}₹]+/gu, ' ').trim();

// Themes: ≤5, valid unique numbers, counts recomputed
const used = new Set();
let themes = (out.themes || []).map(t => {
  const nums = [...new Set((t.review_numbers || []).map(Number))].filter(n => byN[n] && !used.has(n));
  nums.forEach(n => used.add(n));
  return { name: String(t.name).trim(), description: String(t.description || '').trim(), review_numbers: nums, count: nums.length };
}).filter(t => t.count > 0).sort((a, b) => b.count - a.count);
if (themes.length > 5) { problems.push(`Gemini gave ${themes.length} themes; kept the 5 largest`); themes = themes.slice(0, 5); }
if (themes.length < 3) problems.push('Fewer than 3 themes');
const top_themes = themes.slice(0, 3).map(t => ({ name: t.name, count: t.count }));

// Quotes: exactly 3, word for word, from different reviews
const quotes = [];
for (const q of out.quotes || []) {
  const r = byN[Number(q.review_number)];
  if (!r) { problems.push(`Quote points to unknown review ${q.review_number}`); continue; }
  if (!norm(r.text).includes(norm(q.quote))) { problems.push(`Quote not word-for-word in review ${r.n}: "${q.quote}"`); continue; }
  if (quotes.some(x => x.review_number === r.n)) continue;
  quotes.push({ review_number: r.n, quote: String(q.quote).trim(), rating: r.rating, source: r.source, date: r.date });
}
if (quotes.length !== 3) problems.push(`Need 3 verified quotes, got ${quotes.length}`);

// Fee issue: must exist and point to real reviews
let fee = out.fee_issue;
if (!fee) problems.push('No fee issue found');
else {
  const nums = [...new Set((fee.review_numbers || []).map(Number))].filter(n => byN[n]);
  if (!nums.length) problems.push('Fee issue has no valid review numbers');
  fee = { name: String(fee.name).trim(), what_users_think: String(fee.what_users_think || '').trim(), review_numbers: nums, count: nums.length,
          evidence: nums.map(n => byN[n].text.slice(0, 200)) };
}

return [{ json: { ok: problems.length === 0, problems, themes, top_themes, quotes, fee_issue: fee, stats: prep.stats, run_date: prep.run_date } }];
