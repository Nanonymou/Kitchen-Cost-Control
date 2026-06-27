// ============================================================
// config.gs — Konstanta global, nama sheet, dan header kolom
// Tidak ada logic di sini, hanya deklarasi.
// ============================================================

const CONFIG = {
  APP_NAME: 'Kitchen Cost Control',
  VERSION: '1.2.0',
  SPREADSHEET_ID: '', // Kosongkan → auto-create, atau isi ID yang sudah ada
  TIMEZONE: 'Asia/Makassar',
};

// Nama sheet sesuai desain database
const SHEET = {
  BAHAN      : 'MASTER_BAHAN',
  PRODUK     : 'MASTER_PRODUK',
  RESEP      : 'MASTER_RESEP',
  SUPPLIER   : 'MASTER_SUPPLIER',
  APP_CONFIG : 'MASTER_CONFIG',
  LOG        : 'SYSTEM_LOG',
};

// Header kolom setiap sheet — urutan ini dipakai service.gs untuk map objek ↔ row
const HEADERS = {

  MASTER_BAHAN: [
    'ID_BAHAN',
    'NAMA_BAHAN',
    'KATEGORI',
    'ID_SUPPLIER',
    'SATUAN_BELI',     // kg, liter, karung, dll
    'SATUAN_PAKAI',    // gram, ml, pcs, dll
    'KONVERSI',        // 1 satuan beli = N satuan pakai (e.g. 1 kg = 1000 gram)
    'HARGA_TERAKHIR',  // harga beli terakhir per satuan beli
    'HARGA_RATA2',     // weighted average price per satuan beli
    'STOK_MINIMUM',    // threshold alert (dalam satuan pakai)
    'AKTIF',
    'CATATAN',
    'CREATED_AT',
    'UPDATED_AT',
  ],

  MASTER_PRODUK: [
    'ID_PRODUK',
    'NAMA_PRODUK',
    'KATEGORI',
    'HARGA_JUAL',
    'HPP',           // HPP per pcs — dihitung otomatis oleh recipe_engine.gs
    'MARGIN_PCT',    // % margin — dihitung otomatis oleh recipe_engine.gs
    'YIELD_PCS',     // jumlah pcs yang dihasilkan 1 batch resep (default 1)
    'SATUAN_JUAL',
    'AKTIF',
    'CATATAN',
    'CREATED_AT',
    'UPDATED_AT',
  ],

  MASTER_RESEP: [
    'ID_RESEP',
    'ID_PRODUK',
    'ID_BAHAN',
    'JUMLAH',
    'SATUAN',
    'CATATAN',
    'CREATED_AT',
    'UPDATED_AT',
  ],

  MASTER_SUPPLIER: [
    'ID_SUPPLIER',
    'NAMA_SUPPLIER',
    'PIC',             // Person in Charge
    'TELEPON',
    'ALAMAT',
    'AKTIF',
    'CATATAN',
    'CREATED_AT',
    'UPDATED_AT',
  ],

  MASTER_CONFIG: [
    'KEY',
    'VALUE',
    'DESKRIPSI',
    'UPDATED_AT',
  ],

  SYSTEM_LOG: [
    'TIMESTAMP',
    'LEVEL',
    'MODULE',
    'ACTION',
    'MESSAGE',
    'USER',
    'DETAIL',
  ],

};

const DEFAULT_APP_CONFIG = [
  { KEY: 'OUTLET_NAME',      VALUE: 'Dimsum Outlet',  DESKRIPSI: 'Nama outlet' },
  { KEY: 'CURRENCY',         VALUE: 'IDR',            DESKRIPSI: 'Mata uang' },
  { KEY: 'HPP_METHOD',       VALUE: 'WEIGHTED_AVG',   DESKRIPSI: 'Metode kalkulasi HPP' },
  { KEY: 'LOW_STOCK_ALERT',  VALUE: 'TRUE',           DESKRIPSI: 'Aktifkan alert stok minimum' },
  { KEY: 'LOG_LEVEL',        VALUE: 'INFO',           DESKRIPSI: 'Level log minimum (INFO/WARN/ERROR)' },
];
