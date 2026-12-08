/*
 * API integration tests for YIC Insights (Node 18+, no dependencies).
 *
 * Starts PHP's built-in server against this project, then drives the real HTTP API as each role.
 * It needs the database to be installed (database/install_all.sql). The tests clean up the records they create,
 * so run them against a development database.
 *
 *   node tests/api.test.js
 *
 * Optional environment variables: PHP_BIN (path to php.exe), TEST_PORT, YIC_DB_HOST, YIC_DB_PORT, YIC_DB_USER, YIC_DB_PASS.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8089);
const API = `http://127.0.0.1:${PORT}/api/index.php/`;

function findPhp() {
  if (process.env.PHP_BIN) return process.env.PHP_BIN;
  // Laragon keeps PHP in <laragon>/bin/php/<version>/php.exe; the project is four folders inside <laragon>/www
  const phpDir = path.resolve(root, '..', '..', '..', '..', 'bin', 'php');
  if (fs.existsSync(phpDir)) {
    for (const v of fs.readdirSync(phpDir).sort().reverse()) {
      const exe = path.join(phpDir, v, 'php.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return 'php';
}

class Client {
  constructor() { this.cookie = ''; this.token = ''; this.lastHeaders = null; this.rawCookie = ''; }

  async call(method, route, body, opts = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.cookie) headers.Cookie = this.cookie;
    if (this.token && !opts.noCsrf) headers['X-CSRF-Token'] = this.token;
    const res = await fetch(API + route, { method, headers, body: body ? JSON.stringify(body) : undefined });
    this.lastHeaders = res.headers;
    for (const c of res.headers.getSetCookie ? res.headers.getSetCookie() : []) { this.rawCookie = c; this.cookie = c.split(';')[0]; }
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch (e) { json = { ok: false, raw: text.slice(0, 300) }; }
    return { status: res.status, ...json };
  }

  async csrf() { const r = await this.call('GET', 'auth/csrf', null, { noCsrf: true }); this.token = r.data.token; return r; }
  async login(email, password) { await this.csrf(); return this.call('POST', 'auth/login', { email, password }); }
  async logout() { await this.call('POST', 'auth/logout'); await this.csrf(); }
}

let passed = 0;
const failures = [];
function check(label, condition, extra) {
  if (condition) { passed++; console.log('  ok   ' + label); return; }
  const detail = extra === undefined ? '' : ' -> ' + JSON.stringify(extra).slice(0, 300);
  failures.push(label + detail);
  console.log('  FAIL ' + label + detail);
}
const has = (obj, ...keys) => keys.every((k) => obj && Object.prototype.hasOwnProperty.call(obj, k));

async function run() {
  const anon = new Client();
  const suffix = String(Date.now()).slice(-6);
  const cleanup = { users: [], tickets: [], feedback: [] };

  console.log('== public endpoints and transport security');
  let r = await anon.csrf();
  check('CSRF token issued (64 hex chars)', r.ok && /^[0-9a-f]{64}$/.test(r.data.token), r);
  check('session cookie is HttpOnly + SameSite=Lax', /HttpOnly/i.test(anon.rawCookie) && /SameSite=Lax/i.test(anon.rawCookie), anon.rawCookie);
  check('API sends nosniff and hides X-Powered-By', anon.lastHeaders.get('x-content-type-options') === 'nosniff' && !anon.lastHeaders.get('x-powered-by'));
  r = await anon.call('GET', 'auth/me'); check('me is null when logged out', r.ok && r.data === null, r);
  r = await anon.call('GET', 'tickets'); check('protected endpoint -> 401', r.status === 401 && r.error.code === 'unauthenticated', r);
  r = await anon.call('POST', 'auth/login', { email: 'student@yic.edu.sa', password: 'Student@123' }, { noCsrf: true });
  check('POST without CSRF token -> 403', r.status === 403 && r.error.code === 'csrf', r);
  anon.token = 'f'.repeat(64);
  r = await anon.call('POST', 'auth/login', { email: 'student@yic.edu.sa', password: 'Student@123' });
  check('POST with wrong CSRF token -> 403', r.status === 403 && r.error.code === 'csrf', r);
  await anon.csrf();
  r = await anon.call('POST', 'auth/login', { email: 'student@yic.edu.sa', password: 'wrong' });
  check('wrong password -> generic 401', r.status === 401 && r.error.message === 'Invalid email or password.', r);
  r = await anon.call('POST', 'auth/login', { email: 'nobody@yic.edu.sa', password: 'x' });
  check('unknown email -> identical message (no user enumeration)', r.status === 401 && r.error.message === 'Invalid email or password.', r);
  r = await anon.call('GET', 'lookups/departments'); check('public departments lookup', r.ok && r.data.length >= 10, r);
  r = await anon.call('GET', 'nope'); check('unknown endpoint -> JSON 404', r.status === 404 && r.ok === false, r);

  console.log('== SQL injection attempts');
  r = await anon.call('POST', 'auth/login', { email: "admin@yic.edu.sa' OR '1'='1", password: "' OR '1'='1" });
  check("login with ' OR '1'='1 is rejected", r.status === 401, r);
  r = await anon.call('POST', 'auth/login', { email: "admin@yic.edu.sa'; DROP TABLE users;--", password: 'x' });
  check('login with stacked-query payload is rejected', r.status === 401, r);
  const stu = new Client();
  r = await stu.login('student@yic.edu.sa', 'Student@123');
  check('student login', r.ok && r.data.role === 'student', r);
  r = await stu.call('GET', 'feedback?q=' + encodeURIComponent("' OR '1'='1"));
  check("feedback search with ' OR '1'='1 returns nothing extra", r.ok && r.data.length === 0, r.data && r.data.length);
  r = await stu.call('GET', 'feedback?q=' + encodeURIComponent('%\' UNION SELECT id,email,password_hash,1,1,1,1,1,1,1,1,1,1,1,1 FROM users -- '));
  check('UNION injection returns no rows and no hashes', r.ok && r.data.length === 0 && !JSON.stringify(r).includes('$2y'), r.data && r.data.length);
  r = await stu.call('GET', 'feedback?service_id=' + encodeURIComponent('1 OR 1=1'));
  check('numeric filter with payload does not widen results', r.ok && r.data.every((f) => f.service_id === 1), r.data && r.data.length);
  r = await stu.call('GET', 'tickets?status=' + encodeURIComponent("open' OR '1'='1"));
  check('ticket filter with payload returns nothing', r.ok && r.data.length === 0, r.data && r.data.length);

  console.log('== registration, validation and mass assignment');
  r = await anon.call('POST', 'auth/register', { full_name: 'ab', email: 'bad', student_no: '12', password: 'short', department_id: 1 });
  check('register validation returns field errors', r.status === 422 && has(r.error.fields, 'full_name', 'email', 'student_no', 'password'), r);
  const snum = ('9' + suffix + '000').slice(0, 9);
  r = await anon.call('POST', 'auth/register', {
    full_name: 'Test Locker', email: `lock${suffix}@student.yic.edu.sa`, student_no: snum, password: 'Locker@1234', department_id: 1,
    role: 'admin', is_technician: 1, is_active: 1,
  });
  check('register ignores role/is_technician (mass assignment)', r.ok && r.data.role === 'student' && r.data.is_technician === 0 && !('password_hash' in r.data), r);
  cleanup.users.push(r.data && r.data.id);
  const lockEmail = `lock${suffix}@student.yic.edu.sa`;
  r = await anon.call('POST', 'auth/register', { full_name: 'Dup', email: 'student@yic.edu.sa', student_no: '441400300', password: 'Student@123', department_id: 1 });
  check('duplicate email and student number rejected', r.status === 422 && r.error.fields.email && r.error.fields.student_no, r);

  console.log('== brute-force lockout');
  for (let i = 0; i < 5; i++) await anon.call('POST', 'auth/login', { email: lockEmail, password: 'bad' + i });
  r = await anon.call('POST', 'auth/login', { email: lockEmail, password: 'Locker@1234' });
  check('account locked after 5 failures (429) even with the right password', r.status === 429 && r.error.code === 'locked', r);

  console.log('== student basics');
  r = await stu.call('GET', 'auth/me'); check('me returns the user without a password hash', r.ok && r.data.email === 'student@yic.edu.sa' && !('password_hash' in r.data), r);
  r = await stu.call('GET', 'lookups'); check('lookups shape', r.ok && has(r.data, 'departments', 'services', 'categories', 'technicians') && !('courses' in r.data), r);
  r = await stu.call('GET', 'courses'); check('removed course API answers 404', r.status === 404, r);
  const other = new Client();
  await other.login('s441400301@student.yic.edu.sa', 'Student@123');

  console.log('== feedback');
  r = await stu.call('POST', 'feedback', { service_id: '', rating: 9, comment: 'x' });
  check('feedback validation errors', r.status === 422 && has(r.error.fields, 'service_id', 'rating', 'comment'), r);
  r = await stu.call('POST', 'feedback', { service_id: 999, rating: 5, comment: 'Excellent and friendly service, highly recommended!' });
  check('unknown service rejected', r.status === 422 && r.error.fields.service_id, r);
  r = await stu.call('POST', 'feedback', { service_id: 1, rating: 5, comment: 'Excellent and friendly service, highly recommended!', is_anonymous: true });
  check('create anonymous feedback with positive sentiment', r.ok && r.data.sentiment === 'positive' && r.data.mine === true && r.data.status === 'new', r);
  const fbId = r.data && r.data.id;
  cleanup.feedback.push(fbId);
  r = await other.call('PUT', `feedback/${fbId}`, { rating: 1, comment: 'Trying to edit somebody else feedback.' });
  check('IDOR: another student cannot edit my feedback (403)', r.status === 403, r);
  r = await stu.call('PUT', `feedback/${fbId}`, { rating: 2, comment: 'Changed my mind: the service was slow and confusing.', is_anonymous: false });
  check('edit own new feedback recalculates sentiment', r.ok && r.data.sentiment === 'negative' && r.data.rating === 2, r);
  r = await stu.call('GET', 'feedback'); check('student sees only their own feedback', r.ok && r.data.every((f) => f.mine === true), r.data && r.data.length);
  r = await stu.call('GET', 'users'); check('student cannot list users -> 403', r.status === 403, r);
  r = await stu.call('GET', 'analytics/overview'); check('student cannot see analytics -> 403', r.status === 403, r);
  r = await stu.call('GET', 'activity'); check('student cannot read the activity log -> 403', r.status === 403, r);

  console.log('== tickets');
  r = await stu.call('POST', 'tickets', { title: 'Hi', category_id: 99, priority: 'x', description: 'short' });
  check('ticket validation', r.status === 422 && has(r.error.fields, 'title', 'priority', 'description'), r);
  r = await stu.call('POST', 'tickets', { title: 'API test: projector not working', category_id: 3, priority: 'high', description: 'Created by the automated API test, safe to delete.' });
  check('create ticket', r.ok && r.data.status === 'open' && r.data.overdue === false, r);
  const tid = r.data.id;
  cleanup.tickets.push(tid);
  r = await other.call('GET', `tickets/${tid}`); check('IDOR: another student cannot open my ticket (404)', r.status === 404, r);
  r = await other.call('POST', `tickets/${tid}/comments`, { body: 'I should not be able to comment.' }); check('IDOR: another student cannot comment (404)', r.status === 404, r);
  r = await stu.call('GET', 'tickets?scope=mine'); check('list my tickets', r.ok && r.data.some((t) => t.id === tid), r.data && r.data.length);
  r = await stu.call('POST', `tickets/${tid}/comments`, { body: 'Adding a comment from the test.' }); check('add comment', r.ok, r);
  r = await stu.call('GET', `tickets/${tid}`); check('ticket detail with comments', r.ok && r.data.comments.length === 1 && r.data.comments[0].role === 'student', r);
  r = await stu.call('POST', `tickets/${tid}/status`, { status: 'in_progress' }); check('student cannot start work -> 403', r.status === 403, r);
  r = await stu.call('POST', `tickets/${tid}/status`, { status: 'resolved' }); check('invalid transition open->resolved -> 422', r.status === 422 && r.error.code === 'invalid_transition', r);

  console.log('== admin flow');
  const adm = new Client();
  r = await adm.login('admin@yic.edu.sa', 'Admin@123'); check('admin login', r.ok && r.data.role === 'admin', r);
  r = await adm.call('GET', 'users'); check('list users without password hashes', r.ok && r.data.length >= 40 && !JSON.stringify(r).includes('password_hash'), r.data && r.data.length);
  r = await adm.call('POST', 'users', { full_name: 'Temp User', email: `temp${suffix}@yic.edu.sa`, role: 'staff', is_technician: true, department_id: 1, password: 'Temp@12345' });
  check('create user', r.ok && r.data.is_technician === 1, r);
  const tempId = r.data && r.data.id;
  r = await adm.call('PUT', `users/${tempId}`, { full_name: 'Temp User Edited', email: `temp${suffix}@yic.edu.sa`, role: 'staff', is_technician: false, department_id: 2, is_active: false });
  check('update user (deactivate)', r.ok && r.data.is_active === 0, r);
  r = await adm.call('DELETE', `users/${tempId}`); check('delete user', r.ok, r);
  r = await adm.call('PUT', 'users/1', { full_name: 'Mohammed Moawwadh', email: 'admin@yic.edu.sa', role: 'student', department_id: 1, is_active: true });
  check('admin cannot demote self -> 403', r.status === 403, r);

  const victim = await adm.call('POST', 'users', { full_name: 'Session Victim', email: `victim${suffix}@student.yic.edu.sa`, role: 'student', student_no: ('8' + suffix + '000').slice(0, 9), department_id: 1, password: 'Victim@1234' });
  check('create a user for the deactivation test', victim.ok, victim);
  cleanup.users.push(victim.data && victim.data.id);
  const vc = new Client();
  r = await vc.login(`victim${suffix}@student.yic.edu.sa`, 'Victim@1234'); check('victim can log in', r.ok, r);
  await adm.call('PUT', `users/${victim.data.id}`, { full_name: 'Session Victim', email: `victim${suffix}@student.yic.edu.sa`, role: 'student', department_id: 1, is_active: false });
  r = await vc.call('GET', 'tickets'); check('deactivated user loses access immediately (401)', r.status === 401, r);
  r = await vc.login(`victim${suffix}@student.yic.edu.sa`, 'Victim@1234'); check('deactivated user cannot log in again (403)', r.status === 403 && r.error.code === 'account_disabled', r);

  r = await adm.call('GET', 'tickets'); check('admin sees all tickets', r.ok && r.data.length >= 100 && has(r.data[0], 'overdue', 'technician', 'reporter'), r.data && r.data.length);
  r = await adm.call('POST', `tickets/${tid}/assign`, { assigned_to: 3, priority: 'critical' }); check('assign ticket to technician', r.ok && r.data.assigned_to === 3 && r.data.priority === 'critical', r);
  r = await adm.call('POST', `tickets/${tid}/assign`, { assigned_to: 11 }); check('assigning to a non-technician is rejected', r.status === 422, r);
  r = await adm.call('GET', 'feedback?status=new'); check('admin filters feedback by status', r.ok && r.data.every((f) => f.status === 'new'), r.data && r.data.length);
  r = await adm.call('GET', 'feedback?rating=' + encodeURIComponent('1 OR 1=1')); check('rating filter with payload only returns rating-1 rows', r.ok && r.data.every((f) => f.rating === 1), r.data && r.data.length);
  const anonFb = (await adm.call('GET', 'feedback')).data.find((f) => f.is_anonymous === 1 && !f.mine);
  check('anonymous feedback hides the author from admins', anonFb && anonFb.author === 'Anonymous' && anonFb.user_id === null, anonFb);
  r = await adm.call('POST', `feedback/${fbId}/response`, { response_text: 'Thanks, we are looking into it.' });
  check('responding sets status to responded', r.ok && r.data.status === 'responded' && r.data.response.text.startsWith('Thanks'), r);
  r = await stu.call('PUT', `feedback/${fbId}`, { rating: 3, comment: 'Trying to edit after a response was sent.' });
  check('student cannot edit after review -> 409', r.status === 409 && r.error.code === 'locked', r);

  console.log('== analytics');
  r = await adm.call('GET', 'analytics/overview');
  check('overview shape', r.ok && has(r.data, 'kpis', 'feedback_trend', 'sentiment', 'tickets_by_category', 'service_ratings') && has(r.data.kpis, 'avg_rating', 'avg_satisfaction', 'active_students'), r);
  check('overview contains real numbers', r.data.kpis.total_feedback >= 100 && r.data.sentiment.length === 3 && r.data.service_ratings.length > 0, r.data.kpis);
  r = await adm.call('GET', 'analytics/overview?from=2026-11-01&to=2026-12-31'); check('date filter narrows the data', r.ok && r.data.kpis.total_feedback < 120, r.data && r.data.kpis);
  r = await adm.call('GET', 'analytics/overview?from=2026-12-31&to=2026-01-01'); check('invalid date range -> 422', r.status === 422, r);
  r = await adm.call('GET', 'analytics/overview?from=' + encodeURIComponent("2026-01-01' OR 1=1 --")); check('date filter with payload -> 422', r.status === 422, r);
  r = await adm.call('GET', 'analytics/feedback'); check('feedback analytics', r.ok && r.data.distribution.length === 5 && has(r.data, 'top', 'bottom', 'response_rate', 'avg_response_hours', 'trend', 'sentiment'), r);
  r = await adm.call('GET', 'analytics/tickets'); check('ticket analytics (7x4 heat map)', r.ok && r.data.heatmap.values.length === 7 && r.data.heatmap.values[0].length === 4 && has(r.data, 'by_category', 'by_status', 'resolution_by_category', 'technician_workload', 'avg_satisfaction', 'overdue'), r);
  r = await adm.call('GET', 'analytics/compare'); check('department comparison', r.ok && r.data.length === 10 && has(r.data[0], 'label', 'avg_rating', 'feedback', 'tickets'), r);
  r = await adm.call('GET', 'analytics/courses'); check('removed course analytics answers 404', r.status === 404, r);
  r = await adm.call('GET', 'activity'); check('activity log', r.ok && r.data.length > 0 && has(r.data[0], 'user', 'action'), r);

  console.log('== technician and ticket completion');
  const tech = new Client();
  r = await tech.login('tech@yic.edu.sa', 'Staff@123'); check('technician login', r.ok && r.data.is_technician === 1, r);
  r = await tech.call('GET', 'tickets?scope=work'); check('work queue includes the assigned ticket', r.ok && r.data.some((t) => t.id === tid), r.data && r.data.length);
  r = await tech.call('POST', `tickets/${tid}/status`, { status: 'in_progress' }); check('technician starts work', r.ok && r.data.status === 'in_progress', r);
  r = await tech.call('POST', `tickets/${tid}/status`, { status: 'resolved', resolution_note: '' }); check('resolving requires a note', r.status === 422 && r.error.fields.resolution_note, r);
  r = await tech.call('POST', `tickets/${tid}/status`, { status: 'resolved', resolution_note: 'Replaced the cable.' }); check('technician resolves', r.ok && r.data.status === 'resolved' && r.data.resolved_at, r);
  r = await stu.call('POST', `tickets/${tid}/rating`, { rating: 5 }); check('reporter rates the support', r.ok && r.data.satisfaction_rating === 5, r);
  r = await stu.call('POST', `tickets/${tid}/status`, { status: 'closed' }); check('reporter closes the ticket', r.ok && r.data.status === 'closed', r);
  r = await tech.call('GET', 'users'); check('technician cannot list users -> 403', r.status === 403, r);
  r = await tech.call('GET', 'feedback'); check('technician cannot read feedback -> 403', r.status === 403, r);

  console.log('== cleanup and logout');
  for (const id of cleanup.tickets) await adm.call('DELETE', `tickets/${id}`);
  for (const id of cleanup.feedback) await adm.call('DELETE', `feedback/${id}`);
  for (const id of cleanup.users.filter(Boolean)) { r = await adm.call('DELETE', `users/${id}`); check(`cleanup user ${id}`, r.ok, r); }
  await stu.logout(); r = await stu.call('GET', 'auth/me'); check('logout clears the session', r.ok && r.data === null, r);
}

async function main() {
  const server = spawn(findPhp(), ['-S', `127.0.0.1:${PORT}`, '-t', root, path.join(root, 'tests', 'dev-router.php')], { stdio: ['ignore', 'pipe', 'pipe'] });
  let serverLog = '';
  server.stderr.on('data', (d) => { serverLog += d.toString(); });
  await new Promise((resolve) => setTimeout(resolve, 1500));
  try {
    await run();
  } finally {
    server.kill();
    const problems = serverLog.split('\n').filter((l) => /(fatal|warning|notice|deprecated)/i.test(l) && !/\] 127\.0\.0\.1:\d+ \[\d+\]:/.test(l));
    if (problems.length) console.log('\nPHP reported problems:\n' + problems.join('\n'));
  }
  console.log(`\n${passed} passed, ${failures.length} failed`);
  failures.forEach((f) => console.log(' - ' + f));
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error('Test run crashed:', e); process.exit(1); });
