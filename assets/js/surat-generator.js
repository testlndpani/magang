/**
 * ==============================================================================
 * GENERATOR SURAT KETERANGAN SELESAI / LULUS MAGANG — PT PANI BERSAMA TAMBANG
 * Template resmi Merdeka Gold Resources (A4, Times New Roman, siap cetak / PDF)
 * ==============================================================================
 */
(function (global) {
  const MONTHS_FULL = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const ROMAN_MONTHS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const STORAGE_SIGNER_KEY = "pani_sk_signer_defaults_v1";

  const DEFAULT_SIGNER = {
    signer_nama: "Adi Firdaus",
    signer_jabatan_full: "Human Resources Business Partner Sr. Manager",
    signer_jabatan_line1: "Human Resources",
    signer_jabatan_line2: "Business Partner Sr. Manager",
    signer_alamat: "Jalan Trans Sulawesi – Akses Bypass Road KM 0, Pani Gold Project, Desa Teratai, Marisa, Kabupaten Pohuwato, Gorontalo.",
    kota_surat: "Marisa",
    nama_perusahaan: "PT Pani Bersama Tambang",
    signature_data_url: ""
  };

  let currentState = null;
  let modalMode = "admin"; // "admin" | "peserta"
  let onPublishedCallback = null;

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadSignerDefaults() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_SIGNER_KEY) || "null");
      return Object.assign({}, DEFAULT_SIGNER, saved || {});
    } catch (e) {
      return Object.assign({}, DEFAULT_SIGNER);
    }
  }

  function saveSignerDefaults(st) {
    const payload = {
      signer_nama: st.signer_nama,
      signer_jabatan_full: st.signer_jabatan_full,
      signer_jabatan_line1: st.signer_jabatan_line1,
      signer_jabatan_line2: st.signer_jabatan_line2,
      signer_alamat: st.signer_alamat,
      kota_surat: st.kota_surat,
      nama_perusahaan: st.nama_perusahaan,
      signature_data_url: st.signature_data_url || ""
    };
    try {
      localStorage.setItem(STORAGE_SIGNER_KEY, JSON.stringify(payload));
    } catch (e) {}
  }

  function formatDateLongID(iso) {
    if (!iso) return "....................";
    const p = String(iso).split("-");
    if (p.length !== 3) return iso;
    const day = String(parseInt(p[2], 10)).padStart(2, "0");
    const mIdx = parseInt(p[1], 10) - 1;
    return `${day} ${MONTHS_FULL[mIdx] || p[1]} ${p[0]}`;
  }

  function generateNomorSurat(isoDate) {
    const dt = isoDate ? new Date(isoDate) : new Date();
    const mIdx = isNaN(dt.getTime()) ? new Date().getMonth() : dt.getMonth();
    const yr = isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear();
    const { db } = MagangStore.getAdminBundle();
    const nextNum = String(63 + db.surat_menyurat.length).padStart(3, "0");
    return `${nextNum}/PBT/HR-LTR/${ROMAN_MONTHS[mIdx]}/${yr}`;
  }

  function ensurePrintStyle() {
    if (document.getElementById("sk-print-style")) return;
    const style = document.createElement("style");
    style.id = "sk-print-style";
    style.textContent = `
      .sk-a4-paper {
        font-family: "Times New Roman", Times, Georgia, serif;
        color: #111827;
        background: #ffffff;
        width: 100%;
        max-width: 794px;
        min-height: 1060px;
        padding: 48px 56px;
        box-sizing: border-box;
        line-height: 1.55;
        font-size: 14.5px;
      }
      @media (max-width: 640px) {
        .sk-a4-paper {
          padding: 24px 20px;
          min-height: auto;
          font-size: 12.5px;
        }
      }
      .sk-a4-paper p {
        margin: 0 0 11px 0;
      }
      .sk-indent {
        text-indent: 38px;
        text-align: justify;
      }
      .sk-table {
        width: 100%;
        border-collapse: collapse;
        margin: 4px 0 14px 0;
      }
      .sk-table td {
        vertical-align: top;
        padding: 2px 0;
      }
      .sk-table td.sk-lbl {
        width: 155px;
        white-space: nowrap;
      }
      .sk-table td.sk-sep {
        width: 18px;
        text-align: center;
      }
      @media (max-width: 640px) {
        .sk-table td.sk-lbl { width: 112px; }
      }
      @page {
        size: A4 portrait;
        margin: 18mm 22mm;
      }
      @media print {
        body.sk-printing * { visibility: hidden !important; }
        body.sk-printing #sk-a4-sheet,
        body.sk-printing #sk-a4-sheet * { visibility: visible !important; }
        body.sk-printing #sk-a4-sheet {
          position: fixed !important;
          inset: 0 !important;
          width: 100% !important;
          max-width: none !important;
          min-height: auto !important;
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          box-shadow: none !important;
          font-size: 11.5pt !important;
          line-height: 1.52 !important;
          z-index: 99999 !important;
          background: #ffffff !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function buildInitialState(magangId, existingSuratId) {
    const { db } = MagangStore.getAdminBundle();
    const p = db.peserta_magang.find(x => x.magang_id === magangId) || db.peserta_magang[0] || {};
    const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id) || null;
    const placements = db.penempatan_magang.filter(x => x.magang_id === p.magang_id);
    const pnm = placements.find(x => x.status_penempatan === "Aktif") || placements[placements.length - 1] || null;
    const divObj = pnm ? db.ref_divisi.find(d => d.divisi_id === pnm.divisi_id) : null;

    const existingSurat = existingSuratId
      ? db.surat_menyurat.find(s => s.surat_id === existingSuratId)
      : db.surat_menyurat.find(s => s.magang_id === p.magang_id && String(s.jenis_surat).toLowerCase().includes("selesai"));

    const signer = loadSignerDefaults();
    const today = MagangStore.todayISO();
    const isTA = String(p.JenisMagang || "").toLowerCase().includes("penelitian") || String(p.JenisMagang || "").toLowerCase().includes("tugas akhir");

    return Object.assign({}, signer, {
      magang_id: p.magang_id || "",
      surat_id: existingSurat?.surat_id || "",
      nomor_surat: (existingSurat?.nomor_surat && !existingSurat.nomor_surat.includes("Menunggu"))
        ? existingSurat.nomor_surat
        : generateNomorSurat(today),
      tanggal_surat: today,
      nama: p.nama_lengkap || "",
      nim: p.nim_nis || "",
      universitas: p.asal_instansi || "",
      fakultas: p.fakultas || "",
      prodi: p.prodi || "",
      departemen: divObj?.nama_divisi || p.Departemen || "",
      tanggal_mulai: prd?.periode_mulai || p["Doh/Mulai"] || today,
      tanggal_selesai: prd?.periode_selesai || today,
      keperluan_kegiatan: isTA ? "penyusunan Tugas Akhir (TA)" : "penyusunan Tugas Akhir (TA)",
      kalimat_penutup_kegiatan: "kegiatan magang dan/atau penelitian Tugas Akhir"
    });
  }

  function renderA4PaperHtml(st) {
    const mulaiStr = formatDateLongID(st.tanggal_mulai);
    const selesaiStr = formatDateLongID(st.tanggal_selesai);
    const tglSuratStr = formatDateLongID(st.tanggal_surat);

    return `
      <div id="sk-a4-sheet" class="sk-a4-paper mx-auto shadow-md border border-slate-200 rounded-sm">
        <!-- Kop Logo Kiri Atas (persis template resmi) -->
        <div style="margin-bottom: 26px;">
          <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" style="height: 44px; width: auto; object-fit: contain;" />
        </div>

        <!-- Judul & Nomor Surat -->
        <div style="text-align: center; margin-bottom: 26px;">
          <div style="font-size: 16px; font-weight: 700; text-decoration: underline; letter-spacing: 0.5px;">
            SURAT KETERANGAN
          </div>
          <div style="font-size: 14px; margin-top: 3px;">
            Nomor : ${esc(st.nomor_surat)}
          </div>
        </div>

        <!-- Blok Penandatangan -->
        <p style="margin-bottom: 8px;">Yang bertanda tangan di bawah ini:</p>
        <table class="sk-table">
          <tr>
            <td class="sk-lbl">Nama</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.signer_nama)}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Jabatan</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.signer_jabatan_full)}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Alamat</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.signer_alamat)}</td>
          </tr>
        </table>

        <!-- Blok Peserta -->
        <p style="margin-top: 14px; margin-bottom: 8px;">Dengan ini menerangkan bahwa:</p>
        <table class="sk-table">
          <tr>
            <td class="sk-lbl">Nama</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.nama || "-")}</td>
          </tr>
          <tr>
            <td class="sk-lbl">NIM</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.nim || "-")}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Universitas</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.universitas || "-")}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Fakultas</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.fakultas || "-")}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Program Studi</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.prodi || "-")}</td>
          </tr>
          <tr>
            <td class="sk-lbl">Departemen</td>
            <td class="sk-sep">:</td>
            <td>${esc(st.departemen || "-")}</td>
          </tr>
        </table>

        <!-- 4 Paragraf Resmi (Indent + Justify, persis template) -->
        <div style="margin-top: 16px;">
          <p class="sk-indent">
            Adalah benar telah melaksanakan kegiatan magang dan/atau penelitian dalam rangka ${esc(st.keperluan_kegiatan)} di ${esc(st.nama_perusahaan)}, terhitung sejak tanggal ${esc(mulaiStr)} sampai dengan tanggal ${esc(selesaiStr)}.
          </p>
          <p class="sk-indent">
            Selama melaksanakan kegiatan tersebut, yang bersangkutan telah mengikuti dan menyelesaikan kegiatan sesuai dengan ruang lingkup serta kebutuhan penelitian yang telah disepakati bersama pihak perusahaan.
          </p>
          <p class="sk-indent">
            Dengan berakhirnya periode kegiatan tersebut, mahasiswa yang bersangkutan dinyatakan telah menyelesaikan pelaksanaan ${esc(st.kalimat_penutup_kegiatan)} di ${esc(st.nama_perusahaan)}.
          </p>
          <p class="sk-indent">
            Demikian surat keterangan ini dibuat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
          </p>
        </div>

        <!-- Blok Tanda Tangan Kiri Bawah -->
        <div style="margin-top: 28px;">
          <p style="margin-bottom: 2px;">${esc(st.kota_surat)}, ${esc(tglSuratStr)}</p>
          <p style="margin-bottom: 2px;">Hormat kami,</p>
          <p style="margin-bottom: 6px;">${esc(st.nama_perusahaan)}</p>

          <div style="height: 68px; display: flex; align-items: center;">
            ${st.signature_data_url
              ? `<img src="${st.signature_data_url}" alt="Tanda Tangan" style="max-height: 64px; max-width: 190px; object-fit: contain;" />`
              : ``}
          </div>

          <p style="font-weight: 700; margin-bottom: 1px;">${esc(st.signer_nama)}</p>
          <p style="margin-bottom: 1px;">${esc(st.signer_jabatan_line1)}</p>
          <p style="margin-bottom: 0;">${esc(st.signer_jabatan_line2)}</p>
        </div>
      </div>
    `;
  }

  function renderModal() {
    ensurePrintStyle();
    let overlay = document.getElementById("sk-gen-modal");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "sk-gen-modal";
      overlay.className = "fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4";
      document.body.appendChild(overlay);
    }

    const st = currentState;
    const { db } = MagangStore.getAdminBundle();
    const isAdmin = modalMode === "admin";

    overlay.innerHTML = `
      <div class="bg-white rounded-2xl w-full ${isAdmin ? "max-w-7xl" : "max-w-4xl"} h-[94vh] flex flex-col overflow-hidden shadow-2xl border border-line">
        <!-- Modal Header -->
        <div class="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div class="min-w-0">
            <h3 class="font-headline text-sm sm:text-base font-bold text-ink truncate">
              ${isAdmin ? "Generator Surat Keterangan Lulus Magang" : "Surat Keterangan Selesai Magang"}
            </h3>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button type="button" onclick="SuratKeteranganGenerator.print()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">print</span>
              <span>Cetak / PDF</span>
            </button>
            ${isAdmin ? `
              <button type="button" onclick="SuratKeteranganGenerator.publishToArchive()" class="px-3 py-1.5 rounded-lg bg-tertiary hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-[16px]">verified</span>
                <span class="hidden sm:inline">Simpan &amp; Terbitkan</span>
                <span class="sm:hidden">Terbitkan</span>
              </button>
            ` : ""}
            <button type="button" onclick="SuratKeteranganGenerator.close()" class="p-1.5 rounded-lg text-ink-subtle hover:bg-slate-100 cursor-pointer">
              <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>
        </div>

        <!-- Modal Body: Split Form (Admin) + Live A4 Preview -->
        <div class="flex-1 overflow-hidden grid grid-cols-1 ${isAdmin ? "lg:grid-cols-12" : ""}">
          ${isAdmin ? `
            <div class="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-line overflow-y-auto p-4 space-y-3.5 text-xs bg-slate-50/70 max-h-[42vh] lg:max-h-none">
              <div>
                <label class="block font-bold text-ink mb-1">Pilih Peserta</label>
                <select onchange="SuratKeteranganGenerator.switchParticipant(this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold">
                  ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === st.magang_id ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
                </select>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                <div>
                  <label class="block font-bold text-ink mb-1">Nomor Surat</label>
                  <input value="${esc(st.nomor_surat)}" oninput="SuratKeteranganGenerator.updateField('nomor_surat', this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-xs font-semibold" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block font-bold text-ink mb-1">Kota Surat</label>
                    <input value="${esc(st.kota_surat)}" oninput="SuratKeteranganGenerator.updateField('kota_surat', this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-bold text-ink mb-1">Tanggal Surat</label>
                    <input type="date" value="${esc(st.tanggal_surat)}" oninput="SuratKeteranganGenerator.updateField('tanggal_surat', this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-xs" />
                  </div>
                </div>
              </div>

              <div class="pt-2 border-t border-line space-y-2">
                <p class="font-bold text-primary uppercase text-[10px]">Data Peserta di Surat</p>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Nama</label>
                    <input value="${esc(st.nama)}" oninput="SuratKeteranganGenerator.updateField('nama', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">NIM / NIS</label>
                    <input value="${esc(st.nim)}" oninput="SuratKeteranganGenerator.updateField('nim', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Universitas / Sekolah</label>
                    <input value="${esc(st.universitas)}" oninput="SuratKeteranganGenerator.updateField('universitas', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Fakultas</label>
                    <input value="${esc(st.fakultas)}" placeholder="Contoh: Teknik Sipil dan Perencanaan" oninput="SuratKeteranganGenerator.updateField('fakultas', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Program Studi</label>
                    <input value="${esc(st.prodi)}" oninput="SuratKeteranganGenerator.updateField('prodi', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Departemen</label>
                    <input value="${esc(st.departemen)}" oninput="SuratKeteranganGenerator.updateField('departemen', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Tanggal Mulai</label>
                    <input type="date" value="${esc(st.tanggal_mulai)}" oninput="SuratKeteranganGenerator.updateField('tanggal_mulai', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Tanggal Selesai</label>
                    <input type="date" value="${esc(st.tanggal_selesai)}" oninput="SuratKeteranganGenerator.updateField('tanggal_selesai', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Dalam Rangka</label>
                  <input value="${esc(st.keperluan_kegiatan)}" oninput="SuratKeteranganGenerator.updateField('keperluan_kegiatan', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                </div>
              </div>

              <div class="pt-2 border-t border-line space-y-2">
                <p class="font-bold text-primary uppercase text-[10px]">Pejabat Penandatangan</p>
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Nama Pejabat</label>
                  <input value="${esc(st.signer_nama)}" oninput="SuratKeteranganGenerator.updateSigner('signer_nama', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                </div>
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Jabatan (di Blok Atas)</label>
                  <input value="${esc(st.signer_jabatan_full)}" oninput="SuratKeteranganGenerator.updateSigner('signer_jabatan_full', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Jabatan Bawah 1</label>
                    <input value="${esc(st.signer_jabatan_line1)}" oninput="SuratKeteranganGenerator.updateSigner('signer_jabatan_line1', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                  <div>
                    <label class="block font-semibold text-ink mb-0.5">Jabatan Bawah 2</label>
                    <input value="${esc(st.signer_jabatan_line2)}" oninput="SuratKeteranganGenerator.updateSigner('signer_jabatan_line2', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs" />
                  </div>
                </div>
                <div>
                  <label class="block font-semibold text-ink mb-0.5">Alamat Perusahaan</label>
                  <textarea rows="2" oninput="SuratKeteranganGenerator.updateSigner('signer_alamat', this.value)" class="w-full px-2.5 py-1.5 rounded-lg border border-line bg-white text-xs resize-none">${esc(st.signer_alamat)}</textarea>
                </div>
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label class="font-semibold text-ink">Scan Tanda Tangan (Opsional)</label>
                    ${st.signature_data_url ? `<button type="button" onclick="SuratKeteranganGenerator.clearSignature()" class="text-[11px] font-bold text-red-600 hover:underline cursor-pointer">Hapus</button>` : ""}
                  </div>
                  <input type="file" accept="image/*" onchange="SuratKeteranganGenerator.uploadSignature(event)" class="w-full text-[11px] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-line file:bg-white file:text-xs file:font-semibold" />
                </div>
              </div>
            </div>
          ` : ""}

          <!-- Live Exact A4 Preview Pane -->
          <div class="${isAdmin ? "lg:col-span-8" : ""} overflow-y-auto bg-slate-200/80 p-3 sm:p-6">
            <div id="sk-preview-container">
              ${renderA4PaperHtml(st)}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function refreshPreviewOnly() {
    const wrap = document.getElementById("sk-preview-container");
    if (wrap && currentState) {
      wrap.innerHTML = renderA4PaperHtml(currentState);
    }
  }

  const SuratKeteranganGenerator = {
    open(magangId, options) {
      const opts = options || {};
      modalMode = opts.mode || "admin";
      onPublishedCallback = typeof opts.onPublished === "function" ? opts.onPublished : null;
      currentState = buildInitialState(magangId, opts.suratId || "");
      renderModal();
    },

    close() {
      const el = document.getElementById("sk-gen-modal");
      if (el) el.remove();
      document.body.classList.remove("sk-printing");
    },

    switchParticipant(magangId) {
      const keepSigner = loadSignerDefaults();
      currentState = Object.assign(buildInitialState(magangId, ""), keepSigner);
      renderModal();
    },

    updateField(key, val) {
      if (!currentState) return;
      currentState[key] = val;
      refreshPreviewOnly();
    },

    updateSigner(key, val) {
      if (!currentState) return;
      currentState[key] = val;
      saveSignerDefaults(currentState);
      refreshPreviewOnly();
    },

    uploadSignature(e) {
      const file = e.target.files?.[0];
      if (!file || !currentState) return;
      const reader = new FileReader();
      reader.onload = () => {
        currentState.signature_data_url = reader.result;
        saveSignerDefaults(currentState);
        renderModal();
      };
      reader.readAsDataURL(file);
    },

    clearSignature() {
      if (!currentState) return;
      currentState.signature_data_url = "";
      saveSignerDefaults(currentState);
      renderModal();
    },

    print() {
      document.body.classList.add("sk-printing");
      const cleanup = () => {
        document.body.classList.remove("sk-printing");
        window.removeEventListener("afterprint", cleanup);
      };
      window.addEventListener("afterprint", cleanup);
      window.print();
    },

    async publishToArchive() {
      if (!currentState || !currentState.magang_id) return;
      const res = await MagangStore.adminPublishSurat({
        surat_id: currentState.surat_id || "",
        magang_id: currentState.magang_id,
        jenis_surat: "Surat Keterangan Selesai",
        nomor_surat: currentState.nomor_surat,
        status_surat: "Terbit",
        tujuan_surat: currentState.universitas
          ? `Pimpinan ${currentState.universitas}`
          : currentState.nama,
        link_file_pdf: ""
      });
      if (res.success) {
        currentState.surat_id = res.surat_id || currentState.surat_id;
        if (onPublishedCallback) onPublishedCallback(res);
      }
    },

    openBulkWindow(magangIds, overrides) {
      const ids = Array.isArray(magangIds) ? magangIds.filter(Boolean) : [];
      if (!ids.length) return false;
      const opt = overrides || {};
      const logoAbsUrl = new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href;
      const { db } = MagangStore.getAdminBundle();
      const pagesHtml = ids.map((mid, idx) => {
        const st = Object.assign({}, buildInitialState(mid, null), opt);
        if (opt.nomor_prefix) {
          const seq = String((Number(opt.start_seq || 1)) + idx).padStart(3, "0");
          st.nomor_surat = opt.nomor_prefix.replace("{SEQ}", seq);
        } else {
          const dt = st.tanggal_surat ? new Date(st.tanggal_surat) : new Date();
          const mIdx = isNaN(dt.getTime()) ? new Date().getMonth() : dt.getMonth();
          const yr = isNaN(dt.getTime()) ? new Date().getFullYear() : dt.getFullYear();
          const nextNum = String(63 + db.surat_menyurat.length + idx).padStart(3, "0");
          st.nomor_surat = `${nextNum}/PBT/HR-LTR/${ROMAN_MONTHS[mIdx]}/${yr}`;
        }
        return `<div class="sk-bulk-page">${renderA4PaperHtml(st).replace(/src="\.\/assets\/Logo-MGR-Long-default\.png"/g, `src="${esc(logoAbsUrl)}"`).replace(/id="sk-a4-sheet"/g, "")}</div>`;
      }).join("");

      const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Bulk Surat Keterangan (${ids.length} Peserta)</title>
  <style>
    @page { size: A4 portrait; margin: 18mm 22mm; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #e2e8f0; font-family: "Times New Roman", Times, Georgia, serif; color: #111827; }
    .toolbar { position: sticky; top: 0; z-index: 20; background: #0f172a; color: #fff; padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 10px; font-family: Arial, sans-serif; font-size: 12px; }
    .toolbar button { background: #903f00; color: #fff; border: 0; border-radius: 8px; padding: 8px 16px; font-weight: 700; cursor: pointer; }
    .toolbar button.sec { background: #334155; }
    .sk-bulk-page { width: 210mm; min-height: 297mm; margin: 14px auto; background: #fff; padding: 18mm 22mm; box-shadow: 0 6px 24px rgba(15,23,42,.16); page-break-after: always; break-after: page; }
    .sk-bulk-page:last-of-type { page-break-after: auto; break-after: auto; }
    .sk-a4-paper { width: 100%; max-width: none; min-height: auto; padding: 0; border: 0 !important; box-shadow: none !important; font-family: "Times New Roman", Times, Georgia, serif; font-size: 11.5pt; line-height: 1.52; }
    .sk-a4-paper p { margin: 0 0 11px 0; }
    .sk-indent { text-indent: 38px; text-align: justify; }
    .sk-table { width: 100%; border-collapse: collapse; margin: 4px 0 14px 0; }
    .sk-table td { vertical-align: top; padding: 2px 0; }
    .sk-table td.sk-lbl { width: 155px; white-space: nowrap; }
    .sk-table td.sk-sep { width: 18px; text-align: center; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none !important; }
      .sk-bulk-page { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Bulk Surat Keterangan Selesai Magang</strong> — ${ids.length} Dokumen A4 Portrait</div>
    <div style="display:flex;gap:8px;">
      <button type="button" onclick="window.print()">Cetak Semua (${ids.length} Surat) / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>
  ${pagesHtml}
</body>
</html>`;

      const w = window.open("", "_blank");
      if (!w) {
        alert("Pop-up diblokir browser. Izinkan pop-up untuk mencetak Bulk Surat Keterangan.");
        return false;
      }
      w.document.open();
      w.document.write(html);
      w.document.close();
      return true;
    }
  };

  global.SuratKeteranganGenerator = SuratKeteranganGenerator;
})(window);
