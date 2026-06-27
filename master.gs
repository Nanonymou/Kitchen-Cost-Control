// ============================================================
// master.gs — Business Logic untuk semua entitas Master
// Tidak akses Spreadsheet langsung → semua lewat service.gs
// ============================================================


// ════════════════════════════════════════════════════════════
// MASTER BAHAN
// ════════════════════════════════════════════════════════════

function getBahanAll(allStatus = false) {
  try {
    let rows = readAll(SHEET.BAHAN);
    if (!allStatus) rows = rows.filter(r => String(r.AKTIF) !== 'FALSE');
    log.info('master', 'READ', `getBahanAll: ${rows.length} bahan`);
    return ok(rows);
  } catch (e) {
    log.error('master', 'READ', 'getBahanAll gagal', { error: e.message });
    return fail('Gagal mengambil data bahan: ' + e.message);
  }
}

function getBahanById(idBahan) {
  try {
    const row = readOne(SHEET.BAHAN, 'ID_BAHAN', idBahan);
    if (!row) return fail(`Bahan ${idBahan} tidak ditemukan`);
    return ok(row);
  } catch (e) {
    return fail(e.message);
  }
}

function createBahan(data) {
  try {
    const { valid, missing } = validateRequired(data, ['NAMA_BAHAN', 'SATUAN_BELI', 'SATUAN_PAKAI', 'HARGA_TERAKHIR']);
    if (!valid) return fail('Field wajib tidak lengkap: ' + missing.join(', '));

    // Validasi nilai numerik sebelum akses sheet
    const hargaTerakhir = Number(data.HARGA_TERAKHIR) || 0;
    if (hargaTerakhir <= 0) return fail('Harga Terakhir harus lebih dari 0');

    // Single read — dipakai untuk cek duplikat dan generate ID
    const allBahan = readAll(SHEET.BAHAN);

    // Cek duplikat nama
    const namaBaru = sanitize(data.NAMA_BAHAN);
    const duplicate = allBahan.find(r =>
      r.NAMA_BAHAN.toLowerCase() === namaBaru.toLowerCase()
    );
    if (duplicate) return fail(`Bahan "${namaBaru}" sudah ada`);

    // Validasi supplier jika diisi
    if (data.ID_SUPPLIER && !readOne(SHEET.SUPPLIER, 'ID_SUPPLIER', data.ID_SUPPLIER)) {
      return fail(`Supplier ${data.ID_SUPPLIER} tidak ditemukan`);
    }

    const hargaRata2 = Number(data.HARGA_RATA2) || hargaTerakhir;
    const konversi   = Number(data.KONVERSI) || 1;
    if (konversi <= 0) return fail('Konversi harus lebih dari 0');

    const id = generateId('B', getLastNumber(allBahan.map(r => r.ID_BAHAN)));

    const record = {
      ID_BAHAN       : id,
      NAMA_BAHAN     : namaBaru,
      KATEGORI       : sanitize(data.KATEGORI || ''),
      ID_SUPPLIER    : data.ID_SUPPLIER || '',
      SATUAN_BELI    : sanitize(data.SATUAN_BELI),
      SATUAN_PAKAI   : sanitize(data.SATUAN_PAKAI),
      KONVERSI       : konversi,
      HARGA_TERAKHIR : hargaTerakhir,
      HARGA_RATA2    : hargaRata2,
      STOK_MINIMUM   : Number(data.STOK_MINIMUM) || 0,
      AKTIF          : 'TRUE',
      CATATAN        : sanitize(data.CATATAN || ''),
    };

    insertRow(SHEET.BAHAN, record);
    log.info('master', 'CREATE', `Bahan baru: ${id} - ${record.NAMA_BAHAN}`);
    return ok(record, `Bahan "${record.NAMA_BAHAN}" berhasil ditambahkan dengan ID ${id}`);
  } catch (e) {
    log.error('master', 'CREATE', 'createBahan gagal', { error: e.message });
    return fail('Gagal menambah bahan: ' + e.message);
  }
}

