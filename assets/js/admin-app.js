/**
 * ==============================================================================
 * PORTAL ADMIN (HR / L&D) — 5-STAGE WORKFLOW CONTROLLER
 * Mengimplementasikan seluruh alur kerja 2. Workflow Admin (HR):
 *   0. Dashboard Ringkasan (persis Calc_Data + Antrean Tindakan)
 *   1. Verifikasi Pendaftaran & Kuota (pendaftaran + ref_divisi)
 *   2. Penempatan & Master Data (peserta_magang + periodeMagang + penempatan_magang + surat_menyurat)
 *   3. Monitoring Berjalan, Mutasi & Perpanjangan (penempatan_magang + periodeMagang + jadwal_kegiatan)
 *   4. Rekonsiliasi & Pencairan Uang Saku (logbook Disetujui -> uangSaku -> surat_menyurat Kwitansi)
 *   5. Penutupan & Arsip (verifikasi penilaian -> periode Selesai -> terbit sertifikat/arsip PDF)
 * ==============================================================================
 */

let adminTab = "dashboard";
let adminData = null;
let filterSeleksi = "Semua";
let filterUangSaku = "Semua";
let filterUangSakuCompany = "Semua";
let filterUangSakuKategori = "Semua";
let filterSurat = "Semua";

const PAYMENT_PROGRESS_STAGES = [
  "Submit HR Admin",
  "HR Manager Approval",
  "Accounting/CC Approval",
  "Finance Staff Approval",
  "Finance SPV Approval",
  "Waiting For Payment",
  "Transfer",
  "Revised"
];

const PAYMENT_COMPANIES = ["GSM", "PETS", "PBT", "MMI"];
const PAYMENT_CATEGORIES = ["Uang Saku", "Pembayaran MCU", "MCU", "Training", "Lainnya"];

function getProgressOfUangSaku(u) {
  if (u?.progress_bayar) return u.progress_bayar;
  if (u?.status_bayar === "Dibayar") return "Transfer";
  if (u?.status_bayar === "Siap Bayar") return "Waiting For Payment";
  return "Submit HR Admin";
}

function progressSelectStyle(prog) {
  switch (prog) {
    case "Submit HR Admin":        return "bg-amber-50 text-amber-900 border-amber-200";
    case "HR Manager Approval":    return "bg-lime-50 text-lime-900 border-lime-200";
    case "Accounting/CC Approval": return "bg-sky-50 text-sky-900 border-sky-200";
    case "Finance Staff Approval": return "bg-teal-50 text-teal-900 border-teal-200";
    case "Finance SPV Approval":   return "bg-violet-50 text-violet-900 border-violet-200";
    case "Waiting For Payment":    return "bg-emerald-50 text-emerald-800 border-emerald-300";
    case "Transfer":               return "bg-blue-50 text-blue-800 border-blue-300";
    case "Revised":                return "bg-red-50 text-red-700 border-red-300";
    default:                       return "bg-slate-50 text-slate-700 border-slate-200";
  }
}

function suggestPaniPaymentNo(periodeBulan, existingList) {
  const ym = String(periodeBulan || MagangStore.todayISO().slice(0, 7)).split("-");
  const yy = (ym[0] || "2026").slice(-2);
  const mm = ym[1] || "12";
  const seq = String(7250 + ((existingList || []).length + 1));
  return `PANI/EXP/${yy}/${mm}/${seq}`;
}
let filterBiodataDept = "Semua";
let filterBiodataJenis = "Semua";
let filterBiodataComplete = "Semua";
let filterPermintaanStatus = "Semua";
let searchBiodata = "";
let searchQuery = "";
let simUangSaku = {
  magang_id: "",
  periode_bulan: "",
  tarif_per_hari: 50000,
  biaya_makan: 0,
  biaya_mcu: 0,
  potongan: 0,
  workWeekMode: "5",
  includePending: false,
  metode_bayar: "Transfer"
};

const ADMIN_NAV = [
  { id: "dashboard", num: null, label: "Ringkasan HR", short: "Ringkasan", icon: "analytics" },
  { id: "biodata", num: null, label: "Biodata Peserta", short: "Biodata", icon: "badge" },
  { id: "permintaan", num: null, label: "Permintaan User", short: "Permintaan", icon: "assignment_add" },
  { id: "verifikasi", num: 1, label: "1. Verifikasi & Kuota", short: "Verifikasi", icon: "fact_check" },
  { id: "penempatan", num: 2, label: "2. Penempatan & Master", short: "Penempatan", icon: "assignment_ind" },
  { id: "monitoring", num: 3, label: "3. Monitoring & Mutasi", short: "Monitoring", icon: "published_with_changes" },
  { id: "uangsaku", num: 4, label: "4. Uang Saku", short: "Uang Saku", icon: "payments" },
  { id: "penutupan", num: 5, label: "5. Penutupan & Arsip", short: "Penutupan", icon: "verified" }
];

// ==============================================================================
// HELPERS
// ==============================================================================

