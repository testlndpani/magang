/**
 * ==============================================================================
 * FORMULIR PERMINTAAN SISWA/MAHASISWA PRAKTIK KERJA LAPANGAN (PBT-FRM-IR-08-00)
 * Generator pratinjau & cetak A4 persis dokumen resmi PT Pani Bersama Tambang
 * ==============================================================================
 */
(function (global) {
  const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDDMMYYYY(iso) {
    if (!iso) return "";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    return `${p[2]}/${p[1]}/${p[0]}`;
  }

  function ensurePrintStyle() {
    if (document.getElementById("pkl-form-print-style")) return;
    const style = document.createElement("style");
    style.id = "pkl-form-print-style";
    style.textContent = `
      .pkl-a4-paper {
        font-family: Arial, Helvetica, sans-serif;
        color: #111827;
        background: #ffffff;
        width: 100%;
        max-width: 794px;
        min-height: 1050px;
        padding: 36px 44px;
        box-sizing: border-box;
        font-size: 12.5px;
        line-height: 1.4;
      }
      @media (max-width: 640px) {
        .pkl-a4-paper {
          padding: 18px 14px;
          min-height: auto;
          font-size: 11px;
        }
      }
      .pkl-a4-paper table { border-collapse: collapse; width: 100%; }
      .pkl-line-row td {
        border-bottom: 1px solid #1f2937;
        padding: 4px 2px 3px 2px;
        vertical-align: bottom;
      }
      @page {
        size: A4 portrait;
        margin: 12mm 15mm;
      }
      @media print {
        body.pkl-printing * { visibility: hidden !important; }
        body.pkl-printing #pkl-a4-sheet,
        body.pkl-printing #pkl-a4-sheet * { visibility: visible !important; }
        body.pkl-printing #pkl-a4-sheet {
          position: fixed !important;
          inset: 0 !important;
          width: 100% !important;
          max-width: none !important;
          min-height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          box-shadow: none !important;
          font-size: 10pt !important;
          z-index: 99999 !important;
          background: #ffffff !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  const MONTHS_FULL_MAP = {
    jan: 0, januari: 0, january: 0,
    feb: 1, februari: 1, february: 1,
    mar: 2, maret: 2, march: 2,
    apr: 3, april: 3,
    mei: 4, may: 4,
    jun: 5, juni: 5, june: 5,
    jul: 6, juli: 6, july: 6,
    agu: 7, agt: 7, agustus: 7, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    okt: 9, oktober: 9, oct: 9, october: 9,
    nov: 10, november: 10,
    des: 11, desember: 11, dec: 11, december: 11
  };

  function parseSelectedMonths(raw) {
    const out = new Set();
    const str = String(raw || "").trim();
    if (!str) return out;

    // 1. Cek rentang seperti "Agustus - Desember 2026" atau "Januari s.d. Maret 2027"
    const rangeMatch = str.match(/([a-zA-Z]+)\s*(?:-|–|—|s\.?d\.?|sampai|to)\s*([a-zA-Z]+)/i);
    if (rangeMatch) {
      const sIdx = MONTHS_FULL_MAP[rangeMatch[1].toLowerCase()];
      const eIdx = MONTHS_FULL_MAP[rangeMatch[2].toLowerCase()];
      if (sIdx !== undefined && eIdx !== undefined) {
        let cur = sIdx;
        for (let guard = 0; guard < 12; guard++) {
          out.add(MONTHS_SHORT[cur]);
          if (cur === eIdx) break;
          cur = (cur + 1) % 12;
        }
        return out;
      }
    }

    // 2. Daftar terpisah koma / titik koma / spasi: "Sep, Okt, Nov"
    str.split(/[,;/]+/).forEach(tok => {
      const key = tok.trim().toLowerCase().replace(/[^a-z]/g, "");
      if (MONTHS_FULL_MAP[key] !== undefined) {
        out.add(MONTHS_SHORT[MONTHS_FULL_MAP[key]]);
      } else if (MONTHS_SHORT.includes(tok.trim())) {
        out.add(tok.trim());
      }
    });
    return out;
  }

  function renderFormHTML(req, sigDataUrl) {
    const selectedMonths = parseSelectedMonths(req.periode_bulan_list);

    const tglDiajukan = formatDDMMYYYY(req.tanggal_pengajuan);
    const tglDisetujui = formatDDMMYYYY(req.tanggal_disetujui_kadep);
    const tglDiketahui = formatDDMMYYYY(req.tanggal_diketahui_hr);

    return `
      <div id="pkl-a4-sheet" class="pkl-a4-paper mx-auto shadow-md border border-slate-200 flex flex-col justify-between">
        <div>
          <!-- HEADER DOKUMEN RESMI PBT-FRM-IR-08-00 -->
          <table style="border: 1px solid #111827; margin-bottom: 16px;">
            <tr>
              <td style="width: 24%; border: 1px solid #111827; text-align: center; padding: 8px; vertical-align: middle;">
                <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" style="max-height: 44px; max-width: 100%; object-fit: contain; margin: 0 auto;" />
              </td>
              <td style="width: 39%; border: 1px solid #111827; text-align: center; padding: 8px; vertical-align: middle;">
                <div style="font-size: 15px; font-weight: 700; line-height: 1.25; letter-spacing: 0.2px;">
                  PERMINTAAN<br/>
                  SISWA/MAHASISWA<br/>
                  PRAKTIK KERJA<br/>
                  LAPANGAN
                </div>
              </td>
              <td style="width: 37%; border: 1px solid #111827; padding: 0; vertical-align: top;">
                <table style="width: 100%; font-size: 11px;">
                  <tr>
                    <td style="border-bottom: 1px solid #111827; border-right: 1px solid #111827; padding: 4px 6px; font-weight: 700; width: 48%;">Nomor Dokumen</td>
                    <td style="border-bottom: 1px solid #111827; padding: 4px 6px;">PBT-FRM-IR-08-00</td>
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
                    <td style="padding: 4px 6px;">1 dari 1</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>

          <!-- IDENTITAS PEMOHON -->
          <table style="margin-bottom: 14px;">
            <tr class="pkl-line-row">
              <td style="width: 32%; font-weight: 600;">NAMA PEMOHON</td>
              <td style="width: 3%;">:</td>
              <td>${esc(req.nama_pemohon || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td style="font-weight: 600;">JABATAN</td>
              <td>:</td>
              <td>${esc(req.jabatan_pemohon || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td style="font-weight: 600;">DEPARTEMEN</td>
              <td>:</td>
              <td>${esc(req.departemen || "-")}</td>
            </tr>
          </table>

          <!-- BAGIAN 1: DATA PERMINTAAN -->
          <div style="font-weight: 700; margin-bottom: 4px;">1. &nbsp;DATA PERMINTAAN SISWA/MAHASISWA PRAKTIK KERJA LAPANGAN</div>
          <table style="margin-bottom: 10px;">
            <tr class="pkl-line-row">
              <td style="width: 32%;">Jurusan</td>
              <td style="width: 3%;">:</td>
              <td>${esc(req.jurusan || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td>Pendidikan</td>
              <td>:</td>
              <td>${esc(req.pendidikan || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td>Jumlah yang dibutuhkan</td>
              <td>:</td>
              <td>${esc(req.jumlah_dibutuhkan || 1)}</td>
            </tr>
            <tr>
              <td style="padding: 6px 2px;">Periode Pemagangan</td>
              <td style="padding: 6px 2px;">:</td>
              <td></td>
            </tr>
          </table>

          <!-- GRID 12 BULAN TANDA SILANG (X) -->
          <table style="border: 1px solid #111827; margin-bottom: 16px; font-size: 11px;">
            <tr>
              <td rowspan="2" style="width: 28%; border: 1px solid #111827; padding: 6px; vertical-align: middle; line-height: 1.3;">
                *Berilah tanda silang (X) sesuai dengan waktu yang diinginkan
              </td>
              ${MONTHS_SHORT.map(m => `
                <td style="border: 1px solid #111827; text-align: center; padding: 4px 2px; font-weight: 600;">${m}</td>
              `).join("")}
            </tr>
            <tr>
              ${MONTHS_SHORT.map(m => `
                <td style="border: 1px solid #111827; text-align: center; padding: 6px 2px; font-weight: 700; font-size: 13px; height: 28px;">
                  ${selectedMonths.has(m) ? "X" : ""}
                </td>
              `).join("")}
            </tr>
          </table>

          <!-- BAGIAN 2: CALON DIUSULKAN -->
          <div style="font-weight: 700; margin-bottom: 4px;">2. &nbsp;CALON SISWA/MAHASISWA PRAKTIK KERJA LAPANGAN YANG DIUSULKAN (JIKA ADA)</div>
          <table style="margin-bottom: 14px;">
            <tr class="pkl-line-row">
              <td style="width: 32%;">Nama</td>
              <td style="width: 3%;">:</td>
              <td>${esc(req.calon_nama || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td>Jurusan dan Institusi</td>
              <td>:</td>
              <td>${esc(req.calon_jurusan_institusi || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td>Nomor HP</td>
              <td>:</td>
              <td>${esc(req.calon_hp || "-")}</td>
            </tr>
            <tr class="pkl-line-row">
              <td>Lama Pemagangan</td>
              <td>:</td>
              <td>${esc(req.calon_lama || "-")}</td>
            </tr>
          </table>

          <!-- BAGIAN 3: MANFAAT -->
          <div style="font-weight: 700; margin-bottom: 6px;">3. &nbsp;MANFAAT SISWA/MAHASISWA PRAKTIK KERJA LAPANGAN</div>
          <div style="border: 1px solid #111827; min-height: 74px; padding: 10px 12px; margin-bottom: 16px; white-space: pre-wrap;">${esc(req.manfaat || "-")}</div>

          <!-- BLOK TANDA TANGAN 3 KOLOM -->
          <table style="border: 1px solid #111827; margin-bottom: 8px; text-align: center; font-size: 11.5px;">
            <tr>
              <td style="width: 33.3%; border: 1px solid #111827; padding: 5px; font-weight: 600;">Diajukan Oleh*</td>
              <td style="width: 33.3%; border: 1px solid #111827; padding: 5px; font-weight: 600;">Disetujui Oleh</td>
              <td style="width: 33.3%; border: 1px solid #111827; padding: 5px; font-weight: 600;">Diketahui Oleh</td>
            </tr>
            <tr>
              <td style="border: 1px solid #111827; height: 72px; vertical-align: middle; padding: 4px;">
                ${sigDataUrl ? `<img src="${sigDataUrl}" alt="TTD Pemohon" style="max-height: 64px; max-width: 150px; object-fit: contain; margin: 0 auto;" />` : ""}
              </td>
              <td style="border: 1px solid #111827; height: 72px; vertical-align: middle;"></td>
              <td style="border: 1px solid #111827; height: 72px; vertical-align: middle; font-size: 10px; color: #0f766e; font-weight: 700;">
                ${req.status_request === "Disetujui HR" ? `[Diketahui IR & Training]` : ""}
              </td>
            </tr>
            <tr>
              <td style="border: 1px solid #111827; padding: 4px; font-style: italic;">${esc(req.jabatan_pengaju_label || "Superintendent")}</td>
              <td style="border: 1px solid #111827; padding: 4px;">Kepala Departemen</td>
              <td style="border: 1px solid #111827; padding: 4px;">Departemen IR <i>and Training</i></td>
            </tr>
            <tr>
              <td style="border: 1px solid #111827; padding: 5px 8px; text-align: left; font-size: 11px;">
                <div>Nama: <b>${esc(req.nama_pemohon || "")}</b></div>
                <div>Tanggal: ${esc(tglDiajukan)}</div>
              </td>
              <td style="border: 1px solid #111827; padding: 5px 8px; text-align: left; font-size: 11px;">
                <div>Nama: <span style="text-decoration: underline;">${esc(req.nama_kadep || "")}</span></div>
                <div>Tanggal: ${esc(tglDisetujui)}</div>
              </td>
              <td style="border: 1px solid #111827; padding: 5px 8px; text-align: left; font-size: 11px;">
                <div>Nama: <b>${esc(req.nama_hr || "")}</b></div>
                <div>Tanggal: ${esc(tglDiketahui)}</div>
              </td>
            </tr>
          </table>

          <!-- CATATAN KAKI -->
          <div style="font-size: 10px; font-weight: 700; font-style: italic; line-height: 1.35; margin-bottom: 14px;">
            <div>* Dengan mengisi dan menandatangani Formulir Permintaan Siswa/Mahasiswa Praktik Kerja Lapangan ini, Departemen Pemohon dianggap telah bersedia untuk memfasilitasi Siswa/Mahasiswa yang akan melakukan praktik kerja lapangan di Departemen Pemohon.</div>
            <div style="margin-top: 3px;">* Perusahaan tidak menyediakan transportasi dan akomodasi kepada siswa/ mahasiswa yang akan melakukan kerja praktek di PT PBT.</div>
          </div>
        </div>

        <!-- FOOTER MERAH RESMI -->
        <div style="border-top: 2px solid #111827; padding-top: 6px; text-align: center; color: #b91c1c; font-style: italic; font-size: 10px; line-height: 1.35;">
          Terbitan dokumen ini tidak dapat digandakan, disimpan dalam sistem, dipindahkan dalam bentuk<br/>
          dengan cara apapun baik elektronik, mekanik, fotokopi, dicatat atau lainnya tanpa izin dari<br/>
          PT PANI BERSAMA TANI
        </div>
      </div>
    `;
  }

  const PermintaanPKLForm = {
    MONTHS_SHORT,

    openPreview(requestObj) {
      ensurePrintStyle();
      const { db } = MagangStore.getAdminBundle();
      const sig = (db.signatures && requestObj.request_id) ? db.signatures[requestObj.request_id] : "";

      let overlay = document.getElementById("pkl-preview-modal");
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "pkl-preview-modal";
        overlay.className = "fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4";
        document.body.appendChild(overlay);
      }

      overlay.innerHTML = `
        <div class="bg-white rounded-2xl max-w-4xl w-full h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-line">
          <div class="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between gap-2 shrink-0">
            <h3 class="font-headline text-sm sm:text-base font-bold text-ink truncate">
              PBT-FRM-IR-08-00 — ${esc(requestObj.request_id || "Pratinjau")}
            </h3>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" onclick="PermintaanPKLForm.print()" class="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-[16px]">print</span>
                Cetak / PDF
              </button>
              <button type="button" onclick="PermintaanPKLForm.close()" class="p-1.5 rounded-lg text-ink-subtle hover:bg-slate-100 cursor-pointer">
                <span class="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </div>
          <div class="flex-1 overflow-y-auto bg-slate-200/80 p-3 sm:p-6">
            ${renderFormHTML(requestObj, sig)}
          </div>
        </div>
      `;
    },

    print() {
      document.body.classList.add("pkl-printing");
      const cleanup = () => {
        document.body.classList.remove("pkl-printing");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    },

    close() {
      const el = document.getElementById("pkl-preview-modal");
      if (el) el.remove();
      document.body.classList.remove("pkl-printing");
    }
  };

  global.PermintaanPKLForm = PermintaanPKLForm;
})(window);
