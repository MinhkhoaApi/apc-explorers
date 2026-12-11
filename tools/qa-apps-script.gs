/* APC explorers: public Q&A and feedback backend (Google Apps Script + Google Sheet).
   The "Questions & feedback" card of every page (apc-ask.js) sends each message here.
   - Every message is saved as a row in the sheet and emailed to NOTIFY (reply-to = the visitor).
   - A row shows publicly on its page section only when you tick "Public" and write an "Answer".
     Only questions whose author agreed to publication can be ticked (column "Consent").
     The visitor's email is never published; the name is shown as typed (leave it empty in the sheet to hide it).

   ONE-TIME SETUP (about 5 minutes, by hand):
   1. Sign in to Google with the account that should own the data. Create a new Google Sheet, name it "APC Q&A".
   2. In the sheet: Extensions > Apps Script. Delete the sample code, paste this whole file, Save.
   3. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone. Deploy, allow the permissions.
   4. Copy the Web app URL (ends in /exec) and paste it in QA_URL at the top of apc-ask.js (or send it to Claude).
   The first message creates the header row. To answer: fill "Answer", tick "Public". It shows on the page within 5 minutes.
   After editing this script later: Deploy > Manage deployments > edit > Version: New version (the URL stays the same). */

var NOTIFY = 'contact@apcproject.com';
var SHEET = 'Q&A';
var HEAD = ['Time', 'Page', 'Section id', 'Section', 'Type', 'Name', 'Email', 'Message', 'Language', 'Link', 'Embedded in', 'Consent', 'Public', 'Answer', 'Answered on'];
var C = {}; HEAD.forEach(function (h, i) { C[h] = i; });

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold').setBackground('#c0392b').setFontColor('#ffffff');
    sh.getRange(2, C['Public'] + 1, 999, 1).insertCheckboxes();
    sh.setColumnWidth(C['Message'] + 1, 380); sh.setColumnWidth(C['Answer'] + 1, 380);
  }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cut_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n); }
/* a cell that starts with = + - @ would run as a formula in the sheet */
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }

/* new message from a page */
function doPost(e) {
  var d; try { d = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad request' }); }
  if (d.botcheck) return out_({ ok: true });                       /* honeypot: bots get a silent "ok" */
  var msg = cut_(d.message, 3000); if (msg.length < 3) return out_({ ok: false, error: 'empty' });
  var mail = cut_(d.email, 120); if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) mail = '';
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var c = CacheService.getScriptCache(), n = Number(c.get('n') || 0);   /* at most 60 messages per 10 minutes overall */
    if (n >= 60) return out_({ ok: false, error: 'busy' }); c.put('n', String(n + 1), 600);
    var row = [new Date(), cut_(d.slug, 60), cut_(d.section_id, 60), cut_(d.section, 160), cut_(d.type, 20), cut_(d.name, 80), mail, msg,
      cut_(d.language, 5), cut_(d.url, 300), cut_(d.embedded_in, 300), d.consent ? 'yes' : 'no', false, '', ''].map(function (v) { return typeof v === 'string' ? safe_(v) : v; });
    sheet_().appendRow(row);
  } finally { lock.releaseLock(); }
  var body = [d.type + ' · ' + d.page + (d.section ? ' · ' + d.section : ''), '', msg, '', 'Name: ' + (cut_(d.name, 80) || '(not given)'),
    'Email: ' + (mail || '(not given)'), 'May be published: ' + (d.consent ? 'yes' : 'no'), 'Language: ' + cut_(d.language, 5),
    'Link: ' + cut_(d.url, 300), d.embedded_in ? 'Embedded in: ' + cut_(d.embedded_in, 300) : '', '',
    'Answer publicly: open the sheet ' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + ', write the Answer and tick Public.'].join('\n');
  var o = { to: NOTIFY, subject: cut_('[APC Explorer] ' + d.type + ' · ' + d.page + (d.section ? ' · ' + d.section : ''), 250), body: body, name: 'APC Explorers website' };
  if (mail) o.replyTo = mail;
  try { MailApp.sendEmail(o); } catch (x) { /* saved in the sheet anyway */ }
  return out_({ ok: true });
}

/* answered, public questions of one page: GET ...?page=<slug> */
function doGet(e) {
  var slug = cut_(e && e.parameter && e.parameter.page, 60);
  var c = CacheService.getScriptCache(), k = 'p:' + slug, hit = c.get(k);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var sh = sheet_(), last = sh.getLastRow(), list = [];
  if (last > 1) sh.getRange(2, 1, last - 1, HEAD.length).getValues().forEach(function (r) {
    if (r[C['Public']] !== true || r[C['Consent']] !== 'yes' || !String(r[C['Answer']]).trim()) return;
    if (slug && r[C['Page']] !== slug) return;
    var when = r[C['Answered on']] || r[C['Time']];
    list.push({ s: r[C['Section id']], t: r[C['Type']], n: String(r[C['Name']]).slice(0, 40), q: String(r[C['Message']]).replace(/^'/, ''),
      a: String(r[C['Answer']]), d: when instanceof Date ? Utilities.formatDate(when, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') : '' });
  });
  list.reverse();
  var txt = JSON.stringify({ ok: true, items: list.slice(0, 200) });
  c.put(k, txt, 300);
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

/* fills "Answered on" when you tick Public (simple trigger, no setup needed) */
function onEdit(e) {
  var sh = e.range.getSheet(); if (sh.getName() !== SHEET || e.range.getRow() < 2) return;
  if (e.range.getColumn() === C['Public'] + 1 && e.value === 'TRUE') {
    var cell = sh.getRange(e.range.getRow(), C['Answered on'] + 1); if (!cell.getValue()) cell.setValue(new Date());
  }
}