function updateBahan(idBahan, updateData) {
  try {
    if (!readOne(SHEET.BAHAN, 'ID_BAHAN', idBahan)) {
      return fail(`Bahan ${idBahan} tidak ditemukan`);
    }

    // Validasi supplier jika diubah
    if (updateData.ID_SUPPLIER && !readOne(SHEET.SUPPLIER, 'ID_SUPPLIER', updateData.ID_SUPPLIER)) {
      return fail(`Supplier ${updateData.ID_SUPPLIER} tidak ditemukan`);
    }

    // Sanitasi field string
    ['NAMA_BAHAN','KATEGORI','SATUAN_BELI','SATUAN_PAKAI','CATATAN'].forEach(f => {
      if (updateData[f] !== undefined) updateData[f] = sanitize(String(updateData[f]));
    });

    // Konversi numerik
    ['KONVERSI','HARGA_TERAKHIR','HARGA_RATA2','STOK_MINIMUM'].forEach(f => {
      if (updateData[f] !== undefined) updateData[f] = Number(updateData[f]) || 0;
    });

    updateRow(SHEET.BAHAN, 'ID_BAHAN', idBahan, updateData);
    log.info('master', 'UPDATE', `Bahan diupdate: ${idBahan}`);
    return ok(null, `Bahan ${idBahan} berhasil diupdate`);
  } catch (e) {
    log.error('master', 'UPDATE', 'updateBahan gagal', { idBahan, error: e.message });
    return fail('Gagal update bahan: ' + e.message);
  }
}

function deactivateBahan(idBahan) {
  return updateBahan(idBahan, { AKTIF: 'FALSE' });
}

function reactivateBahan(idBahan) {
  return updateBahan(idBahan, { AKTIF: 'TRUE' });
}


// ════════════════════════════════════════════════════════════
// MASTER PRODUK
// ════════════════════════════════════════════════════════════

function getProdukAll(allStatus = false) {
  try {
    let rows = readAll(SHEET.PRODUK);
    if (!allStatus) rows = rows.filter(r => String(r.AKTIF) !== 'FALSE');
    return ok(rows);
  } catch (e) {
    return fail(e.message);
  }
}

function getProdukById(idProduk) {
  try {
    const row = readOne(SHEET.PRODUK, 'ID_PRODUK', idProduk);
    if (!row) return fail(`Produk ${idProduk} tidak ditemukan`);
    return ok(row);
  } catch (e) {
    return fail(e.message);
  }
}

function createProduk(data) {
  try {
    const { valid, missing } = validateRequired(data, ['NAMA_PRODUK', 'HARGA_JUAL', 'SATUAN_JUAL']);
    if (!valid) return fail('Field wajib tidak lengkap: ' + missing.join(', '));

    const hargaJual = Number(data.HARGA_JUAL) || 0;
    if (hargaJual <= 0) return fail('Harga Jual harus lebih dari 0');

    const yieldPcs = Number(data.YIELD_PCS) || 1;
    if (yieldPcs <= 0) return fail('Yield PCS harus lebih dari 0');

    // Single read — dipakai untuk cek duplikat dan generate ID
    const allProduk = readAll(SHEET.PRODUK);
    const namaBaru  = sanitize(data.NAMA_PRODUK);

    // Cek duplikat nama
    const duplicate = allProduk.find(r =>
      r.NAMA_PRODUK.toLowerCase() === namaBaru.toLowerCase()
    );
    if (duplicate) return fail(`Produk "${namaBaru}" sudah ada`);

    const id = generateId('P', getLastNumber(allProduk.map(r => r.ID_PRODUK)));

    const record = {
      ID_PRODUK   : id,
      NAMA_PRODUK : namaBaru,
      KATEGORI    : sanitize(data.KATEGORI || ''),
      HARGA_JUAL  : hargaJual,
      HPP         : 0,
      MARGIN_PCT  : 0,
      YIELD_PCS   : yieldPcs,
      SATUAN_JUAL : sanitize(data.SATUAN_JUAL),
      AKTIF       : 'TRUE',
      CATATAN     : sanitize(data.CATATAN || ''),
    };

    insertRow(SHEET.PRODUK, record);
    log.info('master', 'CREATE', `Produk baru: ${id} - ${record.NAMA_PRODUK}`);
    return ok(record, `Produk "${record.NAMA_PRODUK}" berhasil ditambahkan dengan ID ${id}`);
  } catch (e) {
    log.error('master', 'CREATE', 'createProduk gagal', { error: e.message });
    return fail('Gagal menambah produk: ' + e.message);
  }
}

