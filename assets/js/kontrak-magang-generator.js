/**
 * ==============================================================================
 * GENERATOR PERJANJIAN MAGANG (KONTRAK MAGANG — TTD OFFLINE + MATERAI)
 * Persis Template Resmi PT Gorontalo Sejahtera Mining (Merdeka Copper Gold)
 * Format A4 Portrait — Siap Cetak Rangkap 2 untuk TTD Peserta Magang & HR Manager
 * ==============================================================================
 */
(function (global) {
  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function formatTanggalIndo(iso) {
    if (!iso) return "-";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    const d = parseInt(p[2], 10);
    const m = MONTHS_ID[parseInt(p[1], 10) - 1] || p[1];
    return `${d} ${m} ${p[0]}`;
  }

  function formatRibuan(num) {
    return Number(num || 0).toLocaleString("id-ID");
  }

  function terbilangLower(n) {
    const num = Math.floor(Math.abs(Number(n || 0)));
    if (num === 0) return "nol";
    const s = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
    if (num < 12) return s[num];
    if (num < 20) return terbilangLower(num - 10) + " belas";
    if (num < 100) return terbilangLower(Math.floor(num / 10)) + " puluh" + (num % 10 ? " " + terbilangLower(num % 10) : "");
    if (num < 200) return "seratus" + (num - 100 ? " " + terbilangLower(num - 100) : "");
    if (num < 1000) return terbilangLower(Math.floor(num / 100)) + " ratus" + (num % 100 ? " " + terbilangLower(num % 100) : "");
    if (num < 2000) return "seribu" + (num - 1000 ? " " + terbilangLower(num - 1000) : "");
    if (num < 1000000) return terbilangLower(Math.floor(num / 1000)) + " ribu" + (num % 1000 ? " " + terbilangLower(num % 1000) : "");
    if (num < 1000000000) return terbilangLower(Math.floor(num / 1000000)) + " juta" + (num % 1000000 ? " " + terbilangLower(num % 1000000) : "");
    return terbilangLower(Math.floor(num / 1000000000)) + " miliar" + (num % 1000000000 ? " " + terbilangLower(num % 1000000000) : "");
  }

  function computeDurationLabel(startIso, endIso) {
    if (!startIso || !endIso) return "1 Bulan";
    const d1 = new Date(startIso);
    const d2 = new Date(endIso);
    if (isNaN(d1) || isNaN(d2)) return "1 Bulan";
    const diffDays = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
    const months = Math.round(diffDays / 30);
    if (months >= 1 && Math.abs(diffDays - months * 30) <= 6) {
      return `${months} Bulan`;
    }
    return `${diffDays} Hari`;
  }

  function generateDefaultContractNo(magangId, entityCode) {
    const now = new Date();
    const roman = ROMAN_MONTHS[now.getMonth()] || "XII";
    const year = now.getFullYear();
    const seq = String(magangId || "063").replace(/\D/g, "").slice(-3).padStart(3, "0");
    return `${seq}/${entityCode || "GSM"}/HRIR/PM/${roman}/${year}`;
  }

  function buildGsmLogoSvg() {
    return `
      <div style="text-align:center;display:inline-block;">
        <svg width="88" height="44" viewBox="0 0 110 54" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="gsmOval" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#8b8347"/>
              <stop offset="55%" stop-color="#a29755"/>
              <stop offset="100%" stop-color="#7c743d"/>
            </linearGradient>
          </defs>
          <ellipse cx="55" cy="27" rx="51" ry="24" fill="url(#gsmOval)"/>
          <text x="55" y="34" text-anchor="middle" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="400" letter-spacing="2">GSM</text>
        </svg>
        <div style="font-family:Arial,Helvetica,sans-serif;font-size:8.5pt;letter-spacing:1.2px;color:#78716c;margin-top:2px;line-height:1.15;">
          <div style="font-weight:600;">GORONTALO</div>
          <div style="font-size:6pt;letter-spacing:0.7px;">SEJAHTERA MINING</div>
        </div>
      </div>
    `;
  }

  function buildContractHtml(cfg) {
    const isPbt = cfg.entity === "PBT";
    const entityTitle = isPbt ? "PT Pani Bersama Tambang" : "PT Gorontalo Sejahtera Mining";
    const entityDot = isPbt ? "PT. Pani Bersama Tambang" : "PT. Gorontalo Sejahtera Mining";
    const officeAddr = cfg.alamat_kantor || (isPbt
      ? "Jalan Trans Sulawesi – Akses Bypass Road KM 0, Pani Gold Project, Desa Teratai, Marisa, Kabupaten Pohuwato Propinsi Gorontalo"
      : "Jalan Sumur Bor, Dusun Melati, Desa Marisa Utara, Kecamatan Marisa, Kabupaten Pohuwato Propinsi Gorontalo");

    const nomor = cfg.nomor_perjanjian || generateDefaultContractNo(cfg.magang_id, isPbt ? "PBT" : "GSM");
    const kotaDibuat = cfg.kota_dibuat || "Marisa";
    const tglDibuat = formatTanggalIndo(cfg.tanggal_perjanjian || MagangStore.todayISO());

    const hrName = cfg.hr_name || "Adi Firdaus";
    const hrJabatan = cfg.hr_jabatan || "HR Manager";

    const pesertaNama = cfg.nama_lengkap || "-";
    const pesertaNik = cfg.nik || cfg.nim_nis || "-";
    const pesertaAlamat = cfg.alamat_lengkap || "-";

    const jangkaWaktu = cfg.jangka_waktu || computeDurationLabel(cfg.periode_mulai, cfg.periode_selesai);
    const tglMulai = formatTanggalIndo(cfg.periode_mulai);
    const tglSelesai = formatTanggalIndo(cfg.periode_selesai);
    const departemen = cfg.departemen || "Technical Service";

    const uangSakuNum = Number(cfg.uang_saku_harian ?? 50000);
    const uangSakuFmt = formatRibuan(uangSakuNum);
    const uangSakuTerbilang = cfg.uang_saku_terbilang || `${terbilangLower(uangSakuNum)} rupiah`;

    const showMateraiGuide = Boolean(cfg.show_materai_guide);
    const logoMgrUrl = cfg.logoMgrUrl || "./assets/Logo-MGR-Long-default.png";

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Perjanjian Magang — ${esc(pesertaNama)} (${esc(nomor)})</title>
  <style>
    @page { size: A4 portrait; margin: 15mm 20mm 16mm 20mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #e2e8f0;
      font-family: Arial, Helvetica, sans-serif;
      color: #111827;
      font-size: 10.5pt;
      line-height: 1.48;
    }
    .toolbar {
      position: sticky; top: 0; z-index: 20;
      background: #0f172a; color: #fff;
      padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 12px;
    }
    .toolbar button {
      background: #903f00; color: #fff; border: 0; border-radius: 8px;
      padding: 8px 16px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .toolbar button.sec { background: #334155; }
    .paper {
      width: 210mm;
      min-height: 297mm;
      margin: 14px auto;
      background: #ffffff;
      padding: 15mm 20mm 18mm 20mm;
      box-shadow: 0 8px 28px rgba(15, 23, 42, .16);
    }
    /* Kop Surat */
    .kop {
      display: grid;
      grid-template-columns: 1.25fr 1fr auto;
      gap: 10px;
      align-items: start;
      margin-bottom: 12mm;
    }
    .kop-addr {
      font-size: 7.5pt;
      line-height: 1.42;
      color: #9ca3af;
    }
    .kop-addr b { color: #78716c; font-weight: 600; }
    .kop-contact {
      font-size: 7.5pt;
      line-height: 1.42;
      color: #9ca3af;
      align-self: end;
      padding-bottom: 4px;
    }
    .kop-logo { text-align: right; }
    .kop-logo img { height: 38px; width: auto; object-fit: contain; }

    /* Nomor & Judul */
    .nomor {
      font-size: 10.5pt;
      margin: 0 0 2mm;
    }
    .judul {
      text-align: center;
      font-size: 11.5pt;
      font-weight: 700;
      margin: 0 0 6mm;
    }
    p.para {
      margin: 0 0 4.5mm;
      text-align: justify;
    }

    /* Tabel Pihak */
    table.party {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 2mm;
    }
    table.party td {
      padding: 0.7mm 0;
      vertical-align: top;
    }
    table.party td.lbl { width: 26mm; }
    table.party td.sep { width: 4mm; text-align: center; }
    table.party td.val { text-align: left; }

    /* Daftar Ketentuan 1-5 */
    ol.clauses {
      margin: 1mm 0 3.5mm;
      padding-left: 6mm;
    }
    ol.clauses li {
      margin-bottom: 1.8mm;
      text-align: justify;
      padding-left: 1.5mm;
    }
    .closing {
      margin: 0 0 11mm;
      padding-left: 7.5mm;
      text-align: justify;
    }

    /* Blok Tanda Tangan Offline */
    .sign-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24mm;
      margin-top: 6mm;
      page-break-inside: avoid;
    }
    .sign-col .hdr {
      margin: 0 0 3mm;
    }
    .sign-space {
      height: 24mm;
      display: flex;
      align-items: center;
    }
    .materai-box {
      width: 24mm;
      height: 18mm;
      border: 1px dashed #cbd5e1;
      border-radius: 3px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: 6.5pt;
      color: #94a3b8;
      line-height: 1.2;
    }
    .sign-name {
      display: inline-block;
      border-bottom: 1px solid #111827;
      padding-bottom: 1px;
      min-width: 34mm;
    }
    .sign-role {
      font-weight: 700;
      margin-top: 1px;
    }

    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .paper { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Perjanjian Magang (TTD Offline + Materai 10.000)</strong> — ${esc(pesertaNama)} • ${esc(nomor)}
    </div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">🖨️ Cetak Rangkap 2 / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>

  <div class="paper">
    <!-- KOP SURAT -->
    <div class="kop">
      <div class="kop-addr">
        <b>${esc(entityTitle)}</b><br/>
        Kantor Jakarta<br/>
        Treasury Tower Lt. 67, District 8, SCBD Lot 28<br/>
        Jalan Jenderal Sudirman Kav. 52–53<br/>
        Senayan, Kebayoran Baru<br/>
        Jakarta Selatan, DKI Jakarta 12190
      </div>
      <div class="kop-contact">
        T: (+62) 21 39525580<br/>
        F: (+62) 21 39525589<br/>
        www.merdekacoppergold.com
      </div>
      <div class="kop-logo">
        ${isPbt ? `<img src="${esc(logoMgrUrl)}" alt="Merdeka Gold Resources" />` : buildGsmLogoSvg()}
      </div>
    </div>

    <!-- NOMOR & JUDUL -->
    <p class="nomor">Nomor : <b>${esc(nomor)}</b></p>
    <h1 class="judul">Perjanjian Magang</h1>

    <!-- PEMBUKAAN -->
    <p class="para">Perjanjian ini dibuat di ${esc(kotaDibuat)} pada tanggal ${esc(tglDibuat)} oleh dan antara :</p>
    <p class="para">${esc(entityDot)}, yang berkantor ${esc(officeAddr)} yang diwakili oleh :</p>

    <!-- PIHAK PERTAMA -->
    <table class="party">
      <tr><td class="lbl">Nama</td><td class="sep">:</td><td class="val">${esc(hrName)}</td></tr>
      <tr><td class="lbl">Jabatan</td><td class="sep">:</td><td class="val">${esc(hrJabatan)}</td></tr>
      <tr><td class="lbl">Perusahaan</td><td class="sep">:</td><td class="val">${esc(entityDot)}</td></tr>
    </table>
    <p class="para">Selanjutnya dalam perjanjian ini disebut “<b>Pihak Pertama</b>”.</p>

    <!-- PIHAK KEDUA -->
    <table class="party">
      <tr><td class="lbl">Nama</td><td class="sep">:</td><td class="val">${esc(pesertaNama)}</td></tr>
      <tr><td class="lbl">NIK</td><td class="sep">:</td><td class="val">${esc(pesertaNik)}</td></tr>
      <tr><td class="lbl">Alamat</td><td class="sep">:</td><td class="val">${esc(pesertaAlamat)}</td></tr>
    </table>
    <p class="para" style="margin-bottom:5.5mm;">Selanjutnya dalam perjanjian ini disebut “<b>Pihak Kedua</b>”</p>

    <!-- KETENTUAN 1-5 -->
    <p class="para" style="margin-bottom:2mm;">Kedua belah pihak dengan ini telah sepakat atas syarat dan ketentuan berikut ini :</p>
    <ol class="clauses">
      <li>Perusahaan setuju untuk memberikan Bimbingan Peserta Magang dan Peserta Magang setuju untuk diberikan praktik kerja oleh Perusahaan sesuai dengan ketentuan yang telah ditetapkan oleh Perusahaan</li>
      <li>Perjanjian ini berlaku untuk jangka waktu ${esc(jangkaWaktu)} mulai tanggal <b>${esc(tglMulai)}</b> sampai dengan tanggal <b>${esc(tglSelesai)} di Departemen ${esc(departemen)}</b></li>
      <li>Pihak Pertama memberikan uang saku kepada Pihak Kedua sebesar Rp. ${esc(uangSakuFmt)},- (${esc(uangSakuTerbilang)}) per kehadiran</li>
      <li>Pada dasarnya fasilitas perusahaan dapat dipakai oleh Peserta Magang sesuai aturan dan peruntukannya dengan seijin pembimbing Peserta Magang</li>
      <li>Perjanjian Magang ini akan batal demi hukum apabila jangka waktu yang telah disepakati antara Kedua Belah Pihak dalam Perjanjian ini berakhir. Pihak Pertama dapat mengakhiri perjanjian ini jika dipandang perlu.</li>
    </ol>

    <p class="closing">
      Perjanjian ini dibuat dalam rangkap 2 (dua) dengan isi dan ketentuan yang sama serta masing-masing mempunyai kekuatan hukum yang sama. Perjanjian ini sama dengan maksud yang telah disepakati dan oleh karenanya kedua belah pihak menandatangani Perjanjian ini.
    </p>

    <!-- TANDA TANGAN OFFLINE -->
    <div class="sign-row">
      <div class="sign-col">
        <p class="hdr">Pihak Pertama,</p>
        <div class="sign-space">
          ${showMateraiGuide ? `<div class="materai-box">Materai<br/>Rp 10.000</div>` : ""}
        </div>
        <div><span class="sign-name">${esc(hrName)}</span></div>
        <div class="sign-role">${esc(hrJabatan)}</div>
      </div>

      <div class="sign-col">
        <p class="hdr">Pihak Kedua,</p>
        <div class="sign-space"></div>
        <div><span class="sign-name">${esc(pesertaNama)}</span></div>
        <div class="sign-role">Magang</div>
      </div>
    </div>
  </div>
</body>
</html>`;
  }

  function openContractWindow(cfg) {
    const logoMgrUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const html = buildContractHtml(Object.assign({}, cfg, { logoMgrUrl }));
    const w = window.open("", "_blank");
    if (!w) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk membuka & mencetak Perjanjian Magang.");
      return false;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  global.KontrakMagangGenerator = {
    computeDurationLabel,
    generateDefaultContractNo,
    terbilangLower,
    buildContractHtml,
    openContractWindow
  };
})(window);
