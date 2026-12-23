/**
 * RSVP backend for Walimatul Urus Syamim & Ain.
 * Paste into: Google Sheet > Extensions > Apps Script, then Deploy > Web app.
 */
const SHEET_ID = '1wj8-FqVir7Ii5fergRWYNO2bDDXCwuXiv1igC0ofar4';
const SHEET_NAME = 'RSVP';
const HEADERS = ['Masa Dihantar', 'Nama', 'No. Telefon', 'Kehadiran', 'Bilangan Tetamu', 'Ucapan', 'Jemputan Untuk'];

function getSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#0E2F26').setFontColor('#F8F2E4');
  }
  return sh;
}

/** Trim, cap length, and block spreadsheet formula injection. */
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return json_({ ok: true });            // honeypot: bots
  const nama = clean_(p.nama, 80);
  const telefon = clean_(p.telefon, 20).replace(/^'/, '');
  if (!nama) return json_({ ok: false, error: 'Nama diperlukan.' });
  if (telefon && !/^[0-9+\-\s()]{7,20}$/.test(telefon)) return json_({ ok: false, error: 'No. telefon tidak sah.' });

  const hadir = p.kehadiran === 'Hadir' ? 'Hadir' : 'Tidak Hadir';
  let bil = parseInt(p.bilangan, 10);
  bil = hadir === 'Hadir' ? Math.min(Math.max(bil || 1, 1), 10) : 0;

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    getSheet_().appendRow([
      new Date(), nama, telefon ? "'" + telefon : '', hadir, bil, clean_(p.ucapan, 500), clean_(p.jemputan, 80)
    ]);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true });
}

/** GET ?action=wishes -> latest wishes (name + message only, never phone numbers). */
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action !== 'wishes') return json_({ ok: true, service: 'rsvp' });

  const sh = getSheet_();
  const last = sh.getLastRow();
  if (last < 2) return json_({ ok: true, wishes: [] });
  const start = Math.max(2, last - 199);
  const rows = sh.getRange(start, 1, last - start + 1, 6).getValues();
  const wishes = rows
    .filter(r => String(r[5]).trim())
    .map(r => ({ nama: String(r[1]).replace(/^'/, ''), ucapan: String(r[5]).replace(/^'/, ''), hadir: r[3] }))
    .reverse()
    .slice(0, 60);
  return json_({ ok: true, wishes: wishes });
}

/** Run once from the editor to authorise and create the header row. */
function setup() {
  getSheet_();
}
