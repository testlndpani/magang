/**
 * ==============================================================================
 * ADMIN BULK ENGINE — BULK EDIT, BULK UPDATE & BULK DOWNLOAD (6 MODUL HR)
 * Mendukung:
 *   1. Biodata Peserta (Edit massal, Hapus massal, CSV, Rekap PDF)
 *   2. Verifikasi Pendaftar (Update status/divisi/catatan massal, CSV)
 *   3. Master & Penempatan (Assign divisi/mentor/periode/balasan massal, CSV, Kontrak PDF)
 *   4. Monitoring & Mutasi (Mutasi massal, Perpanjang massal, Tambah Jadwal massal, CSV)
 *   5. Uang Saku / Pani Payment (Update progress 8 tahap/komponen/sync logbook massal, CSV, Draft Finance PDF)
 *   6. Penutupan & Sertifikat (Tutup & terbit sertifikat massal, CSV, Sertifikat 2 Hal / Surat Ket. / Form Nilai PDF)
 * ==============================================================================
 */
(function (global) {
  const selections = {
    biodata: new Set(),
    verifikasi: new Set(),
    penempatan: new Set(),
    monitoring: new Set(),
    uangsaku: new Set(),
    penutupan: new Set()
  };

  function getSet(scope) {
    if (!selections[scope]) selections[scope] = new Set();
    return selections[scope];
  }

  function escHtml(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function safeJsAttr(str) {
    return escHtml(String(str || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'"));
  }

  function getSelectedIds(scope, visibleIds) {
    const set = getSet(scope);
    if (Array.isArray(visibleIds)) {
      const vis = new Set(visibleIds);
      return [...set].filter(id => vis.has(id));
    }
    return [...set];
  }

  function isSelected(scope, id) {
    return getSet(scope).has(id);
  }

  function toggle(scope, id, checked) {
    const set = getSet(scope);
    if (checked) set.add(id);
    else set.delete(id);
    renderAdminView();
  }

  function toggleAll(scope, encodedIds, checked) {
    const set = getSet(scope);
    const ids = String(encodedIds || "").split(",").filter(Boolean);
    if (checked) ids.forEach(id => set.add(id));
    else ids.forEach(id => set.delete(id));
    renderAdminView();
  }

  function clear(scope) {
    getSet(scope).clear();
    renderAdminView();
  }

  function checkboxHtml(scope, id) {
    const chk = isSelected(scope, id) ? "checked" : "";
    return `<input type="checkbox" ${chk} onclick="event.stopPropagation()" onchange="AdminBulk.toggle('${scope}', '${safeJsAttr(id)}', this.checked)" class="w-4 h-4 rounded accent-amber-700 cursor-pointer shrink-0" aria-label="Pilih ${escHtml(id)}" />`;
  }

  function headerCheckboxHtml(scope, visibleIds) {
    const ids = (visibleIds || []).filter(Boolean);
    const selCount = getSelectedIds(scope, ids).length;
    const allChecked = ids.length > 0 && selCount === ids.length;
    const joined = ids.join(",");
    return `<input type="checkbox" ${allChecked ? "checked" : ""} onchange="AdminBulk.toggleAll('${scope}', '${safeJsAttr(joined)}', this.checked)" class="w-4 h-4 rounded accent-amber-700 cursor-pointer" title="Pilih semua (${ids.length})" aria-label="Pilih semua" />`;
  }

  function renderBar(scope, visibleIds, actions) {
    const ids = (visibleIds || []).filter(Boolean);
    if (!ids.length) return "";
    const selected = getSelectedIds(scope, ids);
    const count = selected.length;
    const allChecked = count === ids.length && ids.length > 0;
    const joined = ids.join(",");

    const btnBase = "px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap";

    if (count === 0) {
      return `
        <div class="px-3 py-2 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-wrap items-center justify-between gap-2 text-xs">
          <label class="inline-flex items-center gap-2 font-semibold text-ink-muted cursor-pointer">
            <input type="checkbox" onchange="AdminBulk.toggleAll('${scope}', '${safeJsAttr(joined)}', this.checked)" class="w-4 h-4 rounded accent-amber-700 cursor-pointer" />
            <span>Pilih semua (${ids.length}) untuk <b>Bulk Edit, Update, atau Download</b></span>
          </label>
          <span class="text-[11px] text-ink-subtle">Centang data di bawah untuk mengaktifkan aksi massal</span>
        </div>
      `;
    }

    return `
      <div class="sticky top-16 z-10 p-3 rounded-xl bg-slate-900 text-white shadow-lg border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2.5 text-xs">
          <label class="inline-flex items-center gap-2 cursor-pointer font-bold">
            <input type="checkbox" ${allChecked ? "checked" : ""} onchange="AdminBulk.toggleAll('${scope}', '${safeJsAttr(joined)}', this.checked)" class="w-4 h-4 rounded accent-amber-500 cursor-pointer" />
            <span class="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-extrabold tabular-nums">${count}</span>
            <span>dipilih</span>
          </label>
          <button type="button" onclick="AdminBulk.clear('${scope}')" class="text-[11px] text-slate-300 hover:text-white underline cursor-pointer">Batal pilih</button>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${actions.map(a => `
            <button type="button" onclick="${a.onclick}" class="${btnBase} ${a.cls || "bg-white text-slate-900 hover:bg-slate-100"}">
              <span class="material-symbols-outlined text-[15px]">${a.icon}</span>
              <span>${a.label}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function finishBulkToast(label, res, scope) {
    if (res && res.success) {
      if (scope) getSet(scope).clear();
      reloadAdmin();
      const skipInfo = (res.skipped && res.skipped.length) ? ` (${res.skipped.length} dilewati)` : "";
      showAdminToast(`${label}: ${res.updated ?? 0} data berhasil diperbarui${skipInfo}.`, "success");
    } else {
      showAdminToast((res && res.message) || `Gagal memproses ${label}.`, "error");
    }
  }

  // ============================================================================
  // HELPER: GABUNGKAN BANYAK DOKUMEN HTML MENJADI 1 JENDELA CETAK / PDF
  // ============================================================================
  function openCombinedPrintWindow(title, docsHtml, itemSelector, extraCss) {
    if (!docsHtml.length) {
      showAdminToast("Tidak ada dokumen untuk diunduh.", "error");
      return false;
    }
    const firstStyleMatch = docsHtml[0].match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    const fontLinks = [...docsHtml[0].matchAll(/<link[^>]+rel="stylesheet"[^>]*>/gi)].map(m => m[0]).join("\n");
    const baseStyle = firstStyleMatch ? firstStyleMatch[1] : "";

    const bodyChunks = docsHtml.map(html => {
      const m = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      const inner = m ? m[1] : html;
      return inner.replace(/<div class="toolbar">[\s\S]*?<\/div>\s*<\/div>/i, "");
    });

    const merged = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(title)}</title>
  ${fontLinks}
  <style>
    ${baseStyle}
    ${itemSelector} { page-break-after: always; break-after: page; }
    ${itemSelector}:last-of-type { page-break-after: auto; break-after: auto; }
    .bulk-toolbar {
      position: sticky; top: 0; z-index: 99;
      background: #0f172a; color: #fff;
      padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-family: "Segoe UI", Arial, sans-serif; font-size: 12px;
    }
    .bulk-toolbar button {
      background: #903f00; color: #fff; border: 0; border-radius: 8px;
      padding: 8px 16px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .bulk-toolbar button.sec { background: #334155; }
    @media print { .bulk-toolbar { display: none !important; } }
    ${extraCss || ""}
  </style>
</head>
<body>
  <div class="bulk-toolbar">
    <div><strong>${escHtml(title)}</strong> — ${docsHtml.length} Dokumen Siap Cetak / Simpan PDF</div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">🖨️ Cetak Semua (${docsHtml.length}) / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>
  ${bodyChunks.join("\n")}
</body>
</html>`;

    const w = window.open("", "_blank");
    if (!w) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak / menyimpan PDF massal.");
      return false;
    }
    w.document.open();
    w.document.write(merged);
    w.document.close();
    return true;
  }

  // ============================================================================
  // 1. BULK BIODATA PESERTA
  // ============================================================================
  function openBiodataEditModal() {
    const ids = getSelectedIds("biodata");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const { db } = adminData;
    const deptOpts = [...new Set([...db.ref_divisi.map(d => d.nama_divisi), ...db.peserta_magang.map(p => p.Departemen).filter(Boolean)])];

    openAdminModal(
      `Bulk Edit Biodata • ${ids.length} Peserta`,
      "Ubah Data Massal (Kosongkan yang tidak diubah)",
      `
        <form onsubmit="AdminBulk.submitBiodataEdit(event)" class="space-y-3.5 text-xs">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            Hanya kolom yang diisi yang akan memperbarui <b>${ids.length}</b> peserta terpilih. Kolom kosong tetap mempertahankan data lama.
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Departemen</label>
              <input name="Departemen" list="bulk-dept-list" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
              <datalist id="bulk-dept-list">${deptOpts.map(d => `<option value="${escHtml(d)}"></option>`).join("")}</datalist>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Section</label>
              <input name="Section" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Jenis Magang</label>
              <select name="JenisMagang" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                <option value="Magang Reguler / KP">Magang Reguler / KP</option>
                <option value="PKL / Magang Industri">PKL / Magang Industri</option>
                <option value="Penelitian / Tugas Akhir">Penelitian / Tugas Akhir</option>
                <option value="MSIB / Kampus Merdeka">MSIB / Kampus Merdeka</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Mulai (DoH)</label>
              <input name="Doh/Mulai" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Asal Instansi / Kampus</label>
              <input name="asal_instansi" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Fakultas</label>
              <input name="fakultas" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Program Studi / Jurusan</label>
              <input name="prodi" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Lokasi Instansi</label>
              <input name="LokasiUniversitas/Sekolah" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Daerah Asal</label>
              <input name="Asal" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">PIC Sekolah / Kampus</label>
              <input name="picSekolah" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Simpan Update Massal (${ids.length})</button>
          </div>
        </form>
      `
    );
  }

  async function submitBiodataEdit(e) {
    e.preventDefault();
    const ids = getSelectedIds("biodata");
    const fd = new FormData(e.target);
    const updates = {};
    fd.forEach((v, k) => {
      const val = String(v || "").trim();
      if (val) updates[k] = val;
    });
    if (!Object.keys(updates).length) return showAdminToast("Isi minimal 1 kolom yang ingin diperbarui.", "error");
    const res = await MagangStore.adminBulkAction("biodataUpdate", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Edit Biodata", res, "biodata");
  }

  async function deleteBiodataBulk() {
    const ids = getSelectedIds("biodata");
    if (!ids.length) return;
    if (!confirm(`Hapus ${ids.length} data biodata peserta terpilih secara permanen?`)) return;
    const res = await MagangStore.adminBulkAction("biodataDelete", ids, {});
    finishBulkToast("Bulk Hapus Biodata", res, "biodata");
  }

  function downloadBiodataCSV() {
    const ids = new Set(getSelectedIds("biodata"));
    const rows = adminData.db.peserta_magang.filter(p => ids.has(p.magang_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const headers = [
      "magang_id", "nama_lengkap", "nim_nis", "no_wa", "email", "Doh/Mulai",
      "Asal", "AlamatLengkap", "asal_instansi", "fakultas", "prodi",
      "LokasiUniversitas/Sekolah", "picSekolah", "JenisMagang",
      "Departemen", "Section", "Pic_Departement", "Nomor Surat", "no_rekening"
    ];
    downloadCSV(`biodata_terpilih_${rows.length}_peserta_${MagangStore.todayISO()}.csv`, headers, rows.map(p => headers.map(h => p[h] || "")));
    showAdminToast(`CSV ${rows.length} biodata peserta berhasil diunduh!`, "success");
  }

  function downloadBiodataPDF() {
    const ids = new Set(getSelectedIds("biodata"));
    const rows = adminData.db.peserta_magang.filter(p => ids.has(p.magang_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const logoAbsUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Rekap Biodata Peserta Magang (${rows.length})</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; font-size: 9pt; }
    .bulk-toolbar { background: #0f172a; color: #fff; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; }
    .bulk-toolbar button { background: #903f00; color: #fff; border: 0; border-radius: 6px; padding: 7px 14px; font-weight: 700; cursor: pointer; }
    .wrap { padding: 16px; }
    .kop { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #903f00; padding-bottom: 8px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 8.2pt; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: left; vertical-align: top; }
    th { background: #903f00; color: #fff; }
    @media print { .bulk-toolbar { display: none !important; } .wrap { padding: 0; } }
  </style>
</head>
<body>
  <div class="bulk-toolbar"><strong>Rekap Biodata Peserta Magang (${rows.length} Peserta)</strong><button onclick="window.print()">Cetak / Simpan PDF</button></div>
  <div class="wrap">
    <div class="kop"><img src="${escHtml(logoAbsUrl)}" style="height:30px;" /><div><b>REKAP BIODATA PESERTA MAGANG</b> • Dicetak ${escHtml(MagangStore.todayISO())}</div></div>
    <table>
      <thead><tr><th>No</th><th>ID Magang</th><th>Nama Lengkap</th><th>NIM/NIS</th><th>WA / Email</th><th>Instansi &amp; Prodi</th><th>Departemen / Section</th><th>DoH</th><th>No. Rekening</th></tr></thead>
      <tbody>
        ${rows.map((p, i) => `<tr><td>${i + 1}</td><td>${escHtml(p.magang_id)}</td><td><b>${escHtml(p.nama_lengkap)}</b></td><td>${escHtml(p.nim_nis || "-")}</td><td>${escHtml(p.no_wa || "-")}<br/>${escHtml(p.email || "-")}</td><td>${escHtml(p.asal_instansi || "-")}<br/>${escHtml(p.prodi || "-")}</td><td>${escHtml(p.Departemen || "-")}<br/>${escHtml(p.Section || "-")}</td><td>${escHtml(p["Doh/Mulai"] || "-")}</td><td>${escHtml(p.no_rekening || "-")}</td></tr>`).join("")}
      </tbody>
    </table>
  </div>
</body>
</html>`;
    const w = window.open("", "_blank");
    if (!w) return alert("Pop-up diblokir browser.");
    w.document.open(); w.document.write(html); w.document.close();
  }

  // ============================================================================
  // 2. BULK VERIFIKASI PENDAFTAR
  // ============================================================================
  function openSeleksiModal() {
    const ids = getSelectedIds("verifikasi");
    if (!ids.length) return showAdminToast("Pilih minimal 1 pendaftar.", "error");
    const { db } = adminData;
    openAdminModal(
      `Bulk Update Seleksi • ${ids.length} Pendaftar`,
      "Ubah Status Seleksi Massal",
      `
        <form onsubmit="AdminBulk.submitSeleksi(event)" class="space-y-3.5 text-xs">
          <div>
            <label class="block font-bold text-ink mb-1">Status Seleksi Baru *</label>
            <select name="status_seleksi" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-bold">
              <option value="Menunggu">Menunggu</option>
              <option value="Wawancara">Wawancara</option>
              <option value="Diterima">Diterima</option>
              <option value="Ditolak">Ditolak</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Ubah Divisi Tujuan (Opsional)</label>
            <select name="divisi_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              <option value="">— Pertahankan divisi masing-masing —</option>
              ${db.ref_divisi.map(d => `<option value="${escHtml(d.divisi_id)}">${escHtml(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Catatan Admin (Opsional)</label>
            <textarea name="catatan_admin" rows="2" placeholder="Misal: Lolos seleksi administrasi, jadwal wawancara menyusul" class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Terapkan ke ${ids.length} Pendaftar</button>
          </div>
        </form>
      `
    );
  }

  async function submitSeleksi(e) {
    e.preventDefault();
    const ids = getSelectedIds("verifikasi");
    const fd = new FormData(e.target);
    const updates = {
      status_seleksi: String(fd.get("status_seleksi") || "").trim(),
      divisi_id: String(fd.get("divisi_id") || "").trim(),
      catatan_admin: String(fd.get("catatan_admin") || "").trim()
    };
    const res = await MagangStore.adminBulkAction("seleksiUpdate", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Update Seleksi", res, "verifikasi");
  }

  function downloadSeleksiCSV() {
    const ids = new Set(getSelectedIds("verifikasi"));
    const rows = adminData.db.pendaftaran.filter(d => ids.has(d.daftar_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 pendaftar.", "error");
    const headers = ["daftar_id", "magang_id", "nama_lengkap", "asal_instansi", "prodi", "tanggal_daftar", "divisi", "status_seleksi", "link_cv", "link_proposal", "link_surat_kampus", "catatan_admin"];
    downloadCSV(`pendaftaran_terpilih_${rows.length}_${MagangStore.todayISO()}.csv`, headers, rows.map(d => {
      const p = getPeserta(d.magang_id);
      const div = getDivisi(d.divisi_id);
      return [d.daftar_id, d.magang_id, p?.nama_lengkap || "", p?.asal_instansi || "", p?.prodi || "", d.tanggal_daftar, div?.nama_divisi || d.divisi_id, d.status_seleksi, d.link_cv, d.link_proposal, d.link_surat_kampus, d.catatan_admin];
    }));
    showAdminToast(`CSV ${rows.length} pendaftar berhasil diunduh!`, "success");
  }

  // ============================================================================
  // 3. BULK MASTER & PENEMPATAN (+ BULK KONTRAK MAGANG PDF)
  // ============================================================================
  function openPlacementModal() {
    const ids = getSelectedIds("penempatan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const { db } = adminData;
    const pbLap = db.ref_pembimbing.filter(p => p.peran === "Lapangan");
    const pbKam = db.ref_pembimbing.filter(p => p.peran === "Kampus");

    openAdminModal(
      `Bulk Update Penempatan • ${ids.length} Peserta`,
      "Atur Divisi, Mentor & Periode Massal",
      `
        <form onsubmit="AdminBulk.submitPlacement(event)" class="space-y-3.5 text-xs">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            Kosongkan pilihan yang tidak ingin diubah untuk <b>${ids.length}</b> peserta terpilih.
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Divisi Penempatan</label>
              <select name="divisi_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                ${db.ref_divisi.map(d => `<option value="${escHtml(d.divisi_id)}">${escHtml(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks})</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pembimbing Lapangan</label>
              <select name="pembimbing_lapangan_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                ${pbLap.map(p => `<option value="${escHtml(p.pembimbing_id)}">${escHtml(p.nama_lengkap)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pembimbing Kampus</label>
              <select name="pembimbing_kampus_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                ${pbKam.map(p => `<option value="${escHtml(p.pembimbing_id)}">${escHtml(p.nama_lengkap)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Status Magang / Penempatan</label>
              <div class="grid grid-cols-2 gap-1.5">
                <select name="status_magang" class="px-2 py-2 rounded-lg border border-line bg-white text-xs">
                  <option value="">Periode: tetap</option>
                  <option value="Draft">Draft</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Selesai">Selesai</option>
                </select>
                <select name="status_penempatan" class="px-2 py-2 rounded-lg border border-line bg-white text-xs">
                  <option value="">Penemp.: tetap</option>
                  <option value="Draft">Draft</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Mulai (Opsional)</label>
              <input name="periode_mulai" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Selesai (Opsional)</label>
              <input name="periode_selesai" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Catatan Penempatan / Keterangan</label>
              <input name="catatan_mutasi" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <label class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-line cursor-pointer">
            <input type="checkbox" name="terbitkan_surat_balasan" class="w-4 h-4 accent-amber-700" />
            <span>Sekaligus terbitkan <b>Surat Balasan</b> massal untuk peserta terpilih</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Terapkan (${ids.length} Peserta)</button>
          </div>
        </form>
      `
    );
  }

  async function submitPlacement(e) {
    e.preventDefault();
    const ids = getSelectedIds("penempatan");
    const fd = new FormData(e.target);
    const updates = {};
    ["divisi_id", "pembimbing_lapangan_id", "pembimbing_kampus_id", "status_magang", "status_penempatan", "periode_mulai", "periode_selesai", "catatan_mutasi"].forEach(k => {
      const val = String(fd.get(k) || "").trim();
      if (val) updates[k] = val;
    });
    if (fd.get("terbitkan_surat_balasan") === "on") updates.terbitkan_surat_balasan = true;
    if (!Object.keys(updates).length) return showAdminToast("Pilih minimal 1 perubahan.", "error");
    const res = await MagangStore.adminBulkAction("placementUpdate", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Update Penempatan", res, "penempatan");
  }

  function downloadPlacementCSV() {
    const ids = new Set(getSelectedIds("penempatan"));
    const { db } = adminData;
    const rows = db.peserta_magang.filter(p => ids.has(p.magang_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const headers = ["magang_id", "nama_lengkap", "nim_nis", "asal_instansi", "divisi", "pembimbing_lapangan", "periode_mulai", "periode_selesai", "durasi_hari", "status_magang", "status_penempatan"];
    downloadCSV(`penempatan_terpilih_${rows.length}_${MagangStore.todayISO()}.csv`, headers, rows.map(p => {
      const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
      const pnm = getActivePlacement(p.magang_id);
      const div = pnm ? getDivisi(pnm.divisi_id) : null;
      const pb = pnm ? getPembimbing(pnm.pembimbing_lapangan_id) : null;
      return [p.magang_id, p.nama_lengkap, p.nim_nis, p.asal_instansi, div?.nama_divisi || p.Departemen, pb?.nama_lengkap || "", prd?.periode_mulai || "", prd?.periode_selesai || "", prd?.durasi_hari || "", prd?.status_magang || "", pnm?.status_penempatan || ""];
    }));
    showAdminToast(`CSV ${rows.length} penempatan berhasil diunduh!`, "success");
  }

  function openBulkKontrakModal() {
    const ids = getSelectedIds("penempatan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    openAdminModal(
      `Bulk Download Kontrak • ${ids.length} Peserta`,
      "Cetak Kontrak Magang Massal (TTD Offline)",
      `
        <form onsubmit="AdminBulk.submitBulkKontrak(event)" class="space-y-3.5 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Entitas Perusahaan</label>
              <select name="entity" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
                <option value="GSM">PT. Gorontalo Sejahtera Mining (GSM)</option>
                <option value="PBT">PT. Pani Bersama Tambang (MGR)</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Uang Saku Harian (Rp)</label>
              <input name="uang_saku_harian" type="number" min="0" step="5000" value="50000" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Nomor Awal Urutan</label>
              <input name="start_seq" type="number" min="1" value="63" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Perjanjian</label>
              <input name="tanggal_perjanjian" type="date" value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pihak Pertama (HR Manager)</label>
              <input name="hr_name" value="Adi Firdaus" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Jabatan Pihak Pertama</label>
              <input name="hr_jabatan" value="HR Manager" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <label class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-line cursor-pointer">
            <input type="checkbox" name="show_materai_guide" class="w-4 h-4 accent-amber-700" />
            <span>Tampilkan kotak panduan tempel Materai Rp 10.000</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">print</span>
              Generate ${ids.length} Kontrak (PDF)
            </button>
          </div>
        </form>
      `
    );
  }

  function submitBulkKontrak(e) {
    e.preventDefault();
    const ids = getSelectedIds("penempatan");
    const fd = new FormData(e.target);
    const entity = String(fd.get("entity") || "GSM");
    const startSeq = Number(fd.get("start_seq") || 63);
    const romanMonths = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    const tglStr = String(fd.get("tanggal_perjanjian") || MagangStore.todayISO());
    const dt = new Date(tglStr);
    const roman = romanMonths[isNaN(dt) ? new Date().getMonth() : dt.getMonth()] || "XII";
    const year = isNaN(dt) ? new Date().getFullYear() : dt.getFullYear();
    const logoMgrUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const { db } = adminData;

    const docs = ids.map((mid, idx) => {
      const p = getPeserta(mid) || {};
      const prd = db.periodeMagang.find(x => x.magang_id === mid) || {};
      const pnm = getActivePlacement(mid);
      const div = pnm ? getDivisi(pnm.divisi_id) : null;
      const start = prd.periode_mulai || p["Doh/Mulai"] || tglStr;
      const end = prd.periode_selesai || "";
      const seq = String(startSeq + idx).padStart(3, "0");
      return KontrakMagangGenerator.buildContractHtml({
        magang_id: mid,
        entity,
        nomor_perjanjian: `${seq}/${entity}/HRIR/PM/${roman}/${year}`,
        nama_lengkap: p.nama_lengkap || mid,
        nik: p.nim_nis || "",
        alamat_lengkap: p.AlamatLengkap || p.Asal || "-",
        departemen: div?.nama_divisi || p.Departemen || "Technical Service",
        periode_mulai: start,
        periode_selesai: end,
        jangka_waktu: KontrakMagangGenerator.computeDurationLabel(start, end),
        uang_saku_harian: Number(fd.get("uang_saku_harian") || 50000),
        kota_dibuat: "Marisa",
        tanggal_perjanjian: tglStr,
        hr_name: String(fd.get("hr_name") || "Adi Firdaus").trim(),
        hr_jabatan: String(fd.get("hr_jabatan") || "HR Manager").trim(),
        show_materai_guide: fd.get("show_materai_guide") === "on",
        logoMgrUrl
      });
    });

    closeAdminModal();
    openCombinedPrintWindow(`Bulk Kontrak Magang (${docs.length} Peserta)`, docs, ".paper");
  }

  // ============================================================================
  // 4. BULK MONITORING, MUTASI, PERPANJANG & JADWAL
  // ============================================================================
  function openMutasiModal() {
    const ids = getSelectedIds("monitoring");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const { db } = adminData;
    const pbLap = db.ref_pembimbing.filter(p => p.peran === "Lapangan");
    openAdminModal(
      `Bulk Mutasi • ${ids.length} Peserta`,
      "Mutasi Divisi / Pembimbing Massal",
      `
        <form onsubmit="AdminBulk.submitMutasi(event)" class="space-y-3.5 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Divisi Tujuan</label>
              <select name="divisi_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Pertahankan divisi masing-masing —</option>
                ${db.ref_divisi.map(d => `<option value="${escHtml(d.divisi_id)}">${escHtml(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks})</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pembimbing Lapangan Baru</label>
              <select name="pembimbing_lapangan_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Pertahankan mentor masing-masing —</option>
                ${pbLap.map(p => `<option value="${escHtml(p.pembimbing_id)}">${escHtml(p.nama_lengkap)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Section Baru (Opsional)</label>
              <input name="section" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Efektif Mutasi *</label>
              <input name="tanggal_mulai" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Catatan Mutasi</label>
              <input name="catatan_mutasi" value="Rotasi / mutasi massal oleh HR" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Mutasikan ${ids.length} Peserta</button>
          </div>
        </form>
      `
    );
  }

  async function submitMutasi(e) {
    e.preventDefault();
    const ids = getSelectedIds("monitoring");
    const fd = new FormData(e.target);
    const updates = {
      divisi_id: String(fd.get("divisi_id") || "").trim(),
      pembimbing_lapangan_id: String(fd.get("pembimbing_lapangan_id") || "").trim(),
      section: String(fd.get("section") || "").trim(),
      tanggal_mulai: String(fd.get("tanggal_mulai") || MagangStore.todayISO()),
      catatan_mutasi: String(fd.get("catatan_mutasi") || "").trim()
    };
    const res = await MagangStore.adminBulkAction("mutate", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Mutasi", res, "monitoring");
  }

  function openExtendModal() {
    const ids = getSelectedIds("monitoring");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    openAdminModal(
      `Bulk Perpanjang Periode • ${ids.length} Peserta`,
      "Perpanjang Tanggal Selesai Massal",
      `
        <form onsubmit="AdminBulk.submitExtend(event)" class="space-y-3.5 text-xs">
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Selesai Baru *</label>
            <input name="periode_selesai" type="date" required class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Keterangan Perpanjangan</label>
            <input name="keterangan_status" placeholder="Misal: Perpanjangan periode semester genap" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Perpanjang (${ids.length} Peserta)</button>
          </div>
        </form>
      `
    );
  }

  async function submitExtend(e) {
    e.preventDefault();
    const ids = getSelectedIds("monitoring");
    const fd = new FormData(e.target);
    const res = await MagangStore.adminBulkAction("extend", ids, {
      periode_selesai: String(fd.get("periode_selesai") || ""),
      keterangan_status: String(fd.get("keterangan_status") || "").trim()
    });
    closeAdminModal();
    finishBulkToast("Bulk Perpanjang Periode", res, "monitoring");
  }

  function openScheduleModal() {
    const ids = getSelectedIds("monitoring");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const { db } = adminData;
    openAdminModal(
      `Bulk Jadwal • ${ids.length} Peserta`,
      "Buat Jadwal / Agenda Bersama",
      `
        <form onsubmit="AdminBulk.submitSchedule(event)" class="space-y-3.5 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Nama Kegiatan *</label>
              <input name="nama_kegiatan" required placeholder="Contoh: Sharing Session K3 & Evaluasi Tengah Periode" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Kategori</label>
              <select name="kategori" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="Pelatihan">Pelatihan</option>
                <option value="Onboarding">Onboarding</option>
                <option value="Evaluasi">Evaluasi</option>
                <option value="Presentasi">Presentasi</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">PIC</label>
              <select name="pic" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                ${db.ref_pembimbing.map(p => `<option value="${escHtml(p.pembimbing_id)}">${escHtml(p.nama_lengkap)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Mulai *</label>
              <input name="tanggal_mulai" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Selesai</label>
              <input name="tanggal_selesai" type="date" value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Lokasi / Link Meeting</label>
              <input name="lokasi_link" placeholder="Ruang Training / https://meet.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 text-white font-bold cursor-pointer">Buat Jadwal (${ids.length} Peserta)</button>
          </div>
        </form>
      `
    );
  }

  async function submitSchedule(e) {
    e.preventDefault();
    const ids = getSelectedIds("monitoring");
    const fd = new FormData(e.target);
    const updates = {};
    fd.forEach((v, k) => { updates[k] = String(v || "").trim(); });
    const res = await MagangStore.adminBulkAction("scheduleAdd", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Tambah Jadwal", res, "monitoring");
  }

  function downloadMonitoringCSV() {
    const ids = new Set(getSelectedIds("monitoring"));
    const { db } = adminData;
    const rows = db.periodeMagang.filter(pr => ids.has(pr.magang_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const headers = ["magang_id", "nama_lengkap", "departemen", "pembimbing", "periode_mulai", "periode_selesai", "durasi_hari", "status_magang", "log_disetujui", "log_pending", "log_revisi", "keterangan_status"];
    downloadCSV(`monitoring_terpilih_${rows.length}_${MagangStore.todayISO()}.csv`, headers, rows.map(pr => {
      const p = getPeserta(pr.magang_id);
      const pnm = getActivePlacement(pr.magang_id);
      const div = pnm ? getDivisi(pnm.divisi_id) : null;
      const pb = pnm ? getPembimbing(pnm.pembimbing_lapangan_id) : null;
      const logs = getLogStats(pr.magang_id);
      return [pr.magang_id, p?.nama_lengkap || "", div?.nama_divisi || p?.Departemen || "", pb?.nama_lengkap || "", pr.periode_mulai, pr.periode_selesai, pr.durasi_hari, pr.status_magang, logs.disetujuiAll, logs.pending, logs.revisi, pr.keterangan_status];
    }));
    showAdminToast(`CSV ${rows.length} monitoring berhasil diunduh!`, "success");
  }

  // ============================================================================
  // 5. BULK UANG SAKU / PANI PAYMENT (+ BULK DRAFT LAMPIRAN FINANCE PDF)
  // ============================================================================
  function openUangSakuModal() {
    const ids = getSelectedIds("uangsaku");
    if (!ids.length) return showAdminToast("Pilih minimal 1 data pencairan.", "error");
    openAdminModal(
      `Bulk Update Pani Payment • ${ids.length} Data`,
      "Update Progress & Komponen Uang Saku Massal",
      `
        <form onsubmit="AdminBulk.submitUangSaku(event)" class="space-y-3.5 text-xs">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            Pilih hanya kolom yang ingin diubah untuk <b>${ids.length}</b> pencairan. Memilih <b>Transfer</b> otomatis mengubah status ke <i>Dibayar</i> &amp; menerbitkan kwitansi.
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Progress Approval (8 Tahap)</label>
              <select name="progress_bayar" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-bold">
                <option value="">— Jangan ubah —</option>
                ${PAYMENT_PROGRESS_STAGES.map(st => `<option value="${st}">${st}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Company</label>
              <select name="company" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                ${PAYMENT_COMPANIES.map(c => `<option value="${c}">${c}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Kategori Pembayaran</label>
              <select name="kategori_bayar" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                ${PAYMENT_CATEGORIES.map(k => `<option value="${k}">${k}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Metode Bayar</label>
              <select name="metode_bayar" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">— Jangan ubah —</option>
                <option value="Transfer">Transfer</option>
                <option value="Tunai">Tunai</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tarif Harian (Rp)</label>
              <input name="tarif_per_hari" type="number" min="0" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Biaya Makan (Rp)</label>
              <input name="biaya_makan" type="number" min="0" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Biaya MCU (Rp)</label>
              <input name="biaya_mcu" type="number" min="0" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Potongan (Rp)</label>
              <input name="potongan" type="number" min="0" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Submit HR</label>
              <input name="submit_hr_date" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Transfer / Bayar</label>
              <input name="tanggal_bayar" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Catatan Pembayaran (Opsional)</label>
              <input name="catatan_bayar" placeholder="— Jangan ubah —" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <label class="flex items-center gap-2 p-2.5 rounded-xl bg-teal-50 border border-teal-200 cursor-pointer">
            <input type="checkbox" name="sync_logbook" class="w-4 h-4 accent-teal-700" />
            <span class="text-tertiary font-bold">Sekaligus sinkronkan Hari Hadir Valid dari logbook Disetujui masing-masing peserta</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Update ${ids.length} Pencairan</button>
          </div>
        </form>
      `
    );
  }

  async function submitUangSaku(e) {
    e.preventDefault();
    const ids = getSelectedIds("uangsaku");
    const fd = new FormData(e.target);
    const updates = {};
    ["progress_bayar", "company", "kategori_bayar", "metode_bayar", "tarif_per_hari", "biaya_makan", "biaya_mcu", "potongan", "submit_hr_date", "tanggal_bayar", "catatan_bayar"].forEach(k => {
      const val = String(fd.get(k) || "").trim();
      if (val !== "") updates[k] = val;
    });
    if (fd.get("sync_logbook") === "on") updates.sync_logbook = true;
    if (!Object.keys(updates).length) return showAdminToast("Pilih minimal 1 perubahan.", "error");
    const res = await MagangStore.adminBulkAction("uangSakuUpdate", ids, updates);
    closeAdminModal();
    finishBulkToast("Bulk Update Uang Saku", res, "uangsaku");
  }

  function downloadUangSakuCSV() {
    const ids = new Set(getSelectedIds("uangsaku"));
    const rows = adminData.db.uangSaku.filter(u => ids.has(u.pencairan_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 data pencairan.", "error");
    const headers = ["no", "nomor_pani_payment", "progress_bayar", "company", "program_magang", "departemen", "nama_lengkap", "magang_id", "no_rekening", "periode_bulan", "submit_hr_date", "kategori_bayar", "tarif_per_hari", "hari_hadir_valid", "biaya_makan", "biaya_mcu", "potongan", "total_bayar", "tanggal_bayar", "metode_bayar", "surat_id", "catatan_bayar"];
    downloadCSV(`pani_payment_terpilih_${rows.length}_${MagangStore.todayISO()}.csv`, headers, rows.map((u, idx) => {
      const p = getPeserta(u.magang_id);
      return [idx + 1, u.nomor_pani_payment || u.pencairan_id, getProgressOfUangSaku(u), u.company || "GSM", u.program_magang || p?.asal_instansi || "", u.departemen_bayar || p?.Departemen || "", p?.nama_lengkap || "", u.magang_id, p?.no_rekening || "", u.periode_bulan, u.submit_hr_date || "", u.kategori_bayar || "Uang Saku", u.tarif_per_hari, u.hari_hadir_valid, u.biaya_makan, u.biaya_mcu, u.potongan, u.total_bayar, u.tanggal_bayar, u.metode_bayar, u.surat_id, u.catatan_bayar];
    }));
    showAdminToast(`CSV ${rows.length} data Pani Payment berhasil diunduh!`, "success");
  }

  function downloadFinanceDraftPDF() {
    const ids = new Set(getSelectedIds("uangsaku"));
    const rows = adminData.db.uangSaku.filter(u => ids.has(u.pencairan_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 data pencairan.", "error");
    const logoAbsUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const docs = rows.map(u => {
      const p = buildFinanceDraftPayload(u.magang_id, u.periode_bulan, {
        pencairan: u,
        tarif_per_hari: u.tarif_per_hari,
        hari_hadir_valid: u.hari_hadir_valid,
        biaya_makan: u.biaya_makan,
        biaya_mcu: u.biaya_mcu,
        potongan: u.potongan,
        workWeekMode: simUangSaku.workWeekMode || "5",
        includePending: false,
        catatanTambahan: u.catatan_bayar || ""
      });
      return FinanceLogbookDraft.buildFinanceDraftHtml(Object.assign({}, p, { logoAbsUrl }));
    });
    openCombinedPrintWindow(`Bulk Draft Lampiran Finance (${docs.length} Peserta)`, docs, ".sheet");
  }

  // ============================================================================
  // 6. BULK PENUTUPAN, SERTIFIKAT (2 HAL), SURAT KET. & FORM NILAI PKL
  // ============================================================================
  function openCloseModal() {
    const ids = getSelectedIds("penutupan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][new Date().getMonth()];
    const yr = new Date().getFullYear();
    openAdminModal(
      `Bulk Penutupan & Sertifikat • ${ids.length} Peserta`,
      "Tutup Periode & Terbitkan Dokumen Massal",
      `
        <form onsubmit="AdminBulk.submitClose(event)" class="space-y-3.5 text-xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Jenis Dokumen Terbit *</label>
              <select name="jenis_surat" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="Sertifikat">Sertifikat Magang</option>
                <option value="Surat Keterangan Selesai">Surat Keterangan Selesai</option>
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Nomor Awal Urutan</label>
              <input name="start_seq" type="number" min="1" value="${63 + adminData.db.surat_menyurat.length}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Format Nomor Surat (gunakan <code>{SEQ}</code> untuk nomor urut)</label>
              <input name="nomor_prefix" value="{SEQ}/HR-PETS/${roman}/${yr}" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-semibold" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tujuan Surat (Opsional)</label>
              <input name="tujuan_surat" placeholder="Pimpinan Universitas / Sekolah" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Link Folder Arsip PDF Drive (Opsional)</label>
              <input name="link_sertifikat" type="url" placeholder="https://drive.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
          <label class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-line cursor-pointer">
            <input type="checkbox" name="require_nilai" checked class="w-4 h-4 accent-amber-700" />
            <span>Lewati peserta yang belum memiliki penilaian mentor</span>
          </label>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
            <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Tutup &amp; Terbitkan (${ids.length} Peserta)</button>
          </div>
        </form>
      `
    );
  }

  async function submitClose(e) {
    e.preventDefault();
    const ids = getSelectedIds("penutupan");
    const fd = new FormData(e.target);
    const res = await MagangStore.adminBulkAction("closeInternship", ids, {
      jenis_surat: String(fd.get("jenis_surat") || "Sertifikat"),
      start_seq: Number(fd.get("start_seq") || 1),
      nomor_prefix: String(fd.get("nomor_prefix") || "").trim(),
      tujuan_surat: String(fd.get("tujuan_surat") || "").trim(),
      link_sertifikat: String(fd.get("link_sertifikat") || "").trim(),
      require_nilai: fd.get("require_nilai") === "on"
    });
    closeAdminModal();
    finishBulkToast("Bulk Penutupan & Sertifikat", res, "penutupan");
  }

  function downloadSertifikatPDF() {
    const ids = getSelectedIds("penutupan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const { db } = adminData;
    const logoMgrUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const docs = ids.map(mid => {
      const p = getPeserta(mid) || {};
      const prd = db.periodeMagang.find(x => x.magang_id === mid) || {};
      const pnm = getActivePlacement(mid);
      const div = pnm ? getDivisi(pnm.divisi_id) : {};
      const nil = db.penilaian.find(x => x.magang_id === mid) || null;
      const srt = db.surat_menyurat.find(s => s.magang_id === mid && String(s.jenis_surat).toLowerCase() === "sertifikat") || null;
      return SertifikatMagangGenerator.buildCertificateHtml({
        magang_id: mid,
        nama_lengkap: p.nama_lengkap || mid,
        nim_nis: p.nim_nis || mid,
        asal_instansi: p.asal_instansi || "-",
        divisi: div?.unit_kerja || div?.nama_divisi || p.Departemen || "Processing",
        departemen: div?.nama_divisi || p.Departemen || "Processing",
        periode_mulai: prd.periode_mulai || p["Doh/Mulai"] || "",
        periode_selesai: prd.periode_selesai || MagangStore.todayISO(),
        nomor_sertifikat: srt?.nomor_surat || SertifikatMagangGenerator.generateDefaultCertNo(mid),
        tanggal_terbit: MagangStore.todayISO(),
        penilaian: nil,
        logoMgrUrl
      });
    });
    openCombinedPrintWindow(`Bulk Sertifikat Magang (${docs.length} Peserta — ${docs.length * 2} Hal Landscape)`, docs, ".cert-page");
  }

  function downloadSuratKetPDF() {
    const ids = getSelectedIds("penutupan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    SuratKeteranganGenerator.openBulkWindow(ids, {});
  }

  function downloadFormNilaiPDF() {
    const ids = getSelectedIds("penutupan");
    if (!ids.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    PenilaianPKLForm.openBulkWindow(ids, "filled");
  }

  function downloadPenutupanCSV() {
    const ids = new Set(getSelectedIds("penutupan"));
    const { db } = adminData;
    const rows = db.peserta_magang.filter(p => ids.has(p.magang_id));
    if (!rows.length) return showAdminToast("Pilih minimal 1 peserta.", "error");
    const headers = ["magang_id", "nama_lengkap", "nim_nis", "asal_instansi", "departemen", "periode_mulai", "periode_selesai", "status_magang", "nilai_disiplin", "nilai_teknis", "nilai_komunikasi", "nilai_akhir", "nomor_sertifikat", "status_surat", "link_sertifikat"];
    downloadCSV(`rekap_penutupan_terpilih_${rows.length}_${MagangStore.todayISO()}.csv`, headers, rows.map(p => {
      const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
      const nil = db.penilaian.find(x => x.magang_id === p.magang_id);
      const srt = db.surat_menyurat.find(s => s.magang_id === p.magang_id && ["sertifikat", "surat keterangan selesai"].includes(String(s.jenis_surat).toLowerCase()));
      return [p.magang_id, p.nama_lengkap, p.nim_nis, p.asal_instansi, p.Departemen, prd?.periode_mulai || "", prd?.periode_selesai || "", prd?.status_magang || "", nil?.nilai_disiplin || "", nil?.nilai_teknis || "", nil?.nilai_komunikasi || "", nil?.nilai_akhir || "", srt?.nomor_surat || "", srt?.status_surat || "", nil?.link_sertifikat || srt?.link_file_pdf || ""];
    }));
    showAdminToast(`CSV ${rows.length} rekap penutupan berhasil diunduh!`, "success");
  }

  global.AdminBulk = {
    toggle, toggleAll, clear, isSelected, getSelectedIds,
    checkboxHtml, headerCheckboxHtml, renderBar,
    // 1. Biodata
    openBiodataEditModal, submitBiodataEdit, deleteBiodataBulk, downloadBiodataCSV, downloadBiodataPDF,
    // 2. Verifikasi
    openSeleksiModal, submitSeleksi, downloadSeleksiCSV,
    // 3. Penempatan
    openPlacementModal, submitPlacement, downloadPlacementCSV, openBulkKontrakModal, submitBulkKontrak,
    // 4. Monitoring
    openMutasiModal, submitMutasi, openExtendModal, submitExtend, openScheduleModal, submitSchedule, downloadMonitoringCSV,
    // 5. Uang Saku
    openUangSakuModal, submitUangSaku, downloadUangSakuCSV, downloadFinanceDraftPDF,
    // 6. Penutupan
    openCloseModal, submitClose, downloadSertifikatPDF, downloadSuratKetPDF, downloadFormNilaiPDF, downloadPenutupanCSV
  };
})(window);
