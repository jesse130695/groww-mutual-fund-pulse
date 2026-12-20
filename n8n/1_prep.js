// n8n Code node "Prep" — Run Once for All Items
// Input: rows from Google Sheets (review_id, source, date, rating, app_version, text)
const rows = $input.all().map(i => i.json).filter(r => (r.text || '').trim());
const reviews = rows.map((r, idx) => ({
  n: idx + 1,
  id: String(r.review_id),
  source: r.source,
  date: String(r.date).slice(0, 10),
  rating: Number(r.rating),
  text: String(r.text).replace(/\s+/g, ' ').trim(),
}));

// Weekly counts (Mon–Sun) and rating split
const monday = d => { const x = new Date(d + 'T00:00:00Z'); const k = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - k); return x.toISOString().slice(0, 10); };
const weekly = {};
reviews.forEach(r => { const w = monday(r.date); weekly[w] = (weekly[w] || 0) + 1; });
const weeks = Object.keys(weekly).sort();
const ratings = { low_1_3: reviews.filter(r => r.rating <= 3).length, high_4_5: reviews.filter(r => r.rating >= 4).length };
const dates = reviews.map(r => r.date).sort();

const reviewText = reviews.map(r => `[${r.n}] (${r.rating}★, ${r.source}, ${r.date}) ${r.text}`).join('\n');

return [{ json: {
  reviews, reviewText,
  stats: {
    total: reviews.length,
    from: dates[0], to: dates[dates.length - 1],
    weeks: weeks.map(w => ({ week_of: w, count: weekly[w] })),
    last_week_count: weekly[weeks[weeks.length - 1]],
    avg_per_week: +(reviews.length / weeks.length).toFixed(1),
    ratings,
  },
  run_date: new Date().toISOString().slice(0, 10),
}}];
