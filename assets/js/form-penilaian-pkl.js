/**
 * ==============================================================================
 * FORMULIR PENILAIAN SISWA/MAHASISWA PRAKTIK KERJA LAPANGAN (PBT-FRM-IR-12-00)
 * 2 Halaman Resmi A4 — Mendukung:
 *   1. Mode Kosong (Download / Cetak untuk Penilaian Offline)
 *   2. Mode Terisi (Generate 12 Kriteria otomatis + huruf A–E + simpan ke sistem)
 * ==============================================================================
 */
(function (global) {
  const CRITERIA = [
    { no: 1, group: "disiplin", label: "Ketaatan dan kehadiran pada jadwal/jam kerja" },
    { no: 2, group: "disiplin", label: "Kesediaan menerima dan mengikuti aturan perusahaan" },
    { no: 3, group: "teknis", label: "Kesiapan menggunakan perangkat kerja" },
    { no: 4, group: "komunikasi", label: "Kemampuan berkomunikasi dan membina hubungan baik" },
    { no: 5, group: "teknis", label: "Pengetahuan pada bidang yang bersangkutan" },
    { no: 6, group: "teknis", label: "Pemahaman terhadap tugas-tugas yang diberikan" },
    { no: 7, group: "komunikasi", label: "Kesediaan bertanya untuk tugas yang tidak dipahami" },
    { no: 8, group: "teknis", label: "Inisiatif dan kreatifitas pada tugas/masalah yang dihadapi" },
    { no: 9, group: "komunikasi", label: "Kemandirian dan kemauan membantu pekerjaan yang lainnya" },
    { no: 10, group: "disiplin", label: "Keterlibatan dalam kegiatan di perusahaan" },
    { no: 11, group: "disiplin", label: "Kemampuan melaksanakan tugas secara tepat waktu dan sistematis" },
    { no: 12, group: "teknis", label: "Ketelitian dan Kualitas hasil kerja" }
  ];

  const STORAGE_DETAIL_KEY = "pani_penilaian_12kriteria_v1";

  let state = null;
  let onSavedCb = null;

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function scoreToLetter(val) {
    if (val === "" || val === null || val === undefined || isNaN(Number(val))) return "";
    const n = Number(val);
    if (n >= 91) return "A";
    if (n >= 76) return "B";
    if (n >= 61) return "C";
    if (n >= 51) return "D";
    return "E";
  }

  function formatDDMMYYYY(iso) {
    if (!iso) return "DD/MM/YYYY";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    return `${p[2]}/${p[1]}/${p[0]}`;
  }

  function formatDateShortID(iso) {
    if (!iso) return "-";
    const m = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    return `${parseInt(p[2], 10)} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
  }

  function loadSavedDetailMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_DETAIL_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  function saveDetailMap(magangId, scoresObj) {
    if (!magangId) return;
    try {
      const map = loadSavedDetailMap();
      map[magangId] = scoresObj;
      localStorage.setItem(STORAGE_DETAIL_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function ensurePrintStyle() {
    if (document.getElementById("penilaian-pkl-print-style")) return;
    const style = document.createElement("style");
    style.id = "penilaian-pkl-print-style";
    style.textContent = `
      .pnl-a4-page {
        font-family: Arial, Helvetica, sans-serif;
        color: #111827;
        background: #ffffff;
        width: 100%;
        max-width: 794px;
        min-height: 1060px;
        padding: 36px 44px;
        box-sizing: border-box;
        font-size: 12.5px;
        line-height: 1.4;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      @media (max-width: 640px) {
        .pnl-a4-page {
          padding: 18px 14px;
          min-height: auto;
          font-size: 11px;
        }
      }
      .pnl-a4-page table { border-collapse: collapse; width: 100%; }
      .pnl-header-orange {
        background-color: #b45309 !important;
        color: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      @page {
        size: A4 portrait;
        margin: 12mm 15mm;
      }
      @media print {
        body.pnl-printing * { visibility: hidden !important; }
        body.pnl-printing #pnl-print-root,
        body.pnl-printing #pnl-print-root * { visibility: visible !important; }
        body.pnl-printing #pnl-print-root {
          position: fixed !important;
          inset: 0 !important;
          width: 100% !important;
          background: #ffffff !important;
          z-index: 99999 !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        body.pnl-printing .pnl-a4-page {
          max-width: none !important;
          min-height: 268mm !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          box-shadow: none !important;
          font-size: 10pt !important;
          page-break-after: always;
          break-after: page;
        }
        body.pnl-printing .pnl-a4-page:last-child {
          page-break-after: auto;
          break-after: auto;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildState(magangId, mode) {
    const isBlank = mode === "blank";
    const { db } = MagangStore.getAdminBundle();
    const p = (!isBlank && magangId) ? db.peserta_magang.find(x => x.magang_id === magangId) : null;
    const prd = p ? db.periodeMagang.find(x => x.magang_id === p.magang_id) : null;
    const placements = p ? db.penempatan_magang.filter(x => x.magang_id === p.magang_id) : [];
    const pnm = placements.find(x => x.status_penempatan === "Aktif") || placements[placements.length - 1] || null;
    const divObj = pnm ? db.ref_divisi.find(d => d.divisi_id === pnm.divisi_id) : null;
    const pbObj = pnm?.pembimbing_lapangan_id
      ? db.ref_pembimbing.find(pb => pb.pembimbing_id === pnm.pembimbing_lapangan_id)
      : null;
    const nil = p ? db.penilaian.find(n => n.magang_id === p.magang_id) : null;

    const savedDetails = p ? loadSavedDetailMap()[p.magang_id] : null;
    const scores = {};
    CRITERIA.forEach(c => {
      if (isBlank) {
        scores[c.no] = "";
      } else if (savedDetails && savedDetails[c.no] !== undefined && savedDetails[c.no] !== "") {
        scores[c.no] = savedDetails[c.no];
      } else if (nil) {
        if (c.group === "disiplin") scores[c.no] = nil.nilai_disiplin ?? "";
        else if (c.group === "teknis") scores[c.no] = nil.nilai_teknis ?? "";
        else scores[c.no] = nil.nilai_komunikasi ?? "";
      } else {
        scores[c.no] = "";
      }
    });

    const periodeText = prd
      ? `${formatDateShortID(prd.periode_mulai)} s.d. ${formatDateShortID(prd.periode_selesai)}`
      : (p?.["Doh/Mulai"] ? formatDateShortID(p["Doh/Mulai"]) : "");

    return {
      mode, // "blank" | "filled" | "readonly"
      magang_id: p?.magang_id || "",
      pembimbing_id: nil?.pembimbing_id || pnm?.pembimbing_lapangan_id || "",
      nilai_id: nil?.nilai_id || "",
      nama: isBlank ? "" : (p?.nama_lengkap || ""),
      institusi: isBlank ? "" : (p?.asal_instansi || ""),
      jurusan: isBlank ? "" : (p?.prodi || ""),
      departemen: isBlank ? "" : (divObj?.nama_divisi || p?.Departemen || ""),
      periode: isBlank ? "" : periodeText,
      tanggal_nilai: isBlank ? "" : MagangStore.todayISO(),
      nama_pembimbing: isBlank ? "" : (pbObj?.nama_lengkap || p?.Pic_Departement || ""),
      nama_hr: isBlank ? "" : "Adi Firdaus",
      catatan: isBlank ? "" : (nil?.catatan_akhir || ""),
      scores
    };
  }

  function computeAverage(scores) {
    const nums = CRITERIA
      .map(c => scores[c.no])
      .filter(v => v !== "" && v !== null && v !== undefined && !isNaN(Number(v)))
      .map(Number);
    if (!nums.length) return { avg: "", letter: "" };
    const avg = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
    return { avg, letter: scoreToLetter(avg) };
  }

  function renderHeaderTable(pageNum) {
    return `
      <table style="border: 1px solid #111827; margin-bottom: 16px;">
        <tr>
          <td style="width: 24%; border: 1px solid #111827; text-align: center; padding: 8px; vertical-align: middle;">
            <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" style="max-height: 42px; max-width: 100%; object-fit: contain; margin: 0 auto;" />
          </td>
          <td style="width: 39%; border: 1px solid #111827; text-align: center; padding: 8px; vertical-align: middle;">
            <div style="font-size: 14.5px; font-weight: 700; line-height: 1.25;">
              PENILAIAN<br/>
              SISWA/MAHASISWA<br/>
              PRAKTIK KERJA<br/>
              LAPANGAN
            </div>
          </td>
          <td style="width: 37%; border: 1px solid #111827; padding: 0; vertical-align: top;">
            <table style="width: 100%; font-size: 11px;">
              <tr>
                <td style="border-bottom: 1px solid #111827; border-right: 1px solid #111827; padding: 4px 6px; font-weight: 700; width: 48%;">Nomor Dokumen</td>
                <td style="border-bottom: 1px solid #111827; padding: 4px 6px;">PBT-FRM-IR-12-00</td>
              </tr>
              <tr>
                <td style="border-bottom: 1px solid #111827; border-right: 1px solid #111827; padding: 4px 6px; font-weight: 700;">Tanggal Berlaku</td>
                <td style="border-bottom: 1px solid #111827; padding: 4px 6px;">01 Desember 2022</td>
              </tr>
              <tr>
                <td style="border-bottom: 1px solid #111827; border-right: 1px solid #111827; padding: 4px 6px; font-weight: 700;">Revisi Ke</td>
                <td style="border-bottom: 1px solid #111827; padding: 4px 6px;">00</td>
              </tr>
              <tr>
                <td style="border-right: 1px solid #111827; padding: 4px 6px; font-weight: 700;">Halaman</td>
                <td style="padding: 4px 6px;">${pageNum} dari 2</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;
  }

  function renderRedFooter() {
    return `
      <div style="border-top: 2px solid #111827; padding-top: 6px; text-align: center; color: #b91c1c; font-style: italic; font-size: 10px; line-height: 1.35; margin-top: 16px;">
        Terbitan dokumen ini tidak dapat digandakan, disimpan dalam sistem, dipindahkan dalam bentuk<br/>
        dengan cara apapun baik elektronik, mekanik, fotokopi, dicatat atau lainnya tanpa izin dari<br/>
        PT PANI BERSAMA TANI
      </div>
    `;
  }

  function renderTwoPagesHtml(st) {
    const { avg, letter } = computeAverage(st.scores);

    const page1 = `
      <div class="pnl-a4-page mx-auto shadow-md border border-slate-200 mb-5">
        <div>
          ${renderHeaderTable(1)}

          <!-- Identitas Peserta (5 Baris Berbingkai) -->
          <table style="border: 1px solid #64748b; margin-bottom: 16px; font-size: 12px;">
            ${[
              ["Nama", st.nama],
              ["Institusi Pendidikan", st.institusi],
              ["Jurusan", st.jurusan],
              ["Departemen Penugasan", st.departemen],
              ["Periode Praktik Kerja Lapangan", st.periode]
            ].map(([lbl, val]) => `
              <tr>
                <td style="width: 30%; border: 1px solid #64748b; padding: 5px 8px;">${lbl}</td>
                <td style="width: 4%; border: 1px solid #64748b; text-align: center; padding: 5px 4px;">:</td>
                <td style="border: 1px solid #64748b; padding: 5px 8px; font-weight: 600;">${esc(val)}</td>
              </tr>
            `).join("")}
          </table>

          <!-- Tabel 12 Kriteria Penilaian (Header Copper/Orange) -->
          <table style="border: 1px solid #64748b; margin-bottom: 14px; font-size: 12px;">
            <thead>
              <tr class="pnl-header-orange">
                <th rowspan="2" style="width: 7%; border: 1px solid #9a3412; padding: 6px; text-align: center; font-weight: 700;">No</th>
                <th rowspan="2" style="border: 1px solid #9a3412; padding: 6px; text-align: center; font-weight: 700;">Kriteria Penilaian Meliputi</th>
                <th colspan="2" style="width: 24%; border: 1px solid #9a3412; padding: 5px; text-align: center; font-weight: 700;">Nilai*</th>
              </tr>
              <tr class="pnl-header-orange">
                <th style="width: 12%; border: 1px solid #9a3412; padding: 4px; text-align: center; font-weight: 700;">Angka</th>
                <th style="width: 12%; border: 1px solid #9a3412; padding: 4px; text-align: center; font-weight: 700;">Huruf</th>
              </tr>
            </thead>
            <tbody>
              ${CRITERIA.map(c => {
                const v = st.scores[c.no];
                const h = scoreToLetter(v);
                return `
                  <tr>
                    <td style="border: 1px solid #64748b; padding: 4.5px 6px; text-align: center;">${c.no}</td>
                    <td style="border: 1px solid #64748b; padding: 4.5px 8px;">${c.label}</td>
                    <td style="border: 1px solid #64748b; padding: 4.5px 6px; text-align: center; font-weight: 700;">${esc(v)}</td>
                    <td style="border: 1px solid #64748b; padding: 4.5px 6px; text-align: center; font-weight: 700;">${esc(h)}</td>
                  </tr>
                `;
              }).join("")}
              <tr>
                <td colspan="2" style="border: 1px solid #64748b; padding: 6px 10px; text-align: right; font-weight: 700;">Nilai rata – rata</td>
                <td style="border: 1px solid #64748b; padding: 6px; text-align: center; font-weight: 700; font-size: 13px;">${esc(avg)}</td>
                <td style="border: 1px solid #64748b; padding: 6px; text-align: center; font-weight: 700; font-size: 13px;">${esc(letter)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Catatan & Blok Tanda Tangan -->
          <div style="font-size: 11.5px; margin-bottom: 4px;">*) Diisi oleh pembimbing</div>
          <table style="border: 1px solid #64748b; font-size: 11.5px;">
            <tr>
              <td colspan="3" style="border: 1px solid #64748b; padding: 5px 8px;">Marisa, ${esc(formatDDMMYYYY(st.tanggal_nilai))}</td>
            </tr>
            <tr style="text-align: center;">
              <td style="width: 33.3%; border: 1px solid #64748b; padding: 5px;">Diajukan Oleh</td>
              <td style="width: 33.3%; border: 1px solid #64748b; padding: 5px;">Disetujui Oleh</td>
              <td style="width: 33.3%; border: 1px solid #64748b; padding: 5px;">Diketahui Oleh</td>
            </tr>
            <tr>
              <td style="border: 1px solid #64748b; height: 58px;"></td>
              <td style="border: 1px solid #64748b; height: 58px;"></td>
              <td style="border: 1px solid #64748b; height: 58px;"></td>
            </tr>
            <tr>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Nama : <b>${esc(st.nama)}</b></td>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Nama : <b>${esc(st.nama_pembimbing)}</b></td>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Nama : <b>${esc(st.nama_hr)}</b></td>
            </tr>
            <tr>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Siswa/ Mahasiswa</td>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Pembimbing</td>
              <td style="border: 1px solid #64748b; padding: 4px 8px;">Departement HRIR</td>
            </tr>
          </table>
        </div>

        ${renderRedFooter()}
      </div>
    `;

    const page2 = `
      <div class="pnl-a4-page mx-auto shadow-md border border-slate-200">
        <div>
          ${renderHeaderTable(2)}

          <!-- Tabel Skala Nilai & Catatan -->
          <table style="border: 1px solid #64748b; margin-bottom: 16px; font-size: 12px;">
            <thead>
              <tr class="pnl-header-orange">
                <th style="width: 24%; border: 1px solid #9a3412; padding: 6px; text-align: center; font-weight: 700;">Keterangan</th>
                <th style="width: 20%; border: 1px solid #9a3412; padding: 6px; text-align: center; font-weight: 700;">Range Nilai</th>
                <th style="border: 1px solid #9a3412; padding: 6px; text-align: center; font-weight: 700;">Catatan untuk Siswa/Mahasiswa</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="border: 1px solid #64748b; padding: 5px 8px;">A = Sangat baik</td>
                <td style="border: 1px solid #64748b; padding: 5px; text-align: center;">91 – 100</td>
                <td rowspan="5" style="border: 1px solid #64748b; padding: 10px 12px; vertical-align: top; white-space: pre-wrap; line-height: 1.55;">${esc(st.catatan)}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #64748b; padding: 5px 8px;">B = Baik</td>
                <td style="border: 1px solid #64748b; padding: 5px; text-align: center;">76 – 90</td>
              </tr>
              <tr>
                <td style="border: 1px solid #64748b; padding: 5px 8px;">C = Cukup</td>
                <td style="border: 1px solid #64748b; padding: 5px; text-align: center;">61 – 75</td>
              </tr>
              <tr>
                <td style="border: 1px solid #64748b; padding: 5px 8px;">D = Kurang</td>
                <td style="border: 1px solid #64748b; padding: 5px; text-align: center;">51 – 60</td>
              </tr>
              <tr>
                <td style="border: 1px solid #64748b; padding: 5px 8px;">E = Sangat Kurang</td>
                <td style="border: 1px solid #64748b; padding: 5px; text-align: center;">≤ 50</td>
              </tr>
            </tbody>
          </table>

          <p style="font-size: 12px; line-height: 1.55; text-align: justify;">
            *) Setelah penilaian ini diisi dan ditandatangani department terkait, Formulir ini dikembalikan kepada Departemen HR sebagai bukti bahwa Siswa/Mahasiswa tersebut telah menyelesaikan praktik kerja lapangan.
          </p>
        </div>

        ${renderRedFooter()}
      </div>
    `;

    return `<div id="pnl-print-root">${page1}${page2}</div>`;
  }

  function renderModal() {
    ensurePrintStyle();
    let overlay = document.getElementById("pnl-gen-modal");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "pnl-gen-modal";
      overlay.className = "fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4";
      document.body.appendChild(overlay);
    }

    const st = state;
    const isReadonly = st.mode === "readonly";
    const isBlank = st.mode === "blank";
    const { db } = MagangStore.getAdminBundle();
    const { avg, letter } = computeAverage(st.scores);

    overlay.innerHTML = `
      <div class="bg-white rounded-2xl w-full ${isReadonly ? "max-w-4xl" : "max-w-7xl"} h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-line">
        <!-- Header -->
        <div class="px-4 sm:px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2 min-w-0">
            <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold shrink-0">PBT-FRM-IR-12-00</span>
            <h3 class="font-headline text-sm sm:text-base font-bold text-ink truncate">Form Penilaian PKL (2 Halaman)</h3>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            ${!isReadonly ? `
              <div class="inline-flex p-0.5 rounded-lg bg-slate-100 border border-line">
                <button type="button" onclick="PenilaianPKLForm.switchMode('filled')" class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${!isBlank ? "bg-primary text-white" : "text-ink-muted"}">Generate Terisi</button>
                <button type="button" onclick="PenilaianPKLForm.switchMode('blank')" class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${isBlank ? "bg-slate-900 text-white" : "text-ink-muted"}">Form Offline Kosong</button>
              </div>
            ` : ""}

            <button type="button" onclick="PenilaianPKLForm.print()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">print</span>
              <span>Cetak / PDF</span>
            </button>

            ${!isReadonly && !isBlank && st.magang_id ? `
              <button type="button" onclick="PenilaianPKLForm.saveToSystem()" class="px-3 py-1.5 rounded-lg bg-tertiary hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-[16px]">save</span>
                <span class="hidden sm:inline">Simpan Nilai</span>
              </button>
            ` : ""}

            <button type="button" onclick="PenilaianPKLForm.close()" class="p-1.5 rounded-lg text-ink-subtle hover:bg-slate-100 cursor-pointer">
              <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-hidden grid grid-cols-1 ${!isReadonly && !isBlank ? "lg:grid-cols-12" : ""}">
          ${!isReadonly && !isBlank ? `
            <div class="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-line overflow-y-auto p-4 space-y-3 text-xs bg-slate-50/70 max-h-[42vh] lg:max-h-none">
              <div>
                <label class="block font-bold text-ink mb-1">Pilih Peserta</label>
                <select onchange="PenilaianPKLForm.selectParticipant(this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold">
                  ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === st.magang_id ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
                </select>
              </div>

              <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                <span class="font-bold text-amber-950">Rata-rata 12 Kriteria</span>
                <span id="pnl-live-avg" class="font-headline text-lg font-bold text-primary tabular-nums">${avg !== "" ? `${avg} (${letter})` : "-"}</span>
              </div>

              <div class="space-y-2">
                <p class="font-bold text-primary uppercase text-[10px]">Skor 12 Kriteria (0–100)</p>
                ${CRITERIA.map(c => `
                  <div class="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-line">
                    <span class="text-[11px] text-ink leading-tight flex-1"><b>${c.no}.</b> ${c.label}</span>
                    <input type="number" min="0" max="100" value="${esc(st.scores[c.no])}" oninput="PenilaianPKLForm.setScore(${c.no}, this.value)" class="w-16 px-2 py-1 rounded border border-line text-center font-bold tabular-nums text-xs shrink-0" />
                  </div>
                `).join("")}
              </div>

              <div class="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Tanggal</label>
                  <input type="date" value="${esc(st.tanggal_nilai)}" oninput="PenilaianPKLForm.setField('tanggal_nilai', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                </div>
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Pejabat HRIR</label>
                  <input value="${esc(st.nama_hr)}" oninput="PenilaianPKLForm.setField('nama_hr', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                </div>
                <div class="col-span-2">
                  <label class="block font-semibold text-ink mb-0.5">Catatan untuk Siswa/Mahasiswa (Hal. 2)</label>
                  <textarea rows="3" oninput="PenilaianPKLForm.setField('catatan', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs resize-none">${esc(st.catatan)}</textarea>
                </div>
              </div>
            </div>
          ` : ""}

          <!-- Live 2-Page A4 Preview -->
          <div class="${!isReadonly && !isBlank ? "lg:col-span-8" : ""} overflow-y-auto bg-slate-200/80 p-3 sm:p-6">
            <div id="pnl-preview-container">
              ${renderTwoPagesHtml(st)}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function refreshPreviewOnly() {
    const wrap = document.getElementById("pnl-preview-container");
    if (wrap && state) wrap.innerHTML = renderTwoPagesHtml(state);
    const badge = document.getElementById("pnl-live-avg");
    if (badge && state) {
      const { avg, letter } = computeAverage(state.scores);
      badge.textContent = avg !== "" ? `${avg} (${letter})` : "-";
    }
  }

  const PenilaianPKLForm = {
    open(magangId, options) {
      const opts = options || {};
      const mode = opts.mode || (magangId ? "filled" : "blank");
      onSavedCb = typeof opts.onSaved === "function" ? opts.onSaved : null;
      state = buildState(magangId, mode);
      renderModal();
    },

    switchMode(newMode) {
      const currentId = state?.magang_id || MagangStore.getAdminBundle().db.peserta_magang[0]?.magang_id || "";
      state = buildState(newMode === "blank" ? null : currentId, newMode);
      renderModal();
    },

    selectParticipant(magangId) {
      state = buildState(magangId, "filled");
      renderModal();
    },

    setScore(no, val) {
      if (!state) return;
      state.scores[no] = val === "" ? "" : Math.max(0, Math.min(100, Number(val)));
      refreshPreviewOnly();
    },

    setField(key, val) {
      if (!state) return;
      state[key] = val;
      refreshPreviewOnly();
    },

    async saveToSystem() {
      if (!state || !state.magang_id) return;
      saveDetailMap(state.magang_id, state.scores);

      const avgGroup = (grp) => {
        const vals = CRITERIA
          .filter(c => c.group === grp)
          .map(c => state.scores[c.no])
          .filter(v => v !== "" && !isNaN(Number(v)))
          .map(Number);
        if (!vals.length) return 0;
        return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      };

      const res = await MagangStore.mentorSavePenilaian({
        nilai_id: state.nilai_id || "",
        magang_id: state.magang_id,
        pembimbing_id: state.pembimbing_id || "",
        nilai_disiplin: avgGroup("disiplin"),
        nilai_teknis: avgGroup("teknis"),
        nilai_komunikasi: avgGroup("komunikasi"),
        catatan_akhir: state.catatan || ""
      });

      if (res.success && onSavedCb) onSavedCb(res);
    },

    print() {
      document.body.classList.add("pnl-printing");
      const cleanup = () => {
        document.body.classList.remove("pnl-printing");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    },

    close() {
      const el = document.getElementById("pnl-gen-modal");
      if (el) el.remove();
      document.body.classList.remove("pnl-printing");
    },

    openBulkWindow(magangIds, mode) {
      const ids = Array.isArray(magangIds) ? magangIds.filter(Boolean) : [];
      if (!ids.length) return false;
      const logoAbsUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
      const docsHtml = ids.map(mid => {
        const st = buildState(mid, mode || "filled");
        return renderTwoPagesHtml(st)
          .replace(/id="pnl-print-root"/g, 'class="pnl-bulk-group"')
          .replace(/src="\.\/assets\/Logo-MGR-Long-default\.png"/g, `src="${esc(logoAbsUrl)}"`);
      }).join("");

      const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Bulk Form Penilaian PKL (${ids.length} Peserta)</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 15mm; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; font-family: Arial, Helvetica, sans-serif; color: #111827; }
    .toolbar { position: sticky; top: 0; z-index: 20; background: #0f172a; color: #fff; padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; }
    .toolbar button { background: #903f00; color: #fff; border: 0; border-radius: 8px; padding: 8px 16px; font-weight: 700; cursor: pointer; }
    .toolbar button.sec { background: #334155; }
    .pnl-a4-page { width: 210mm; min-height: 273mm; margin: 14px auto; background: #fff; padding: 12mm 14mm; box-shadow: 0 6px 24px rgba(15,23,42,.16); font-size: 11.5px; line-height: 1.4; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; break-after: page; }
    .pnl-bulk-group:last-of-type .pnl-a4-page:last-of-type { page-break-after: auto; break-after: auto; }
    .pnl-a4-page table { border-collapse: collapse; width: 100%; }
    .pnl-header-orange { background-color: #b45309 !important; color: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .pnl-a4-page { width: auto; min-height: 268mm; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Bulk Form Penilaian PKL (PBT-FRM-IR-12-00)</strong> — ${ids.length} Peserta (${ids.length * 2} Halaman)</div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">Cetak Semua (${ids.length} Form) / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>
  ${docsHtml}
</body>
</html>`;

      const w = window.open("", "_blank");
      if (!w) {
        alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak Bulk Form Penilaian.");
        return false;
      }
      w.document.open();
      w.document.write(html);
      w.document.close();
      return true;
    }
  };

  global.PenilaianPKLForm = PenilaianPKLForm;
})(window);
