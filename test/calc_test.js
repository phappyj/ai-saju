// NODE_PATH=<folder with jsdom>/node_modules node test/calc_test.js
// Compares the page's pillars with a reference 만세력 (test/reference.json, made with the lunar_python library, solar time 30 min past the hour).
// The page uses date-level 절기 (no time of day), so the year and month pillars may differ on a term's first day or the day before. The day and hour pillars must always match.
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const live = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const html = live.replace(/var COUNTER = \{[^}]*\};/, "var COUNTER = { URL: '', KEY: '' };");
const sent = [];
const dom = new JSDOM(html, { url: 'https://phappyj.github.io/ai-saju/', referrer: 'https://m.youtube.com/', runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) { w.fetch = (u, i) => { sent.push({ u, i, body: JSON.parse(i.body) }); return Promise.resolve({ ok: true }); }; w.HTMLElement.prototype.scrollIntoView = () => {}; } });
const w = dom.window, T = w.SAJU_TEST;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'reference.json'), 'utf8'));
const TERMS = [[1,6],[2,4],[3,6],[4,5],[5,6],[6,6],[7,7],[8,8],[9,8],[10,8],[11,7],[12,7]];
const nearTerm = (m, d) => TERMS.some(([tm, td]) => tm === m && Math.abs(td - d) <= 1);
let n = 0, day = 0, hour = 0, ym = 0, ymNear = 0;
for (const [y, m, d, h, ry, rm, rd, rt] of ref) {
  const p = T.calc(y, m, d, h); n++;
  if (p.day.han === rd) day++;
  if (p.hour.han === rt) hour++;
  if (p.year.han === ry && p.month.han === rm) ym++; else if (nearTerm(m, d)) ymNear++;
}
ok(day === n, 'day pillar matches the reference on all ' + n + ' dates (' + day + ')');
ok(hour === n, 'hour pillar matches on all ' + n + ' (' + hour + ')');
ok(ym + ymNear === n, 'year and month pillars match on ' + ym + '/' + n + '; the other ' + ymNear + ' are on or next to a 절기 day');
const p1 = T.calc(2027, 1, 1, 0);
ok(p1.year.han === '丙午' && p1.month.han === '庚子' && p1.day.han === '庚辰', '2027-01-01: 丙午 庚子 庚辰 (' + [p1.year.han, p1.month.han, p1.day.han].join(' ') + ')');
const p2 = T.calc(2000, 1, 1, 12);
ok(p2.day.han === '戊午' && p2.month.han === '丙子', '2000-01-01: day 戊午, month 丙子');
// 2027 line matches its 십성: fire (丁) vs day master
const names = ['비겁', '식상', '재성', '관성', '인성'];
ok([0, 1, 2, 3, 4].every(k => w.SAJU_TEST.LINES[k] && w.SAJU_TEST.LINES[k].length === 2), 'a 2027 line for each of the five relations');
// a run through the form: counter off by default, nothing sent
w.document.getElementById('birth').value = '1990-05-15';
w.document.getElementById('hour').value = '9';
w.document.getElementById('goBtn').click();
w.document.getElementById('demandBtn').click();
ok(w.document.getElementById('result').style.display === 'block' && w.document.getElementById('oneLine').textContent.length > 10, 'form shows a result: ' + w.document.getElementById('oneLine').textContent);
ok(sent.length === 0, 'counter off when URL/KEY are empty: nothing sent');
// with the counter on: only event + source go out
const on = html.replace("var COUNTER = { URL: '', KEY: '' };", "var COUNTER = { URL: 'https://example.supabase.co', KEY: 'anon-test' };");
const sent2 = [];
const dom2 = new JSDOM(on, { url: 'https://phappyj.github.io/ai-saju/', referrer: 'https://m.youtube.com/', runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(x) { x.fetch = (u, i) => { sent2.push({ u, i, body: JSON.parse(i.body) }); return Promise.resolve({ ok: true }); }; x.HTMLElement.prototype.scrollIntoView = () => {}; } });
const w2 = dom2.window;
w2.document.getElementById('birth').value = '1985-11-30'; w2.document.getElementById('hour').value = '23';
w2.document.getElementById('goBtn').click(); w2.document.getElementById('demandBtn').click();
const evs = sent2.map(s => s.body.event);
ok(['saju_view', 'saju_result', 'saju_demand_click'].every(e => evs.includes(e)), 'events sent: ' + evs.join(', '));
const keys = new Set(sent2.flatMap(s => Object.keys(s.body)));
ok([...keys].join(',') === 'event,source' && sent2.every(s => s.body.source === 'youtube'), 'only event and source go out (no birth date or hour): ' + [...keys].join(','));
ok(!sent2.some(s => /1985|11-30|23/.test(JSON.stringify(s.body)) || /1985/.test(s.u)), 'birth data is in no request body or address');
ok(sent2.every(s => s.u === 'https://example.supabase.co/rest/v1/saju_events' && s.i.credentials === 'omit' && s.i.referrerPolicy === 'no-referrer'), 'posts to saju_events, no cookies, no referrer');
