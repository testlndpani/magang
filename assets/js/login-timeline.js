/**
 * ==============================================================================
 * TIMELINE KALENDER SELURUH PESERTA MAGANG (AKTIF & TIDAK AKTIF)
 * Tampilan terinspirasi kalender Bulanan, Tahunan (12 Bulan), & Daftar Timeline
 * Lengkap dengan Filter Departemen, Filter Status, Pencarian, & Ekspor CSV/PDF
 * ==============================================================================
 */
(function (global) {
  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const DAYS_ID = ["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU", "MINGGU"];

  const state = {
    view: "bulan",          // "bulan" | "tahun" | "daftar"
    density: "detail",      // "ringkas" | "detail"
    year: 2026,
    month: 11,              // 0-indexed (11 = Desember 2026, default mengikuti periode berjalan)
    deptFilter: "Semua",
    statusFilter: "Semua",  // "Semua" | "Aktif" | "Tidak Aktif" | "Selesai" | "Draft"
    search: ""
  };

  function esc(str) {
    return String(str === null || str === undefined ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toISO(y, m, d) {
    return `${y}-${pad2(m + 1)}-${pad2(d)}`;
  }

  function formatDateID(iso) {
    if (!iso) return "-";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    return `${parseInt(parts[2], 10)} ${MONTHS_ID[parseInt(parts[1], 10) - 1]?.slice(0, 3) || parts[1]} ${parts[0]}`;
  }

  function getQuarterLabel(year, month) {
    const q = Math.floor(month / 3) + 1;
    return `Q${q} FY${year}`;
  }

  // Kumpulkan seluruh peserta (baik Aktif maupun Tidak Aktif) dari MagangStore
  function collectAllInternTimelines() {
    const { db } = MagangStore.getAdminBundle();
    return db.peserta_magang.map(p => {
      const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id) || null;
      const dft = db.pendaftaran.find(x => x.magang_id === p.magang_id) || null;
      const placements = db.penempatan_magang.filter(x => x.magang_id === p.magang_id);
      const activePnm = placements.find(x => x.status_penempatan === "Aktif") || placements[placements.length - 1] || null;
      const divObj = db.ref_divisi.find(d => d.divisi_id === (activePnm?.divisi_id || dft?.divisi_id)) || null;
      const pbObj = activePnm?.pembimbing_lapangan_id
        ? db.ref_pembimbing.find(pb => pb.pembimbing_id === activePnm.pembimbing_lapangan_id)
        : null;

      const departemen = divObj?.nama_divisi || p.Departemen || "Belum Ditetapkan";
      const rawStatus = prd?.status_magang || (dft?.status_seleksi === "Ditolak" ? "Tidak Aktif" : "Draft");
      const isAktif = String(rawStatus).toLowerCase() === "aktif";

      const start = prd?.periode_mulai || activePnm?.tanggal_mulai || p["Doh/Mulai"] || dft?.tanggal_daftar || "";
      const end = prd?.periode_selesai || activePnm?.tanggal_selesai || start;

      return {
        magang_id: p.magang_id,
        nama: p.nama_lengkap,
        nim_nis: p.nim_nis || "-",
        instansi: p.asal_instansi || "-",
        prodi: p.prodi || "-",
        departemen,
        divisi_id: divObj?.divisi_id || activePnm?.divisi_id || dft?.divisi_id || "",
        section: p.Section || "-",
        pembimbing: pbObj?.nama_lengkap || p.Pic_Departement || "-",
        start,
        end,
        durasi: prd?.durasi_hari || "-",
        status: rawStatus,
        isAktif,
        statusGroup: isAktif ? "Aktif" : "Tidak Aktif",
        keterangan: prd?.keterangan_status || dft?.catatan_admin || "-"
      };
    });
  }

  function getDepartmentOptions(allItems) {
    const { db } = MagangStore.getAdminBundle();
    const set = new Set();
    db.ref_divisi.forEach(d => { if (d.nama_divisi) set.add(d.nama_divisi); });
    allItems.forEach(i => { if (i.departemen) set.add(i.departemen); });
    return [...set];
  }

  function filterItems(allItems) {
    const q = state.search.trim().toLowerCase();
    return allItems.filter(item => {
      const okDept = state.deptFilter === "Semua" || item.departemen === state.deptFilter;
      let okStatus = true;
      if (state.statusFilter === "Aktif") okStatus = item.isAktif;
      else if (state.statusFilter === "Tidak Aktif") okStatus = !item.isAktif;
      else if (state.statusFilter !== "Semua") okStatus = String(item.status).toLowerCase() === state.statusFilter.toLowerCase();

      const okSearch = !q ||
        item.nama.toLowerCase().includes(q) ||
        item.magang_id.toLowerCase().includes(q) ||
        item.departemen.toLowerCase().includes(q) ||
        item.instansi.toLowerCase().includes(q) ||
        item.pembimbing.toLowerCase().includes(q);

      return okDept && okStatus && okSearch;
    });
  }

  function itemStyle(item) {
    const s = String(item.status).toLowerCase();
    if (s === "aktif") {
      return {
        border: "border-l-emerald-600",
        bg: "bg-emerald-50/90 hover:bg-emerald-100/80 border-emerald-200/80",
        text: "text-emerald-950",
        sub: "text-emerald-700",
        dot: "bg-emerald-600",
        pill: "bg-emerald-50 text-emerald-800 border-emerald-200"
      };
    }
    if (s === "selesai") {
      return {
        border: "border-l-slate-500",
        bg: "bg-slate-100/90 hover:bg-slate-200/70 border-slate-200",
        text: "text-slate-800",
        sub: "text-slate-500",
        dot: "bg-slate-500",
        pill: "bg-slate-100 text-slate-700 border-slate-300"
      };
    }
    return {
      border: "border-l-amber-500",
      bg: "bg-amber-50/90 hover:bg-amber-100/70 border-amber-200",
      text: "text-amber-950",
      sub: "text-amber-800",
      dot: "bg-amber-500",
      pill: "bg-amber-50 text-amber-800 border-amber-200"
    };
  }

  function overlapsRange(item, rangeStart, rangeEnd) {
    if (!item.start) return false;
    const end = item.end || item.start;
    return item.start <= rangeEnd && end >= rangeStart;
  }

  // ============================================================================
  // RENDER ROOT
  // ============================================================================

  function render() {
    const root = document.getElementById("timeline-section");
    if (!root) return;

    const activeEl = document.activeElement;
    const wasSearchFocused = activeEl && activeEl.id === "timeline-search-input";
    const selStart = wasSearchFocused ? activeEl.selectionStart : null;
    const selEnd = wasSearchFocused ? activeEl.selectionEnd : null;

    const allItems = collectAllInternTimelines();
    const filtered = filterItems(allItems);
    const deptOptions = getDepartmentOptions(allItems);

    const aktifCount = filtered.filter(i => i.isAktif).length;
    const nonAktifCount = filtered.length - aktifCount;
    const nowTime = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    // Buat opsi dropdown bulan (2025 - 2027)
    const monthOptions = [];
    for (let y = 2025; y <= 2027; y++) {
      for (let m = 0; m < 12; m++) {
        const val = `${y}-${m}`;
        monthOptions.push(`<option value="${val}" ${y === state.year && m === state.month ? "selected" : ""}>${MONTHS_ID[m]} ${y}</option>`);
      }
    }

    root.innerHTML = `
      <div class="space-y-4">

        <!-- 1. TOP HEADER CARD -->
        <div class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <h2 class="font-headline text-lg sm:text-2xl font-bold text-ink tracking-tight">Timeline Peserta Magang</h2>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                ${aktifCount} Aktif • ${nonAktifCount} Tidak Aktif
              </span>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button type="button" onclick="InternTimeline.printPDF()" class="px-3 py-2 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100/70 text-red-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">picture_as_pdf</span>
              <span>PDF</span>
            </button>
            <button type="button" onclick="InternTimeline.exportCSV()" class="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">table_view</span>
              <span>Excel</span>
            </button>
            <button type="button" onclick="InternTimeline.refresh()" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">refresh</span>
              <span>Segarkan</span>
            </button>
            <button type="button" onclick="InternTimeline.setView('daftar')" class="px-3 py-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <span class="material-symbols-outlined text-[16px]">format_list_bulleted</span>
              <span>Daftar</span>
            </button>
          </div>
        </div>

        <!-- 2. CONTROL BAR -->
        <div class="bg-white rounded-2xl border border-line p-3 sm:p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center rounded-xl border border-line bg-white overflow-hidden">
              <button type="button" onclick="InternTimeline.stepMonth(-1)" class="px-2.5 py-2 hover:bg-slate-50 text-ink-muted cursor-pointer" title="Bulan sebelumnya">
                <span class="material-symbols-outlined text-[18px] block">chevron_left</span>
              </button>
              <button type="button" onclick="InternTimeline.goToday()" class="px-2.5 sm:px-3 py-2 text-xs font-bold text-ink hover:bg-slate-50 border-x border-line cursor-pointer">
                Hari Ini
              </button>
              <button type="button" onclick="InternTimeline.stepMonth(1)" class="px-2.5 py-2 hover:bg-slate-50 text-ink-muted cursor-pointer" title="Bulan berikutnya">
                <span class="material-symbols-outlined text-[18px] block">chevron_right</span>
              </button>
            </div>

            <select onchange="InternTimeline.setMonthYear(this.value)" class="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-line bg-white text-xs sm:text-sm font-bold text-ink outline-none focus:border-emerald-600 cursor-pointer">
              ${monthOptions.join("")}
            </select>

            <span class="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-ink-subtle text-[11px] font-bold">
              ${getQuarterLabel(state.year, state.month)}
            </span>
          </div>

          <div class="flex flex-wrap items-center justify-between lg:justify-end gap-2">
            <div class="grid grid-cols-3 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-100 border border-line gap-1">
              ${[
                ["bulan", "Bulan", "calendar_view_month"],
                ["tahun", "Tahun", "calendar_today"],
                ["daftar", "Daftar", "view_timeline"]
              ].map(([id, lbl, ic]) => `
                <button type="button" onclick="InternTimeline.setView('${id}')" class="px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${state.view === id ? "bg-emerald-700 text-white shadow-xs" : "text-ink-muted hover:text-ink"}">
                  <span class="material-symbols-outlined text-[15px]">${ic}</span>
                  <span>${lbl}</span>
                </button>
              `).join("")}
            </div>

            ${state.view === "bulan" ? `
              <div class="hidden sm:inline-flex p-0.5 rounded-lg bg-slate-100 border border-line">
                <button type="button" onclick="InternTimeline.setDensity('ringkas')" class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${state.density === "ringkas" ? "bg-white text-ink shadow-2xs" : "text-ink-muted"}">Ringkas</button>
                <button type="button" onclick="InternTimeline.setDensity('detail')" class="px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${state.density === "detail" ? "bg-white text-ink shadow-2xs" : "text-ink-muted"}">Detail</button>
              </div>
            ` : ""}
          </div>
        </div>

        <!-- 3. SEARCH & FILTER DEPARTEMEN BAR -->
        <div class="bg-white rounded-2xl border border-line p-3 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-2">
          <div class="relative md:col-span-5">
            <span class="material-symbols-outlined text-ink-subtle text-[18px] absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input
              id="timeline-search-input"
              type="text"
              value="${esc(state.search)}"
              oninput="InternTimeline.setSearch(this.value)"
              placeholder="Cari nama, ID, instansi..."
              class="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-slate-50/70 focus:bg-white focus:border-emerald-600 outline-none text-xs sm:text-sm"
            />
          </div>

          <select onchange="InternTimeline.setDeptFilter(this.value)" class="md:col-span-3 px-3 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink outline-none focus:border-emerald-600 cursor-pointer">
            <option value="Semua" ${state.deptFilter === "Semua" ? "selected" : ""}>Semua Departemen</option>
            ${deptOptions.map(d => `<option value="${esc(d)}" ${state.deptFilter === d ? "selected" : ""}>${esc(d)}</option>`).join("")}
          </select>

          <div class="md:col-span-4 flex items-center gap-2">
            <select onchange="InternTimeline.setStatusFilter(this.value)" class="flex-1 px-3 py-2 rounded-xl border border-line bg-white text-xs font-bold text-ink outline-none focus:border-emerald-600 cursor-pointer">
              <option value="Semua" ${state.statusFilter === "Semua" ? "selected" : ""}>Semua Status</option>
              <option value="Aktif" ${state.statusFilter === "Aktif" ? "selected" : ""}>Aktif</option>
              <option value="Tidak Aktif" ${state.statusFilter === "Tidak Aktif" ? "selected" : ""}>Tidak Aktif</option>
              <option value="Selesai" ${state.statusFilter === "Selesai" ? "selected" : ""}>Selesai</option>
              <option value="Draft" ${state.statusFilter === "Draft" ? "selected" : ""}>Draft</option>
            </select>

            <button type="button" onclick="InternTimeline.resetFilters()" title="Reset filter" class="p-2 rounded-xl border border-line bg-white hover:bg-slate-50 text-ink-muted hover:text-ink cursor-pointer shrink-0">
              <span class="material-symbols-outlined text-[18px] block">filter_alt_off</span>
            </button>
          </div>
        </div>

        <!-- 4. ACTIVE CALENDAR / TIMELINE VIEWPORT -->
        <div id="timeline-printable">
          ${state.view === "tahun" ? renderYearView(filtered) : (state.view === "daftar" ? renderListView(filtered) : renderMonthView(filtered))}
        </div>

      </div>
    `;

    if (wasSearchFocused) {
      const inp = document.getElementById("timeline-search-input");
      if (inp) {
        inp.focus();
        if (selStart !== null && selEnd !== null) {
          inp.setSelectionRange(selStart, selEnd);
        }
      }
    }
  }

  // ============================================================================
  // VIEW A: KALENDER BULANAN (Persis Screenshot 1)
  // ============================================================================

  function renderMonthView(items) {
    const y = state.year;
    const m = state.month;
    const firstOfMonth = new Date(y, m, 1);
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const monthStartISO = toISO(y, m, 1);
    const monthEndISO = toISO(y, m, daysInMonth);

    const monthItems = items.filter(i => overlapsRange(i, monthStartISO, monthEndISO));
    const aktifInMonth = monthItems.filter(i => i.isAktif).length;
    const nonAktifInMonth = monthItems.length - aktifInMonth;

    // Senin = 0 .. Minggu = 6
    const startWeekday = (firstOfMonth.getDay() + 6) % 7;
    const prevMonthDays = new Date(y, m, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;
    const todayIso = MagangStore.todayISO();

    const cells = [];
    for (let idx = 0; idx < totalCells; idx++) {
      let cellYear = y, cellMonth = m, dayNum, inCurrentMonth = true;
      if (idx < startWeekday) {
        inCurrentMonth = false;
        dayNum = prevMonthDays - startWeekday + idx + 1;
        const prevDate = new Date(y, m - 1, dayNum);
        cellYear = prevDate.getFullYear();
        cellMonth = prevDate.getMonth();
      } else if (idx >= startWeekday + daysInMonth) {
        inCurrentMonth = false;
        dayNum = idx - (startWeekday + daysInMonth) + 1;
        const nextDate = new Date(y, m + 1, dayNum);
        cellYear = nextDate.getFullYear();
        cellMonth = nextDate.getMonth();
      } else {
        dayNum = idx - startWeekday + 1;
      }

      const iso = toISO(cellYear, cellMonth, dayNum);
      const isSunday = idx % 7 === 6;
      const isToday = iso === todayIso;
      const dayItems = inCurrentMonth ? items.filter(it => overlapsRange(it, iso, iso)) : [];
      const maxVisible = state.density === "ringkas" ? 3 : 4;
      const visible = dayItems.slice(0, maxVisible);
      const overflow = dayItems.length - visible.length;

      cells.push(`
        <div class="min-h-[118px] sm:min-h-[132px] p-1.5 sm:p-2 border-b border-r border-slate-200/80 ${inCurrentMonth ? "bg-white" : "bg-slate-50/70"} ${isToday ? "ring-2 ring-inset ring-emerald-500/70 bg-emerald-50/20" : ""} flex flex-col gap-1">
          <div class="flex items-center justify-between gap-1 mb-0.5">
            <span class="text-xs font-bold tabular-nums ${!inCurrentMonth ? "text-slate-300" : (isToday ? "w-6 h-6 rounded-full bg-emerald-700 text-white flex items-center justify-center" : (isSunday ? "text-red-500" : "text-slate-700"))}">
              ${dayNum}
            </span>
            ${dayItems.length > 0 ? `<span class="text-[10px] font-semibold text-slate-400">${dayItems.length} Peserta</span>` : ""}
          </div>

          <div class="space-y-1 flex-1">
            ${visible.map(it => {
              const st = itemStyle(it);
              const isStart = it.start === iso;
              const isEnd = it.end === iso;
              return `
                <button type="button" onclick="InternTimeline.openDetail('${esc(it.magang_id)}')" class="w-full text-left px-1.5 py-1 rounded-md border border-l-[3px] ${st.border} ${st.bg} transition-colors cursor-pointer block">
                  <p class="text-[11px] font-bold ${st.text} truncate leading-tight">
                    ${isStart ? "" : "↳ "}${esc(it.nama)}
                  </p>
                  ${state.density === "detail" && (isStart || isEnd) ? `
                    <p class="text-[10px] ${st.sub} truncate leading-tight mt-0.5">
                      ${esc(it.departemen)} • ${isStart ? "Mulai" : "Selesai"}
                    </p>
                  ` : ""}
                </button>
              `;
            }).join("")}

            ${overflow > 0 ? `
              <button type="button" onclick="InternTimeline.openDayModal('${iso}')" class="w-full text-center py-0.5 px-1.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer">
                +${overflow} lagi
              </button>
            ` : ""}
          </div>
        </div>
      `);
    }

    return `
      <div class="bg-white rounded-2xl border border-line shadow-xs overflow-hidden">
        <!-- Calendar Sub-Header -->
        <div class="px-5 py-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <h3 class="font-headline text-lg sm:text-xl font-bold text-ink">${MONTHS_ID[m]} ${y}</h3>
            <span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
              ${aktifInMonth} Aktif • ${nonAktifInMonth} Tidak Aktif
            </span>
            ${state.deptFilter !== "Semua" ? `<span class="px-2.5 py-1 rounded-full bg-primary-light text-primary text-xs font-bold">Dept: ${esc(state.deptFilter)}</span>` : ""}
          </div>

          <!-- Legend -->
          <div class="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-ink-muted">
            <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-emerald-600"></span>Aktif</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-slate-500"></span>Selesai (Tidak Aktif)</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-amber-500"></span>Draft / Menunggu</span>
          </div>
        </div>

        <!-- 7-Day Grid (Horizontal scroll on very small screens) -->
        <div class="overflow-x-auto">
          <div class="min-w-[720px]">
            <div class="grid grid-cols-7 bg-slate-50 border-b border-line">
              ${DAYS_ID.map((d, i) => `
                <div class="py-2.5 text-center text-[11px] font-bold tracking-wider ${i === 6 ? "text-red-500" : "text-slate-500"}">${d}</div>
              `).join("")}
            </div>
            <div class="grid grid-cols-7 border-l border-slate-200/80">
              ${cells.join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // VIEW B: TINJAUAN TAHUNAN 12 BULAN (Persis Screenshot 2)
  // ============================================================================

  function renderYearView(items) {
    const y = state.year;
    const years = [2025, 2026, 2027];

    const monthCards = MONTHS_ID.map((mName, mIdx) => {
      const daysInM = new Date(y, mIdx + 1, 0).getDate();
      const startIso = toISO(y, mIdx, 1);
      const endIso = toISO(y, mIdx, daysInM);
      const mItems = items.filter(it => overlapsRange(it, startIso, endIso));
      const isSelected = mIdx === state.month;

      return `
        <div onclick="InternTimeline.jumpToMonth(${y}, ${mIdx})" class="p-4 rounded-2xl border ${isSelected ? "border-emerald-600 ring-1 ring-emerald-500/30 bg-white" : "border-line bg-white hover:border-emerald-400"} transition-all cursor-pointer flex flex-col justify-between min-h-[168px]">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h4 class="font-headline text-sm font-bold text-ink">${mName}</h4>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${mItems.length > 0 ? (isSelected ? "bg-emerald-700 text-white" : "bg-emerald-50 text-emerald-800 border border-emerald-200") : "bg-slate-100 text-slate-500"}">
              ${mItems.length} Peserta
            </span>
          </div>

          ${mItems.length ? `
            <div class="space-y-1.5 flex-1">
              ${mItems.slice(0, 5).map(it => {
                const st = itemStyle(it);
                return `
                  <div onclick="event.stopPropagation(); InternTimeline.openDetail('${esc(it.magang_id)}')" class="px-2 py-1 rounded-md border border-l-[3px] ${st.border} ${st.bg} flex items-center justify-between gap-1.5 hover:opacity-90">
                    <span class="text-[11px] font-bold ${st.text} truncate">${esc(it.nama)}</span>
                    <span class="text-[10px] ${st.sub} shrink-0">${esc(it.status)}</span>
                  </div>
                `;
              }).join("")}
              ${mItems.length > 5 ? `<p class="text-[10px] font-bold text-emerald-700 pt-0.5">+${mItems.length - 5} peserta lainnya...</p>` : ""}
            </div>
          ` : `
            <div class="flex-1 flex items-center">
              <p class="text-xs text-slate-400 italic">Tidak ada peserta magang</p>
            </div>
          `}
        </div>
      `;
    }).join("");

    return `
      <div class="bg-white rounded-2xl border border-line p-5 sm:p-6 shadow-xs space-y-5">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <h3 class="font-headline text-base sm:text-xl font-bold text-ink">Timeline Tahunan ${y}</h3>

          <div class="inline-flex p-1 rounded-xl bg-slate-100 border border-line gap-1 self-start sm:self-auto">
            ${years.map(yr => `
              <button type="button" onclick="InternTimeline.setYear(${yr})" class="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${yr === y ? "bg-emerald-700 text-white shadow-xs" : "text-ink-muted hover:text-ink"}">${yr}</button>
            `).join("")}
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          ${monthCards}
        </div>
      </div>
    `;
  }

  // ============================================================================
  // VIEW C: DAFTAR TIMELINE / GANTT BAR SEMUA PESERTA
  // ============================================================================

  function renderListView(items) {
    const y = state.year;
    return `
      <div class="bg-white rounded-2xl border border-line p-4 sm:p-5 shadow-xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="font-headline text-base sm:text-lg font-bold text-ink">Daftar Timeline (${items.length})</h3>
          <div class="inline-flex p-1 rounded-xl bg-slate-100 border border-line gap-1">
            ${[2025, 2026, 2027].map(yr => `
              <button type="button" onclick="InternTimeline.setYear(${yr})" class="px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${yr === y ? "bg-emerald-700 text-white" : "text-ink-muted"}">${yr}</button>
            `).join("")}
          </div>
        </div>

        ${items.length ? `
          <!-- Mobile Stacked Cards -->
          <div class="md:hidden space-y-2.5">
            ${items.map(it => {
              const st = itemStyle(it);
              const monthCells = MONTHS_ID.map((_, mIdx) => {
                const endDay = new Date(y, mIdx + 1, 0).getDate();
                const active = overlapsRange(it, toISO(y, mIdx, 1), toISO(y, mIdx, endDay));
                return `<span class="h-2.5 flex-1 rounded-xs ${active ? st.dot : "bg-slate-100"}"></span>`;
              }).join("");
              return `
                <div onclick="InternTimeline.openDetail('${esc(it.magang_id)}')" class="p-3.5 rounded-xl border border-l-4 ${st.border} border-line bg-slate-50/50 space-y-2 cursor-pointer">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <p class="text-xs font-bold text-ink truncate">${esc(it.nama)}</p>
                      <p class="text-[11px] text-ink-subtle truncate">${esc(it.departemen)} • ${esc(it.magang_id)}</p>
                    </div>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${st.pill}">${esc(it.status)}</span>
                  </div>
                  <p class="text-[11px] font-semibold text-ink tabular-nums">${formatDateID(it.start)} – ${formatDateID(it.end)} (${esc(it.durasi)} hr)</p>
                  <div class="flex items-center gap-0.5">${monthCells}</div>
                </div>
              `;
            }).join("")}
          </div>

          <!-- Desktop Table -->
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-line bg-slate-50 text-ink-subtle">
                  <th class="p-3 font-bold">Peserta</th>
                  <th class="p-3 font-bold">Departemen</th>
                  <th class="p-3 font-bold">Periode</th>
                  <th class="p-3 font-bold">Status</th>
                  <th class="p-3 font-bold">Timeline ${y}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                ${items.map(it => {
                  const st = itemStyle(it);
                  const monthCells = MONTHS_ID.map((_, mIdx) => {
                    const endDay = new Date(y, mIdx + 1, 0).getDate();
                    const active = overlapsRange(it, toISO(y, mIdx, 1), toISO(y, mIdx, endDay));
                    return `<span title="${MONTHS_ID[mIdx]} ${y}" class="h-4 flex-1 rounded-xs ${active ? st.dot : "bg-slate-100"}"></span>`;
                  }).join("");
                  return `
                    <tr onclick="InternTimeline.openDetail('${esc(it.magang_id)}')" class="hover:bg-slate-50 cursor-pointer">
                      <td class="p-3">
                        <p class="font-bold text-ink">${esc(it.nama)} <span class="text-primary font-semibold tabular-nums">(${esc(it.magang_id)})</span></p>
                        <p class="text-[11px] text-ink-subtle">${esc(it.instansi)}</p>
                      </td>
                      <td class="p-3">
                        <p class="font-semibold text-ink">${esc(it.departemen)}</p>
                        <p class="text-[11px] text-ink-subtle">${esc(it.pembimbing)}</p>
                      </td>
                      <td class="p-3">
                        <p class="font-semibold text-ink tabular-nums">${formatDateID(it.start)} – ${formatDateID(it.end)}</p>
                        <p class="text-[11px] text-ink-subtle">${esc(it.durasi)} hr</p>
                      </td>
                      <td class="p-3">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.pill}">
                          ${esc(it.status)}
                        </span>
                      </td>
                      <td class="p-3 w-52">
                        <div class="flex items-center gap-0.5">${monthCells}</div>
                        <div class="flex justify-between text-[9px] text-slate-400 mt-0.5"><span>Jan</span><span>Jun</span><span>Des</span></div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        ` : `<div class="p-6 text-center text-xs text-ink-subtle bg-slate-50 rounded-xl border border-dashed border-line">Tidak ada data sesuai filter.</div>`}
      </div>
    `;
  }

  // ============================================================================
  // DETAIL MODAL (READ-ONLY INFO PESERTA & PERIODE)
  // ============================================================================

  function showModal(title, subtitle, bodyHtml) {
    let modal = document.getElementById("timeline-detail-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "timeline-detail-modal";
      modal.className = "fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4";
      document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-line space-y-4 max-h-[88vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3 border-b border-line pb-3">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">${esc(subtitle)}</p>
            <h3 class="font-headline text-lg font-bold text-ink">${esc(title)}</h3>
          </div>
          <button type="button" onclick="document.getElementById('timeline-detail-modal').remove()" class="p-1 rounded-lg text-ink-subtle hover:bg-slate-100 cursor-pointer">
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div>${bodyHtml}</div>
      </div>
    `;
  }

  function openDetail(magangId) {
    const item = collectAllInternTimelines().find(i => i.magang_id === magangId);
    if (!item) return;
    const st = itemStyle(item);
    showModal(
      item.nama,
      `${item.magang_id} • ${item.departemen}`,
      `
        <div class="space-y-3 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${st.pill}">
              ${esc(item.status)} (${item.isAktif ? "Aktif" : "Tidak Aktif"})
            </span>
            <span class="text-ink-subtle">Durasi: <b>${esc(item.durasi)} hari</b></span>
          </div>
          <div class="grid grid-cols-2 gap-2.5 bg-slate-50 border border-line rounded-xl p-3.5">
            <div><p class="text-ink-subtle">Periode Mulai (DoH)</p><p class="font-bold text-ink mt-0.5">${formatDateID(item.start)}</p></div>
            <div><p class="text-ink-subtle">Periode Selesai</p><p class="font-bold text-ink mt-0.5">${formatDateID(item.end)}</p></div>
            <div><p class="text-ink-subtle">Departemen / Section</p><p class="font-bold text-ink mt-0.5">${esc(item.departemen)} (${esc(item.section)})</p></div>
            <div><p class="text-ink-subtle">Pembimbing Lapangan</p><p class="font-bold text-ink mt-0.5">${esc(item.pembimbing)}</p></div>
            <div class="col-span-2"><p class="text-ink-subtle">Asal Instansi / Prodi</p><p class="font-bold text-ink mt-0.5">${esc(item.instansi)} — ${esc(item.prodi)}</p></div>
            <div class="col-span-2"><p class="text-ink-subtle">Keterangan</p><p class="font-medium text-ink mt-0.5">${esc(item.keterangan)}</p></div>
          </div>
        </div>
      `
    );
  }

  function openDayModal(iso) {
    const items = filterItems(collectAllInternTimelines()).filter(it => overlapsRange(it, iso, iso));
    showModal(
      `Peserta Magang — ${formatDateID(iso)}`,
      `${items.length} Peserta Terjadwal`,
      `
        <div class="space-y-2">
          ${items.map(it => {
            const st = itemStyle(it);
            return `
              <button type="button" onclick="InternTimeline.openDetail('${esc(it.magang_id)}')" class="w-full text-left p-3 rounded-xl border border-l-4 ${st.border} ${st.bg} flex items-center justify-between gap-2 cursor-pointer">
                <div>
                  <p class="text-xs font-bold ${st.text}">${esc(it.nama)} (${esc(it.magang_id)})</p>
                  <p class="text-[11px] ${st.sub}">${esc(it.departemen)} • ${formatDateID(it.start)} – ${formatDateID(it.end)}</p>
                </div>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80 ${st.text}">${esc(it.status)}</span>
              </button>
            `;
          }).join("")}
        </div>
      `
    );
  }

  // ============================================================================
  // PUBLIC CONTROLLER
  // ============================================================================

  const InternTimeline = {
    init() {
      const now = new Date();
      state.year = now.getFullYear();
      state.month = now.getMonth();
      render();
    },
    render,
    setView(v) { state.view = v; render(); },
    setDensity(d) { state.density = d; render(); },
    setDeptFilter(dept) { state.deptFilter = dept; render(); },
    setStatusFilter(st) { state.statusFilter = st; render(); },
    setSearch(q) { state.search = q; render(); },
    setYear(y) { state.year = Number(y); render(); },
    jumpToMonth(y, m) { state.year = y; state.month = m; state.view = "bulan"; render(); },
    setMonthYear(val) {
      const [y, m] = String(val).split("-").map(Number);
      if (!isNaN(y) && !isNaN(m)) {
        state.year = y;
        state.month = m;
        render();
      }
    },
    stepMonth(delta) {
      const dt = new Date(state.year, state.month + delta, 1);
      state.year = dt.getFullYear();
      state.month = dt.getMonth();
      render();
    },
    goToday() {
      const now = new Date();
      state.year = now.getFullYear();
      state.month = now.getMonth();
      render();
    },
    resetFilters() {
      state.deptFilter = "Semua";
      state.statusFilter = "Semua";
      state.search = "";
      render();
    },
    async refresh() {
      if (MagangStore.getApiUrl()) {
        await MagangStore.refreshAdminFromRemote();
      }
      render();
    },
    exportCSV() {
      const rows = filterItems(collectAllInternTimelines());
      const headers = ["magang_id", "nama_lengkap", "departemen", "section", "pembimbing", "asal_instansi", "periode_mulai", "periode_selesai", "durasi_hari", "status", "kategori_aktif"];
      const escCell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const csv = [headers.map(escCell).join(",")].concat(
        rows.map(r => [r.magang_id, r.nama, r.departemen, r.section, r.pembimbing, r.instansi, r.start, r.end, r.durasi, r.status, r.statusGroup].map(escCell).join(","))
      ).join("\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `timeline_peserta_magang_${state.year}_${pad2(state.month + 1)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },
    printPDF() {
      window.print();
    },
    openDetail,
    openDayModal
  };

  global.InternTimeline = InternTimeline;
})(window);
