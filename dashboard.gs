// ============================================================
// dashboard.gs — Agregasi data lengkap untuk Dashboard
// Menggabungkan data dari: Resep, HPP, Inventory, Pembelian
// ============================================================

/**
 * Ambil ringkasan lengkap untuk Dashboard.
 * Menggabungkan data master, HPP, inventory, dan pembelian.
 * @returns {{success, data}}
 */
function getDashboardSummary() {
  try {
    // ── 1. Master Data counts ────────────────────────────────
    var allBahan    = readAll(SHEET.BAHAN).filter(function(r){ return String(r.AKTIF) !== 'FALSE'; });
    var allProduk   = readAll(SHEET.PRODUK).filter(function(r){ return String(r.AKTIF) !== 'FALSE'; });
    var allSupplier = readAll(SHEET.SUPPLIER).filter(function(r){ return String(r.AKTIF) !== 'FALSE'; });

    // ── 2. HPP & Margin ringkasan ────────────────────────────
    var hppSemua = [];
    var avgMargin = 0;
    var totalProdukBerResep = 0;
    var produkMarginRendah = [];
    try {
      var hppRes = getRingkasanHPPSemua();
      if (hppRes.success && hppRes.data) {
        hppSemua = hppRes.data;
        totalProdukBerResep = hppSemua.filter(function(p){ return p.STATUS_RESEP === 'ADA'; }).length;
        var produkValid = hppSemua.filter(function(p){ return p.STATUS_RESEP === 'ADA' && p.HARGA_JUAL > 0; });
        if (produkValid.length > 0) {
          avgMargin = _round2(
            produkValid.reduce(function(sum, p){ return sum + p.MARGIN_PCT; }, 0) / produkValid.length
          );
        }
        // Produk dengan margin < 20%
        produkMarginRendah = produkValid
          .filter(function(p){ return p.MARGIN_PCT < 20; })
          .sort(function(a, b){ return a.MARGIN_PCT - b.MARGIN_PCT; })
          .slice(0, 5);
      }
    } catch(e) {
      log.warn('dashboard', 'HPP', 'Gagal ambil HPP: ' + e.message);
    }

    // ── 3. Inventory / Stok ──────────────────────────────────
    var lowStockItems = [];
    var totalNilaiStok = 0;
    var invSummary = null;
    try {
      var invRes = getInventorySummary();
      if (invRes.success && invRes.data) {
        invSummary = invRes.data;
        totalNilaiStok = invRes.data.totalNilaiStok || 0;
        lowStockItems = (invRes.data.lowStock || []).slice(0, 5);
      }
    } catch(e) {
      log.warn('dashboard', 'INV', 'Gagal ambil inventory: ' + e.message);
    }

    // ── 4. Pembelian bulan ini ────────────────────────────────
    var totalPembelianBulanIni = 0;
    var jumlahTransaksiPembelian = 0;
    var pembelianTerbaru = [];
    try {
      var allPurchase = _invReadAll(INV_SHEET.PURCHASE);
      var now_ = new Date();
      var bulanIni = allPurchase.filter(function(p) {
        if (!p.TANGGAL || String(p.STATUS) === 'VOID') return false;
        var tgl = new Date(p.TANGGAL);
        return tgl.getFullYear() === now_.getFullYear() && tgl.getMonth() === now_.getMonth();
      });
      totalPembelianBulanIni = bulanIni.reduce(function(s, p){ return s + (Number(p.TOTAL_HARGA) || 0); }, 0);
      jumlahTransaksiPembelian = bulanIni.length;
      // 5 pembelian terbaru (semua status aktif, urut tanggal desc)
      pembelianTerbaru = allPurchase
        .filter(function(p){ return String(p.STATUS) !== 'VOID'; })
        .sort(function(a, b){ return new Date(b.TANGGAL) - new Date(a.TANGGAL); })
        .slice(0, 5)
        .map(function(p){
          return {
            ID_PURCHASE  : p.ID_PURCHASE,
            TANGGAL      : p.TANGGAL,
            NAMA_BAHAN   : p.NAMA_BAHAN || p.ID_BAHAN,
            QTY_BELI     : p.QTY_BELI,
            SATUAN_BELI  : p.SATUAN_BELI,
            TOTAL_HARGA  : Number(p.TOTAL_HARGA) || 0,
            NAMA_SUPPLIER: p.NAMA_SUPPLIER || p.ID_SUPPLIER || '-',
          };
        });
    } catch(e) {
      log.warn('dashboard', 'PURCHASE', 'Gagal ambil pembelian: ' + e.message);
    }

    // ── 5. Top HPP products ───────────────────────────────────
    var topMargin = hppSemua
      .filter(function(p){ return p.STATUS_RESEP === 'ADA'; })
      .sort(function(a, b){ return b.MARGIN_PCT - a.MARGIN_PCT; })
      .slice(0, 5);

    // ── 6. Resep count ────────────────────────────────────────
    var allResepRows = [];
    var totalResepItems = 0;
    try {
      allResepRows = readAll(SHEET.RESEP);
      totalResepItems = allResepRows.length;
    } catch(e) {}

    return ok({
      // Master
      totalBahan              : allBahan.length,
      totalProduk             : allProduk.length,
      totalSupplier           : allSupplier.length,
      // Resep & HPP
      totalProdukBerResep     : totalProdukBerResep,
      totalResepItems         : totalResepItems,
      avgMargin               : avgMargin,
      hppSemua                : hppSemua,
      topMargin               : topMargin,
      produkMarginRendah      : produkMarginRendah,
      // Inventory
      lowStockItems           : lowStockItems,
      totalNilaiStok          : totalNilaiStok,
      invSummary              : invSummary,
      // Pembelian
      totalPembelianBulanIni  : totalPembelianBulanIni,
      jumlahTransaksiPembelian: jumlahTransaksiPembelian,
      pembelianTerbaru        : pembelianTerbaru,
      // Meta
      lastUpdated             : now(),
    });
  } catch (e) {
    log.error('dashboard', 'READ', 'getDashboardSummary gagal', { error: e.message });
    return fail('Gagal mengambil ringkasan dashboard: ' + e.message);
  }
}

/**
 * API wrapper untuk getDashboardSummary.
 */
function apiGetDashboardSummary() {
  return getDashboardSummary();
}