function updateProduk(idProduk, updateData) {
  try {
    if (!readOne(SHEET.PRODUK, 'ID_PRODUK', idProduk)) {
      return fail(`Produk ${idProduk} tidak ditemukan`);
    }

    ['NAMA_PRODUK','KATEGORI','SATUAN_JUAL','CATATAN'].forEach(f => {
      if (updateData[f] !== undefined) updateData[f] = sanitize(String(updateData[f]));
    });
    if (updateData.HARGA_JUAL !== undefined) updateData.HARGA_JUAL = Number(updateData.HARGA_JUAL) || 0;
    if (updateData.YIELD_PCS   !== undefined) updateData.YIELD_PCS   = Number(updateData.YIELD_PCS)   || 1;

    updateRow(SHEET.PRODUK, 'ID_PRODUK', idProduk, updateData);
    log.info('master', 'UPDATE', `Produk diupdate: ${idProduk}`);
    return ok(null, `Produk ${idProduk} berhasil diupdate`);
  } catch (e) {
    return fail('Gagal update produk: ' + e.message);
  }
}

function deactivateProduk(idProduk) {
  return updateProduk(idProduk, { AKTIF: 'FALSE' });
}

function reactivateProduk(idProduk) {
  return updateProduk(idProduk, { AKTIF: 'TRUE' });
}


// ════════════════════════════════════════════════════════════
// MASTER RESEP (tetap ada untuk kompatibilitas fase berikutnya)
// ════════════════════════════════════════════════════════════

function getResepByProduk(idProduk) {
  try {
    const rows = readWhere(SHEET.RESEP, r => r.ID_PRODUK === idProduk);
    return ok(rows);
  } catch (e) {
    return fail(e.message);
  }
}

function addResepItem(data) {
  try {
    const { valid, missing } = validateRequired(data, ['ID_PRODUK', 'ID_BAHAN', 'JUMLAH', 'SATUAN']);
    if (!valid) return fail('Field wajib tidak lengkap: ' + missing.join(', '));

    if (!readOne(SHEET.PRODUK, 'ID_PRODUK', data.ID_PRODUK)) return fail(`Produk ${data.ID_PRODUK} tidak ditemukan`);
    if (!readOne(SHEET.BAHAN,  'ID_BAHAN',  data.ID_BAHAN))  return fail(`Bahan ${data.ID_BAHAN} tidak ditemukan`);

    const duplicate = readWhere(SHEET.RESEP, r =>
      r.ID_PRODUK === data.ID_PRODUK && r.ID_BAHAN === data.ID_BAHAN
    );
    if (duplicate.length > 0) return fail(`Bahan ${data.ID_BAHAN} sudah ada di resep. Gunakan update.`);

    const existing = readWhere(SHEET.RESEP, r => r.ID_PRODUK === data.ID_PRODUK);
    const seq = String(existing.length + 1).padStart(3, '0');
    const id  = `${data.ID_PRODUK}-${seq}`;

    const record = {
      ID_RESEP  : id,
      ID_PRODUK : data.ID_PRODUK,
      ID_BAHAN  : data.ID_BAHAN,
      JUMLAH    : Number(data.JUMLAH),
      SATUAN    : sanitize(data.SATUAN),
      CATATAN   : sanitize(data.CATATAN || ''),
    };

    insertRow(SHEET.RESEP, record);
    return ok(record);
  } catch (e) {
    return fail('Gagal menambah item resep: ' + e.message);
  }
}

