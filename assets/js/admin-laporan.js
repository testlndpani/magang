/**
 * ==============================================================================
 * ADMIN LAPORAN — JADWAL AKTIF, DEPARTEMEN AKTIF & LAPORAN BULANAN TERPADU HR
 * Gaya: Flat corporate sederhana (border hairline, header abu-abu, tanpa emoji).
 * Hanya dimuat di admin.html (termasuk bagian approval Uang Saku 8 tahap).
 * ==============================================================================
 */
(function (global) {
  const MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const MONTH_LOOKUP = {
    januari: 1, jan: 1, january: 1,
    februari: 2, feb: 2, february: 2,
    maret: 3, mar: 3, march: 3,
    april: 4, apr: 4,
    mei: 5, may: 5,
    juni: 6, jun: 6, june: 6,
    juli: 7, jul: 7, july: 7,
    agustus: 8, agu: 8, agt: 8, aug: 8, august: 8,
    september: 9, sep: 9, sept: 9,
    oktober: 10, okt: 10, oct: 10, october: 10,
    november: 11, nov: 11,
    desember: 12, des: 12, dec: 12, december: 12
  };

  const PAYMENT_STAGES = [
    "Submit HR Admin",
    "HR Manager Approval",
    "Accounting/CC Approval",
    "Finance Staff Approval",
    "Finance SPV Approval",
    "Waiting For Payment",
    "Transfer",
    "Revised"
  ];

  const REPORT_TABS = [
    { id: "all", label: "Semua" },
    { id: "existing", label: "Existing & Mutasi" },
    { id: "seleksi", label: "Approval Seleksi" },
    { id: "permintaan", label: "Pengajuan User" },
    { id: "uangsaku", label: "Approval Uang Saku" },
    { id: "aktivitas", label: "Logbook, Surat & Jadwal" }
  ];

  let state = {
    month: "",
    dept: "Semua",
    subTab: "all"
  };

  function escHtml(v) {
    return String(v === null || v === undefined ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtRp(n) {
    return "Rp " + Number(n || 0).toLocaleString("id-ID");
  }

  function toNum(val) {
    if (typeof val === "number") return isFinite(val) ? val : 0;
    let s = String(val === null || val === undefined ? "" : val).replace(/rp|\s/gi, "");
    if (!s) return 0;
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
    else if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
    const n = Number(s);
    return isFinite(n) ? n : 0;
  }

  function normISO(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmy) return `${dmy[3]}-${String(dmy[2]).padStart(2, "0")}-${String(dmy[1]).padStart(2, "0")}`;
    return "";
  }

  function fmtDateShort(iso) {
    const d = normISO(iso);
    if (!d) return "-";
    const [y, m, day] = d.split("-");
    return `${parseInt(day, 10)} ${MONTHS_SHORT[parseInt(m, 10) - 1] || m} ${y}`;
  }

  function fmtMonthLabel(ym) {
    const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
    if (!m) return ym || "-";
    return `${MONTHS_ID[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
  }

  function getMonthBounds(ym) {
    const m = String(ym || "").match(/^(\d{4})-(\d{2})$/);
    const y = m ? parseInt(m[1], 10) : new Date().getFullYear();
    const mo = m ? parseInt(m[2], 10) : new Date().getMonth() + 1;
    const lastDay = new Date(y, mo, 0).getDate();
    const mm = String(mo).padStart(2, "0");
    return {
      ym: `${y}-${mm}`,
      year: y,
      month: mo,
      start: `${y}-${mm}-01`,
      end: `${y}-${mm}-${String(lastDay).padStart(2, "0")}`,
      days: lastDay
    };
  }

  function shiftMonth(ym, delta) {
    const b = getMonthBounds(ym);
    const dt = new Date(b.year, b.month - 1 + delta, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
  }

  function todayIso() {
    if (typeof MagangStore !== "undefined" && MagangStore.todayISO) return MagangStore.todayISO();
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
  }

  function daysBetween(startIso, endIso) {
    const a = normISO(startIso);
    const b = normISO(endIso);
    if (!a || !b) return null;
    const [ay, am, ad] = a.split("-").map(Number);
    const [by, bm, bd] = b.split("-").map(Number);
    const ms = Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad);
    return Math.round(ms / 86400000);
  }

  function overlapsRange(startIso, endIso, rangeStart, rangeEnd) {
    const s = normISO(startIso);
    const e = normISO(endIso) || s;
    if (!s && !e) return false;
    const effStart = s || e;
    const effEnd = e || s;
    return effStart <= rangeEnd && effEnd >= rangeStart;
  }

  function getProgressStage(u) {
    if (u && u.progress_bayar && String(u.progress_bayar).trim()) {
      return String(u.progress_bayar).trim();
    }
    const sb = String(u?.status_bayar || "").trim().toLowerCase();
    if (sb === "dibayar") return "Transfer";
    if (sb === "siap bayar") return "Waiting For Payment";
    if (sb === "revisi" || sb === "revised") return "Revised";
    return "Submit HR Admin";
  }

  // Mengecek apakah string periode_bulan_list di permintaan_magang mencakup bulan target YYYY-MM
  // Mendukung format: "Agustus 2026, September 2026", "Agustus - Desember 2026", "2026-12", dll.
  function requestCoversMonth(req, ym) {
    const raw = String(req?.periode_bulan_list || "").trim();
    if (!raw) return false;
    const b = getMonthBounds(ym);
    if (raw.includes(ym)) return true;

    const lower = raw.toLowerCase();
    // Cek rentang seperti "agustus - desember 2026" atau "agt s.d. des 2026"
    const rangeRegex = /([a-z]+)\s*(?:(\d{4})\s*)?(?:-|–|—|s\.?d\.?|sampai|hingga|to)\s*([a-z]+)\s*(\d{4})?/gi;
    let rm;
    while ((rm = rangeRegex.exec(lower)) !== null) {
      const m1 = MONTH_LOOKUP[rm[1]];
      const m2 = MONTH_LOOKUP[rm[3]];
      if (!m1 || !m2) continue;
      const y2 = rm[4] ? parseInt(rm[4], 10) : (rm[2] ? parseInt(rm[2], 10) : b.year);
      const y1 = rm[2] ? parseInt(rm[2], 10) : (m1 <= m2 ? y2 : y2 - 1);
      const startKey = y1 * 100 + m1;
      const endKey = y2 * 100 + m2;
      const targetKey = b.year * 100 + b.month;
      if (targetKey >= startKey && targetKey <= endKey) return true;
    }

    // Cek nama bulan tunggal
    const monthNameId = MONTHS_ID[b.month - 1].toLowerCase();
    const monthShortId = MONTHS_SHORT[b.month - 1].toLowerCase();
    const hasMonth = new RegExp(`\\b(${monthNameId}|${monthShortId})\\b`, "i").test(lower);
    const years = raw.match(/\b(20\d{2})\b/g);
    if (hasMonth && (!years || years.includes(String(b.year)))) return true;
    return false;
  }

  function resolveDefaultMonth(db) {
    const cur = todayIso().slice(0, 7);
    const hasActivity = (ym) => {
      const b = getMonthBounds(ym);
      const pMatch = (db.periodeMagang || []).some(p => overlapsRange(p.periode_mulai, p.periode_selesai, b.start, b.end));
      const lMatch = (db.logbook || []).some(l => String(l.tanggal || "").startsWith(ym));
      const uMatch = (db.uangSaku || []).some(u => String(u.periode_bulan || "").startsWith(ym));
      return pMatch || lMatch || uMatch;
    };
    if (hasActivity(cur)) return cur;

    const candidates = [];
    (db.uangSaku || []).forEach(u => { const k = String(u.periode_bulan || "").slice(0, 7); if (/^\d{4}-\d{2}$/.test(k)) candidates.push(k); });
    (db.logbook || []).forEach(l => { const k = String(l.tanggal || "").slice(0, 7); if (/^\d{4}-\d{2}$/.test(k)) candidates.push(k); });
    (db.periodeMagang || []).forEach(p => { const k = normISO(p.periode_mulai).slice(0, 7); if (/^\d{4}-\d{2}$/.test(k)) candidates.push(k); });
    candidates.sort();
    return candidates.length ? candidates[candidates.length - 1] : cur;
  }

  function getSelectedMonth(db) {
    if (!state.month || !/^\d{4}-\d{2}$/.test(state.month)) {
      state.month = db ? resolveDefaultMonth(db) : todayIso().slice(0, 7);
    }
    return state.month;
  }

  function getDeptOptions(db) {
    const set = new Set();
    (db.ref_divisi || []).forEach(d => { if (d.nama_divisi) set.add(d.nama_divisi); });
    (db.peserta_magang || []).forEach(p => { if (p.Departemen) set.add(p.Departemen); });
    (db.permintaan_magang || []).forEach(r => { if (r.departemen) set.add(r.departemen); });
    return [...set].sort((a, b) => a.localeCompare(b, "id"));
  }

  function findLatestPeriode(db, mid) {
    const rows = (db.periodeMagang || []).filter(p => p.magang_id === mid);
    if (!rows.length) return null;
    rows.sort((a, b) => String(b.periode_mulai || "").localeCompare(String(a.periode_mulai || "")));
    return rows[0];
  }

  function findPlacements(db, mid) {
    return (db.penempatan_magang || []).filter(p => p.magang_id === mid);
  }

  function findActivePlacement(db, mid) {
    const rows = findPlacements(db, mid);
    return rows.find(p => String(p.status_penempatan || "").toLowerCase() === "aktif") || rows[rows.length - 1] || null;
  }

  function deptMatches(deptName, filterDept) {
    if (!filterDept || filterDept === "Semua") return true;
    return String(deptName || "").trim().toLowerCase() === String(filterDept).trim().toLowerCase();
  }

  // ============================================================================
  // BUILD MONTHLY REPORT DATA
  // ============================================================================
  function buildMonthlyReportData(db, ym, deptFilter) {
    const bounds = getMonthBounds(ym || getSelectedMonth(db));
    const filterDept = deptFilter || "Semua";
    const today = todayIso();

    const divMap = new Map((db.ref_divisi || []).map(d => [d.divisi_id, d]));
    const pbMap = new Map((db.ref_pembimbing || []).map(p => [p.pembimbing_id, p]));
    const pesertaMap = new Map((db.peserta_magang || []).map(p => [p.magang_id, p]));
    const dftByMagang = new Map();
    (db.pendaftaran || []).forEach(d => { if (d.magang_id) dftByMagang.set(d.magang_id, d); });

    const resolveParticipantMeta = (p) => {
      const prd = findLatestPeriode(db, p.magang_id);
      const plms = findPlacements(db, p.magang_id);
      const activePlm = findActivePlacement(db, p.magang_id);
      const divObj = activePlm ? divMap.get(activePlm.divisi_id) : null;
      const pbObj = activePlm ? pbMap.get(activePlm.pembimbing_lapangan_id) : null;
      const dft = dftByMagang.get(p.magang_id);
      const divFromDft = dft ? divMap.get(dft.divisi_id) : null;

      const deptName = (divObj && divObj.nama_divisi) || p.Departemen || (divFromDft && divFromDft.nama_divisi) || "Belum Ditentukan";
      const mentorName = (pbObj && pbObj.nama_lengkap) || p.Pic_Departement || "-";
      const startIso = normISO(prd?.periode_mulai || activePlm?.tanggal_mulai || p["Doh/Mulai"]);
      const endIso = normISO(prd?.periode_selesai || activePlm?.tanggal_selesai || "");
      const statusMagang = prd?.status_magang || (dft?.status_seleksi === "Ditolak" ? "Ditolak" : "Draft");
      const hasMutasi = plms.length > 1 || plms.some(x => String(x.status_penempatan || "").toLowerCase() === "mutasi");

      return {
        peserta: p,
        magang_id: p.magang_id,
        nama: p.nama_lengkap || p.magang_id,
        instansi: p.asal_instansi || "-",
        prodi: p.prodi || "-",
        jenis: p.JenisMagang || "-",
        dept_id: activePlm?.divisi_id || divFromDft?.divisi_id || "",
        departemen: deptName,
        section: p.Section || "",
        mentor: mentorName,
        start: startIso,
        end: endIso,
        status_magang: statusMagang,
        status_seleksi: dft?.status_seleksi || "",
        placements: plms,
        has_mutasi: hasMutasi,
        periode: prd
      };
    };

    const allMeta = (db.peserta_magang || []).map(resolveParticipantMeta);
    const filteredMeta = allMeta.filter(m => deptMatches(m.departemen, filterDept));

    // 1. Jadwal Anak Magang Aktif pada bulan bounds.ym
    const activeInterns = [];
    const masukBaru = [];
    const selesaiBulanIni = [];
    const existingAktif = [];
    const mutasiBulanIni = [];
    const akanMasukBulanDepan = [];

    const nextYm = shiftMonth(bounds.ym, 1);
    const nextBounds = getMonthBounds(nextYm);

    filteredMeta.forEach(m => {
      if (String(m.status_seleksi).toLowerCase() === "ditolak") return;
      if (String(m.status_magang).toLowerCase() === "ditolak") return;

      const overlaps = m.start
        ? overlapsRange(m.start, m.end || bounds.end, bounds.start, bounds.end)
        : String(m.status_magang).toLowerCase() === "aktif";

      const isStartedBeforeMonth = m.start && m.start < bounds.start;
      const isStartingThisMonth = m.start && m.start >= bounds.start && m.start <= bounds.end;
      const isEndingThisMonth = m.end && m.end >= bounds.start && m.end <= bounds.end;
      const isActiveStatus = String(m.status_magang).toLowerCase() === "aktif";

      if (m.has_mutasi && (overlaps || isActiveStatus)) mutasiBulanIni.push(m);

      if (overlaps) {
        let kategori = "Existing";
        if (isStartingThisMonth && isEndingThisMonth) kategori = "Masuk & Selesai";
        else if (isStartingThisMonth) kategori = "Masuk Baru";
        else if (isEndingThisMonth) kategori = "Selesai Bulan Ini";

        const logMonth = (db.logbook || []).filter(l => l.magang_id === m.magang_id && String(l.tanggal || "").startsWith(bounds.ym));
        const jadwalMonth = (db.jadwal_kegiatan || []).filter(j =>
          j.magang_id === m.magang_id && overlapsRange(j.tanggal_mulai, j.tanggal_selesai, bounds.start, bounds.end)
        );
        const sisaHari = m.end ? daysBetween(today, m.end) : null;

        const row = Object.assign({}, m, {
          kategori_bulan: kategori,
          is_existing: isStartedBeforeMonth,
          is_masuk_baru: isStartingThisMonth,
          is_selesai_bulan: isEndingThisMonth,
          sisa_hari: sisaHari,
          agenda_bulan: jadwalMonth,
          log_valid: logMonth.filter(l => l.status_verifikasi === "Disetujui").length,
          log_pending: logMonth.filter(l => l.status_verifikasi === "Pending").length,
          log_revisi: logMonth.filter(l => l.status_verifikasi === "Revisi").length,
          log_total: logMonth.length,
          log_jam: logMonth.reduce((s, l) => s + toNum(l.jam_kerja), 0)
        });

        activeInterns.push(row);
        if (isStartingThisMonth) masukBaru.push(row);
        if (isEndingThisMonth) selesaiBulanIni.push(row);
        if (isStartedBeforeMonth) existingAktif.push(row);
      } else if (m.start && overlapsRange(m.start, m.end || nextBounds.end, nextBounds.start, nextBounds.end) && m.start >= nextBounds.start) {
        akanMasukBulanDepan.push(m);
      }
    });

    activeInterns.sort((a, b) => {
      const s = String(a.departemen).localeCompare(String(b.departemen), "id");
      if (s !== 0) return s;
      return String(b.start || "").localeCompare(String(a.start || ""));
    });

    // 2. Pengajuan Anak Magang (permintaan_magang)
    const permintaanAll = db.permintaan_magang || [];
    const permintaanRows = [];
    permintaanAll.forEach(r => {
      if (!deptMatches(r.departemen, filterDept)) return;
      const inReqDate = normISO(r.tanggal_pengajuan).startsWith(bounds.ym);
      const inTargetMonth = requestCoversMonth(r, bounds.ym);
      const isOpenBacklog = String(r.status_request || "").toLowerCase() === "diajukan"
        && (!normISO(r.tanggal_pengajuan) || normISO(r.tanggal_pengajuan) < bounds.start);

      if (inReqDate || inTargetMonth || isOpenBacklog) {
        permintaanRows.push(Object.assign({}, r, {
          _tag: inReqDate ? "Diajukan Bulan Ini" : (inTargetMonth ? "Kebutuhan Bulan Ini" : "Antrean Terbuka")
        }));
      }
    });
    const permintaanSummary = {
      total: permintaanRows.length,
      diajukan: permintaanRows.filter(r => String(r.status_request || "").toLowerCase() === "diajukan").length,
      disetujui: permintaanRows.filter(r => String(r.status_request || "").toLowerCase().includes("disetujui")).length,
      ditolak: permintaanRows.filter(r => String(r.status_request || "").toLowerCase() === "ditolak").length,
      total_orang: permintaanRows.reduce((s, r) => s + (parseInt(r.jumlah_dibutuhkan, 10) || 1), 0)
    };

    // 3. Departemen Magang Aktif (grouping)
    const deptGroupMap = new Map();
    (db.ref_divisi || []).forEach(d => {
      if (!deptMatches(d.nama_divisi, filterDept)) return;
      deptGroupMap.set(d.nama_divisi, {
        divisi_id: d.divisi_id,
        nama_divisi: d.nama_divisi,
        unit_kerja: d.unit_kerja || "-",
        lokasi: d.lokasi || "-",
        kuota_maks: Number(d.kuota_maks || 0),
        kuota_terpakai: Number(d.kuota_terpakai || 0),
        status_buka: d.status_buka || "Buka",
        peserta: [],
        mentors: new Set(),
        permintaan_count: 0,
        permintaan_orang: 0
      });
    });

    activeInterns.forEach(item => {
      const key = item.departemen || "Belum Ditentukan";
      if (!deptGroupMap.has(key)) {
        deptGroupMap.set(key, {
          divisi_id: item.dept_id || "-",
          nama_divisi: key,
          unit_kerja: "-",
          lokasi: "-",
          kuota_maks: 0,
          kuota_terpakai: 0,
          status_buka: "-",
          peserta: [],
          mentors: new Set(),
          permintaan_count: 0,
          permintaan_orang: 0
        });
      }
      const g = deptGroupMap.get(key);
      g.peserta.push(item);
      if (item.mentor && item.mentor !== "-") g.mentors.add(item.mentor);
    });

    permintaanRows.forEach(r => {
      const key = r.departemen || "Belum Ditentukan";
      if (!deptGroupMap.has(key)) return;
      const g = deptGroupMap.get(key);
      g.permintaan_count += 1;
      g.permintaan_orang += (parseInt(r.jumlah_dibutuhkan, 10) || 1);
    });

    const activeDepartments = [...deptGroupMap.values()]
      .map(g => Object.assign({}, g, { mentor_list: [...g.mentors] }))
      .sort((a, b) => (b.peserta.length - a.peserta.length) || a.nama_divisi.localeCompare(b.nama_divisi, "id"));

    const totalDeptAktif = activeDepartments.filter(d => d.peserta.length > 0).length;

    // 4. Proses Approval Seleksi (pendaftaran)
    const seleksiRows = [];
    (db.pendaftaran || []).forEach(d => {
      const p = pesertaMap.get(d.magang_id);
      const divObj = divMap.get(d.divisi_id);
      const deptName = (divObj && divObj.nama_divisi) || (p && p.Departemen) || "Belum Ditentukan";
      if (!deptMatches(deptName, filterDept)) return;

      const tgl = normISO(d.tanggal_daftar);
      const inMonth = tgl.startsWith(bounds.ym);
      const isPending = ["draft", "menunggu", "wawancara"].includes(String(d.status_seleksi || "").toLowerCase());
      const isBacklog = isPending && (!tgl || tgl < bounds.start);

      if (inMonth || isBacklog) {
        seleksiRows.push(Object.assign({}, d, {
          nama_peserta: (p && p.nama_lengkap) || d.magang_id || "-",
          instansi: (p && p.asal_instansi) || "-",
          prodi: (p && p.prodi) || "-",
          departemen: deptName,
          berkas_count: [d.link_cv, d.link_proposal, d.link_surat_kampus].filter(Boolean).length,
          _tag: inMonth ? "Bulan Ini" : "Antrean Lama"
        }));
      }
    });
    const seleksiSummary = {
      total: seleksiRows.length,
      Draft: seleksiRows.filter(x => x.status_seleksi === "Draft").length,
      Menunggu: seleksiRows.filter(x => x.status_seleksi === "Menunggu").length,
      Wawancara: seleksiRows.filter(x => x.status_seleksi === "Wawancara").length,
      Diterima: seleksiRows.filter(x => x.status_seleksi === "Diterima").length,
      Ditolak: seleksiRows.filter(x => x.status_seleksi === "Ditolak").length
    };

    // 5. Approval & Pembayaran Uang Saku (8 Tahap Pani Payment) — Admin only
    const uangSakuRows = [];
    (db.uangSaku || []).forEach(u => {
      const meta = allMeta.find(m => m.magang_id === u.magang_id);
      const deptName = (meta && meta.departemen) || u.departemen_bayar || "Belum Ditentukan";
      if (!deptMatches(deptName, filterDept)) return;

      const periodMatch = String(u.periode_bulan || "").startsWith(bounds.ym);
      const submitMatch = normISO(u.submit_hr_date).startsWith(bounds.ym);
      const payMatch = normISO(u.tanggal_bayar).startsWith(bounds.ym);
      if (periodMatch || (!u.periode_bulan && (submitMatch || payMatch))) {
        const stage = getProgressStage(u);
        uangSakuRows.push(Object.assign({}, u, {
          nama_peserta: (meta && meta.nama) || u.magang_id || "-",
          departemen: deptName,
          stage,
          total_num: toNum(u.total_bayar)
        }));
      }
    });
    const stageBreakdown = PAYMENT_STAGES.map(st => {
      const matched = uangSakuRows.filter(u => u.stage === st);
      return {
        stage: st,
        count: matched.length,
        total: matched.reduce((s, x) => s + x.total_num, 0)
      };
    });
    const uangSakuSummary = {
      total_count: uangSakuRows.length,
      total_nominal: uangSakuRows.reduce((s, x) => s + x.total_num, 0),
      transfer_count: uangSakuRows.filter(x => x.stage === "Transfer").length,
      transfer_nominal: uangSakuRows.filter(x => x.stage === "Transfer").reduce((s, x) => s + x.total_num, 0),
      proses_count: uangSakuRows.filter(x => x.stage !== "Transfer" && x.stage !== "Revised").length,
      proses_nominal: uangSakuRows.filter(x => x.stage !== "Transfer" && x.stage !== "Revised").reduce((s, x) => s + x.total_num, 0),
      revised_count: uangSakuRows.filter(x => x.stage === "Revised").length,
      revised_nominal: uangSakuRows.filter(x => x.stage === "Revised").reduce((s, x) => s + x.total_num, 0)
    };

    // 6. Logbook, Surat Menyurat, Penilaian & Jadwal Kegiatan bulan ini
    const logbookRows = (db.logbook || []).filter(l => {
      if (!String(l.tanggal || "").startsWith(bounds.ym)) return false;
      const meta = allMeta.find(m => m.magang_id === l.magang_id);
      return deptMatches(meta ? meta.departemen : "", filterDept);
    });
    const logbookSummary = {
      total: logbookRows.length,
      disetujui: logbookRows.filter(l => l.status_verifikasi === "Disetujui").length,
      pending: logbookRows.filter(l => l.status_verifikasi === "Pending").length,
      revisi: logbookRows.filter(l => l.status_verifikasi === "Revisi").length,
      total_jam: Math.round(logbookRows.reduce((s, l) => s + toNum(l.jam_kerja), 0) * 10) / 10
    };

    const suratRows = (db.surat_menyurat || []).filter(s => {
      const tgl = normISO(s.tanggal_request);
      const terbit = normISO(s.diunduh_at);
      const inMonth = tgl.startsWith(bounds.ym) || terbit.startsWith(bounds.ym);
      const isPending = ["draft", "diproses"].includes(String(s.status_surat || "").toLowerCase());
      if (!inMonth && !isPending) return false;
      const meta = allMeta.find(m => m.magang_id === s.magang_id);
      return deptMatches(meta ? meta.departemen : "", filterDept);
    }).map(s => {
      const p = pesertaMap.get(s.magang_id);
      return Object.assign({}, s, { nama_peserta: (p && p.nama_lengkap) || s.magang_id || "-" });
    });

    const jadwalRows = (db.jadwal_kegiatan || []).filter(j => {
      if (!overlapsRange(j.tanggal_mulai, j.tanggal_selesai, bounds.start, bounds.end)) return false;
      const meta = allMeta.find(m => m.magang_id === j.magang_id);
      return deptMatches(meta ? meta.departemen : "", filterDept);
    }).map(j => {
      const p = pesertaMap.get(j.magang_id);
      const pb = pbMap.get(j.pic);
      return Object.assign({}, j, {
        nama_peserta: (p && p.nama_lengkap) || j.magang_id || "-",
        pic_nama: (pb && pb.nama_lengkap) || j.pic || "-"
      });
    }).sort((a, b) => String(a.tanggal_mulai || "").localeCompare(String(b.tanggal_mulai || "")));

    const penilaianRows = (db.penilaian || []).filter(n => {
      const meta = allMeta.find(m => m.magang_id === n.magang_id);
      if (!meta || !deptMatches(meta.departemen, filterDept)) return false;
      const isInActive = activeInterns.some(a => a.magang_id === n.magang_id);
      const tglNilai = normISO(n.tanggal_penilaian || "");
      return isInActive || tglNilai.startsWith(bounds.ym);
    }).map(n => {
      const p = pesertaMap.get(n.magang_id);
      return Object.assign({}, n, { nama_peserta: (p && p.nama_lengkap) || n.magang_id || "-" });
    });

    return {
      bounds,
      monthLabel: fmtMonthLabel(bounds.ym),
      deptFilter: filterDept,
      generatedAt: today,
      activeDepartments,
      totalDeptAktif,
      activeInterns,
      existingAktif,
      masukBaru,
      selesaiBulanIni,
      mutasiBulanIni,
      akanMasukBulanDepan,
      seleksiRows,
      seleksiSummary,
      permintaanRows,
      permintaanSummary,
      uangSakuRows,
      stageBreakdown,
      uangSakuSummary,
      logbookRows,
      logbookSummary,
      suratRows,
      jadwalRows,
      penilaianRows
    };
  }

  // ============================================================================
  // DASHBOARD HTML RENDERING (SEDERHANA, FLAT CORPORATE, RESPONSIF)
  // ============================================================================
  function renderSisaHariLabel(item) {
    if (!item.end) return "-";
    if (String(item.status_magang).toLowerCase() === "selesai") return "Selesai";
    if (item.sisa_hari === null) return "-";
    if (item.sisa_hari < 0) return `Lewat ${Math.abs(item.sisa_hari)} hr`;
    if (item.sisa_hari === 0) return "Hari ini";
    return `${item.sisa_hari} hari`;
  }

  function statusTextClass(status) {
    const l = String(status || "").toLowerCase();
    if (["aktif", "diterima", "disetujui", "disetujui hr", "transfer", "terbit", "selesai", "buka"].includes(l)) return "text-emerald-800 font-semibold";
    if (["ditolak", "revised", "revisi", "penuh"].includes(l)) return "text-red-700 font-semibold";
    if (["menunggu", "wawancara", "diajukan", "pending", "diproses", "waiting for payment", "terjadwal"].includes(l)) return "text-amber-800 font-semibold";
    return "text-slate-600";
  }

  function renderDashboardSections(db) {
    const ym = getSelectedMonth(db);
    const deptOpts = getDeptOptions(db);
    const r = buildMonthlyReportData(db, ym, state.dept);
    const show = (id) => state.subTab === "all" || state.subTab === id;

    return `
      <!-- BAR KONTROL JADWAL & LAPORAN BULANAN -->
      <section id="admin-laporan-section" class="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div class="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 class="font-headline text-sm sm:text-base font-bold text-ink">Jadwal Aktif &amp; Laporan Bulanan HR</h2>
            <p class="text-[11px] text-ink-subtle">${escHtml(r.monthLabel)}${r.deptFilter !== "Semua" ? " • " + escHtml(r.deptFilter) : " • Semua Departemen"}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex items-center border border-slate-300 bg-white rounded-md overflow-hidden">
              <button type="button" onclick="AdminLaporan.shiftMonth(-1)" class="px-2 py-1.5 hover:bg-slate-100 text-slate-700 text-xs cursor-pointer" title="Bulan sebelumnya">&#9664;</button>
              <input type="month" value="${escHtml(ym)}" onchange="AdminLaporan.setMonth(this.value)" class="px-2 py-1 text-xs font-semibold text-ink border-x border-slate-200 bg-white outline-none" />
              <button type="button" onclick="AdminLaporan.shiftMonth(1)" class="px-2 py-1.5 hover:bg-slate-100 text-slate-700 text-xs cursor-pointer" title="Bulan berikutnya">&#9654;</button>
            </div>
            <button type="button" onclick="AdminLaporan.resetCurrentMonth()" class="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">Bulan Ini</button>
            <select onchange="AdminLaporan.setDept(this.value)" class="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-ink max-w-[200px]">
              <option value="Semua" ${state.dept === "Semua" ? "selected" : ""}>Semua Departemen</option>
              ${deptOpts.map(d => `<option value="${escHtml(d)}" ${state.dept === d ? "selected" : ""}>${escHtml(d)}</option>`).join("")}
            </select>
            <button type="button" onclick="AdminLaporan.exportMonthlyReportCSV()" class="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-ink inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[15px]">download</span> CSV
            </button>
            <button type="button" onclick="AdminLaporan.openMonthlyReportPDF()" class="px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
              <span class="material-symbols-outlined text-[15px]">print</span> Cetak PDF
            </button>
          </div>
        </div>

        <!-- STRIP RINGKASAN BULANAN (FLAT) -->
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-white">
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Dept. Aktif</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.totalDeptAktif}</p>
          </div>
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Existing Aktif</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.existingAktif.length}</p>
          </div>
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Masuk / Selesai</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.masukBaru.length} / ${r.selesaiBulanIni.length}</p>
          </div>
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Approval Seleksi</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.seleksiSummary.total}</p>
            <p class="text-[10px] text-slate-500">${r.seleksiSummary.Draft + r.seleksiSummary.Menunggu + r.seleksiSummary.Wawancara} proses</p>
          </div>
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Pengajuan User</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.permintaanSummary.total}</p>
            <p class="text-[10px] text-slate-500">${r.permintaanSummary.total_orang} kebutuhan</p>
          </div>
          <div class="px-3.5 py-2.5">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Logbook Valid</p>
            <p class="text-lg font-bold text-ink tabular-nums">${r.logbookSummary.disetujui}/${r.logbookSummary.total}</p>
            <p class="text-[10px] text-slate-500">${r.logbookSummary.total_jam} jam</p>
          </div>
          <div class="px-3.5 py-2.5 col-span-2 sm:col-span-2 lg:col-span-1">
            <p class="text-[10px] uppercase tracking-wide text-slate-500 font-semibold">Uang Saku Transfer</p>
            <p class="text-sm font-bold text-ink tabular-nums leading-6">${fmtRp(r.uangSakuSummary.transfer_nominal)}</p>
            <p class="text-[10px] text-slate-500">${r.uangSakuSummary.proses_count} dalam approval</p>
          </div>
        </div>

        <!-- 1. DEPARTEMEN MAGANG AKTIF -->
        <div class="p-4 space-y-5">
          <div>
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-xs font-bold uppercase tracking-wide text-slate-700">A. Departemen Magang Aktif (${r.totalDeptAktif} dari ${r.activeDepartments.length})</h3>
              <button type="button" onclick="openDivisionModal(null)" class="text-[11px] font-semibold text-slate-700 hover:underline cursor-pointer">+ Tambah Divisi</button>
            </div>
            <div class="overflow-x-auto border border-slate-200 rounded-md">
              <table class="w-full text-xs text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th class="px-3 py-2 font-semibold">Departemen</th>
                    <th class="px-3 py-2 font-semibold text-center">Aktif (${escHtml(r.monthLabel)})</th>
                    <th class="px-3 py-2 font-semibold">Peserta</th>
                    <th class="px-3 py-2 font-semibold">Mentor Pembimbing</th>
                    <th class="px-3 py-2 font-semibold text-center">Kuota</th>
                    <th class="px-3 py-2 font-semibold text-center">Pengajuan User</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  ${r.activeDepartments.length ? r.activeDepartments.map(d => `
                    <tr class="hover:bg-slate-50/70">
                      <td class="px-3 py-2 align-top">
                        <div class="font-semibold text-ink">${escHtml(d.nama_divisi)}</div>
                        <div class="text-[11px] text-slate-500">${escHtml(d.unit_kerja)}${d.lokasi && d.lokasi !== "-" ? " • " + escHtml(d.lokasi) : ""}</div>
                      </td>
                      <td class="px-3 py-2 align-top text-center font-bold tabular-nums text-ink">${d.peserta.length}</td>
                      <td class="px-3 py-2 align-top text-slate-700">${d.peserta.length ? d.peserta.map(x => escHtml(x.nama)).join(", ") : "<span class='text-slate-400'>Tidak ada</span>"}</td>
                      <td class="px-3 py-2 align-top text-slate-700">${d.mentor_list.length ? escHtml(d.mentor_list.join(", ")) : "-"}</td>
                      <td class="px-3 py-2 align-top text-center tabular-nums whitespace-nowrap">
                        ${d.kuota_maks ? `${d.kuota_terpakai}/${d.kuota_maks} <span class="${statusTextClass(d.status_buka)}">(${escHtml(d.status_buka)})</span>` : "-"}
                      </td>
                      <td class="px-3 py-2 align-top text-center tabular-nums">${d.permintaan_count ? `${d.permintaan_count} (${d.permintaan_orang} org)` : "-"}</td>
                    </tr>
                  `).join("") : `<tr><td colspan="6" class="px-3 py-4 text-center text-slate-500">Belum ada data departemen.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>

          <!-- 2. JADWAL ANAK MAGANG AKTIF -->
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 class="text-xs font-bold uppercase tracking-wide text-slate-700">B. Jadwal Anak Magang Aktif — ${escHtml(r.monthLabel)} (${r.activeInterns.length})</h3>
              <button type="button" onclick="goAdminTab('monitoring')" class="text-[11px] font-semibold text-slate-700 hover:underline cursor-pointer">Kelola di Monitoring &amp; Mutasi</button>
            </div>

            <!-- Desktop Table -->
            <div class="hidden md:block overflow-x-auto border border-slate-200 rounded-md">
              <table class="w-full text-xs text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th class="px-3 py-2 font-semibold">Peserta</th>
                    <th class="px-3 py-2 font-semibold">Departemen &amp; Mentor</th>
                    <th class="px-3 py-2 font-semibold">Periode Magang</th>
                    <th class="px-3 py-2 font-semibold">Sisa Hari</th>
                    <th class="px-3 py-2 font-semibold">Agenda Bulan Ini</th>
                    <th class="px-3 py-2 font-semibold">Logbook Bulan Ini</th>
                    <th class="px-3 py-2 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-200">
                  ${r.activeInterns.length ? r.activeInterns.map(item => `
                    <tr class="hover:bg-slate-50/70">
                      <td class="px-3 py-2 align-top">
                        <div class="font-semibold text-ink">${escHtml(item.nama)}</div>
                        <div class="text-[11px] text-slate-500">${escHtml(item.magang_id)} • ${escHtml(item.instansi)}</div>
                      </td>
                      <td class="px-3 py-2 align-top">
                        <div class="font-medium text-ink">${escHtml(item.departemen)}</div>
                        <div class="text-[11px] text-slate-500">${escHtml(item.mentor)}</div>
                      </td>
                      <td class="px-3 py-2 align-top whitespace-nowrap">
                        <div class="tabular-nums text-ink">${fmtDateShort(item.start)} – ${fmtDateShort(item.end)}</div>
                        <div class="text-[11px] text-slate-500">${escHtml(item.kategori_bulan)}${item.has_mutasi ? " • Mutasi" : ""}</div>
                      </td>
                      <td class="px-3 py-2 align-top tabular-nums whitespace-nowrap text-slate-700">${escHtml(renderSisaHariLabel(item))}</td>
                      <td class="px-3 py-2 align-top text-slate-700">
                        ${item.agenda_bulan.length ? item.agenda_bulan.map(j => `<div>${fmtDateShort(j.tanggal_mulai)}: ${escHtml(j.nama_kegiatan)} <span class="text-slate-500">(${escHtml(j.status)})</span></div>`).join("") : "<span class='text-slate-400'>-</span>"}
                      </td>
                      <td class="px-3 py-2 align-top tabular-nums whitespace-nowrap text-slate-700">
                        ${item.log_total ? `${item.log_valid} Valid / ${item.log_pending} Pending / ${item.log_revisi} Revisi` : "<span class='text-slate-400'>Belum ada</span>"}
                      </td>
                      <td class="px-3 py-2 align-top text-right whitespace-nowrap">
                        <span class="${statusTextClass(item.status_magang)}">${escHtml(item.status_magang)}</span>
                      </td>
                    </tr>
                  `).join("") : `<tr><td colspan="7" class="px-3 py-4 text-center text-slate-500">Tidak ada peserta aktif pada bulan ${escHtml(r.monthLabel)}.</td></tr>`}
                </tbody>
              </table>
            </div>

            <!-- Mobile Stacked List -->
            <div class="md:hidden border border-slate-200 rounded-md divide-y divide-slate-200">
              ${r.activeInterns.length ? r.activeInterns.map(item => `
                <div class="p-3 text-xs space-y-1">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <div class="font-semibold text-ink">${escHtml(item.nama)}</div>
                      <div class="text-[11px] text-slate-500">${escHtml(item.magang_id)} • ${escHtml(item.departemen)}</div>
                    </div>
                    <span class="${statusTextClass(item.status_magang)}">${escHtml(item.status_magang)}</span>
                  </div>
                  <div class="text-[11px] text-slate-700">Periode: ${fmtDateShort(item.start)} – ${fmtDateShort(item.end)} (${escHtml(renderSisaHariLabel(item))})</div>
                  <div class="text-[11px] text-slate-600">Mentor: ${escHtml(item.mentor)} • ${escHtml(item.kategori_bulan)}</div>
                  <div class="text-[11px] text-slate-600">Logbook: ${item.log_valid} Valid / ${item.log_pending} Pending / ${item.log_revisi} Revisi</div>
                  ${item.agenda_bulan.length ? `<div class="text-[11px] text-slate-700 pt-0.5">Agenda: ${item.agenda_bulan.map(j => `${fmtDateShort(j.tanggal_mulai)} ${escHtml(j.nama_kegiatan)}`).join("; ")}</div>` : ""}
                </div>
              `).join("") : `<div class="p-4 text-center text-xs text-slate-500">Tidak ada peserta aktif pada bulan ${escHtml(r.monthLabel)}.</div>`}
            </div>

            ${r.akanMasukBulanDepan.length ? `
              <p class="mt-2 text-[11px] text-slate-600">
                Terjadwal masuk bulan berikutnya (${escHtml(fmtMonthLabel(shiftMonth(ym, 1)))}): <b>${r.akanMasukBulanDepan.map(x => `${escHtml(x.nama)} (${fmtDateShort(x.start)})`).join(", ")}</b>.
              </p>
            ` : ""}
          </div>

          <!-- 3. SUB-TAB NAVIGASI LAPORAN BULANAN -->
          <div class="pt-2">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 mb-3">
              <h3 class="text-xs font-bold uppercase tracking-wide text-slate-700 pb-2">C. Rincian Laporan Bulanan — ${escHtml(r.monthLabel)}</h3>
              <div class="flex flex-wrap gap-1 -mb-px">
                ${REPORT_TABS.map(t => `
                  <button type="button" onclick="AdminLaporan.setSubTab('${t.id}')" class="px-2.5 py-1.5 text-[11px] font-semibold border-b-2 cursor-pointer whitespace-nowrap ${state.subTab === t.id ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}">
                    ${escHtml(t.label)}
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="space-y-4">
              ${show("existing") ? renderExistingSection(r) : ""}
              ${show("seleksi") ? renderSeleksiSection(r) : ""}
              ${show("permintaan") ? renderPermintaanSection(r) : ""}
              ${show("uangsaku") ? renderUangSakuSection(r) : ""}
              ${show("aktivitas") ? renderAktivitasSection(r) : ""}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderExistingSection(r) {
    return `
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h4 class="text-xs font-bold text-ink">1. Anak Magang Existing, Masuk Baru, Selesai &amp; Mutasi</h4>
          <span class="text-[11px] text-slate-600 tabular-nums">Existing: <b>${r.existingAktif.length}</b> • Masuk Baru: <b>${r.masukBaru.length}</b> • Selesai: <b>${r.selesaiBulanIni.length}</b> • Mutasi: <b>${r.mutasiBulanIni.length}</b></span>
        </div>
        <div class="overflow-x-auto border border-slate-200 rounded-md">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
              <tr>
                <th class="px-3 py-2 font-semibold">ID &amp; Nama</th>
                <th class="px-3 py-2 font-semibold">Kategori</th>
                <th class="px-3 py-2 font-semibold">Departemen &amp; Section</th>
                <th class="px-3 py-2 font-semibold">Jenis Magang</th>
                <th class="px-3 py-2 font-semibold">Periode</th>
                <th class="px-3 py-2 font-semibold">Catatan Mutasi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${r.activeInterns.length ? r.activeInterns.map(x => `
                <tr>
                  <td class="px-3 py-2"><span class="font-semibold text-ink">${escHtml(x.nama)}</span> <span class="text-slate-500">(${escHtml(x.magang_id)})</span></td>
                  <td class="px-3 py-2 whitespace-nowrap">${escHtml(x.kategori_bulan)}</td>
                  <td class="px-3 py-2">${escHtml(x.departemen)}${x.section ? " / " + escHtml(x.section) : ""}</td>
                  <td class="px-3 py-2">${escHtml(x.jenis)}</td>
                  <td class="px-3 py-2 whitespace-nowrap tabular-nums">${fmtDateShort(x.start)} – ${fmtDateShort(x.end)}</td>
                  <td class="px-3 py-2 text-slate-600">${x.has_mutasi ? `${x.placements.length} riwayat penempatan` : "-"}</td>
                </tr>
              `).join("") : `<tr><td colspan="6" class="px-3 py-3 text-center text-slate-500">Tidak ada peserta pada periode ini.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderSeleksiSection(r) {
    const s = r.seleksiSummary;
    return `
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h4 class="text-xs font-bold text-ink">2. Proses Approval Seleksi Pendaftar</h4>
          <span class="text-[11px] text-slate-600 tabular-nums">Draft: <b>${s.Draft}</b> • Menunggu: <b>${s.Menunggu}</b> • Wawancara: <b>${s.Wawancara}</b> • Diterima: <b>${s.Diterima}</b> • Ditolak: <b>${s.Ditolak}</b></span>
        </div>
        <div class="overflow-x-auto border border-slate-200 rounded-md">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
              <tr>
                <th class="px-3 py-2 font-semibold">ID &amp; Tanggal</th>
                <th class="px-3 py-2 font-semibold">Nama &amp; Instansi</th>
                <th class="px-3 py-2 font-semibold">Departemen Tujuan</th>
                <th class="px-3 py-2 font-semibold text-center">Berkas</th>
                <th class="px-3 py-2 font-semibold">Status Seleksi</th>
                <th class="px-3 py-2 font-semibold">Catatan HR</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${r.seleksiRows.length ? r.seleksiRows.map(d => `
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="font-semibold text-ink">${escHtml(d.daftar_id)}</span><div class="text-[11px] text-slate-500">${fmtDateShort(d.tanggal_daftar)} (${escHtml(d._tag)})</div></td>
                  <td class="px-3 py-2"><span class="font-semibold text-ink">${escHtml(d.nama_peserta)}</span><div class="text-[11px] text-slate-500">${escHtml(d.instansi)} — ${escHtml(d.prodi)}</div></td>
                  <td class="px-3 py-2">${escHtml(d.departemen)}</td>
                  <td class="px-3 py-2 text-center tabular-nums">${d.berkas_count}/3</td>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="${statusTextClass(d.status_seleksi)}">${escHtml(d.status_seleksi)}</span></td>
                  <td class="px-3 py-2 text-slate-600">${escHtml(d.catatan_admin || "-")}</td>
                </tr>
              `).join("") : `<tr><td colspan="6" class="px-3 py-3 text-center text-slate-500">Tidak ada pendaftaran atau antrean terbuka pada bulan ${escHtml(r.monthLabel)}.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderPermintaanSection(r) {
    const p = r.permintaanSummary;
    return `
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h4 class="text-xs font-bold text-ink">3. Pengajuan Anak Magang dari User / Mentor</h4>
          <span class="text-[11px] text-slate-600 tabular-nums">Total: <b>${p.total}</b> (${p.total_orang} orang) • Diajukan: <b>${p.diajukan}</b> • Disetujui: <b>${p.disetujui}</b> • Ditolak: <b>${p.ditolak}</b></span>
        </div>
        <div class="overflow-x-auto border border-slate-200 rounded-md">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
              <tr>
                <th class="px-3 py-2 font-semibold">No. Pengajuan</th>
                <th class="px-3 py-2 font-semibold">Pemohon &amp; Dept.</th>
                <th class="px-3 py-2 font-semibold">Jurusan / Pendidikan</th>
                <th class="px-3 py-2 font-semibold text-center">Jml</th>
                <th class="px-3 py-2 font-semibold">Periode Dibutuhkan</th>
                <th class="px-3 py-2 font-semibold">Status</th>
                <th class="px-3 py-2 font-semibold">Catatan HR</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${r.permintaanRows.length ? r.permintaanRows.map(req => `
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="font-semibold text-ink">${escHtml(req.request_id)}</span><div class="text-[11px] text-slate-500">${fmtDateShort(req.tanggal_pengajuan)} • ${escHtml(req._tag)}</div></td>
                  <td class="px-3 py-2"><span class="font-semibold text-ink">${escHtml(req.nama_pemohon || "-")}</span><div class="text-[11px] text-slate-500">${escHtml(req.departemen || "-")}</div></td>
                  <td class="px-3 py-2">${escHtml(req.jurusan || "-")}${req.pendidikan ? " (" + escHtml(req.pendidikan) + ")" : ""}</td>
                  <td class="px-3 py-2 text-center tabular-nums">${parseInt(req.jumlah_dibutuhkan, 10) || 1}</td>
                  <td class="px-3 py-2">${escHtml(req.periode_bulan_list || "-")}</td>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="${statusTextClass(req.status_request)}">${escHtml(req.status_request || "Diajukan")}</span></td>
                  <td class="px-3 py-2 text-slate-600">${escHtml(req.catatan_hr || "-")}</td>
                </tr>
              `).join("") : `<tr><td colspan="7" class="px-3 py-3 text-center text-slate-500">Tidak ada pengajuan anak magang pada bulan ${escHtml(r.monthLabel)}.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderUangSakuSection(r) {
    const u = r.uangSakuSummary;
    return `
      <div>
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h4 class="text-xs font-bold text-ink">4. Proses Approval &amp; Pembayaran Uang Saku (8 Tahap)</h4>
          <span class="text-[11px] text-slate-600 tabular-nums">Total: <b>${fmtRp(u.total_nominal)}</b> (${u.total_count}) • Transfer: <b>${fmtRp(u.transfer_nominal)}</b> • Proses: <b>${fmtRp(u.proses_nominal)}</b></span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border border-slate-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-slate-200 mb-2 bg-slate-50/50">
          ${r.stageBreakdown.map(st => `
            <div class="px-2.5 py-2">
              <div class="text-[10px] text-slate-600 leading-tight min-h-[26px]">${escHtml(st.stage)}</div>
              <div class="text-sm font-bold text-ink tabular-nums">${st.count}</div>
              <div class="text-[10px] text-slate-500 tabular-nums truncate">${fmtRp(st.total)}</div>
            </div>
          `).join("")}
        </div>

        <div class="overflow-x-auto border border-slate-200 rounded-md">
          <table class="w-full text-xs text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
              <tr>
                <th class="px-3 py-2 font-semibold">No. Pani Payment / ID</th>
                <th class="px-3 py-2 font-semibold">Peserta &amp; Dept.</th>
                <th class="px-3 py-2 font-semibold">Company / Kategori</th>
                <th class="px-3 py-2 font-semibold">Tahap Approval</th>
                <th class="px-3 py-2 font-semibold text-right">Nominal</th>
                <th class="px-3 py-2 font-semibold">Tgl Submit / Bayar</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${r.uangSakuRows.length ? r.uangSakuRows.map(x => `
                <tr>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="font-semibold text-ink">${escHtml(x.nomor_pani_payment || x.pencairan_id)}</span><div class="text-[11px] text-slate-500">${escHtml(x.pencairan_id)}</div></td>
                  <td class="px-3 py-2"><span class="font-semibold text-ink">${escHtml(x.nama_peserta)}</span><div class="text-[11px] text-slate-500">${escHtml(x.departemen)}</div></td>
                  <td class="px-3 py-2 whitespace-nowrap">${escHtml(x.company || "-")} / ${escHtml(x.kategori_bayar || "Uang Saku")}</td>
                  <td class="px-3 py-2 whitespace-nowrap"><span class="${statusTextClass(x.stage)}">${escHtml(x.stage)}</span></td>
                  <td class="px-3 py-2 text-right tabular-nums font-semibold text-ink">${fmtRp(x.total_num)}</td>
                  <td class="px-3 py-2 whitespace-nowrap text-slate-600">${fmtDateShort(x.submit_hr_date)} / ${fmtDateShort(x.tanggal_bayar)}</td>
                </tr>
              `).join("") : `<tr><td colspan="6" class="px-3 py-3 text-center text-slate-500">Tidak ada transaksi uang saku pada periode ${escHtml(r.monthLabel)}.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAktivitasSection(r) {
    const l = r.logbookSummary;
    return `
      <div class="space-y-4">
        <div>
          <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h4 class="text-xs font-bold text-ink">5. Rekap Logbook &amp; Surat Menyurat</h4>
            <span class="text-[11px] text-slate-600 tabular-nums">Logbook: <b>${l.disetujui}</b> Disetujui • <b>${l.pending}</b> Pending • <b>${l.revisi}</b> Revisi (${l.total_jam} jam)</span>
          </div>
          <div class="overflow-x-auto border border-slate-200 rounded-md">
            <table class="w-full text-xs text-left">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
                <tr>
                  <th class="px-3 py-2 font-semibold">No. Surat / ID</th>
                  <th class="px-3 py-2 font-semibold">Peserta</th>
                  <th class="px-3 py-2 font-semibold">Jenis Surat</th>
                  <th class="px-3 py-2 font-semibold">Tanggal</th>
                  <th class="px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                ${r.suratRows.length ? r.suratRows.map(s => `
                  <tr>
                    <td class="px-3 py-2 whitespace-nowrap"><span class="font-semibold text-ink">${escHtml(s.nomor_surat || s.surat_id)}</span><div class="text-[11px] text-slate-500">${escHtml(s.surat_id)}</div></td>
                    <td class="px-3 py-2">${escHtml(s.nama_peserta)}</td>
                    <td class="px-3 py-2">${escHtml(s.jenis_surat || "-")}</td>
                    <td class="px-3 py-2 whitespace-nowrap tabular-nums">${fmtDateShort(s.tanggal_request)}</td>
                    <td class="px-3 py-2 whitespace-nowrap"><span class="${statusTextClass(s.status_surat)}">${escHtml(s.status_surat || "-")}</span></td>
                  </tr>
                `).join("") : `<tr><td colspan="5" class="px-3 py-3 text-center text-slate-500">Tidak ada surat terbit atau pending pada bulan ${escHtml(r.monthLabel)}.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h4 class="text-xs font-bold text-ink mb-1.5">6. Agenda Kegiatan &amp; Penilaian Terkait (${r.jadwalRows.length} Agenda, ${r.penilaianRows.length} Penilaian)</h4>
          <div class="overflow-x-auto border border-slate-200 rounded-md">
            <table class="w-full text-xs text-left">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-[10px] uppercase">
                <tr>
                  <th class="px-3 py-2 font-semibold">Tanggal</th>
                  <th class="px-3 py-2 font-semibold">Agenda Kegiatan</th>
                  <th class="px-3 py-2 font-semibold">Peserta</th>
                  <th class="px-3 py-2 font-semibold">PIC / Lokasi</th>
                  <th class="px-3 py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                ${r.jadwalRows.length ? r.jadwalRows.map(j => `
                  <tr>
                    <td class="px-3 py-2 whitespace-nowrap tabular-nums">${fmtDateShort(j.tanggal_mulai)}${j.tanggal_selesai && j.tanggal_selesai !== j.tanggal_mulai ? " – " + fmtDateShort(j.tanggal_selesai) : ""}</td>
                    <td class="px-3 py-2"><span class="font-semibold text-ink">${escHtml(j.nama_kegiatan)}</span> <span class="text-slate-500">(${escHtml(j.kategori || "-")})</span></td>
                    <td class="px-3 py-2">${escHtml(j.nama_peserta)}</td>
                    <td class="px-3 py-2 text-slate-600">${escHtml(j.pic_nama)}${j.lokasi_link ? " • " + escHtml(j.lokasi_link) : ""}</td>
                    <td class="px-3 py-2 whitespace-nowrap"><span class="${statusTextClass(j.status)}">${escHtml(j.status)}</span></td>
                  </tr>
                `).join("") : `<tr><td colspan="5" class="px-3 py-3 text-center text-slate-500">Tidak ada agenda kegiatan pada bulan ${escHtml(r.monthLabel)}.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // PDF GENERATOR (A4 LANDSCAPE, FLAT CORPORATE, ZERO EMOJI, ZERO ROUNDED CARDS)
  // ============================================================================
  function buildMonthlyReportPdfHtml(db, ym, deptFilter) {
    const r = buildMonthlyReportData(db, ym, deptFilter);
    const logoUrl = (typeof window !== "undefined" && window.location && window.location.href)
      ? new URL("./assets/Logo-MGR-Long-default.png", window.location.href).href
      : "./assets/Logo-MGR-Long-default.png";

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Bulanan Magang — ${escHtml(r.monthLabel)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #111827;
      margin: 0;
      padding: 0;
      font-size: 9pt;
      line-height: 1.35;
      background: #ffffff;
    }
    .toolbar {
      background: #111827;
      color: #ffffff;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }
    .toolbar button {
      background: #903f00;
      color: #fff;
      border: 0;
      padding: 6px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .toolbar button.sec { background: #374151; margin-left: 6px; }
    .page { padding: 14px 18px; }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #111827;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    .header img { height: 28px; display: block; margin-bottom: 4px; }
    .header-sub { font-size: 8pt; color: #4b5563; }
    .header-right { text-align: right; }
    .doc-title { font-size: 13pt; font-weight: 700; letter-spacing: 0.3px; margin: 0; }
    .doc-meta { font-size: 8pt; color: #374151; margin-top: 2px; }
    h2 {
      font-size: 9.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin: 12px 0 4px 0;
      padding-bottom: 2px;
      border-bottom: 1px solid #9ca3af;
    }
    table { width: 100%; border-collapse: collapse; margin-bottom: 6px; font-size: 8pt; }
    th, td { border: 1px solid #9ca3af; padding: 4px 6px; vertical-align: top; text-align: left; }
    th { background: #f3f4f6; font-weight: 700; font-size: 7.5pt; text-transform: uppercase; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .ctr { text-align: center; font-variant-numeric: tabular-nums; }
    .kpi-table td { text-align: center; padding: 5px; }
    .kpi-label { font-size: 7pt; color: #4b5563; text-transform: uppercase; display: block; }
    .kpi-val { font-size: 11pt; font-weight: 700; color: #111827; }
    .sig-table { margin-top: 18px; border: 0; page-break-inside: avoid; }
    .sig-table td { border: 0; width: 33.33%; text-align: center; padding: 4px 12px; }
    .sig-space { height: 48px; }
    .sig-name { font-weight: 700; text-decoration: underline; }
    .sig-role { font-size: 7.5pt; color: #4b5563; }
    .footer {
      margin-top: 12px;
      padding-top: 4px;
      border-top: 1px solid #d1d5db;
      font-size: 7.5pt;
      color: #6b7280;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      .toolbar { display: none !important; }
      .page { padding: 0; }
      table { page-break-inside: auto; }
      tr { page-break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>Laporan Bulanan Program Magang — ${escHtml(r.monthLabel)}</strong> (${escHtml(r.deptFilter)})</div>
    <div>
      <button type="button" onclick="window.print()">Cetak / Simpan PDF</button>
      <button type="button" class="sec" onclick="window.close()">Tutup</button>
    </div>
  </div>
  <div class="page">
    <div class="header">
      <div>
        <img src="${escHtml(logoUrl)}" alt="Merdeka Gold Resources" />
        <div class="header-sub">PT Pani Bersama Tambang — Pani Gold Project | Learning &amp; Development</div>
      </div>
      <div class="header-right">
        <p class="doc-title">LAPORAN BULANAN PROGRAM MAGANG</p>
        <div class="doc-meta">Periode: ${escHtml(r.monthLabel)} | Filter Departemen: ${escHtml(r.deptFilter)} | Tanggal Cetak: ${fmtDateShort(r.generatedAt)}</div>
      </div>
    </div>

    <table class="kpi-table">
      <tr>
        <td><span class="kpi-label">Departemen Aktif</span><span class="kpi-val">${r.totalDeptAktif}</span></td>
        <td><span class="kpi-label">Peserta Existing</span><span class="kpi-val">${r.existingAktif.length}</span></td>
        <td><span class="kpi-label">Masuk Baru</span><span class="kpi-val">${r.masukBaru.length}</span></td>
        <td><span class="kpi-label">Selesai Bulan Ini</span><span class="kpi-val">${r.selesaiBulanIni.length}</span></td>
        <td><span class="kpi-label">Seleksi Pendaftar</span><span class="kpi-val">${r.seleksiSummary.total}</span></td>
        <td><span class="kpi-label">Pengajuan User</span><span class="kpi-val">${r.permintaanSummary.total} (${r.permintaanSummary.total_orang} org)</span></td>
        <td><span class="kpi-label">Logbook Disetujui</span><span class="kpi-val">${r.logbookSummary.disetujui}/${r.logbookSummary.total}</span></td>
        <td><span class="kpi-label">Uang Saku Transfer</span><span class="kpi-val">${fmtRp(r.uangSakuSummary.transfer_nominal)}</span></td>
      </tr>
    </table>

    <h2>A. Departemen Magang Aktif</h2>
    <table>
      <thead>
        <tr>
          <th style="width:20%">Departemen</th>
          <th style="width:18%">Unit Kerja &amp; Lokasi</th>
          <th style="width:8%" class="ctr">Aktif</th>
          <th style="width:28%">Daftar Peserta Aktif</th>
          <th style="width:16%">Mentor Pembimbing</th>
          <th style="width:10%" class="ctr">Kuota</th>
        </tr>
      </thead>
      <tbody>
        ${r.activeDepartments.length ? r.activeDepartments.map(d => `
          <tr>
            <td><strong>${escHtml(d.nama_divisi)}</strong></td>
            <td>${escHtml(d.unit_kerja)} / ${escHtml(d.lokasi)}</td>
            <td class="ctr">${d.peserta.length}</td>
            <td>${d.peserta.length ? d.peserta.map(x => escHtml(x.nama)).join(", ") : "-"}</td>
            <td>${d.mentor_list.length ? escHtml(d.mentor_list.join(", ")) : "-"}</td>
            <td class="ctr">${d.kuota_maks ? `${d.kuota_terpakai}/${d.kuota_maks} (${escHtml(d.status_buka)})` : "-"}</td>
          </tr>
        `).join("") : `<tr><td colspan="6" class="ctr">Tidak ada data departemen.</td></tr>`}
      </tbody>
    </table>

    <h2>B. Jadwal Anak Magang Aktif (${escHtml(r.monthLabel)})</h2>
    <table>
      <thead>
        <tr>
          <th style="width:16%">Peserta (ID)</th>
          <th style="width:15%">Departemen &amp; Mentor</th>
          <th style="width:16%">Periode Magang</th>
          <th style="width:10%">Kategori</th>
          <th style="width:9%" class="ctr">Sisa Hari</th>
          <th style="width:17%">Agenda Bulan Ini</th>
          <th style="width:11%">Logbook</th>
          <th style="width:6%" class="ctr">Status</th>
        </tr>
      </thead>
      <tbody>
        ${r.activeInterns.length ? r.activeInterns.map(x => `
          <tr>
            <td><strong>${escHtml(x.nama)}</strong><br/>${escHtml(x.magang_id)}</td>
            <td>${escHtml(x.departemen)}<br/>${escHtml(x.mentor)}</td>
            <td>${fmtDateShort(x.start)} s.d. ${fmtDateShort(x.end)}</td>
            <td>${escHtml(x.kategori_bulan)}${x.has_mutasi ? " (Mutasi)" : ""}</td>
            <td class="ctr">${escHtml(renderSisaHariLabel(x))}</td>
            <td>${x.agenda_bulan.length ? x.agenda_bulan.map(j => `${fmtDateShort(j.tanggal_mulai)}: ${escHtml(j.nama_kegiatan)}`).join("; ") : "-"}</td>
            <td>${x.log_valid} Valid / ${x.log_pending} Pnd / ${x.log_revisi} Rev</td>
            <td class="ctr">${escHtml(x.status_magang)}</td>
          </tr>
        `).join("") : `<tr><td colspan="8" class="ctr">Tidak ada peserta aktif.</td></tr>`}
      </tbody>
    </table>

    <h2>C. Proses Approval Seleksi Pendaftar (Draft: ${r.seleksiSummary.Draft}, Menunggu: ${r.seleksiSummary.Menunggu}, Wawancara: ${r.seleksiSummary.Wawancara}, Diterima: ${r.seleksiSummary.Diterima}, Ditolak: ${r.seleksiSummary.Ditolak})</h2>
    <table>
      <thead>
        <tr>
          <th style="width:12%">ID / Tanggal</th>
          <th style="width:22%">Nama &amp; Instansi</th>
          <th style="width:18%">Departemen Tujuan</th>
          <th style="width:8%" class="ctr">Berkas</th>
          <th style="width:12%" class="ctr">Status</th>
          <th style="width:28%">Catatan Admin HR</th>
        </tr>
      </thead>
      <tbody>
        ${r.seleksiRows.length ? r.seleksiRows.map(d => `
          <tr>
            <td>${escHtml(d.daftar_id)}<br/>${fmtDateShort(d.tanggal_daftar)}</td>
            <td>${escHtml(d.nama_peserta)}<br/>${escHtml(d.instansi)}</td>
            <td>${escHtml(d.departemen)}</td>
            <td class="ctr">${d.berkas_count}/3</td>
            <td class="ctr">${escHtml(d.status_seleksi)}</td>
            <td>${escHtml(d.catatan_admin || "-")} (${escHtml(d._tag)})</td>
          </tr>
        `).join("") : `<tr><td colspan="6" class="ctr">Tidak ada proses seleksi pada bulan ini.</td></tr>`}
      </tbody>
    </table>

    <h2>D. Pengajuan Anak Magang dari User / Mentor (Total: ${r.permintaanSummary.total} Pengajuan, ${r.permintaanSummary.total_orang} Orang)</h2>
    <table>
      <thead>
        <tr>
          <th style="width:13%">ID / Tanggal</th>
          <th style="width:20%">Pemohon &amp; Departemen</th>
          <th style="width:18%">Jurusan / Pendidikan</th>
          <th style="width:6%" class="ctr">Jml</th>
          <th style="width:17%">Periode Dibutuhkan</th>
          <th style="width:11%" class="ctr">Status</th>
          <th style="width:15%">Catatan HR</th>
        </tr>
      </thead>
      <tbody>
        ${r.permintaanRows.length ? r.permintaanRows.map(req => `
          <tr>
            <td>${escHtml(req.request_id)}<br/>${fmtDateShort(req.tanggal_pengajuan)}</td>
            <td>${escHtml(req.nama_pemohon || "-")}<br/>${escHtml(req.departemen || "-")}</td>
            <td>${escHtml(req.jurusan || "-")} (${escHtml(req.pendidikan || "-")})</td>
            <td class="ctr">${parseInt(req.jumlah_dibutuhkan, 10) || 1}</td>
            <td>${escHtml(req.periode_bulan_list || "-")}</td>
            <td class="ctr">${escHtml(req.status_request || "Diajukan")}</td>
            <td>${escHtml(req.catatan_hr || "-")}</td>
          </tr>
        `).join("") : `<tr><td colspan="7" class="ctr">Tidak ada pengajuan user pada bulan ini.</td></tr>`}
      </tbody>
    </table>

    <h2>E. Approval &amp; Pembayaran Uang Saku — 8 Tahap Pani Payment (Total: ${fmtRp(r.uangSakuSummary.total_nominal)})</h2>
    <table>
      <thead>
        <tr>
          ${r.stageBreakdown.map(st => `<th class="ctr">${escHtml(st.stage)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        <tr>
          ${r.stageBreakdown.map(st => `<td class="ctr"><strong>${st.count}</strong><br/>${fmtRp(st.total)}</td>`).join("")}
        </tr>
      </tbody>
    </table>
    <table>
      <thead>
        <tr>
          <th style="width:20%">No. Pani Payment / ID</th>
          <th style="width:20%">Peserta &amp; Dept.</th>
          <th style="width:14%">Company / Kategori</th>
          <th style="width:18%">Tahap Approval</th>
          <th style="width:12%" class="num">Nominal</th>
          <th style="width:16%">Submit / Tanggal Bayar</th>
        </tr>
      </thead>
      <tbody>
        ${r.uangSakuRows.length ? r.uangSakuRows.map(x => `
          <tr>
            <td>${escHtml(x.nomor_pani_payment || x.pencairan_id)}<br/>${escHtml(x.pencairan_id)}</td>
            <td>${escHtml(x.nama_peserta)}<br/>${escHtml(x.departemen)}</td>
            <td>${escHtml(x.company || "-")} / ${escHtml(x.kategori_bayar || "Uang Saku")}</td>
            <td>${escHtml(x.stage)}</td>
            <td class="num">${fmtRp(x.total_num)}</td>
            <td>${fmtDateShort(x.submit_hr_date)} / ${fmtDateShort(x.tanggal_bayar)}</td>
          </tr>
        `).join("") : `<tr><td colspan="6" class="ctr">Tidak ada transaksi uang saku pada periode ini.</td></tr>`}
      </tbody>
    </table>

    <h2>F. Ringkasan Logbook, Surat Menyurat, Penilaian &amp; Agenda Kegiatan</h2>
    <table>
      <thead>
        <tr>
          <th style="width:25%">Komponen</th>
          <th style="width:75%">Ringkasan ${escHtml(r.monthLabel)}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Logbook Peserta</td>
          <td>Total ${r.logbookSummary.total} entri (${r.logbookSummary.total_jam} jam) — Disetujui: ${r.logbookSummary.disetujui}, Pending: ${r.logbookSummary.pending}, Revisi: ${r.logbookSummary.revisi}</td>
        </tr>
        <tr>
          <td>Surat Menyurat</td>
          <td>Total ${r.suratRows.length} dokumen — ${r.suratRows.length ? r.suratRows.map(s => `${escHtml(s.surat_id)} ${escHtml(s.jenis_surat)} (${escHtml(s.status_surat)})`).join(", ") : "Tidak ada"}</td>
        </tr>
        <tr>
          <td>Penilaian Akhir / Tengah</td>
          <td>${r.penilaianRows.length} peserta memiliki penilaian aktif/bulan ini — ${r.penilaianRows.length ? r.penilaianRows.map(n => `${escHtml(n.nama_peserta)}: ${escHtml(n.nilai_akhir)}`).join(", ") : "Tidak ada"}</td>
        </tr>
        <tr>
          <td>Agenda Kegiatan</td>
          <td>${r.jadwalRows.length} agenda — ${r.jadwalRows.length ? r.jadwalRows.map(j => `${fmtDateShort(j.tanggal_mulai)} ${escHtml(j.nama_kegiatan)} [${escHtml(j.status)}]`).join("; ") : "Tidak ada"}</td>
        </tr>
      </tbody>
    </table>

    <table class="sig-table">
      <tr>
        <td>
          <div>Disiapkan Oleh,</div>
          <div class="sig-space"></div>
          <div class="sig-name">Team L&amp;D</div>
          <div class="sig-role">Learning &amp; Development</div>
        </td>
        <td>
          <div>Diverifikasi Oleh,</div>
          <div class="sig-space"></div>
          <div class="sig-name">Superintendent L&amp;D</div>
          <div class="sig-role">Learning &amp; Development</div>
        </td>
        <td>
          <div>Diketahui Oleh,</div>
          <div class="sig-space"></div>
          <div class="sig-name">HR Manager</div>
          <div class="sig-role">PT Pani Bersama Tambang</div>
        </td>
      </tr>
    </table>

    <div class="footer">
      <span>PT Pani Bersama Tambang — Laporan Internal HR &amp; L&amp;D</span>
      <span>Dicetak: ${fmtDateShort(r.generatedAt)} | Periode: ${escHtml(r.bounds.ym)}</span>
    </div>
  </div>
</body>
</html>`;
  }

  function openMonthlyReportPDF(ym, deptFilter) {
    const db = (typeof adminData !== "undefined" && adminData && adminData.db) ? adminData.db : MagangStore.getAdminBundle().db;
    const html = buildMonthlyReportPdfHtml(db, ym || getSelectedMonth(db), deptFilter || state.dept);
    const w = window.open("", "_blank");
    if (!w) {
      if (typeof showAdminToast === "function") showAdminToast("Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.", "error");
      return false;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    return true;
  }

  // ============================================================================
  // CSV EXPORT (MULTI-SECTION UTF-8 BOM FOR EXCEL)
  // ============================================================================
  function csvCell(v) {
    const s = String(v === null || v === undefined ? "" : v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function buildMonthlyReportCSV(db, ym, deptFilter) {
    const r = buildMonthlyReportData(db, ym, deptFilter);
    const lines = [];
    const push = (arr) => lines.push(arr.map(csvCell).join(","));

    push(["LAPORAN BULANAN PROGRAM MAGANG", r.monthLabel, "Filter Departemen", r.deptFilter, "Tanggal Cetak", r.generatedAt]);
    lines.push("");

    push(["A. DEPARTEMEN MAGANG AKTIF"]);
    push(["Departemen", "Unit Kerja", "Lokasi", "Jumlah Aktif", "Kuota Terpakai", "Kuota Maks", "Status Kuota", "Mentor", "Pengajuan User", "Peserta"]);
    r.activeDepartments.forEach(d => {
      push([d.nama_divisi, d.unit_kerja, d.lokasi, d.peserta.length, d.kuota_terpakai, d.kuota_maks, d.status_buka, d.mentor_list.join("; "), d.permintaan_count, d.peserta.map(x => x.nama).join("; ")]);
    });
    lines.push("");

    push(["B. JADWAL ANAK MAGANG AKTIF & EXISTING"]);
    push(["Magang ID", "Nama", "Instansi", "Prodi", "Jenis Magang", "Departemen", "Mentor", "Mulai", "Selesai", "Kategori Bulan", "Mutasi", "Sisa Hari", "Status", "Log Valid", "Log Pending", "Log Revisi", "Agenda Bulan Ini"]);
    r.activeInterns.forEach(x => {
      push([x.magang_id, x.nama, x.instansi, x.prodi, x.jenis, x.departemen, x.mentor, x.start, x.end, x.kategori_bulan, x.has_mutasi ? "Ya" : "Tidak", renderSisaHariLabel(x), x.status_magang, x.log_valid, x.log_pending, x.log_revisi, x.agenda_bulan.map(j => `${j.tanggal_mulai} ${j.nama_kegiatan}`).join("; ")]);
    });
    lines.push("");

    push(["C. PROSES APPROVAL SELEKSI PENDAFTAR"]);
    push(["Daftar ID", "Tanggal Daftar", "Nama", "Instansi", "Departemen Tujuan", "Berkas", "Status Seleksi", "Tag", "Catatan HR"]);
    r.seleksiRows.forEach(d => {
      push([d.daftar_id, d.tanggal_daftar, d.nama_peserta, d.instansi, d.departemen, `${d.berkas_count}/3`, d.status_seleksi, d._tag, d.catatan_admin]);
    });
    lines.push("");

    push(["D. PENGAJUAN ANAK MAGANG USER / MENTOR"]);
    push(["Request ID", "Tanggal Pengajuan", "Pemohon", "Departemen", "Jurusan", "Pendidikan", "Jumlah Orang", "Periode Dibutuhkan", "Status", "Tag", "Catatan HR"]);
    r.permintaanRows.forEach(req => {
      push([req.request_id, req.tanggal_pengajuan, req.nama_pemohon, req.departemen, req.jurusan, req.pendidikan, req.jumlah_dibutuhkan, req.periode_bulan_list, req.status_request, req._tag, req.catatan_hr]);
    });
    lines.push("");

    push(["E. APPROVAL & PEMBAYARAN UANG SAKU (8 TAHAP)"]);
    push(["Tahap", "Jumlah Pengajuan", "Total Nominal"]);
    r.stageBreakdown.forEach(st => push([st.stage, st.count, st.total]));
    push(["Pencairan ID", "Nomor Pani Payment", "Nama", "Departemen", "Company", "Kategori", "Tahap Progress", "Nominal", "Tanggal Submit HR", "Tanggal Bayar"]);
    r.uangSakuRows.forEach(u => {
      push([u.pencairan_id, u.nomor_pani_payment, u.nama_peserta, u.departemen, u.company, u.kategori_bayar, u.stage, u.total_num, u.submit_hr_date, u.tanggal_bayar]);
    });
    lines.push("");

    push(["F. LOGBOOK, SURAT MENYURAT & JADWAL KEGIATAN"]);
    push(["Ringkasan Logbook", "Total", r.logbookSummary.total, "Disetujui", r.logbookSummary.disetujui, "Pending", r.logbookSummary.pending, "Revisi", r.logbookSummary.revisi, "Total Jam", r.logbookSummary.total_jam]);
    push(["Surat ID", "Nomor Surat", "Peserta", "Jenis Surat", "Tanggal", "Status"]);
    r.suratRows.forEach(s => push([s.surat_id, s.nomor_surat, s.nama_peserta, s.jenis_surat, s.tanggal_request, s.status_surat]));
    push(["Jadwal ID", "Mulai", "Selesai", "Kegiatan", "Kategori", "Peserta", "PIC", "Status"]);
    r.jadwalRows.forEach(j => push([j.jadwal_id, j.tanggal_mulai, j.tanggal_selesai, j.nama_kegiatan, j.kategori, j.nama_peserta, j.pic_nama, j.status]));

    return "\uFEFF" + lines.join("\r\n");
  }

  function exportMonthlyReportCSV(ym, deptFilter) {
    const db = (typeof adminData !== "undefined" && adminData && adminData.db) ? adminData.db : MagangStore.getAdminBundle().db;
    const targetYm = ym || getSelectedMonth(db);
    const csv = buildMonthlyReportCSV(db, targetYm, deptFilter || state.dept);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Laporan_Bulanan_Magang_${targetYm}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof showAdminToast === "function") showAdminToast(`CSV laporan ${fmtMonthLabel(targetYm)} berhasil diunduh.`, "success");
    return true;
  }

  // ============================================================================
  // STATE MUTATORS
  // ============================================================================
  function setMonth(ym) {
    if (/^\d{4}-\d{2}$/.test(String(ym || ""))) {
      state.month = ym;
      if (typeof renderAdminView === "function") renderAdminView();
    }
  }

  function shiftStateMonth(delta) {
    state.month = shiftMonth(getSelectedMonth(typeof adminData !== "undefined" ? adminData?.db : null), delta);
    if (typeof renderAdminView === "function") renderAdminView();
  }

  function resetCurrentMonth() {
    state.month = todayIso().slice(0, 7);
    if (typeof renderAdminView === "function") renderAdminView();
  }

  function setDept(dept) {
    state.dept = dept || "Semua";
    if (typeof renderAdminView === "function") renderAdminView();
  }

  function setSubTab(tab) {
    state.subTab = tab || "all";
    if (typeof renderAdminView === "function") renderAdminView();
  }

  global.AdminLaporan = {
    PAYMENT_STAGES,
    requestCoversMonth,
    buildMonthlyReportData,
    buildMonthlyReportPdfHtml,
    buildMonthlyReportCSV,
    renderDashboardSections,
    openMonthlyReportPDF,
    exportMonthlyReportCSV,
    setMonth,
    shiftMonth: shiftStateMonth,
    resetCurrentMonth,
    setDept,
    setSubTab,
    getState: () => Object.assign({}, state)
  };
})(window);
