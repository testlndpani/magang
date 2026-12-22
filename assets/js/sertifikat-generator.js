/**
 * ==============================================================================
 * GENERATOR SERTIFIKAT MAGANG RESMI (2 HALAMAN A4 LANDSCAPE — DEPAN & BELAKANG)
 * Persis Template Merdeka Copper Gold & Merdeka Gold Resources (Pani Gold Mine)
 *  - Halaman 1: Sertifikat Magang (Nomor, Biodata, Watermark GReAtnESs, Apresiasi, TTD)
 *  - Halaman 2: Transkrip 10 Kriteria Penilaian & Nilai Rata-Rata + Skala Keterangan
 * ==============================================================================
 */
(function (global) {
  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

  const CERT_CRITERIA = [
    "Ketaatan dan kehadiran pada jadwal/jam kerja",
    "Kemampuan kerjasama dengan tim",
    "Kemampuan kerjasama dengan perusahaan",
    "Kemampuan menyampaikan ide dan kreativitas",
    "Keaktifan dan partisipasi dalam kegiatan",
    "Kemampuan bertindak sesuai dengan kompetensi K3",
    "Kemampuan mengkomunikasikan hasil kegiatan ke perusahaan",
    "Kesesuaian pemikiran dan tindakan dalam analisis masalah K3",
    "Kemampuan membangun jaringan untuk membudayakan K3",
    "Kualitas laporan Portofolio"
  ];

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

  function scoreToLetter(num) {
    const v = Number(num || 0);
    if (v >= 91) return "A";
    if (v >= 76) return "B";
    if (v >= 61) return "C";
    if (v >= 51) return "D";
    return "E";
  }

  function scoreToPredikat(num) {
    const v = Number(num || 0);
    if (v >= 91) return "SANGAT BAIK";
    if (v >= 76) return "BAIK";
    if (v >= 61) return "CUKUP";
    if (v >= 51) return "KURANG";
    return "SANGAT KURANG";
  }

  function generateDefaultCertNo(magangId) {
    const now = new Date();
    const roman = ROMAN_MONTHS[now.getMonth()] || "XII";
    const year = now.getFullYear();
    const seq = String(magangId || "001").replace(/\D/g, "").slice(-3).padStart(3, "0");
    return `${seq}/HR-PETS/${roman}/${year}`;
  }

  // Bangun 10 skor default dari data penilaian mentor (nilai_disiplin, nilai_teknis, nilai_komunikasi)
  function deriveDefault10Scores(penilaian) {
    if (penilaian && penilaian.skor_12_kriteria_json) {
      try {
        const parsed = JSON.parse(penilaian.skor_12_kriteria_json);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          return parsed.slice(0, 10).map(x => Number(x || 85));
        }
      } catch (e) {}
    }
    const d = Number(penilaian?.nilai_disiplin || 92);
    const t = Number(penilaian?.nilai_teknis || 90);
    const k = Number(penilaian?.nilai_komunikasi || 90);
    const avg = Math.round((d + t + k) / 3);
    return [d, k, k, t, d, d, k, t, k, avg];
  }

  function buildCornerOrnamentsSvg() {
    return `
      <!-- Top-Left Sweeping Gold-Olive Ribbons -->
      <svg class="orn-tl" viewBox="0 0 280 185" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <path d="M0,0 L255,0 C165,28 82,78 0,160 Z" fill="#827229"/>
        <path d="M0,0 L215,0 C138,24 65,64 0,132 Z" fill="#a89438" opacity="0.72"/>
        <path d="M0,122 C66,58 148,20 265,0 L276,0 C162,28 80,78 0,174 Z" fill="url(#goldGradTL)"/>
        <path d="M0,145 C72,82 152,36 270,6 L274,12 C158,44 76,94 0,182 Z" fill="#f59e0b"/>
        <defs>
          <linearGradient id="goldGradTL" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#f59e0b"/>
            <stop offset="50%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
      </svg>

      <!-- Top-Right Gold Dots Grid (2x4) -->
      <svg class="orn-tr" viewBox="0 0 130 62" xmlns="http://www.w3.org/2000/svg">
        <g fill="#bfab6e">
          <circle cx="14" cy="14" r="4.8"/><circle cx="48" cy="14" r="4.8"/><circle cx="82" cy="14" r="4.8"/><circle cx="116" cy="14" r="4.8"/>
          <circle cx="14" cy="46" r="4.8"/><circle cx="48" cy="46" r="4.8"/><circle cx="82" cy="46" r="4.8"/><circle cx="116" cy="46" r="4.8"/>
        </g>
      </svg>

      <!-- Bottom-Left Topographic Contour Lines -->
      <svg class="orn-bl" viewBox="0 0 210 220" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#c7b58a" stroke-width="1.25" opacity="0.65">
        <path d="M-10,20 C25,5 48,26 52,55 C57,86 85,78 105,102 C126,128 118,162 152,182 C175,196 188,210 198,225"/>
        <path d="M-10,42 C20,30 38,44 40,70 C44,98 76,95 92,118 C108,142 104,174 134,195 C154,209 166,218 174,225"/>
        <path d="M-10,66 C14,56 28,68 30,90 C32,112 62,115 78,136 C94,158 88,186 116,208 L138,225"/>
        <path d="M-10,92 C12,86 24,98 26,118 C28,136 52,138 64,158 C76,178 72,202 96,225"/>
        <path d="M-10,122 C10,118 22,128 24,146 C26,164 42,168 50,186 C58,204 58,216 68,225"/>
        <path d="M-10,154 C8,152 18,162 20,178 C22,194 34,202 40,225"/>
        <path d="M12,38 C22,32 30,40 28,50 C26,60 12,62 6,52 C2,44 6,40 12,38 Z"/>
        <path d="M52,126 C64,120 76,132 72,146 C68,160 52,160 44,148 C38,138 44,130 52,126 Z"/>
      </svg>

      <!-- Bottom-Right Sweeping Gold-Olive Ribbons -->
      <svg class="orn-br" viewBox="0 0 280 185" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
        <path d="M280,185 L25,185 C115,157 198,107 280,25 Z" fill="#827229"/>
        <path d="M280,185 L65,185 C142,161 215,121 280,53 Z" fill="#a89438" opacity="0.72"/>
        <path d="M280,63 C214,127 132,165 15,185 L4,185 C118,157 200,107 280,11 Z" fill="url(#goldGradBR)"/>
        <path d="M280,40 C208,103 128,149 10,179 L6,173 C122,141 204,91 280,3 Z" fill="#f59e0b"/>
        <defs>
          <linearGradient id="goldGradBR" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f59e0b"/>
            <stop offset="50%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
      </svg>
    `;
  }

  function buildDualHeaderLogos(logoMgrUrl) {
    return `
      <div class="dual-logos">
        <!-- Merdeka Copper Gold Mark -->
        <div class="mcg-lockup">
          <div class="mcg-text">
            <div class="mcg-main">MERDEKA</div>
            <div class="mcg-sub">COPPER GOLD</div>
          </div>
          <svg class="mcg-mark" viewBox="0 0 46 42" xmlns="http://www.w3.org/2000/svg">
            <path d="M18,2 L32,16 L24,24 L10,10 Z" fill="#903f00"/>
            <path d="M29,12 L42,25 L31,36 C28,39 23,39 20,36 L14,30 L26,18 Z" fill="#c28e3d"/>
            <path d="M36,28 C40,28 43,31 43,35 C43,39 40,41 36,41 C32,41 30,38 30,35 Z" fill="#94a3b8"/>
          </svg>
        </div>

        <!-- Merdeka Gold Resources Official Asset -->
        <div class="mgr-lockup">
          <img src="${esc(logoMgrUrl)}" alt="Merdeka Gold Resources" />
        </div>
      </div>
    `;
  }

  function buildCertificateHtml(cfg) {
    const scores = (cfg.scores && cfg.scores.length === 10)
      ? cfg.scores.map(s => Number(s || 0))
      : deriveDefault10Scores(cfg.penilaian);
    const avgRaw = scores.reduce((a, b) => a + b, 0) / scores.length;
    const avgRounded = Math.round(avgRaw * 10) / 10;
    const avgDisplay = String(avgRounded).replace(".", ",");
    const avgLetter = scoreToLetter(avgRounded);
    const predikat = cfg.predikat || scoreToPredikat(avgRounded);

    const nama = cfg.nama_lengkap || "-";
    const nim = cfg.nim_nis || cfg.magang_id || "-";
    const instansi = cfg.asal_instansi || "-";
    const divisi = cfg.divisi || "Operations";
    const departemen = cfg.departemen || divisi;
    const tglMulai = formatTanggalIndo(cfg.periode_mulai);
    const tglSelesai = formatTanggalIndo(cfg.periode_selesai);
    const kotaTerbit = cfg.kota_terbit || "Gorontalo";
    const tglTerbit = formatTanggalIndo(cfg.tanggal_terbit || MagangStore.todayISO());
    const siteName = cfg.site_name || "Pani Gold Mine";
    const signerName = cfg.signer_name || "ADI FIRDAUS";
    const signerTitle = cfg.signer_title || "Human Resources Manager";
    const nomorSertifikat = cfg.nomor_sertifikat || generateDefaultCertNo(cfg.magang_id);
    const sigImg = cfg.signature_data_url || "";
    const logoMgrUrl = cfg.logoMgrUrl || "./assets/Logo-MGR-Long-default.png";

    const criteriaRowsHtml = CERT_CRITERIA.map((label, idx) => {
      const sc = scores[idx];
      const ltr = scoreToLetter(sc);
      return `
        <tr>
          <td class="tc bold">${idx + 1}</td>
          <td class="tl">${esc(label)}</td>
          <td class="tc">${esc(sc)}</td>
          <td class="tc">${esc(ltr)}</td>
        </tr>
      `;
    }).join("");

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Sertifikat Magang — ${esc(nama)} (${esc(nomorSertifikat)})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 landscape; margin: 0; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #1e293b;
      font-family: "Cormorant Garamond", Georgia, "Times New Roman", serif;
      color: #524420;
    }
    .toolbar {
      position: sticky; top: 0; z-index: 30;
      background: #0f172a; color: #fff;
      padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px;
      font-family: "Montserrat", Arial, sans-serif; font-size: 12px;
    }
    .toolbar button {
      background: #903f00; color: #fff; border: 0; border-radius: 8px;
      padding: 8px 16px; font-weight: 700; font-size: 12px; cursor: pointer;
    }
    .toolbar button.sec { background: #334155; }
    .cert-page {
      position: relative;
      width: 297mm;
      height: 210mm;
      margin: 16px auto;
      background: #ffffff;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(0, 0, 0, .35);
      page-break-after: always;
      break-after: page;
    }
    .cert-page:last-of-type {
      page-break-after: auto;
      break-after: auto;
    }
    /* Ornaments */
    .orn-tl { position: absolute; top: 0; left: 0; width: 72mm; height: 48mm; pointer-events: none; z-index: 1; }
    .orn-tr { position: absolute; top: 5mm; right: 6mm; width: 34mm; height: 16mm; pointer-events: none; z-index: 1; }
    .orn-bl { position: absolute; bottom: 0; left: 0; width: 52mm; height: 58mm; pointer-events: none; z-index: 1; }
    .orn-br { position: absolute; bottom: 0; right: 0; width: 72mm; height: 48mm; pointer-events: none; z-index: 1; }

    .cert-inner {
      position: relative;
      z-index: 5;
      width: 100%;
      height: 100%;
      padding: 8mm 22mm 9mm 22mm;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    /* Dual Logos */
    .dual-logos {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14mm;
      margin-bottom: 3mm;
    }
    .mcg-lockup {
      display: flex;
      align-items: center;
      gap: 2.5mm;
      font-family: "Montserrat", Arial, sans-serif;
    }
    .mcg-text { text-align: left; }
    .mcg-main { font-size: 15pt; font-weight: 800; color: #334155; letter-spacing: 0.5px; line-height: 1; }
    .mcg-sub { font-size: 7.5pt; font-weight: 600; color: #475569; letter-spacing: 1px; margin-top: 1px; }
    .mcg-mark { width: 11mm; height: 10mm; }
    .mgr-lockup img { height: 13mm; width: auto; object-fit: contain; display: block; }

    /* Page 1 Typography */
    .cert-title {
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 36pt;
      font-weight: 800;
      letter-spacing: 1.8px;
      color: #6b5822;
      margin: 1mm 0 1.5mm;
      line-height: 1.05;
    }
    .cert-no {
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 12.5pt;
      font-weight: 700;
      color: #5c4b1e;
      margin: 0 0 2mm;
    }
    .cert-given {
      font-size: 16pt;
      font-style: italic;
      font-weight: 600;
      color: #6b5822;
      margin: 0 0 2.5mm;
    }
    .recipient-table {
      border-collapse: collapse;
      margin: 0 auto 2mm;
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 12.5pt;
      font-weight: 700;
      color: #524420;
    }
    .recipient-table td {
      padding: 1.2mm 2mm;
      vertical-align: top;
    }
    .recipient-table td.lbl { width: 54mm; text-align: left; }
    .recipient-table td.col { width: 4mm; text-align: center; }
    .recipient-table td.val { min-width: 78mm; text-align: left; }

    /* Ornamental Divider */
    .gold-divider {
      width: 215mm;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
      margin: 1.5mm 0 3.5mm;
    }
    .gold-divider .bar {
      flex: 1;
      height: 1.4px;
      background: linear-gradient(90deg, transparent, #8b4c18 25%, #8b4c18 75%, transparent);
    }
    .gold-divider .diamond {
      color: #7c3f11;
      font-size: 11pt;
      line-height: 1;
    }

    /* Body with GReAtnESs Watermark */
    .body-wrap {
      position: relative;
      width: 224mm;
      text-align: center;
      padding: 1mm 4mm;
    }
    .watermark-greatness {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 62pt;
      font-weight: 800;
      letter-spacing: 2px;
      opacity: 0.16;
      pointer-events: none;
      user-select: none;
      z-index: 0;
      top: -6mm;
    }
    .body-p {
      position: relative;
      z-index: 2;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 11.8pt;
      line-height: 1.48;
      color: #524420;
      margin: 0 0 4.5mm;
    }
    .place-date {
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 12pt;
      font-weight: 700;
      color: #524420;
      text-align: center;
      margin-top: 2mm;
      line-height: 1.45;
    }

    /* Signature Block */
    .sig-block {
      margin-top: auto;
      text-align: center;
      width: 110mm;
      padding-bottom: 2mm;
    }
    .sig-space {
      height: 18mm;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .sig-space img {
      max-height: 18mm;
      max-width: 58mm;
      object-fit: contain;
    }
    .sig-line {
      width: 100%;
      height: 1.5px;
      background: linear-gradient(90deg, transparent, #6b5822 15%, #6b5822 85%, transparent);
      margin-bottom: 1.5mm;
    }
    .sig-name {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 12pt;
      font-weight: 700;
      color: #524420;
      letter-spacing: 0.5px;
    }
    .sig-title {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 11pt;
      font-weight: 700;
      color: #524420;
    }

    /* Page 2 — Back Transcript */
    .back-name {
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 22pt;
      font-weight: 700;
      color: #524420;
      margin: 0 0 3.5mm;
    }
    .score-table {
      width: 222mm;
      border-collapse: collapse;
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 10pt;
      color: #292524;
      background: rgba(255, 255, 255, 0.94);
    }
    .score-table th, .score-table td {
      border: 1px solid #57534e;
      padding: 1.9mm 3mm;
    }
    .score-table th {
      font-weight: 600;
      background: #fafaf9;
      text-align: center;
    }
    .score-table .tc { text-align: center; }
    .score-table .tl { text-align: left; }
    .score-table .bold { font-weight: 700; }
    .score-table tr.avg-row td {
      font-weight: 700;
      background: #fafaf9;
    }
    .back-footer {
      width: 222mm;
      margin-top: 4mm;
      display: grid;
      grid-template-columns: 78mm 1fr 48mm;
      align-items: end;
    }
    .legend-box {
      font-family: "Montserrat", Arial, sans-serif;
      font-size: 9pt;
      font-weight: 600;
      color: #1c1917;
      line-height: 1.45;
    }
    .legend-box .lh { font-weight: 700; margin-bottom: 1mm; }
    .legend-table { border-collapse: collapse; margin-left: 3mm; }
    .legend-table td { padding: 0.3mm 1.5mm; }
    .back-sig {
      text-align: center;
      width: 96mm;
      margin: 0 auto;
    }

    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .cert-page { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>Sertifikat Magang (2 Halaman A4 Landscape)</strong> — ${esc(nama)} • ${esc(nomorSertifikat)}
    </div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">🖨️ Cetak / Simpan PDF (Landscape)</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>

  <!-- ===================== HALAMAN 1: SERTIFIKAT DEPAN ===================== -->
  <section class="cert-page">
    ${buildCornerOrnamentsSvg()}
    <div class="cert-inner">
      ${buildDualHeaderLogos(logoMgrUrl)}

      <h1 class="cert-title">SERTIFIKAT MAGANG</h1>
      <p class="cert-no">Nomor : ${esc(nomorSertifikat)}</p>
      <p class="cert-given">Diberikan Kepada</p>

      <table class="recipient-table">
        <tr><td class="lbl">Nama</td><td class="col">:</td><td class="val">${esc(nama)}</td></tr>
        <tr><td class="lbl">NIM</td><td class="col">:</td><td class="val">${esc(nim)}</td></tr>
        <tr><td class="lbl">Instansi Pendidikan</td><td class="col">:</td><td class="val">${esc(instansi)}</td></tr>
      </table>

      <div class="gold-divider">
        <span class="bar"></span>
        <span class="diamond">❖</span>
        <span class="bar"></span>
      </div>

      <div class="body-wrap">
        <div class="watermark-greatness" aria-hidden="true">
          <span style="color:#b91c1c;">G</span><span style="color:#65a30d;">Re</span><span style="color:#475569;">At</span><span style="color:#64748b;">n</span><span style="color:#0284c7;">E</span><span style="color:#15803d;">Ss</span>
        </div>

        <p class="body-p">
          Kami mengucapkan apresiasi yang sebesar-besarnya atas kontribusi, dedikasi, dan kerja keras yang luar biasa dalam pelaksanaan <b>Program Magang di ${esc(siteName)}.</b>
        </p>
        <p class="body-p">
          ${esc(nama)} telah menyelesaikan Program Magang di Divisi ${esc(divisi)}, Departemen ${esc(departemen)}, ${esc(siteName)}, terhitung sejak tanggal ${esc(tglMulai)} sampai dengan ${esc(tglSelesai)}, dengan hasil penilaian ${esc(predikat)}.
        </p>
      </div>

      <div class="place-date">
        <div>${esc(kotaTerbit)}, ${esc(tglTerbit)}</div>
        <div>${esc(siteName)}</div>
      </div>

      <div class="sig-block">
        <div class="sig-space">${sigImg ? `<img src="${sigImg}" alt="TTD ${esc(signerName)}" />` : ""}</div>
        <div class="sig-line"></div>
        <div class="sig-name">${esc(signerName)}</div>
        <div class="sig-title">${esc(signerTitle)}</div>
      </div>
    </div>
  </section>

  <!-- ===================== HALAMAN 2: TRANSKRIP NILAI ====================== -->
  <section class="cert-page">
    ${buildCornerOrnamentsSvg()}
    <div class="cert-inner">
      ${buildDualHeaderLogos(logoMgrUrl)}

      <h2 class="back-name">${esc(nama)}</h2>

      <table class="score-table">
        <thead>
          <tr>
            <th rowspan="2" style="width:14mm;">NO</th>
            <th rowspan="2">Kriteria Penilaian Meliputi</th>
            <th colspan="2" style="width:46mm;">Nilai*</th>
          </tr>
          <tr>
            <th style="width:23mm;">Angka</th>
            <th style="width:23mm;">Huruf</th>
          </tr>
        </thead>
        <tbody>
          ${criteriaRowsHtml}
          <tr class="avg-row">
            <td></td>
            <td class="tl">Nilai rata-rata</td>
            <td class="tc">${esc(avgDisplay)}</td>
            <td class="tc">${esc(avgLetter)}</td>
          </tr>
        </tbody>
      </table>

      <div class="back-footer">
        <div class="legend-box">
          <div class="lh">Keterangan :</div>
          <table class="legend-table">
            <tr><td>91 - 100</td><td>= A (Sangat Baik)</td></tr>
            <tr><td>76 - 90</td><td>= B (Baik)</td></tr>
            <tr><td>61 - 75</td><td>= C (Cukup)</td></tr>
            <tr><td>51 - 60</td><td>= D (Kurang)</td></tr>
            <tr><td>&lt;50</td><td>= E (Sangat Kurang)</td></tr>
          </table>
        </div>

        <div class="back-sig">
          <div class="sig-space" style="height:15mm;">${sigImg ? `<img src="${sigImg}" alt="TTD ${esc(signerName)}" style="max-height:15mm;" />` : ""}</div>
          <div class="sig-line"></div>
          <div class="sig-name">${esc(signerName)}</div>
          <div class="sig-title">${esc(signerTitle)}</div>
        </div>

        <div></div>
      </div>
    </div>
  </section>
</body>
</html>`;
  }

  function openCertificateWindow(cfg) {
    const logoMgrUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
    const html = buildCertificateHtml(Object.assign({}, cfg, { logoMgrUrl }));
    const w = window.open("", "_blank");
    if (!w) {
      alert("Pop-up diblokir browser. Izinkan pop-up untuk membuka & mencetak Sertifikat Magang.");
      return false;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  global.SertifikatMagangGenerator = {
    CERT_CRITERIA,
    scoreToLetter,
    scoreToPredikat,
    generateDefaultCertNo,
    deriveDefault10Scores,
    buildCertificateHtml,
    openCertificateWindow
  };
})(window);