function updateResepItem(idResep, updateData) {
  try {
    updateRow(SHEET.RESEP, 'ID_RESEP', idResep, updateData);
    return ok(null, `Item resep ${idResep} diupdate`);
  } catch (e) {
    return fail(e.message);
  }
}

function deleteResepItem(idResep) {
  try {
    const deleted = deleteRow(SHEET.RESEP, 'ID_RESEP', idResep);
    if (!deleted) return fail(`Item resep ${idResep} tidak ditemukan`);
    return ok(null, `Item resep ${idResep} dihapus`);
  } catch (e) {
    return fail(e.message);
  }
}


// ════════════════════════════════════════════════════════════
// MASTER SUPPLIER
// ════════════════════════════════════════════════════════════

function getSupplierAll(allStatus = false) {
  try {
    let rows = readAll(SHEET.SUPPLIER);
    if (!allStatus) rows = rows.filter(r => String(r.AKTIF) !== 'FALSE');
    return ok(rows);
  } catch (e) {
    return fail(e.message);
  }
}

function getSupplierById(idSupplier) {
  try {
    const row = readOne(SHEET.SUPPLIER, 'ID_SUPPLIER', idSupplier);
    if (!row) return fail(`Supplier ${idSupplier} tidak ditemukan`);
    return ok(row);
  } catch (e) {
    return fail(e.message);
  }
}

function createSupplier(data) {
  try {
    const { valid, missing } = validateRequired(data, ['NAMA_SUPPLIER']);
    if (!valid) return fail('Field wajib tidak lengkap: ' + missing.join(', '));

    // Single read — dipakai untuk cek duplikat dan generate ID
    const allSupplier = readAll(SHEET.SUPPLIER);
    const namaBaru    = sanitize(data.NAMA_SUPPLIER);

    // Cek duplikat
    const duplicate = allSupplier.find(r =>
      r.NAMA_SUPPLIER.toLowerCase() === namaBaru.toLowerCase()
    );
    if (duplicate) return fail(`Supplier "${namaBaru}" sudah ada`);

    const id = generateId('S', getLastNumber(allSupplier.map(r => r.ID_SUPPLIER)));

    const record = {
      ID_SUPPLIER   : id,
      NAMA_SUPPLIER : namaBaru,
      PIC           : sanitize(data.PIC || ''),
      TELEPON       : sanitize(data.TELEPON || ''),
      ALAMAT        : sanitize(data.ALAMAT || ''),
      AKTIF         : 'TRUE',
      CATATAN       : sanitize(data.CATATAN || ''),
    };

    insertRow(SHEET.SUPPLIER, record);
    log.info('master', 'CREATE', `Supplier baru: ${id} - ${record.NAMA_SUPPLIER}`);
    return ok(record, `Supplier "${record.NAMA_SUPPLIER}" ditambahkan dengan ID ${id}`);
  } catch (e) {
    return fail('Gagal menambah supplier: ' + e.message);
  }
}

function updateSupplier(idSupplier, updateData) {
  try {
    if (!readOne(SHEET.SUPPLIER, 'ID_SUPPLIER', idSupplier)) {
      return fail(`Supplier ${idSupplier} tidak ditemukan`);
    }

    ['NAMA_SUPPLIER','PIC','TELEPON','ALAMAT','CATATAN'].forEach(f => {
      if (updateData[f] !== undefined) updateData[f] = sanitize(String(updateData[f]));
    });

    updateRow(SHEET.SUPPLIER, 'ID_SUPPLIER', idSupplier, updateData);
    log.info('master', 'UPDATE', `Supplier diupdate: ${idSupplier}`);
    return ok(null, `Supplier ${idSupplier} berhasil diupdate`);
  } catch (e) {
    return fail('Gagal update supplier: ' + e.message);
  }
}

function deactivateSupplier(idSupplier) {
  return updateSupplier(idSupplier, { AKTIF: 'FALSE' });
}

function reactivateSupplier(idSupplier) {
  return updateSupplier(idSupplier, { AKTIF: 'TRUE' });
}
