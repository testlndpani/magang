/**
 * ==============================================================================
 * PORTAL PESERTA MAGANG — 5-STAGE LIFECYCLE CONTROLLER
 * Mengimplementasikan alur kerja Peserta Magang L&D Pani Gold Mine:
 *   1. Pendaftaran & Profil
 *   2. Seleksi & Konfirmasi Mulai
 *   3. Onboarding & Penempatan
 *   4. Aktivitas Harian & Logbook (+ Revisi)
 *   5. Penutupan & Administrasi Akhir (Pengajuan Surat, Presentasi, Sertifikat/Nilai)
 * (Catatan: Modul Uang Saku hanya ditampilkan di Portal Admin HR)
 * ==============================================================================
 */

let currentTab = "logbook";
let currentMagangId = null;
let currentBundle = null;
let logbookFilter = "Semua";
let jadwalFilter = "Semua";
let pendingUploadFile = null; // { base64, name, mime, previewUrl }
let lastSubmittedLogId = null;

const NAV_ITEMS = [
  { id: "profil", label: "Profil", short: "Profil", icon: "badge" },
  { id: "logbook", label: "Logbook", short: "Logbook", icon: "edit_note" },
  { id: "mentor", label: "Mentor", short: "Mentor", icon: "groups" },
  { id: "surat", label: "Permintaan Surat", short: "Surat", icon: "description" }
];

// ==============================================================================
// FORMATTERS & HELPERS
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
  const n = Number(num || 0);
  return "Rp " + n.toLocaleString("id-ID");
}

function formatDateID(iso) {
  if (!iso) return "-";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const m = parseInt(parts[1], 10) - 1;
  return `${parseInt(parts[2], 10)} ${months[m] || parts[1]} ${parts[0]}`;
}

function getInitials(name) {
  const parts = String(name || "P").trim().split(/\s+/);
  return (parts[0]?.[0] || "P").toUpperCase() + (parts[1]?.[0] || "").toUpperCase();
}

function statusPill(status) {
  const s = String(status || "-");
  const lower = s.toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (["disetujui", "diterima", "dibayar", "terbit", "selesai", "aktif"].includes(lower)) {
    cls = "bg-teal-50 text-tertiary border-teal-200";
  } else if (["pending", "menunggu", "wawancara", "diproses", "siap bayar", "terjadwal"].includes(lower)) {
    cls = "bg-amber-50 text-amber-800 border-amber-200";
  } else if (["revisi", "ditolak"].includes(lower)) {
    cls = "bg-red-50 text-red-700 border-red-200";
  }
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}">${esc(s)}</span>`;
}

function lookupPembimbing(id) {
  if (!id || !currentBundle) return null;
  return currentBundle.ref_pembimbing.find(p => p.pembimbing_id === id) || null;
}

function lookupDivisi(id) {
  if (!id || !currentBundle) return null;
  return currentBundle.ref_divisi.find(d => d.divisi_id === id) || null;
}

function isUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

function normalizeWa(no) {
  const digits = String(no || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("8")) return "62" + digits;
  return digits;
}

let toastTimer = null;
function showToast(message, type = "success") {
  const box = document.getElementById("toast-box");
  const icon = document.getElementById("toast-icon");
  const msg = document.getElementById("toast-msg");
  const iconMap = { success: ["check_circle", "text-emerald-400"], error: ["error", "text-red-400"], info: ["info", "text-amber-400"] };
  const [ic, cl] = iconMap[type] || iconMap.info;
  icon.textContent = ic;
  icon.className = `material-symbols-outlined text-[18px] ${cl}`;
  msg.textContent = message;
  box.classList.remove("opacity-0", "translate-y-3");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.classList.add("opacity-0", "translate-y-3");
  }, 3200);
}

// ==============================================================================
// BOOTSTRAP & NAVIGATION
// ==============================================================================

