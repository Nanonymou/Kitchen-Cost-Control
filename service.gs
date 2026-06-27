// ============================================================
// service.gs — Generic Service Layer untuk Google Sheets
// Semua akses Spreadsheet HARUS lewat file ini.
// master.gs dan modul lain tidak boleh akses Sheet langsung.
// ============================================================

// ─── Spreadsheet Access ──────────────────────────────────────

/**
 * Ambil instance Spreadsheet (singleton pattern sederhana).
 * Jika SPREADSHEET_ID di config kosong → buat baru dan simpan ke PropertiesService.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet() {
  const stored = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  const id = CONFIG.SPREADSHEET_ID || stored;

  if (id) {
    return SpreadsheetApp.openById(id);
  }

  // Auto-create spreadsheet baru
  const ss = SpreadsheetApp.create(CONFIG.APP_NAME + ' - Database');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  console.log('Spreadsheet baru dibuat:', ss.getUrl());
  return ss;
}

/**
 * Ambil sheet berdasarkan nama. Throw jika tidak ditemukan.
 * @param {string} sheetName
 * @returns {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getSheet(sheetName) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error(`Sheet "${sheetName}" tidak ditemukan.`);
  return sheet;
}


// ─── Row ↔ Object Mapping ────────────────────────────────────

/**
 * Konversi array baris mentah + array header → object.
 * @param {string[]} headers
 * @param {any[]} row
 * @returns {Object}
 */
function rowToObj(headers, row) {
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : ''; });
  return obj;
}

/**
 * Konversi object → array baris sesuai urutan header.
 * @param {string[]} headers
 * @param {Object} obj
 * @returns {any[]}
 */
function objToRow(headers, obj) {
  return headers.map(h => (obj[h] !== undefined ? obj[h] : ''));
}


// ─── Generic CRUD ────────────────────────────────────────────

/**
 * Baca semua data dari sheet, kembalikan sebagai array of objects.
 * Baris 1 adalah header. Baris kosong dilewati.
 * @param {string} sheetName
 * @returns {Object[]}
 */
function readAll(sheetName) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return []; // hanya header atau kosong

  const headers = data[0];
  return data.slice(1)
    .filter(row => row.some(cell => cell !== '' && cell !== null))
    .map(row => rowToObj(headers, row));
}

/**
 * Baca satu baris berdasarkan nilai kolom tertentu.
 * @param {string} sheetName
 * @param {string} keyColumn - nama kolom kunci
 * @param {string} keyValue - nilai yang dicari
 * @returns {Object|null}
 */
function readOne(sheetName, keyColumn, keyValue) {
  const rows = readAll(sheetName);
  return rows.find(r => String(r[keyColumn]) === String(keyValue)) || null;
}

/**
 * Tambah baris baru ke sheet.
 * @param {string} sheetName
 * @param {Object} data - object dengan key sesuai nama header
 * @returns {Object} data yang ditambahkan (termasuk CREATED_AT / UPDATED_AT jika ada)
 */
function insertRow(sheetName, data) {
  const sheet = getSheet(sheetName);
  const headers = HEADERS[sheetName];
  if (!headers) throw new Error(`HEADERS untuk "${sheetName}" tidak terdefinisi di config.gs`);

  // Inject timestamp otomatis
  const ts = now();
  if (headers.includes('CREATED_AT')) data.CREATED_AT = ts;
  if (headers.includes('UPDATED_AT')) data.UPDATED_AT = ts;

  const row = objToRow(headers, data);
  sheet.appendRow(row);
  return data;
}

/**
 * Update baris yang cocok dengan keyColumn=keyValue.
 * @param {string} sheetName
 * @param {string} keyColumn
 * @param {string} keyValue
 * @param {Object} updateData - field yang diupdate (partial update didukung)
 * @returns {boolean} true jika ditemukan dan diupdate
 */
function updateRow(sheetName, keyColumn, keyValue, updateData) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const keyIdx = headers.indexOf(keyColumn);
  if (keyIdx === -1) throw new Error(`Kolom "${keyColumn}" tidak ada di sheet "${sheetName}"`);

  for (let i = 1; i < data.length; i++) {
    if (String(data[i][keyIdx]) === String(keyValue)) {
      // Merge: ambil baris lama, timpa dengan field baru
      const existing = rowToObj(headers, data[i]);
      const merged = Object.assign({}, existing, updateData, { UPDATED_AT: now() });
      const newRow = objToRow(headers, merged);

      const range = sheet.getRange(i + 1, 1, 1, headers.length);
      range.setValues([newRow]);
      return true;
    }
  }
  return false; // tidak ditemukan
}

/**
 * Hapus baris berdasarkan key (hard delete).
 * Untuk soft delete, gunakan updateRow dengan field AKTIF = FALSE.
 * @param {string} sheetName
 * @param {string} keyColumn
 * @param {string} keyValue
 * @returns {boolean}
 */
function deleteRow(sheetName, keyColumn, keyValue) {
  const sheet = getSheet(sheetName);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const keyIdx = headers.indexOf(keyColumn);
  if (keyIdx === -1) throw new Error(`Kolom "${keyColumn}" tidak ada di sheet "${sheetName}"`);

  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][keyIdx]) === String(keyValue)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

/**
 * Filter baris dengan kondisi fungsi.
 * @param {string} sheetName
 * @param {function(Object): boolean} filterFn
 * @returns {Object[]}
 */
function readWhere(sheetName, filterFn) {
  return readAll(sheetName).filter(filterFn);
}

/**
 * Cek apakah nilai sudah ada di kolom tertentu (untuk cek duplikat).
 * @param {string} sheetName
 * @param {string} column
 * @param {string} value
 * @returns {boolean}
 */
function exists(sheetName, column, value) {
  return readOne(sheetName, column, value) !== null;
}


// ─── App Config Accessor ─────────────────────────────────────

/**
 * Ambil satu nilai dari MASTER_CONFIG.
 * @param {string} key
 * @returns {string|null}
 */
function getAppConfig(key) {
  const row = readOne(SHEET.APP_CONFIG, 'KEY', key);
  return row ? row.VALUE : null;
}

/**
 * Set / update satu nilai di MASTER_CONFIG.
 * @param {string} key
 * @param {string} value
 */
function setAppConfig(key, value) {
  const exists_ = exists(SHEET.APP_CONFIG, 'KEY', key);
  if (exists_) {
    updateRow(SHEET.APP_CONFIG, 'KEY', key, { VALUE: value });
  } else {
    insertRow(SHEET.APP_CONFIG, { KEY: key, VALUE: value, DESKRIPSI: '' });
  }
}