function esc(str) {
  return String(str === null || str === undefined ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatRupiah(num) {
  return "Rp " + Number(num || 0).toLocaleString("id-ID");
}

function formatDateID(iso) {
  if (!iso) return "-";
  const p = String(iso).split("-");
  if (p.length !== 3) return iso;
  const m = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  return `${parseInt(p[2], 10)} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
}

function isUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

function pill(status) {
  const s = String(status || "-");
  const l = s.toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (["diterima", "aktif", "disetujui", "dibayar", "terbit", "selesai", "buka"].includes(l)) {
    cls = "bg-teal-50 text-tertiary border-teal-200";
  } else if (["menunggu", "wawancara", "pending", "diproses", "siap bayar", "terjadwal", "mutasi"].includes(l)) {
    cls = "bg-amber-50 text-amber-800 border-amber-200";
  } else if (["ditolak", "revisi", "penuh"].includes(l)) {
    cls = "bg-red-50 text-red-700 border-red-200";
  }
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}">${esc(s)}</span>`;
}

let toastTmr = null;
function showAdminToast(message, type = "success") {
  const box = document.getElementById("admin-toast");
  const icon = document.getElementById("admin-toast-icon");
  const msg = document.getElementById("admin-toast-msg");
  const map = { success: ["check_circle", "text-emerald-400"], error: ["error", "text-red-400"], info: ["info", "text-amber-400"] };
  const [ic, cl] = map[type] || map.info;
  icon.textContent = ic;
  icon.className = `material-symbols-outlined text-[18px] ${cl}`;
  msg.textContent = message;
  box.classList.remove("opacity-0", "translate-y-3");
  clearTimeout(toastTmr);
  toastTmr = setTimeout(() => box.classList.add("opacity-0", "translate-y-3"), 3400);
}

function openAdminModal(sub, title, bodyHtml) {
  document.getElementById("admin-modal-sub").textContent = sub;
  document.getElementById("admin-modal-title").textContent = title;
  document.getElementById("admin-modal-body").innerHTML = bodyHtml;
  document.getElementById("admin-modal").classList.remove("hidden");
}

function closeAdminModal() {
  document.getElementById("admin-modal").classList.add("hidden");
}

function getPeserta(id) {
  return adminData.db.peserta_magang.find(p => p.magang_id === id) || null;
}

function getDivisi(id) {
  return adminData.db.ref_divisi.find(d => d.divisi_id === id) || null;
}

function getPembimbing(id) {
  return adminData.db.ref_pembimbing.find(p => p.pembimbing_id === id) || null;
}

function getActivePlacement(magangId) {
  const list = adminData.db.penempatan_magang.filter(p => p.magang_id === magangId);
  return list.find(p => p.status_penempatan === "Aktif") || list[list.length - 1] || null;
}

function getLogStats(magangId, periodeBulan) {
  const all = adminData.db.logbook.filter(l => l.magang_id === magangId);
  const inMonth = periodeBulan
    ? all.filter(l => String(l.tanggal || "").startsWith(String(periodeBulan).slice(0, 7)))
    : all;
  return {
    total: all.length,
    disetujuiAll: all.filter(l => l.status_verifikasi === "Disetujui").length,
    disetujuiMonth: inMonth.filter(l => l.status_verifikasi === "Disetujui").length,
    pending: all.filter(l => l.status_verifikasi === "Pending").length,
    revisi: all.filter(l => l.status_verifikasi === "Revisi").length
  };
}

function openParticipantPreview(magangId) {
  MagangStore.setSession(magangId, { source: "local" });
  window.open("./peserta.html", "_blank", "noopener");
}

// ==============================================================================
// INIT & SHELL
// ==============================================================================

function initAdmin() {
  document.getElementById("admin-sheet-link").href = MagangStore.SPREADSHEET_URL;
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  if (tab && ADMIN_NAV.some(n => n.id === tab)) adminTab = tab;
  reloadAdmin();

  if (MagangStore.getApiUrl()) {
    MagangStore.refreshAdminFromRemote().then(res => {
      if (res.synced) reloadAdmin();
      else if (res.authError) showAdminToast(res.message, "error");
    });
  }
}

function reloadAdmin() {
  adminData = MagangStore.getAdminBundle();
  renderAdminShell();
  renderAdminView();
}

function goAdminTab(tabId) {
  adminTab = tabId;
  const url = new URL(window.location);
  url.searchParams.set("tab", tabId);
  window.history.replaceState({}, "", url);
  reloadAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function syncAdminRemote() {
  if (!MagangStore.getApiUrl()) {
    openAdminApiConfig();
    return;
  }
  showAdminToast("Menyinkronkan seluruh 12 sheet dari Google Spreadsheet...", "info");
  const res = await MagangStore.refreshAdminFromRemote();
  if (res.synced) {
    reloadAdmin();
    showAdminToast("Seluruh data HR berhasil disinkronkan!", "success");
  } else {
    showAdminToast(res.message || "Gagal menghubungi Apps Script. Menggunakan cache lokal.", "error");
  }
}

function openAdminApiConfig() {
  const current = MagangStore.getApiUrl();
  const val = prompt("Masukkan URL Web App Google Apps Script (GOOGLE_APPS_SCRIPT.js).\nKosongkan untuk mode demo lokal:", current);
  if (val !== null) {
    MagangStore.setApiUrl(val.trim());
    reloadAdmin();
    showAdminToast(val.trim() ? "URL Apps Script disimpan!" : "Kembali ke mode demo lokal.", "success");
  }
}

function renderAdminShell() {
  const m = adminData.metrics;
  const hasApi = Boolean(MagangStore.getApiUrl());
  document.getElementById("admin-api-badge").textContent = hasApi ? "Sheet Online" : "Mode Demo";
  document.getElementById("admin-sync-label").textContent = hasApi ? "Sinkronkan Sheet" : "Hubungkan Sheet";
  document.getElementById("admin-sync-dot").className = `w-2 h-2 rounded-full ${hasApi ? "bg-emerald-400" : "bg-amber-400"}`;

  const navObj = ADMIN_NAV.find(n => n.id === adminTab) || ADMIN_NAV[0];
  document.getElementById("admin-breadcrumb").textContent = navObj.num ? `Admin HR • Tahap ${navObj.num}/5` : "Admin HR & L&D";
  document.getElementById("admin-page-title").textContent = navObj.label.replace(/^\d+\.\s*/, "");

  const badges = {
    permintaan: m.pendingPermintaan || 0,
    verifikasi: m.pendingSeleksi,
    uangsaku: adminData.db.uangSaku.filter(u => u.status_bayar === "Siap Bayar").length,
    penutupan: m.pendingSurat
  };

  document.getElementById("admin-desktop-nav").innerHTML = ADMIN_NAV.map(n => {
    const active = n.id === adminTab;
    const count = badges[n.id] || 0;
    return `
      <button type="button" onclick="goAdminTab('${n.id}')" class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${active ? "bg-primary-container text-white font-bold shadow-xs" : "text-slate-300 hover:bg-slate-800/80 hover:text-white"}">
        <span class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[19px] shrink-0">${n.icon}</span>
          <span class="truncate">${n.label}</span>
        </span>
        ${count > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-white text-primary" : "bg-amber-500 text-slate-950"}">${count}</span>` : ""}
      </button>
    `;
  }).join("");

  document.getElementById("admin-mobile-nav").innerHTML = ADMIN_NAV.map(n => {
    const active = n.id === adminTab;
    const count = badges[n.id] || 0;
    return `
      <button type="button" onclick="goAdminTab('${n.id}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${active ? "bg-slate-900 text-white" : "bg-white border border-line text-ink-muted"}">
        <span>${n.num ? `${n.num}. ${n.short}` : n.short}</span>
        ${count > 0 ? `<span class="px-1.5 rounded-full bg-amber-500 text-slate-950 text-[10px]">${count}</span>` : ""}
      </button>
    `;
  }).join("");
}

function renderAdminView() {
  const el = document.getElementById("admin-view");
  switch (adminTab) {
    case "biodata": el.innerHTML = viewBiodataAdmin(); break;
    case "permintaan": el.innerHTML = viewPermintaanAdmin(); break;
    case "verifikasi": el.innerHTML = viewVerifikasi(); break;
    case "penempatan": el.innerHTML = viewPenempatan(); break;
    case "monitoring": el.innerHTML = viewMonitoring(); break;
    case "uangsaku": el.innerHTML = viewUangSakuAdmin(); break;
    case "penutupan": el.innerHTML = viewPenutupanAdmin(); break;
    default: el.innerHTML = viewDashboard(); break;
  }
}

// ==============================================================================
// VIEW BIODATA: KELOLA DATA BIODATA ANAK MAGANG (18 KOLOM peserta_magang)
// ==============================================================================

function calcBiodataPct(p) {
  const fields = [
    p.nama_lengkap, p.nim_nis, p.no_wa, p.email, p["Doh/Mulai"], p.Asal,
    p.AlamatLengkap, p.asal_instansi, p.prodi, p["LokasiUniversitas/Sekolah"],
    p.picSekolah, p.JenisMagang, p.Departemen, p.no_rekening
  ];
  const filled = fields.filter(v => String(v || "").trim().length > 0).length;
  return Math.round((filled / fields.length) * 100);
}

function normalizeWaAdmin(no) {
  const d = String(no || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}

function getLatestPeriodeObj(db, p) {
  const prd = (db.periodeMagang || [])
    .filter(x => x.magang_id === p.magang_id)
    .sort((a, b) => String(b.periode_mulai || "").localeCompare(String(a.periode_mulai || "")))[0] || null;
  const pnm = (db.penempatan_magang || [])
    .filter(x => x.magang_id === p.magang_id)
    .sort((a, b) => String(b.tanggal_mulai || "").localeCompare(String(a.tanggal_mulai || "")))[0] || null;
  const dft = (db.pendaftaran || []).find(x => x.magang_id === p.magang_id) || null;
  const sortStart = prd?.periode_mulai || pnm?.tanggal_mulai || p["Doh/Mulai"] || dft?.tanggal_daftar || "";
  const sortEnd = prd?.periode_selesai || pnm?.tanggal_selesai || "";
  return { prd, pnm, sortStart, sortEnd };
}

function viewBiodataAdmin() {
  const { db } = adminData;
  const depts = [...new Set([
    ...db.ref_divisi.map(d => d.nama_divisi),
    ...db.peserta_magang.map(p => p.Departemen).filter(Boolean)
  ])];
  const jenisList = [...new Set([
    "Magang Reguler / KP",
    "PKL / Magang Industri",
    "Penelitian / Tugas Akhir",
    "MSIB / Kampus Merdeka",
    ...db.peserta_magang.map(p => String(p.JenisMagang || "").trim()).filter(Boolean)
  ])];

  const q = searchBiodata.trim().toLowerCase();
  const rows = db.peserta_magang.filter(p => {
    const pct = calcBiodataPct(p);
    const jenisVal = String(p.JenisMagang || "").trim();
    const okDept = filterBiodataDept === "Semua" || (p.Departemen || "") === filterBiodataDept;
    const okJenis = filterBiodataJenis === "Semua"
      || (filterBiodataJenis === "Belum Diisi" ? !jenisVal : jenisVal === filterBiodataJenis);
    const okComp = filterBiodataComplete === "Semua"
      || (filterBiodataComplete === "Lengkap" && pct >= 90)
      || (filterBiodataComplete === "Belum Lengkap" && pct < 90);
    const okQ = !q ||
      String(p.magang_id).toLowerCase().includes(q) ||
      String(p.nama_lengkap).toLowerCase().includes(q) ||
      String(p.nim_nis).toLowerCase().includes(q) ||
      String(p.asal_instansi).toLowerCase().includes(q) ||
      String(p.prodi).toLowerCase().includes(q) ||
      String(p.JenisMagang || "").toLowerCase().includes(q) ||
      String(p.no_wa).toLowerCase().includes(q) ||
      String(p.email).toLowerCase().includes(q);
    return okDept && okJenis && okComp && okQ;
  }).sort((a, b) => {
    const pa = getLatestPeriodeObj(db, a);
    const pb = getLatestPeriodeObj(db, b);
    const cmpStart = String(pb.sortStart || "").localeCompare(String(pa.sortStart || ""));
    if (cmpStart !== 0) return cmpStart;
    const cmpEnd = String(pb.sortEnd || "").localeCompare(String(pa.sortEnd || ""));
    if (cmpEnd !== 0) return cmpEnd;
    return String(b.magang_id || "").localeCompare(String(a.magang_id || ""));
  });

  const lengkapCount = db.peserta_magang.filter(p => calcBiodataPct(p) >= 90).length;
  const belumCount = db.peserta_magang.length - lengkapCount;

  return `
    <!-- Ringkasan Biodata -->
    <section class="grid grid-cols-3 gap-3">
      <div class="bg-white rounded-2xl border border-line p-3.5 sm:p-4">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Total Peserta</p>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums mt-0.5">${db.peserta_magang.length}</p>
      </div>
      <div class="bg-white rounded-2xl border border-line p-3.5 sm:p-4">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Biodata Lengkap</p>
        <p class="font-headline text-2xl font-bold text-tertiary tabular-nums mt-0.5">${lengkapCount}</p>
      </div>
      <div class="bg-white rounded-2xl border border-line p-3.5 sm:p-4">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Belum Lengkap</p>
        <p class="font-headline text-2xl font-bold ${belumCount ? "text-amber-700" : "text-ink"} tabular-nums mt-0.5">${belumCount}</p>
      </div>
    </section>

    <!-- Toolbar & Data -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Data Biodata Anak Magang (${rows.length})</h2>
        <div class="flex items-center gap-2">
          <button type="button" onclick="exportBiodataCSV()" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[16px] text-tertiary">download</span>
            CSV
          </button>
          <button type="button" onclick="openBiodataModal(null)" class="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[17px]">person_add</span>
            + Tambah Biodata
          </button>
        </div>
      </div>

      <!-- Filter & Search -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
        <div class="relative lg:col-span-3">
          <span class="material-symbols-outlined text-ink-subtle text-[18px] absolute left-3 top-1/2 -translate-y-1/2">search</span>
          <input id="biodata-search-input" type="text" value="${esc(searchBiodata)}" oninput="setBiodataSearch(this.value)" placeholder="Cari nama, ID, NIM, kampus..." class="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-slate-50/70 focus:bg-white focus:border-primary outline-none text-xs sm:text-sm" />
        </div>
        <select onchange="setBiodataDept(this.value)" class="lg:col-span-3 px-3 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterBiodataDept === "Semua" ? "selected" : ""}>Semua Departemen</option>
          ${depts.map(d => `<option value="${esc(d)}" ${filterBiodataDept === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
        </select>
        <select onchange="setBiodataJenis(this.value)" class="lg:col-span-3 px-3 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterBiodataJenis === "Semua" ? "selected" : ""}>Semua Jenis Magang</option>
          ${jenisList.map(j => `<option value="${esc(j)}" ${filterBiodataJenis === j ? "selected" : ""}>${esc(j)}</option>`).join("")}
          <option value="Belum Diisi" ${filterBiodataJenis === "Belum Diisi" ? "selected" : ""}>Belum Diisi</option>
        </select>
        <select onchange="setBiodataComplete(this.value)" class="lg:col-span-3 px-3 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterBiodataComplete === "Semua" ? "selected" : ""}>Semua Kelengkapan</option>
          <option value="Lengkap" ${filterBiodataComplete === "Lengkap" ? "selected" : ""}>Lengkap (≥90%)</option>
          <option value="Belum Lengkap" ${filterBiodataComplete === "Belum Lengkap" ? "selected" : ""}>Belum Lengkap</option>
        </select>
      </div>

      ${rows.length ? `
        ${AdminBulk.renderBar("biodata", rows.map(p => p.magang_id), [
          { label: "Bulk Edit / Update", icon: "edit_square", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openBiodataEditModal()" },
          { label: "CSV Terpilih", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadBiodataCSV()" },
          { label: "Rekap PDF", icon: "picture_as_pdf", cls: "bg-teal-600 hover:bg-teal-500 text-white", onclick: "AdminBulk.downloadBiodataPDF()" },
          { label: "Hapus", icon: "delete", cls: "bg-red-600 hover:bg-red-500 text-white", onclick: "AdminBulk.deleteBiodataBulk()" }
        ])}

        <!-- Mobile Stacked Cards -->
        <div class="lg:hidden space-y-2.5">
          ${rows.map(p => {
            const pct = calcBiodataPct(p);
            const wa = normalizeWaAdmin(p.no_wa);
            const sel = AdminBulk.isSelected("biodata", p.magang_id);
            const perInfo = getLatestPeriodeObj(db, p);
            const periodeLabel = perInfo.sortStart
              ? (perInfo.sortEnd ? `${formatDateID(perInfo.sortStart)} – ${formatDateID(perInfo.sortEnd)}` : formatDateID(perInfo.sortStart))
              : "-";
            return `
              <div class="p-3.5 rounded-xl border ${sel ? "border-primary bg-amber-50/40 ring-1 ring-primary/30" : "border-line bg-slate-50/60"} space-y-2 text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-start gap-2.5 min-w-0">
                    <div class="pt-0.5">${AdminBulk.checkboxHtml("biodata", p.magang_id)}</div>
                    <div class="min-w-0">
                      <p class="font-bold text-ink truncate">${esc(p.nama_lengkap)}</p>
                      <p class="text-[11px] text-primary font-semibold tabular-nums">${esc(p.magang_id)} • NIM ${esc(p.nim_nis || "-")}</p>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${pct >= 90 ? "bg-teal-50 text-tertiary border border-teal-200" : "bg-amber-50 text-amber-800 border border-amber-200"}">${pct}%</span>
                </div>
                <div class="text-[11px] text-ink-muted space-y-0.5">
                  <p>${esc(p.asal_instansi || "Instansi kosong")} ${p.prodi ? "• " + esc(p.prodi) : ""}</p>
                  <p>${esc(p.Departemen || "Belum ada dept.")}${p.JenisMagang ? " • " + esc(p.JenisMagang) : ""} • Periode: ${periodeLabel}</p>
                  <p class="truncate">Rek: <b>${esc(p.no_rekening || "Belum diisi")}</b></p>
                </div>
                <div class="flex items-center gap-2 pt-1">
                  <button type="button" onclick="openBiodataModal('${esc(p.magang_id)}')" class="flex-1 py-1.5 rounded-lg bg-primary text-white font-bold text-xs cursor-pointer">Edit Biodata</button>
                  ${wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs">WA</a>` : ""}
                  <button type="button" onclick="handleDeleteBiodata('${esc(p.magang_id)}')" class="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 font-bold text-xs cursor-pointer" title="Hapus">
                    <span class="material-symbols-outlined text-[15px] block">delete</span>
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <!-- Desktop Table -->
        <div class="hidden lg:block overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-line bg-slate-50 text-ink-subtle">
                <th class="p-3 w-10 text-center">${AdminBulk.headerCheckboxHtml("biodata", rows.map(p => p.magang_id))}</th>
                <th class="p-3 font-bold">ID &amp; Identitas</th>
                <th class="p-3 font-bold">Kontak &amp; Asal</th>
                <th class="p-3 font-bold">Instansi &amp; Prodi</th>
                <th class="p-3 font-bold">Departemen &amp; Periode Terbaru</th>
                <th class="p-3 font-bold">Rekening &amp; Kelengkapan</th>
                <th class="p-3 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${rows.map(p => {
                const pct = calcBiodataPct(p);
                const wa = normalizeWaAdmin(p.no_wa);
                const sel = AdminBulk.isSelected("biodata", p.magang_id);
                const perInfo = getLatestPeriodeObj(db, p);
                const periodeLabel = perInfo.sortStart
                  ? (perInfo.sortEnd ? `${formatDateID(perInfo.sortStart)} – ${formatDateID(perInfo.sortEnd)}` : formatDateID(perInfo.sortStart))
                  : "-";
                return `
                  <tr class="${sel ? "bg-amber-50/60" : "hover:bg-slate-50/70"}">
                    <td class="p-3 text-center">${AdminBulk.checkboxHtml("biodata", p.magang_id)}</td>
                    <td class="p-3">
                      <p class="font-bold text-primary tabular-nums">${esc(p.magang_id)}</p>
                      <p class="font-bold text-ink">${esc(p.nama_lengkap)}</p>
                      <p class="text-[11px] text-ink-subtle">NIM/NIS: ${esc(p.nim_nis || "-")}</p>
                    </td>
                    <td class="p-3">
                      <p class="font-semibold text-ink">${wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener" class="text-emerald-700 hover:underline">${esc(p.no_wa)}</a>` : "-"}</p>
                      <p class="text-[11px] text-ink-subtle truncate max-w-[170px]">${esc(p.email || "-")}</p>
                      <p class="text-[11px] text-ink-subtle">${esc(p.Asal || "-")}</p>
                    </td>
                    <td class="p-3">
                      <p class="font-semibold text-ink">${esc(p.asal_instansi || "-")}</p>
                      <p class="text-[11px] text-ink-muted">${esc(p.prodi || "-")}</p>
                      <p class="text-[11px] text-ink-subtle truncate max-w-[170px]">PIC: ${esc(p.picSekolah || "-")}</p>
                    </td>
                    <td class="p-3">
                      <p class="font-semibold text-ink">${esc(p.Departemen || "-")}</p>
                      <p class="text-[11px] text-ink-subtle">${esc(p.Section || "-")} • ${esc(p.JenisMagang || "-")}</p>
                      <p class="text-[11px] font-semibold text-primary">${periodeLabel}</p>
                    </td>
                    <td class="p-3">
                      <p class="text-[11px] font-semibold text-ink truncate max-w-[170px]" title="${esc(p.no_rekening || "")}">${esc(p.no_rekening || "Belum diisi")}</p>
                      <div class="flex items-center gap-2 mt-1.5">
                        <div class="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div class="h-full rounded-full ${pct >= 90 ? "bg-tertiary" : "bg-amber-500"}" style="width:${pct}%"></div>
                        </div>
                        <span class="text-[11px] font-bold tabular-nums ${pct >= 90 ? "text-tertiary" : "text-amber-700"}">${pct}%</span>
                      </div>
                    </td>
                    <td class="p-3 text-right">
                      <div class="flex items-center justify-end gap-1.5">
                        <button type="button" onclick="openBiodataModal('${esc(p.magang_id)}')" class="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-white font-bold text-[11px] cursor-pointer">Edit</button>
                        <button type="button" onclick="openParticipantPreview('${esc(p.magang_id)}')" title="Buka Portal Peserta" class="p-1.5 rounded-lg border border-line hover:bg-slate-100 text-ink-muted cursor-pointer">
                          <span class="material-symbols-outlined text-[15px] block">visibility</span>
                        </button>
                        <button type="button" onclick="handleDeleteBiodata('${esc(p.magang_id)}')" title="Hapus Biodata" class="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer">
                          <span class="material-symbols-outlined text-[15px] block">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      ` : `<div class="p-6 text-center text-xs text-ink-subtle bg-slate-50 rounded-xl border border-dashed border-line">Tidak ada data biodata sesuai filter.</div>`}
    </section>
  `;
}

// ==============================================================================
// VIEW 0: RINGKASAN HR (PERSIS CALC_DATA + ANTREAN TINDAKAN)
// ==============================================================================

function viewDashboard() {
  const { db, metrics: m } = adminData;
  const siapBayarCount = (m.uangSakuSiapBayarCount !== undefined)
    ? m.uangSakuSiapBayarCount
    : db.uangSaku.filter(u => u.status_bayar === "Siap Bayar" || u.progress_bayar === "Waiting For Payment").length;

  return `
    <!-- Branded HR Executive Banner -->
    <section class="bg-gradient-to-r from-white via-amber-50/40 to-teal-50/50 rounded-2xl border border-line px-4 sm:px-5 py-3.5 shadow-xs flex items-center justify-between gap-4 overflow-hidden">
      <div class="space-y-0.5 min-w-0">
        <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" class="h-6 w-auto object-contain mb-1" />
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Dashboard HR &amp; L&amp;D</h2>
      </div>
      <div class="hidden md:flex items-end -space-x-3 -my-4 shrink-0 select-none pointer-events-none">
        <img src="./assets/ambassador-1.webp" alt="Duta Merdeka Gold" class="h-22 h-20 w-auto object-contain object-bottom drop-shadow-sm relative z-10" />
        <img src="./assets/ambassador-2.webp" alt="Duta K3 Merdeka Gold" class="h-18 h-16 w-auto object-contain object-bottom drop-shadow-sm" />
      </div>
    </section>

    <!-- Top Calc_Data KPI Row -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div class="bg-white rounded-2xl border border-line p-4 shadow-xs">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Total Peserta</span>
          <span class="material-symbols-outlined text-[19px] text-primary">groups</span>
        </div>
        <p class="font-headline text-3xl font-bold text-ink tabular-nums">${m.totalPeserta}</p>
        <p class="text-[11px] text-ink-subtle mt-1">Aktif: <b>${m.pesertaAktif}</b> • Selesai: <b>${m.pesertaSelesai}</b> • Draft: <b>${m.pesertaDraft}</b></p>
      </div>

      <div class="bg-white rounded-2xl border border-line p-4 shadow-xs">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Peserta Aktif</span>
          <span class="material-symbols-outlined text-[19px] text-tertiary">how_to_reg</span>
        </div>
        <p class="font-headline text-3xl font-bold text-tertiary tabular-nums">${m.pesertaAktif}</p>
        <p class="text-[11px] text-ink-subtle mt-1">Mengacu <code>periodeMagang</code> = Aktif</p>
      </div>

      <div class="bg-white rounded-2xl border border-line p-4 shadow-xs">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Uang Saku Dicairkan</span>
          <span class="material-symbols-outlined text-[19px] text-secondary">payments</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums truncate">${formatRupiah(m.totalUangSakuDibayar)}</p>
        <p class="text-[11px] text-ink-subtle mt-1">Siap Bayar: <b>${formatRupiah(m.totalUangSakuSiapBayar)}</b> (${siapBayarCount})</p>
      </div>

      <div class="bg-white rounded-2xl border border-line p-4 shadow-xs">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Rata-rata Nilai Akhir</span>
          <span class="material-symbols-outlined text-[19px] text-primary">workspace_premium</span>
        </div>
        <p class="font-headline text-3xl font-bold text-ink tabular-nums">${m.rataNilaiAkhir || "-"}</p>
        <p class="text-[11px] text-ink-subtle mt-1">${db.penilaian.length} peserta sudah dinilai mentor</p>
      </div>
    </section>

    <!-- Action Queue & Quota Matrix -->
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Antrean Prioritas HR -->
      <div class="lg:col-span-5 bg-white rounded-2xl border border-line p-5 shadow-xs space-y-3.5">
        <h2 class="font-headline text-base font-bold text-ink flex items-center gap-2">
          <span class="material-symbols-outlined text-[20px] text-primary">notifications_active</span>
          Antrean Tindakan HR
        </h2>

        <div class="space-y-2.5">
          <button type="button" onclick="goAdminTab('verifikasi')" class="w-full text-left p-3.5 rounded-xl border border-line hover:border-primary bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p class="text-xs font-bold text-ink">Verifikasi Pendaftaran Baru</p>
              <p class="text-[11px] text-ink-subtle">Cek berkas &amp; kuota divisi pada <code>pendaftaran</code></p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${m.pendingSeleksi ? "bg-amber-100 text-amber-900" : "bg-slate-200 text-slate-600"}">${m.pendingSeleksi}</span>
          </button>

          <button type="button" onclick="goAdminTab('uangsaku')" class="w-full text-left p-3.5 rounded-xl border border-line hover:border-primary bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p class="text-xs font-bold text-ink">Rekonsiliasi &amp; Pencairan Uang Saku</p>
              <p class="text-[11px] text-ink-subtle">Periode berstatus Draft / Siap Bayar di <code>uangSaku</code></p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${siapBayarCount ? "bg-amber-100 text-amber-900" : "bg-slate-200 text-slate-600"}">${siapBayarCount} Siap</span>
          </button>

          <button type="button" onclick="goAdminTab('penutupan')" class="w-full text-left p-3.5 rounded-xl border border-line hover:border-primary bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p class="text-xs font-bold text-ink">Permintaan Surat &amp; Sertifikat</p>
              <p class="text-[11px] text-ink-subtle">Surat berstatus Diproses / siap diterbitkan</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${m.pendingSurat ? "bg-red-100 text-red-800" : "bg-slate-200 text-slate-600"}">${m.pendingSurat}</span>
          </button>

          <button type="button" onclick="goAdminTab('penutupan')" class="w-full text-left p-3.5 rounded-xl border border-line hover:border-primary bg-slate-50/70 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <p class="text-xs font-bold text-ink">Peserta Aktif Sudah Ada Penilaian</p>
              <p class="text-[11px] text-ink-subtle">Siap diverifikasi untuk penutupan &amp; sertifikat</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-50 text-tertiary border border-teal-200">${m.readyToClose}</span>
          </button>
        </div>
      </div>

      <!-- Kuota Divisi Live (ref_divisi) -->
      <div class="lg:col-span-7 bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-headline text-base font-bold text-ink">Kuota Divisi</h2>
          <button type="button" onclick="openDivisionModal(null)" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[15px]">add</span> Divisi
          </button>
        </div>

        <div class="space-y-3">
          ${db.ref_divisi.map(d => {
            const pct = Math.min(100, Math.round((Number(d.kuota_terpakai) / Math.max(1, Number(d.kuota_maks))) * 100));
            const full = d.status_buka === "Penuh";
            return `
              <div class="p-3.5 rounded-xl border border-line bg-slate-50/60">
                <div class="flex items-center justify-between gap-2">
                  <div>
                    <p class="text-xs font-bold text-ink">${esc(d.divisi_id)} — ${esc(d.nama_divisi)}</p>
                    <p class="text-[11px] text-ink-subtle">${esc(d.unit_kerja)} • ${esc(d.lokasi)}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-bold tabular-nums text-ink">${d.kuota_terpakai} / ${d.kuota_maks}</span>
                    ${pill(d.status_buka)}
                    <button type="button" onclick="openDivisionModal('${esc(d.divisi_id)}')" class="p-1 rounded hover:bg-slate-200 text-ink-subtle cursor-pointer" title="Ubah kuota">
                      <span class="material-symbols-outlined text-[16px]">edit</span>
                    </button>
                  </div>
                </div>
                <div class="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-2">
                  <div class="h-full rounded-full ${full ? "bg-red-500" : "bg-primary"}" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    </section>

    ${typeof AdminLaporan !== "undefined" ? AdminLaporan.renderDashboardSections(db) : ""}

    <!-- 5-Stage HR Quick Workflow Map -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-3">
      <h3 class="font-headline text-sm font-bold text-ink">Alur Kerja Operasional Admin HR (5 Tahap)</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        ${ADMIN_NAV.filter(n => n.num).map(n => `
          <button type="button" onclick="goAdminTab('${n.id}')" class="text-left p-3.5 rounded-xl border border-line hover:border-primary hover:bg-primary-light/30 transition-all cursor-pointer">
            <span class="w-7 h-7 rounded-lg bg-slate-900 text-amber-400 text-xs font-bold flex items-center justify-center mb-2">${n.num}</span>
            <p class="text-xs font-bold text-ink">${n.label.replace(/^\d+\.\s*/, "")}</p>
          </button>
        `).join("")}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 1: VERIFIKASI PENDAFTARAN & KUOTA
// ==============================================================================

function viewVerifikasi() {
  const { db } = adminData;
  const rows = db.pendaftaran.filter(d => filterSeleksi === "Semua" || d.status_seleksi === filterSeleksi);

  return `
    <!-- Kuota Ringkas -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-base font-bold text-ink">Kuota Divisi</h2>
        <button type="button" onclick="openDivisionModal(null)" class="px-3 py-1.5 rounded-lg border border-line hover:bg-slate-50 text-xs font-bold text-ink cursor-pointer">
          + Kuota Divisi
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        ${db.ref_divisi.map(d => `
          <div class="p-3 rounded-xl border ${d.status_buka === "Penuh" ? "border-red-200 bg-red-50/40" : "border-line bg-slate-50"} flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-xs font-bold text-ink truncate">${esc(d.nama_divisi)}</p>
              <p class="text-[11px] text-ink-subtle tabular-nums">Terpakai ${d.kuota_terpakai} / ${d.kuota_maks}</p>
            </div>
            ${pill(d.status_buka)}
          </div>
        `).join("")}
      </div>
    </section>

    <!-- Daftar Pendaftaran -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 class="font-headline text-base font-bold text-ink">Verifikasi Pendaftar (${rows.length})</h3>
        <div class="flex flex-wrap gap-1.5">
          ${["Semua", "Draft", "Menunggu", "Wawancara", "Diterima", "Ditolak"].map(st => `
            <button type="button" onclick="setFilterSeleksi('${st}')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${filterSeleksi === st ? "bg-primary text-white" : "bg-slate-100 text-ink-muted hover:text-ink"}">${st}</button>
          `).join("")}
        </div>
      </div>

      ${AdminBulk.renderBar("verifikasi", rows.map(d => d.daftar_id), [
        { label: "Bulk Update Status", icon: "fact_check", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openSeleksiModal()" },
        { label: "CSV Terpilih", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadSeleksiCSV()" }
      ])}

      <div class="space-y-3">
        ${rows.length ? rows.map(d => {
          const p = getPeserta(d.magang_id);
          const div = getDivisi(d.divisi_id);
          const divFull = div && div.status_buka === "Penuh";
          const docsOk = isUrl(d.link_cv) && isUrl(d.link_proposal) && isUrl(d.link_surat_kampus);
          const sel = AdminBulk.isSelected("verifikasi", d.daftar_id);
          return `
            <div class="p-4 rounded-xl border ${sel ? "border-primary bg-amber-50/40 ring-1 ring-primary/30" : "border-line bg-slate-50/50"} space-y-3">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0">
                  <div class="pt-0.5">${AdminBulk.checkboxHtml("verifikasi", d.daftar_id)}</div>
                  <div class="space-y-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-xs font-bold text-primary tabular-nums">${esc(d.daftar_id)}</span>
                      <span class="text-xs font-bold text-ink tabular-nums">${esc(d.magang_id)}</span>
                      ${pill(d.status_seleksi)}
                      ${docsOk ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">3/3 Berkas Lengkap</span>` : `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800">Berkas Belum Lengkap</span>`}
                    </div>
                    <h4 class="text-sm font-bold text-ink">${esc(p?.nama_lengkap || d.magang_id)} <span class="font-normal text-ink-subtle">• ${esc(p?.asal_instansi || "Instansi belum diisi")} (${esc(p?.prodi || "-")})</span></h4>
                    <p class="text-xs text-ink-muted">
                      Tgl Daftar: <b>${formatDateID(d.tanggal_daftar)}</b> • Divisi Tujuan: <b>${esc(div?.nama_divisi || d.divisi_id)}</b>
                      ${div ? `<span class="${divFull ? "text-red-600 font-bold" : "text-tertiary font-semibold"}">(Kuota ${div.kuota_terpakai}/${div.kuota_maks} • ${div.status_buka})</span>` : ""}
                    </p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button type="button" onclick="openSeleksiModal('${esc(d.daftar_id)}')" class="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px]">rate_review</span>
                    Verifikasi / Ubah Status
                  </button>
                  ${d.status_seleksi === "Diterima" ? `
                    <button type="button" onclick="openMasterPlacementModal('${esc(d.magang_id)}')" class="px-3 py-2 rounded-xl bg-tertiary hover:opacity-95 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <span class="material-symbols-outlined text-[16px]">assignment_ind</span>
                      Atur Penempatan
                    </button>
                  ` : ""}
                </div>
              </div>

              <!-- Tautan Berkas -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  ${[
                    ["CV", d.link_cv],
                    ["Proposal", d.link_proposal],
                    ["Surat Pengantar", d.link_surat_kampus]
                  ].map(([lbl, url]) => isUrl(url)
                    ? `<a href="${esc(url)}" target="_blank" rel="noopener" class="px-2.5 py-1 rounded-lg bg-white border border-line hover:border-primary text-primary font-bold inline-flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">open_in_new</span> ${lbl}</a>`
                    : `<span class="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 font-semibold">${lbl}: Kosong</span>`
                  ).join("")}
                </div>
                <p class="text-ink-subtle italic">Catatan Admin: <b class="text-ink not-italic">${esc(d.catatan_admin || "-")}</b></p>
              </div>
            </div>
          `;
        }).join("") : `<p class="p-6 text-center text-xs text-ink-subtle bg-slate-50 rounded-xl border border-dashed border-line">Tidak ada pendaftar pada status "${esc(filterSeleksi)}".</p>`}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 2: PENEMPATAN & MASTER DATA
// ==============================================================================

function viewPenempatan() {
  const { db } = adminData;
  const q = searchQuery.toLowerCase();
  const list = db.peserta_magang.filter(p =>
    !q ||
    String(p.magang_id).toLowerCase().includes(q) ||
    String(p.nama_lengkap).toLowerCase().includes(q) ||
    String(p.Departemen).toLowerCase().includes(q) ||
    String(p.asal_instansi).toLowerCase().includes(q)
  );

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Master Peserta &amp; Penempatan (${list.length})</h2>
        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input type="text" value="${esc(searchQuery)}" oninput="setAdminSearch(this.value)" placeholder="Cari ID, nama, instansi..." class="px-3 py-2 rounded-xl border border-line text-xs w-full sm:w-52 outline-none focus:border-primary" />
          <button type="button" onclick="openKontrakMagangModal(null)" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
            <span class="material-symbols-outlined text-[16px]">contract_edit</span>
            Kontrak Magang
          </button>
          <button type="button" onclick="openMasterPlacementModal(null)" class="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
            <span class="material-symbols-outlined text-[17px]">person_add</span>
            Peserta Baru
          </button>
        </div>
      </div>

      ${AdminBulk.renderBar("penempatan", list.map(p => p.magang_id), [
        { label: "Bulk Update Penempatan", icon: "assignment_ind", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openPlacementModal()" },
        { label: "Kontrak (PDF)", icon: "contract_edit", cls: "bg-teal-600 hover:bg-teal-500 text-white", onclick: "AdminBulk.openBulkKontrakModal()" },
        { label: "CSV Terpilih", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadPlacementCSV()" }
      ])}

      <!-- Mobile Stacked Cards -->
      <div class="md:hidden space-y-2.5">
        ${list.map(p => {
          const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
          const pnm = getActivePlacement(p.magang_id);
          const div = pnm ? getDivisi(pnm.divisi_id) : null;
          const pb = pnm ? getPembimbing(pnm.pembimbing_lapangan_id) : null;
          const sel = AdminBulk.isSelected("penempatan", p.magang_id);
          return `
            <div class="p-3.5 rounded-xl border ${sel ? "border-primary bg-amber-50/40 ring-1 ring-primary/30" : "border-line bg-slate-50/60"} space-y-2 text-xs">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-2.5 min-w-0">
                  <div class="pt-0.5">${AdminBulk.checkboxHtml("penempatan", p.magang_id)}</div>
                  <div class="min-w-0">
                    <p class="font-bold text-ink truncate">${esc(p.nama_lengkap)}</p>
                    <p class="text-[11px] text-primary font-semibold tabular-nums">${esc(p.magang_id)} • ${esc(div?.nama_divisi || p.Departemen || "-")}</p>
                  </div>
                </div>
                ${prd ? pill(prd.status_magang) : pill("Baru")}
              </div>
              <p class="text-[11px] text-ink-muted">Mentor: <b>${esc(pb?.nama_lengkap || "-")}</b> • ${prd ? `${formatDateID(prd.periode_mulai)} – ${formatDateID(prd.periode_selesai)}` : "Belum ada periode"}</p>
              <div class="flex items-center gap-2 pt-1">
                <button type="button" onclick="openMasterPlacementModal('${esc(p.magang_id)}')" class="flex-1 py-1.5 rounded-lg bg-primary text-white font-bold text-xs cursor-pointer">Kelola</button>
                <button type="button" onclick="openKontrakMagangModal('${esc(p.magang_id)}')" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-xs cursor-pointer">Kontrak</button>
                <button type="button" onclick="openParticipantPreview('${esc(p.magang_id)}')" class="px-3 py-1.5 rounded-lg border border-line bg-white text-ink font-bold text-xs cursor-pointer">Lihat</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="hidden md:block overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-line text-ink-subtle bg-slate-50">
              <th class="p-3 w-10 text-center">${AdminBulk.headerCheckboxHtml("penempatan", list.map(p => p.magang_id))}</th>
              <th class="p-3 font-bold">ID &amp; Peserta</th>
              <th class="p-3 font-bold">Periode Magang</th>
              <th class="p-3 font-bold">Penempatan &amp; Pembimbing</th>
              <th class="p-3 font-bold">Surat Balasan</th>
              <th class="p-3 font-bold text-right">Aksi HR</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${list.map(p => {
              const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
              const pnm = getActivePlacement(p.magang_id);
              const div = pnm ? getDivisi(pnm.divisi_id) : null;
              const pb = pnm ? getPembimbing(pnm.pembimbing_lapangan_id) : null;
              const balasan = db.surat_menyurat.find(s => s.magang_id === p.magang_id && ["balasan", "pengantar"].includes(String(s.jenis_surat).toLowerCase()));
              const sel = AdminBulk.isSelected("penempatan", p.magang_id);
              return `
                <tr class="${sel ? "bg-amber-50/60" : "hover:bg-slate-50/70"}">
                  <td class="p-3 text-center">${AdminBulk.checkboxHtml("penempatan", p.magang_id)}</td>
                  <td class="p-3">
                    <p class="font-bold text-primary tabular-nums">${esc(p.magang_id)}</p>
                    <p class="font-bold text-ink">${esc(p.nama_lengkap)}</p>
                    <p class="text-[11px] text-ink-subtle">${esc(p.asal_instansi || "Instansi kosong")} • ${esc(p.nim_nis || "-")}</p>
                  </td>
                  <td class="p-3">
                    ${prd ? `
                      <div class="space-y-1">
                        ${pill(prd.status_magang)}
                        <p class="font-semibold text-ink">${formatDateID(prd.periode_mulai)} – ${formatDateID(prd.periode_selesai)}</p>
                        <p class="text-[11px] text-ink-subtle">${esc(prd.durasi_hari)} hari</p>
                      </div>
                    ` : `<span class="text-amber-700 font-semibold">Belum dicatat</span>`}
                  </td>
                  <td class="p-3">
                    ${pnm ? `
                      <p class="font-bold text-ink">${esc(div?.nama_divisi || p.Departemen || "-")}</p>
                      <p class="text-[11px] text-ink-muted">Mentor: ${esc(pb?.nama_lengkap || pnm.pembimbing_lapangan_id || "-")}</p>
                      <p class="text-[11px] text-ink-subtle">${esc(pnm.penempatan_id)} • ${esc(pnm.status_penempatan)}</p>
                    ` : `<span class="text-amber-700 font-semibold">Belum ditempatkan</span>`}
                  </td>
                  <td class="p-3">
                    ${balasan ? `
                      <div class="space-y-1">
                        ${pill(balasan.status_surat)}
                        <p class="text-[11px] font-semibold text-ink">${esc(balasan.nomor_surat || balasan.surat_id)}</p>
                      </div>
                    ` : `
                      <button type="button" onclick="openSuratModal(null, '${esc(p.magang_id)}', 'Balasan')" class="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold text-[11px] cursor-pointer">
                        + Terbitkan Balasan
                      </button>
                    `}
                  </td>
                  <td class="p-3 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <button type="button" onclick="openKontrakMagangModal('${esc(p.magang_id)}')" title="Generate Perjanjian / Kontrak Magang (TTD Offline)" class="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-[14px]">contract_edit</span>
                        Kontrak
                      </button>
                      <button type="button" onclick="openMasterPlacementModal('${esc(p.magang_id)}')" class="px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-white font-bold text-[11px] cursor-pointer">
                        Kelola
                      </button>
                      <button type="button" onclick="openParticipantPreview('${esc(p.magang_id)}')" title="Buka tampilan portal peserta ini" class="p-1.5 rounded-lg border border-line hover:bg-slate-100 text-ink-muted cursor-pointer">
                        <span class="material-symbols-outlined text-[16px]">visibility</span>
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 3: MONITORING BERJALAN & MUTASI
// ==============================================================================

function viewMonitoring() {
  const { db } = adminData;
  const activeOrDraft = db.periodeMagang.filter(pr => ["Aktif", "Draft"].includes(pr.status_magang));

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Monitoring &amp; Mutasi (${activeOrDraft.length})</h2>
        <button type="button" onclick="openScheduleModal(null)" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
          <span class="material-symbols-outlined text-[16px]">event</span>
          + Jadwal
        </button>
      </div>

      ${AdminBulk.renderBar("monitoring", activeOrDraft.map(pr => pr.magang_id), [
        { label: "Bulk Mutasi", icon: "swap_horiz", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openMutasiModal()" },
        { label: "Perpanjang", icon: "update", cls: "bg-teal-600 hover:bg-teal-500 text-white", onclick: "AdminBulk.openExtendModal()" },
        { label: "Jadwal Bersama", icon: "event", cls: "bg-slate-700 hover:bg-slate-600 text-white", onclick: "AdminBulk.openScheduleModal()" },
        { label: "CSV Terpilih", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadMonitoringCSV()" }
      ])}

      <div class="space-y-3.5">
        ${activeOrDraft.map(prd => {
          const p = getPeserta(prd.magang_id);
          const placements = db.penempatan_magang.filter(x => x.magang_id === prd.magang_id);
          const activePnm = placements.find(x => x.status_penempatan === "Aktif") || placements[placements.length - 1];
          const div = activePnm ? getDivisi(activePnm.divisi_id) : null;
          const pb = activePnm ? getPembimbing(activePnm.pembimbing_lapangan_id) : null;
          const logs = getLogStats(prd.magang_id);
          const sel = AdminBulk.isSelected("monitoring", prd.magang_id);

          return `
            <div class="p-4 rounded-xl border ${sel ? "border-primary bg-amber-50/40 ring-1 ring-primary/30" : "border-line bg-slate-50/60"} space-y-3">
              <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div class="flex items-start gap-3 min-w-0">
                  <div class="pt-0.5">${AdminBulk.checkboxHtml("monitoring", prd.magang_id)}</div>
                  <div class="space-y-1 min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-xs font-bold text-primary tabular-nums">${esc(prd.magang_id)}</span>
                      ${pill(prd.status_magang)}
                      ${logs.revisi > 0 ? `<span class="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">${logs.revisi} Logbook Revisi</span>` : ""}
                      ${placements.length > 1 ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">${placements.length - 1}x Mutasi</span>` : ""}
                    </div>
                    <h3 class="text-sm font-bold text-ink">${esc(p?.nama_lengkap || prd.magang_id)} <span class="font-normal text-ink-muted">— ${esc(div?.nama_divisi || p?.Departemen || "-")} ${p?.Section ? `(${esc(p.Section)})` : ""}</span></h3>
                    <p class="text-xs text-ink-muted">
                      Pembimbing: <b>${esc(pb?.nama_lengkap || "-")}</b> • Periode: <b>${formatDateID(prd.periode_mulai)} s.d. ${formatDateID(prd.periode_selesai)}</b> (${esc(prd.durasi_hari)} hari)
                    </p>
                    <p class="text-[11px] text-ink-subtle">Logbook: <b class="text-tertiary">${logs.disetujuiAll} Disetujui</b> • <b>${logs.pending} Pending</b> • <b class="${logs.revisi ? "text-red-600" : ""}">${logs.revisi} Revisi</b> • Keterangan: ${esc(prd.keterangan_status || "-")}</p>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button type="button" onclick="openMutasiModal('${esc(prd.magang_id)}')" class="px-3 py-2 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px]">swap_horiz</span>
                    Mutasi Divisi / Mentor
                  </button>
                  <button type="button" onclick="openExtendModal('${esc(prd.magang_id)}')" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px] text-primary">update</span>
                    Perpanjang Periode
                  </button>
                  <button type="button" onclick="openScheduleModal('${esc(prd.magang_id)}')" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px] text-tertiary">add_alert</span>
                    Jadwal
                  </button>
                </div>
              </div>

              <!-- Riwayat Penempatan / Mutasi -->
              ${placements.length > 0 ? `
                <div class="pt-2.5 border-t border-slate-200/70">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-ink-subtle mb-1.5">Riwayat Penempatan (<code>penempatan_magang</code>)</p>
                  <div class="flex flex-wrap gap-2">
                    ${placements.map(pl => {
                      const dObj = getDivisi(pl.divisi_id);
                      const pbObj = getPembimbing(pl.pembimbing_lapangan_id);
                      return `
                        <div class="px-2.5 py-1.5 rounded-lg bg-white border border-line text-[11px] flex items-center gap-2">
                          <span class="font-bold text-primary">${esc(pl.penempatan_id)}</span>
                          <span>${esc(dObj?.nama_divisi || pl.divisi_id)} (${esc(pbObj?.nama_lengkap || "-")})</span>
                          ${pill(pl.status_penempatan)}
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 4: SIMULASI, REKONSILIASI & PENCAIRAN UANG SAKU (+ DRAFT FINANCE)
// ==============================================================================

function ensureSimState(db) {
  if (!simUangSaku.magang_id || !db.peserta_magang.some(p => p.magang_id === simUangSaku.magang_id)) {
    simUangSaku.magang_id = db.peserta_magang[0]?.magang_id || "";
  }
  if (!simUangSaku.periode_bulan) {
    const latestLog = (db.logbook || []).slice().sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))[0];
    simUangSaku.periode_bulan = latestLog?.tanggal ? String(latestLog.tanggal).slice(0, 7) : MagangStore.todayISO().slice(0, 7);
  }
}

function viewUangSakuAdmin() {
  const { db } = adminData;
  ensureSimState(db);

  const simPeserta = getPeserta(simUangSaku.magang_id);
  const analysis = FinanceLogbookDraft.analyzeMonthlyAttendance(
    db,
    simUangSaku.magang_id,
    simUangSaku.periode_bulan,
    simUangSaku.workWeekMode
  );
  const countedDays = analysis.approvedDays + (simUangSaku.includePending ? analysis.pendingDays : 0);
  const calc = FinanceLogbookDraft.calculateAllowance({
    tarif_per_hari: simUangSaku.tarif_per_hari,
    hari_hadir_valid: countedDays,
    biaya_makan: simUangSaku.biaya_makan,
    biaya_mcu: simUangSaku.biaya_mcu,
    potongan: simUangSaku.potongan
  });

  const rows = db.uangSaku.filter(u => {
    const prog = getProgressOfUangSaku(u);
    const okProg = filterUangSaku === "Semua" || prog === filterUangSaku;
    const okComp = filterUangSakuCompany === "Semua" || (u.company || "GSM") === filterUangSakuCompany;
    const okKat = filterUangSakuKategori === "Semua" || (u.kategori_bayar || "Uang Saku") === filterUangSakuKategori;
    return okProg && okComp && okKat;
  });

  const stageCounts = {};
  PAYMENT_PROGRESS_STAGES.forEach(s => { stageCounts[s] = 0; });
  db.uangSaku.forEach(u => {
    const pr = getProgressOfUangSaku(u);
    stageCounts[pr] = (stageCounts[pr] || 0) + 1;
  });
  const totalFilteredNominal = rows.reduce((acc, u) => acc + Number(u.total_bayar || 0), 0);

  return `
    <!-- PANEL 1: SIMULASI UANG SAKU (SIMPEL & RAPI) -->
    <section class="bg-white rounded-xl border border-line p-4 sm:p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
        <h2 class="font-headline text-base font-bold text-ink">Simulasi Uang Saku</h2>
        <div class="flex items-center gap-2">
          <button type="button" onclick="openFinanceDraftFromSim()" class="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[15px] text-ink-muted">description</span>
            Draft Finance (PDF)
          </button>
          <button type="button" onclick="saveSimToUangSaku()" class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[15px]">save</span>
            Simpan
          </button>
        </div>
      </div>

      <!-- Input Simulasi Ringkas -->
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
        <div class="col-span-2 sm:col-span-2 lg:col-span-3">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Peserta</label>
          <select onchange="updateSimField('magang_id', this.value)" class="w-full px-2.5 py-2 rounded-lg border border-line bg-white text-xs font-semibold text-ink outline-none focus:border-primary">
            ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === simUangSaku.magang_id ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
          </select>
        </div>
        <div class="col-span-1 sm:col-span-1 lg:col-span-2">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Bulan</label>
          <input type="month" value="${esc(simUangSaku.periode_bulan)}" onchange="updateSimField('periode_bulan', this.value)" class="w-full px-2.5 py-2 rounded-lg border border-line text-xs font-semibold text-ink outline-none focus:border-primary" />
        </div>
        <div class="col-span-1 sm:col-span-1 lg:col-span-3">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Hari Kerja</label>
          <select onchange="updateSimField('workWeekMode', this.value)" class="w-full px-2.5 py-2 rounded-lg border border-line bg-white text-xs font-semibold text-ink outline-none focus:border-primary">
            <option value="5" ${simUangSaku.workWeekMode === "5" ? "selected" : ""}>Senin – Jumat</option>
            <option value="6" ${simUangSaku.workWeekMode === "6" ? "selected" : ""}>Senin – Sabtu</option>
          </select>
        </div>

        <div class="col-span-1 sm:col-span-1 lg:col-span-2">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Tarif / Hari (Rp)</label>
          <input type="number" min="0" step="5000" value="${esc(simUangSaku.tarif_per_hari)}" onchange="updateSimField('tarif_per_hari', Number(this.value || 0))" class="w-full px-2.5 py-1.5 rounded-lg border border-line text-xs tabular-nums outline-none focus:border-primary" />
        </div>
        <div class="col-span-1 sm:col-span-1 lg:col-span-2">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Makan (Rp)</label>
          <input type="number" min="0" step="5000" value="${esc(simUangSaku.biaya_makan)}" onchange="updateSimField('biaya_makan', Number(this.value || 0))" class="w-full px-2.5 py-1.5 rounded-lg border border-line text-xs tabular-nums outline-none focus:border-primary" />
        </div>
        <div class="col-span-1 sm:col-span-1 lg:col-span-2">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">MCU (Rp)</label>
          <input type="number" min="0" step="10000" value="${esc(simUangSaku.biaya_mcu)}" onchange="updateSimField('biaya_mcu', Number(this.value || 0))" class="w-full px-2.5 py-1.5 rounded-lg border border-line text-xs tabular-nums outline-none focus:border-primary" />
        </div>
        <div class="col-span-1 sm:col-span-1 lg:col-span-2">
          <label class="block text-[11px] font-semibold text-ink-muted mb-1">Potongan (Rp)</label>
          <input type="number" min="0" step="5000" value="${esc(simUangSaku.potongan)}" onchange="updateSimField('potongan', Number(this.value || 0))" class="w-full px-2.5 py-1.5 rounded-lg border border-line text-xs tabular-nums outline-none focus:border-primary" />
        </div>
      </div>

      <!-- Strip Ringkasan Datar (Pengganti 5 Kartu Warna-Warni) -->
      <div class="rounded-lg border border-line bg-slate-50/50 divide-y sm:divide-y-0 sm:divide-x divide-line grid grid-cols-2 sm:grid-cols-5 text-xs">
        <div class="px-3.5 py-2.5">
          <p class="text-[10px] font-semibold uppercase text-ink-subtle">Hari Kerja</p>
          <p class="font-headline text-lg font-bold text-ink tabular-nums">${analysis.workingDaysTotal} <span class="text-[11px] font-normal text-ink-subtle">hr</span></p>
        </div>
        <div class="px-3.5 py-2.5">
          <p class="text-[10px] font-semibold uppercase text-ink-subtle">Valid (Disetujui)</p>
          <p class="font-headline text-lg font-bold text-tertiary tabular-nums">${analysis.approvedDays} <span class="text-[11px] font-normal text-ink-subtle">hr · ${analysis.totalHoursApproved} j</span></p>
        </div>
        <div class="px-3.5 py-2.5">
          <p class="text-[10px] font-semibold uppercase text-ink-subtle">Pending / Revisi</p>
          <p class="font-headline text-lg font-bold text-amber-800 tabular-nums">${analysis.pendingDays + analysis.revisiDays} <span class="text-[11px] font-normal text-ink-subtle">hr</span></p>
        </div>
        <div class="px-3.5 py-2.5">
          <p class="text-[10px] font-semibold uppercase text-ink-subtle">Tidak Masuk</p>
          <p class="font-headline text-lg font-bold text-ink-muted tabular-nums">${analysis.absentWorkDays} <span class="text-[11px] font-normal text-ink-subtle">hr</span></p>
        </div>
        <div class="col-span-2 sm:col-span-1 px-3.5 py-2.5 bg-white sm:rounded-r-lg">
          <p class="text-[10px] font-semibold uppercase text-primary">Estimasi Transfer</p>
          <p class="font-headline text-lg font-bold text-primary tabular-nums">${formatRupiah(calc.totalBayar)}</p>
        </div>
      </div>

      <!-- Baris Rekening & Opsi Pending -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span class="truncate">Rekening: <b class="text-ink">${esc(simPeserta?.no_rekening || "Belum diisi")}</b></span>
        <label class="inline-flex items-center gap-1.5 text-ink cursor-pointer shrink-0">
          <input type="checkbox" ${simUangSaku.includePending ? "checked" : ""} onchange="updateSimField('includePending', this.checked)" class="w-3.5 h-3.5 accent-amber-700" />
          <span>Hitung Pending (${analysis.pendingDays} hr)</span>
        </label>
      </div>

      <!-- Peta Kehadiran Ringkas (Tenang, Tanpa Kotak Merah Mencolok) -->
      <div class="pt-2 border-t border-slate-100 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span class="font-semibold text-ink">${esc(analysis.periodeLabel)}</span>
          <div class="flex flex-wrap items-center gap-3">
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-teal-600"></span>Valid</span>
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span>Pending</span>
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-red-600"></span>Revisi</span>
            <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-slate-300"></span>Absen</span>
          </div>
        </div>
        <div class="grid grid-cols-7 sm:grid-cols-11 lg:grid-cols-[repeat(16,minmax(0,1fr))] gap-1">
          ${analysis.dailyCalendar.map(d => {
            let cls = "bg-slate-50 text-slate-300 border-transparent";
            let mark = "";
            if (d.status === "Disetujui") { cls = "bg-teal-50 text-teal-800 border-teal-200 font-bold"; mark = "✓"; }
            else if (d.status === "Pending") { cls = "bg-amber-50 text-amber-800 border-amber-200 font-bold"; mark = "P"; }
            else if (d.status === "Revisi") { cls = "bg-red-50 text-red-700 border-red-200 font-bold"; mark = "!"; }
            else if (d.status === "Tidak Masuk") { cls = "bg-white text-slate-500 border-slate-200"; mark = "–"; }
            const tip = d.primaryLog
              ? `${d.iso} (${d.status}) — ${d.primaryLog.ringkasan_kegiatan}`
              : `${d.iso} (${d.dayName}) — ${d.status}`;
            return `
              <div title="${esc(tip)}" class="rounded border py-1 text-center leading-tight ${cls}">
                <div class="text-[8px] opacity-70">${esc(d.dayName)}</div>
                <div class="text-[11px] tabular-nums">${d.day}</div>
                <div class="text-[9px] h-3">${mark}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    </section>

    <!-- PANEL 2: DAFTAR PEMBAYARAN UANG SAKU (SIMPEL & RAPI) -->
    <section class="bg-white rounded-xl border border-line p-4 sm:p-5 space-y-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 class="font-headline text-base font-bold text-ink">Daftar Pembayaran (${rows.length})</h2>
          <p class="text-[11px] text-ink-muted">Total: <b class="text-ink tabular-nums">${formatRupiah(totalFilteredNominal)}</b></p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="exportUangSakuCSV()" class="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[15px] text-tertiary">download</span>
            CSV
          </button>
          <button type="button" onclick="openUangSakuModal(null)" class="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">add</span>
            Pencairan
          </button>
        </div>
      </div>

      <!-- Baris Filter Ringkas (3 Dropdown, Tanpa 9 Pill Pelangi) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <select onchange="setFilterUangSaku(this.value)" class="px-3 py-2 rounded-lg border border-line bg-white font-semibold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterUangSaku === "Semua" ? "selected" : ""}>Progress: Semua (${db.uangSaku.length})</option>
          ${PAYMENT_PROGRESS_STAGES.map(st => `<option value="${st}" ${filterUangSaku === st ? "selected" : ""}>${st} (${stageCounts[st] || 0})</option>`).join("")}
        </select>
        <select onchange="setFilterUangSakuCompany(this.value)" class="px-3 py-2 rounded-lg border border-line bg-white font-semibold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterUangSakuCompany === "Semua" ? "selected" : ""}>Company: Semua</option>
          ${PAYMENT_COMPANIES.map(c => `<option value="${c}" ${filterUangSakuCompany === c ? "selected" : ""}>${c}</option>`).join("")}
        </select>
        <select onchange="setFilterUangSakuKategori(this.value)" class="px-3 py-2 rounded-lg border border-line bg-white font-semibold text-ink outline-none focus:border-primary">
          <option value="Semua" ${filterUangSakuKategori === "Semua" ? "selected" : ""}>Kategori: Semua</option>
          ${PAYMENT_CATEGORIES.map(k => `<option value="${k}" ${filterUangSakuKategori === k ? "selected" : ""}>${k}</option>`).join("")}
        </select>
      </div>

      ${AdminBulk.renderBar("uangsaku", rows.map(u => u.pencairan_id), [
        { label: "Bulk Update Progress", icon: "sync_alt", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openUangSakuModal()" },
        { label: "Draft Finance (PDF)", icon: "description", cls: "bg-teal-600 hover:bg-teal-500 text-white", onclick: "AdminBulk.downloadFinanceDraftPDF()" },
        { label: "CSV Terpilih", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadUangSakuCSV()" }
      ])}

      <!-- Mobile Stacked Cards -->
      <div class="lg:hidden space-y-2">
        ${rows.map(u => {
          const p = getPeserta(u.magang_id);
          const prog = getProgressOfUangSaku(u);
          const stats = getLogStats(u.magang_id, u.periode_bulan);
          const mismatch = stats.disetujuiMonth !== Number(u.hari_hadir_valid || 0) && prog !== "Transfer";
          const sel = AdminBulk.isSelected("uangsaku", u.pencairan_id);
          return `
            <div class="p-3 rounded-lg border ${sel ? "border-primary bg-amber-50/40" : "border-line bg-white"} space-y-2 text-xs">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-2 min-w-0">
                  <div class="pt-0.5">${AdminBulk.checkboxHtml("uangsaku", u.pencairan_id)}</div>
                  <div class="min-w-0">
                    <p class="font-bold text-ink truncate">${esc(p?.nama_lengkap || u.magang_id)}</p>
                    <p class="text-[11px] text-ink-subtle tabular-nums">${esc(u.nomor_pani_payment || u.pencairan_id)} · ${esc(u.company || "GSM")} · ${esc(u.periode_bulan)}</p>
                  </div>
                </div>
                <span class="font-bold text-ink tabular-nums shrink-0">${formatRupiah(u.total_bayar)}</span>
              </div>
              <select onchange="quickUpdateProgressUangSaku('${esc(u.pencairan_id)}', this.value)" class="w-full px-2.5 py-1.5 rounded-md border text-[11px] font-semibold cursor-pointer ${progressSelectStyle(prog)}">
                ${PAYMENT_PROGRESS_STAGES.map(st => `<option value="${st}" ${prog === st ? "selected" : ""} class="bg-white text-slate-900">${st}</option>`).join("")}
              </select>
              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" onclick="openFinanceDraftFromPencairan('${esc(u.pencairan_id)}')" class="px-2.5 py-1 rounded border border-line bg-white text-ink text-[11px] font-semibold cursor-pointer">PDF</button>
                <button type="button" onclick="openUangSakuModal('${esc(u.pencairan_id)}')" class="px-2.5 py-1 rounded border border-line bg-white text-ink text-[11px] font-semibold cursor-pointer">Edit</button>
                ${mismatch ? `<button type="button" onclick="syncValidDaysFromLogbook('${esc(u.pencairan_id)}', ${stats.disetujuiMonth})" class="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold cursor-pointer">Sinkron (${stats.disetujuiMonth} hr)</button>` : ""}
                ${prog !== "Transfer" ? `<button type="button" onclick="openPayModal('${esc(u.pencairan_id)}')" class="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold cursor-pointer">Transfer</button>` : ""}
              </div>
            </div>
          `;
        }).join("") || `<div class="p-6 text-center text-xs text-ink-subtle">Tidak ada data pencairan.</div>`}
      </div>

      <!-- Desktop Clean Table (Header Terang, Kolom Ringkas) -->
      <div class="hidden lg:block overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-y border-line bg-slate-50 text-ink-subtle text-[11px]">
              <th class="p-2.5 w-9 text-center">${AdminBulk.headerCheckboxHtml("uangsaku", rows.map(u => u.pencairan_id))}</th>
              <th class="p-2.5 font-semibold w-9 text-center">No</th>
              <th class="p-2.5 font-semibold">No. Payment</th>
              <th class="p-2.5 font-semibold">Peserta &amp; Keterangan</th>
              <th class="p-2.5 font-semibold w-44">Progress</th>
              <th class="p-2.5 font-semibold">Co.</th>
              <th class="p-2.5 font-semibold">Periode</th>
              <th class="p-2.5 font-semibold text-right">Total</th>
              <th class="p-2.5 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.map((u, idx) => {
              const p = getPeserta(u.magang_id);
              const prog = getProgressOfUangSaku(u);
              const stats = getLogStats(u.magang_id, u.periode_bulan);
              const mismatch = stats.disetujuiMonth !== Number(u.hari_hadir_valid || 0) && prog !== "Transfer";
              const linkedSurat = db.surat_menyurat.find(s => s.surat_id === u.surat_id || s.pencairan_id === u.pencairan_id);
              const sel = AdminBulk.isSelected("uangsaku", u.pencairan_id);

              return `
                <tr class="${sel ? "bg-amber-50/50" : "hover:bg-slate-50/60"}">
                  <td class="p-2.5 text-center">${AdminBulk.checkboxHtml("uangsaku", u.pencairan_id)}</td>
                  <td class="p-2.5 text-center text-ink-subtle tabular-nums">${idx + 1}</td>
                  <td class="p-2.5 whitespace-nowrap">
                    <p class="font-semibold text-ink tabular-nums">${esc(u.nomor_pani_payment || u.pencairan_id)}</p>
                    <p class="text-[10px] text-ink-subtle">${esc(u.pencairan_id)}${linkedSurat ? ` · ${esc(linkedSurat.nomor_surat)}` : ""}</p>
                  </td>
                  <td class="p-2.5 max-w-[260px]">
                    <p class="font-semibold text-ink truncate">${esc(p?.nama_lengkap || u.magang_id)}</p>
                    <p class="text-[11px] text-ink-subtle truncate">${esc(u.kategori_bayar || "Uang Saku")}${u.departemen_bayar ? ` · ${esc(u.departemen_bayar)}` : ""} · Logbook valid: ${stats.disetujuiMonth} hr${mismatch ? ` <button type="button" onclick="syncValidDaysFromLogbook('${esc(u.pencairan_id)}', ${stats.disetujuiMonth})" class="text-primary underline font-semibold ml-1 cursor-pointer">Sinkron</button>` : ""}</p>
                  </td>
                  <td class="p-2.5">
                    <select onchange="quickUpdateProgressUangSaku('${esc(u.pencairan_id)}', this.value)" class="w-full px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer outline-none ${progressSelectStyle(prog)}">
                      ${PAYMENT_PROGRESS_STAGES.map(st => `<option value="${st}" ${prog === st ? "selected" : ""} class="bg-white text-slate-900">${st}</option>`).join("")}
                    </select>
                  </td>
                  <td class="p-2.5 font-semibold text-ink whitespace-nowrap">${esc(u.company || "GSM")}</td>
                  <td class="p-2.5 tabular-nums text-ink-muted whitespace-nowrap">${esc(u.periode_bulan)}</td>
                  <td class="p-2.5 text-right font-bold text-ink tabular-nums whitespace-nowrap">${formatRupiah(u.total_bayar)}</td>
                  <td class="p-2.5 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1">
                      <button type="button" onclick="openFinanceDraftFromPencairan('${esc(u.pencairan_id)}')" title="Draft Finance (PDF)" class="p-1.5 rounded border border-line bg-white hover:bg-slate-100 text-ink cursor-pointer">
                        <span class="material-symbols-outlined text-[15px] block">description</span>
                      </button>
                      <button type="button" onclick="openUangSakuModal('${esc(u.pencairan_id)}')" title="Edit" class="p-1.5 rounded border border-line bg-white hover:bg-slate-100 text-ink cursor-pointer">
                        <span class="material-symbols-outlined text-[15px] block">edit</span>
                      </button>
                      ${prog !== "Transfer" ? `
                        <button type="button" onclick="openPayModal('${esc(u.pencairan_id)}')" title="Konfirmasi Transfer" class="p-1.5 rounded bg-slate-900 hover:bg-slate-800 text-white cursor-pointer">
                          <span class="material-symbols-outlined text-[15px] block">payments</span>
                        </button>
                      ` : ""}
                    </div>
                  </td>
                </tr>
              `;
            }).join("") || `<tr><td colspan="9" class="p-6 text-center text-ink-subtle">Tidak ada data pencairan pada filter ini.</td></tr>`}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 5: PENUTUPAN & ARSIP
// ==============================================================================

function viewPenutupanAdmin() {
  const { db } = adminData;
  const suratList = db.surat_menyurat.filter(s => filterSurat === "Semua" || s.jenis_surat === filterSurat);

  return `
    <!-- Verifikasi Penilaian & Penutupan Periode -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Penutupan Periode &amp; Sertifikat</h2>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="PenilaianPKLForm.open(null, {mode:'blank'})" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px] text-primary">grading</span>
            Form Penilaian Offline
          </button>
          <button type="button" onclick="openKontrakMagangModal(null)" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px] text-tertiary">contract_edit</span>
            Kontrak Magang
          </button>
          <button type="button" onclick="openSertifikatMagangModal(null)" class="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">workspace_premium</span>
            Sertifikat (2 Hal)
          </button>
          <button type="button" onclick="openSuratKeteranganGen(null, null)" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">description</span>
            Surat Keterangan
          </button>
        </div>
      </div>

      ${AdminBulk.renderBar("penutupan", db.peserta_magang.map(p => p.magang_id), [
        { label: "Bulk Tutup & Terbit", icon: "verified", cls: "bg-amber-500 hover:bg-amber-400 text-slate-950", onclick: "AdminBulk.openCloseModal()" },
        { label: "Sertifikat PDF", icon: "workspace_premium", cls: "bg-amber-700 hover:bg-amber-600 text-white", onclick: "AdminBulk.downloadSertifikatPDF()" },
        { label: "Surat Ket. PDF", icon: "description", cls: "bg-slate-700 hover:bg-slate-600 text-white", onclick: "AdminBulk.downloadSuratKetPDF()" },
        { label: "Form Nilai PDF", icon: "grading", cls: "bg-teal-600 hover:bg-teal-500 text-white", onclick: "AdminBulk.downloadFormNilaiPDF()" },
        { label: "CSV Rekap", icon: "download", cls: "bg-white hover:bg-slate-100 text-slate-900", onclick: "AdminBulk.downloadPenutupanCSV()" }
      ])}

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-line bg-slate-50 text-ink-subtle">
              <th class="p-3 w-10 text-center">${AdminBulk.headerCheckboxHtml("penutupan", db.peserta_magang.map(p => p.magang_id))}</th>
              <th class="p-3 font-bold">Peserta &amp; Periode</th>
              <th class="p-3 font-bold">Penilaian Mentor</th>
              <th class="p-3 font-bold">Logbook &amp; Uang Saku</th>
              <th class="p-3 font-bold">Sertifikat / Surat Selesai</th>
              <th class="p-3 font-bold text-right">Aksi Penutupan</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${db.peserta_magang.map(p => {
              const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
              const nil = db.penilaian.find(x => x.magang_id === p.magang_id);
              const logs = getLogStats(p.magang_id);
              const usList = db.uangSaku.filter(u => u.magang_id === p.magang_id);
              const unpaid = usList.filter(u => u.status_bayar !== "Dibayar").length;
              const srtSert = db.surat_menyurat.find(s => s.magang_id === p.magang_id && ["sertifikat", "surat keterangan selesai"].includes(String(s.jenis_surat).toLowerCase()));
              const isDone = prd?.status_magang === "Selesai";
              const sel = AdminBulk.isSelected("penutupan", p.magang_id);

              return `
                <tr class="${sel ? "bg-amber-50/60" : "hover:bg-slate-50/70"}">
                  <td class="p-3 text-center">${AdminBulk.checkboxHtml("penutupan", p.magang_id)}</td>
                  <td class="p-3">
                    <p class="font-bold text-ink">${esc(p.nama_lengkap)} <span class="text-primary tabular-nums">(${esc(p.magang_id)})</span></p>
                    <div class="flex items-center gap-1.5 mt-1">
                      ${prd ? pill(prd.status_magang) : pill("Belum Aktif")}
                      <span class="text-[11px] text-ink-subtle">${prd ? `${formatDateID(prd.periode_mulai)} – ${formatDateID(prd.periode_selesai)}` : "-"}</span>
                    </div>
                  </td>
                  <td class="p-3">
                    ${nil ? `
                      <p class="font-bold text-tertiary">Nilai Akhir: ${esc(nil.nilai_akhir)}</p>
                      <p class="text-[11px] text-ink-subtle">D:${nil.nilai_disiplin} • T:${nil.nilai_teknis} • K:${nil.nilai_komunikasi}</p>
                    ` : `<span class="text-amber-700 font-semibold">Belum dinilai mentor</span>`}
                  </td>
                  <td class="p-3 text-[11px]">
                    <p>Logbook: <b>${logs.disetujuiAll} Valid</b>${logs.revisi ? ` • <span class="text-red-600 font-bold">${logs.revisi} Revisi</span>` : ""}</p>
                    <p class="text-ink-subtle">Uang Saku: ${unpaid === 0 && usList.length ? `<b class="text-tertiary">Lunas</b>` : `${unpaid} belum dibayar`}</p>
                  </td>
                  <td class="p-3">
                    ${srtSert ? `
                      <div class="space-y-1">
                        ${pill(srtSert.status_surat)}
                        <p class="text-[11px] font-semibold text-ink">${esc(srtSert.nomor_surat || srtSert.surat_id)}</p>
                      </div>
                    ` : `<span class="text-ink-subtle">Belum terbit</span>`}
                  </td>
                  <td class="p-3 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <button type="button" onclick="PenilaianPKLForm.open('${esc(p.magang_id)}', {mode:'filled', onSaved:()=>reloadAdmin()})" title="Form Penilaian 12 Kriteria (PBT-FRM-IR-12-00)" class="px-2.5 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-[14px] text-tertiary">grading</span>
                        Form Nilai
                      </button>
                      <button type="button" onclick="openSertifikatMagangModal('${esc(p.magang_id)}')" title="Generate Sertifikat Magang Resmi 2 Halaman (Depan + Nilai)" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-[14px]">workspace_premium</span>
                        Sertifikat
                      </button>
                      <button type="button" onclick="openSuratKeteranganGen('${esc(p.magang_id)}', '${esc(srtSert?.surat_id || "")}')" title="Generate Surat Keterangan Lulus Magang" class="px-2.5 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <span class="material-symbols-outlined text-[14px] text-primary">description</span>
                        Surat Ket.
                      </button>
                      ${isDone && nil?.link_sertifikat ? `
                        <a href="${esc(nil.link_sertifikat)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg bg-teal-50 text-tertiary border border-teal-200 font-bold text-[11px] inline-flex items-center gap-1">
                          <span class="material-symbols-outlined text-[14px]">verified</span> Arsip PDF
                        </a>
                      ` : `
                        <button type="button" onclick="openCloseModal('${esc(p.magang_id)}')" ${!nil ? "disabled" : ""} class="px-2.5 py-1.5 rounded-lg ${nil ? "bg-primary hover:bg-primary-container text-white cursor-pointer" : "bg-slate-200 text-slate-400 cursor-not-allowed"} font-bold text-[11px]">
                          Tutup &amp; Sertifikat
                        </button>
                      `}
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Arsip Terpadu surat_menyurat & Proses Permintaan Peserta -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 class="font-headline text-base font-bold text-ink">Arsip Surat (${suratList.length})</h3>
        <div class="flex items-center gap-2">
          <button type="button" onclick="exportSuratCSV()" class="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-xs font-bold text-ink flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[15px] text-tertiary">download</span> CSV
          </button>
          <button type="button" onclick="openSuratModal(null, null, 'Balasan')" class="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
            <span class="material-symbols-outlined text-[15px]">add</span> Surat
          </button>
        </div>
      </div>

      <div class="flex flex-wrap gap-1.5">
        ${["Semua", "Balasan", "Tanda Terima Uang Saku", "Surat Keterangan Selesai", "Sertifikat"].map(j => `
          <button type="button" onclick="setFilterSurat('${j}')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${filterSurat === j ? "bg-primary text-white" : "bg-slate-100 text-ink-muted hover:text-ink"}">${j}</button>
        `).join("")}
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b border-line bg-slate-50 text-ink-subtle">
              <th class="p-3 font-bold">ID &amp; Jenis</th>
              <th class="p-3 font-bold">Peserta</th>
              <th class="p-3 font-bold">Nomor &amp; Tujuan</th>
              <th class="p-3 font-bold">Status</th>
              <th class="p-3 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${suratList.map(s => {
              const p = getPeserta(s.magang_id);
              return `
                <tr>
                  <td class="p-3">
                    <p class="font-bold text-ink">${esc(s.jenis_surat)}</p>
                    <p class="text-[11px] text-ink-subtle tabular-nums">${esc(s.surat_id)} • ${formatDateID(s.tanggal_request)}</p>
                  </td>
                  <td class="p-3">
                    <p class="font-bold text-ink">${esc(p?.nama_lengkap || s.magang_id)}</p>
                    ${s.pencairan_id ? `<span class="text-[10px] font-bold text-primary">Ref: ${esc(s.pencairan_id)}</span>` : ""}
                  </td>
                  <td class="p-3">
                    <p class="font-semibold text-ink">${esc(s.nomor_surat || "-")}</p>
                    <p class="text-[11px] text-ink-subtle">${esc(s.tujuan_surat || "-")}</p>
                  </td>
                  <td class="p-3">
                    ${pill(s.status_surat)}
                    ${s.diunduh_at ? `<p class="text-[10px] text-ink-subtle mt-0.5">Diunduh: ${formatDateID(s.diunduh_at)}</p>` : ""}
                  </td>
                  <td class="p-3 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      ${String(s.jenis_surat).toLowerCase().includes("selesai") ? `
                        <button type="button" onclick="openSuratKeteranganGen('${esc(s.magang_id)}', '${esc(s.surat_id)}')" class="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] cursor-pointer">
                          Cetak
                        </button>
                      ` : ""}
                      <button type="button" onclick="openSuratModal('${esc(s.surat_id)}', '${esc(s.magang_id)}', '${esc(s.jenis_surat)}')" class="px-2.5 py-1.5 rounded-lg ${s.status_surat === "Diproses" ? "bg-primary text-white" : "border border-line bg-white text-ink hover:bg-slate-50"} font-bold text-[11px] cursor-pointer">
                        ${s.status_surat === "Diproses" ? "Proses & Terbitkan" : "Edit"}
                      </button>
                      ${isUrl(s.link_file_pdf) ? `<a href="${esc(s.link_file_pdf)}" target="_blank" rel="noopener" class="p-1.5 rounded-lg border border-line hover:bg-slate-100 text-primary" title="Buka PDF"><span class="material-symbols-outlined text-[16px]">open_in_new</span></a>` : ""}
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

// ==============================================================================
// FILTER SETTERS
// ==============================================================================

function setFilterSeleksi(v) { filterSeleksi = v; reloadAdmin(); }
function setFilterUangSaku(v) { filterUangSaku = v; reloadAdmin(); }
function setFilterUangSakuCompany(v) { filterUangSakuCompany = v; reloadAdmin(); }
function setFilterUangSakuKategori(v) { filterUangSakuKategori = v; reloadAdmin(); }
function setFilterSurat(v) { filterSurat = v; reloadAdmin(); }
function setAdminSearch(v) { searchQuery = v; renderAdminView(); }
function setBiodataDept(v) { filterBiodataDept = v; reloadAdmin(); }
function setBiodataJenis(v) { filterBiodataJenis = v; reloadAdmin(); }
function setBiodataComplete(v) { filterBiodataComplete = v; reloadAdmin(); }
function setBiodataSearch(v) {
  searchBiodata = v;
  const active = document.activeElement;
  const pos = active && active.id === "biodata-search-input" ? active.selectionStart : null;
  renderAdminView();
  if (pos !== null) {
    const inp = document.getElementById("biodata-search-input");
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  }
}

// ==============================================================================
// MODAL KELOLA BIODATA LENGKAP (18 KOLOM peserta_magang)
// ==============================================================================

function openBiodataModal(magangId) {
  const { db } = adminData;
  const p = magangId ? getPeserta(magangId) : {};
  const divOpts = db.ref_divisi.map(d => d.nama_divisi);
  const pbOpts = db.ref_pembimbing.map(pb => pb.nama_lengkap);

  openAdminModal(
    magangId ? `Edit Biodata • ${magangId}` : "Tambah Biodata Peserta Baru",
    magangId ? p.nama_lengkap : "Input Biodata Lengkap (18 Kolom)",
    `
      <form onsubmit="submitBiodataModal(event)" class="space-y-4 text-xs">
        <input type="hidden" name="magang_id" value="${esc(magangId || "")}" />

        <!-- A. Identitas & Kontak -->
        <div class="space-y-2.5">
          <p class="font-headline font-bold text-ink text-sm border-b border-line pb-1">1. Identitas &amp; Kontak</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Nama Lengkap *</label>
              <input name="nama_lengkap" required value="${esc(p.nama_lengkap || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">NIM / NIS *</label>
              <input name="nim_nis" required value="${esc(p.nim_nis || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">No. WhatsApp</label>
              <input name="no_wa" value="${esc(p.no_wa || "")}" placeholder="0812xxxxxxxx" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Email</label>
              <input name="email" type="email" value="${esc(p.email || "")}" placeholder="nama@kampus.ac.id" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Daerah Asal</label>
              <input name="asal" value="${esc(p.Asal || "")}" placeholder="Kota / Kabupaten" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">DoH / Tanggal Mulai</label>
              <input name="doh_mulai" type="date" value="${esc(p["Doh/Mulai"] || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Alamat Lengkap</label>
              <textarea name="alamat_lengkap" rows="2" class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(p.AlamatLengkap || "")}</textarea>
            </div>
          </div>
        </div>

        <!-- B. Pendidikan & PIC -->
        <div class="space-y-2.5">
          <p class="font-headline font-bold text-ink text-sm border-b border-line pb-1">2. Pendidikan &amp; PIC Kampus/Sekolah</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Asal Instansi (Universitas/Sekolah)</label>
              <input name="asal_instansi" value="${esc(p.asal_instansi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Program Studi / Jurusan</label>
              <input name="prodi" value="${esc(p.prodi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Lokasi Universitas / Sekolah</label>
              <input name="lokasi_instansi" value="${esc(p["LokasiUniversitas/Sekolah"] || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">PIC Sekolah / Dosen Pembimbing</label>
              <input name="pic_sekolah" value="${esc(p.picSekolah || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">Nomor Surat Pengantar</label>
              <input name="nomor_surat" value="${esc(p["Nomor Surat"] || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
        </div>

        <!-- C. Program, Departemen & Rekening -->
        <div class="space-y-2.5">
          <p class="font-headline font-bold text-ink text-sm border-b border-line pb-1">3. Program, Departemen &amp; Rekening</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Jenis Magang</label>
              <select name="jenis_magang" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">Pilih...</option>
                ${["Magang Reguler / KP", "PKL / Magang Industri", "Penelitian / Tugas Akhir", "MSIB / Kampus Merdeka"].map(j =>
                  `<option value="${j}" ${p.JenisMagang === j ? "selected" : ""}>${j}</option>`
                ).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Departemen</label>
              <input name="departemen" list="biodata-dept-list" value="${esc(p.Departemen || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
              <datalist id="biodata-dept-list">${divOpts.map(d => `<option value="${esc(d)}">`).join("")}</datalist>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Section</label>
              <input name="section" value="${esc(p.Section || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">PIC Departemen</label>
              <input name="pic_departemen" list="biodata-pb-list" value="${esc(p.Pic_Departement || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
              <datalist id="biodata-pb-list">${pbOpts.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
            </div>
            <div class="sm:col-span-2">
              <label class="block font-bold text-ink mb-1">No. Rekening</label>
              <input name="no_rekening" value="${esc(p.no_rekening || "")}" placeholder="Bank - No. Rekening - Atas Nama" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Simpan Biodata</button>
        </div>
      </form>
    `
  );
}

async function submitBiodataModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  const res = await MagangStore.adminSaveBiodata(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Biodata ${res.magang_id || payload.magang_id} tersimpan!`, "success");
  } else {
    showAdminToast(res.message || "Gagal menyimpan biodata.", "error");
  }
}

async function handleDeleteBiodata(magangId) {
  const p = getPeserta(magangId);
  if (!confirm(`Hapus data biodata ${p?.nama_lengkap || magangId} (${magangId})?`)) return;
  const res = await MagangStore.adminDeleteBiodata(magangId);
  if (res.success) {
    reloadAdmin();
    showAdminToast(`Biodata ${magangId} telah dihapus.`, "info");
  }
}

function exportBiodataCSV() {
  const headers = [
    "magang_id", "nama_lengkap", "nim_nis", "no_wa", "email", "Doh/Mulai", "Asal", "AlamatLengkap",
    "asal_instansi", "prodi", "LokasiUniversitas/Sekolah", "picSekolah", "JenisMagang",
    "Departemen", "Section", "Pic_Departement", "Nomor Surat", "no_rekening"
  ];
  const rows = adminData.db.peserta_magang.map(p => headers.map(h => p[h] || ""));
  downloadCSV(`biodata_peserta_magang_${MagangStore.todayISO()}.csv`, headers, rows);
  showAdminToast("CSV Biodata (18 kolom) berhasil diunduh!", "success");
}

// ==============================================================================
// MODALS & HANDLERS
// ==============================================================================

// 1. Modal Verifikasi Seleksi
function openSeleksiModal(daftarId) {
  const d = adminData.db.pendaftaran.find(x => x.daftar_id === daftarId);
  if (!d) return;
  const p = getPeserta(d.magang_id);

  openAdminModal(
    `Verifikasi Pendaftaran • ${d.daftar_id}`,
    `${p?.nama_lengkap || d.magang_id}`,
    `
      <form onsubmit="submitSeleksiModal(event, '${esc(d.daftar_id)}')" class="space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Divisi Tujuan (Cek Kuota)</label>
            <select name="divisi_id" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm">
              ${adminData.db.ref_divisi.map(div => `
                <option value="${esc(div.divisi_id)}" ${div.divisi_id === d.divisi_id ? "selected" : ""}>
                  ${esc(div.nama_divisi)} (${div.kuota_terpakai}/${div.kuota_maks} • ${div.status_buka})
                </option>
              `).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Status Seleksi *</label>
            <select name="status_seleksi" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm">
              ${["Draft", "Menunggu", "Wawancara", "Diterima", "Ditolak"].map(st =>
                `<option value="${st}" ${st === d.status_seleksi ? "selected" : ""}>${st}</option>`
              ).join("")}
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">Catatan Admin HR / Hasil Wawancara</label>
          <textarea name="catatan_admin" rows="3" class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(d.catatan_admin || "")}</textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Simpan Status Seleksi</button>
        </div>
      </form>
    `
  );
}

async function submitSeleksiModal(e, daftarId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.adminUpdateSeleksi(daftarId, {
    divisi_id: fd.get("divisi_id"),
    status_seleksi: fd.get("status_seleksi"),
    catatan_admin: fd.get("catatan_admin")
  });
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Status seleksi ${daftarId} diperbarui menjadi ${fd.get("status_seleksi")}.`, "success");
  } else {
    showAdminToast(res.message || "Gagal memperbarui status seleksi.", "error");
  }
}

// 2. Modal Master Data, Periode, Penempatan & Optional Surat Balasan
function openMasterPlacementModal(magangId) {
  const { db } = adminData;
  const p = magangId ? getPeserta(magangId) : {};
  const dft = magangId ? db.pendaftaran.find(x => x.magang_id === magangId) : null;
  const prd = magangId ? db.periodeMagang.find(x => x.magang_id === magangId) : null;
  const pnm = magangId ? getActivePlacement(magangId) : null;
  const lapList = db.ref_pembimbing.filter(pb => pb.peran === "Lapangan");
  const kmpList = db.ref_pembimbing.filter(pb => pb.peran === "Kampus");

  openAdminModal(
    magangId ? `Kelola Master & Penempatan • ${magangId}` : "Buat Peserta Baru (Generate magang_id)",
    magangId ? `Edit Profil, Periode & Penempatan — ${p.nama_lengkap}` : "Input Peserta, Periode & Penempatan Awal",
    `
      <form onsubmit="submitMasterPlacement(event)" class="space-y-4 text-xs">
        <input type="hidden" name="magang_id" value="${esc(magangId || "")}" />
        <input type="hidden" name="penempatan_id" value="${esc(pnm?.penempatan_id || "")}" />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nama Lengkap *</label>
            <input name="nama_lengkap" required value="${esc(p.nama_lengkap || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">NIM / NIS *</label>
            <input name="nim_nis" required value="${esc(p.nim_nis || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Asal Instansi</label>
            <input name="asal_instansi" value="${esc(p.asal_instansi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Program Studi</label>
            <input name="prodi" value="${esc(p.prodi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">No. WhatsApp</label>
            <input name="no_wa" value="${esc(p.no_wa || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Email</label>
            <input name="email" type="email" value="${esc(p.email || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Jenis Magang</label>
            <input name="jenis_magang" value="${esc(p.JenisMagang || "Magang Reguler / KP")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">No. Rekening</label>
            <input name="no_rekening" value="${esc(p.no_rekening || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>

        <div class="pt-3 border-t border-line space-y-3">
          <p class="font-headline font-bold text-ink text-sm">Periode Magang (<code>periodeMagang</code>)</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">DoH / Tanggal Mulai *</label>
              <input name="periode_mulai" type="date" required value="${esc(prd?.periode_mulai || p["Doh/Mulai"] || MagangStore.todayISO())}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Selesai *</label>
              <input name="periode_selesai" type="date" required value="${esc(prd?.periode_selesai || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Status Magang</label>
              <select name="status_magang" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                ${["Draft", "Aktif", "Selesai"].map(st => `<option value="${st}" ${(prd?.status_magang || "Aktif") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-line space-y-3">
          <p class="font-headline font-bold text-ink text-sm">Penempatan &amp; Pembimbing (<code>penempatan_magang</code>)</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Divisi / Departemen *</label>
              <select name="divisi_id" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">Pilih divisi...</option>
                ${db.ref_divisi.map(d => `<option value="${esc(d.divisi_id)}" ${(pnm?.divisi_id || dft?.divisi_id) === d.divisi_id ? "selected" : ""}>${esc(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks})</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Section / Tim</label>
              <input name="section" value="${esc(p.Section || "")}" placeholder="Contoh: QA & Web" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pembimbing Lapangan *</label>
              <select name="pembimbing_lapangan_id" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">Pilih pembimbing...</option>
                ${lapList.map(pb => `<option value="${esc(pb.pembimbing_id)}" ${pnm?.pembimbing_lapangan_id === pb.pembimbing_id ? "selected" : ""}>${esc(pb.nama_lengkap)} (${esc(pb.divisi_id)})</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pembimbing Kampus (Opsional)</label>
              <select name="pembimbing_kampus_id" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                <option value="">-- Tidak ada / Manual --</option>
                ${kmpList.map(pb => `<option value="${esc(pb.pembimbing_id)}" ${pnm?.pembimbing_kampus_id === pb.pembimbing_id ? "selected" : ""}>${esc(pb.nama_lengkap)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Status Penempatan</label>
              <select name="status_penempatan" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
                ${["Draft", "Aktif", "Selesai"].map(st => `<option value="${st}" ${(pnm?.status_penempatan || "Aktif") === st ? "selected" : ""}>${st}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Catatan Penempatan</label>
              <input name="catatan_mutasi" value="${esc(pnm?.catatan_mutasi || "Penempatan awal oleh HR")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-line space-y-2.5 bg-slate-50 p-3.5 rounded-xl">
          <label class="flex items-center gap-2 font-bold text-ink cursor-pointer">
            <input type="checkbox" name="terbitkan_surat_balasan" onchange="document.getElementById('balasan-fields').classList.toggle('hidden', !this.checked)" class="w-4 h-4 accent-primary" />
            Sekaligus terbitkan Surat Balasan / Pengantar di <code>surat_menyurat</code>
          </label>
          <div id="balasan-fields" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <input name="nomor_surat_balasan" placeholder="Nomor Surat (mis. 050/HRD-BAL/XII/2026)" class="px-3 py-2 rounded-lg border border-line bg-white text-xs" />
            <input name="tujuan_surat_balasan" value="${esc(p.asal_instansi ? "Dekan / Pimpinan " + p.asal_instansi : "")}" placeholder="Tujuan Surat" class="px-3 py-2 rounded-lg border border-line bg-white text-xs" />
            <input name="link_surat_balasan" type="url" placeholder="Link PDF Surat Balasan (opsional)" class="sm:col-span-2 px-3 py-2 rounded-lg border border-line bg-white text-xs" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Simpan Master &amp; Penempatan</button>
        </div>
      </form>
    `
  );
}

async function submitMasterPlacement(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  payload.terbitkan_surat_balasan = e.target.querySelector('[name="terbitkan_surat_balasan"]').checked;

  const res = await MagangStore.adminSaveMasterAndPlacement(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Data & penempatan ${res.magang_id || payload.magang_id} berhasil disimpan!`, "success");
  } else {
    showAdminToast(res.message || "Gagal menyimpan penempatan.", "error");
  }
}

// 3a. Modal Mutasi Departemen / Pembimbing
function openMutasiModal(magangId) {
  const { db } = adminData;
  const p = getPeserta(magangId);
  const cur = getActivePlacement(magangId);
  const prd = db.periodeMagang.find(x => x.magang_id === magangId);
  const lapList = db.ref_pembimbing.filter(pb => pb.peran === "Lapangan");

  openAdminModal(
    `Mutasi Penempatan • ${magangId}`,
    `Pindah Departemen / Pembimbing — ${p?.nama_lengkap}`,
    `
      <form onsubmit="submitMutasiModal(event, '${esc(magangId)}')" class="space-y-4 text-xs">
        <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
          Baris penempatan aktif saat ini (<b>${esc(cur?.penempatan_id || "-")}</b>) akan diubah menjadi status <b>Mutasi</b>, dan baris baru berstatus <b>Aktif</b> akan ditambahkan ke <code>penempatan_magang</code>. Kuota divisi otomatis terhitung ulang.
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Divisi Tujuan Baru *</label>
            <select name="divisi_id" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm">
              ${db.ref_divisi.map(d => `<option value="${esc(d.divisi_id)}" ${cur?.divisi_id === d.divisi_id ? "selected" : ""}>${esc(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks} • ${d.status_buka})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Pembimbing Lapangan Baru *</label>
            <select name="pembimbing_lapangan_id" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm">
              ${lapList.map(pb => `<option value="${esc(pb.pembimbing_id)}" ${cur?.pembimbing_lapangan_id === pb.pembimbing_id ? "selected" : ""}>${esc(pb.nama_lengkap)} (${esc(pb.divisi_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Section Baru</label>
            <input name="section" value="${esc(p?.Section || "")}" placeholder="Contoh: Data Analytics" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Efektif Mutasi *</label>
            <input name="tanggal_mulai" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>
        <input type="hidden" name="tanggal_selesai" value="${esc(prd?.periode_selesai || cur?.tanggal_selesai || "")}" />
        <div>
          <label class="block font-bold text-ink mb-1">Alasan / Catatan Mutasi *</label>
          <input name="catatan_mutasi" required placeholder="Contoh: Rotasi lintas divisi proyek ERP" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Proses Mutasi</button>
        </div>
      </form>
    `
  );
}

async function submitMutasiModal(e, magangId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.adminMutatePlacement({
    magang_id: magangId,
    divisi_id: fd.get("divisi_id"),
    pembimbing_lapangan_id: fd.get("pembimbing_lapangan_id"),
    section: fd.get("section"),
    tanggal_mulai: fd.get("tanggal_mulai"),
    tanggal_selesai: fd.get("tanggal_selesai"),
    catatan_mutasi: fd.get("catatan_mutasi")
  });
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Mutasi berhasil! Penempatan baru ${res.penempatan_id || ""} kini Aktif.`, "success");
  } else {
    showAdminToast(res.message || "Gagal memproses mutasi.", "error");
  }
}

// 3b. Modal Perpanjangan Periode
function openExtendModal(magangId) {
  const p = getPeserta(magangId);
  const prd = adminData.db.periodeMagang.find(x => x.magang_id === magangId);
  if (!prd) return;

  openAdminModal(
    `Perpanjangan Periode • ${prd.periode_id}`,
    `Perpanjang Masa Magang — ${p?.nama_lengkap}`,
    `
      <form onsubmit="submitExtendModal(event, '${esc(magangId)}')" class="space-y-4 text-xs">
        <div class="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-line">
          <div><span class="text-ink-subtle">Mulai:</span> <b>${formatDateID(prd.periode_mulai)}</b></div>
          <div><span class="text-ink-subtle">Selesai Saat Ini:</span> <b>${formatDateID(prd.periode_selesai)}</b></div>
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">Tanggal Selesai Baru *</label>
          <input name="periode_selesai" type="date" required value="${esc(prd.periode_selesai)}" min="${esc(prd.periode_mulai)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm" />
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">Keterangan / Alasan Perpanjangan *</label>
          <input name="keterangan_status" required placeholder="Contoh: Perpanjangan 1 bulan atas permintaan user departemen" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-bold cursor-pointer">Simpan Perpanjangan</button>
        </div>
      </form>
    `
  );
}

async function submitExtendModal(e, magangId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.adminExtendPeriod({
    magang_id: magangId,
    periode_selesai: fd.get("periode_selesai"),
    keterangan_status: fd.get("keterangan_status")
  });
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast("Periode magang berhasil diperpanjang!", "success");
  }
}

// 3c. Modal Jadwal Kegiatan
function openScheduleModal(defaultMagangId) {
  const { db } = adminData;
  openAdminModal(
    "Sheet: jadwal_kegiatan",
    "Tambah Jadwal Orientasi / Pelatihan / Evaluasi / Presentasi",
    `
      <form onsubmit="submitScheduleModal(event)" class="space-y-3.5 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Peserta *</label>
            <select name="magang_id" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === defaultMagangId ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kategori *</label>
            <select name="kategori" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              <option value="Onboarding">Onboarding</option>
              <option value="Pelatihan">Pelatihan</option>
              <option value="Evaluasi">Evaluasi</option>
              <option value="Presentasi">Presentasi</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Nama Kegiatan *</label>
            <input name="nama_kegiatan" required placeholder="Contoh: Sesi Induksi K3 & Orientasi Site" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Mulai *</label>
            <input name="tanggal_mulai" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Selesai *</label>
            <input name="tanggal_selesai" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">PIC / Pembimbing</label>
            <select name="pic" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${db.ref_pembimbing.map(pb => `<option value="${esc(pb.pembimbing_id)}">${esc(pb.nama_lengkap)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Lokasi / Link Meeting *</label>
            <input name="lokasi_link" required placeholder="Ruang Meeting atau https://meet.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">Catatan</label>
          <input name="catatan" placeholder="Materi atau persiapan peserta" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Simpan Jadwal</button>
        </div>
      </form>
    `
  );
}

async function submitScheduleModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  const res = await MagangStore.adminSaveSchedule(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Jadwal ${res.jadwal_id || ""} berhasil ditambahkan!`, "success");
  }
}

// 4. Simulasi, Rekonsiliasi & Pencairan Uang Saku (+ Draft Lampiran Finance)
function updateSimField(key, val) {
  simUangSaku[key] = val;
  renderAdminView();
}

async function saveSimToUangSaku() {
  const { db } = adminData;
  ensureSimState(db);
  const analysis = FinanceLogbookDraft.analyzeMonthlyAttendance(
    db, simUangSaku.magang_id, simUangSaku.periode_bulan, simUangSaku.workWeekMode
  );
  const countedDays = analysis.approvedDays + (simUangSaku.includePending ? analysis.pendingDays : 0);
  const existing = db.uangSaku.find(u => u.magang_id === simUangSaku.magang_id && u.periode_bulan === simUangSaku.periode_bulan);

  const simP = getPeserta(simUangSaku.magang_id);
  const payload = {
    pencairan_id: existing?.pencairan_id || "",
    surat_id: existing?.surat_id || "",
    magang_id: simUangSaku.magang_id,
    periode_bulan: simUangSaku.periode_bulan,
    tarif_per_hari: simUangSaku.tarif_per_hari,
    hari_hadir_valid: countedDays,
    biaya_makan: simUangSaku.biaya_makan,
    biaya_mcu: simUangSaku.biaya_mcu,
    potongan: simUangSaku.potongan,
    metode_bayar: simUangSaku.metode_bayar || "Transfer",
    status_bayar: existing?.status_bayar === "Dibayar" ? "Dibayar" : (countedDays > 0 ? "Siap Bayar" : "Draft"),
    nomor_pani_payment: existing?.nomor_pani_payment || suggestPaniPaymentNo(simUangSaku.periode_bulan, db.uangSaku),
    progress_bayar: existing?.progress_bayar || "Submit HR Admin",
    company: existing?.company || "GSM",
    program_magang: existing?.program_magang || simP?.asal_instansi || "",
    departemen_bayar: existing?.departemen_bayar || simP?.Departemen || "",
    submit_hr_date: existing?.submit_hr_date || MagangStore.todayISO(),
    kategori_bayar: existing?.kategori_bayar || "Uang Saku",
    catatan_bayar: `Rekap logbook ${analysis.periodeLabel}: ${analysis.approvedDays} valid, ${analysis.absentWorkDays} tidak masuk`
  };

  const res = await MagangStore.adminSaveUangSaku(payload);
  if (res.success) {
    reloadAdmin();
    showAdminToast(`Simulasi ${analysis.periodeLabel} disimpan ke Daftar Pencairan (${countedDays} hari hadir)!`, "success");
  }
}

function buildFinanceDraftPayload(magangId, periodeBulan, overrides) {
  const { db } = adminData;
  const peserta = getPeserta(magangId);
  const pnm = db.penempatan_magang.find(x => x.magang_id === magangId && x.status_penempatan === "Aktif")
    || db.penempatan_magang.find(x => x.magang_id === magangId);
  const divisi = pnm ? db.ref_divisi.find(d => d.divisi_id === pnm.divisi_id) : null;
  const mentor = pnm ? db.ref_pembimbing.find(pb => pb.pembimbing_id === pnm.pembimbing_lapangan_id) : null;
  const periode = db.periodeMagang.find(x => x.magang_id === magangId) || null;
  const workWeekMode = overrides.workWeekMode || simUangSaku.workWeekMode || "5";
  const includePending = Boolean(overrides.includePending);

  const analysis = FinanceLogbookDraft.analyzeMonthlyAttendance(db, magangId, periodeBulan, workWeekMode);
  const hariHadir = overrides.hari_hadir_valid !== undefined
    ? Number(overrides.hari_hadir_valid)
    : (analysis.approvedDays + (includePending ? analysis.pendingDays : 0));

  const calc = FinanceLogbookDraft.calculateAllowance({
    tarif_per_hari: overrides.tarif_per_hari ?? 50000,
    hari_hadir_valid: hariHadir,
    biaya_makan: overrides.biaya_makan ?? 0,
    biaya_mcu: overrides.biaya_mcu ?? 0,
    potongan: overrides.potongan ?? 0
  });

  const signaturesMap = {};
  analysis.logs.forEach(l => {
    const meta = MagangStore.getLogbookMeta(l.log_id);
    if (meta && meta.signature) signaturesMap[l.log_id] = meta.signature;
  });

  return {
    peserta, divisi, mentor, periode, analysis, calc,
    pencairan: overrides.pencairan || null,
    includePending,
    nomorReferensi: overrides.nomorReferensi || "",
    hrName: overrides.hrName || "Team L&D",
    hrTitle: overrides.hrTitle || "Learning & Development",
    verifName: overrides.verifName || "Superintendent L&D",
    verifTitle: overrides.verifTitle || "Learning & Development",
    financeLabel: overrides.financeLabel || "Team Finance",
    financeTitle: overrides.financeTitle || "PT Pani Bersama Tambang",
    catatanTambahan: overrides.catatanTambahan || "",
    signaturesMap
  };
}

function openFinanceDraftFromSim() {
  const { db } = adminData;
  ensureSimState(db);
  const existing = db.uangSaku.find(u => u.magang_id === simUangSaku.magang_id && u.periode_bulan === simUangSaku.periode_bulan) || null;
  openFinanceDraftConfigModal(simUangSaku.magang_id, simUangSaku.periode_bulan, {
    pencairan: existing,
    tarif_per_hari: simUangSaku.tarif_per_hari,
    biaya_makan: simUangSaku.biaya_makan,
    biaya_mcu: simUangSaku.biaya_mcu,
    potongan: simUangSaku.potongan,
    workWeekMode: simUangSaku.workWeekMode,
    includePending: simUangSaku.includePending,
    catatanTambahan: existing?.catatan_bayar || ""
  });
}

function openFinanceDraftFromPencairan(pencairanId) {
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  if (!u) return;
  openFinanceDraftConfigModal(u.magang_id, u.periode_bulan, {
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
}

function openFinanceDraftConfigModal(magangId, periodeBulan, overrides) {
  const payload = buildFinanceDraftPayload(magangId, periodeBulan, overrides);
  const defaultRef = `FIN-US/${periodeBulan}/${(magangId || "MGN").replace(/^MGN-/, "")}`;
  window.__pendingFinanceDraftOverrides = { magangId, periodeBulan, overrides };

  openAdminModal(
    `Draft Lampiran Finance • ${payload.analysis.periodeLabel}`,
    `Lampiran Logbook & Transfer — ${payload.peserta?.nama_lengkap || magangId}`,
    `
      <form onsubmit="submitGenerateFinanceDraft(event)" class="space-y-4 text-xs">
        <div class="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-ink">${esc(payload.peserta?.nama_lengkap)} (${esc(magangId)})</span>
            <span class="font-headline text-base font-bold text-tertiary">${formatRupiah(payload.calc.totalBayar)}</span>
          </div>
          <p class="text-ink-muted">Rekening: <b>${esc(payload.peserta?.no_rekening || "⚠️ Belum diisi di Biodata")}</b></p>
          <p class="text-[11px] text-ink-muted">Kehadiran Logbook: <b>${payload.analysis.approvedDays} masuk valid</b> • ${payload.analysis.absentWorkDays} tidak masuk (dari ${payload.analysis.workingDaysTotal} hari kerja) • ${payload.analysis.logs.length} entri terlampir.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Referensi Lampiran</label>
            <input name="nomorReferensi" value="${esc(defaultRef)}" required class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Disiapkan Oleh</label>
            <input name="hrName" value="Team L&amp;D" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Diverifikasi Oleh</label>
            <input name="verifName" value="Superintendent L&amp;D" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Disetujui &amp; Diproses Oleh</label>
            <input name="financeLabel" value="Team Finance" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Catatan Tambahan untuk Finance (Opsional)</label>
            <input name="catatanTambahan" value="${esc(overrides.catatanTambahan || "")}" placeholder="Contoh: Mohon diproses transfer uang saku magang periode berjalan" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">print</span>
            Generate &amp; Cetak Draft Finance (PDF)
          </button>
        </div>
      </form>
    `
  );
}

function submitGenerateFinanceDraft(e) {
  e.preventDefault();
  const ctx = window.__pendingFinanceDraftOverrides;
  if (!ctx) return;
  const fd = new FormData(e.target);
  const fullData = buildFinanceDraftPayload(ctx.magangId, ctx.periodeBulan, Object.assign({}, ctx.overrides, {
    nomorReferensi: String(fd.get("nomorReferensi") || "").trim(),
    hrName: String(fd.get("hrName") || "").trim(),
    verifName: String(fd.get("verifName") || "").trim(),
    financeLabel: String(fd.get("financeLabel") || "").trim(),
    catatanTambahan: String(fd.get("catatanTambahan") || "").trim()
  }));
  closeAdminModal();
  FinanceLogbookDraft.openFinanceDraftWindow(fullData);
}

async function syncValidDaysFromLogbook(pencairanId, validDays) {
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  if (!u) return;
  const res = await MagangStore.adminSaveUangSaku(Object.assign({}, u, {
    hari_hadir_valid: validDays,
    catatan_bayar: `Disinkronkan dari ${validDays} logbook Disetujui`
  }));
  if (res.success) {
    reloadAdmin();
    showAdminToast(`Hari hadir valid ${pencairanId} disinkronkan ke ${validDays} hari.`, "success");
  }
}

async function quickUpdateProgressUangSaku(pencairanId, nextProgress) {
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  if (!u) return;
  const nextStatus = nextProgress === "Transfer" ? "Dibayar" : (nextProgress === "Waiting For Payment" ? "Siap Bayar" : "Draft");
  const res = await MagangStore.adminSaveUangSaku(Object.assign({}, u, {
    progress_bayar: nextProgress,
    status_bayar: nextStatus
  }));
  if (res.success) {
    reloadAdmin();
    showAdminToast(`Progress ${u.nomor_pani_payment || pencairanId} → ${nextProgress}`, "success");
  }
}

async function quickAdvanceUangSaku(pencairanId, nextStatus) {
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  if (!u) return;
  const res = await MagangStore.adminSaveUangSaku(Object.assign({}, u, { status_bayar: nextStatus }));
  if (res.success) {
    reloadAdmin();
    showAdminToast(`Status ${pencairanId} diubah menjadi ${nextStatus}.`, "success");
  }
}

function openUangSakuModal(pencairanId) {
  const { db } = adminData;
  const u = pencairanId ? db.uangSaku.find(x => x.pencairan_id === pencairanId) : null;
  const defaultMid = u?.magang_id || db.peserta_magang[0]?.magang_id || "";
  const defaultPeserta = getPeserta(defaultMid);
  const defaultPeriod = u?.periode_bulan || MagangStore.todayISO().slice(0, 7);
  const defaultProgress = u ? getProgressOfUangSaku(u) : "Submit HR Admin";
  const defaultPaniNo = u?.nomor_pani_payment || suggestPaniPaymentNo(defaultPeriod, db.uangSaku);

  openAdminModal(
    u ? `Edit Pencairan • ${u.pencairan_id}` : "Pani Payment • Pengajuan Uang Saku",
    u ? `Kelola Pembayaran — ${defaultPeserta?.nama_lengkap || u.magang_id}` : "Buat Pengajuan Pembayaran Uang Saku Baru",
    `
      <form id="form-us" onsubmit="submitUangSakuModal(event)" class="space-y-4 text-xs">
        <input type="hidden" name="pencairan_id" value="${esc(u?.pencairan_id || "")}" />
        <input type="hidden" name="surat_id" value="${esc(u?.surat_id || "")}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Pani Payment *</label>
            <input name="nomor_pani_payment" required value="${esc(defaultPaniNo)}" placeholder="PANI/EXP/26/12/7260" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-bold tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Progress Approval *</label>
            <select name="progress_bayar" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-bold">
              ${PAYMENT_PROGRESS_STAGES.map(st => `<option value="${st}" ${defaultProgress === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Company *</label>
            <select name="company" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
              ${PAYMENT_COMPANIES.map(c => `<option value="${c}" ${(u?.company || "GSM") === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kategori Pembayaran *</label>
            <select name="kategori_bayar" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
              ${PAYMENT_CATEGORIES.map(k => `<option value="${k}" ${(u?.kategori_bayar || "Uang Saku") === k ? "selected" : ""}>${k}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Peserta *</label>
            <select name="magang_id" id="us-magang-id" onchange="autoFillApprovedDaysHint()" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === defaultMid ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Periode Bulan (YYYY-MM) *</label>
            <input name="periode_bulan" id="us-periode" type="month" onchange="autoFillApprovedDaysHint()" required value="${esc(defaultPeriod)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Program Magang / Instansi</label>
            <input name="program_magang" value="${esc(u?.program_magang || defaultPeserta?.asal_instansi || "")}" placeholder="Contoh: PPDN Pohuwato / SMK 1 Marisa" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Departemen</label>
            <input name="departemen_bayar" value="${esc(u?.departemen_bayar || defaultPeserta?.Departemen || "")}" placeholder="Contoh: HR, TS, EA, ITC, Processing" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tarif per Hari (Rp) *</label>
            <input name="tarif_per_hari" type="number" oninput="updateUsPreview()" required value="${esc(u?.tarif_per_hari ?? 50000)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="font-bold text-ink">Hari Hadir Valid *</label>
              <button type="button" onclick="applyLogbookDaysToInput()" id="us-log-hint" class="text-[11px] font-bold text-primary hover:underline cursor-pointer">Ambil dari Logbook</button>
            </div>
            <input name="hari_hadir_valid" id="us-hari" type="number" oninput="updateUsPreview()" required value="${esc(u?.hari_hadir_valid ?? 0)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Biaya Makan (Rp)</label>
            <input name="biaya_makan" type="number" oninput="updateUsPreview()" value="${esc(u?.biaya_makan ?? 0)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Biaya MCU (Rp)</label>
            <input name="biaya_mcu" type="number" oninput="updateUsPreview()" value="${esc(u?.biaya_mcu ?? 0)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Potongan (Rp)</label>
            <input name="potongan" type="number" oninput="updateUsPreview()" value="${esc(u?.potongan ?? 0)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Metode Bayar &amp; Tanggal Submit HR</label>
            <div class="grid grid-cols-2 gap-1.5">
              <select name="metode_bayar" class="px-2 py-2 rounded-lg border border-line bg-white text-xs">
                ${["Transfer", "Tunai"].map(m => `<option value="${m}" ${(u?.metode_bayar || "Transfer") === m ? "selected" : ""}>${m}</option>`).join("")}
              </select>
              <input name="submit_hr_date" type="date" value="${esc(u?.submit_hr_date || MagangStore.todayISO())}" class="px-2 py-2 rounded-lg border border-line text-xs" />
            </div>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Transfer / Bayar</label>
            <input name="tanggal_bayar" type="date" value="${esc(u?.tanggal_bayar || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Uraian / Catatan Pembayaran</label>
            <input name="catatan_bayar" value="${esc(u?.catatan_bayar || "")}" placeholder="Uang saku peserta magang periode..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>

        <div class="p-3.5 rounded-xl bg-primary-light/60 border border-amber-200 flex items-center justify-between">
          <span class="font-bold text-ink">Total Nominal Bayar</span>
          <span id="us-total-preview" class="font-headline text-lg font-bold text-primary tabular-nums">Rp 0</span>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Simpan Pencairan</button>
        </div>
      </form>
    `
  );
  autoFillApprovedDaysHint();
  updateUsPreview();
}

function autoFillApprovedDaysHint() {
  const mid = document.getElementById("us-magang-id")?.value;
  const per = document.getElementById("us-periode")?.value;
  const btn = document.getElementById("us-log-hint");
  if (!mid || !btn) return;
  const stats = getLogStats(mid, per);
  btn.textContent = `Logbook Disetujui: ${stats.disetujuiMonth} hr (Klik isi)`;
  btn.dataset.days = String(stats.disetujuiMonth);
}

function applyLogbookDaysToInput() {
  const btn = document.getElementById("us-log-hint");
  const input = document.getElementById("us-hari");
  if (btn && input) {
    input.value = btn.dataset.days || "0";
    updateUsPreview();
  }
}

function updateUsPreview() {
  const form = document.getElementById("form-us");
  if (!form) return;
  const val = name => Number(form.querySelector(`[name="${name}"]`)?.value || 0);
  const total = (val("tarif_per_hari") * val("hari_hadir_valid")) + val("biaya_makan") + val("biaya_mcu") - val("potongan");
  document.getElementById("us-total-preview").textContent = formatRupiah(total);
}

async function submitUangSakuModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  const res = await MagangStore.adminSaveUangSaku(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Pencairan ${res.pencairan_id || ""} tersimpan${res.surat_id ? ` & terhubung ke ${res.surat_id}` : ""}!`, "success");
  }
}

function openPayModal(pencairanId) {
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  if (!u) return;
  const p = getPeserta(u.magang_id);
  const defaultKw = `KW-${u.periode_bulan}-${u.pencairan_id.replace("PYR-", "")}`;

  openAdminModal(
    `Proses Pembayaran • ${u.pencairan_id}`,
    `Konfirmasi Dibayar & Terbitkan Tanda Terima`,
    `
      <form onsubmit="submitPayModal(event, '${esc(u.pencairan_id)}')" class="space-y-4 text-xs">
        <div class="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
          <p class="font-bold text-ink">${esc(p?.nama_lengkap)} • Periode ${esc(u.periode_bulan)}</p>
          <p>Nominal: <b class="text-tertiary text-sm">${formatRupiah(u.total_bayar)}</b> (${esc(u.metode_bayar)} • ${esc(p?.no_rekening || "-")})</p>
          <p class="text-[11px] text-ink-muted">Menyimpan form ini akan mengubah status menjadi <b>Dibayar</b> dan otomatis membuat baris <b>Tanda Terima Uang Saku</b> di <code>surat_menyurat</code> tertaut ke <code>${esc(u.pencairan_id)}</code>.</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Bayar *</label>
            <input name="tanggal_bayar" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Kwitansi Tanda Terima *</label>
            <input name="nomor_kwitansi" required value="${esc(defaultKw)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Link File PDF Bukti/Kwitansi Drive (Opsional)</label>
            <input name="link_kwitansi" type="url" placeholder="https://drive.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary text-white font-bold cursor-pointer">Konfirmasi Dibayar &amp; Terbitkan Kwitansi</button>
        </div>
      </form>
    `
  );
}

async function submitPayModal(e, pencairanId) {
  e.preventDefault();
  const u = adminData.db.uangSaku.find(x => x.pencairan_id === pencairanId);
  const fd = new FormData(e.target);
  const res = await MagangStore.adminSaveUangSaku(Object.assign({}, u, {
    status_bayar: "Dibayar",
    progress_bayar: "Transfer",
    tanggal_bayar: fd.get("tanggal_bayar"),
    nomor_kwitansi: fd.get("nomor_kwitansi"),
    link_kwitansi: fd.get("link_kwitansi")
  }));
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Pencairan ${pencairanId} DIBAYAR & Tanda Terima (${res.surat_id}) berhasil diterbitkan!`, "success");
  }
}

// 2b. Modal Generate Perjanjian / Kontrak Magang (TTD Offline + Materai 10.000)
function openKontrakMagangModal(magangId) {
  const { db } = adminData;
  const targetId = magangId || db.peserta_magang[0]?.magang_id || "";
  const p = getPeserta(targetId) || {};
  const prd = db.periodeMagang.find(x => x.magang_id === targetId) || {};
  const pnm = getActivePlacement(targetId);
  const div = pnm ? getDivisi(pnm.divisi_id) : null;
  const us = db.uangSaku.find(u => u.magang_id === targetId);

  const defaultStart = prd.periode_mulai || p["Doh/Mulai"] || MagangStore.todayISO();
  const defaultEnd = prd.periode_selesai || "";
  const defaultDurasi = KontrakMagangGenerator.computeDurationLabel(defaultStart, defaultEnd);
  const defaultNo = KontrakMagangGenerator.generateDefaultContractNo(targetId, "GSM");
  const defaultTarif = Number(us?.tarif_per_hari || 50000);

  openAdminModal(
    "Perjanjian Magang • Siap TTD Offline (Rangkap 2 + Materai)",
    "Generate Kontrak Magang — " + (p.nama_lengkap || "Peserta"),
    `
      <form id="form-kontrak-gen" onsubmit="submitKontrakMagang(event)" class="space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Pilih Peserta Magang *</label>
            <select name="magang_id" onchange="openKontrakMagangModal(this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
              ${db.peserta_magang.map(x => `<option value="${esc(x.magang_id)}" ${x.magang_id === targetId ? "selected" : ""}>${esc(x.nama_lengkap)} (${esc(x.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Entitas Perusahaan</label>
            <select name="entity" id="km-entity" onchange="onKontrakEntityChange('${esc(targetId)}')" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
              <option value="GSM" selected>PT. Gorontalo Sejahtera Mining (GSM)</option>
              <option value="PBT">PT. Pani Bersama Tambang (MGR)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Perjanjian *</label>
            <input name="nomor_perjanjian" id="km-nomor" required value="${esc(defaultNo)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-bold" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">NIK KTP Peserta *</label>
            <input name="nik" required value="${esc(p.nim_nis || "")}" placeholder="Contoh: 3217032203050004" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Departemen Penempatan *</label>
            <input name="departemen" required value="${esc(div?.nama_divisi || p.Departemen || "Technical Service")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Alamat Lengkap Peserta *</label>
            <textarea name="alamat_lengkap" rows="2" required placeholder="Dusun/Jl., RT/RW, Desa/Kel., Kec., Kab./Kota, Provinsi" class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(p.AlamatLengkap || p.Asal || "")}</textarea>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Mulai *</label>
            <input name="periode_mulai" id="km-start" type="date" required value="${esc(defaultStart)}" onchange="updateKontrakDurasi()" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Selesai *</label>
            <input name="periode_selesai" id="km-end" type="date" required value="${esc(defaultEnd)}" onchange="updateKontrakDurasi()" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Jangka Waktu *</label>
            <input name="jangka_waktu" id="km-durasi" required value="${esc(defaultDurasi)}" placeholder="Contoh: 1 Bulan / 3 Bulan" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Uang Saku per Kehadiran (Rp) *</label>
            <input name="uang_saku_harian" id="km-tarif" type="number" min="0" step="5000" required value="${esc(defaultTarif)}" oninput="updateKontrakTerbilang()" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-bold tabular-nums" />
            <p id="km-terbilang" class="text-[11px] text-tertiary italic mt-1"></p>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kota &amp; Tanggal Perjanjian</label>
            <div class="grid grid-cols-2 gap-1.5">
              <input name="kota_dibuat" value="Marisa" class="px-2.5 py-2 rounded-lg border border-line text-xs" />
              <input name="tanggal_perjanjian" type="date" value="${MagangStore.todayISO()}" class="px-2 py-2 rounded-lg border border-line text-xs" />
            </div>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Pihak Pertama (HR Manager)</label>
            <div class="grid grid-cols-2 gap-1.5">
              <input name="hr_name" value="Adi Firdaus" class="px-2.5 py-2 rounded-lg border border-line text-xs font-bold" />
              <input name="hr_jabatan" value="HR Manager" class="px-2.5 py-2 rounded-lg border border-line text-xs" />
            </div>
          </div>
        </div>

        <label class="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-line cursor-pointer">
          <input type="checkbox" name="show_materai_guide" class="w-4 h-4 accent-amber-700" />
          <span class="text-xs text-ink">Tampilkan kotak tipis panduan tempat tempel <b>Materai Rp 10.000</b> (opsional)</span>
        </label>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">print</span>
            Generate &amp; Cetak Kontrak (TTD Offline)
          </button>
        </div>
      </form>
    `
  );
  updateKontrakTerbilang();
}

function onKontrakEntityChange(magangId) {
  const ent = document.getElementById("km-entity")?.value || "GSM";
  const noInput = document.getElementById("km-nomor");
  if (noInput) {
    noInput.value = KontrakMagangGenerator.generateDefaultContractNo(magangId, ent);
  }
}

function updateKontrakDurasi() {
  const s = document.getElementById("km-start")?.value;
  const e = document.getElementById("km-end")?.value;
  const d = document.getElementById("km-durasi");
  if (s && e && d) d.value = KontrakMagangGenerator.computeDurationLabel(s, e);
}

function updateKontrakTerbilang() {
  const val = Number(document.getElementById("km-tarif")?.value || 0);
  const el = document.getElementById("km-terbilang");
  if (el) el.textContent = `Terbilang: (${KontrakMagangGenerator.terbilangLower(val)} rupiah) per kehadiran`;
}

function submitKontrakMagang(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const magangId = String(fd.get("magang_id") || "");
  const p = getPeserta(magangId) || {};
  closeAdminModal();
  KontrakMagangGenerator.openContractWindow({
    magang_id: magangId,
    entity: String(fd.get("entity") || "GSM"),
    nomor_perjanjian: String(fd.get("nomor_perjanjian") || "").trim(),
    nama_lengkap: p.nama_lengkap || magangId,
    nik: String(fd.get("nik") || "").trim(),
    alamat_lengkap: String(fd.get("alamat_lengkap") || "").trim(),
    departemen: String(fd.get("departemen") || "").trim(),
    periode_mulai: String(fd.get("periode_mulai") || ""),
    periode_selesai: String(fd.get("periode_selesai") || ""),
    jangka_waktu: String(fd.get("jangka_waktu") || "").trim(),
    uang_saku_harian: Number(fd.get("uang_saku_harian") || 0),
    kota_dibuat: String(fd.get("kota_dibuat") || "Marisa").trim(),
    tanggal_perjanjian: String(fd.get("tanggal_perjanjian") || MagangStore.todayISO()),
    hr_name: String(fd.get("hr_name") || "Adi Firdaus").trim(),
    hr_jabatan: String(fd.get("hr_jabatan") || "HR Manager").trim(),
    show_materai_guide: fd.get("show_materai_guide") === "on"
  });
}

// 5a. Modal Generate Sertifikat Magang Resmi (2 Halaman A4 Landscape)
let pendingCertSigDataUrl = "";

function openSertifikatMagangModal(magangId) {
  const { db } = adminData;
  const targetId = magangId || db.peserta_magang[0]?.magang_id || "";
  pendingCertSigDataUrl = "";

  const p = getPeserta(targetId) || {};
  const prd = db.periodeMagang.find(x => x.magang_id === targetId) || {};
  const pnm = db.penempatan_magang.find(x => x.magang_id === targetId && x.status_penempatan === "Aktif")
    || db.penempatan_magang.find(x => x.magang_id === targetId) || {};
  const div = db.ref_divisi.find(d => d.divisi_id === pnm.divisi_id) || {};
  const nil = db.penilaian.find(x => x.magang_id === targetId) || null;
  const srt = db.surat_menyurat.find(s => s.magang_id === targetId && String(s.jenis_surat).toLowerCase() === "sertifikat") || null;

  const scores = SertifikatMagangGenerator.deriveDefault10Scores(nil);
  const defaultNo = srt?.nomor_surat || SertifikatMagangGenerator.generateDefaultCertNo(targetId);

  openAdminModal(
    "Merdeka Copper Gold & Merdeka Gold Resources",
    "Generate Sertifikat Magang (2 Halaman A4 Landscape)",
    `
      <form id="form-cert-gen" onsubmit="submitSertifikatMagang(event)" class="space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Pilih Peserta Magang *</label>
            <select name="magang_id" onchange="openSertifikatMagangModal(this.value)" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm font-semibold">
              ${db.peserta_magang.map(x => `<option value="${esc(x.magang_id)}" ${x.magang_id === targetId ? "selected" : ""}>${esc(x.nama_lengkap)} (${esc(x.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Sertifikat *</label>
            <input name="nomor_sertifikat" required value="${esc(defaultNo)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-bold" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">NIM / ID di Sertifikat *</label>
            <input name="nim_nis" required value="${esc(p.nim_nis || p.magang_id || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Instansi Pendidikan *</label>
            <input name="asal_instansi" required value="${esc(p.asal_instansi || "")}" placeholder="Contoh: Universitas Diponegoro" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Divisi *</label>
            <input name="divisi" required value="${esc(div.unit_kerja || div.nama_divisi || p.Departemen || "Processing")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Departemen *</label>
            <input name="departemen" required value="${esc(div.nama_divisi || p.Departemen || "Processing")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Mulai *</label>
            <input name="periode_mulai" type="date" required value="${esc(prd.periode_mulai || p["Doh/Mulai"] || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal Selesai *</label>
            <input name="periode_selesai" type="date" required value="${esc(prd.periode_selesai || MagangStore.todayISO())}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kota &amp; Tanggal Terbit</label>
            <div class="grid grid-cols-2 gap-1.5">
              <input name="kota_terbit" value="Gorontalo" class="px-2.5 py-2 rounded-lg border border-line text-xs" />
              <input name="tanggal_terbit" type="date" value="${MagangStore.todayISO()}" class="px-2 py-2 rounded-lg border border-line text-xs" />
            </div>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Penandatangan &amp; Jabatan</label>
            <div class="grid grid-cols-2 gap-1.5">
              <input name="signer_name" value="ADI FIRDAUS" class="px-2.5 py-2 rounded-lg border border-line text-xs font-bold" />
              <input name="signer_title" value="Human Resources Manager" class="px-2 py-2 rounded-lg border border-line text-xs" />
            </div>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Scan Tanda Tangan (PNG/JPG Transparan, Opsional)</label>
            <input type="file" accept="image/*" onchange="handleCertSigUpload(event)" class="w-full text-xs text-ink-muted file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-amber-50 file:text-primary file:font-bold" />
          </div>
        </div>

        <!-- Halaman 2: 10 Kriteria Penilaian -->
        <div class="border border-line rounded-xl p-3 bg-slate-50/70 space-y-2">
          <div class="flex items-center justify-between">
            <p class="font-bold text-ink">Halaman 2 — 10 Kriteria Penilaian (Otomatis Hitung Rata-rata &amp; Predikat)</p>
            <span id="cert-avg-preview" class="px-2 py-0.5 rounded-full bg-teal-50 text-tertiary border border-teal-200 font-bold"></span>
          </div>
          <div class="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            ${SertifikatMagangGenerator.CERT_CRITERIA.map((lbl, idx) => `
              <div class="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                <span class="text-[11px] text-ink">${idx + 1}. ${esc(lbl)}</span>
                <input name="score_${idx}" type="number" min="0" max="100" value="${esc(scores[idx])}" oninput="updateCertAvgPreview()" class="w-16 px-2 py-1 rounded border border-line text-center font-bold tabular-nums" />
              </div>
            `).join("")}
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[16px]">print</span>
            Generate &amp; Cetak Sertifikat (2 Hal)
          </button>
        </div>
      </form>
    `
  );
  updateCertAvgPreview();
}

function handleCertSigUpload(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) { pendingCertSigDataUrl = ""; return; }
  const r = new FileReader();
  r.onload = () => { pendingCertSigDataUrl = r.result; };
  r.readAsDataURL(file);
}

function updateCertAvgPreview() {
  const form = document.getElementById("form-cert-gen");
  const el = document.getElementById("cert-avg-preview");
  if (!form || !el) return;
  let sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(form.querySelector(`[name="score_${i}"]`)?.value || 0);
  const avg = Math.round((sum / 10) * 10) / 10;
  el.textContent = `Rata-rata: ${avg} (${SertifikatMagangGenerator.scoreToLetter(avg)} — ${SertifikatMagangGenerator.scoreToPredikat(avg)})`;
}

function submitSertifikatMagang(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const magangId = String(fd.get("magang_id") || "");
  const p = getPeserta(magangId) || {};
  const scores = [];
  for (let i = 0; i < 10; i++) scores.push(Number(fd.get(`score_${i}`) || 0));

  closeAdminModal();
  SertifikatMagangGenerator.openCertificateWindow({
    magang_id: magangId,
    nama_lengkap: p.nama_lengkap || magangId,
    nim_nis: String(fd.get("nim_nis") || "").trim(),
    asal_instansi: String(fd.get("asal_instansi") || "").trim(),
    divisi: String(fd.get("divisi") || "").trim(),
    departemen: String(fd.get("departemen") || "").trim(),
    periode_mulai: String(fd.get("periode_mulai") || ""),
    periode_selesai: String(fd.get("periode_selesai") || ""),
    kota_terbit: String(fd.get("kota_terbit") || "Gorontalo").trim(),
    tanggal_terbit: String(fd.get("tanggal_terbit") || MagangStore.todayISO()),
    nomor_sertifikat: String(fd.get("nomor_sertifikat") || "").trim(),
    signer_name: String(fd.get("signer_name") || "ADI FIRDAUS").trim(),
    signer_title: String(fd.get("signer_title") || "Human Resources Manager").trim(),
    signature_data_url: pendingCertSigDataUrl,
    scores
  });
}

// 5b. Modal Penutupan Magang & Sertifikat
function openCloseModal(magangId) {
  const { db } = adminData;
  const p = getPeserta(magangId);
  const nil = db.penilaian.find(n => n.magang_id === magangId);
  const reqSrt = db.surat_menyurat.find(s => s.magang_id === magangId && ["sertifikat", "surat keterangan selesai"].includes(String(s.jenis_surat).toLowerCase()) && s.status_surat !== "Terbit");

  openAdminModal(
    `Penutupan & Penerbitan Sertifikat • ${magangId}`,
    `Tutup Periode Magang — ${p?.nama_lengkap}`,
    `
      <form onsubmit="submitCloseModal(event, '${esc(magangId)}')" class="space-y-4 text-xs">
        <input type="hidden" name="surat_id" value="${esc(reqSrt?.surat_id || "")}" />
        <div class="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
          <p class="font-bold text-ink">Verifikasi Penilaian Mentor: <span class="text-tertiary">LENGKAP (Nilai Akhir ${esc(nil?.nilai_akhir)})</span></p>
          <p class="text-[11px] text-ink-muted">Catatan Mentor: "${esc(nil?.catatan_akhir || "-")}"</p>
          <p class="text-[11px] text-ink-muted">Menutup magang akan mengubah <code>periodeMagang</code> &amp; <code>penempatan_magang</code> menjadi <b>Selesai</b> (kuota divisi otomatis berkurang) serta menerbitkan sertifikat.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Jenis Dokumen Akhir</label>
            <select name="jenis_surat" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              <option value="Sertifikat" ${(reqSrt?.jenis_surat || "Sertifikat") === "Sertifikat" ? "selected" : ""}>Sertifikat</option>
              <option value="Surat Keterangan Selesai" ${reqSrt?.jenis_surat === "Surat Keterangan Selesai" ? "selected" : ""}>Surat Keterangan Selesai</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Sertifikat / Surat *</label>
            <input name="nomor_surat" required value="${esc(reqSrt?.nomor_surat && !reqSrt.nomor_surat.includes("Menunggu") ? reqSrt.nomor_surat : `120/HRD-SRT/XII/${new Date().getFullYear()}`)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Tujuan Surat *</label>
            <input name="tujuan_surat" required value="${esc(reqSrt?.tujuan_surat || (p?.asal_instansi ? "Pimpinan " + p.asal_instansi : ""))}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Link Arsip PDF Sertifikat (Google Drive) *</label>
            <input name="link_sertifikat" type="url" required value="${esc(nil?.link_sertifikat || "")}" placeholder="https://drive.google.com/sertifikat-..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary text-white font-bold cursor-pointer">Tutup Periode &amp; Terbitkan Sertifikat</button>
        </div>
      </form>
    `
  );
}

async function submitCloseModal(e, magangId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.adminCloseInternship({
    magang_id: magangId,
    surat_id: fd.get("surat_id"),
    jenis_surat: fd.get("jenis_surat"),
    nomor_surat: fd.get("nomor_surat"),
    tujuan_surat: fd.get("tujuan_surat"),
    link_sertifikat: fd.get("link_sertifikat")
  });
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Periode ${magangId} ditutup (Selesai) & sertifikat resmi diterbitkan!`, "success");
  } else {
    showAdminToast(res.message || "Gagal menutup periode.", "error");
  }
}

// 5b. Modal Terbitkan / Edit Surat
function openSuratModal(suratId, defaultMagangId, defaultJenis) {
  const { db } = adminData;
  const s = suratId ? db.surat_menyurat.find(x => x.surat_id === suratId) : null;
  const mid = s?.magang_id || defaultMagangId || db.peserta_magang[0]?.magang_id || "";

  openAdminModal(
    s ? `Edit / Terbitkan Surat • ${s.surat_id}` : "Terbitkan Surat Baru (surat_menyurat)",
    s ? `Kelola ${s.jenis_surat}` : "Terbitkan Surat Balasan / Pengantar / Sertifikat",
    `
      <form onsubmit="submitSuratModal(event)" class="space-y-3.5 text-xs">
        <input type="hidden" name="surat_id" value="${esc(s?.surat_id || "")}" />
        <input type="hidden" name="pencairan_id" value="${esc(s?.pencairan_id || "")}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Peserta *</label>
            <select name="magang_id" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${db.peserta_magang.map(p => `<option value="${esc(p.magang_id)}" ${p.magang_id === mid ? "selected" : ""}>${esc(p.nama_lengkap)} (${esc(p.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Jenis Surat *</label>
            <select name="jenis_surat" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${["Balasan", "Pengantar", "Tanda Terima Uang Saku", "Surat Keterangan Selesai", "Sertifikat"].map(j =>
                `<option value="${j}" ${(s?.jenis_surat || defaultJenis || "Balasan") === j ? "selected" : ""}>${j}</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nomor Surat *</label>
            <input name="nomor_surat" required value="${esc(s?.nomor_surat && !s.nomor_surat.includes("Menunggu") ? s.nomor_surat : "")}" placeholder="Contoh: 047/HRD-BAL/XII/2026" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Status Surat</label>
            <select name="status_surat" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${["Draft", "Diproses", "Terbit"].map(st => `<option value="${st}" ${(s?.status_surat || "Terbit") === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Tujuan Surat *</label>
            <input name="tujuan_surat" required value="${esc(s?.tujuan_surat || "")}" placeholder="Contoh: Dekan Fakultas Teknik UNG" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Link File PDF (Google Drive)</label>
            <input name="link_file_pdf" type="url" value="${esc(s?.link_file_pdf || "")}" placeholder="https://drive.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Simpan &amp; Terbitkan</button>
        </div>
      </form>
    `
  );
}

async function submitSuratModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  const res = await MagangStore.adminPublishSurat(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Surat ${res.surat_id || ""} berhasil disimpan (${payload.status_surat})!`, "success");
  }
}

// Master Divisi Modal
function openDivisionModal(divisiId) {
  const d = divisiId ? getDivisi(divisiId) : null;
  openAdminModal(
    "Sheet: ref_divisi",
    d ? `Ubah Kuota Divisi — ${d.nama_divisi}` : "Tambah Divisi Magang Baru",
    `
      <form onsubmit="submitDivisionModal(event)" class="space-y-3.5 text-xs">
        <input type="hidden" name="divisi_id" value="${esc(d?.divisi_id || "")}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nama Divisi *</label>
            <input name="nama_divisi" required value="${esc(d?.nama_divisi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Unit Kerja / Direktorat</label>
            <input name="unit_kerja" value="${esc(d?.unit_kerja || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Lokasi</label>
            <input name="lokasi" value="${esc(d?.lokasi || "")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kuota Maksimal *</label>
            <input name="kuota_maks" type="number" min="1" required value="${esc(d?.kuota_maks || 4)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm tabular-nums" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg bg-primary text-white font-bold cursor-pointer">Simpan Divisi</button>
        </div>
      </form>
    `
  );
}

async function submitDivisionModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  const res = await MagangStore.adminSaveDivision(payload);
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast("Data kuota divisi berhasil diperbarui!", "success");
  }
}

// ==============================================================================
// CSV EXPORTERS (REKAP KEUANGAN & ARSIP)
// ==============================================================================

function downloadCSV(filename, headers, rows) {
  const escCell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escCell).join(",")].concat(rows.map(r => r.map(escCell).join(","))).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportUangSakuCSV() {
  const headers = ["no", "nomor_pani_payment", "progress_bayar", "company", "program_magang", "departemen", "nama_lengkap", "magang_id", "no_rekening", "periode_bulan", "submit_hr_date", "kategori_bayar", "tarif_per_hari", "hari_hadir_valid", "biaya_makan", "biaya_mcu", "potongan", "total_bayar", "tanggal_bayar", "metode_bayar", "surat_id", "catatan_bayar"];
  const rows = adminData.db.uangSaku.map((u, idx) => {
    const p = getPeserta(u.magang_id);
    return [idx + 1, u.nomor_pani_payment || u.pencairan_id, getProgressOfUangSaku(u), u.company || "GSM", u.program_magang || p?.asal_instansi || "", u.departemen_bayar || p?.Departemen || "", p?.nama_lengkap || "", u.magang_id, p?.no_rekening || "", u.periode_bulan, u.submit_hr_date || "", u.kategori_bayar || "Uang Saku", u.tarif_per_hari, u.hari_hadir_valid, u.biaya_makan, u.biaya_mcu, u.potongan, u.total_bayar, u.tanggal_bayar, u.metode_bayar, u.surat_id, u.catatan_bayar];
  });
  downloadCSV(`pani_payment_uang_saku_${MagangStore.todayISO()}.csv`, headers, rows);
  showAdminToast("CSV Pani Payment uang saku berhasil diunduh!", "success");
}

function exportSuratCSV() {
  const headers = ["surat_id", "magang_id", "nama_lengkap", "pencairan_id", "tanggal_request", "jenis_surat", "nomor_surat", "status_surat", "tujuan_surat", "link_file_pdf", "diunduh_at"];
  const rows = adminData.db.surat_menyurat.map(s => {
    const p = getPeserta(s.magang_id);
    return [s.surat_id, s.magang_id, p?.nama_lengkap || "", s.pencairan_id, s.tanggal_request, s.jenis_surat, s.nomor_surat, s.status_surat, s.tujuan_surat, s.link_file_pdf, s.diunduh_at];
  });
  downloadCSV(`arsip_surat_magang_${MagangStore.todayISO()}.csv`, headers, rows);
  showAdminToast("CSV arsip surat berhasil diunduh!", "success");
}

// ==============================================================================
// VIEW PERMINTAAN USER / MENTOR (PBT-FRM-IR-08-00)
// ==============================================================================

function viewPermintaanAdmin() {
  const all = MagangStore.listPermintaanMagang();
  const rows = all.filter(r => {
    if (filterPermintaanStatus === "Semua") return true;
    const st = String(r.status_request || "Diajukan").toLowerCase();
    if (filterPermintaanStatus === "Disetujui HR") return st.startsWith("disetujui");
    if (filterPermintaanStatus === "Ditolak") return st.startsWith("ditolak");
    if (filterPermintaanStatus === "Diajukan") return !st || st === "diajukan" || st === "menunggu";
    return st === filterPermintaanStatus.toLowerCase();
  });

  return `
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Permintaan Anak Magang (${rows.length})</h2>
          <span class="px-2 py-0.5 rounded bg-slate-100 text-ink-subtle text-[10px] font-bold">PBT-FRM-IR-08-00</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${["Semua", "Diajukan", "Disetujui HR", "Ditolak"].map(st => `
            <button type="button" onclick="setFilterPermintaan('${st}')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${filterPermintaanStatus === st ? "bg-primary text-white" : "bg-slate-100 text-ink-muted hover:text-ink"}">${st}</button>
          `).join("")}
        </div>
      </div>

      ${rows.length ? `
        <div class="space-y-3">
          ${rows.map(r => `
            <div class="p-4 rounded-xl border border-line bg-slate-50/60 space-y-2.5 text-xs">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-bold text-primary tabular-nums">${esc(r.request_id)}</span>
                    <span class="font-bold text-ink text-sm">${esc(r.jurusan)} — ${esc(r.jumlah_dibutuhkan)} Orang</span>
                    ${pill(r.status_request)}
                  </div>
                  <p class="text-ink-muted">Pemohon: <b>${esc(r.nama_pemohon)}</b> (${esc(r.jabatan_pemohon)}) • Dept: <b>${esc(r.departemen)}</b></p>
                  <p class="text-ink-subtle">Pendidikan: <b>${esc(r.pendidikan)}</b> • Bulan (X): <b>${esc(r.periode_bulan_list || "-")}</b> • Tgl: ${formatDateID(r.tanggal_pengajuan)}</p>
                  ${r.calon_nama && r.calon_nama !== "-" ? `<p class="text-ink-subtle">Calon Usulan: <b>${esc(r.calon_nama)}</b> (${esc(r.calon_jurusan_institusi)})</p>` : ""}
                  <p class="text-ink"><b>Manfaat:</b> ${esc(r.manfaat)}</p>
                  ${r.catatan_hr ? `<p class="text-tertiary font-semibold">Catatan HR (${esc(r.nama_hr)}): ${esc(r.catatan_hr)}</p>` : ""}
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button type="button" onclick="openAdminPermintaanPreview('${esc(r.request_id)}')" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink font-bold text-xs inline-flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[15px]">print</span>
                    Cetak Form
                  </button>
                  <button type="button" onclick="openReviewPermintaanModal('${esc(r.request_id)}')" class="px-3.5 py-2 rounded-xl bg-tertiary hover:opacity-95 text-white font-bold text-xs cursor-pointer">
                    ${r.status_request === "Diajukan" ? "Proses / Setujui" : "Ubah Status"}
                  </button>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      ` : `<div class="p-6 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">Belum ada permintaan anak magang dari Mentor/User.</div>`}
    </section>
  `;
}

function setFilterPermintaan(v) { filterPermintaanStatus = v; reloadAdmin(); }

function openAdminPermintaanPreview(reqId) {
  const r = MagangStore.listPermintaanMagang().find(x => x.request_id === reqId);
  if (r) PermintaanPKLForm.openPreview(r);
}

function openReviewPermintaanModal(reqId) {
  const r = MagangStore.listPermintaanMagang().find(x => x.request_id === reqId);
  if (!r) return;
  openAdminModal(
    `PBT-FRM-IR-08-00 • ${r.request_id}`,
    `Persetujuan IR & Training — ${r.departemen}`,
    `
      <form onsubmit="submitReviewPermintaan(event, '${esc(r.request_id)}')" class="space-y-3.5 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-line space-y-1">
          <p class="font-bold text-ink">${esc(r.jurusan)} (${esc(r.jumlah_dibutuhkan)} orang) — ${esc(r.pendidikan)}</p>
          <p class="text-ink-muted">Pemohon: ${esc(r.nama_pemohon)} • Bulan: ${esc(r.periode_bulan_list)}</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Status Keputusan *</label>
            <select name="status_request" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              <option value="Disetujui HR" ${r.status_request === "Disetujui HR" ? "selected" : ""}>Disetujui HR (Diketahui IR &amp; Training)</option>
              <option value="Diajukan" ${r.status_request === "Diajukan" ? "selected" : ""}>Diajukan</option>
              <option value="Ditolak" ${r.status_request === "Ditolak" ? "selected" : ""}>Ditolak</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nama Pejabat IR &amp; Training *</label>
            <input name="nama_hr" required value="${esc(r.nama_hr || "Adi Firdaus")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">Catatan HR</label>
          <textarea name="catatan_hr" rows="2" placeholder="Catatan tindak lanjut rekrutmen / kuota..." class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(r.catatan_hr || "")}</textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeAdminModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary text-white font-bold cursor-pointer">Simpan Keputusan</button>
        </div>
      </form>
    `
  );
}

async function submitReviewPermintaan(e, reqId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.adminReviewPermintaanMagang({
    request_id: reqId,
    status_request: fd.get("status_request"),
    nama_hr: fd.get("nama_hr"),
    catatan_hr: fd.get("catatan_hr")
  });
  if (res.success) {
    closeAdminModal();
    reloadAdmin();
    showAdminToast(`Permintaan ${reqId} diperbarui (${fd.get("status_request")}).`, "success");
  }
}

function openSuratKeteranganGen(magangId, suratId) {
  SuratKeteranganGenerator.open(magangId, {
    mode: "admin",
    suratId: suratId || "",
    onPublished: (res) => {
      reloadAdmin();
      showAdminToast(`Surat Keterangan (${res.surat_id || ""}) diterbitkan ke Arsip Surat!`, "success");
    }
  });
}

document.addEventListener("DOMContentLoaded", initAdmin);
