// ============================================================
// utils.gs — Fungsi utilitas umum
// Dipanggil oleh semua layer. Tidak memanggil service/master.
// ============================================================

// ─── ID Generator ───────────────────────────────────────────

/**
 * Generate ID dengan prefix dan zero-padding.
 * Contoh: generateId('B', 3) → 'B003'
 * @param {string} prefix - Huruf prefix
 * @param {number} lastNumber - Nomor terakhir yang sudah ada
 * @param {number} [padding=3] - Jumlah digit
 * @returns {string}
 */
function generateId(prefix, lastNumber, padding = 3) {
  const next = (parseInt(lastNumber) || 0) + 1;
  return prefix + String(next).padStart(padding, '0');
}

/**
 * Ambil nomor urut terakhir dari array ID (format: PREFIX + angka).
 * Contoh: getLastNumber(['B001','B002','B005']) → 5
 * @param {string[]} ids
 * @returns {number}
 */
function getLastNumber(ids) {
  if (!ids || ids.length === 0) return 0;
  const numbers = ids.map(id => parseInt(id.replace(/\D/g, '')) || 0);
  return Math.max(...numbers);
}


// ─── Date & Time ────────────────────────────────────────────

/**
 * Timestamp ISO dengan timezone dari CONFIG.
 * @returns {string} e.g. "2025-06-25T14:30:00+08:00"
 */
function now() {
  return Utilities.formatDate(
    new Date(),
    CONFIG.TIMEZONE,
    "yyyy-MM-dd'T'HH:mm:ss"
  );
}

/**
 * Format tanggal ke string lokal.
 * @param {Date|string} date
 * @param {string} [fmt='dd/MM/yyyy']
 * @returns {string}
 */
function formatDate(date, fmt = 'dd/MM/yyyy') {
  if (!date) return '';
  const d = (date instanceof Date) ? date : new Date(date);
  if (isNaN(d.getTime())) return '';   // invalid date guard
  return Utilities.formatDate(d, CONFIG.TIMEZONE, fmt);
}


// ─── Number & Currency ──────────────────────────────────────

/**
 * Format angka ke Rupiah tanpa library eksternal.
 * @param {number} value
 * @returns {string} e.g. "Rp 12.500"
 */
function formatRupiah(value) {
  if (value == null || isNaN(value)) return 'Rp 0';
  return 'Rp ' + Number(value).toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Parse string Rupiah kembali ke number.
 * @param {string} str
 * @returns {number}
 */
function parseRupiah(str) {
  if (!str) return 0;
  return parseFloat(String(str).replace(/[Rp.\s]/g, '').replace(',', '.')) || 0;
}

/**
 * Hitung persentase margin.
 * @param {number} hargaJual
 * @param {number} hpp
 * @returns {number} persen, 2 desimal
 */
function calcMargin(hargaJual, hpp) {
  if (!hargaJual || hargaJual === 0) return 0;
  return parseFloat(((hargaJual - hpp) / hargaJual * 100).toFixed(2));
}


// ─── Response Builder ────────────────────────────────────────

/**
 * Standard response sukses untuk google.script.run.
 * @param {*} data
 * @param {string} [message]
 * @returns {{success: boolean, data: *, message: string}}
 */
function ok(data, message = 'Berhasil') {
  return { success: true, data, message };
}

/**
 * Standard response error.
 * @param {string} message
 * @param {*} [detail]
 * @returns {{success: boolean, data: null, message: string, detail: *}}
 */
function fail(message, detail = null) {
  return { success: false, data: null, message, detail };
}


// ─── Logger ─────────────────────────────────────────────────

/**
 * Tulis log ke sheet SYSTEM_LOG.
 * Tidak throw error — log tidak boleh menghentikan proses utama.
 * @param {string} level - INFO | WARN | ERROR
 * @param {string} module - nama file/fungsi pemanggil
 * @param {string} action - CREATE | READ | UPDATE | DELETE | SYSTEM
 * @param {string} message
 * @param {Object} [detail]
 */
function writeLog(level, module, action, message, detail = null) {
  try {
    const logLevel = getAppConfig('LOG_LEVEL') || 'INFO';
    const levels = { INFO: 0, WARN: 1, ERROR: 2 };
    if ((levels[level] || 0) < (levels[logLevel] || 0)) return;

    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(SHEET.LOG);
    if (!sheet) return;

    sheet.appendRow([
      now(),
      level,
      module,
      action,
      message,
      Session.getActiveUser().getEmail() || 'system',
      detail ? JSON.stringify(detail) : '',
    ]);
  } catch (e) {
    // Sengaja silent — log error tidak boleh cascade
    console.error('LOG FAILED:', e.message);
  }
}

// Shorthand
const log = {
  info  : (mod, act, msg, d) => writeLog('INFO',  mod, act, msg, d),
  warn  : (mod, act, msg, d) => writeLog('WARN',  mod, act, msg, d),
  error : (mod, act, msg, d) => writeLog('ERROR', mod, act, msg, d),
};


// ─── Validation ──────────────────────────────────────────────

/**
 * Validasi field wajib ada dan tidak kosong.
 * @param {Object} data
 * @param {string[]} requiredFields
 * @returns {{valid: boolean, missing: string[]}}
 */
function validateRequired(data, requiredFields) {
  const missing = requiredFields.filter(f => {
    const val = data[f];
    return val === undefined || val === null || String(val).trim() === '';
  });
  return { valid: missing.length === 0, missing };
}

/**
 * Sanitasi string — trim dan remove karakter berbahaya untuk Sheets formula injection.
 * @param {string} str
 * @returns {string}
 */
function sanitize(str) {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/^[=+\-@]/, "'$&"); // prefix formula injection
}
