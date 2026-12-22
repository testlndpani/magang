/**
 * ==============================================================================
 * PORTAL MENTOR (PEMBIMBING) — 4-STAGE WORKFLOW CONTROLLER
 * Mengimplementasikan 3. Workflow Mentor (Pembimbing):
 *   0. Ringkasan Bimbingan & Antrean Prioritas
 *   1. Kesiapan & Onboarding (penempatan_magang + ekspektasi kerja + briefing awal)
 *   2. Review & Verifikasi Logbook (Disetujui / Revisi + komentar spesifik / Tahan Pending)
 *   3. Bimbingan & Evaluasi Berkala (umpan balik teknis, deliverable & evaluasi tengah periode)
 *   4. Penilaian Akhir (disiplin, teknis, komunikasi -> nilai_akhir otomatis + rekomendasi ke HR)
 * ==============================================================================
 */

let mentorId = "PB-01";
let mentorTab = "ringkasan";
let mentorData = null;
let filterLogStatus = "Semua";
let filterLogMentee = "Semua";
let pklSelectedMonths = new Set();
let pklSigHasStroke = false;

const MENTOR_NAV = [
  { id: "ringkasan", num: null, label: "Ringkasan Bimbingan", short: "Beranda", icon: "dashboard" },
  { id: "pengajuan", num: null, label: "Ajukan Anak Magang", short: "Ajukan", icon: "person_add" },
  { id: "onboarding", num: 1, label: "1. Kesiapan & Onboarding", short: "Onboarding", icon: "handshake" },
  { id: "logbook", num: 2, label: "2. Review & Verifikasi Logbook", short: "Logbook", icon: "fact_check" },
  { id: "evaluasi", num: 3, label: "3. Bimbingan & Evaluasi", short: "Evaluasi", icon: "forum" },
  { id: "penilaian", num: 4, label: "4. Penilaian Akhir", short: "Penilaian", icon: "workspace_premium" }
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

function formatDateID(iso) {
  if (!iso) return "-";
  const p = String(iso).split("-");
  if (p.length !== 3) return iso;
  const m = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  return `${parseInt(p[2], 10)} ${m[parseInt(p[1], 10) - 1] || p[1]} ${p[0]}`;
}

function getInitials(name) {
  const parts = String(name || "M").replace(/^(Dr\.|Ir\.|H\.|Hj\.)\s*/i, "").trim().split(/\s+/);
  return (parts[0]?.[0] || "M").toUpperCase() + (parts[1]?.[0] || "").toUpperCase();
}

function isUrl(val) {
  return /^https?:\/\//i.test(String(val || "").trim());
}

function normalizeWa(no) {
  const d = String(no || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) return "62" + d.slice(1);
  if (d.startsWith("8")) return "62" + d;
  return d;
}

function pill(status) {
  const s = String(status || "-");
  const l = s.toLowerCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (["disetujui", "aktif", "selesai", "terbit"].includes(l)) {
    cls = "bg-teal-50 text-tertiary border-teal-200";
  } else if (["pending", "terjadwal", "draft", "mutasi"].includes(l)) {
    cls = "bg-amber-50 text-amber-800 border-amber-200";
  } else if (["revisi", "ditolak"].includes(l)) {
    cls = "bg-red-50 text-red-700 border-red-200";
  }
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${cls}">${esc(s)}</span>`;
}

function getPredikat(score) {
  const n = Number(score || 0);
  if (n >= 90) return "Sangat Baik (A)";
  if (n >= 80) return "Baik (B+)";
  if (n >= 70) return "Cukup Baik (B)";
  if (n > 0) return "Perlu Pembinaan (C)";
  return "-";
}

let mtToastTimer = null;
function showMentorToast(message, type = "success") {
  const box = document.getElementById("mentor-toast");
  const icon = document.getElementById("mt-toast-icon");
  const msg = document.getElementById("mt-toast-msg");
  const map = { success: ["check_circle", "text-emerald-400"], error: ["error", "text-red-400"], info: ["info", "text-amber-400"] };
  const [ic, cl] = map[type] || map.info;
  icon.textContent = ic;
  icon.className = `material-symbols-outlined text-[18px] ${cl}`;
  msg.textContent = message;
  box.classList.remove("opacity-0", "translate-y-3");
  clearTimeout(mtToastTimer);
  mtToastTimer = setTimeout(() => box.classList.add("opacity-0", "translate-y-3"), 3200);
}

function openMentorModal(sub, title, bodyHtml) {
  document.getElementById("mt-modal-sub").textContent = sub;
  document.getElementById("mt-modal-title").textContent = title;
  document.getElementById("mt-modal-body").innerHTML = bodyHtml;
  document.getElementById("mentor-modal").classList.remove("hidden");
}

function closeMentorModal() {
  document.getElementById("mentor-modal").classList.add("hidden");
}

// ==============================================================================
// INIT & NAVIGATION
// ==============================================================================

function initMentor() {
  const saved = localStorage.getItem("pani_mentor_selected_id");
  const mentors = MagangStore.listMentors();
  if (saved && mentors.some(m => m.mentor.pembimbing_id === saved)) {
    mentorId = saved;
  } else if (mentors.length) {
    mentorId = mentors[0].mentor.pembimbing_id;
  }

  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  if (tab && MENTOR_NAV.some(n => n.id === tab)) mentorTab = tab;

  reloadMentor();

  if (MagangStore.getApiUrl()) {
    MagangStore.refreshAdminFromRemote().then(res => {
      if (res.synced) reloadMentor();
      else if (res.authError) showMentorToast(res.message, "error");
    });
  }
}

function reloadMentor() {
  mentorData = MagangStore.getMentorBundle(mentorId);
  if (!mentorData) return;
  renderMentorShell();
  renderMentorView();
}

function goMentorTab(tabId) {
  mentorTab = tabId;
  const url = new URL(window.location);
  url.searchParams.set("tab", tabId);
  window.history.replaceState({}, "", url);
  reloadMentor();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchMentor(newId) {
  mentorId = newId;
  localStorage.setItem("pani_mentor_selected_id", newId);
  filterLogStatus = "Semua";
  filterLogMentee = "Semua";
  reloadMentor();
  showMentorToast(`Masuk sebagai ${mentorData.mentor.nama_lengkap} (${newId})`, "info");
}

async function syncMentorRemote() {
  if (!MagangStore.getApiUrl()) {
    openMentorApiConfig();
    return;
  }
  showMentorToast("Menyinkronkan data bimbingan dari Google Spreadsheet...", "info");
  const res = await MagangStore.refreshAdminFromRemote();
  if (res.synced) {
    reloadMentor();
    showMentorToast("Data mentor berhasil disinkronkan!", "success");
  } else {
    showMentorToast(res.message || "Gagal menghubungi Apps Script. Menggunakan cache lokal.", "error");
  }
}

function openMentorApiConfig() {
  const cur = MagangStore.getApiUrl();
  const val = prompt("Masukkan URL Web App Google Apps Script (GOOGLE_APPS_SCRIPT.js).\nKosongkan untuk mode demo lokal:", cur);
  if (val !== null) {
    MagangStore.setApiUrl(val.trim());
    reloadMentor();
    showMentorToast(val.trim() ? "URL Apps Script disimpan!" : "Beralih ke mode demo lokal.", "success");
  }
}

// ==============================================================================
// SHELL RENDER
// ==============================================================================

function renderMentorShell() {
  const { mentor, divisi, metrics: m } = mentorData;
  document.getElementById("mt-avatar").textContent = getInitials(mentor.nama_lengkap);
  document.getElementById("mt-name").textContent = mentor.nama_lengkap;
  document.getElementById("mt-role").textContent = `${mentor.peran} • ${divisi?.nama_divisi || mentor.divisi_id}`;

  const mentors = MagangStore.listMentors();
  const opts = mentors.map(item => {
    const tag = item.pendingLogs > 0 ? ` [${item.pendingLogs} Pending]` : ` (${item.menteeCount} peserta)`;
    return `<option value="${esc(item.mentor.pembimbing_id)}" ${item.mentor.pembimbing_id === mentorId ? "selected" : ""}>${esc(item.mentor.nama_lengkap)} — ${esc(item.mentor.pembimbing_id)}${tag}</option>`;
  }).join("");
  document.getElementById("mt-switcher").innerHTML = opts;
  document.getElementById("mt-mobile-switcher").innerHTML = opts;

  const hasApi = Boolean(MagangStore.getApiUrl());
  const mtBadge = document.getElementById("mt-api-badge");
  if (mtBadge) mtBadge.textContent = hasApi ? "Sheet Online" : "Mode Demo";
  document.getElementById("mt-sync-label").textContent = hasApi ? "Sinkronkan Data" : "Hubungkan Sheet";
  document.getElementById("mt-sync-dot").className = `w-2 h-2 rounded-full ${hasApi ? "bg-emerald-400" : "bg-amber-400"}`;

  const navObj = MENTOR_NAV.find(n => n.id === mentorTab) || MENTOR_NAV[0];
  document.getElementById("mt-breadcrumb").textContent = navObj.num ? `Workflow Mentor • Tahap ${navObj.num} dari 4` : "Dashboard Pembimbing Lapangan";
  document.getElementById("mt-page-title").textContent = navObj.label.replace(/^\d+\.\s*/, "");

  const badges = {
    onboarding: m.onboardingNeed,
    logbook: m.pendingLogs,
    penilaian: m.unratedMentees
  };

  document.getElementById("mentor-desktop-nav").innerHTML = MENTOR_NAV.map(n => {
    const active = n.id === mentorTab;
    const cnt = badges[n.id] || 0;
    return `
      <button type="button" onclick="goMentorTab('${n.id}')" class="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left text-xs font-semibold transition-all cursor-pointer ${active ? "bg-tertiary text-white font-bold shadow-xs" : "text-teal-100/80 hover:bg-teal-900/60 hover:text-white"}">
        <span class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[19px] shrink-0">${n.icon}</span>
          <span class="truncate">${n.label}</span>
        </span>
        ${cnt > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? "bg-white text-tertiary" : "bg-amber-400 text-slate-950"}">${cnt}</span>` : ""}
      </button>
    `;
  }).join("");

  document.getElementById("mentor-mobile-nav").innerHTML = MENTOR_NAV.map(n => {
    const active = n.id === mentorTab;
    const cnt = badges[n.id] || 0;
    return `
      <button type="button" onclick="goMentorTab('${n.id}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${active ? "bg-tertiary text-white" : "bg-white border border-line text-ink-muted"}">
        <span>${n.num ? `${n.num}. ${n.short}` : n.short}</span>
        ${cnt > 0 ? `<span class="px-1.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">${cnt}</span>` : ""}
      </button>
    `;
  }).join("");

  const bottomEl = document.getElementById("mentor-bottom-nav");
  if (bottomEl) {
    const mobileTabs = [
      MENTOR_NAV[0], // Beranda
      MENTOR_NAV[1], // Ajukan
      MENTOR_NAV[3], // Logbook
      MENTOR_NAV[4], // Evaluasi
      MENTOR_NAV[5]  // Penilaian
    ];
    bottomEl.innerHTML = mobileTabs.map(n => {
      const active = n.id === mentorTab || (n.id === "ringkasan" && mentorTab === "onboarding");
      const cnt = badges[n.id] || 0;
      return `
        <button type="button" onclick="goMentorTab('${n.id}')" class="relative flex flex-col items-center justify-center gap-0.5 cursor-pointer ${active ? "text-tertiary font-bold" : "text-ink-subtle"}">
          <span class="material-symbols-outlined text-[21px]" style="${active ? "font-variation-settings:'FILL' 1;" : ""}">${n.icon}</span>
          <span class="text-[10px]">${n.short}</span>
          ${cnt > 0 ? `<span class="absolute top-1.5 right-3 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[9px] font-bold flex items-center justify-center">${cnt}</span>` : ""}
        </button>
      `;
    }).join("");
  }
}

function renderMentorView() {
  const el = document.getElementById("mentor-view");
  switch (mentorTab) {
    case "pengajuan":
      el.innerHTML = viewPengajuanMentor();
      setupPklSignaturePad();
      break;
    case "onboarding": el.innerHTML = viewOnboardingMentor(); break;
    case "logbook": el.innerHTML = viewLogbookMentor(); break;
    case "evaluasi": el.innerHTML = viewEvaluasiMentor(); break;
    case "penilaian": el.innerHTML = viewPenilaianMentor(); break;
    default: el.innerHTML = viewRingkasanMentor(); break;
  }
}

// ==============================================================================
// VIEW PENGAJUAN: FORMULIR PERMINTAAN ANAK MAGANG (PBT-FRM-IR-08-00)
// ==============================================================================

function viewPengajuanMentor() {
  const { mentor, divisi } = mentorData;
  const myRequests = MagangStore.listPermintaanMagang(mentorId);
  const months = PermintaanPKLForm.MONTHS_SHORT;

  return `
    <!-- Form Permintaan PBT-FRM-IR-08-00 -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <span class="inline-flex items-center px-2 py-0.5 rounded bg-tertiary-soft text-tertiary text-[10px] font-bold">PBT-FRM-IR-08-00</span>
          <h2 class="font-headline text-base sm:text-lg font-bold text-ink mt-1">Formulir Permintaan Anak Magang / PKL</h2>
        </div>
        <button type="button" onclick="previewDraftPermintaan()" class="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
          <span class="material-symbols-outlined text-[16px] text-primary">preview</span>
          Pratinjau A4
        </button>
      </div>

      <form id="form-permintaan-pkl" onsubmit="handleSubmitPermintaan(event)" class="space-y-4 text-xs">
        <!-- Identitas Pemohon -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nama Pemohon *</label>
            <input name="nama_pemohon" required value="${esc(mentor.nama_lengkap)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Jabatan *</label>
            <input name="jabatan_pemohon" required placeholder="Contoh: HLO Superintendent" value="Pembimbing ${esc(mentor.peran)}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Departemen *</label>
            <input name="departemen" required value="${esc(divisi?.nama_divisi || "")}" placeholder="Contoh: Processing" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
        </div>

        <!-- 1. Data Permintaan -->
        <div class="pt-3 border-t border-line space-y-3">
          <p class="font-headline font-bold text-ink text-sm">1. Data Permintaan</p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Jurusan *</label>
              <input name="jurusan" required placeholder="Contoh: Pemesinan / Administrasi" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Pendidikan / Institusi *</label>
              <input name="pendidikan" required placeholder="Contoh: SMK Negeri 1 Marisa / S1" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Jumlah Dibutuhkan *</label>
              <input name="jumlah_dibutuhkan" type="number" min="1" max="50" required value="1" class="w-full px-3 py-2 rounded-lg border border-line text-sm font-bold tabular-nums" />
            </div>
          </div>

          <!-- Grid Pilih Bulan (Tanda Silang X) -->
          <div>
            <label class="block font-bold text-ink mb-1.5">Periode Pemagangan — Klik bulan untuk memberi tanda silang (X) *</label>
            <div class="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-1.5" id="pkl-month-grid">
              ${months.map(m => {
                const active = pklSelectedMonths.has(m);
                return `
                  <button type="button" onclick="togglePklMonth('${m}', this)" data-month="${m}" class="py-2 rounded-lg border text-center transition-all cursor-pointer ${active ? "bg-tertiary text-white border-tertiary font-bold shadow-2xs" : "bg-slate-50 text-ink border-line hover:border-tertiary"}">
                    <span class="block text-[11px] font-bold">${m}</span>
                    <span class="block text-xs mt-0.5 font-extrabold">${active ? "X" : "–"}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>

        <!-- 2. Calon yang Diusulkan (Opsional) -->
        <div class="pt-3 border-t border-line space-y-3">
          <p class="font-headline font-bold text-ink text-sm">2. Calon Diusulkan <span class="text-xs font-normal text-ink-subtle">(Opsional)</span></p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label class="block font-semibold text-ink mb-1">Nama Calon</label>
              <input name="calon_nama" placeholder="-" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-semibold text-ink mb-1">Jurusan &amp; Institusi</label>
              <input name="calon_jurusan_institusi" placeholder="-" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-semibold text-ink mb-1">Nomor HP</label>
              <input name="calon_hp" placeholder="-" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-semibold text-ink mb-1">Lama Pemagangan</label>
              <input name="calon_lama" placeholder="Contoh: 3 Bulan" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>
        </div>

        <!-- 3. Manfaat -->
        <div class="pt-3 border-t border-line space-y-2">
          <label class="block font-headline font-bold text-ink text-sm">3. Manfaat Siswa/Mahasiswa PKL *</label>
          <textarea name="manfaat" rows="3" required placeholder="Contoh: Untuk belajar administrasi dokumen HLO, Safety Control Draft JSEA, SOP, WI..." class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none"></textarea>
        </div>

        <!-- Persetujuan & Tanda Tangan -->
        <div class="pt-3 border-t border-line grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div class="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-bold text-ink mb-1">Label Jabatan Pengaju</label>
              <input name="jabatan_pengaju_label" value="Superintendent" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tanggal Pengajuan</label>
              <input name="tanggal_pengajuan" type="date" value="${MagangStore.todayISO()}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Nama Kepala Departemen</label>
              <input name="nama_kadep" placeholder="Contoh: Budi Hartono" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
            <div>
              <label class="block font-bold text-ink mb-1">Tgl Disetujui Kadep</label>
              <input name="tanggal_disetujui_kadep" type="date" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
            </div>
          </div>

          <div class="lg:col-span-6 space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="font-bold text-ink">Tanda Tangan Pemohon (Opsional)</label>
              <button type="button" onclick="clearPklSignature()" class="text-[11px] font-bold text-red-600 hover:underline cursor-pointer">Hapus</button>
            </div>
            <canvas id="pkl-sig-canvas" width="460" height="100" class="w-full h-24 rounded-xl border border-line bg-slate-50 touch-none cursor-crosshair"></canvas>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row justify-end gap-2 pt-2">
          <button type="button" onclick="previewDraftPermintaan()" class="px-4 py-2.5 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink font-bold text-xs sm:text-sm cursor-pointer">
            Pratinjau Form
          </button>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-tertiary hover:bg-tertiary-dark text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer">
            <span class="material-symbols-outlined text-[18px]">send</span>
            Kirim Pengajuan ke HR
          </button>
        </div>
      </form>
    </section>

    <!-- Riwayat Pengajuan -->
    <section class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-3">
      <h3 class="font-headline text-base font-bold text-ink">Riwayat Pengajuan (${myRequests.length})</h3>
      ${myRequests.length ? `
        <div class="space-y-2.5">
          ${myRequests.map(r => `
            <div class="p-3.5 rounded-xl border border-line bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div class="space-y-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="font-bold text-primary tabular-nums">${esc(r.request_id)}</span>
                  <span class="font-bold text-ink">${esc(r.jurusan)} (${esc(r.jumlah_dibutuhkan)} org)</span>
                  ${pill(r.status_request)}
                </div>
                <p class="text-ink-muted">${esc(r.pendidikan)} • Dept: <b>${esc(r.departemen)}</b> • Bulan: <b>${esc(r.periode_bulan_list || "-")}</b></p>
                <p class="text-ink-subtle truncate">${esc(r.manfaat)}</p>
                ${r.catatan_hr ? `<p class="text-[11px] text-tertiary font-semibold">Catatan HR: ${esc(r.catatan_hr)}</p>` : ""}
              </div>
              <button type="button" onclick="openSavedPermintaan('${esc(r.request_id)}')" class="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer">
                <span class="material-symbols-outlined text-[15px]">print</span>
                Cetak Form
              </button>
            </div>
          `).join("")}
        </div>
      ` : `<div class="p-5 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">Belum ada pengajuan permintaan anak magang.</div>`}
    </section>
  `;
}

// ==============================================================================
// VIEW 0: RINGKASAN BIMBINGAN
// ==============================================================================

function viewRingkasanMentor() {
  const { mentor, divisi, mentees, metrics: m } = mentorData;

  return `
    <!-- Hero Mentor Summary with Merdeka Gold Safety Ambassador -->
    <section class="relative overflow-hidden bg-gradient-to-r from-white via-white to-teal-50/70 rounded-2xl border border-line p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div class="flex items-center gap-3.5 min-w-0 z-10">
        <div class="w-12 h-12 rounded-2xl bg-tertiary-soft text-tertiary font-headline font-bold text-lg flex items-center justify-center shrink-0 border border-teal-200">
          ${esc(getInitials(mentor.nama_lengkap))}
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="font-headline text-lg sm:text-xl font-bold text-ink truncate">${esc(mentor.nama_lengkap)}</h2>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-tertiary-soft text-tertiary border border-teal-200">Pembimbing ${esc(mentor.peran)}</span>
          </div>
          <p class="text-xs text-ink-muted mt-0.5">${esc(divisi?.nama_divisi || mentor.divisi_id)} • ${esc(mentor.email)}</p>
        </div>
      </div>

      <div class="flex items-center gap-3 shrink-0 z-10">
        <button type="button" onclick="goMentorTab('logbook')" class="px-4 py-2.5 rounded-xl bg-tertiary hover:bg-tertiary-dark text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer">
          <span class="material-symbols-outlined text-[18px]">fact_check</span>
          Review Logbook (${m.pendingLogs} Pending)
        </button>
        <img src="./assets/ambassador-2.webp" alt="Duta K3 Merdeka Gold" class="hidden md:block h-24 w-auto -my-5 object-contain object-bottom drop-shadow-sm select-none pointer-events-none" />
      </div>
    </section>

    <!-- 4 KPI Cards -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      <button type="button" onclick="goMentorTab('onboarding')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-tertiary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Anak Bimbingan</span>
          <span class="material-symbols-outlined text-[18px] text-tertiary">groups</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${m.totalMentees}</p>
        <p class="text-[11px] text-ink-subtle mt-1">${m.aktifMentees} aktif • ${m.onboardingNeed} perlu onboarding</p>
      </button>

      <button type="button" onclick="setFilterAndGoLogbook('Pending')" class="text-left bg-white rounded-2xl border ${m.pendingLogs ? "border-amber-300 bg-amber-50/30" : "border-line"} p-4 hover:border-tertiary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Logbook Pending</span>
          <span class="material-symbols-outlined text-[18px] text-amber-600">pending_actions</span>
        </div>
        <p class="font-headline text-2xl font-bold ${m.pendingLogs ? "text-amber-700" : "text-ink"} tabular-nums">${m.pendingLogs}</p>
        <p class="text-[11px] text-ink-subtle mt-1">Menunggu persetujuan Anda</p>
      </button>

      <button type="button" onclick="setFilterAndGoLogbook('Disetujui')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-tertiary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Logbook Disetujui</span>
          <span class="material-symbols-outlined text-[18px] text-tertiary">task_alt</span>
        </div>
        <p class="font-headline text-2xl font-bold text-tertiary tabular-nums">${m.approvedLogs}</p>
        <p class="text-[11px] text-ink-subtle mt-1">${m.revisiLogs} sedang direvisi peserta</p>
      </button>

      <button type="button" onclick="goMentorTab('penilaian')" class="text-left bg-white rounded-2xl border border-line p-4 hover:border-tertiary transition-colors cursor-pointer">
        <div class="flex items-center justify-between text-ink-subtle mb-1">
          <span class="text-[11px] font-bold uppercase">Belum Dinilai Akhir</span>
          <span class="material-symbols-outlined text-[18px] text-primary">workspace_premium</span>
        </div>
        <p class="font-headline text-2xl font-bold text-ink tabular-nums">${m.unratedMentees}</p>
        <p class="text-[11px] text-ink-subtle mt-1">Diteruskan ke HR untuk sertifikat</p>
      </button>
    </section>

    <!-- Daftar Anak Bimbingan -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="font-headline text-base font-bold text-ink">Daftar Peserta Bimbingan Anda (${mentees.length})</h3>
          <p class="text-xs text-ink-subtle">Ringkasan status penempatan, logbook, dan penilaian tiap anak magang.</p>
        </div>
      </div>

      ${mentees.length ? `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${mentees.map(mItem => {
            const p = mItem.peserta;
            const pendingCnt = mItem.logs.filter(l => l.status_verifikasi === "Pending").length;
            const validCnt = mItem.logs.filter(l => l.status_verifikasi === "Disetujui").length;
            const revCnt = mItem.logs.filter(l => l.status_verifikasi === "Revisi").length;
            return `
              <div class="p-4 rounded-xl border border-line bg-slate-50/60 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="text-xs font-bold text-primary tabular-nums">${esc(p.magang_id)}</span>
                      ${pill(mItem.periode?.status_magang || mItem.activePlacement?.status_penempatan || "Draft")}
                    </div>
                    <h4 class="text-sm font-bold text-ink mt-1 truncate">${esc(p.nama_lengkap)}</h4>
                    <p class="text-xs text-ink-subtle truncate">${esc(p.asal_instansi || "-")} • ${esc(p.Section || mItem.divisi?.nama_divisi || "-")}</p>
                  </div>
                  ${mItem.penilaian ? `<span class="px-2.5 py-1 rounded-lg bg-teal-50 text-tertiary border border-teal-200 text-xs font-bold tabular-nums shrink-0">Nilai: ${esc(mItem.penilaian.nilai_akhir)}</span>` : ""}
                </div>

                <div class="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div class="p-2 rounded-lg bg-white border border-line">
                    <p class="text-ink-subtle">Valid</p>
                    <p class="font-bold text-tertiary text-sm tabular-nums">${validCnt}</p>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-line">
                    <p class="text-ink-subtle">Pending</p>
                    <p class="font-bold ${pendingCnt ? "text-amber-700" : "text-ink"} text-sm tabular-nums">${pendingCnt}</p>
                  </div>
                  <div class="p-2 rounded-lg bg-white border border-line">
                    <p class="text-ink-subtle">Revisi</p>
                    <p class="font-bold ${revCnt ? "text-red-600" : "text-ink"} text-sm tabular-nums">${revCnt}</p>
                  </div>
                </div>

                <div class="flex flex-wrap gap-2 pt-1">
                  <button type="button" onclick="openMenteeLogbooks('${esc(p.magang_id)}')" class="flex-1 py-1.5 px-2.5 rounded-lg bg-tertiary hover:bg-tertiary-dark text-white text-xs font-bold cursor-pointer">
                    Review Logbook
                  </button>
                  <button type="button" onclick="openEvaluationModal('${esc(p.magang_id)}', null)" class="py-1.5 px-2.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold cursor-pointer">
                    + Evaluasi
                  </button>
                  <button type="button" onclick="openPenilaianModal('${esc(p.magang_id)}')" class="py-1.5 px-2.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-primary text-xs font-bold cursor-pointer">
                    Nilai
                  </button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      ` : `<div class="p-6 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">Belum ada peserta ditempatkan kepada pembimbing ini.</div>`}
    </section>
  `;
}

// ==============================================================================
// TAHAP 1: KESIAPAN & ONBOARDING
// ==============================================================================

function viewOnboardingMentor() {
  const { mentees } = mentorData;

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Kesiapan &amp; Onboarding (${mentees.length})</h2>

      <div class="space-y-4">
        ${mentees.length ? mentees.map(mItem => {
          const p = mItem.peserta;
          const pnm = mItem.activePlacement;
          const onboardings = mItem.jadwal.filter(j => j.kategori === "Onboarding");
          const isNew = pnm?.status_penempatan === "Draft" || onboardings.some(o => o.status !== "Selesai");

          return `
            <div class="p-4 rounded-xl border ${isNew ? "border-amber-300 bg-amber-50/25" : "border-line bg-slate-50/50"} space-y-3">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-primary tabular-nums">${esc(pnm?.penempatan_id || "-")}</span>
                    <span class="text-xs font-bold text-ink tabular-nums">${esc(p.magang_id)}</span>
                    ${pill(pnm?.status_penempatan || "Draft")}
                    ${isNew ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">Perlu Kesiapan / Onboarding</span>` : ""}
                  </div>
                  <h3 class="text-sm font-bold text-ink">${esc(p.nama_lengkap)} <span class="font-normal text-ink-muted">— ${esc(p.asal_instansi || "-")} (${esc(p.prodi || "-")})</span></h3>
                  <p class="text-xs text-ink-muted">
                    Divisi: <b>${esc(mItem.divisi?.nama_divisi || p.Departemen || "-")}</b> (${esc(p.Section || "Umum")}) • Masa Penempatan: <b>${formatDateID(pnm?.tanggal_mulai)} – ${formatDateID(pnm?.tanggal_selesai)}</b>
                  </p>
                </div>

                <div class="flex flex-wrap gap-2 shrink-0">
                  <button type="button" onclick="openExpectationModal('${esc(p.magang_id)}')" class="px-3.5 py-2 rounded-xl bg-tertiary hover:bg-tertiary-dark text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px]">handshake</span>
                    Sepakati Ekspektasi / Briefing
                  </button>
                  ${p.no_wa ? `<a href="https://wa.me/${normalizeWa(p.no_wa)}" target="_blank" rel="noopener" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"><span class="material-symbols-outlined text-[15px]">chat</span> WA</a>` : ""}
                </div>
              </div>

              <!-- Ekspektasi Kerja -->
              <div class="p-3 rounded-lg bg-white border border-line text-xs">
                <p class="text-ink-subtle font-semibold">Kesepakatan Ekspektasi Kerja &amp; Catatan Penempatan:</p>
                <p class="font-bold text-ink mt-0.5">${esc(pnm?.catatan_mutasi || "Belum dicatat")}</p>
              </div>

              <!-- Jadwal Orientasi -->
              <div class="space-y-2">
                <p class="text-[11px] font-bold uppercase text-ink-subtle">Jadwal Orientasi / Briefing Awal:</p>
                ${onboardings.length ? onboardings.map(o => `
                  <div class="p-3 rounded-lg bg-white border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="font-bold text-ink">${esc(o.nama_kegiatan)}</span>
                        ${pill(o.status)}
                      </div>
                      <p class="text-ink-muted mt-0.5">${formatDateID(o.tanggal_mulai)} – ${formatDateID(o.tanggal_selesai)} • ${isUrl(o.lokasi_link) ? `<a href="${esc(o.lokasi_link)}" target="_blank" rel="noopener" class="text-primary font-bold underline">Link Meeting</a>` : esc(o.lokasi_link)}</p>
                      ${o.catatan ? `<p class="text-ink-subtle italic mt-0.5">${esc(o.catatan)}</p>` : ""}
                    </div>
                    ${o.status !== "Selesai" ? `
                      <button type="button" onclick="markOnboardingDone('${esc(o.jadwal_id)}', '${esc(p.magang_id)}')" class="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-tertiary border border-teal-200 font-bold text-xs shrink-0 cursor-pointer">
                        ✓ Tandai Selesai
                      </button>
                    ` : ""}
                  </div>
                `).join("") : `<p class="text-xs text-ink-subtle italic">Belum ada jadwal briefing onboarding. Klik "Sepakati Ekspektasi / Briefing" untuk menambahkan.</p>`}
              </div>
            </div>
          `;
        }).join("") : `<div class="p-6 text-center text-xs text-ink-subtle">Belum ada peserta penempatan.</div>`}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 2: REVIEW & VERIFIKASI LOGBOOK
// ==============================================================================

function viewLogbookMentor() {
  const { mentees, allLogs } = mentorData;
  const filtered = allLogs.filter(l => {
    const okStatus = filterLogStatus === "Semua" || l.status_verifikasi === filterLogStatus;
    const okMentee = filterLogMentee === "Semua" || l.magang_id === filterLogMentee;
    return okStatus && okMentee;
  });

  const pendingCnt = allLogs.filter(l => l.status_verifikasi === "Pending").length;

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Review Logbook (${filtered.length})</h2>
        ${pendingCnt > 0 ? `<span class="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold shrink-0">${pendingCnt} Pending</span>` : ""}
      </div>

      <!-- Filter Bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div class="flex flex-wrap gap-1.5">
          ${["Semua", "Pending", "Revisi", "Disetujui"].map(st => `
            <button type="button" onclick="setMentorLogFilter('${st}')" class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${filterLogStatus === st ? "bg-tertiary text-white" : "bg-slate-100 text-ink-muted hover:text-ink"}">${st}</button>
          `).join("")}
        </div>
        <select onchange="setMentorMenteeFilter(this.value)" class="px-3 py-1.5 rounded-lg border border-line bg-white text-xs font-semibold text-ink">
          <option value="Semua">Semua Anak Bimbingan</option>
          ${mentees.map(m => `<option value="${esc(m.peserta.magang_id)}" ${filterLogMentee === m.peserta.magang_id ? "selected" : ""}>${esc(m.peserta.nama_lengkap)} (${esc(m.peserta.magang_id)})</option>`).join("")}
        </select>
      </div>

      <!-- Logbook Review Cards -->
      <div class="space-y-3">
        ${filtered.length ? filtered.map(l => {
          const p = mentorData.db.peserta_magang.find(x => x.magang_id === l.magang_id);
          const isPending = l.status_verifikasi === "Pending";
          const isRev = l.status_verifikasi === "Revisi";
          return `
            <article class="p-4 rounded-xl border ${isPending ? "border-amber-300 bg-amber-50/25" : (isRev ? "border-red-200 bg-red-50/25" : "border-line bg-slate-50/50")} space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-bold text-primary tabular-nums">${esc(l.log_id)}</span>
                  <span class="text-sm font-bold text-ink">${esc(p?.nama_lengkap || l.magang_id)}</span>
                  <span class="text-xs text-ink-subtle">${formatDateID(l.tanggal)}</span>
                  <span class="px-2 py-0.5 rounded bg-white border border-line text-[11px] font-bold tabular-nums">${esc(l.jam_kerja)} jam</span>
                </div>
                ${pill(l.status_verifikasi)}
              </div>

              <div class="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                <div class="md:col-span-8 space-y-1">
                  <p class="text-sm font-semibold text-ink">${esc(l.ringkasan_kegiatan)}</p>
                  <p class="text-ink-muted"><b>Output / Deliverable:</b> ${esc(l.output_hasil || "-")}</p>
                </div>
                <div class="md:col-span-4 flex md:justify-end items-start">
                  ${isUrl(l.link_bukti) ? `
                    <a href="${esc(l.link_bukti)}" target="_blank" rel="noopener" class="px-3 py-2 rounded-lg bg-white border border-line hover:border-tertiary text-tertiary font-bold inline-flex items-center gap-1.5">
                      <span class="material-symbols-outlined text-[16px]">open_in_new</span>
                      Periksa Bukti Tautan
                    </a>
                  ` : `<span class="text-red-600 font-semibold">Bukti tautan kosong</span>`}
                </div>
              </div>

              ${l.komentar_review ? `
                <div class="p-2.5 rounded-lg bg-white border border-line text-xs text-ink-muted">
                  <b class="text-ink">Catatan Review Terakhir:</b> ${esc(l.komentar_review)}
                </div>
              ` : ""}

              <!-- Action Bar -->
              <div class="grid grid-cols-3 sm:flex sm:flex-wrap sm:justify-end gap-2 pt-2 border-t border-slate-200/70">
                <button type="button" onclick="quickApproveLog('${esc(l.log_id)}')" class="px-2.5 sm:px-3.5 py-2 rounded-xl bg-tertiary hover:bg-tertiary-dark text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                  <span class="material-symbols-outlined text-[15px]">check_circle</span>
                  <span>Setujui</span>
                </button>
                <button type="button" onclick="openReviewModal('${esc(l.log_id)}', 'Revisi')" class="px-2.5 sm:px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                  <span class="material-symbols-outlined text-[15px]">edit_note</span>
                  <span>Revisi</span>
                </button>
                <button type="button" onclick="openReviewModal('${esc(l.log_id)}', 'Pending')" class="px-2.5 sm:px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold flex items-center justify-center gap-1 cursor-pointer">
                  <span class="material-symbols-outlined text-[15px] text-amber-600">pause_circle</span>
                  <span>Tahan</span>
                </button>
              </div>
            </article>
          `;
        }).join("") : `<div class="p-8 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">Tidak ada entri logbook yang cocok dengan filter saat ini.</div>`}
      </div>
    </section>
  `;
}

// ==============================================================================
// TAHAP 3: BIMBINGAN & EVALUASI BERKALA
// ==============================================================================

function viewEvaluasiMentor() {
  const { mentees, allJadwal } = mentorData;
  const evalSessions = allJadwal.filter(j => ["Evaluasi", "Pelatihan", "Presentasi"].includes(j.kategori));

  return `
    <!-- Progres Bimbingan per Peserta -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Bimbingan &amp; Evaluasi</h2>
        <button type="button" onclick="openEvaluationModal(null, null)" class="px-3.5 py-2 rounded-xl bg-tertiary hover:bg-tertiary-dark text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer">
          <span class="material-symbols-outlined text-[16px]">add_comment</span>
          + Evaluasi
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        ${mentees.map(mItem => {
          const p = mItem.peserta;
          const totalJam = mItem.logs.reduce((s, l) => s + Number(l.jam_kerja || 0), 0);
          const approved = mItem.logs.filter(l => l.status_verifikasi === "Disetujui").length;
          const latestOutput = mItem.logs[0]?.output_hasil || "Belum ada deliverable tercatat";
          const midEval = mItem.jadwal.find(j => j.kategori === "Evaluasi");

          return `
            <div class="p-4 rounded-xl border border-line bg-slate-50/60 space-y-2.5 text-xs">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="font-bold text-ink text-sm">${esc(p.nama_lengkap)} <span class="text-primary text-xs">(${esc(p.magang_id)})</span></p>
                  <p class="text-ink-subtle">${esc(p.Section || mItem.divisi?.nama_divisi || "-")} • ${approved} hari valid (${totalJam} jam)</p>
                </div>
                ${pill(mItem.periode?.status_magang || "Draft")}
              </div>
              <div class="p-2.5 rounded-lg bg-white border border-line">
                <p class="text-ink-subtle">Deliverable / Output Terbaru:</p>
                <p class="font-bold text-ink mt-0.5">${esc(latestOutput)}</p>
              </div>
              <div class="flex items-center justify-between pt-1">
                <span class="text-[11px] ${midEval ? "text-tertiary font-bold" : "text-amber-700 font-semibold"}">
                  ${midEval ? `✓ Evaluasi: ${esc(midEval.nama_kegiatan)} (${midEval.status})` : "Belum ada catatan evaluasi berkala"}
                </span>
                <button type="button" onclick="openEvaluationModal('${esc(p.magang_id)}', null)" class="text-xs font-bold text-tertiary hover:underline cursor-pointer">
                  + Catat Evaluasi
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </section>

    <!-- Log Sesi Bimbingan, Evaluasi Tengah Periode & Presentasi -->
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <h3 class="font-headline text-base font-bold text-ink">Riwayat &amp; Jadwal Evaluasi, Pelatihan &amp; Presentasi (${evalSessions.length})</h3>
      ${evalSessions.length ? `
        <div class="space-y-3">
          ${evalSessions.map(j => {
            const p = mentorData.db.peserta_magang.find(x => x.magang_id === j.magang_id);
            return `
              <div class="p-4 rounded-xl border border-line bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div class="space-y-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-tertiary-soft text-tertiary text-[10px] font-bold uppercase">${esc(j.kategori)}</span>
                    <span class="font-bold text-ink">${esc(p?.nama_lengkap || j.magang_id)}</span>
                    ${pill(j.status)}
                  </div>
                  <p class="text-sm font-bold text-ink">${esc(j.nama_kegiatan)}</p>
                  <p class="text-ink-muted">${formatDateID(j.tanggal_mulai)} • ${isUrl(j.lokasi_link) ? `<a href="${esc(j.lokasi_link)}" target="_blank" rel="noopener" class="text-primary font-bold underline">Link Meeting</a>` : esc(j.lokasi_link)}</p>
                  <p class="text-ink-subtle"><b>Umpan Balik / Deliverable:</b> ${esc(j.catatan || "-")}</p>
                </div>
                <button type="button" onclick="openEvaluationModal('${esc(j.magang_id)}', '${esc(j.jadwal_id)}')" class="px-3 py-1.5 rounded-lg border border-line bg-white hover:bg-slate-50 text-ink font-bold text-xs shrink-0 cursor-pointer">
                  Edit / Catat Hasil
                </button>
              </div>
            `;
          }).join("")}
        </div>
      ` : `<div class="p-6 rounded-xl bg-slate-50 border border-dashed border-line text-center text-xs text-ink-subtle">Belum ada catatan evaluasi berkala.</div>`}
    </section>
  `;
}

// ==============================================================================
// TAHAP 4: PENILAIAN AKHIR
// ==============================================================================

function viewPenilaianMentor() {
  const { mentees } = mentorData;

  return `
    <section class="bg-white rounded-2xl border border-line p-5 shadow-xs space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-headline text-base sm:text-lg font-bold text-ink">Penilaian Akhir</h2>
        <button type="button" onclick="PenilaianPKLForm.open(null, {mode:'blank'})" class="px-3.5 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
          <span class="material-symbols-outlined text-[16px] text-primary">download</span>
          Form Offline (PBT-FRM-IR-12-00)
        </button>
      </div>

      <div class="space-y-4">
        ${mentees.map(mItem => {
          const p = mItem.peserta;
          const nil = mItem.penilaian;
          const prd = mItem.periode;
          return `
            <div class="p-4 rounded-xl border ${nil ? "border-teal-200 bg-teal-50/25" : "border-amber-200 bg-amber-50/20"} space-y-3">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold text-primary tabular-nums">${esc(p.magang_id)}</span>
                    ${pill(prd?.status_magang || "Draft")}
                    ${nil?.link_sertifikat ? `<span class="px-2 py-0.5 rounded-full bg-teal-100 text-tertiary text-[10px] font-bold">✓ Sertifikat Sudah Diterbitkan HR</span>` : (nil ? `<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">Terkirim ke HR (Menunggu Sertifikat)</span>` : `<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">Belum Dinilai</span>`)}
                  </div>
                  <h3 class="text-sm font-bold text-ink">${esc(p.nama_lengkap)} <span class="font-normal text-ink-muted">— ${esc(p.asal_instansi || "-")}</span></h3>
                </div>

                <div class="flex flex-wrap items-center gap-2 shrink-0">
                  <button type="button" onclick="openFormPenilaian12('${esc(p.magang_id)}')" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                    <span class="material-symbols-outlined text-[15px] text-primary">description</span>
                    Form 12 Kriteria
                  </button>
                  <button type="button" onclick="openPenilaianModal('${esc(p.magang_id)}')" class="px-4 py-2 rounded-xl ${nil ? "border border-line bg-white hover:bg-slate-50 text-ink" : "bg-tertiary hover:bg-tertiary-dark text-white"} text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                    <span class="material-symbols-outlined text-[16px]">${nil ? "edit" : "grade"}</span>
                    ${nil ? "Perbarui Nilai" : "Isi Nilai"}
                  </button>
                </div>
              </div>

              ${nil ? `
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div class="p-3 rounded-xl bg-white border border-line">
                    <p class="text-ink-subtle">Disiplin</p>
                    <p class="font-headline text-xl font-bold text-ink tabular-nums">${esc(nil.nilai_disiplin)}</p>
                  </div>
                  <div class="p-3 rounded-xl bg-white border border-line">
                    <p class="text-ink-subtle">Teknis</p>
                    <p class="font-headline text-xl font-bold text-ink tabular-nums">${esc(nil.nilai_teknis)}</p>
                  </div>
                  <div class="p-3 rounded-xl bg-white border border-line">
                    <p class="text-ink-subtle">Komunikasi</p>
                    <p class="font-headline text-xl font-bold text-ink tabular-nums">${esc(nil.nilai_komunikasi)}</p>
                  </div>
                  <div class="p-3 rounded-xl bg-tertiary text-white">
                    <p class="opacity-85 text-[11px] font-bold uppercase">Nilai Akhir</p>
                    <p class="font-headline text-xl font-bold tabular-nums">${esc(nil.nilai_akhir)} <span class="text-[11px] font-normal">(${getPredikat(nil.nilai_akhir).split(" ")[0]})</span></p>
                  </div>
                </div>
                <div class="p-3 rounded-xl bg-white border border-line text-xs">
                  <p class="text-ink-subtle font-semibold">Catatan Akhir &amp; Rekomendasi untuk HR:</p>
                  <p class="text-ink font-medium mt-0.5">${esc(nil.catatan_akhir || "-")}</p>
                </div>
              ` : `
                <p class="text-xs text-ink-subtle">Belum ada skor tersimpan di sheet <code>penilaian</code>. Isi komponen nilai saat peserta mendekati/menyelesaikan periode magang.</p>
              `}
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

// ==============================================================================
// FILTERS & SHORTCUTS
// ==============================================================================

function setMentorLogFilter(st) { filterLogStatus = st; reloadMentor(); }
function setMentorMenteeFilter(mid) { filterLogMentee = mid; reloadMentor(); }
function setFilterAndGoLogbook(st) { filterLogStatus = st; goMentorTab("logbook"); }
function openMenteeLogbooks(mid) { filterLogMentee = mid; filterLogStatus = "Semua"; goMentorTab("logbook"); }

// ==============================================================================
// MODALS & ACTION HANDLERS
// ==============================================================================

// 1. Onboarding & Ekspektasi Kerja
function openExpectationModal(magangId) {
  const mItem = mentorData.mentees.find(x => x.peserta.magang_id === magangId);
  if (!mItem) return;
  const p = mItem.peserta;
  const pnm = mItem.activePlacement;

  openMentorModal(
    `Kesiapan & Onboarding • ${magangId}`,
    `Ekspektasi Kerja & Briefing Awal — ${p.nama_lengkap}`,
    `
      <form onsubmit="submitExpectationModal(event, '${esc(magangId)}', '${esc(pnm?.penempatan_id || "")}')" class="space-y-4 text-xs">
        <div>
          <label class="block font-bold text-ink mb-1">Kesepakatan Ekspektasi Kerja &amp; Target Deliverable *</label>
          <textarea name="catatan_mutasi" rows="3" required class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(pnm?.catatan_mutasi || "")}</textarea>
          <p class="text-[11px] text-ink-subtle mt-1">Disimpan pada <code>penempatan_magang.catatan_mutasi</code> dan langsung terbaca di Portal Peserta.</p>
        </div>

        <div class="pt-3 border-t border-line space-y-2.5 bg-slate-50 p-3.5 rounded-xl">
          <label class="flex items-center gap-2 font-bold text-ink cursor-pointer">
            <input type="checkbox" name="add_briefing" onchange="document.getElementById('briefing-box').classList.toggle('hidden', !this.checked)" class="w-4 h-4 accent-teal-700" />
            Tambahkan Jadwal Briefing / Orientasi Awal di <code>jadwal_kegiatan</code>
          </label>
          <div id="briefing-box" class="hidden grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <input name="nama_kegiatan" placeholder="Nama sesi (mis. Briefing Teknis & Akses Repo)" class="sm:col-span-2 px-3 py-2 rounded-lg border border-line bg-white text-xs" />
            <input name="tanggal_mulai" type="date" value="${MagangStore.todayISO()}" class="px-3 py-2 rounded-lg border border-line bg-white text-xs" />
            <input name="lokasi_link" placeholder="Ruang / Link Google Meet" class="px-3 py-2 rounded-lg border border-line bg-white text-xs" />
            <input name="catatan" placeholder="Agenda orientasi & target minggu ke-1" class="sm:col-span-2 px-3 py-2 rounded-lg border border-line bg-white text-xs" />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeMentorModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary text-white font-bold cursor-pointer">Simpan Kesepakatan</button>
        </div>
      </form>
    `
  );
}

async function submitExpectationModal(e, magangId, penempatanId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const addBrief = e.target.querySelector('[name="add_briefing"]').checked;
  const payload = {
    magang_id: magangId,
    penempatan_id: penempatanId,
    pembimbing_id: mentorId,
    catatan_mutasi: String(fd.get("catatan_mutasi") || "").trim()
  };
  if (addBrief && fd.get("nama_kegiatan")) {
    payload.nama_kegiatan = String(fd.get("nama_kegiatan")).trim();
    payload.kategori = "Onboarding";
    payload.tanggal_mulai = String(fd.get("tanggal_mulai") || MagangStore.todayISO());
    payload.tanggal_selesai = payload.tanggal_mulai;
    payload.lokasi_link = String(fd.get("lokasi_link") || "").trim();
    payload.catatan = String(fd.get("catatan") || "").trim();
    payload.status = "Terjadwal";
  }

  const res = await MagangStore.mentorSaveOnboarding(payload);
  if (res.success) {
    closeMentorModal();
    reloadMentor();
    showMentorToast("Kesepakatan ekspektasi & onboarding berhasil disimpan!", "success");
  }
}

async function markOnboardingDone(jadwalId, magangId) {
  const res = await MagangStore.mentorSaveOnboarding({
    jadwal_id: jadwalId,
    magang_id: magangId,
    status: "Selesai",
    catatan: `Orientasi selesai didampingi oleh ${mentorData.mentor.nama_lengkap} (${MagangStore.todayISO()})`
  });
  if (res.success) {
    reloadMentor();
    showMentorToast("Jadwal orientasi ditandai Selesai!", "success");
  }
}

// 2. Review & Verifikasi Logbook
async function quickApproveLog(logId) {
  const res = await MagangStore.mentorReviewLogbook({
    log_id: logId,
    pembimbing_id: mentorId,
    status_verifikasi: "Disetujui",
    komentar_review: `Disetujui oleh ${mentorData.mentor.nama_lengkap} — valid untuk rekap hari hadir.`
  });
  if (res.success) {
    reloadMentor();
    showMentorToast(`Logbook ${logId} DISETUJUI (valid untuk rekap kehadiran HR).`, "success");
  }
}

function openReviewModal(logId, targetStatus) {
  const l = mentorData.allLogs.find(x => x.log_id === logId);
  if (!l) return;
  const p = mentorData.db.peserta_magang.find(x => x.magang_id === l.magang_id);
  const isRev = targetStatus === "Revisi";

  openMentorModal(
    `Verifikasi Logbook • ${logId}`,
    isRev ? `Minta Revisi — ${p?.nama_lengkap}` : `Tahan / Catatan Klarifikasi — ${p?.nama_lengkap}`,
    `
      <form onsubmit="submitReviewModal(event, '${esc(logId)}', '${esc(targetStatus)}')" class="space-y-4 text-xs">
        <div class="p-3 rounded-xl bg-slate-50 border border-line space-y-1">
          <p class="font-bold text-ink">${formatDateID(l.tanggal)} (${esc(l.jam_kerja)} jam)</p>
          <p class="text-ink-muted">${esc(l.ringkasan_kegiatan)}</p>
          <p class="text-ink-subtle">Output: <b>${esc(l.output_hasil || "-")}</b></p>
        </div>
        <div>
          <label class="block font-bold text-ink mb-1">
            ${isRev ? "Komentar Revisi Spesifik untuk Peserta *" : "Catatan Klarifikasi (Status Tetap Pending) *"}
          </label>
          <textarea name="komentar_review" rows="3" required placeholder="${isRev ? "Jelaskan bagian catatan/output/bukti yang perlu diperbaiki peserta..." : "Tulis pertanyaan/klarifikasi yang perlu dijelaskan peserta sebelum disetujui..."}" class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none"></textarea>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeMentorModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-4 py-2 rounded-lg ${isRev ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"} text-white font-bold cursor-pointer">
            ${isRev ? "Kirim Permintaan Revisi" : "Simpan Catatan (Pending)"}
          </button>
        </div>
      </form>
    `
  );
}

async function submitReviewModal(e, logId, status) {
  e.preventDefault();
  const note = String(new FormData(e.target).get("komentar_review") || "").trim();
  const res = await MagangStore.mentorReviewLogbook({
    log_id: logId,
    pembimbing_id: mentorId,
    status_verifikasi: status,
    komentar_review: note
  });
  if (res.success) {
    closeMentorModal();
    reloadMentor();
    showMentorToast(status === "Revisi" ? `Logbook ${logId} dikembalikan ke peserta untuk Revisi.` : `Catatan klarifikasi ${logId} disimpan (Pending).`, "info");
  } else {
    showMentorToast(res.message || "Gagal menyimpan review.", "error");
  }
}

// 3. Bimbingan & Evaluasi Berkala
function openEvaluationModal(defaultMagangId, jadwalId) {
  const { mentees, allJadwal } = mentorData;
  const j = jadwalId ? allJadwal.find(x => x.jadwal_id === jadwalId) : null;
  const mid = j?.magang_id || defaultMagangId || mentees[0]?.peserta.magang_id || "";

  openMentorModal(
    j ? `Edit Sesi Evaluasi • ${j.jadwal_id}` : "Sheet: jadwal_kegiatan",
    "Catat Bimbingan Teknis / Evaluasi Tengah Periode",
    `
      <form onsubmit="submitEvaluationModal(event)" class="space-y-3.5 text-xs">
        <input type="hidden" name="jadwal_id" value="${esc(j?.jadwal_id || "")}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Peserta Bimbingan *</label>
            <select name="magang_id" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${mentees.map(m => `<option value="${esc(m.peserta.magang_id)}" ${m.peserta.magang_id === mid ? "selected" : ""}>${esc(m.peserta.nama_lengkap)} (${esc(m.peserta.magang_id)})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Kategori *</label>
            <select name="kategori" required class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${["Evaluasi", "Pelatihan", "Presentasi"].map(k => `<option value="${k}" ${(j?.kategori || "Evaluasi") === k ? "selected" : ""}>${k}</option>`).join("")}
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Judul Evaluasi / Bimbingan *</label>
            <input name="nama_kegiatan" required value="${esc(j?.nama_kegiatan || "Evaluasi Tengah Periode & Review Deliverable")}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Tanggal *</label>
            <input name="tanggal_mulai" type="date" required value="${esc(j?.tanggal_mulai || MagangStore.todayISO())}" class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Status</label>
            <select name="status" class="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm">
              ${["Terjadwal", "Selesai"].map(st => `<option value="${st}" ${(j?.status || "Selesai") === st ? "selected" : ""}>${st}</option>`).join("")}
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Lokasi / Link Meeting</label>
            <input name="lokasi_link" value="${esc(j?.lokasi_link || mentorData.divisi?.lokasi || "")}" placeholder="Lokasi atau https://meet.google.com/..." class="w-full px-3 py-2 rounded-lg border border-line text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label class="block font-bold text-ink mb-1">Umpan Balik Teknis &amp; Arahan Deliverable *</label>
            <textarea name="catatan" rows="3" required placeholder="Catat pencapaian teknis, perbaikan kualitas deliverable, dan target hingga akhir periode..." class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(j?.catatan || "")}</textarea>
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeMentorModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary text-white font-bold cursor-pointer">Simpan Catatan Evaluasi</button>
        </div>
      </form>
    `
  );
}

async function submitEvaluationModal(e) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const payload = { pembimbing_id: mentorId };
  fd.forEach((v, k) => { payload[k] = String(v || "").trim(); });
  payload.tanggal_selesai = payload.tanggal_mulai;

  const res = await MagangStore.mentorSaveEvaluationSchedule(payload);
  if (res.success) {
    closeMentorModal();
    reloadMentor();
    showMentorToast("Catatan bimbingan & evaluasi berkala tersimpan!", "success");
  }
}

// 4. Penilaian Akhir
function openPenilaianModal(magangId) {
  const mItem = mentorData.mentees.find(x => x.peserta.magang_id === magangId);
  if (!mItem) return;
  const p = mItem.peserta;
  const nil = mItem.penilaian;

  openMentorModal(
    nil ? `Perbarui Penilaian • ${nil.nilai_id}` : `Input Penilaian Akhir • ${magangId}`,
    `Evaluasi Akhir — ${p.nama_lengkap}`,
    `
      <form id="form-nilai" onsubmit="submitPenilaianModal(event, '${esc(magangId)}', '${esc(nil?.nilai_id || "")}')" class="space-y-4 text-xs">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block font-bold text-ink mb-1">Nilai Disiplin (0–100) *</label>
            <input name="nilai_disiplin" type="number" min="0" max="100" step="1" oninput="updateNilaiPreview()" required value="${esc(nil?.nilai_disiplin ?? 88)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm font-bold tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nilai Teknis (0–100) *</label>
            <input name="nilai_teknis" type="number" min="0" max="100" step="1" oninput="updateNilaiPreview()" required value="${esc(nil?.nilai_teknis ?? 88)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm font-bold tabular-nums" />
          </div>
          <div>
            <label class="block font-bold text-ink mb-1">Nilai Komunikasi (0–100) *</label>
            <input name="nilai_komunikasi" type="number" min="0" max="100" step="1" oninput="updateNilaiPreview()" required value="${esc(nil?.nilai_komunikasi ?? 88)}" class="w-full px-3 py-2.5 rounded-lg border border-line text-sm font-bold tabular-nums" />
          </div>
        </div>

        <div class="p-4 rounded-xl bg-tertiary-soft border border-teal-200 flex items-center justify-between">
          <div>
            <p class="text-[11px] font-bold uppercase text-tertiary">Nilai Akhir (Otomatis)</p>
            <p id="nilai-predikat-preview" class="text-xs font-semibold text-ink-muted mt-0.5">-</p>
          </div>
          <span id="nilai-akhir-preview" class="font-headline text-3xl font-bold text-tertiary tabular-nums">0</span>
        </div>

        <div>
          <label class="block font-bold text-ink mb-1">Rekomendasi Kelulusan untuk HR *</label>
          <select name="rekomendasi" required class="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm">
            <option value="Lulus dengan Predikat Sangat Baik">Lulus dengan Predikat Sangat Baik (Direkomendasikan Sertifikat)</option>
            <option value="Direkomendasikan Lulus">Direkomendasikan Lulus (Siap Diterbitkan Sertifikat)</option>
            <option value="Evaluasi Tengah Periode">Evaluasi Tengah Periode (Belum Final)</option>
            <option value="Perlu Pembinaan / Perpanjangan">Perlu Pembinaan / Perpanjangan Periode</option>
          </select>
        </div>

        <div>
          <label class="block font-bold text-ink mb-1">Catatan Akhir Pembimbing *</label>
          <textarea name="catatan_akhir" rows="3" required placeholder="Ringkas keunggulan teknis, sikap kerja, dan kontribusi peserta selama magang..." class="w-full px-3 py-2 rounded-lg border border-line text-sm resize-none">${esc(nil?.catatan_akhir || "")}</textarea>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="closeMentorModal()" class="px-4 py-2 rounded-lg border border-line font-semibold cursor-pointer">Batal</button>
          <button type="submit" class="px-5 py-2 rounded-lg bg-tertiary hover:bg-tertiary-dark text-white font-bold cursor-pointer">Simpan &amp; Teruskan ke HR</button>
        </div>
      </form>
    `
  );
  updateNilaiPreview();
}

function updateNilaiPreview() {
  const form = document.getElementById("form-nilai");
  if (!form) return;
  const d = Number(form.querySelector('[name="nilai_disiplin"]')?.value || 0);
  const t = Number(form.querySelector('[name="nilai_teknis"]')?.value || 0);
  const k = Number(form.querySelector('[name="nilai_komunikasi"]')?.value || 0);
  const avg = Math.round(((d + t + k) / 3) * 10) / 10;
  document.getElementById("nilai-akhir-preview").textContent = String(avg);
  document.getElementById("nilai-predikat-preview").textContent = `Predikat: ${getPredikat(avg)}`;
}

async function submitPenilaianModal(e, magangId, nilaiId) {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await MagangStore.mentorSavePenilaian({
    nilai_id: nilaiId,
    magang_id: magangId,
    pembimbing_id: mentorId,
    nilai_disiplin: fd.get("nilai_disiplin"),
    nilai_teknis: fd.get("nilai_teknis"),
    nilai_komunikasi: fd.get("nilai_komunikasi"),
    rekomendasi: fd.get("rekomendasi"),
    catatan_akhir: fd.get("catatan_akhir")
  });
  if (res.success) {
    closeMentorModal();
    reloadMentor();
    showMentorToast(`Penilaian akhir tersimpan (Nilai Akhir: ${res.nilai_akhir}) dan diteruskan ke HR!`, "success");
  }
}

// ==============================================================================
// HANDLERS PENGAJUAN ANAK MAGANG (PBT-FRM-IR-08-00)
// ==============================================================================

function togglePklMonth(m, btn) {
  if (pklSelectedMonths.has(m)) pklSelectedMonths.delete(m);
  else pklSelectedMonths.add(m);
  const active = pklSelectedMonths.has(m);
  btn.className = `py-2 rounded-lg border text-center transition-all cursor-pointer ${active ? "bg-tertiary text-white border-tertiary font-bold shadow-2xs" : "bg-slate-50 text-ink border-line hover:border-tertiary"}`;
  btn.innerHTML = `<span class="block text-[11px] font-bold">${m}</span><span class="block text-xs mt-0.5 font-extrabold">${active ? "X" : "–"}</span>`;
}

function setupPklSignaturePad() {
  const canvas = document.getElementById("pkl-sig-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.strokeStyle = "#0f172a";
  pklSigHasStroke = false;

  let drawing = false;
  const posOf = (ev) => {
    const r = canvas.getBoundingClientRect();
    const cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
    const cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return { x: (cx - r.left) * (canvas.width / r.width), y: (cy - r.top) * (canvas.height / r.height) };
  };
  const down = (ev) => { drawing = true; pklSigHasStroke = true; const p = posOf(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); ev.preventDefault(); };
  const move = (ev) => { if (!drawing) return; const p = posOf(ev); ctx.lineTo(p.x, p.y); ctx.stroke(); ev.preventDefault(); };
  const up = () => { drawing = false; };

  canvas.onmousedown = down;
  canvas.onmousemove = move;
  canvas.onmouseup = up;
  canvas.onmouseleave = up;
  canvas.addEventListener("touchstart", down, { passive: false });
  canvas.addEventListener("touchmove", move, { passive: false });
  canvas.addEventListener("touchend", up);
}

function clearPklSignature() {
  const canvas = document.getElementById("pkl-sig-canvas");
  if (!canvas) return;
  canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  pklSigHasStroke = false;
}

function collectPermintaanForm() {
  const form = document.getElementById("form-permintaan-pkl");
  if (!form) return null;
  const fd = new FormData(form);
  const data = { pembimbing_id: mentorId, periode_bulan_list: [...pklSelectedMonths] };
  fd.forEach((v, k) => { data[k] = String(v || "").trim(); });
  const canvas = document.getElementById("pkl-sig-canvas");
  if (canvas && pklSigHasStroke) {
    data.signature_pemohon = canvas.toDataURL("image/png");
  }
  return data;
}

function previewDraftPermintaan() {
  const data = collectPermintaanForm();
  if (!data) return;
  const reqObj = Object.assign({ request_id: "DRAFT", status_request: "Draft" }, data, {
    periode_bulan_list: data.periode_bulan_list.join(",")
  });
  if (data.signature_pemohon) {
    const { db } = MagangStore.getAdminBundle();
    db.signatures = Object.assign({}, db.signatures, { DRAFT: data.signature_pemohon });
  }
  PermintaanPKLForm.openPreview(reqObj);
}

async function handleSubmitPermintaan(e) {
  e.preventDefault();
  if (pklSelectedMonths.size === 0) {
    showMentorToast("Pilih minimal 1 bulan periode pemagangan (tanda X).", "error");
    return;
  }
  const data = collectPermintaanForm();
  const res = await MagangStore.submitPermintaanMagang(data);
  if (res.success) {
    pklSelectedMonths = new Set();
    reloadMentor();
    showMentorToast(`Pengajuan ${res.request_id || ""} berhasil dikirim ke HR!`, "success");
  }
}

function openSavedPermintaan(reqId) {
  const r = MagangStore.listPermintaanMagang().find(x => x.request_id === reqId);
  if (r) PermintaanPKLForm.openPreview(r);
}

function openFormPenilaian12(magangId) {
  PenilaianPKLForm.open(magangId, {
    mode: "filled",
    onSaved: (res) => {
      reloadMentor();
      showMentorToast(`Penilaian 12 kriteria tersimpan (Nilai Akhir: ${res.nilai_akhir})!`, "success");
    }
  });
}

document.addEventListener("DOMContentLoaded", initMentor);
