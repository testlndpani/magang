/**
 * ==============================================================================
 * SIMULATOR KEHADIRAN LOGBOOK & GENERATOR DRAFT LAMPIRAN TRANSFER FINANCE
 * Merdeka Gold Resources — PT Pani Bersama Tambang (Pani Gold Project)
 * Khusus Admin HR & L&D -> Diserahkan ke Tim Finance sebagai Bukti Transfer
 * ==============================================================================
 */
(function (global) {
  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatRupiah(num) {
    return "Rp " + Number(num || 0).toLocaleString("id-ID");
  }

  function formatDateID(iso) {
    if (!iso) return "-";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    const m = MONTHS_ID[parseInt(p[1], 10) - 1] || p[1];
    return `${parseInt(p[2], 10)} ${m.slice(0, 3)} ${p[0]}`;
  }

  function formatMonthLabel(ym) {
    if (!ym || !String(ym).includes("-")) return ym || "-";
    const [y, m] = String(ym).split("-");
    return `${MONTHS_ID[parseInt(m, 10) - 1] || m} ${y}`;
  }

  function terbilangInt(n) {
    const num = Math.floor(Math.abs(Number(n || 0)));
    if (num === 0) return "Nol";
    const satuan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
    if (num < 12) return satuan[num];
    if (num < 20) return terbilangInt(num - 10) + " Belas";
    if (num < 100) return terbilangInt(Math.floor(num / 10)) + " Puluh" + (num % 10 ? " " + terbilangInt(num % 10) : "");
    if (num < 200) return "Seratus" + (num - 100 ? " " + terbilangInt(num - 100) : "");
    if (num < 1000) return terbilangInt(Math.floor(num / 100)) + " Ratus" + (num % 100 ? " " + terbilangInt(num % 100) : "");
    if (num < 2000) return "Seribu" + (num - 1000 ? " " + terbilangInt(num - 1000) : "");
    if (num < 1000000) return terbilangInt(Math.floor(num / 1000)) + " Ribu" + (num % 1000 ? " " + terbilangInt(num % 1000) : "");
    if (num < 1000000000) return terbilangInt(Math.floor(num / 1000000)) + " Juta" + (num % 1000000 ? " " + terbilangInt(num % 1000000) : "");
    return terbilangInt(Math.floor(num / 1000000000)) + " Miliar" + (num % 1000000000 ? " " + terbilangInt(num % 1000000000) : "");
  }

  function toTerbilangRupiah(n) {
    const val = Math.max(0, Math.round(Number(n || 0)));
    return terbilangInt(val) + " Rupiah";
  }

  /**
   * Analisis Kehadiran Bulanan dari sheet `logbook` untuk 1 peserta pada periode `YYYY-MM`.
   * workWeekMode: "5" (Senin–Jumat) | "6" (Senin–Sabtu)
   */
  function analyzeMonthlyAttendance(db, magangId, periodeBulan, workWeekMode = "5") {
    const ym = String(periodeBulan || MagangStore.todayISO().slice(0, 7));
    const [yearStr, monthStr] = ym.split("-");
    const year = parseInt(yearStr, 10) || new Date().getFullYear();
    const month = parseInt(monthStr, 10) || (new Date().getMonth() + 1);
    const daysInMonth = new Date(year, month, 0).getDate();

    const logs = (db.logbook || [])
      .filter(l => l.magang_id === magangId && String(l.tanggal || "").startsWith(ym))
      .sort((a, b) => String(a.tanggal).localeCompare(String(b.tanggal)));

    // Index logbook per tanggal (bila ada beberapa entri di hari yang sama, prioritaskan Disetujui)
    const logByDate = {};
    logs.forEach(l => {
      const d = String(l.tanggal || "").slice(0, 10);
      if (!logByDate[d]) logByDate[d] = [];
      logByDate[d].push(l);
    });

    const dailyCalendar = [];
    let workingDaysTotal = 0;
    let approvedDays = 0;
    let pendingDays = 0;
    let revisiDays = 0;
    let absentWorkDays = 0;
    let totalHoursApproved = 0;
    let totalHoursAll = 0;
    const absentDates = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      const dow = new Date(year, month - 1, day).getDay(); // 0=Min, 6=Sab
      const isWorkDay = workWeekMode === "6" ? (dow >= 1 && dow <= 6) : (dow >= 1 && dow <= 5);
      const dayLogs = logByDate[iso] || [];

      let dayStatus = isWorkDay ? "Tidak Masuk" : "Libur";
      let primaryLog = null;
      if (dayLogs.length > 0) {
        const disetujui = dayLogs.find(x => x.status_verifikasi === "Disetujui");
        const pending = dayLogs.find(x => x.status_verifikasi === "Pending");
        const revisi = dayLogs.find(x => x.status_verifikasi === "Revisi");
        if (disetujui) {
          dayStatus = "Disetujui";
          primaryLog = disetujui;
        } else if (pending) {
          dayStatus = "Pending";
          primaryLog = pending;
        } else if (revisi) {
          dayStatus = "Revisi";
          primaryLog = revisi;
        } else {
          dayStatus = dayLogs[0].status_verifikasi || "Pending";
          primaryLog = dayLogs[0];
        }
      }

      if (isWorkDay) workingDaysTotal++;

      if (dayStatus === "Disetujui") {
        approvedDays++;
      } else if (dayStatus === "Pending") {
        pendingDays++;
      } else if (dayStatus === "Revisi") {
        revisiDays++;
      } else if (dayStatus === "Tidak Masuk") {
        absentWorkDays++;
        absentDates.push(iso);
      }

      dayLogs.forEach(l => {
        const hrs = Number(l.jam_kerja || 0);
        totalHoursAll += hrs;
        if (l.status_verifikasi === "Disetujui") totalHoursApproved += hrs;
      });

      dailyCalendar.push({
        day,
        iso,
        dow,
        dayName: DAYS_SHORT[dow],
        isWorkDay,
        status: dayStatus,
        logs: dayLogs,
        primaryLog
      });
    }

    const filledDays = approvedDays + pendingDays + revisiDays;
    const attendanceRate = workingDaysTotal > 0 ? Math.round((approvedDays / workingDaysTotal) * 100) : 0;

    return {
      periodeBulan: ym,
      periodeLabel: formatMonthLabel(ym),
      workWeekMode,
      daysInMonth,
      workingDaysTotal,
      approvedDays,
      pendingDays,
      revisiDays,
      filledDays,
      absentWorkDays,
      absentDates,
      attendanceRate,
      totalHoursApproved: Math.round(totalHoursApproved * 10) / 10,
      totalHoursAll: Math.round(totalHoursAll * 10) / 10,
      logs,
      dailyCalendar
    };
  }

  function calculateAllowance(params) {
    const tarif = Number(params.tarif_per_hari || 0);
    const hari = Number(params.hari_hadir_valid || 0);
    const makan = Number(params.biaya_makan || 0);
    const mcu = Number(params.biaya_mcu || 0);
    const potongan = Number(params.potongan || 0);
    const subtotalHadir = tarif * hari;
    const totalBayar = Math.max(0, subtotalHadir + makan + mcu - potongan);
    return { tarif, hari, makan, mcu, potongan, subtotalHadir, totalBayar };
  }

  /**
   * Bangun HTML Dokumen Resmi A4:
   * "DRAFT REKAP LOGBOOK & PENGAJUAN TRANSFER UANG SAKU MAGANG" (Lampiran Finance)
   */
  function buildFinanceDraftHtml(data) {
    const {
      peserta, divisi, mentor, periode, analysis, calc,
      pencairan, includePending, nomorReferensi, tanggalCetak,
      hrName, hrTitle, verifName, verifTitle, financeLabel, financeTitle, catatanTambahan, logoAbsUrl, signaturesMap
    } = data;

    const statusTag = pencairan?.progress_bayar || pencairan?.status_bayar || "Submit HR Admin";
    const refNo = nomorReferensi || pencairan?.nomor_pani_payment || `FIN-US/${analysis.periodeBulan}/${(peserta?.magang_id || "MGN").replace(/^MGN-/, "")}`;
    const printDate = tanggalCetak || formatDateID(MagangStore.todayISO());

    const eligibleLogs = analysis.logs.filter(l =>
      l.status_verifikasi === "Disetujui" || (includePending && l.status_verifikasi === "Pending")
    );
    const allLogs = analysis.logs;

    const rowsHtml = allLogs.length > 0 ? allLogs.map((l, idx) => {
      const sigMeta = signaturesMap && signaturesMap[l.log_id];
      const isApproved = l.status_verifikasi === "Disetujui";
      const isCounted = isApproved || (includePending && l.status_verifikasi === "Pending");
      const statusColor = isApproved ? "#166534" : (l.status_verifikasi === "Revisi" ? "#991b1b" : "#475569");
      const signerName = l.ditandatangani_oleh || sigMeta?.signedBy || mentor?.nama_lengkap || l.pembimbing_id || "-";
      const buktiUrl = l.link_bukti || "";
      const hasSigImg = sigMeta?.dataUrl && String(sigMeta.dataUrl).startsWith("data:image/");

      return `
        <tr>
          <td class="tc">${idx + 1}</td>
          <td class="tc nowrap">${esc(formatDateID(l.tanggal))}</td>
          <td class="tc nowrap">${esc(l.jam_kerja)} jam</td>
          <td>
            <div style="color:#111827;">${esc(l.ringkasan_kegiatan)}</div>
            <div style="font-size:8pt;color:#4b5563;margin-top:1px;">Output: ${esc(l.output_hasil || "-")}${buktiUrl ? ` | <a href="${esc(buktiUrl)}" target="_blank" style="color:#1e293b;text-decoration:underline;">Bukti</a>` : ""}</div>
          </td>
          <td class="tc nowrap">
            <span style="font-weight:${isApproved ? "700" : "600"};color:${statusColor};">${esc(l.status_verifikasi)}</span>
            <div style="font-size:7.5pt;color:#6b7280;margin-top:1px;">${isCounted ? "Dihitung" : "Tidak"}</div>
          </td>
          <td class="tc">
            ${hasSigImg ? `<img src="${sigMeta.dataUrl}" alt="TTD" style="height:24px;max-width:72px;object-fit:contain;margin:0 auto 2px;display:block;" />` : ""}
            <div style="font-size:8pt;color:#111827;">${esc(signerName)}</div>
            ${l.nilai_logbook ? `<div style="font-size:7.5pt;color:#4b5563;">Nilai: ${esc(l.nilai_logbook)}</div>` : ""}
          </td>
        </tr>
      `;
    }).join("") : `
      <tr>
        <td colspan="6" class="tc" style="padding:12px;color:#6b7280;">Belum ada entri logbook pada periode ${esc(analysis.periodeLabel)}.</td>
      </tr>
    `;

    const absentListText = analysis.absentDates.length > 0
      ? analysis.absentDates.map(d => formatDateID(d)).join(", ")
      : "Tidak ada (hadir penuh pada hari kerja)";

    const instansiProdi = [peserta?.asal_instansi, peserta?.prodi].map(v => String(v || "").trim()).filter(Boolean).join(" / ") || "-";

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Lampiran Logbook &amp; Transfer — ${esc(peserta?.nama_lengkap || "")} (${esc(analysis.periodeBulan)})</title>
  <style>
    @page { size: A4 portrait; margin: 15mm 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Arial, Helvetica, sans-serif;
      color: #111827;
      background: #e5e7eb;
      font-size: 9pt;
      line-height: 1.42;
    }
    .toolbar {
      position: sticky; top: 0; z-index: 20;
      background: #1f2937; color: #fff;
      padding: 9px 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 12px;
    }
    .toolbar button {
      background: #fff; color: #111827; border: 0; border-radius: 3px;
      padding: 6px 14px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .toolbar button.sec { background: #374151; color: #fff; }
    .sheet {
      width: 210mm; min-height: 297mm;
      margin: 14px auto; background: #fff;
      padding: 15mm 16mm;
      box-shadow: 0 2px 10px rgba(0,0,0,.12);
    }
    .kop {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 16px;
      border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 14px;
    }
    .kop img { height: 32px; width: auto; object-fit: contain; display: block; }
    .kop-sub { font-size: 7.8pt; color: #4b5563; margin-top: 3px; }
    .kop-title { text-align: right; }
    .kop-title h1 {
      margin: 0; font-size: 11.5pt; font-weight: 700; color: #111827; letter-spacing: .2px;
    }
    .kop-title p { margin: 2px 0 0; font-size: 8pt; color: #374151; }

    .meta-grid {
      display: grid; grid-template-columns: 1.25fr 1fr; gap: 20px;
      padding-bottom: 12px; margin-bottom: 12px;
      border-bottom: 1px solid #d1d5db;
    }
    .meta-heading {
      font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: .3px;
      color: #111827; margin: 0 0 5px;
    }
    .kv { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
    .kv td { padding: 1.8px 0; vertical-align: top; }
    .kv td:first-child { width: 108px; color: #4b5563; }
    .kv td:nth-child(2) { width: 10px; color: #4b5563; }
    .kv td:last-child { color: #111827; }

    .summary-strip {
      width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 8.2pt;
    }
    .summary-strip th, .summary-strip td {
      border: 1px solid #9ca3af; padding: 4px 6px; text-align: center;
    }
    .summary-strip th {
      background: #f3f4f6; font-weight: 700; color: #111827; font-size: 7.5pt; text-transform: uppercase;
    }
    .summary-strip td { font-weight: 700; font-size: 9.5pt; color: #111827; }

    h2.sec-head {
      font-size: 8.8pt; font-weight: 700; text-transform: uppercase; color: #111827;
      margin: 14px 0 6px; letter-spacing: .2px;
    }
    table.tbl {
      width: 100%; border-collapse: collapse; font-size: 8.2pt;
    }
    table.tbl th, table.tbl td {
      border: 1px solid #9ca3af; padding: 5px 7px; vertical-align: top;
    }
    table.tbl th {
      background: #f3f4f6; color: #111827; font-weight: 700; text-align: left; font-size: 8pt;
      border-top: 1.5px solid #111827; border-bottom: 1.5px solid #111827;
    }
    table.tbl .tc { text-align: center; }
    table.tbl .tr { text-align: right; }
    table.tbl .nowrap { white-space: nowrap; }
    table.tbl tr.total-row td {
      background: #f9fafb; font-weight: 700; font-size: 9pt;
      border-top: 1.5px solid #111827; border-bottom: 1.5px solid #111827;
    }
    .terbilang {
      margin: 5px 0 0; font-size: 8pt; font-style: italic; color: #374151;
    }
    .plain-note {
      margin-top: 10px; font-size: 7.8pt; color: #374151; line-height: 1.45;
    }
    .sign-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px;
      margin-top: 26px; page-break-inside: avoid;
    }
    .sign-col { text-align: center; font-size: 8.2pt; }
    .sign-col .role { color: #111827; margin-bottom: 4px; }
    .sign-col .space { height: 54px; }
    .sign-col .name {
      font-weight: 700; color: #111827; text-decoration: underline; margin-bottom: 2px;
    }
    .sign-col .sub { font-size: 7.6pt; color: #4b5563; }

    .footer-legal {
      margin-top: 22px; padding-top: 6px; border-top: 1px solid #d1d5db;
      display: flex; justify-content: space-between; font-size: 7.2pt; color: #6b7280;
    }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .sheet { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Lampiran Logbook &amp; Pengajuan Transfer</strong> — ${esc(peserta?.nama_lengkap || "")} (${esc(analysis.periodeLabel)})
    </div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">Cetak / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>

  <div class="sheet">
    <!-- KOP DOKUMEN -->
    <div class="kop">
      <div>
        <img src="${esc(logoAbsUrl)}" alt="Merdeka Gold Resources" />
        <div class="kop-sub">PT Pani Bersama Tambang &bull; Pani Gold Project &mdash; Learning &amp; Development</div>
      </div>
      <div class="kop-title">
        <h1>LAMPIRAN LOGBOOK &amp; PENGAJUAN TRANSFER</h1>
        <p>No. Ref: ${esc(refNo)} &nbsp;|&nbsp; Periode: ${esc(analysis.periodeLabel)}</p>
        <p>Status: ${esc(statusTag)} &nbsp;|&nbsp; Tgl. Cetak: ${esc(printDate)}</p>
      </div>
    </div>

    <!-- IDENTITAS & DATA TRANSFER (TANPA CARD / BORDER) -->
    <div class="meta-grid">
      <div>
        <p class="meta-heading">Identitas Peserta Magang</p>
        <table class="kv">
          <tr><td>Nama Lengkap</td><td>:</td><td><b>${esc(peserta?.nama_lengkap || "-")}</b></td></tr>
          <tr><td>ID Magang / NIM</td><td>:</td><td>${esc(peserta?.magang_id || "-")} / ${esc(peserta?.nim_nis || "-")}</td></tr>
          <tr><td>Instansi / Prodi</td><td>:</td><td>${esc(instansiProdi)}</td></tr>
          <tr><td>Departemen</td><td>:</td><td>${esc(divisi?.nama_divisi || peserta?.Departemen || "-")}${peserta?.Section ? ` (${esc(peserta.Section)})` : ""}</td></tr>
          <tr><td>Pembimbing</td><td>:</td><td>${esc(mentor?.nama_lengkap || peserta?.Pic_Departement || "-")}</td></tr>
          <tr><td>Periode Magang</td><td>:</td><td>${periode ? `${formatDateID(periode.periode_mulai)} s.d. ${formatDateID(periode.periode_selesai)}` : "-"}</td></tr>
        </table>
      </div>

      <div>
        <p class="meta-heading">Instruksi Pembayaran</p>
        <table class="kv">
          <tr><td>ID Pencairan</td><td>:</td><td>${esc(pencairan?.pencairan_id || "Draft Baru")}</td></tr>
          <tr><td>Metode Bayar</td><td>:</td><td>${esc(pencairan?.metode_bayar || "Transfer Bank")}</td></tr>
          <tr><td>Rekening Tujuan</td><td>:</td><td>${esc(peserta?.no_rekening || "Belum diisi")}</td></tr>
          <tr><td>Total Transfer</td><td>:</td><td><b>${formatRupiah(calc.totalBayar)}</b></td></tr>
          <tr><td>Terbilang</td><td>:</td><td><i>${esc(toTerbilangRupiah(calc.totalBayar))}</i></td></tr>
        </table>
      </div>
    </div>

    <!-- RINGKASAN KEHADIRAN (TABEL DATAR 1 BARIS) -->
    <table class="summary-strip">
      <thead>
        <tr>
          <th>Hari Kerja</th>
          <th>Hadir Valid</th>
          <th>Pending / Revisi</th>
          <th>Tidak Masuk</th>
          <th>Total Jam Valid</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${analysis.workingDaysTotal} hr</td>
          <td>${analysis.approvedDays} hr</td>
          <td>${analysis.pendingDays + analysis.revisiDays} hr</td>
          <td>${analysis.absentWorkDays} hr</td>
          <td>${analysis.totalHoursApproved} jam</td>
        </tr>
      </tbody>
    </table>

    <!-- A. RINCIAN PERHITUNGAN -->
    <h2 class="sec-head">A. Rincian Perhitungan Uang Saku (${esc(analysis.periodeLabel)})</h2>
    <table class="tbl">
      <thead>
        <tr>
          <th style="width:48%;">Komponen Pembayaran</th>
          <th class="tc" style="width:24%;">Dasar Perhitungan</th>
          <th class="tr" style="width:28%;">Nominal (IDR)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Uang Saku Harian (${includePending ? "Logbook Disetujui + Pending" : "Logbook Disetujui Mentor"})</td>
          <td class="tc">${calc.hari} hari &times; ${formatRupiah(calc.tarif)}</td>
          <td class="tr">${formatRupiah(calc.subtotalHadir)}</td>
        </tr>
        <tr>
          <td>Tunjangan / Biaya Makan</td>
          <td class="tc">Tambahan</td>
          <td class="tr">${formatRupiah(calc.makan)}</td>
        </tr>
        <tr>
          <td>Reimbursement / Biaya MCU</td>
          <td class="tc">Sesuai bukti terlampir</td>
          <td class="tr">${formatRupiah(calc.mcu)}</td>
        </tr>
        <tr>
          <td>Potongan / Penyesuaian</td>
          <td class="tc">Pengurang</td>
          <td class="tr">${calc.potongan > 0 ? "- " + formatRupiah(calc.potongan) : formatRupiah(0)}</td>
        </tr>
        <tr class="total-row">
          <td colspan="2">TOTAL DIAJUKAN UNTUK TRANSFER</td>
          <td class="tr">${formatRupiah(calc.totalBayar)}</td>
        </tr>
      </tbody>
    </table>
    <p class="terbilang">Terbilang: # ${esc(toTerbilangRupiah(calc.totalBayar))} #</p>

    <!-- B. REKAP LOGBOOK HARIAN -->
    <h2 class="sec-head">B. Lampiran Rekap Logbook Harian (${allLogs.length} Entri, ${eligibleLogs.length} Hari Valid)</h2>
    <table class="tbl">
      <thead>
        <tr>
          <th class="tc" style="width:28px;">No</th>
          <th class="tc" style="width:74px;">Tanggal</th>
          <th class="tc" style="width:48px;">Jam</th>
          <th>Ringkasan Kegiatan, Output &amp; Bukti</th>
          <th class="tc" style="width:76px;">Status</th>
          <th class="tc" style="width:102px;">Verifikasi Mentor</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <!-- REKAP TIDAK MASUK & CATATAN (TEKS POLOS) -->
    <div class="plain-note">
      <b>Hari kerja tanpa logbook (${analysis.absentWorkDays} dari ${analysis.workingDaysTotal} hari kerja ${analysis.workWeekMode === "6" ? "Senin–Sabtu" : "Senin–Jumat"}):</b> ${esc(absentListText)}.
      ${catatanTambahan ? `<br/><b>Catatan HR / L&amp;D:</b> ${esc(catatanTambahan)}` : ""}
    </div>

    <!-- BLOK TANDA TANGAN (TERBUKA TANPA CARD) -->
    <div class="sign-grid">
      <div class="sign-col">
        <div class="role">Disiapkan Oleh,</div>
        <div class="space"></div>
        <div class="name">${esc(hrName || "Team L&D")}</div>
        <div class="sub">${esc(hrTitle || "Learning & Development")}</div>
      </div>
      <div class="sign-col">
        <div class="role">Diverifikasi Oleh,</div>
        <div class="space"></div>
        <div class="name">${esc(verifName || "Superintendent L&D")}</div>
        <div class="sub">${esc(verifTitle || "Learning & Development")}</div>
      </div>
      <div class="sign-col">
        <div class="role">Disetujui &amp; Diproses Oleh,</div>
        <div class="space"></div>
        <div class="name">${esc(financeLabel || "Team Finance")}</div>
        <div class="sub">${esc(financeTitle || "PT Pani Bersama Tambang")}</div>
      </div>
    </div>

    <div class="footer-legal">
      <span>PT Pani Bersama Tambang &mdash; Lampiran Internal Finance</span>
      <span>Dicetak: ${esc(printDate)} &bull; Ref: ${esc(refNo)}</span>
    </div>
  </div>
</body>
</html>`;
  }

  function openFinanceDraftWindow(data) {
    const logoAbsUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const html = buildFinanceDraftHtml(Object.assign({}, data, { logoAbsUrl }));
    const w = window.open("", "_blank");
    if (!w) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak Draft Lampiran Finance.");
      return false;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  global.FinanceLogbookDraft = {
    analyzeMonthlyAttendance,
    calculateAllowance,
    toTerbilangRupiah,
    buildFinanceDraftHtml,
    openFinanceDraftWindow,
    formatMonthLabel
  };
})(window);
