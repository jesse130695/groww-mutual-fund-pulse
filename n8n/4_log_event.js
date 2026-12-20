// n8n Code node "Log: <event>" — Run Once for All Items
// Copy this node before each "Run Log" Google Sheets append. Change only EVENT.
const EVENT = 'run_started'; // run_started | checks_failed | sent_for_approval | approved | rejected | doc_appended | draft_created
const get = (name) => { try { return $(name).first().json; } catch (e) { return {}; } };
const prep = get('Prep'), ins = get('Check insights'), outp = get('Check outputs'), form = get('Approval Form');
const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
return [{ json: {
  run_id: $execution.id,
  run_time: now,
  event: EVENT,
  reviews_analysed: prep.stats ? prep.stats.total : '',
  themes_found: ins.themes ? ins.themes.length : '',
  fee_issue: ins.fee_issue ? ins.fee_issue.name : '',
  checks_passed: outp.ok === undefined ? '' : (outp.ok ? 'yes' : 'no'),
  problems: (outp.problems || ins.problems || []).join(' | '),
  pulse_words: outp.pulse_words || '',
  approval: form.Decision || '',
  decided_at: form.submittedAt || (form.Decision ? now : ''),
  outcome: { run_started:'started', checks_failed:'stopped before approval', sent_for_approval:'waiting for human', approved:'approved', rejected:'stopped by human', doc_appended:'doc updated', draft_created:'draft ready (not sent)' }[EVENT],
}}];
