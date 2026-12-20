// n8n Code node "Check outputs" — Run Once for All Items
// Reads Gemini #2 output from the previous node, insights from node "Check insights".
function findText(o){ if(typeof o==='string')return o; if(Array.isArray(o))return o.map(findText).join('\n'); if(o&&typeof o==='object')return Object.values(o).map(findText).join('\n'); return ''; }
function parseJson(raw){ const t=raw.replace(/```json|```/g,''); const s=t.indexOf('{'),e=t.lastIndexOf('}'); if(s<0||e<s) throw new Error('Gemini #2 returned no JSON'); return JSON.parse(t.slice(s,e+1)); }
const ins = $('Check insights').first().json;
const g = parseJson(findText($input.first().json));
const problems = [...ins.problems];
const noLinks = s => String(s).replace(/\(?\s*(see|source|visit)?:?\s*https?:\/\/\S+\)?/gi, '').replace(/\s+/g, ' ').replace(/\s+([.,;])/g, '$1').trim();

const SOURCES = [
  { name: 'Kotak Mutual Fund: SIP installment failed', url: 'https://www.kotakmf.com/Information/blogs/why-did-sip-installment-failed' },
  { name: 'Aditya Birla Sun Life Mutual Fund: SIP instalment failed', url: 'https://mutualfund.adityabirlacapital.com/blog/sip-instalment-failed-reasons-charges-what-to-do' },
];
const LAST_CHECKED = '16 Dec 2026'; // date the two source pages were last read by a person

const actions = (g.action_ideas || []).map(noLinks).filter(Boolean);
if (actions.length !== 3) problems.push(`Need 3 action ideas, got ${actions.length}`);
let bullets = (g.explanation_bullets || []).map(noLinks).filter(Boolean);
if (bullets.length > 6) { problems.push(`Gemini gave ${bullets.length} bullets; kept 6`); bullets = bullets.slice(0, 6); }
if (bullets.length < 3) problems.push('Too few explainer bullets');
if (bullets.some(b => /\bgroww\b/i.test(b) && /charg/i.test(b))) problems.push('A bullet links Groww to the charge; check wording');

// Weekly pulse, assembled in code so quotes stay word-for-word
const weekEnd = ins.stats.to;
const pulse = [
  `Groww Mutual Funds: Weekly Product Pulse (week ending ${weekEnd})`,
  `Based on ${ins.stats.total} public reviews, ${ins.stats.from} to ${ins.stats.to}.`,
  '',
  'Top themes',
  ...ins.top_themes.map((t, i) => `${i + 1}. ${t.name} (${t.count} reviews)`),
  noLinks(g.summary),
  '',
  'What users say',
  ...ins.quotes.map(q => `- "${q.quote}" (${q.rating}★, ${q.source})`),
  '',
  'Key observation',
  noLinks(g.key_observation),
  '',
  'Action ideas',
  ...actions.map((a, i) => `${i + 1}. ${a}`),
].join('\n');
const words = pulse.split(/\s+/).filter(Boolean).length;
if (words > 250) problems.push(`Pulse is ${words} words (limit 250)`);

const explainer = [
  `${ins.fee_issue ? ins.fee_issue.name : 'Fee'}: what it is`,
  ...bullets.map(b => `- ${b}`),
  '',
  'Sources:',
  ...SOURCES.map(s => `- ${s.name}: ${s.url}`),
  `Last checked: ${LAST_CHECKED}`,
].join('\n');

const date = ins.run_date;
const docEntry = {
  date,
  top_themes: ins.top_themes.map(t => `${t.name} (${t.count})`),
  weekly_pulse: pulse,
  identified_fee_issue: ins.fee_issue ? `${ins.fee_issue.name}: ${ins.fee_issue.what_users_think} (${ins.fee_issue.count} reviews)` : 'none',
  explanation_bullets: bullets,
  source_links: SOURCES.map(s => s.url),
};
const docText = [
  `\n==================== ${date} ====================`,
  `date: ${docEntry.date}`,
  `top_themes: ${docEntry.top_themes.join('; ')}`,
  `identified_fee_issue: ${docEntry.identified_fee_issue}`,
  'weekly_pulse:', pulse,
  'explanation_bullets:', ...bullets.map(b => `- ${b}`),
  'source_links:', ...docEntry.source_links.map(u => `- ${u}`),
  `Last checked: ${LAST_CHECKED}`, '',
].join('\n');

return [{ json: {
  ok: problems.length === 0, problems, pulse_words: words,
  pulse, explainer, docEntry, docText,
  email_subject: `Weekly Product Pulse + Customer Clarification — ${date}`,
  email_body: `Hi team,\n\n${pulse}\n\n----------------------------------------\nReusable support snippet\n\n${explainer}\n\n(Draft created after approval. Not sent automatically.)`,
}}];