function initApp() {
  const session = MagangStore.getSession();
  if (session && session.magang_id && MagangStore.getParticipantBundle(session.magang_id)) {
    currentMagangId = session.magang_id;
  } else {
    window.location.href = "./index.html";
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get("tab");
  const legacyMap = { ringkasan: "logbook", seleksi: "profil", onboarding: "mentor", penutupan: "surat" };
  const resolvedTab = legacyMap[rawTab] || rawTab;
  if (resolvedTab && NAV_ITEMS.some(n => n.id === resolvedTab)) {
    currentTab = resolvedTab;
  }

  reloadAndRender();

  // Auto-sync live data dari Spreadsheet bila Web App aktif
  if (MagangStore.getApiUrl()) {
    MagangStore.refreshFromRemote(currentMagangId).then(res => {
      if (res.synced) reloadAndRender();
      else if (res.authError) showToast(res.message, "error");
    });
  }
}

function reloadAndRender() {
  currentBundle = MagangStore.getParticipantBundle(currentMagangId);
  if (!currentBundle) {
    window.location.href = "./index.html";
    return;
  }
  const lifecycle = MagangStore.computeLifecycle(currentBundle);
  renderShell(lifecycle);
  renderActiveView(lifecycle);
}

function navigateTo(tabId) {
  currentTab = tabId;
  const url = new URL(window.location);
  url.searchParams.set("tab", tabId);
  window.history.replaceState({}, "", url);
  reloadAndRender();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function logoutParticipant() {
  MagangStore.clearSession();
  window.location.href = "./index.html";
}

async function syncRemoteNow() {
  const apiUrl = MagangStore.getApiUrl();
  if (!apiUrl) {
    openApiConfig();
    return;
  }
  showToast("Menyinkronkan data dari Google Spreadsheet...", "info");
  const res = await MagangStore.refreshFromRemote(currentMagangId);
  if (res.synced) {
    reloadAndRender();
    showToast("Data berhasil disinkronkan dari Google Spreadsheet!", "success");
  } else {
    showToast(res.message || "Gagal terhubung ke Apps Script. Menampilkan cache lokal.", "error");
  }
}

function openApiConfig() {
  const current = MagangStore.getApiUrl();
  const input = prompt(
    "Masukkan URL Web App Google Apps Script (dari GOOGLE_APPS_SCRIPT.js).\nKosongkan untuk mode demo lokal:",
    current
  );
  if (input !== null) {
    MagangStore.setApiUrl(input.trim());
    reloadAndRender();
    showToast(input.trim() ? "URL Apps Script berhasil disimpan!" : "Beralih ke mode demo lokal.", "success");
  }
}

// ==============================================================================
// SHELL RENDERING (SIDEBAR, TOPBAR, MOBILE NAV)
// ==============================================================================

function renderShell(lifecycle) {
  const p = currentBundle.peserta;
  document.getElementById("sb-avatar").textContent = getInitials(p.nama_lengkap);
  document.getElementById("sb-name").textContent = p.nama_lengkap;
  document.getElementById("sb-id").textContent = `${p.magang_id} • ${p.Departemen || "Belum ditempatkan"}`;

  // API Status
  const hasApi = Boolean(MagangStore.getApiUrl());
  const apiBadge = document.getElementById("api-badge-text");
  if (apiBadge) apiBadge.textContent = hasApi ? "Sheet Online" : "Mode Demo";
  document.getElementById("sync-label-desktop").textContent = hasApi ? "Sinkronkan Data" : "Hubungkan Spreadsheet";
  document.getElementById("sync-dot-desktop").className = `w-2 h-2 rounded-full ${hasApi ? "bg-emerald-500" : "bg-amber-400"}`;

  // Header Title
  const activeNav = NAV_ITEMS.find(n => n.id === currentTab) || NAV_ITEMS[0];
  document.getElementById("header-breadcrumb").textContent = "Portal Peserta Magang";
  document.getElementById("header-title").textContent = activeNav.label;

  // Desktop Sidebar Nav (4 menu simpel)
  document.getElementById("desktop-nav").innerHTML = NAV_ITEMS.map(item => {
    const isActive = item.id === currentTab;
    const indicator = (item.id === "logbook" && lifecycle.revisiLogs > 0)
      ? `<span class="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">${lifecycle.revisiLogs}</span>`
      : "";

    return `
      <button type="button" onclick="navigateTo('${item.id}')" class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${isActive ? "bg-primary-light text-primary font-bold shadow-2xs" : "text-ink-muted hover:bg-slate-50 hover:text-ink"}">
        <span class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[19px] shrink-0">${item.icon}</span>
          <span class="truncate">${item.label}</span>
        </span>
        ${indicator}
      </button>
    `;
  }).join("");

  // Mobile Stage Pills
  document.getElementById("mobile-stage-pills").innerHTML = NAV_ITEMS.map(item => {
    const isActive = item.id === currentTab;
    const hasAlert = item.id === "logbook" && lifecycle.revisiLogs > 0;
    return `
      <button type="button" onclick="navigateTo('${item.id}')" class="px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition-all cursor-pointer ${isActive ? "bg-primary text-white shadow-xs" : "bg-white border border-line text-ink-muted"}">
        <span>${item.short}</span>
        ${hasAlert ? `<span class="w-2 h-2 rounded-full bg-red-500"></span>` : ""}
      </button>
    `;
  }).join("");

  // Mobile Bottom Nav (4 menu simpel)
  document.getElementById("mobile-bottom-nav").innerHTML = NAV_ITEMS.map(b => {
    const active = currentTab === b.id;
    const badge = b.id === "logbook" ? lifecycle.revisiLogs : 0;
    return `
      <button type="button" onclick="navigateTo('${b.id}')" class="relative flex flex-col items-center justify-center gap-0.5 cursor-pointer ${active ? "text-primary font-bold" : "text-ink-subtle"}">
        <span class="material-symbols-outlined text-[22px]" style="${active ? "font-variation-settings:'FILL' 1;" : ""}">${b.icon}</span>
        <span class="text-[10px]">${b.short}</span>
        ${badge > 0 ? `<span class="absolute top-1.5 right-4 w-4 h-4 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center">${badge}</span>` : ""}
      </button>
    `;
  }).join("");
}

// ==============================================================================
// VIEW ROUTER (4 MENU SIMPEL: PROFIL, LOGBOOK, MENTOR, PERMINTAAN SURAT)
// ==============================================================================

function renderActiveView(lifecycle) {
  const container = document.getElementById("app-view");
  switch (currentTab) {
    case "profil": container.innerHTML = viewProfil(lifecycle); break;
    case "mentor": container.innerHTML = viewMentorPeserta(lifecycle); break;
    case "surat": container.innerHTML = viewPermintaanSurat(lifecycle); break;
    case "logbook":
    default: container.innerHTML = viewLogbook(lifecycle); break;
  }
}

// ==============================================================================
// VIEW 0: BERANDA & RINGKASAN 5 TAHAP WORKFLOW
// ==============================================================================

function viewRingkasan(lifecycle) {
  const { peserta: p, pendaftaran: dft, periode: prd, penempatan: pnm, divisi, pembimbingLapangan, logbook, penilaian, jadwal_kegiatan } = currentBundle;

  const totalJam = logbook.reduce((acc, l) => acc + Number(l.jam_kerja || 0), 0);
  const upcomingJadwal = jadwal_kegiatan.find(j => j.status !== "Selesai") || jadwal_kegiatan[0] || null;

  // Smart Next Action Banner
  let cta = {
    tone: "from-primary to-secondary text-white",
    tag: "Aksi Prioritas Hari Ini",
    title: "Isi Logbook Aktivitas Harian",
    desc: "Catat kegiatan, jam kerja, output, dan bukti tautan hari ini untuk diverifikasi oleh pembimbing lapangan.",
    btnText: "Isi Logbook",
    tab: "logbook",
    icon: "edit_calendar"
  };

  if (!dft || dft.status_seleksi === "Draft") {
    cta = {
      tone: "from-amber-700 to-amber-500 text-white",
      tag: "Tahap 1 • Belum Dikirim",
      title: "Lengkapi Profil & Kirim Pendaftaran",
      desc: "Status pendaftaran Anda masih Draft. Lengkapi biodata, rekening, dan tautan berkas lalu kirim untuk verifikasi L&D.",
      btnText: "Lengkapi Pendaftaran",
      tab: "profil",
      icon: "assignment_ind"
    };
  } else if (["Menunggu", "Wawancara"].includes(dft.status_seleksi)) {
    cta = {
      tone: "from-slate-800 to-slate-700 text-white",
      tag: `Tahap 2 • Seleksi: ${dft.status_seleksi}`,
      title: "Pantau Proses Seleksi & Lengkapi Profil",
      desc: dft.catatan_admin || "Berkas Anda sedang ditinjau oleh tim Learning & Development.",
      btnText: "Lihat Status Seleksi",
      tab: "seleksi",
      icon: "hourglass_top"
    };
  } else if (lifecycle.revisiLogs > 0) {
    cta = {
      tone: "from-red-700 to-red-600 text-white",
      tag: "Perlu Tindakan Segera",
      title: `${lifecycle.revisiLogs} Logbook Berstatus Revisi dari Pembimbing`,
      desc: "Segera perbaiki catatan kegiatan atau bukti tautan dan kirim ulang agar logbook Anda dapat disetujui oleh pembimbing.",
      btnText: "Perbaiki Sekarang",
      tab: "logbook",
      icon: "warning"
    };
  } else if (prd && prd.status_magang === "Selesai") {
    cta = {
      tone: "from-teal-800 to-tertiary text-white",
      tag: "Tahap 5 • Periode Selesai",
      title: "Administrasi Akhir, Nilai & Sertifikat",
      desc: penilaian?.link_sertifikat
        ? "Selamat! Sertifikat dan penilaian akhir Anda sudah tersedia untuk diunduh."
        : "Ajukan Surat Keterangan Selesai / Sertifikat dan pantau hasil penilaian akhir Anda.",
      btnText: "Buka Penutupan",
      tab: "penutupan",
      icon: "workspace_premium"
    };
  }

  return `
    <!-- Identity Banner -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-14 h-14 rounded-2xl bg-primary-light text-primary font-headline font-bold text-xl flex items-center justify-center shrink-0 border border-amber-200">
            ${esc(getInitials(p.nama_lengkap))}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="font-headline text-lg sm:text-xl font-bold text-ink truncate">${esc(p.nama_lengkap)}</h2>
              ${statusPill(prd?.status_magang || dft?.status_seleksi || "Draft")}
            </div>
            <p class="text-xs text-ink-muted mt-0.5 truncate">
              <span class="font-bold text-primary tabular-nums">${esc(p.magang_id)}</span> • NIM/NIS ${esc(p.nim_nis || "-")} • ${esc(p.asal_instansi || "Instansi belum dilengkapi")}
            </p>
            <p class="text-xs text-ink-subtle mt-0.5 truncate">
              ${esc(divisi?.nama_divisi || p.Departemen || "Divisi belum ditetapkan")}${p.Section ? " — " + esc(p.Section) : ""}
              ${prd ? ` • Periode ${formatDateID(prd.periode_mulai)} s.d. ${formatDateID(prd.periode_selesai)}` : ""}
            </p>
          </div>
        </div>

        <div class="sm:text-right shrink-0 bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-line">
          <div class="flex sm:flex-col items-center sm:items-end justify-between gap-1">
            <span class="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">Kelengkapan Profil</span>
            <span class="font-headline text-lg font-bold ${lifecycle.profileCompleteness < 80 ? "text-amber-700" : "text-tertiary"} tabular-nums">${lifecycle.profileCompleteness}%</span>
          </div>
          <div class="w-full sm:w-36 h-2 bg-slate-200 rounded-full overflow-hidden mt-1.5">
            <div class="h-full rounded-full ${lifecycle.profileCompleteness < 80 ? "bg-amber-500" : "bg-tertiary"}" style="width:${lifecycle.profileCompleteness}%"></div>
          </div>
          ${lifecycle.profileCompleteness < 100 ? `<button type="button" onclick="navigateTo('profil')" class="text-[11px] font-bold text-primary hover:underline mt-1 cursor-pointer">Lengkapi profil →</button>` : ""}
        </div>
      </div>
    </section>

    <!-- Smart Next Action CTA with Merdeka Gold Ambassador -->
    <section class="relative overflow-hidden rounded-2xl bg-gradient-to-r ${cta.tone} p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-start gap-3.5 min-w-0 z-10">
        <div class="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-[24px]">${cta.icon}</span>
        </div>
        <div class="min-w-0">
          <p class="text-[11px] font-bold uppercase tracking-wider opacity-85">${cta.tag}</p>
          <h3 class="font-headline text-base sm:text-lg font-bold leading-snug mt-0.5">${cta.title}</h3>
          <p class="text-xs opacity-90 mt-1 leading-relaxed">${esc(cta.desc)}</p>
        </div>
      </div>
      <div class="flex items-center gap-3 shrink-0 z-10">
        <button type="button" onclick="navigateTo('${cta.tab}')" class="px-4 py-2.5 rounded-xl bg-white text-ink font-bold text-xs sm:text-sm shadow-xs hover:bg-slate-50 active:scale-[0.98] transition-all shrink-0 flex items-center justify-center gap-1.5 cursor-pointer">
          <span>${cta.btnText}</span>
          <span class="material-symbols-outlined text-[17px]">arrow_forward</span>
        </button>
        <img src="./assets/ambassador-1.webp" alt="Duta Merdeka Gold" class="hidden md:block h-24 w-auto -my-5 object-contain object-bottom drop-shadow-md select-none pointer-events-none" />
      </div>
    </section>

    <!-- 4 Operational KPI Cards -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <button type="button" onclick="navigateTo('logbook')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-primary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1.5">
          <span class="text-[11px] font-bold uppercase">Hari Hadir Valid</span>
          <span class="material-symbols-outlined text-[18px] text-tertiary">task_alt</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${lifecycle.approvedLogs} <span class="text-xs font-semibold text-ink-subtle">hari</span></p>
        <p class="text-[11px] text-ink-subtle mt-1">${logbook.length} total logbook • ${totalJam} jam</p>
      </button>

      <button type="button" onclick="navigateTo('logbook')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-primary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1.5">
          <span class="text-[11px] font-bold uppercase">Total Jam Kerja</span>
          <span class="material-symbols-outlined text-[18px] text-primary">schedule</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${totalJam} <span class="text-xs font-semibold text-ink-subtle">jam</span></p>
        <p class="text-[11px] text-ink-subtle mt-1">${logbook.length} entri logbook tercatat</p>
      </button>

      <button type="button" onclick="navigateTo('onboarding')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-primary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1.5">
          <span class="text-[11px] font-bold uppercase">Durasi Periode</span>
          <span class="material-symbols-outlined text-[18px] text-secondary">calendar_month</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${prd ? esc(prd.durasi_hari) : "-"} <span class="text-xs font-semibold text-ink-subtle">hari</span></p>
        <p class="text-[11px] text-ink-subtle mt-1 truncate">${prd ? `${formatDateID(prd.periode_mulai)} – ${formatDateID(prd.periode_selesai)}` : "Belum ada periode"}</p>
      </button>

      <button type="button" onclick="navigateTo('penutupan')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-primary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1.5">
          <span class="text-[11px] font-bold uppercase">Nilai Akhir</span>
          <span class="material-symbols-outlined text-[18px] text-tertiary">grade</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${penilaian ? esc(penilaian.nilai_akhir) : "-"}</p>
        <p class="text-[11px] text-ink-subtle mt-1 truncate">${penilaian?.link_sertifikat ? "Sertifikat tersedia" : (penilaian ? "Evaluasi pembimbing" : "Belum dinilai")}</p>
      </button>
    </section>

    <!-- 5-Stage Interactive Lifecycle Stepper -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="font-headline text-base font-bold text-ink">Alur Magang (5 Tahap)</h3>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        ${lifecycle.stages.map(st => {
          const mapTab = { 1: "profil", 2: "seleksi", 3: "onboarding", 4: "logbook", 5: "penutupan" }[st.id];
          let border = "border-line bg-slate-50/50";
          let numCls = "bg-slate-200 text-slate-600";
          let statusIcon = "radio_button_unchecked";
          let iconCls = "text-slate-400";

          if (st.status === "done") {
            border = "border-teal-200 bg-teal-50/40";
            numCls = "bg-tertiary text-white";
            statusIcon = "check_circle";
            iconCls = "text-tertiary";
          } else if (st.status === "warning") {
            border = "border-red-300 bg-red-50/60";
            numCls = "bg-red-600 text-white";
            statusIcon = "warning";
            iconCls = "text-red-600";
          } else if (st.status === "current") {
            border = "border-primary bg-primary-light/50";
            numCls = "bg-primary text-white";
            statusIcon = "play_circle";
            iconCls = "text-primary";
          }

          return `
            <button type="button" onclick="navigateTo('${mapTab}')" class="text-left p-3.5 rounded-xl border ${border} hover:shadow-xs transition-all cursor-pointer flex items-start gap-3">
              <span class="w-7 h-7 rounded-lg ${numCls} text-xs font-bold flex items-center justify-center shrink-0">${st.id}</span>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1">
                  <p class="text-xs font-bold text-ink truncate">${st.title}</p>
                  <span class="material-symbols-outlined text-[17px] ${iconCls} shrink-0">${statusIcon}</span>
                </div>
                <p class="text-[11px] text-ink-muted mt-0.5 truncate">${esc(st.note)}</p>
              </div>
            </button>
          `;
        }).join("")}
      </div>
    </section>

    <!-- Bottom 2-Column Context: Pembimbing & Jadwal Terdekat -->
    <section class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-headline text-sm font-bold text-ink flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[18px] text-primary">supervisor_account</span>
            Pembimbing Lapangan
          </h3>
          <button type="button" onclick="navigateTo('onboarding')" class="text-xs font-bold text-primary hover:underline cursor-pointer">Detail Penempatan</button>
        </div>
        ${pembimbingLapangan ? `
          <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-line">
            <div class="min-w-0">
              <p class="text-sm font-bold text-ink truncate">${esc(pembimbingLapangan.nama_lengkap)}</p>
              <p class="text-xs text-ink-subtle truncate">${esc(pembimbingLapangan.peran)} • ${esc(divisi?.nama_divisi || pnm?.divisi_id || "-")}</p>
              <p class="text-[11px] text-ink-subtle truncate mt-0.5">${esc(pembimbingLapangan.email)}</p>
            </div>
            <a href="https://wa.me/${normalizeWa(pembimbingLapangan.no_wa)}" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shrink-0">
              <span class="material-symbols-outlined text-[15px]">chat</span> WA
            </a>
          </div>
        ` : `
          <div class="p-4 rounded-xl bg-slate-50 border border-dashed border-line text-xs text-ink-subtle">
            Pembimbing lapangan akan muncul otomatis setelah penempatan ditetapkan pada sheet <code>penempatan_magang</code>.
          </div>
        `}
      </div>

      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-headline text-sm font-bold text-ink flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[18px] text-secondary">event</span>
            Jadwal Kegiatan Terdekat
          </h3>
          <button type="button" onclick="navigateTo('onboarding')" class="text-xs font-bold text-primary hover:underline cursor-pointer">Semua Jadwal</button>
        </div>
        ${upcomingJadwal ? `
          <div class="p-3.5 rounded-xl bg-slate-50 border border-line space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-primary-light text-primary">${esc(upcomingJadwal.kategori)}</span>
              ${statusPill(upcomingJadwal.status)}
            </div>
            <p class="text-sm font-bold text-ink">${esc(upcomingJadwal.nama_kegiatan)}</p>
            <p class="text-xs text-ink-muted">${formatDateID(upcomingJadwal.tanggal_mulai)}${upcomingJadwal.tanggal_selesai && upcomingJadwal.tanggal_selesai !== upcomingJadwal.tanggal_mulai ? " – " + formatDateID(upcomingJadwal.tanggal_selesai) : ""} • ${isUrl(upcomingJadwal.lokasi_link) ? `<a href="${esc(upcomingJadwal.lokasi_link)}" target="_blank" rel="noopener" class="text-primary font-semibold underline">Buka Link Meeting</a>` : esc(upcomingJadwal.lokasi_link)}</p>
          </div>
        ` : `
          <div class="p-4 rounded-xl bg-slate-50 border border-dashed border-line text-xs text-ink-subtle">
            Belum ada jadwal kegiatan terjadwal untuk Anda di sheet <code>jadwal_kegiatan</code>.
          </div>
        `}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 1: PENDAFTARAN & PROFIL
// ==============================================================================

function viewProfil(lifecycle) {
  const { peserta: p, pendaftaran: dft, ref_divisi } = currentBundle;
  const selStatus = dft?.status_seleksi || "Draft";
  const canToggleDraftSubmit = ["Draft", "Menunggu"].includes(selStatus);

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2">
          <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Profil &amp; Berkas Pendaftaran</h2>
          ${statusPill(selStatus)}
        </div>
      </div>
      <div class="shrink-0 bg-slate-50 px-4 py-2.5 rounded-xl border border-line text-center">
        <p class="text-[10px] font-bold uppercase text-ink-subtle">Kelengkapan</p>
        <p class="font-headline text-xl font-bold ${lifecycle.profileCompleteness < 100 ? "text-primary" : "text-tertiary"} tabular-nums">${lifecycle.profileCompleteness}%</p>
      </div>
    </section>

    <form id="form-profil" onsubmit="handleSaveProfile(event, null)" class="space-y-5">
      <!-- Biodata -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <h3 class="font-headline text-sm font-bold text-ink border-b border-line pb-2 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-primary">person</span>
          1. Biodata Peserta
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">ID Magang</label>
            <input value="${esc(p.magang_id)}" disabled class="w-full px-3 py-2.5 rounded-lg border border-line bg-slate-100 text-ink-muted text-sm font-bold tabular-nums" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Nama Lengkap *</label>
            <input name="nama_lengkap" required value="${esc(p.nama_lengkap)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">NIM / NIS *</label>
            <input name="nim_nis" required value="${esc(p.nim_nis)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">No. WhatsApp *</label>
            <input name="no_wa" value="${esc(p.no_wa)}" placeholder="0812xxxxxxxx" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Email Aktif *</label>
            <input name="email" type="email" value="${esc(p.email)}" placeholder="nama@kampus.ac.id" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Daerah Asal</label>
            <input name="asal" value="${esc(p.Asal)}" placeholder="Kabupaten / Kota Asal" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-ink mb-1">Alamat Lengkap Domisili</label>
            <textarea name="alamat_lengkap" rows="2" placeholder="Alamat domisili lengkap" class="w-full px-3 py-2 rounded-lg border border-line text-sm focus:border-primary outline-none resize-none">${esc(p.AlamatLengkap)}</textarea>
          </div>
        </div>
      </div>

      <!-- Instansi & PIC -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <h3 class="font-headline text-sm font-bold text-ink border-b border-line pb-2 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-primary">school</span>
          2. Asal Instansi, Prodi &amp; PIC Sekolah/Kampus
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Asal Instansi (Universitas/Sekolah)</label>
            <input name="asal_instansi" value="${esc(p.asal_instansi)}" placeholder="Nama kampus atau SMK" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Program Studi / Jurusan</label>
            <input name="prodi" value="${esc(p.prodi)}" placeholder="Program studi / jurusan" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Lokasi Universitas / Sekolah</label>
            <input name="lokasi_instansi" value="${esc(p["LokasiUniversitas/Sekolah"])}" placeholder="Kota / Provinsi" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">PIC Sekolah / Dosen Pembimbing</label>
            <input name="pic_sekolah" value="${esc(p.picSekolah)}" placeholder="Nama &amp; Kontak PIC" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-ink mb-1">Nomor Surat Pengantar Kampus/Sekolah</label>
            <input name="nomor_surat" value="${esc(p["Nomor Surat"])}" placeholder="Nomor surat resmi pengajuan magang" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
        </div>
      </div>

      <!-- Jenis Magang, Divisi & Rekening -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <h3 class="font-headline text-sm font-bold text-ink border-b border-line pb-2 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-primary">account_balance</span>
          3. Jenis Magang, Departemen Tujuan &amp; Rekening Bank
        </h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Jenis Magang</label>
            <select name="jenis_magang" class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm focus:border-primary outline-none">
              <option value="">Pilih jenis magang...</option>
              ${["Magang Reguler / KP", "PKL / Magang Industri", "Penelitian / Tugas Akhir", "MSIB / Kampus Merdeka"].map(opt =>
                `<option value="${opt}" ${p.JenisMagang === opt ? "selected" : ""}>${opt}</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Divisi Tujuan (<code>ref_divisi</code>)</label>
            <select name="divisi_id" class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm focus:border-primary outline-none">
              <option value="">Pilih divisi...</option>
              ${ref_divisi.map(d =>
                `<option value="${esc(d.divisi_id)}" ${dft?.divisi_id === d.divisi_id ? "selected" : ""}>${esc(d.nama_divisi)} (${d.kuota_terpakai}/${d.kuota_maks} • ${d.status_buka})</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Departemen</label>
            <input name="departemen" value="${esc(p.Departemen)}" placeholder="Departemen tujuan/penempatan" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-ink mb-1">Section</label>
            <input name="section" value="${esc(p.Section)}" placeholder="Section / tim" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-ink mb-1">No. Rekening Bank (Data Administrasi HR)</label>
            <input name="no_rekening" value="${esc(p.no_rekening)}" placeholder="Nama Bank - No. Rekening - Atas Nama Peserta" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
            <p class="text-[11px] text-ink-subtle mt-1">Digunakan untuk keperluan administrasi internal HR &amp; L&amp;D.</p>
          </div>
        </div>
      </div>

      <!-- Berkas Tautan Pendaftaran -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between border-b border-line pb-2">
          <h3 class="font-headline text-sm font-bold text-ink flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px] text-primary">folder_shared</span>
            4. Tautan Berkas Pendaftaran (<code>${esc(dft?.daftar_id || "Baru")}</code>)
          </h3>
          <span class="text-[11px] text-ink-subtle">Tgl Daftar: ${formatDateID(dft?.tanggal_daftar)}</span>
        </div>
        <div class="space-y-3">
          ${[
            ["link_cv", "Tautan CV", dft?.link_cv],
            ["link_proposal", "Tautan Proposal Magang", dft?.link_proposal],
            ["link_surat_kampus", "Tautan Surat Pengantar Kampus/Sekolah", dft?.link_surat_kampus]
          ].map(([name, label, val]) => `
            <div>
              <label class="block text-xs font-semibold text-ink mb-1">${label}</label>
              <div class="flex gap-2">
                <input name="${name}" type="url" value="${esc(val || "")}" placeholder="https://drive.google.com/..." class="flex-1 px-3 py-2.5 rounded-lg border border-line text-sm focus:border-primary outline-none" />
                ${isUrl(val) ? `<a href="${esc(val)}" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg border border-line bg-slate-50 hover:bg-slate-100 text-xs font-bold text-primary flex items-center gap-1 shrink-0"><span class="material-symbols-outlined text-[16px]">open_in_new</span> Buka</a>` : ""}
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- Submit Bar -->
      <div class="flex flex-wrap items-center justify-end gap-2.5">
        ${canToggleDraftSubmit && selStatus === "Draft" ? `
          <button type="button" onclick="handleSaveProfile(event, 'Draft')" class="px-4 py-2.5 rounded-xl border border-line bg-white hover:bg-slate-50 text-xs sm:text-sm font-bold text-ink cursor-pointer">
            Simpan sebagai Draft
          </button>
          <button type="button" onclick="handleSaveProfile(event, 'Menunggu')" class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs sm:text-sm font-bold shadow-xs flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[18px]">send</span>
            Ajukan Pendaftaran (Ubah ke Menunggu)
          </button>
        ` : `
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs sm:text-sm font-bold shadow-xs flex items-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[18px]">save</span>
            Simpan Perubahan Profil
          </button>
        `}
      </div>
    </form>
  `;
}

// ==============================================================================
// TAHAP 2: SELEKSI & KONFIRMASI MULAI
// ==============================================================================

function viewSeleksi() {
  const { peserta: p, pendaftaran: dft, periode: prd, surat_menyurat } = currentBundle;
  const selStatus = dft?.status_seleksi || "Draft";
  const divTujuan = lookupDivisi(dft?.divisi_id);
  const suratBalasan = surat_menyurat.find(s => String(s.jenis_surat).toLowerCase() === "balasan") || null;

  const steps = [
    { key: "Draft", label: "Pendaftaran", sub: "Form & berkas" },
    { key: "Menunggu", label: "Verifikasi Berkas", sub: "Review L&D" },
    { key: "Wawancara", label: "Wawancara", sub: "User & L&D" },
    { key: "Diterima", label: "Diterima", sub: "Siap mulai" }
  ];
  const orderMap = { draft: 0, menunggu: 1, wawancara: 2, diterima: 3, ditolak: 2 };
  const currentIdx = orderMap[selStatus.toLowerCase()] ?? 0;
  const isRejected = selStatus.toLowerCase() === "ditolak";
  const isAccepted = selStatus.toLowerCase() === "diterima";

  return `
    <!-- Selection Pipeline Tracker -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Status Seleksi <span class="text-xs font-semibold text-ink-subtle tabular-nums">${esc(dft?.daftar_id || "")}</span></h2>
        </div>
        ${statusPill(selStatus)}
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        ${steps.map((st, idx) => {
          let stateCls = "border-line bg-slate-50 text-ink-subtle";
          let badge = `<span class="w-6 h-6 rounded-full bg-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center">${idx + 1}</span>`;
          if (isRejected && idx === 3) {
            stateCls = "border-red-200 bg-red-50 text-red-700";
            badge = `<span class="material-symbols-outlined text-[22px] text-red-600">cancel</span>`;
          } else if (idx < currentIdx || (isAccepted && idx === 3)) {
            stateCls = "border-teal-200 bg-teal-50/70 text-ink";
            badge = `<span class="material-symbols-outlined text-[22px] text-tertiary">check_circle</span>`;
          } else if (idx === currentIdx) {
            stateCls = "border-primary bg-primary-light/60 text-ink ring-1 ring-primary/20";
            badge = `<span class="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">${idx + 1}</span>`;
          }
          return `
            <div class="p-3.5 rounded-xl border ${stateCls} flex items-start gap-2.5">
              ${badge}
              <div class="min-w-0">
                <p class="text-xs font-bold truncate">${st.label}</p>
                <p class="text-[11px] opacity-80 truncate">${st.sub}</p>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div class="p-4 rounded-xl bg-slate-50 border border-line grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <p class="text-ink-subtle font-semibold">Tanggal Daftar</p>
          <p class="font-bold text-ink mt-0.5">${formatDateID(dft?.tanggal_daftar)}</p>
        </div>
        <div>
          <p class="text-ink-subtle font-semibold">Divisi Tujuan</p>
          <p class="font-bold text-ink mt-0.5">${esc(divTujuan?.nama_divisi || p.Departemen || "-")}</p>
        </div>
        <div>
          <p class="text-ink-subtle font-semibold">Catatan Admin L&amp;D</p>
          <p class="font-bold text-ink mt-0.5">${esc(dft?.catatan_admin || "Belum ada catatan")}</p>
        </div>
      </div>
    </section>

    <!-- Konfirmasi DoH/Mulai (periodeMagang) & Surat Balasan (surat_menyurat) -->
    <section class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- Periode Magang / DoH -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-headline text-base font-bold text-ink">DoH &amp; Periode Magang</h3>
          </div>
          ${prd ? statusPill(prd.status_magang) : statusPill("Belum Terbit")}
        </div>

        ${prd ? `
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-ink-subtle">ID Periode</p>
              <p class="font-bold text-ink mt-0.5 tabular-nums">${esc(prd.periode_id)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-ink-subtle">Durasi Magang</p>
              <p class="font-bold text-ink mt-0.5 tabular-nums">${esc(prd.durasi_hari)} Hari</p>
            </div>
            <div class="p-3 rounded-xl bg-primary-light/50 border border-amber-200">
              <p class="text-primary font-semibold">DoH / Tanggal Mulai</p>
              <p class="font-headline text-sm font-bold text-ink mt-0.5">${formatDateID(prd.periode_mulai)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-ink-subtle">Tanggal Selesai</p>
              <p class="font-headline text-sm font-bold text-ink mt-0.5">${formatDateID(prd.periode_selesai)}</p>
            </div>
          </div>

          <div class="p-3 rounded-xl bg-slate-50 border border-line text-xs">
            <p class="text-ink-subtle font-semibold">Keterangan Status:</p>
            <p class="text-ink font-medium mt-0.5">${esc(prd.keterangan_status || "-")}</p>
          </div>

          ${isAccepted ? `
            <button type="button" onclick="handleConfirmStart('${esc(prd.periode_id)}', '${esc(prd.periode_mulai)}')" class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[17px]">event_available</span>
              Konfirmasi Tanggal DoH / Mulai Sudah Sesuai
            </button>
          ` : `
            <p class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              Konfirmasi mulai akan aktif otomatis setelah status seleksi Anda berubah menjadi <b>Diterima</b>.
            </p>
          `}
        ` : `
          <div class="p-5 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">
            Jadwal periode &amp; DoH/Mulai akan diterbitkan tim L&amp;D setelah Anda dinyatakan lolos seleksi.
          </div>
        `}
      </div>

      <!-- Surat Balasan -->
      <div class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-headline text-base font-bold text-ink">Surat Balasan</h3>
          </div>
          ${suratBalasan ? statusPill(suratBalasan.status_surat) : statusPill("Belum Terbit")}
        </div>

        ${suratBalasan ? `
          <div class="space-y-2.5 text-xs">
            <div class="flex justify-between py-2 border-b border-slate-100">
              <span class="text-ink-subtle">ID / Nomor Surat</span>
              <span class="font-bold text-ink text-right">${esc(suratBalasan.surat_id)} • ${esc(suratBalasan.nomor_surat || "-")}</span>
            </div>
            <div class="flex justify-between py-2 border-b border-slate-100">
              <span class="text-ink-subtle">Ditujukan Kepada</span>
              <span class="font-bold text-ink text-right">${esc(suratBalasan.tujuan_surat || "-")}</span>
            </div>
            <div class="flex justify-between py-2 border-b border-slate-100">
              <span class="text-ink-subtle">Tanggal Terbit / Request</span>
              <span class="font-bold text-ink">${formatDateID(suratBalasan.tanggal_request)}</span>
            </div>
            <div class="flex justify-between py-2">
              <span class="text-ink-subtle">Terakhir Diunduh</span>
              <span class="font-bold text-tertiary">${suratBalasan.diunduh_at ? formatDateID(suratBalasan.diunduh_at) : "Belum diunduh"}</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-2 pt-1">
            <button type="button" onclick="openSuratBalasanPreview('${esc(suratBalasan.surat_id)}')" class="flex-1 py-2.5 px-3 rounded-xl bg-tertiary hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[17px]">description</span>
              Pratinjau &amp; Cetak Surat
            </button>
            ${isUrl(suratBalasan.link_file_pdf) ? `
              <button type="button" onclick="downloadAndOpenSurat('${esc(suratBalasan.surat_id)}', '${esc(suratBalasan.link_file_pdf)}')" class="py-2.5 px-3.5 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold flex items-center gap-1 cursor-pointer">
                <span class="material-symbols-outlined text-[16px] text-primary">open_in_new</span>
                Buka PDF Drive
              </button>
            ` : ""}
          </div>
        ` : `
          <div class="p-5 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle space-y-2">
            <span class="material-symbols-outlined text-[28px] text-slate-400">mail</span>
            <p>Surat Balasan resmi untuk kampus/sekolah belum diterbitkan di sheet <code>surat_menyurat</code>.</p>
          </div>
        `}
      </div>
    </section>
  `;
}

// ==============================================================================
// ==============================================================================
// MENU 3: MENTOR & PENEMPATAN
// ==============================================================================

function viewMentorPeserta() {
  const { peserta: p, penempatan: pnm, divisi, pembimbingLapangan, pembimbingKampus, ref_pembimbing, jadwal_kegiatan } = currentBundle;
  const mentorList = (ref_pembimbing || []).filter(pb => String(pb.peran || "").toLowerCase() !== "kampus");

  return `
    <!-- Pembimbing Utama -->
    <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-headline text-sm sm:text-base font-bold text-ink">Mentor / Pembimbing Lapangan</h2>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-light text-primary">${esc(pembimbingLapangan?.pembimbing_id || "-")}</span>
        </div>
        ${pembimbingLapangan ? `
          <div class="flex items-start gap-3">
            <div class="w-11 h-11 rounded-full bg-primary text-white font-headline font-bold flex items-center justify-center shrink-0">${esc(getInitials(pembimbingLapangan.nama_lengkap))}</div>
            <div class="min-w-0 flex-1 space-y-1">
              <p class="text-sm font-bold text-ink">${esc(pembimbingLapangan.nama_lengkap)}</p>
              <p class="text-xs text-ink-muted">${esc(divisi?.nama_divisi || p.Departemen || "-")}${p.Section ? ` • ${esc(p.Section)}` : ""}</p>
              <p class="text-xs text-ink-subtle break-all">${esc(pembimbingLapangan.email || "-")}</p>
              <div class="flex flex-wrap gap-2 pt-2">
                ${pembimbingLapangan.no_wa ? `
                  <a href="https://wa.me/${normalizeWa(pembimbingLapangan.no_wa)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-[15px]">chat</span> WhatsApp
                  </a>
                ` : ""}
                ${pembimbingLapangan.email ? `
                  <a href="mailto:${esc(pembimbingLapangan.email)}" class="px-3 py-1.5 rounded-lg border border-line hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1">
                    <span class="material-symbols-outlined text-[15px]">mail</span> Email
                  </a>
                ` : ""}
              </div>
            </div>
          </div>
        ` : `<p class="text-xs text-ink-subtle">Belum ditetapkan. Anda tetap dapat memilih mentor saat mengisi Logbook.</p>`}
      </div>

      <div class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-headline text-sm sm:text-base font-bold text-ink">Penempatan &amp; PIC Kampus</h2>
          ${pnm ? statusPill(pnm.status_penempatan) : statusPill("Proses")}
        </div>
        <div class="grid grid-cols-2 gap-2.5 text-xs">
          <div class="p-3 rounded-xl bg-slate-50 border border-line">
            <p class="text-ink-subtle">Departemen</p>
            <p class="font-bold text-ink mt-0.5">${esc(divisi?.nama_divisi || p.Departemen || "-")}</p>
          </div>
          <div class="p-3 rounded-xl bg-slate-50 border border-line">
            <p class="text-ink-subtle">Section / Lokasi</p>
            <p class="font-bold text-ink mt-0.5">${esc(p.Section || divisi?.lokasi || "-")}</p>
          </div>
          <div class="p-3 rounded-xl bg-slate-50 border border-line">
            <p class="text-ink-subtle">Periode</p>
            <p class="font-bold text-ink mt-0.5">${pnm ? `${formatDateID(pnm.tanggal_mulai)} – ${formatDateID(pnm.tanggal_selesai)}` : "-"}</p>
          </div>
          <div class="p-3 rounded-xl bg-slate-50 border border-line">
            <p class="text-ink-subtle">PIC Kampus/Sekolah</p>
            <p class="font-bold text-ink mt-0.5 truncate">${esc(pembimbingKampus?.nama_lengkap || p.picSekolah || "-")}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Daftar Nama Mentor Perusahaan -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
      <h3 class="font-headline text-base font-bold text-ink">Daftar Mentor Lapangan (${mentorList.length})</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        ${mentorList.map(pb => {
          const d = lookupDivisi(pb.divisi_id);
          const isMine = pembimbingLapangan && pembimbingLapangan.pembimbing_id === pb.pembimbing_id;
          return `
            <div class="p-3.5 rounded-xl border ${isMine ? "border-primary bg-primary-light/30" : "border-line bg-slate-50/60"} flex items-center gap-3">
              <div class="w-9 h-9 rounded-full ${isMine ? "bg-primary text-white" : "bg-slate-200 text-slate-700"} font-headline font-bold text-xs flex items-center justify-center shrink-0">${esc(getInitials(pb.nama_lengkap))}</div>
              <div class="min-w-0 flex-1">
                <p class="font-bold text-ink truncate">${esc(pb.nama_lengkap)}</p>
                <p class="text-[11px] text-ink-muted truncate">${esc(d?.nama_divisi || pb.divisi_id || "-")}</p>
              </div>
              ${isMine ? `<span class="px-2 py-0.5 rounded-full bg-primary text-white text-[10px] font-bold shrink-0">Mentor Anda</span>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    </section>

    ${jadwal_kegiatan.length ? `
      <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
        <h3 class="font-headline text-base font-bold text-ink">Jadwal Bimbingan &amp; Kegiatan</h3>
        <div class="space-y-2">
          ${jadwal_kegiatan.map(j => `
            <div class="p-3 rounded-xl border border-line bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-bold text-ink">${esc(j.nama_kegiatan)}</span>
                  ${statusPill(j.status)}
                </div>
                <p class="text-[11px] text-ink-muted mt-0.5">${formatDateID(j.tanggal_mulai)} • ${esc(j.lokasi_link || "-")}</p>
              </div>
              ${j.status === "Draft" ? `<button type="button" onclick="handleConfirmSchedule('${esc(j.jadwal_id)}')" class="px-3 py-1.5 rounded-lg bg-primary text-white font-bold text-xs shrink-0 cursor-pointer">Konfirmasi</button>` : ""}
            </div>
          `).join("")}
        </div>
      </section>
    ` : ""}
  `;
}

// ==============================================================================
// TAHAP 4: AKTIVITAS HARIAN & LOGBOOK
// ==============================================================================

function viewLogbook() {
  const { logbook, pembimbingLapangan, ref_pembimbing } = currentBundle;
  const approved = logbook.filter(l => l.status_verifikasi === "Disetujui");
  const pending = logbook.filter(l => l.status_verifikasi === "Pending");
  const revisi = logbook.filter(l => l.status_verifikasi === "Revisi");
  const totalJam = logbook.reduce((acc, l) => acc + Number(l.jam_kerja || 0), 0);
  const savedMentorWa = localStorage.getItem(`pani_mentor_wa_${currentMagangId}`) || pembimbingLapangan?.no_wa || "";
  const defaultPbId = pembimbingLapangan?.pembimbing_id || ref_pembimbing[0]?.pembimbing_id || "";

  const filtered = logbookFilter === "Semua"
    ? logbook
    : logbook.filter(l => l.status_verifikasi === logbookFilter);

  const lastLog = lastSubmittedLogId ? logbook.find(l => l.log_id === lastSubmittedLogId) : null;

  return `
    <!-- Banner Kirim Link Review ke Mentor setelah kirim logbook -->
    ${lastLog ? `
      <section class="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-2.5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-2.5 text-xs min-w-0">
            <span class="material-symbols-outlined text-tertiary text-[22px] shrink-0">check_circle</span>
            <div class="min-w-0">
              <p class="font-bold text-ink text-sm">Logbook ${esc(lastLog.log_id)} Tersimpan! Kirim Link ke Mentor Terpilih</p>
              <p class="text-[11px] text-ink-muted truncate mt-0.5">${esc(getAppBaseDirectoryUrl())}review-logbook.html?log=${esc(lastLog.log_id)}…</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" onclick="sendLogbookToMentorWA('${esc(lastLog.log_id)}')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[15px]">chat</span>
              Kirim ke WA Mentor
            </button>
            <button type="button" onclick="copyLogbookReviewLink('${esc(lastLog.log_id)}')" class="px-3 py-2 rounded-xl border border-teal-300 bg-white hover:bg-teal-100/50 text-tertiary text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[15px]">content_copy</span>
              Salin Link
            </button>
            <a href="${esc(buildMentorReviewUrl(lastLog))}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl border border-teal-300 bg-white hover:bg-teal-100/50 text-ink text-xs font-bold inline-flex items-center gap-1">
              <span class="material-symbols-outlined text-[15px]">open_in_new</span>
              Preview
            </a>
          </div>
        </div>
      </section>
    ` : ""}

    <!-- Alert Banner jika ada Revisi -->
    ${revisi.length > 0 ? `
      <section class="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-start gap-3">
          <span class="material-symbols-outlined text-red-600 text-[24px] shrink-0">warning</span>
          <div class="text-xs text-red-900">
            <p class="font-bold text-sm">Ada ${revisi.length} Logbook Perlu Revisi</p>
            <p class="mt-0.5">Catatan: <b>"${esc(revisi[0].komentar_review)}"</b> (${esc(revisi[0].log_id)})</p>
          </div>
        </div>
        <button type="button" onclick="openRevisiModal('${esc(revisi[0].log_id)}')" class="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shrink-0 cursor-pointer">
          Perbaiki
        </button>
      </section>
    ` : ""}

    <!-- Summary Strip -->
    <section class="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div class="bg-white rounded-xl border border-line p-3.5">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Disetujui</p>
        <p class="font-headline text-2xl font-bold text-tertiary tabular-nums mt-0.5">${approved.length}</p>
      </div>
      <div class="bg-white rounded-xl border border-line p-3.5">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Pending</p>
        <p class="font-headline text-2xl font-bold text-amber-700 tabular-nums mt-0.5">${pending.length}</p>
      </div>
      <div class="bg-white rounded-xl border border-line p-3.5">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Revisi</p>
        <p class="font-headline text-2xl font-bold ${revisi.length ? "text-red-600" : "text-ink"} tabular-nums mt-0.5">${revisi.length}</p>
      </div>
      <div class="bg-white rounded-xl border border-line p-3.5">
        <p class="text-[11px] font-bold uppercase text-ink-subtle">Total Jam</p>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums mt-0.5">${totalJam} <span class="text-xs font-semibold text-ink-subtle">jam</span></p>
      </div>
    </section>

    <!-- Form Tambah Logbook Harian + Upload Foto/File ke Google Drive + Mentor Terpilih & WA -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <h2 class="font-headline text-base font-bold text-ink">Input Logbook Harian</h2>
        <a href="${esc(MagangStore.DRIVE_FOLDER_URL)}" target="_blank" rel="noopener" class="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-1">
          <span class="material-symbols-outlined text-[15px]">cloud_upload</span>
          Folder Drive Bukti
        </a>
      </div>

      <form id="form-new-logbook" onsubmit="handleCreateLogbook(event)" class="space-y-3.5">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold text-ink mb-1">Tanggal *</label>
            <input name="tanggal" type="date" required value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-ink mb-1">Jam Kerja *</label>
            <input name="jam_kerja" type="number" step="0.5" min="0.5" max="14" value="8" required class="w-full px-3 py-2 rounded-lg border border-line text-sm focus:border-primary outline-none tabular-nums" />
          </div>
          <div>
            <label class="block text-xs font-bold text-ink mb-1">Output / Hasil *</label>
            <input name="output_hasil" type="text" required placeholder="Contoh: Draft ERD / Laporan QA" class="w-full px-3 py-2 rounded-lg border border-line text-sm focus:border-primary outline-none" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-ink mb-1">Ringkasan Kegiatan *</label>
          <textarea name="ringkasan_kegiatan" rows="3" required placeholder="Tuliskan aktivitas yang dikerjakan hari ini..." class="w-full px-3 py-2 rounded-lg border border-line text-sm focus:border-primary outline-none resize-none"></textarea>
        </div>

        <!-- Mentor Terpilih & Nomor WhatsApp Mentor (Diisi Peserta) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-line">
          <div class="space-y-2">
            <div>
              <label class="block text-xs font-bold text-ink mb-1">Mentor Terpilih (Penilai) *</label>
              <select name="pembimbing_id" id="log-mentor-select" onchange="onMentorSelectChanged(this.value)" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:border-primary outline-none">
                ${ref_pembimbing.map(pb => `<option value="${esc(pb.pembimbing_id)}" ${pb.pembimbing_id === defaultPbId ? "selected" : ""}>${esc(pb.nama_lengkap)} (${esc(pb.peran)})</option>`).join("")}
                <option value="__CUSTOM__">+ Tulis nama mentor sendiri...</option>
              </select>
            </div>
            <div id="log-mentor-custom-wrap" class="hidden">
              <label class="block text-xs font-bold text-ink mb-1">Nama Mentor (Tulis Sendiri) *</label>
              <input name="mentor_custom_name" id="log-mentor-custom-name" type="text" placeholder="Contoh: Budi Santoso, S.T." class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:border-primary outline-none" />
            </div>
          </div>
          <div>
            <label id="log-mentor-wa-label" class="block text-xs font-bold text-ink mb-1">No. WhatsApp Mentor (Isi Sendiri) *</label>
            <input name="mentor_wa" id="log-mentor-wa" type="tel" required value="${esc(savedMentorWa)}" placeholder="0812xxxxxxxx" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:border-primary outline-none" />
            <p id="log-mentor-wa-hint" class="hidden text-[11px] text-amber-800 mt-1">Wajib diisi saat menulis nama mentor sendiri.</p>
          </div>
        </div>

        <!-- Upload Foto / File ke Google Drive -->
        <div class="space-y-2">
          <label class="block text-xs font-bold text-ink">Upload Foto / File Bukti (Disimpan ke Google Drive)</label>
          <div class="p-3.5 rounded-xl border-2 border-dashed border-line bg-slate-50/70 hover:border-primary transition-colors space-y-2.5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <input id="logbook-file-input" type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" onchange="handleLogbookFileSelect(event)" class="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-primary file:text-white file:font-bold file:text-xs file:cursor-pointer" />
              <span class="text-[11px] text-ink-subtle">JPG, PNG, PDF, Office (Maks. 6MB)</span>
            </div>
            <div id="logbook-upload-preview" class="${pendingUploadFile ? "" : "hidden"}">
              ${pendingUploadFile ? renderUploadPreviewHtml(pendingUploadFile) : ""}
            </div>
          </div>

          <input name="link_bukti" type="url" placeholder="Atau tempel link Google Drive manual (opsional jika sudah upload file)" class="w-full px-3 py-2 rounded-lg border border-line text-xs focus:border-primary outline-none" />
        </div>

        <div class="flex justify-end pt-1">
          <button type="submit" id="btn-submit-logbook" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-container text-white text-xs sm:text-sm font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[18px]">cloud_upload</span>
            <span>Simpan &amp; Buat Link Review Mentor</span>
          </button>
        </div>
      </form>
    </section>

    <!-- Riwayat Logbook -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 class="font-headline text-base font-bold text-ink">Riwayat Logbook (${filtered.length})</h3>
        <div class="flex flex-wrap gap-1.5">
          ${["Semua", "Disetujui", "Pending", "Revisi"].map(st => `
            <button type="button" onclick="setLogbookFilter('${st}')" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${logbookFilter === st ? "bg-primary text-white" : "bg-slate-100 text-ink-muted hover:text-ink"}">${st}</button>
          `).join("")}
        </div>
      </div>

      ${filtered.length ? `
        <div class="space-y-3">
          ${filtered.map(l => {
            const pb = lookupPembimbing(l.pembimbing_id);
            const isRev = l.status_verifikasi === "Revisi";
            const meta = MagangStore.getLogbookMeta(l.log_id);
            const isSigned = Boolean(meta.signature) || String(l.komentar_review || "").includes("TTD Mentor:") || String(l.komentar_review || "").includes("Ditandatangani oleh");
            const thumbUrl = meta.preview?.dataUrl && String(meta.preview.dataUrl).startsWith("data:image/") ? meta.preview.dataUrl : "";
            return `
              <article class="p-4 rounded-xl border ${isRev ? "border-red-300 bg-red-50/40" : "border-line bg-slate-50/50"} space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-primary tabular-nums">${esc(l.log_id)}</span>
                    <span class="text-xs font-semibold text-ink">${formatDateID(l.tanggal)}</span>
                    <span class="px-2 py-0.5 rounded bg-white border border-line text-[11px] font-bold text-ink-muted tabular-nums">${esc(l.jam_kerja)} jam</span>
                    ${isSigned ? `<span class="px-2 py-0.5 rounded-full bg-teal-50 text-tertiary border border-teal-200 text-[10px] font-bold">✓ TTD Mentor</span>` : ""}
                  </div>
                  ${statusPill(l.status_verifikasi)}
                </div>

                <div class="flex flex-col sm:flex-row gap-3 items-start">
                  <div class="flex-1 space-y-1 min-w-0">
                    <p class="text-sm font-semibold text-ink">${esc(l.ringkasan_kegiatan)}</p>
                    <p class="text-xs text-ink-muted"><b>Output:</b> ${esc(l.output_hasil || "-")}</p>
                    <p class="text-[11px] text-ink-subtle">Mentor: <b class="text-ink">${esc(pb ? pb.nama_lengkap : l.pembimbing_id || "-")}</b></p>
                  </div>
                  ${thumbUrl ? `<img src="${thumbUrl}" alt="Bukti" class="w-20 h-16 rounded-lg object-cover border border-line shrink-0" />` : ""}
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-xs">
                  <div class="flex flex-wrap items-center gap-2">
                    ${isUrl(l.link_bukti) ? `<a href="${esc(l.link_bukti)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg bg-white border border-line hover:border-primary text-primary font-bold inline-flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">open_in_new</span> Bukti Drive</a>` : ""}
                    <button type="button" onclick="sendLogbookToMentorWA('${esc(l.log_id)}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                      <span class="material-symbols-outlined text-[14px]">chat</span> Kirim Link WA Mentor
                    </button>
                    <button type="button" onclick="copyLogbookReviewLink('${esc(l.log_id)}')" class="px-2.5 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink font-bold inline-flex items-center gap-1 cursor-pointer">
                      <span class="material-symbols-outlined text-[14px]">link</span> Salin Link
                    </button>
                  </div>
                  ${isRev ? `
                    <button type="button" onclick="openRevisiModal('${esc(l.log_id)}')" class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <span class="material-symbols-outlined text-[15px]">edit</span>
                      Perbaiki
                    </button>
                  ` : ""}
                </div>

                ${l.komentar_review ? `
                  <div class="p-2.5 rounded-lg text-xs ${isRev ? "bg-red-100/80 text-red-900" : "bg-white border border-line text-ink-muted"}">
                    <span class="font-bold">Review Mentor:</span> ${esc(l.komentar_review)}
                  </div>
                ` : ""}
              </article>
            `;
          }).join("")}
        </div>
      ` : `
        <div class="p-6 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">
          Belum ada catatan logbook.
        </div>
      `}
    </section>
  `;
}

// ==============================================================================
// MENU 4: PERMINTAAN SURAT & SERTIFIKAT (SURAT PENGANTAR, SELESAI, SERTIFIKAT)
// ==============================================================================

function viewPermintaanSurat() {
  const { peserta: p, periode: prd, penilaian, surat_menyurat: rawSurat } = currentBundle;
  // Filter keluar dokumen Tanda Terima Uang Saku (khusus Admin Panel)
  const surat_menyurat = (rawSurat || []).filter(s => {
    const jenis = String(s.jenis_surat || "").toLowerCase();
    const pid = String(s.pencairan_id || "").trim().toUpperCase();
    return !jenis.includes("uang saku") && !pid.startsWith("PYR-");
  });
  const suratSertifikat = surat_menyurat.find(s => ["sertifikat", "surat keterangan selesai", "keterangan selesai"].includes(String(s.jenis_surat).toLowerCase())) || null;
  const linkSertifikat = penilaian?.link_sertifikat || (suratSertifikat?.status_surat === "Terbit" ? suratSertifikat.link_file_pdf : "");
  const nilaiAkhir = Number(penilaian?.nilai_akhir || 0);
  const predikat = nilaiAkhir >= 91 ? "Sangat Baik (A)" : nilaiAkhir >= 76 ? "Baik (B)" : nilaiAkhir >= 61 ? "Cukup (C)" : "-";

  return `
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <!-- Form Permintaan Surat -->
      <div class="lg:col-span-6 bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3.5">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Ajukan Permintaan Surat</h2>

        <form id="form-request-surat" onsubmit="handleRequestSurat(event)" class="space-y-3 text-xs">
          <div>
            <label class="block font-bold text-ink mb-1">Jenis Surat *</label>
            <select name="jenis_surat" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm outline-none focus:border-primary">
              <option value="Pengantar">Surat Pengantar Magang</option>
              <option value="Balasan">Surat Balasan Penerimaan</option>
              <option value="Surat Keterangan Selesai">Surat Keterangan Selesai Magang</option>
              <option value="Sertifikat">Sertifikat Magang</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tujuan Surat *</label>
            <input name="tujuan_surat" required value="${esc(p.asal_instansi ? "Dekan / Kepala " + p.asal_instansi : "")}" placeholder="Contoh: Dekan Fakultas Teknik UNG" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm outline-none focus:border-primary" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tautan Berkas / Laporan Akhir (Opsional)</label>
            <input name="link_laporan_akhir" type="url" placeholder="https://drive.google.com/..." class="w-full px-3 py-2.5 rounded-lg border border-line text-sm outline-none focus:border-primary" />
          </div>
          <button type="submit" class="w-full py-2.5 px-4 rounded-xl bg-primary hover:bg-primary-container text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[18px]">send</span>
            Kirim Permintaan Surat
          </button>
        </form>
      </div>

      <!-- Ringkasan Nilai & Sertifikat -->
      <div class="lg:col-span-6 bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Nilai &amp; Sertifikat</h2>
          ${penilaian ? `<span class="px-2.5 py-1 rounded-full bg-teal-50 text-tertiary border border-teal-200 text-xs font-bold">${predikat}</span>` : statusPill("Belum Dinilai")}
        </div>

        ${penilaian ? `
          <div class="grid grid-cols-4 gap-2 text-center">
            <div class="p-3 rounded-xl bg-primary text-white">
              <p class="text-[10px] uppercase opacity-85 font-bold">Akhir</p>
              <p class="font-headline text-xl font-bold tabular-nums">${esc(penilaian.nilai_akhir)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-[10px] uppercase text-ink-subtle font-bold">Disiplin</p>
              <p class="font-headline text-lg font-bold text-ink tabular-nums">${esc(penilaian.nilai_disiplin)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-[10px] uppercase text-ink-subtle font-bold">Teknis</p>
              <p class="font-headline text-lg font-bold text-ink tabular-nums">${esc(penilaian.nilai_teknis)}</p>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-line">
              <p class="text-[10px] uppercase text-ink-subtle font-bold">Komunikasi</p>
              <p class="font-headline text-lg font-bold text-ink tabular-nums">${esc(penilaian.nilai_komunikasi)}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="PenilaianPKLForm.open('${esc(currentMagangId)}', {mode:'readonly'})" class="px-3.5 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px] text-primary">print</span>
              Form Nilai
            </button>
            ${(prd?.status_magang === "Selesai" || suratSertifikat?.status_surat === "Terbit") ? `
              <button type="button" onclick="openPesertaSertifikat()" class="px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <span class="material-symbols-outlined text-[16px]">workspace_premium</span>
                Cetak Sertifikat (2 Hal)
              </button>
            ` : ""}
            ${isUrl(linkSertifikat) ? `
              <a href="${esc(linkSertifikat)}" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-tertiary hover:opacity-95 text-white text-xs font-bold inline-flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[16px]">download</span>
                Unduh Drive
              </a>
            ` : ""}
          </div>
        ` : `
          <div class="p-5 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">
            Nilai &amp; sertifikat akan muncul setelah pembimbing menyelesaikan evaluasi akhir.
          </div>
        `}
      </div>
    </section>

    <!-- Daftar Surat & Dokumen -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
      <h3 class="font-headline text-base font-bold text-ink">Riwayat Permintaan &amp; Arsip Surat (${surat_menyurat.length})</h3>

      ${surat_menyurat.length ? `
        <!-- Mobile Cards -->
        <div class="md:hidden space-y-2.5">
          ${surat_menyurat.map(s => `
            <div class="p-3.5 rounded-xl border border-line bg-slate-50/60 space-y-2 text-xs">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="font-bold text-ink">${esc(s.jenis_surat)}</p>
                  <p class="text-[11px] text-ink-subtle tabular-nums">${esc(s.nomor_surat || s.surat_id)} • ${formatDateID(s.tanggal_request)}</p>
                </div>
                ${statusPill(s.status_surat)}
              </div>
              <div class="flex items-center justify-between gap-2 pt-1">
                <span class="text-[11px] text-ink-muted truncate">${esc(s.tujuan_surat || "-")}</span>
                ${String(s.jenis_surat).toLowerCase().includes("selesai") && s.status_surat === "Terbit" ? `<button type="button" onclick="SuratKeteranganGenerator.open('${esc(currentMagangId)}', {mode:'peserta', suratId:'${esc(s.surat_id)}'})" class="px-3 py-1.5 rounded-lg bg-tertiary text-white font-bold text-[11px] shrink-0 cursor-pointer">Cetak</button>` : (isUrl(s.link_file_pdf) ? `<button type="button" onclick="downloadAndOpenSurat('${esc(s.surat_id)}', '${esc(s.link_file_pdf)}')" class="px-3 py-1.5 rounded-lg bg-primary text-white font-bold text-[11px] shrink-0 cursor-pointer">Unduh</button>` : `<span class="text-[11px] text-ink-subtle shrink-0">Proses</span>`)}
              </div>
            </div>
          `).join("")}
        </div>

        <!-- Desktop Table -->
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-line text-ink-subtle">
                <th class="py-2.5 pr-3 font-bold">Jenis Surat</th>
                <th class="py-2.5 px-3 font-bold">Nomor Surat</th>
                <th class="py-2.5 px-3 font-bold">Tujuan</th>
                <th class="py-2.5 px-3 font-bold">Status</th>
                <th class="py-2.5 pl-3 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${surat_menyurat.map(s => `
                <tr>
                  <td class="py-3 pr-3">
                    <p class="font-bold text-ink">${esc(s.jenis_surat)}</p>
                    <p class="text-[11px] text-ink-subtle tabular-nums">${esc(s.surat_id)} • ${formatDateID(s.tanggal_request)}</p>
                  </td>
                  <td class="py-3 px-3 font-semibold text-ink tabular-nums">${esc(s.nomor_surat || "-")}</td>
                  <td class="py-3 px-3 text-ink-muted">
                    <p>${esc(s.tujuan_surat || "-")}</p>
                  </td>
                  <td class="py-3 px-3">${statusPill(s.status_surat)}</td>
                  <td class="py-3 pl-3 text-right">
                    <div class="inline-flex items-center gap-1.5">
                      ${String(s.jenis_surat).toLowerCase().includes("selesai") && s.status_surat === "Terbit" ? `
                        <button type="button" onclick="SuratKeteranganGenerator.open('${esc(currentMagangId)}', {mode:'peserta', suratId:'${esc(s.surat_id)}'})" class="px-3 py-1.5 rounded-lg bg-tertiary hover:opacity-95 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                          <span class="material-symbols-outlined text-[14px]">print</span>
                          Cetak PDF
                        </button>
                      ` : ""}
                      ${isUrl(s.link_file_pdf) ? `
                        <button type="button" onclick="downloadAndOpenSurat('${esc(s.surat_id)}', '${esc(s.link_file_pdf)}')" class="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-primary hover:text-white text-ink font-bold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer">
                          <span class="material-symbols-outlined text-[14px]">download</span>
                          Unduh
                        </button>
                      ` : (!String(s.jenis_surat).toLowerCase().includes("selesai") ? `<span class="text-[11px] text-ink-subtle">Menunggu PDF</span>` : "")}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="p-5 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">
          Belum ada arsip surat.
        </div>
      `}
    </section>
  `;
}

// ==============================================================================
// ACTION HANDLERS (ALL 6 STAGES)
// ==============================================================================

async function handleSaveProfile(e, forceStatus) {
  if (e) e.preventDefault();
  const form = document.getElementById("form-profil");
  const fd = new FormData(form);
  const updates = {};
  fd.forEach((v, k) => { updates[k] = String(v || "").trim(); });
  if (currentBundle.pendaftaran?.daftar_id) updates.daftar_id = currentBundle.pendaftaran.daftar_id;
  if (forceStatus) updates.status_seleksi = forceStatus;

  const res = await MagangStore.updateProfile(currentMagangId, updates);
  if (res.success) {
    reloadAndRender();
    showToast(forceStatus === "Menunggu" ? "Pendaftaran berhasil diajukan (Status: Menunggu)!" : "Profil & berkas berhasil disimpan.", "success");
  } else {
    showToast(res.message || "Gagal menyimpan profil.", "error");
  }
}

async function handleConfirmStart(periodeId, dohMulai) {
  const res = await MagangStore.confirmStartDate(currentMagangId, periodeId, dohMulai);
  if (res.success) {
    reloadAndRender();
    showToast(`DoH / Tanggal Mulai (${formatDateID(dohMulai)}) telah dikonfirmasi sesuai!`, "success");
  }
}

function setJadwalFilter(cat) {
  jadwalFilter = cat;
  reloadAndRender();
}

async function handleConfirmSchedule(jadwalId) {
  const res = await MagangStore.confirmSchedule(currentMagangId, jadwalId);
  if (res.success) {
    reloadAndRender();
    showToast("Kehadiran jadwal orientasi/kegiatan berhasil dikonfirmasi!", "success");
  }
}

function setLogbookFilter(st) {
  logbookFilter = st;
  reloadAndRender();
}

function renderUploadPreviewHtml(fileObj) {
  const isImg = String(fileObj.mime || "").startsWith("image/");
  return `
    <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-line">
      <div class="flex items-center gap-2.5 min-w-0">
        ${isImg && fileObj.previewUrl
          ? `<img src="${fileObj.previewUrl}" alt="Preview" class="w-12 h-12 rounded-lg object-cover shrink-0 border border-line" />`
          : `<div class="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-[20px]">description</span></div>`}
        <div class="min-w-0">
          <p class="text-xs font-bold text-ink truncate">${esc(fileObj.name)}</p>
          <p class="text-[11px] text-tertiary font-semibold">Siap diunggah ke Google Drive</p>
        </div>
      </div>
      <button type="button" onclick="clearLogbookUpload()" class="p-1 rounded-lg hover:bg-red-50 text-red-600 cursor-pointer shrink-0">
        <span class="material-symbols-outlined text-[18px]">close</span>
      </button>
    </div>
  `;
}

function onMentorSelectChanged(pbId) {
  const customWrap = document.getElementById("log-mentor-custom-wrap");
  const customInput = document.getElementById("log-mentor-custom-name");
  const waInput = document.getElementById("log-mentor-wa");
  const waLabel = document.getElementById("log-mentor-wa-label");
  const waHint = document.getElementById("log-mentor-wa-hint");
  const isCustom = pbId === "__CUSTOM__";

  if (customWrap) customWrap.classList.toggle("hidden", !isCustom);
  if (customInput) {
    customInput.required = isCustom;
    if (isCustom) customInput.focus();
    else customInput.value = "";
  }
  if (waLabel) {
    waLabel.textContent = isCustom
      ? "No. WhatsApp Mentor * (Wajib)"
      : "No. WhatsApp Mentor (Isi Sendiri) *";
  }
  if (waHint) waHint.classList.toggle("hidden", !isCustom);

  if (waInput) {
    waInput.required = true;
    if (isCustom) {
      waInput.value = "";
    } else {
      const pb = lookupPembimbing(pbId);
      const savedWa = localStorage.getItem(`pani_mentor_wa_${currentMagangId}`) || "";
      if (!waInput.value.trim()) {
        waInput.value = pb?.no_wa || savedWa || "";
      }
    }
  }
}

function handleLogbookFileSelect(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 6 * 1024 * 1024) {
    showToast("Ukuran file maksimal 6MB.", "error");
    e.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const rawDataUrl = reader.result;
    // Kompresi foto agar cepat diunggah ke Google Drive & hemat storage
    if (file.type.startsWith("image/")) {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        pendingUploadFile = { base64: compressed, name: file.name, mime: "image/jpeg", previewUrl: compressed };
        const box = document.getElementById("logbook-upload-preview");
        if (box) { box.innerHTML = renderUploadPreviewHtml(pendingUploadFile); box.classList.remove("hidden"); }
      };
      img.src = rawDataUrl;
    } else {
      pendingUploadFile = { base64: rawDataUrl, name: file.name, mime: file.type || "application/octet-stream", previewUrl: "" };
      const box = document.getElementById("logbook-upload-preview");
      if (box) { box.innerHTML = renderUploadPreviewHtml(pendingUploadFile); box.classList.remove("hidden"); }
    }
  };
  reader.readAsDataURL(file);
}

function clearLogbookUpload() {
  pendingUploadFile = null;
  const inp = document.getElementById("logbook-file-input");
  if (inp) inp.value = "";
  const box = document.getElementById("logbook-upload-preview");
  if (box) { box.innerHTML = ""; box.classList.add("hidden"); }
}

function encodeSnapshotB64(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function getAppBaseDirectoryUrl(hrefInput) {
  const rawHref = hrefInput || window.location.href;
  const parsed = new URL(rawHref);
  // Bersihkan nama halaman (peserta.html, peserta, peserta/, index.html, dll.) agar selalu menunjuk ke folder root aplikasi aktif
  let cleanPath = parsed.pathname.replace(/\/(index|peserta|mentor|admin|review-logbook)(\.html)?\/?$/i, "/");
  if (!cleanPath.endsWith("/")) {
    cleanPath = cleanPath.replace(/\/[^/]*$/, "/");
  }
  return `${parsed.origin === "null" ? parsed.protocol + "//" : parsed.origin}${cleanPath}`;
}

function buildMentorReviewUrl(log) {
  const p = currentBundle.peserta;
  const pb = lookupPembimbing(log.pembimbing_id);
  const snap = {
    log: log.log_id,
    mgn: log.magang_id,
    nama: p.nama_lengkap,
    dept: currentBundle.divisi?.nama_divisi || p.Departemen || "",
    inst: p.asal_instansi || "",
    tgl: log.tanggal,
    jam: log.jam_kerja,
    keg: log.ringkasan_kegiatan,
    out: log.output_hasil,
    lnk: log.link_bukti,
    st: log.status_verifikasi,
    pb: log.pembimbing_id,
    pbNama: pb?.nama_lengkap || log.pembimbing_id || ""
  };
  const baseUrl = new URL("review-logbook.html", getAppBaseDirectoryUrl());
  baseUrl.searchParams.set("log", log.log_id);
  baseUrl.searchParams.set("d", encodeSnapshotB64(snap));
  return baseUrl.toString();
}

function copyLogbookReviewLink(logId) {
  const log = currentBundle.logbook.find(l => l.log_id === logId);
  if (!log) return;
  const url = buildMentorReviewUrl(log);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast("Link penilaian mentor berhasil disalin!", "success"));
  } else {
    prompt("Salin link penilaian logbook untuk mentor:", url);
  }
}

function sendLogbookToMentorWA(logId) {
  const log = currentBundle.logbook.find(l => l.log_id === logId);
  if (!log) return;
  const p = currentBundle.peserta;
  const pb = lookupPembimbing(log.pembimbing_id);
  const meta = MagangStore.getLogbookMeta(log.log_id);
  const defaultWa = meta.preview?.mentorWa
    || log.no_wa_mentor
    || (pb ? (localStorage.getItem(`pani_mentor_wa_${currentMagangId}`) || pb.no_wa || "") : "");

  let waInput = defaultWa;
  if (!waInput) {
    waInput = prompt("Masukkan Nomor WhatsApp Mentor (contoh: 0812xxxxxxxx):", "") || "";
    if (waInput.trim()) {
      try { localStorage.setItem(`pani_mentor_wa_${currentMagangId}`, waInput.trim()); } catch (e) {}
    }
  }
  const cleanWa = normalizeWa(waInput);
  if (!cleanWa) {
    showToast("Nomor WhatsApp mentor belum diisi.", "error");
    return;
  }

  const reviewUrl = buildMentorReviewUrl(log);
  const msg = [
    `Halo Bapak/Ibu ${pb?.nama_lengkap || log.pembimbing_id || "Pembimbing"},`,
    `Mohon izin untuk review & tanda tangan logbook magang harian saya:`,
    ``,
    `• Nama: ${p.nama_lengkap} (${p.magang_id})`,
    `• Tanggal: ${formatDateID(log.tanggal)} (${log.jam_kerja} jam)`,
    `• Kegiatan: ${log.ringkasan_kegiatan}`,
    `• Output: ${log.output_hasil || "-"}`,
    ``,
    `Klik tautan berikut untuk melihat preview bukti & memberikan penilaian/TTD:`,
    reviewUrl
  ].join("\n");

  window.open(`https://wa.me/${cleanWa}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
}

async function handleCreateLogbook(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const entry = {};
  fd.forEach((v, k) => { entry[k] = String(v || "").trim(); });

  const isCustomMentor = entry.pembimbing_id === "__CUSTOM__";
  if (isCustomMentor) {
    if (!entry.mentor_custom_name) {
      showToast("Nama mentor wajib diisi jika memilih tulis sendiri.", "error");
      const ci = document.getElementById("log-mentor-custom-name");
      if (ci) ci.focus();
      return;
    }
    const cleanCustomWa = normalizeWa(entry.mentor_wa);
    if (!cleanCustomWa || cleanCustomWa.length < 9) {
      showToast("Jika menulis nama mentor sendiri, nomor WhatsApp mentor wajib diisi dengan benar (contoh: 0812xxxxxxxx).", "error");
      const wi = document.getElementById("log-mentor-wa");
      if (wi) wi.focus();
      return;
    }
    entry.pembimbing_id = entry.mentor_custom_name;
    entry.is_custom_mentor = true;
  } else if (entry.mentor_wa && normalizeWa(entry.mentor_wa).length < 9) {
    showToast("Nomor WhatsApp mentor tidak valid (contoh: 0812xxxxxxxx).", "error");
    const wi = document.getElementById("log-mentor-wa");
    if (wi) wi.focus();
    return;
  }
  delete entry.mentor_custom_name;

  if (!pendingUploadFile && !entry.link_bukti) {
    showToast("Unggah foto/file bukti atau isi tautan Google Drive terlebih dahulu.", "error");
    return;
  }

  if (pendingUploadFile) {
    entry.file_base64 = pendingUploadFile.base64;
    entry.file_name = pendingUploadFile.name;
    entry.file_mime = pendingUploadFile.mime;
    entry.local_preview_url = pendingUploadFile.previewUrl;
  }

  const btn = document.getElementById("btn-submit-logbook");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span><span>Mengunggah ke Drive...</span>`;
  }

  const res = await MagangStore.submitLogbook(currentMagangId, entry);
  pendingUploadFile = null;
  if (res.success) {
    lastSubmittedLogId = res.log_id || null;
    logbookFilter = "Semua";
    reloadAndRender();
    showToast(`Logbook ${res.log_id || ""} tersimpan! Klik "Kirim ke WA Mentor" untuk mengirimkan link penilaian.`, "success");
  } else {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">cloud_upload</span><span>Simpan &amp; Buat Link Review Mentor</span>`;
    }
    showToast(res.message || "Gagal mengirim logbook.", "error");
  }
}

function openRevisiModal(logId) {
  const log = currentBundle.logbook.find(l => l.log_id === logId);
  if (!log) return;
  document.getElementById("rev-log-id").value = log.log_id;
  document.getElementById("rev-mentor-note").textContent = log.komentar_review || "Perbaiki detail kegiatan dan tautan bukti.";
  document.getElementById("rev-tanggal").value = log.tanggal || MagangStore.todayISO();
  document.getElementById("rev-jam").value = log.jam_kerja || 8;
  document.getElementById("rev-ringkasan").value = log.ringkasan_kegiatan || "";
  document.getElementById("rev-output").value = log.output_hasil || "";
  document.getElementById("rev-link").value = log.link_bukti || "";
  document.getElementById("rev-catatan").value = "";
  document.getElementById("modal-revisi").classList.remove("hidden");
}

function closeRevisiModal() {
  document.getElementById("modal-revisi").classList.add("hidden");
}

async function handleRevisiSubmit(e) {
  e.preventDefault();
  const logId = document.getElementById("rev-log-id").value;
  const payload = {
    tanggal: document.getElementById("rev-tanggal").value,
    jam_kerja: document.getElementById("rev-jam").value,
    ringkasan_kegiatan: document.getElementById("rev-ringkasan").value.trim(),
    output_hasil: document.getElementById("rev-output").value.trim(),
    link_bukti: document.getElementById("rev-link").value.trim(),
    catatan_perbaikan: document.getElementById("rev-catatan").value.trim()
  };

  const res = await MagangStore.resubmitLogbook(currentMagangId, logId, payload);
  if (res.success) {
    closeRevisiModal();
    reloadAndRender();
    showToast(`Revisi ${logId} berhasil dikirim ulang (Status: Pending).`, "success");
  }
}

async function downloadAndOpenSurat(suratId, url) {
  await MagangStore.markDocumentDownloaded(currentMagangId, suratId);
  reloadAndRender();
  window.open(url, "_blank", "noopener");
  showToast("Status unduhan dokumen tercatat.", "info");
}

async function handleRequestSurat(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = {};
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });

  const res = await MagangStore.requestSurat(currentMagangId, payload);
  if (res.success) {
    reloadAndRender();
    showToast(`Pengajuan ${payload.jenis_surat} (${res.surat_id || ""}) berhasil dikirim ke tim L&D!`, "success");
  }
}

// ==============================================================================
// DOCUMENT MODALS: SURAT BALASAN & TRANSKRIP NILAI
// ==============================================================================

function closeDocModal() {
  document.getElementById("modal-document").classList.add("hidden");
}

async function printDocumentNow(suratId) {
  if (suratId) {
    await MagangStore.markDocumentDownloaded(currentMagangId, suratId);
  }
  window.print();
}

function openSuratBalasanPreview(suratId) {
  const { peserta: p, periode: prd, divisi, surat_menyurat } = currentBundle;
  const s = surat_menyurat.find(x => x.surat_id === suratId);
  if (!s) return;

  document.getElementById("doc-modal-title").textContent = `Surat Balasan — ${s.nomor_surat || s.surat_id}`;
  document.getElementById("print-area").innerHTML = `
    <div class="border border-slate-300 rounded-xl p-6 space-y-5 text-xs text-slate-800 bg-white leading-relaxed">
      <div class="border-b-2 border-slate-800 pb-3 flex justify-between items-center gap-3">
        <div>
          <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" class="h-7 w-auto object-contain mb-1.5" />
          <h4 class="font-headline text-base font-bold text-slate-900">SURAT BALASAN PENERIMAAN MAGANG</h4>
        </div>
        <span class="font-bold text-right">${esc(s.nomor_surat || "-")}</span>
      </div>
      <div>
        <p>Kepada Yth.</p>
        <p class="font-bold">${esc(s.tujuan_surat || "-")}</p>
        <p class="mt-3">Dengan hormat,</p>
        <p class="mt-2">Menanggapi surat permohonan magang dengan nomor <b>${esc(p["Nomor Surat"] || "-")}</b>, bersama ini kami sampaikan bahwa peserta berikut dinyatakan <b>DITERIMA</b> untuk melaksanakan program magang di lingkungan Pani Gold Project:</p>
      </div>
      <div class="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
        <p><b>Nama:</b> ${esc(p.nama_lengkap)} (${esc(p.nim_nis)})</p>
        <p><b>ID Magang:</b> ${esc(p.magang_id)}</p>
        <p><b>Instansi / Prodi:</b> ${esc(p.asal_instansi || "-")} — ${esc(p.prodi || "-")}</p>
        <p><b>Divisi Penempatan:</b> ${esc(divisi?.nama_divisi || p.Departemen || "-")}</p>
        <p><b>Periode / DoH:</b> ${prd ? `${formatDateID(prd.periode_mulai)} s.d. ${formatDateID(prd.periode_selesai)} (${prd.durasi_hari} hari)` : "-"}</p>
      </div>
      <p>Demikian surat balasan ini kami sampaikan untuk dipergunakan sebagaimana mestinya.</p>
      <div class="pt-4 text-right">
        <p>Gorontalo, ${formatDateID(s.tanggal_request)}</p>
        <p class="font-bold mt-6">Learning &amp; Development Department</p>
      </div>
    </div>
  `;
  document.getElementById("doc-modal-footer").innerHTML = `
    <span class="text-[11px] text-ink-subtle">Gunakan tombol Cetak untuk menyimpan sebagai PDF.</span>
    <button type="button" onclick="printDocumentNow('${esc(s.surat_id)}')" class="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
      <span class="material-symbols-outlined text-[15px]">print</span> Cetak / Simpan PDF
    </button>
  `;
  document.getElementById("modal-document").classList.remove("hidden");
}

function openTranskripModal() {
  const { peserta: p, periode: prd, divisi, penilaian } = currentBundle;
  if (!penilaian) return;
  const pb = lookupPembimbing(penilaian.pembimbing_id);

  document.getElementById("doc-modal-title").textContent = `Transkrip Penilaian Magang — ${p.nama_lengkap}`;
  document.getElementById("print-area").innerHTML = `
    <div class="border border-slate-300 rounded-xl p-6 space-y-5 text-xs text-slate-800 bg-white">
      <div class="border-b-2 border-slate-800 pb-3 flex justify-between items-center gap-3">
        <div>
          <img src="./assets/Logo-MGR-Long-default.png" alt="Merdeka Gold Resources" class="h-7 w-auto object-contain mb-1.5" />
          <h4 class="font-headline text-lg font-bold text-slate-900">TRANSKRIP EVALUASI &amp; PENILAIAN MAGANG</h4>
        </div>
        <span class="font-bold">${esc(penilaian.nilai_id)}</span>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div><span class="text-slate-500">Nama Peserta:</span> <b>${esc(p.nama_lengkap)}</b></div>
        <div><span class="text-slate-500">NIM / NIS:</span> <b>${esc(p.nim_nis)}</b></div>
        <div><span class="text-slate-500">Instansi:</span> <b>${esc(p.asal_instansi || "-")}</b></div>
        <div><span class="text-slate-500">Divisi:</span> <b>${esc(divisi?.nama_divisi || p.Departemen || "-")}</b></div>
        <div class="col-span-2"><span class="text-slate-500">Periode Magang:</span> <b>${prd ? `${formatDateID(prd.periode_mulai)} s.d. ${formatDateID(prd.periode_selesai)}` : "-"}</b></div>
      </div>

      <table class="w-full border border-slate-200 text-xs">
        <thead class="bg-slate-100">
          <tr><th class="p-2.5 text-left border-b border-slate-200">Aspek Penilaian</th><th class="p-2.5 text-right border-b border-slate-200">Skor (0–100)</th></tr>
        </thead>
        <tbody>
          <tr><td class="p-2.5 border-b border-slate-100">Disiplin &amp; Kehadiran</td><td class="p-2.5 text-right font-bold tabular-nums border-b border-slate-100">${esc(penilaian.nilai_disiplin)}</td></tr>
          <tr><td class="p-2.5 border-b border-slate-100">Kompetensi Teknis &amp; Output Kerja</td><td class="p-2.5 text-right font-bold tabular-nums border-b border-slate-100">${esc(penilaian.nilai_teknis)}</td></tr>
          <tr><td class="p-2.5 border-b border-slate-100">Komunikasi &amp; Kolaborasi Tim</td><td class="p-2.5 text-right font-bold tabular-nums border-b border-slate-100">${esc(penilaian.nilai_komunikasi)}</td></tr>
          <tr class="bg-teal-50"><td class="p-2.5 font-bold">NILAI AKHIR</td><td class="p-2.5 text-right font-headline text-base font-bold text-tertiary tabular-nums">${esc(penilaian.nilai_akhir)}</td></tr>
        </tbody>
      </table>

      <div class="p-3 rounded-lg bg-slate-50 border border-slate-200">
        <p class="font-bold">Catatan Pembimbing Lapangan:</p>
        <p class="mt-1">${esc(penilaian.catatan_akhir || "-")}</p>
      </div>

      <div class="pt-4 text-right">
        <p>Pembimbing Lapangan,</p>
        <p class="font-bold mt-8">${esc(pb ? pb.nama_lengkap : penilaian.pembimbing_id)}</p>
      </div>
    </div>
  `;
  document.getElementById("doc-modal-footer").innerHTML = `
    <span class="text-[11px] text-ink-subtle">Siap cetak atau simpan PDF.</span>
    <button type="button" onclick="window.print()" class="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
      <span class="material-symbols-outlined text-[15px]">print</span> Cetak / Simpan PDF
    </button>
  `;
  document.getElementById("modal-document").classList.remove("hidden");
}

function openPesertaSertifikat() {
  const { peserta: p, periode: prd, divisi, penilaian, surat_menyurat } = currentBundle;
  const srt = (surat_menyurat || []).find(s => String(s.jenis_surat).toLowerCase() === "sertifikat");
  SertifikatMagangGenerator.openCertificateWindow({
    magang_id: p.magang_id,
    nama_lengkap: p.nama_lengkap,
    nim_nis: p.nim_nis || p.magang_id,
    asal_instansi: p.asal_instansi || "-",
    divisi: divisi?.unit_kerja || divisi?.nama_divisi || p.Departemen || "-",
    departemen: divisi?.nama_divisi || p.Departemen || "-",
    periode_mulai: prd?.periode_mulai || p["Doh/Mulai"] || "",
    periode_selesai: prd?.periode_selesai || "",
    nomor_sertifikat: srt?.nomor_surat || SertifikatMagangGenerator.generateDefaultCertNo(p.magang_id),
    tanggal_terbit: srt?.tanggal_request || MagangStore.todayISO(),
    penilaian
  });
}

// Start
document.addEventListener("DOMContentLoaded", initApp);
