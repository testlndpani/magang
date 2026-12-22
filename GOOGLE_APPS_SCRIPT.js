/**
 * ==============================================================================
 * GOOGLE APPS SCRIPT API — PORTAL MAGANG L&D (PANI GOLD MINE / MERDEKA GOLD)
 * ==============================================================================
 * Target Spreadsheet:
 * https://docs.google.com/spreadsheets/d/1Gb25cbl76KvqYOfu2KqYuCZ9DqFAIppdoevoRc0pw44/edit
 *
 * Sheet yang dikelola (sesuai MAGANG - LND.xlsx):
 *  1. ref_divisi
 *  2. ref_pembimbing
 *  3. peserta_magang
 *  4. pendaftaran
 *  5. periodeMagang
 *  6. penempatan_magang
 *  7. logbook
 *  8. uangSaku
 *  9. surat_menyurat
 * 10. penilaian
 * 11. jadwal_kegiatan
 * 12. Calc_Data
 *
 * CARA DEPLOY:
 * 1. Buka Spreadsheet di atas > menu "Ekstensi" (Extensions) > "Apps Script".
 * 2. Ganti seluruh isi Code.gs dengan kode ini, lalu klik Simpan.
 * 3. Klik "Terapkan" (Deploy) > "Penerapan baru" (New deployment).
 * 4. Jenis: "Aplikasi web" (Web app).
 *    - Jalankan sebagai: Saya (Me)
 *    - Siapa yang memiliki akses: Siapa saja (Anyone)
 * 5. Salin URL Web App (https://script.google.com/macros/s/.../exec) dan tempel
 *    di tombol "Konfigurasi API Spreadsheet" pada aplikasi web.
 * ==============================================================================
 */

var SPREADSHEET_ID = "1Gb25cbl76KvqYOfu2KqYuCZ9DqFAIppdoevoRc0pw44";
var DRIVE_FOLDER_ID = "1QhifS3YbUYAa-CY3k7KXmcBG3e9-JJjL";

function getSS() {
  try {
    var active = SpreadsheetApp.getActiveSpreadsheet();
    if (active) return active;
  } catch (e) {}
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  return handleRequest(params.action || "health", params);
}

function doPost(e) {
  var payload = {};
  if (e && e.postData && e.postData.contents) {
    try {
      payload = JSON.parse(e.postData.contents);
    } catch (err) {
      return jsonResponse({ success: false, message: "Format JSON tidak valid: " + err.message });
    }
  } else if (e && e.parameter) {
    payload = e.parameter;
  }
  var action = payload.action || (e && e.parameter && e.parameter.action) || "";
  return handleRequest(action, payload);
}

function handleRequest(action, data) {
  try {
    switch (action) {
      case "health":
        return jsonResponse({
          success: true,
          message: "Portal Magang L&D API aktif",
          spreadsheetId: getSS().getId(),
          timestamp: new Date().toISOString()
        });

      case "getRefData":
        return jsonResponse({
          success: true,
          data: {
            ref_divisi: readSheetObjects("ref_divisi"),
            ref_pembimbing: readSheetObjects("ref_pembimbing")
          }
        });

      case "login":
        return handleLogin(data);

      case "getParticipantBundle":
        return handleGetParticipantBundle(data.magang_id);

      case "register":
        return handleRegister(data);

      case "updateProfile":
        return handleUpdateProfile(data);

      case "confirmStart":
        return handleConfirmStart(data);

      case "submitLogbook":
        return handleSubmitLogbook(data);

      case "resubmitLogbook":
        return handleResubmitLogbook(data);

      case "markDocumentDownloaded":
        return handleMarkDocumentDownloaded(data);

      case "requestSurat":
        return handleRequestSurat(data);

      case "confirmSchedule":
        return handleConfirmSchedule(data);

      // --- ADMIN HR ENDPOINTS ---
      case "getAdminBundle":
        return handleGetAdminBundle();

      case "adminUpdateSeleksi":
        return handleAdminUpdateSeleksi(data);

      case "adminSaveMasterAndPlacement":
        return handleAdminSaveMasterAndPlacement(data);

      case "adminMutatePlacement":
        return handleAdminMutatePlacement(data);

      case "adminExtendPeriod":
        return handleAdminExtendPeriod(data);

      case "adminSaveUangSaku":
        return handleAdminSaveUangSaku(data);

      case "adminPublishSurat":
        return handleAdminPublishSurat(data);

      case "adminCloseInternship":
        return handleAdminCloseInternship(data);

      case "adminSaveDivision":
        return handleAdminSaveDivision(data);

      case "adminSaveSchedule":
        return handleAdminSaveSchedule(data);

      case "adminSaveBiodata":
        return handleAdminSaveBiodata(data);

      case "adminDeleteBiodata":
        return handleAdminDeleteBiodata(data);

      case "bulkAdminUpdate":
        return handleBulkAdminUpdate(data);

      // --- MENTOR (PEMBIMBING) ENDPOINTS ---
      case "getMentorBundle":
        return handleGetMentorBundle(data.pembimbing_id);

      case "mentorSaveOnboarding":
        return handleMentorSaveOnboarding(data);

      case "mentorReviewLogbook":
        return handleMentorReviewLogbook(data);

      case "mentorSaveEvaluationSchedule":
        return handleMentorSaveEvaluationSchedule(data);

      case "mentorSavePenilaian":
        return handleMentorSavePenilaian(data);

      case "submitPermintaanMagang":
        return handleSubmitPermintaanMagang(data);

      case "adminReviewPermintaanMagang":
        return handleAdminReviewPermintaanMagang(data);

      case "getLogbookReviewDetail":
        return handleGetLogbookReviewDetail(data);

      case "submitMentorLinkReview":
        return handleSubmitMentorLinkReview(data);

      // --- DATABASE SETUP & DIAGNOSTIC ENDPOINTS ---
      case "setupDatabase":
        return jsonResponse(setupDatabase({ silent: true }));

      case "seedInitialData":
        return jsonResponse(seedInitialData({ silent: true }));

      case "auditDatabase":
        return jsonResponse(auditDatabase({ silent: true }));

      case "refreshAllFormulas":
        return jsonResponse(refreshAllFormulas({ silent: true }));

      case "calibrateDatabase":
        return jsonResponse(calibrateDatabase({ silent: true }));

      default:
        return jsonResponse({ success: false, message: "Action tidak dikenali: " + action });
    }
  } catch (err) {
    return jsonResponse({
      success: false,
      message: "Kesalahan server: " + err.toString()
    });
  }
}

// ==============================================================================
// HELPER: READ & WRITE SHEET BY HEADER NAME
// ==============================================================================

function formatCellValue(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || "Asia/Makassar", "yyyy-MM-dd");
  }
  return val === null || val === undefined ? "" : val;
}

function readSheetObjects(sheetName) {
  var ss = getSS();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function(h) { return String(h).trim(); });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var isEmpty = row.every(function(cell) { return cell === "" || cell === null; });
    if (isEmpty) continue;
    var obj = { _row: i + 1 };
    for (var c = 0; c < headers.length; c++) {
      if (headers[c]) {
        obj[headers[c]] = formatCellValue(row[c]);
      }
    }
    rows.push(obj);
  }
  return rows;
}

function appendSheetObject(sheetName, obj) {
  var ss = getSS();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error("Sheet '" + sheetName + "' tidak ditemukan.");
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function(h) { return String(h).trim(); });
  var rowValues = headers.map(function(h) {
    return obj.hasOwnProperty(h) && obj[h] !== undefined ? obj[h] : "";
  });
  sheet.appendRow(rowValues);
  return sheet.getLastRow();
}

function updateSheetRowByKey(sheetName, keyColumn, keyValue, updates) {
  var ss = getSS();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error("Sheet '" + sheetName + "' tidak ditemukan.");
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return false;

  var headers = data[0].map(function(h) { return String(h).trim(); });
  var keyIdx = headers.indexOf(keyColumn);
  if (keyIdx === -1) throw new Error("Kolom '" + keyColumn + "' tidak ditemukan di " + sheetName);

  var targetKey = String(keyValue || "").trim().toLowerCase();
  for (var r = 1; r < data.length; r++) {
    if (String(data[r][keyIdx]).trim().toLowerCase() === targetKey) {
      for (var field in updates) {
        if (!updates.hasOwnProperty(field)) continue;
        var colIdx = headers.indexOf(field);
        if (colIdx !== -1 && updates[field] !== undefined) {
          sheet.getRange(r + 1, colIdx + 1).setValue(updates[field]);
        }
      }
      return true;
    }
  }
  return false;
}

function generateNextId(sheetName, idColumn, prefix, padLength) {
  var rows = readSheetObjects(sheetName);
  var maxNum = 0;
  var re = new RegExp("^" + prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\d+)$");
  rows.forEach(function(r) {
    var m = String(r[idColumn] || "").trim().match(re);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  var next = String(maxNum + 1);
  while (next.length < (padLength || 3)) next = "0" + next;
  return prefix + next;
}

function todayStr() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Makassar", "yyyy-MM-dd");
}

// ==============================================================================
// HANDLERS — WORKFLOW PESERTA MAGANG
// ==============================================================================

function handleLogin(data) {
  var identifier = String(data.identifier || data.id || "").trim().toLowerCase();
  if (!identifier) {
    return jsonResponse({ success: false, message: "Masukkan ID Magang, NIM/NIS, atau Email." });
  }

  var pesertaList = readSheetObjects("peserta_magang");
  var found = null;
  for (var i = 0; i < pesertaList.length; i++) {
    var p = pesertaList[i];
    if (
      String(p.magang_id || "").trim().toLowerCase() === identifier ||
      String(p.nim_nis || "").trim().toLowerCase() === identifier ||
      (p.email && String(p.email).trim().toLowerCase() === identifier)
    ) {
      found = p;
      break;
    }
  }

  if (!found) {
    return jsonResponse({
      success: false,
      message: "Peserta dengan ID / NIM / Email '" + identifier + "' tidak ditemukan."
    });
  }

  return handleGetParticipantBundle(found.magang_id);
}

function handleGetParticipantBundle(magangId) {
  var target = String(magangId || "").trim().toLowerCase();
  if (!target) {
    return jsonResponse({ success: false, message: "Parameter magang_id wajib diisi." });
  }

  var pesertaList = readSheetObjects("peserta_magang");
  var peserta = null;
  for (var i = 0; i < pesertaList.length; i++) {
    if (String(pesertaList[i].magang_id || "").trim().toLowerCase() === target) {
      peserta = pesertaList[i];
      break;
    }
  }
  if (!peserta) {
    return jsonResponse({ success: false, message: "Data peserta '" + magangId + "' tidak ditemukan." });
  }

  var filterById = function(list) {
    return list.filter(function(item) {
      return String(item.magang_id || "").trim().toLowerCase() === target;
    });
  };

  return jsonResponse({
    success: true,
    data: {
      peserta: peserta,
      ref_divisi: readSheetObjects("ref_divisi"),
      ref_pembimbing: readSheetObjects("ref_pembimbing"),
      pendaftaran: filterById(readSheetObjects("pendaftaran")),
      periodeMagang: filterById(readSheetObjects("periodeMagang")),
      penempatan_magang: filterById(readSheetObjects("penempatan_magang")),
      logbook: filterById(readSheetObjects("logbook")),
      // uangSaku & Tanda Terima Uang Saku hanya ditampilkan pada Admin Panel (HR)
      uangSaku: [],
      surat_menyurat: filterById(readSheetObjects("surat_menyurat")).filter(function(s) {
        var jenis = String(s.jenis_surat || "").toLowerCase();
        var pid = String(s.pencairan_id || "").trim().toUpperCase();
        return jenis.indexOf("uang saku") === -1 && pid.indexOf("PYR-") !== 0;
      }),
      penilaian: filterById(readSheetObjects("penilaian")),
      jadwal_kegiatan: filterById(readSheetObjects("jadwal_kegiatan"))
    }
  });
}

function handleRegister(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var year = new Date().getFullYear();
    var magangId = generateNextId("peserta_magang", "magang_id", "MGN-" + year + "-", 3);
    var daftarId = generateNextId("pendaftaran", "daftar_id", "DFT-", 3);

    var statusAwal = data.status_seleksi === "Draft" ? "Draft" : "Menunggu";
    var divisiList = readSheetObjects("ref_divisi");
    var divObj = divisiList.filter(function(d) { return d.divisi_id === data.divisi_id; })[0];

    appendSheetObject("peserta_magang", {
      magang_id: magangId,
      nama_lengkap: data.nama_lengkap || "",
      nim_nis: data.nim_nis || "",
      no_wa: data.no_wa || "",
      email: data.email || "",
      "Doh/Mulai": data.doh_mulai || "",
      Asal: data.asal || "",
      AlamatLengkap: data.alamat_lengkap || "",
      asal_instansi: data.asal_instansi || "",
      prodi: data.prodi || "",
      "LokasiUniversitas/Sekolah": data.lokasi_instansi || "",
      picSekolah: data.pic_sekolah || "",
      JenisMagang: data.jenis_magang || "",
      Departemen: data.departemen || (divObj ? divObj.nama_divisi : ""),
      Section: data.section || "",
      Pic_Departement: data.pic_departemen || "",
      "Nomor Surat": data.nomor_surat || "",
      no_rekening: data.no_rekening || "",
      fakultas: data.fakultas || ""
    });

    appendSheetObject("pendaftaran", {
      daftar_id: daftarId,
      magang_id: magangId,
      tanggal_daftar: todayStr(),
      divisi_id: data.divisi_id || "",
      link_cv: data.link_cv || "",
      link_proposal: data.link_proposal || "",
      link_surat_kampus: data.link_surat_kampus || "",
      status_seleksi: statusAwal,
      catatan_admin: statusAwal === "Draft"
        ? "Draft pendaftaran disimpan peserta"
        : "Menunggu verifikasi berkas oleh tim L&D"
    });

    writeAuditLog("register", "Peserta", "peserta_magang", magangId, (data.nama_lengkap || "") + " (" + statusAwal + ")");
    return handleGetParticipantBundle(magangId);
  } finally {
    lock.releaseLock();
  }
}

function handleUpdateProfile(data) {
  var magangId = data.magang_id;
  if (!magangId) return jsonResponse({ success: false, message: "magang_id wajib diisi." });

  updateSheetRowByKey("peserta_magang", "magang_id", magangId, {
    nama_lengkap: data.nama_lengkap,
    nim_nis: data.nim_nis,
    no_wa: data.no_wa,
    email: data.email,
    "Doh/Mulai": data.doh_mulai,
    Asal: data.asal,
    AlamatLengkap: data.alamat_lengkap,
    asal_instansi: data.asal_instansi,
    prodi: data.prodi,
    "LokasiUniversitas/Sekolah": data.lokasi_instansi,
    picSekolah: data.pic_sekolah,
    JenisMagang: data.jenis_magang,
    Departemen: data.departemen,
    Section: data.section,
    "Nomor Surat": data.nomor_surat,
    no_rekening: data.no_rekening,
    fakultas: data.fakultas
  });

  if (data.daftar_id) {
    var pendaftaranUpdates = {
      divisi_id: data.divisi_id,
      link_cv: data.link_cv,
      link_proposal: data.link_proposal,
      link_surat_kampus: data.link_surat_kampus
    };
    if (data.status_seleksi === "Draft" || data.status_seleksi === "Menunggu") {
      pendaftaranUpdates.status_seleksi = data.status_seleksi;
    }
    updateSheetRowByKey("pendaftaran", "daftar_id", data.daftar_id, pendaftaranUpdates);
  }

  return handleGetParticipantBundle(magangId);
}

function handleConfirmStart(data) {
  var magangId = data.magang_id;
  if (!magangId) return jsonResponse({ success: false, message: "magang_id wajib diisi." });

  if (data.doh_mulai) {
    updateSheetRowByKey("peserta_magang", "magang_id", magangId, { "Doh/Mulai": data.doh_mulai });
  }
  if (data.periode_id) {
    updateSheetRowByKey("periodeMagang", "periode_id", data.periode_id, {
      keterangan_status: data.keterangan_status || ("Dikonfirmasi peserta pada " + todayStr())
    });
  }
  return handleGetParticipantBundle(magangId);
}

function getOrCreateDriveSubfolder(subName) {
  var root = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  if (!subName) return root;
  var iter = root.getFoldersByName(subName);
  if (iter.hasNext()) return iter.next();
  return root.createFolder(subName);
}

function uploadBase64ToDrive(base64DataUrl, fileName, fallbackMime, subfolderName) {
  if (!base64DataUrl) return "";
  var mimeType = fallbackMime || "application/octet-stream";
  var rawBase64 = String(base64DataUrl);
  var match = rawBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    mimeType = match[1];
    rawBase64 = match[2];
  }
  var bytes = Utilities.base64Decode(rawBase64);
  var blob = Utilities.newBlob(bytes, mimeType, fileName || ("bukti_" + Date.now()));
  var folder = subfolderName ? getOrCreateDriveSubfolder(subfolderName) : DriveApp.getFolderById(DRIVE_FOLDER_ID);
  var file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) {}
  return "https://drive.google.com/file/d/" + file.getId() + "/view?usp=sharing";
}

function writeAuditLog(aksi, peranUser, tabelTarget, recordId, detail) {
  try {
    var ss = getSS();
    var sheet = ss.getSheetByName("Audit_Log");
    if (!sheet) return;
    var auditId = generateNextId("Audit_Log", "audit_id", "AUD-", 4);
    var email = "";
    try { email = Session.getActiveUser().getEmail() || ""; } catch (e) {}
    appendSheetObject("Audit_Log", {
      audit_id: auditId,
      timestamp: Utilities.formatDate(new Date(), Session.getScriptTimeZone() || "Asia/Makassar", "yyyy-MM-dd HH:mm:ss"),
      user_email: email || peranUser || "system",
      peran_user: peranUser || "System",
      aksi: aksi || "",
      tabel_target: tabelTarget || "",
      record_id: recordId || "",
      detail_perubahan: detail || ""
    });
  } catch (e) {}
}

function handleSubmitLogbook(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var logId = generateNextId("logbook", "log_id", "LOG-", 3);
    var linkBukti = data.link_bukti || "";

    // Jika peserta mengunggah foto/file langsung, simpan ke subfolder 01_Bukti_Logbook di Google Drive
    if (data.file_base64) {
      var safeName = (logId + "_" + (data.magang_id || "PESERTA") + "_" + (data.file_name || "bukti.jpg"))
        .replace(/[^\w.\-]/g, "_");
      linkBukti = uploadBase64ToDrive(data.file_base64, safeName, data.file_mime || "image/jpeg", "01_Bukti_Logbook");
    }

    appendSheetObject("logbook", {
      log_id: logId,
      magang_id: data.magang_id || "",
      tanggal: data.tanggal || todayStr(),
      jam_kerja: Number(data.jam_kerja || 0),
      ringkasan_kegiatan: data.ringkasan_kegiatan || "",
      output_hasil: data.output_hasil || "",
      link_bukti: linkBukti,
      status_verifikasi: "Pending",
      pembimbing_id: data.pembimbing_id || "",
      komentar_review: "Menunggu verifikasi pembimbing lapangan",
      nilai_logbook: "",
      link_ttd_mentor: "",
      ditandatangani_oleh: "",
      tanggal_review: "",
      no_wa_mentor: data.mentor_wa || ""
    });

    writeAuditLog("submitLogbook", "Peserta", "logbook", logId, (data.magang_id || "") + " -> " + (data.pembimbing_id || ""));
    var bundle = handleGetParticipantBundle(data.magang_id);
    var parsed = JSON.parse(bundle.getContent());
    parsed.log_id = logId;
    parsed.link_bukti = linkBukti;
    return jsonResponse(parsed);
  } finally {
    lock.releaseLock();
  }
}

function handleResubmitLogbook(data) {
  if (!data.log_id) return jsonResponse({ success: false, message: "log_id wajib diisi." });

  var linkBukti = data.link_bukti || "";
  if (data.file_base64) {
    var safeName = (data.log_id + "_REVISI_" + (data.file_name || "bukti.jpg")).replace(/[^\w.\-]/g, "_");
    linkBukti = uploadBase64ToDrive(data.file_base64, safeName, data.file_mime || "image/jpeg", "01_Bukti_Logbook");
  }

  updateSheetRowByKey("logbook", "log_id", data.log_id, {
    tanggal: data.tanggal,
    jam_kerja: Number(data.jam_kerja || 0),
    ringkasan_kegiatan: data.ringkasan_kegiatan,
    output_hasil: data.output_hasil,
    link_bukti: linkBukti,
    pembimbing_id: data.pembimbing_id || undefined,
    status_verifikasi: "Pending",
    komentar_review: data.catatan_perbaikan
      ? "[Dikirim ulang peserta] " + data.catatan_perbaikan
      : "Revisi telah diperbaiki peserta, menunggu verifikasi ulang"
  });

  return handleGetParticipantBundle(data.magang_id);
}

function handleGetLogbookReviewDetail(data) {
  var logId = String(data.log_id || "").trim().toLowerCase();
  if (!logId) return jsonResponse({ success: false, message: "Parameter log_id wajib diisi." });

  var logs = readSheetObjects("logbook");
  var log = null;
  for (var i = 0; i < logs.length; i++) {
    if (String(logs[i].log_id || "").trim().toLowerCase() === logId) {
      log = logs[i];
      break;
    }
  }
  if (!log) return jsonResponse({ success: false, message: "Logbook '" + data.log_id + "' tidak ditemukan." });

  var peserta = readSheetObjects("peserta_magang").filter(function(p) {
    return String(p.magang_id || "").toLowerCase() === String(log.magang_id || "").toLowerCase();
  })[0] || null;

  var mentor = readSheetObjects("ref_pembimbing").filter(function(pb) {
    return String(pb.pembimbing_id || "").toLowerCase() === String(log.pembimbing_id || "").toLowerCase();
  })[0] || null;

  var divisi = mentor ? readSheetObjects("ref_divisi").filter(function(d) {
    return d.divisi_id === mentor.divisi_id;
  })[0] : null;

  return jsonResponse({
    success: true,
    data: {
      log: log,
      peserta: peserta,
      mentor: mentor,
      divisi: divisi
    }
  });
}

function handleSubmitMentorLinkReview(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!data.log_id) return jsonResponse({ success: false, message: "log_id wajib diisi." });
    var status = data.status_verifikasi || "Disetujui";
    if (status === "Revisi" && !String(data.komentar_review || "").trim()) {
      return jsonResponse({ success: false, message: "Komentar revisi wajib diisi." });
    }

    var sigUrl = "";
    if (data.signature_base64) {
      var sigName = ("TTD_" + data.log_id + "_" + (data.pembimbing_id || "MENTOR") + ".png").replace(/[^\w.\-]/g, "_");
      sigUrl = uploadBase64ToDrive(data.signature_base64, sigName, "image/png", "02_TTD_Digital_Mentor");
    }

    var parts = [];
    if (data.nilai_logbook) parts.push("[Nilai: " + data.nilai_logbook + "/100]");
    if (data.komentar_review) parts.push(String(data.komentar_review).trim());
    if (sigUrl) parts.push("[TTD Mentor: " + sigUrl + "]");
    else if (data.signed_by) parts.push("[Ditandatangani oleh " + data.signed_by + " pada " + todayStr() + "]");

    var finalComment = parts.join(" ");
    updateSheetRowByKey("logbook", "log_id", data.log_id, {
      status_verifikasi: status,
      pembimbing_id: data.pembimbing_id || undefined,
      komentar_review: finalComment,
      nilai_logbook: data.nilai_logbook !== undefined && data.nilai_logbook !== "" ? Number(data.nilai_logbook) : "",
      link_ttd_mentor: sigUrl || "",
      ditandatangani_oleh: data.signed_by || "",
      tanggal_review: todayStr()
    });

    writeAuditLog("submitMentorLinkReview", "Mentor", "logbook", data.log_id, status + " oleh " + (data.signed_by || data.pembimbing_id || "-"));

    return jsonResponse({
      success: true,
      log_id: data.log_id,
      status_verifikasi: status,
      signature_url: sigUrl,
      komentar_review: finalComment
    });
  } finally {
    lock.releaseLock();
  }
}

function handleMarkDocumentDownloaded(data) {
  if (!data.surat_id) return jsonResponse({ success: false, message: "surat_id wajib diisi." });
  updateSheetRowByKey("surat_menyurat", "surat_id", data.surat_id, {
    diunduh_at: todayStr()
  });
  return handleGetParticipantBundle(data.magang_id);
}

function handleRequestSurat(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var suratId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
    appendSheetObject("surat_menyurat", {
      surat_id: suratId,
      magang_id: data.magang_id || "",
      pencairan_id: data.pencairan_id || "",
      tanggal_request: todayStr(),
      jenis_surat: data.jenis_surat || "Sertifikat",
      nomor_surat: "",
      status_surat: "Diproses",
      tujuan_surat: data.tujuan_surat || "",
      link_file_pdf: data.link_laporan_akhir || "",
      diunduh_at: ""
    });
    return handleGetParticipantBundle(data.magang_id);
  } finally {
    lock.releaseLock();
  }
}

function handleConfirmSchedule(data) {
  if (!data.jadwal_id) return jsonResponse({ success: false, message: "jadwal_id wajib diisi." });
  updateSheetRowByKey("jadwal_kegiatan", "jadwal_id", data.jadwal_id, {
    status: data.status || "Terjadwal",
    catatan: data.catatan
  });
  return handleGetParticipantBundle(data.magang_id);
}

// ==============================================================================
// HANDLERS — WORKFLOW ADMIN (HR / L&D)
// ==============================================================================

function handleGetAdminBundle() {
  return jsonResponse({
    success: true,
    data: {
      ref_divisi: readSheetObjects("ref_divisi"),
      ref_pembimbing: readSheetObjects("ref_pembimbing"),
      peserta_magang: readSheetObjects("peserta_magang"),
      pendaftaran: readSheetObjects("pendaftaran"),
      periodeMagang: readSheetObjects("periodeMagang"),
      penempatan_magang: readSheetObjects("penempatan_magang"),
      logbook: readSheetObjects("logbook"),
      uangSaku: readSheetObjects("uangSaku"),
      surat_menyurat: readSheetObjects("surat_menyurat"),
      penilaian: readSheetObjects("penilaian"),
      jadwal_kegiatan: readSheetObjects("jadwal_kegiatan"),
      permintaan_magang: readSheetObjects("permintaan_magang")
    }
  });
}

function handleAdminUpdateSeleksi(data) {
  if (!data.daftar_id) return jsonResponse({ success: false, message: "daftar_id wajib diisi." });
  updateSheetRowByKey("pendaftaran", "daftar_id", data.daftar_id, {
    status_seleksi: data.status_seleksi,
    divisi_id: data.divisi_id,
    catatan_admin: data.catatan_admin
  });
  return handleGetAdminBundle();
}

function handleAdminSaveMasterAndPlacement(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var year = new Date().getFullYear();
    var magangId = data.magang_id || generateNextId("peserta_magang", "magang_id", "MGN-" + year + "-", 3);
    var divObj = readSheetObjects("ref_divisi").filter(function(d) { return d.divisi_id === data.divisi_id; })[0];
    var pbObj = readSheetObjects("ref_pembimbing").filter(function(p) { return p.pembimbing_id === data.pembimbing_lapangan_id; })[0];

    var pesertaFields = {
      magang_id: magangId,
      nama_lengkap: data.nama_lengkap,
      nim_nis: data.nim_nis,
      no_wa: data.no_wa,
      email: data.email,
      "Doh/Mulai": data.periode_mulai || data.doh_mulai,
      Asal: data.asal,
      AlamatLengkap: data.alamat_lengkap,
      asal_instansi: data.asal_instansi,
      prodi: data.prodi,
      "LokasiUniversitas/Sekolah": data.lokasi_instansi,
      picSekolah: data.pic_sekolah,
      JenisMagang: data.jenis_magang,
      Departemen: data.departemen || (divObj ? divObj.nama_divisi : ""),
      Section: data.section,
      Pic_Departement: data.pic_departemen || (pbObj ? pbObj.nama_lengkap : ""),
      "Nomor Surat": data.nomor_surat,
      no_rekening: data.no_rekening
    };

    var updatedPeserta = updateSheetRowByKey("peserta_magang", "magang_id", magangId, pesertaFields);
    if (!updatedPeserta) {
      appendSheetObject("peserta_magang", pesertaFields);
    }

    // Periode Magang
    if (data.periode_mulai && data.periode_selesai) {
      var durasi = Number(data.durasi_hari || 0);
      if (!durasi) {
        var d1 = new Date(data.periode_mulai);
        var d2 = new Date(data.periode_selesai);
        durasi = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
      }
      var prdPayload = {
        magang_id: magangId,
        periode_mulai: data.periode_mulai,
        periode_selesai: data.periode_selesai,
        status_magang: data.status_magang || "Aktif",
        durasi_hari: durasi,
        keterangan_status: data.keterangan_status || "Ditetapkan oleh Admin HR"
      };
      var prdUpdated = data.periode_id
        ? updateSheetRowByKey("periodeMagang", "periode_id", data.periode_id, prdPayload)
        : updateSheetRowByKey("periodeMagang", "magang_id", magangId, prdPayload);
      if (!prdUpdated) {
        prdPayload.periode_id = generateNextId("periodeMagang", "periode_id", "PRD-", 3);
        appendSheetObject("periodeMagang", prdPayload);
      }
    }

    // Penempatan Magang
    if (data.divisi_id) {
      var pnmPayload = {
        magang_id: magangId,
        divisi_id: data.divisi_id,
        pembimbing_lapangan_id: data.pembimbing_lapangan_id || "",
        pembimbing_kampus_id: data.pembimbing_kampus_id || "",
        tanggal_mulai: data.periode_mulai || todayStr(),
        tanggal_selesai: data.periode_selesai || "",
        status_penempatan: data.status_penempatan || "Aktif",
        catatan_mutasi: data.catatan_mutasi || "Penempatan awal oleh HR"
      };
      var pnmUpdated = data.penempatan_id
        ? updateSheetRowByKey("penempatan_magang", "penempatan_id", data.penempatan_id, pnmPayload)
        : updateSheetRowByKey("penempatan_magang", "magang_id", magangId, pnmPayload);
      if (!pnmUpdated) {
        pnmPayload.penempatan_id = generateNextId("penempatan_magang", "penempatan_id", "PNM-", 3);
        appendSheetObject("penempatan_magang", pnmPayload);
      }
    }

    // Opsional: Terbitkan Surat Balasan sekaligus
    if (data.terbitkan_surat_balasan) {
      var srtId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
      appendSheetObject("surat_menyurat", {
        surat_id: srtId,
        magang_id: magangId,
        pencairan_id: "",
        tanggal_request: todayStr(),
        jenis_surat: data.jenis_surat_balasan || "Balasan",
        nomor_surat: data.nomor_surat_balasan || "",
        status_surat: "Terbit",
        tujuan_surat: data.tujuan_surat_balasan || ("Pimpinan " + (data.asal_instansi || "")),
        link_file_pdf: data.link_surat_balasan || "",
        diunduh_at: ""
      });
    }

    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminMutatePlacement(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (data.old_penempatan_id) {
      updateSheetRowByKey("penempatan_magang", "penempatan_id", data.old_penempatan_id, {
        status_penempatan: "Mutasi",
        tanggal_selesai: data.tanggal_mulai || todayStr()
      });
    }
    var newId = generateNextId("penempatan_magang", "penempatan_id", "PNM-", 3);
    appendSheetObject("penempatan_magang", {
      penempatan_id: newId,
      magang_id: data.magang_id,
      divisi_id: data.divisi_id,
      pembimbing_lapangan_id: data.pembimbing_lapangan_id || "",
      pembimbing_kampus_id: data.pembimbing_kampus_id || "",
      tanggal_mulai: data.tanggal_mulai || todayStr(),
      tanggal_selesai: data.tanggal_selesai || "",
      status_penempatan: "Aktif",
      catatan_mutasi: data.catatan_mutasi || "Mutasi departemen / pembimbing"
    });

    var divObj = readSheetObjects("ref_divisi").filter(function(d) { return d.divisi_id === data.divisi_id; })[0];
    var pbObj = readSheetObjects("ref_pembimbing").filter(function(p) { return p.pembimbing_id === data.pembimbing_lapangan_id; })[0];
    updateSheetRowByKey("peserta_magang", "magang_id", data.magang_id, {
      Departemen: divObj ? divObj.nama_divisi : undefined,
      Section: data.section || undefined,
      Pic_Departement: pbObj ? pbObj.nama_lengkap : undefined
    });

    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminExtendPeriod(data) {
  if (!data.periode_id || !data.periode_selesai) {
    return jsonResponse({ success: false, message: "periode_id dan periode_selesai wajib diisi." });
  }
  updateSheetRowByKey("periodeMagang", "periode_id", data.periode_id, {
    periode_selesai: data.periode_selesai,
    durasi_hari: Number(data.durasi_hari || 0),
    status_magang: data.status_magang || "Aktif",
    keterangan_status: data.keterangan_status || ("Diperpanjang hingga " + data.periode_selesai)
  });
  if (data.active_penempatan_id) {
    updateSheetRowByKey("penempatan_magang", "penempatan_id", data.active_penempatan_id, {
      tanggal_selesai: data.periode_selesai
    });
  }
  return handleGetAdminBundle();
}

function handleAdminSaveUangSaku(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var ss = getSS();
    var sheet = ss.getSheetByName("uangSaku");
    var pencairanId = data.pencairan_id;
    var suratId = data.surat_id || "";

    // Sinkronkan status_bayar dengan 8 tahap progress_bayar Pani Payment
    var progressBayar = data.progress_bayar || "";
    var statusBayar = data.status_bayar || "Draft";
    if (progressBayar === "Transfer") statusBayar = "Dibayar";
    else if (progressBayar === "Waiting For Payment") statusBayar = "Siap Bayar";
    else if (!progressBayar) {
      if (statusBayar === "Dibayar") progressBayar = "Transfer";
      else if (statusBayar === "Siap Bayar") progressBayar = "Waiting For Payment";
      else progressBayar = "Submit HR Admin";
    }

    // Jika status Dibayar / Progress Transfer & belum ada surat Tanda Terima, terbitkan otomatis
    if (statusBayar === "Dibayar" && !suratId && data.auto_create_receipt !== false) {
      suratId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
      var periodeTag = String(data.periode_bulan || todayStr().slice(0, 7));
      appendSheetObject("surat_menyurat", {
        surat_id: suratId,
        magang_id: data.magang_id,
        pencairan_id: pencairanId || "PENDING",
        tanggal_request: data.tanggal_bayar || todayStr(),
        jenis_surat: "Tanda Terima Uang Saku",
        nomor_surat: data.nomor_kwitansi || ("KW-" + periodeTag + "-" + suratId.replace("SRT-", "")),
        status_surat: "Terbit",
        tujuan_surat: "Arsip Keuangan & " + (data.nama_lengkap || data.magang_id),
        link_file_pdf: data.link_kwitansi || "",
        diunduh_at: ""
      });
    }

    var rowObj = {
      magang_id: data.magang_id,
      periode_bulan: data.periode_bulan,
      tarif_per_hari: Number(data.tarif_per_hari || 0),
      hari_hadir_valid: Number(data.hari_hadir_valid || 0),
      biaya_makan: Number(data.biaya_makan || 0),
      biaya_mcu: Number(data.biaya_mcu || 0),
      potongan: Number(data.potongan || 0),
      tanggal_bayar: statusBayar === "Dibayar" ? (data.tanggal_bayar || todayStr()) : (data.tanggal_bayar || ""),
      metode_bayar: data.metode_bayar || "Transfer",
      status_bayar: statusBayar,
      surat_id: suratId,
      catatan_bayar: data.catatan_bayar || "",
      nomor_pani_payment: data.nomor_pani_payment || "",
      progress_bayar: progressBayar,
      company: data.company || "GSM",
      program_magang: data.program_magang || "",
      departemen_bayar: data.departemen_bayar || "",
      submit_hr_date: data.submit_hr_date || todayStr(),
      kategori_bayar: data.kategori_bayar || "Uang Saku"
    };

    if (pencairanId) {
      updateSheetRowByKey("uangSaku", "pencairan_id", pencairanId, rowObj);
    } else {
      pencairanId = generateNextId("uangSaku", "pencairan_id", "PYR-", 3);
      rowObj.pencairan_id = pencairanId;
      var newRow = appendSheetObject("uangSaku", rowObj);
      // Pasang formula total_bayar pada kolom I (kolom 9) agar konsisten dengan Excel
      if (sheet) {
        sheet.getRange(newRow, 9).setFormula("=(D" + newRow + "*E" + newRow + ")+F" + newRow + "+G" + newRow + "-H" + newRow);
      }
      if (suratId) {
        updateSheetRowByKey("surat_menyurat", "surat_id", suratId, { pencairan_id: pencairanId });
      }
    }

    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminPublishSurat(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (data.surat_id) {
      updateSheetRowByKey("surat_menyurat", "surat_id", data.surat_id, {
        jenis_surat: data.jenis_surat,
        nomor_surat: data.nomor_surat,
        status_surat: data.status_surat || "Terbit",
        tujuan_surat: data.tujuan_surat,
        link_file_pdf: data.link_file_pdf,
        pencairan_id: data.pencairan_id
      });
    } else {
      var newId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
      appendSheetObject("surat_menyurat", {
        surat_id: newId,
        magang_id: data.magang_id,
        pencairan_id: data.pencairan_id || "",
        tanggal_request: todayStr(),
        jenis_surat: data.jenis_surat || "Balasan",
        nomor_surat: data.nomor_surat || "",
        status_surat: data.status_surat || "Terbit",
        tujuan_surat: data.tujuan_surat || "",
        link_file_pdf: data.link_file_pdf || "",
        diunduh_at: ""
      });
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminCloseInternship(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var magangId = data.magang_id;
    if (!magangId) return jsonResponse({ success: false, message: "magang_id wajib diisi." });

    updateSheetRowByKey("periodeMagang", "magang_id", magangId, {
      status_magang: "Selesai",
      keterangan_status: data.keterangan_status || ("Selesai & terbit sertifikat pada " + todayStr())
    });

    // Tutup penempatan aktif
    var placements = readSheetObjects("penempatan_magang").filter(function(x) {
      return x.magang_id === magangId && x.status_penempatan === "Aktif";
    });
    placements.forEach(function(pl) {
      updateSheetRowByKey("penempatan_magang", "penempatan_id", pl.penempatan_id, {
        status_penempatan: "Selesai"
      });
    });

    if (data.link_sertifikat) {
      updateSheetRowByKey("penilaian", "magang_id", magangId, {
        link_sertifikat: data.link_sertifikat
      });
    }

    if (data.surat_id) {
      updateSheetRowByKey("surat_menyurat", "surat_id", data.surat_id, {
        nomor_surat: data.nomor_surat,
        status_surat: "Terbit",
        tujuan_surat: data.tujuan_surat,
        link_file_pdf: data.link_sertifikat
      });
    } else if (data.terbitkan_sertifikat !== false) {
      var srtId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
      appendSheetObject("surat_menyurat", {
        surat_id: srtId,
        magang_id: magangId,
        pencairan_id: "",
        tanggal_request: todayStr(),
        jenis_surat: data.jenis_surat || "Sertifikat",
        nomor_surat: data.nomor_surat || "",
        status_surat: "Terbit",
        tujuan_surat: data.tujuan_surat || "",
        link_file_pdf: data.link_sertifikat || "",
        diunduh_at: ""
      });
    }

    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminSaveDivision(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (data.divisi_id) {
      updateSheetRowByKey("ref_divisi", "divisi_id", data.divisi_id, {
        nama_divisi: data.nama_divisi,
        unit_kerja: data.unit_kerja,
        lokasi: data.lokasi,
        kuota_maks: Number(data.kuota_maks || 1)
      });
    } else {
      var newId = generateNextId("ref_divisi", "divisi_id", "DIV-", 2);
      var newRow = appendSheetObject("ref_divisi", {
        divisi_id: newId,
        nama_divisi: data.nama_divisi,
        unit_kerja: data.unit_kerja || "",
        lokasi: data.lokasi || "",
        kuota_maks: Number(data.kuota_maks || 2)
      });
      var sheet = getSS().getSheetByName("ref_divisi");
      if (sheet) {
        sheet.getRange(newRow, 6).setFormula('=COUNTIFS(penempatan_magang!$C$2:$C$1000, A' + newRow + ', penempatan_magang!$H$2:$H$1000, "Aktif")');
        sheet.getRange(newRow, 7).setFormula('=IF(F' + newRow + '>=E' + newRow + ', "Penuh", "Buka")');
      }
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function deleteSheetRowByKey(sheetName, keyColumn, keyValue) {
  var ss = getSS();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return false;
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return false;
  var headers = data[0].map(function(h) { return String(h).trim(); });
  var keyIdx = headers.indexOf(keyColumn);
  if (keyIdx === -1) return false;
  var targetKey = String(keyValue || "").trim().toLowerCase();
  for (var r = data.length - 1; r >= 1; r--) {
    if (String(data[r][keyIdx]).trim().toLowerCase() === targetKey) {
      sheet.deleteRow(r + 1);
      return true;
    }
  }
  return false;
}

function handleAdminSaveBiodata(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var year = new Date().getFullYear();
    var magangId = data.magang_id || generateNextId("peserta_magang", "magang_id", "MGN-" + year + "-", 3);
    var fields = {
      magang_id: magangId,
      nama_lengkap: data.nama_lengkap || "",
      nim_nis: data.nim_nis || "",
      no_wa: data.no_wa || "",
      email: data.email || "",
      "Doh/Mulai": data.doh_mulai || "",
      Asal: data.asal || "",
      AlamatLengkap: data.alamat_lengkap || "",
      asal_instansi: data.asal_instansi || "",
      prodi: data.prodi || "",
      "LokasiUniversitas/Sekolah": data.lokasi_instansi || "",
      picSekolah: data.pic_sekolah || "",
      JenisMagang: data.jenis_magang || "",
      Departemen: data.departemen || "",
      Section: data.section || "",
      Pic_Departement: data.pic_departemen || "",
      "Nomor Surat": data.nomor_surat || "",
      no_rekening: data.no_rekening || "",
      fakultas: data.fakultas || ""
    };

    var updated = updateSheetRowByKey("peserta_magang", "magang_id", magangId, fields);
    if (!updated) {
      appendSheetObject("peserta_magang", fields);
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminDeleteBiodata(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (!data.magang_id) return jsonResponse({ success: false, message: "magang_id wajib diisi." });
    deleteSheetRowByKey("peserta_magang", "magang_id", data.magang_id);
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleBulkAdminUpdate(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var op = String(data.op || "").trim();
    var ids = Array.isArray(data.ids) ? data.ids : [];
    var u = data.updates || {};
    var updated = 0;
    var skipped = [];
    var ss = getSS();
    var divList = readSheetObjects("ref_divisi");
    var pbList = readSheetObjects("ref_pembimbing");

    var findDiv = function(id) { return divList.filter(function(d) { return d.divisi_id === id; })[0] || null; };
    var findPb = function(id) { return pbList.filter(function(p) { return p.pembimbing_id === id; })[0] || null; };

    if (!ids.length) {
      return jsonResponse({ success: false, message: "Tidak ada item yang dipilih." });
    }

    if (op === "biodataUpdate") {
      var patch = {};
      if (u.Departemen) patch.Departemen = u.Departemen;
      if (u.Section) patch.Section = u.Section;
      if (u.JenisMagang) patch.JenisMagang = u.JenisMagang;
      if (u.asal_instansi) patch.asal_instansi = u.asal_instansi;
      if (u.fakultas) patch.fakultas = u.fakultas;
      if (u.prodi) patch.prodi = u.prodi;
      if (u["LokasiUniversitas/Sekolah"]) patch["LokasiUniversitas/Sekolah"] = u["LokasiUniversitas/Sekolah"];
      if (u.picSekolah) patch.picSekolah = u.picSekolah;
      if (u.Asal) patch.Asal = u.Asal;
      if (u["Doh/Mulai"]) patch["Doh/Mulai"] = u["Doh/Mulai"];
      if (Object.keys(patch).length > 0) {
        ids.forEach(function(id) {
          if (updateSheetRowByKey("peserta_magang", "magang_id", id, patch)) updated++;
        });
      }
    } else if (op === "biodataDelete") {
      ids.forEach(function(id) {
        if (deleteSheetRowByKey("peserta_magang", "magang_id", id)) updated++;
      });
    } else if (op === "seleksiUpdate") {
      var selPatch = {};
      if (u.status_seleksi) selPatch.status_seleksi = u.status_seleksi;
      if (u.divisi_id) selPatch.divisi_id = u.divisi_id;
      if (u.catatan_admin !== undefined && u.catatan_admin !== "") selPatch.catatan_admin = u.catatan_admin;
      ids.forEach(function(id) {
        if (updateSheetRowByKey("pendaftaran", "daftar_id", id, selPatch)) updated++;
      });
    } else if (op === "placementUpdate") {
      var divObj = u.divisi_id ? findDiv(u.divisi_id) : null;
      var pbObj = u.pembimbing_lapangan_id ? findPb(u.pembimbing_lapangan_id) : null;
      ids.forEach(function(magangId) {
        var prdRows = readSheetObjects("periodeMagang").filter(function(x) { return x.magang_id === magangId; });
        var prd = prdRows[0] || null;
        if (u.periode_mulai || u.periode_selesai || u.status_magang) {
          var pmStart = u.periode_mulai || (prd ? prd.periode_mulai : todayStr());
          var pmEnd = u.periode_selesai || (prd ? prd.periode_selesai : "");
          var dur = prd ? Number(prd.durasi_hari || 0) : 0;
          if (pmStart && pmEnd) {
            dur = Math.max(1, Math.round((new Date(pmEnd) - new Date(pmStart)) / (1000 * 60 * 60 * 24)));
          }
          var prdObj = {
            magang_id: magangId,
            periode_mulai: pmStart,
            periode_selesai: pmEnd,
            status_magang: u.status_magang || (prd ? prd.status_magang : "Aktif"),
            durasi_hari: dur,
            keterangan_status: u.catatan_mutasi || (prd ? prd.keterangan_status : "Bulk update oleh HR")
          };
          if (prd) updateSheetRowByKey("periodeMagang", "periode_id", prd.periode_id, prdObj);
          else {
            prdObj.periode_id = generateNextId("periodeMagang", "periode_id", "PRD-", 3);
            appendSheetObject("periodeMagang", prdObj);
          }
        }
        var pnmRows = readSheetObjects("penempatan_magang").filter(function(x) { return x.magang_id === magangId; });
        var pnm = pnmRows.filter(function(x) { return x.status_penempatan === "Aktif" || x.status_penempatan === "Draft"; })[0] || pnmRows[pnmRows.length - 1] || null;
        if (u.divisi_id || u.pembimbing_lapangan_id || u.pembimbing_kampus_id || u.status_penempatan || u.periode_mulai || u.periode_selesai) {
          var pnmPatch = {
            magang_id: magangId,
            divisi_id: u.divisi_id || (pnm ? pnm.divisi_id : ""),
            pembimbing_lapangan_id: u.pembimbing_lapangan_id || (pnm ? pnm.pembimbing_lapangan_id : ""),
            pembimbing_kampus_id: u.pembimbing_kampus_id || (pnm ? pnm.pembimbing_kampus_id : ""),
            tanggal_mulai: u.periode_mulai || (pnm ? pnm.tanggal_mulai : todayStr()),
            tanggal_selesai: u.periode_selesai || (pnm ? pnm.tanggal_selesai : ""),
            status_penempatan: u.status_penempatan || (pnm ? pnm.status_penempatan : "Aktif"),
            catatan_mutasi: u.catatan_mutasi || (pnm ? pnm.catatan_mutasi : "Bulk update HR")
          };
          if (pnm) updateSheetRowByKey("penempatan_magang", "penempatan_id", pnm.penempatan_id, pnmPatch);
          else {
            pnmPatch.penempatan_id = generateNextId("penempatan_magang", "penempatan_id", "PNM-", 3);
            appendSheetObject("penempatan_magang", pnmPatch);
          }
        }
        var pesPatch = {};
        if (divObj) pesPatch.Departemen = divObj.nama_divisi;
        if (pbObj) pesPatch.Pic_Departement = pbObj.nama_lengkap;
        if (u.periode_mulai) pesPatch["Doh/Mulai"] = u.periode_mulai;
        if (Object.keys(pesPatch).length > 0) updateSheetRowByKey("peserta_magang", "magang_id", magangId, pesPatch);
        if (u.terbitkan_surat_balasan) {
          var srtId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
          appendSheetObject("surat_menyurat", {
            surat_id: srtId,
            magang_id: magangId,
            pencairan_id: "",
            tanggal_request: todayStr(),
            jenis_surat: "Balasan",
            nomor_surat: u.nomor_surat_prefix ? u.nomor_surat_prefix.replace("{SEQ}", String(updated + 1).padStart(3, "0")) : (srtId.replace("SRT-", "") + "/HRD-BAL/" + new Date().getFullYear()),
            status_surat: "Terbit",
            tujuan_surat: u.tujuan_surat_balasan || ("Pimpinan Instansi"),
            link_file_pdf: "",
            diunduh_at: ""
          });
        }
        updated++;
      });
    } else if (op === "mutate") {
      var mDiv = u.divisi_id ? findDiv(u.divisi_id) : null;
      var mPb = u.pembimbing_lapangan_id ? findPb(u.pembimbing_lapangan_id) : null;
      ids.forEach(function(magangId) {
        var activePnm = readSheetObjects("penempatan_magang").filter(function(x) {
          return x.magang_id === magangId && x.status_penempatan === "Aktif";
        })[0] || null;
        if (activePnm) {
          updateSheetRowByKey("penempatan_magang", "penempatan_id", activePnm.penempatan_id, {
            status_penempatan: "Mutasi",
            tanggal_selesai: u.tanggal_mulai || todayStr()
          });
        }
        var newId = generateNextId("penempatan_magang", "penempatan_id", "PNM-", 3);
        appendSheetObject("penempatan_magang", {
          penempatan_id: newId,
          magang_id: magangId,
          divisi_id: u.divisi_id || (activePnm ? activePnm.divisi_id : ""),
          pembimbing_lapangan_id: u.pembimbing_lapangan_id || (activePnm ? activePnm.pembimbing_lapangan_id : ""),
          pembimbing_kampus_id: activePnm ? (activePnm.pembimbing_kampus_id || "") : "",
          tanggal_mulai: u.tanggal_mulai || todayStr(),
          tanggal_selesai: activePnm ? (activePnm.tanggal_selesai || "") : "",
          status_penempatan: "Aktif",
          catatan_mutasi: u.catatan_mutasi || "Mutasi massal oleh HR"
        });
        var pp = {};
        if (mDiv) pp.Departemen = mDiv.nama_divisi;
        if (u.section) pp.Section = u.section;
        if (mPb) pp.Pic_Departement = mPb.nama_lengkap;
        if (Object.keys(pp).length > 0) updateSheetRowByKey("peserta_magang", "magang_id", magangId, pp);
        updated++;
      });
    } else if (op === "extend") {
      ids.forEach(function(magangId) {
        var prd = readSheetObjects("periodeMagang").filter(function(x) { return x.magang_id === magangId; })[0] || null;
        if (!prd) { skipped.push(magangId); return; }
        var dur = Math.max(1, Math.round((new Date(u.periode_selesai) - new Date(prd.periode_mulai)) / (1000 * 60 * 60 * 24)));
        updateSheetRowByKey("periodeMagang", "periode_id", prd.periode_id, {
          periode_selesai: u.periode_selesai,
          durasi_hari: dur,
          status_magang: "Aktif",
          keterangan_status: u.keterangan_status || ("Diperpanjang massal s.d. " + u.periode_selesai)
        });
        var activePnm = readSheetObjects("penempatan_magang").filter(function(x) {
          return x.magang_id === magangId && x.status_penempatan === "Aktif";
        })[0] || null;
        if (activePnm) {
          updateSheetRowByKey("penempatan_magang", "penempatan_id", activePnm.penempatan_id, {
            tanggal_selesai: u.periode_selesai
          });
        }
        updated++;
      });
    } else if (op === "scheduleAdd") {
      ids.forEach(function(magangId) {
        var jdwId = generateNextId("jadwal_kegiatan", "jadwal_id", "JDW-", 3);
        appendSheetObject("jadwal_kegiatan", {
          jadwal_id: jdwId,
          magang_id: magangId,
          nama_kegiatan: u.nama_kegiatan || "Agenda Bersama",
          kategori: u.kategori || "Pelatihan",
          tanggal_mulai: u.tanggal_mulai || todayStr(),
          tanggal_selesai: u.tanggal_selesai || u.tanggal_mulai || todayStr(),
          pic: u.pic || "",
          status: u.status || "Terjadwal",
          lokasi_link: u.lokasi_link || "",
          catatan: u.catatan || ""
        });
        updated++;
      });
    } else if (op === "uangSakuUpdate") {
      var allUs = readSheetObjects("uangSaku");
      var allLogs = readSheetObjects("logbook");
      ids.forEach(function(pid) {
        var rec = allUs.filter(function(x) { return x.pencairan_id === pid; })[0];
        if (!rec) { skipped.push(pid); return; }
        var patchUs = {};
        if (u.progress_bayar) {
          patchUs.progress_bayar = u.progress_bayar;
          patchUs.status_bayar = u.progress_bayar === "Transfer" ? "Dibayar" : (u.progress_bayar === "Waiting For Payment" ? "Siap Bayar" : "Draft");
        }
        if (u.company) patchUs.company = u.company;
        if (u.kategori_bayar) patchUs.kategori_bayar = u.kategori_bayar;
        if (u.metode_bayar) patchUs.metode_bayar = u.metode_bayar;
        if (u.tarif_per_hari !== undefined && u.tarif_per_hari !== "") patchUs.tarif_per_hari = Number(u.tarif_per_hari);
        if (u.biaya_makan !== undefined && u.biaya_makan !== "") patchUs.biaya_makan = Number(u.biaya_makan);
        if (u.biaya_mcu !== undefined && u.biaya_mcu !== "") patchUs.biaya_mcu = Number(u.biaya_mcu);
        if (u.potongan !== undefined && u.potongan !== "") patchUs.potongan = Number(u.potongan);
        if (u.submit_hr_date) patchUs.submit_hr_date = u.submit_hr_date;
        if (u.tanggal_bayar) patchUs.tanggal_bayar = u.tanggal_bayar;
        if (u.catatan_bayar !== undefined && u.catatan_bayar !== "") patchUs.catatan_bayar = u.catatan_bayar;
        if (u.sync_logbook) {
          var validCnt = allLogs.filter(function(l) {
            return l.magang_id === rec.magang_id &&
              String(l.tanggal || "").indexOf(String(rec.periode_bulan || "")) === 0 &&
              l.status_verifikasi === "Disetujui";
          }).length;
          patchUs.hari_hadir_valid = validCnt;
        }
        if ((patchUs.status_bayar === "Dibayar") && !rec.surat_id) {
          var newSrtId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
          var perTag = String(rec.periode_bulan || todayStr().slice(0, 7));
          appendSheetObject("surat_menyurat", {
            surat_id: newSrtId,
            magang_id: rec.magang_id,
            pencairan_id: pid,
            tanggal_request: patchUs.tanggal_bayar || todayStr(),
            jenis_surat: "Tanda Terima Uang Saku",
            nomor_surat: "KW-" + perTag + "-" + newSrtId.replace("SRT-", ""),
            status_surat: "Terbit",
            tujuan_surat: "Arsip Keuangan & " + rec.magang_id,
            link_file_pdf: "",
            diunduh_at: ""
          });
          patchUs.surat_id = newSrtId;
          if (!patchUs.tanggal_bayar) patchUs.tanggal_bayar = todayStr();
        }
        updateSheetRowByKey("uangSaku", "pencairan_id", pid, patchUs);
        updated++;
      });
    } else if (op === "closeInternship") {
      var allNil = readSheetObjects("penilaian");
      ids.forEach(function(magangId, idx) {
        var nil = allNil.filter(function(n) { return n.magang_id === magangId; })[0];
        if (!nil && u.require_nilai !== false) { skipped.push(magangId); return; }
        updateSheetRowByKey("periodeMagang", "magang_id", magangId, {
          status_magang: "Selesai",
          keterangan_status: u.keterangan_status || ("Selesai & terbit sertifikat massal (" + todayStr() + ")")
        });
        readSheetObjects("penempatan_magang").filter(function(x) {
          return x.magang_id === magangId && x.status_penempatan === "Aktif";
        }).forEach(function(pl) {
          updateSheetRowByKey("penempatan_magang", "penempatan_id", pl.penempatan_id, { status_penempatan: "Selesai" });
        });
        if (u.link_sertifikat && nil) {
          updateSheetRowByKey("penilaian", "magang_id", magangId, { link_sertifikat: u.link_sertifikat });
        }
        var srtId = generateNextId("surat_menyurat", "surat_id", "SRT-", 3);
        var seq = String((Number(u.start_seq || 1)) + idx).padStart(3, "0");
        var nomor = u.nomor_prefix
          ? u.nomor_prefix.replace("{SEQ}", seq)
          : (seq + "/HR-SRT/" + new Date().getFullYear());
        appendSheetObject("surat_menyurat", {
          surat_id: srtId,
          magang_id: magangId,
          pencairan_id: "",
          tanggal_request: todayStr(),
          jenis_surat: u.jenis_surat || "Sertifikat",
          nomor_surat: nomor,
          status_surat: "Terbit",
          tujuan_surat: u.tujuan_surat || "",
          link_file_pdf: u.link_sertifikat || "",
          diunduh_at: ""
        });
        updated++;
      });
    } else {
      return jsonResponse({ success: false, message: "Operasi bulk tidak dikenali: " + op });
    }

    writeAuditLog("bulkAdminUpdate:" + op, "Admin HR", "BULK", ids.join(","), "Updated=" + updated + ", Skipped=" + skipped.length);
    var resBundle = JSON.parse(handleGetAdminBundle().getContent());
    resBundle.updated = updated;
    resBundle.skipped = skipped;
    return jsonResponse(resBundle);
  } finally {
    lock.releaseLock();
  }
}

function handleAdminSaveSchedule(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var jdwId = generateNextId("jadwal_kegiatan", "jadwal_id", "JDW-", 3);
    appendSheetObject("jadwal_kegiatan", {
      jadwal_id: jdwId,
      magang_id: data.magang_id,
      nama_kegiatan: data.nama_kegiatan,
      kategori: data.kategori || "Onboarding",
      tanggal_mulai: data.tanggal_mulai || todayStr(),
      tanggal_selesai: data.tanggal_selesai || data.tanggal_mulai || todayStr(),
      pic: data.pic || "",
      status: data.status || "Terjadwal",
      lokasi_link: data.lokasi_link || "",
      catatan: data.catatan || ""
    });
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

// ==============================================================================
// HANDLERS — WORKFLOW MENTOR (PEMBIMBING)
// ==============================================================================

function handleGetMentorBundle(pembimbingId) {
  // Kembalikan bundle lengkap agar mentor dapat melihat semua bimbingan & relasinya
  var adminBundle = handleGetAdminBundle();
  return adminBundle;
}

function handleMentorSaveOnboarding(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (data.penempatan_id && data.catatan_mutasi !== undefined) {
      updateSheetRowByKey("penempatan_magang", "penempatan_id", data.penempatan_id, {
        catatan_mutasi: data.catatan_mutasi
      });
    }
    if (data.jadwal_id) {
      updateSheetRowByKey("jadwal_kegiatan", "jadwal_id", data.jadwal_id, {
        status: data.status || "Selesai",
        lokasi_link: data.lokasi_link,
        catatan: data.catatan
      });
    } else if (data.nama_kegiatan) {
      var jdwId = generateNextId("jadwal_kegiatan", "jadwal_id", "JDW-", 3);
      appendSheetObject("jadwal_kegiatan", {
        jadwal_id: jdwId,
        magang_id: data.magang_id,
        nama_kegiatan: data.nama_kegiatan,
        kategori: data.kategori || "Onboarding",
        tanggal_mulai: data.tanggal_mulai || todayStr(),
        tanggal_selesai: data.tanggal_selesai || data.tanggal_mulai || todayStr(),
        pic: data.pembimbing_id || "",
        status: data.status || "Terjadwal",
        lokasi_link: data.lokasi_link || "",
        catatan: data.catatan || ""
      });
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleMentorReviewLogbook(data) {
  if (!data.log_id) return jsonResponse({ success: false, message: "log_id wajib diisi." });
  var status = data.status_verifikasi || "Pending";
  if (status === "Revisi" && !String(data.komentar_review || "").trim()) {
    return jsonResponse({ success: false, message: "Komentar review wajib diisi saat meminta Revisi." });
  }
  updateSheetRowByKey("logbook", "log_id", data.log_id, {
    status_verifikasi: status,
    pembimbing_id: data.pembimbing_id || undefined,
    komentar_review: data.komentar_review || ""
  });
  return handleGetAdminBundle();
}

function handleMentorSaveEvaluationSchedule(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (data.jadwal_id) {
      updateSheetRowByKey("jadwal_kegiatan", "jadwal_id", data.jadwal_id, {
        nama_kegiatan: data.nama_kegiatan,
        kategori: data.kategori,
        tanggal_mulai: data.tanggal_mulai,
        tanggal_selesai: data.tanggal_selesai,
        status: data.status,
        lokasi_link: data.lokasi_link,
        catatan: data.catatan
      });
    } else {
      var jdwId = generateNextId("jadwal_kegiatan", "jadwal_id", "JDW-", 3);
      appendSheetObject("jadwal_kegiatan", {
        jadwal_id: jdwId,
        magang_id: data.magang_id,
        nama_kegiatan: data.nama_kegiatan || "Evaluasi Tengah Periode",
        kategori: data.kategori || "Evaluasi",
        tanggal_mulai: data.tanggal_mulai || todayStr(),
        tanggal_selesai: data.tanggal_selesai || data.tanggal_mulai || todayStr(),
        pic: data.pembimbing_id || "",
        status: data.status || "Selesai",
        lokasi_link: data.lokasi_link || "",
        catatan: data.catatan || ""
      });
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleMentorSavePenilaian(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var d = Number(data.nilai_disiplin || 0);
    var t = Number(data.nilai_teknis || 0);
    var k = Number(data.nilai_komunikasi || 0);
    var akhir = Math.round(((d + t + k) / 3) * 10) / 10;

    var predikat = akhir >= 91 ? "A" : (akhir >= 76 ? "B" : (akhir >= 61 ? "C" : (akhir >= 51 ? "D" : "E")));
    var payload = {
      magang_id: data.magang_id,
      pembimbing_id: data.pembimbing_id || "",
      nilai_disiplin: d,
      nilai_teknis: t,
      nilai_komunikasi: k,
      nilai_akhir: akhir,
      catatan_akhir: data.catatan_akhir || "",
      skor_12_kriteria_json: data.skor_12_kriteria_json || "",
      predikat_huruf: predikat,
      rekomendasi_kelulusan: data.rekomendasi_kelulusan || (akhir >= 76 ? "Lulus" : "Perlu Pembinaan")
    };

    var updated = data.nilai_id
      ? updateSheetRowByKey("penilaian", "nilai_id", data.nilai_id, payload)
      : updateSheetRowByKey("penilaian", "magang_id", data.magang_id, payload);

    if (!updated) {
      payload.nilai_id = generateNextId("penilaian", "nilai_id", "NIL-", 3);
      payload.link_sertifikat = "";
      appendSheetObject("penilaian", payload);
    }
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

// ==============================================================================
// HANDLERS — FORMULIR PERMINTAAN ANAK MAGANG (PBT-FRM-IR-08-00)
// ==============================================================================

function ensurePermintaanSheet() {
  var ss = getSS();
  var sheet = ss.getSheetByName("permintaan_magang");
  if (!sheet) {
    sheet = ss.insertSheet("permintaan_magang");
    sheet.appendRow(DB_SCHEMA.permintaan_magang.headers);
  }
  return sheet;
}

function handleSubmitPermintaanMagang(data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    ensurePermintaanSheet();
    var year = new Date().getFullYear();
    var reqId = generateNextId("permintaan_magang", "request_id", "REQ-" + year + "-", 3);
    var ttdUrl = "";
    if (data.signature_pemohon && String(data.signature_pemohon).indexOf("data:image/") === 0) {
      ttdUrl = uploadBase64ToDrive(data.signature_pemohon, "TTD_REQ_" + reqId + ".png", "image/png", "02_TTD_Digital_Mentor");
    }
    appendSheetObject("permintaan_magang", {
      request_id: reqId,
      tanggal_pengajuan: data.tanggal_pengajuan || todayStr(),
      pembimbing_id: data.pembimbing_id || "",
      nama_pemohon: data.nama_pemohon || "",
      jabatan_pemohon: data.jabatan_pemohon || "",
      departemen: data.departemen || "",
      jurusan: data.jurusan || "",
      pendidikan: data.pendidikan || "",
      jumlah_dibutuhkan: Number(data.jumlah_dibutuhkan || 1),
      periode_bulan_list: Array.isArray(data.periode_bulan_list) ? data.periode_bulan_list.join(",") : String(data.periode_bulan_list || ""),
      calon_nama: data.calon_nama || "-",
      calon_jurusan_institusi: data.calon_jurusan_institusi || "-",
      calon_hp: data.calon_hp || "-",
      calon_lama: data.calon_lama || "-",
      manfaat: data.manfaat || "",
      jabatan_pengaju_label: data.jabatan_pengaju_label || "Superintendent",
      nama_kadep: data.nama_kadep || "",
      tanggal_disetujui_kadep: data.tanggal_disetujui_kadep || "",
      nama_hr: "",
      tanggal_diketahui_hr: "",
      status_request: "Diajukan",
      catatan_hr: "",
      link_ttd_pemohon: ttdUrl
    });
    writeAuditLog("submitPermintaanMagang", "Mentor/User", "permintaan_magang", reqId, (data.departemen || "") + " (" + (data.jumlah_dibutuhkan || 1) + " orang)");
    return handleGetAdminBundle();
  } finally {
    lock.releaseLock();
  }
}

function handleAdminReviewPermintaanMagang(data) {
  if (!data.request_id) return jsonResponse({ success: false, message: "request_id wajib diisi." });
  ensurePermintaanSheet();
  updateSheetRowByKey("permintaan_magang", "request_id", data.request_id, {
    status_request: data.status_request || "Disetujui HR",
    nama_hr: data.nama_hr || "",
    tanggal_diketahui_hr: data.tanggal_diketahui_hr || todayStr(),
    catatan_hr: data.catatan_hr || ""
  });
  writeAuditLog("adminReviewPermintaanMagang", "Admin HR", "permintaan_magang", data.request_id, data.status_request || "Disetujui HR");
  return handleGetAdminBundle();
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==============================================================================
// GENERATOR SETTING & OPTIMASI DATABASE SPREADSHEET (1-KLIK & NON-DESTRUKTIF)
// ==============================================================================
// Cara pakai langsung dari Google Spreadsheet:
// 1. Reload Spreadsheet -> akan muncul menu "⚙️ Portal Magang L&D" di toolbar atas.
// 2. Pilih "🚀 Setup / Optimasi Database (Aman)" untuk membuat/melengkapi seluruh
//    14 sheet, header, validasi dropdown, format angka/tanggal/teks, warna status,
//    rumus otomatis, dashboard Calc_Data, dan subfolder Google Drive.
// Atau jalankan fungsi `setupDatabase()` langsung dari editor Apps Script!
// ==============================================================================

var DB_SCHEMA = {
  ref_divisi: {
    color: "#00625b",
    headers: ["divisi_id", "nama_divisi", "unit_kerja", "lokasi", "kuota_maks", "kuota_terpakai", "status_buka"],
    widths: { divisi_id: 95, nama_divisi: 210, unit_kerja: 180, lokasi: 170, kuota_maks: 100, kuota_terpakai: 115, status_buka: 105 },
    textCols: ["divisi_id"],
    validations: { status_buka: ["Buka", "Penuh"] },
    statusCol: "status_buka"
  },
  ref_pembimbing: {
    color: "#00625b",
    headers: ["pembimbing_id", "nama_lengkap", "peran", "divisi_id", "email", "no_wa"],
    widths: { pembimbing_id: 115, nama_lengkap: 210, peran: 100, divisi_id: 95, email: 220, no_wa: 145 },
    textCols: ["pembimbing_id", "divisi_id", "no_wa"],
    validations: { peran: ["Lapangan", "Kampus"] },
    rangeValidations: { divisi_id: "ref_divisi!$A$2:$A$100" }
  },
  peserta_magang: {
    color: "#903f00",
    headers: [
      "magang_id", "nama_lengkap", "nim_nis", "no_wa", "email", "Doh/Mulai",
      "Asal", "AlamatLengkap", "asal_instansi", "prodi", "LokasiUniversitas/Sekolah",
      "picSekolah", "JenisMagang", "Departemen", "Section", "Pic_Departement",
      "Nomor Surat", "no_rekening", "fakultas"
    ],
    widths: {
      magang_id: 125, nama_lengkap: 210, nim_nis: 130, no_wa: 140, email: 210,
      "Doh/Mulai": 110, Asal: 130, AlamatLengkap: 250, asal_instansi: 220,
      prodi: 175, "LokasiUniversitas/Sekolah": 180, picSekolah: 210,
      JenisMagang: 170, Departemen: 180, Section: 165, Pic_Departement: 180,
      "Nomor Surat": 175, no_rekening: 240, fakultas: 180
    },
    textCols: ["magang_id", "nim_nis", "no_wa", "Nomor Surat", "no_rekening"],
    dateCols: ["Doh/Mulai"],
    wrapCols: ["AlamatLengkap", "picSekolah", "no_rekening"],
    validations: {
      JenisMagang: ["Magang Reguler / KP", "PKL / Magang Industri", "Penelitian / Tugas Akhir", "MSIB / Kampus Merdeka"]
    }
  },
  pendaftaran: {
    color: "#903f00",
    headers: ["daftar_id", "magang_id", "tanggal_daftar", "divisi_id", "link_cv", "link_proposal", "link_surat_kampus", "status_seleksi", "catatan_admin"],
    widths: { daftar_id: 95, magang_id: 125, tanggal_daftar: 115, divisi_id: 95, link_cv: 210, link_proposal: 210, link_surat_kampus: 210, status_seleksi: 120, catatan_admin: 250 },
    textCols: ["daftar_id", "magang_id", "divisi_id"],
    dateCols: ["tanggal_daftar"],
    wrapCols: ["catatan_admin"],
    validations: { status_seleksi: ["Draft", "Menunggu", "Wawancara", "Diterima", "Ditolak"] },
    rangeValidations: { divisi_id: "ref_divisi!$A$2:$A$100" },
    statusCol: "status_seleksi"
  },
  periodeMagang: {
    color: "#903f00",
    headers: ["periode_id", "magang_id", "periode_mulai", "periode_selesai", "status_magang", "durasi_hari", "keterangan_status"],
    widths: { periode_id: 95, magang_id: 125, periode_mulai: 115, periode_selesai: 115, status_magang: 120, durasi_hari: 95, keterangan_status: 250 },
    textCols: ["periode_id", "magang_id"],
    dateCols: ["periode_mulai", "periode_selesai"],
    wrapCols: ["keterangan_status"],
    validations: { status_magang: ["Draft", "Aktif", "Selesai", "Dihentikan"] },
    statusCol: "status_magang"
  },
  penempatan_magang: {
    color: "#903f00",
    headers: ["penempatan_id", "magang_id", "divisi_id", "pembimbing_lapangan_id", "pembimbing_kampus_id", "tanggal_mulai", "tanggal_selesai", "status_penempatan", "catatan_mutasi"],
    widths: { penempatan_id: 115, magang_id: 125, divisi_id: 95, pembimbing_lapangan_id: 150, pembimbing_kampus_id: 150, tanggal_mulai: 115, tanggal_selesai: 115, status_penempatan: 135, catatan_mutasi: 240 },
    textCols: ["penempatan_id", "magang_id", "divisi_id", "pembimbing_lapangan_id", "pembimbing_kampus_id"],
    dateCols: ["tanggal_mulai", "tanggal_selesai"],
    wrapCols: ["catatan_mutasi"],
    validations: { status_penempatan: ["Draft", "Aktif", "Mutasi", "Selesai"] },
    rangeValidations: {
      divisi_id: "ref_divisi!$A$2:$A$100",
      pembimbing_lapangan_id: "ref_pembimbing!$A$2:$A$200"
    },
    statusCol: "status_penempatan"
  },
  logbook: {
    color: "#b45309",
    headers: [
      "log_id", "magang_id", "tanggal", "jam_kerja", "ringkasan_kegiatan", "output_hasil",
      "link_bukti", "status_verifikasi", "pembimbing_id", "komentar_review",
      "nilai_logbook", "link_ttd_mentor", "ditandatangani_oleh", "tanggal_review", "no_wa_mentor"
    ],
    widths: {
      log_id: 95, magang_id: 125, tanggal: 110, jam_kerja: 85, ringkasan_kegiatan: 280,
      output_hasil: 210, link_bukti: 220, status_verifikasi: 125, pembimbing_id: 110,
      komentar_review: 260, nilai_logbook: 100, link_ttd_mentor: 220,
      ditandatangani_oleh: 180, tanggal_review: 115, no_wa_mentor: 140
    },
    textCols: ["log_id", "magang_id", "pembimbing_id", "no_wa_mentor"],
    dateCols: ["tanggal", "tanggal_review"],
    wrapCols: ["ringkasan_kegiatan", "output_hasil", "komentar_review"],
    validations: { status_verifikasi: ["Pending", "Disetujui", "Revisi"] },
    rangeValidations: { pembimbing_id: "ref_pembimbing!$A$2:$A$200" },
    statusCol: "status_verifikasi"
  },
  uangSaku: {
    color: "#1e293b",
    headers: [
      "pencairan_id", "magang_id", "periode_bulan", "tarif_per_hari", "hari_hadir_valid",
      "biaya_makan", "biaya_mcu", "potongan", "total_bayar", "tanggal_bayar",
      "metode_bayar", "status_bayar", "surat_id", "catatan_bayar",
      "nomor_pani_payment", "progress_bayar", "company", "program_magang",
      "departemen_bayar", "submit_hr_date", "kategori_bayar"
    ],
    widths: {
      pencairan_id: 105, magang_id: 125, periode_bulan: 110, tarif_per_hari: 120,
      hari_hadir_valid: 115, biaya_makan: 115, biaya_mcu: 110, potongan: 105,
      total_bayar: 130, tanggal_bayar: 115, metode_bayar: 105, status_bayar: 115,
      surat_id: 95, catatan_bayar: 240,
      nomor_pani_payment: 175, progress_bayar: 180, company: 95, program_magang: 175,
      departemen_bayar: 160, submit_hr_date: 115, kategori_bayar: 135
    },
    textCols: ["pencairan_id", "magang_id", "periode_bulan", "surat_id", "nomor_pani_payment"],
    dateCols: ["tanggal_bayar", "submit_hr_date"],
    currencyCols: ["tarif_per_hari", "biaya_makan", "biaya_mcu", "potongan", "total_bayar"],
    wrapCols: ["catatan_bayar", "program_magang", "departemen_bayar"],
    validations: {
      metode_bayar: ["Transfer", "Tunai"],
      status_bayar: ["Draft", "Siap Bayar", "Dibayar"],
      progress_bayar: [
        "Submit HR Admin",
        "HR Manager Approval",
        "Accounting/CC Approval",
        "Finance Staff Approval",
        "Finance SPV Approval",
        "Waiting For Payment",
        "Transfer",
        "Revised"
      ],
      company: ["GSM", "PETS", "PBT", "MMI"],
      kategori_bayar: ["Uang Saku", "Pembayaran MCU", "MCU", "Training", "Lainnya"]
    },
    statusCol: "progress_bayar"
  },
  surat_menyurat: {
    color: "#903f00",
    headers: ["surat_id", "magang_id", "pencairan_id", "tanggal_request", "jenis_surat", "nomor_surat", "status_surat", "tujuan_surat", "link_file_pdf", "diunduh_at"],
    widths: { surat_id: 95, magang_id: 125, pencairan_id: 105, tanggal_request: 115, jenis_surat: 165, nomor_surat: 180, status_surat: 115, tujuan_surat: 220, link_file_pdf: 220, diunduh_at: 115 },
    textCols: ["surat_id", "magang_id", "pencairan_id", "nomor_surat"],
    dateCols: ["tanggal_request", "diunduh_at"],
    wrapCols: ["tujuan_surat"],
    validations: {
      jenis_surat: ["Balasan", "Pengantar", "Keterangan Selesai", "Sertifikat", "Tanda Terima Uang Saku"],
      status_surat: ["Diproses", "Terbit", "Revisi", "Dibatalkan"]
    },
    statusCol: "status_surat"
  },
  penilaian: {
    color: "#00625b",
    headers: [
      "nilai_id", "magang_id", "pembimbing_id", "nilai_disiplin", "nilai_teknis",
      "nilai_komunikasi", "nilai_akhir", "link_sertifikat", "catatan_akhir",
      "skor_12_kriteria_json", "predikat_huruf", "rekomendasi_kelulusan"
    ],
    widths: {
      nilai_id: 95, magang_id: 125, pembimbing_id: 110, nilai_disiplin: 105,
      nilai_teknis: 100, nilai_komunikasi: 115, nilai_akhir: 95,
      link_sertifikat: 210, catatan_akhir: 250, skor_12_kriteria_json: 200,
      predikat_huruf: 105, rekomendasi_kelulusan: 155
    },
    textCols: ["nilai_id", "magang_id", "pembimbing_id"],
    wrapCols: ["catatan_akhir"],
    validations: {
      rekomendasi_kelulusan: ["Lulus - Sangat Baik", "Lulus - Baik", "Lulus - Cukup", "Lulus", "Perlu Pembinaan"]
    }
  },
  jadwal_kegiatan: {
    color: "#b45309",
    headers: ["jadwal_id", "magang_id", "nama_kegiatan", "kategori", "tanggal_mulai", "tanggal_selesai", "pic", "status", "lokasi_link", "catatan"],
    widths: { jadwal_id: 95, magang_id: 125, nama_kegiatan: 220, kategori: 115, tanggal_mulai: 115, tanggal_selesai: 115, pic: 110, status: 110, lokasi_link: 210, catatan: 240 },
    textCols: ["jadwal_id", "magang_id", "pic"],
    dateCols: ["tanggal_mulai", "tanggal_selesai"],
    wrapCols: ["nama_kegiatan", "catatan"],
    validations: {
      kategori: ["Onboarding", "Pelatihan", "Evaluasi", "Presentasi", "Lainnya"],
      status: ["Draft", "Terjadwal", "Selesai", "Dibatalkan"]
    },
    statusCol: "status"
  },
  permintaan_magang: {
    color: "#00625b",
    headers: [
      "request_id", "tanggal_pengajuan", "pembimbing_id", "nama_pemohon", "jabatan_pemohon",
      "departemen", "jurusan", "pendidikan", "jumlah_dibutuhkan", "periode_bulan_list",
      "calon_nama", "calon_jurusan_institusi", "calon_hp", "calon_lama", "manfaat",
      "jabatan_pengaju_label", "nama_kadep", "tanggal_disetujui_kadep",
      "nama_hr", "tanggal_diketahui_hr", "status_request", "catatan_hr", "link_ttd_pemohon"
    ],
    widths: {
      request_id: 100, tanggal_pengajuan: 120, pembimbing_id: 110, nama_pemohon: 185,
      jabatan_pemohon: 165, departemen: 160, jurusan: 150, pendidikan: 170,
      jumlah_dibutuhkan: 110, periode_bulan_list: 150, calon_nama: 160,
      calon_jurusan_institusi: 185, calon_hp: 135, calon_lama: 115, manfaat: 260,
      jabatan_pengaju_label: 145, nama_kadep: 165, tanggal_disetujui_kadep: 130,
      nama_hr: 165, tanggal_diketahui_hr: 130, status_request: 130, catatan_hr: 230,
      link_ttd_pemohon: 210
    },
    textCols: ["request_id", "pembimbing_id", "periode_bulan_list", "calon_hp"],
    dateCols: ["tanggal_pengajuan", "tanggal_disetujui_kadep", "tanggal_diketahui_hr"],
    wrapCols: ["manfaat", "catatan_hr"],
    validations: { status_request: ["Diajukan", "Menunggu", "Disetujui", "Disetujui HR", "Ditolak", "Ditolak HR", "Terpenuhi"] },
    statusCol: "status_request"
  },
  Audit_Log: {
    color: "#334155",
    headers: ["audit_id", "timestamp", "user_email", "peran_user", "aksi", "tabel_target", "record_id", "detail_perubahan"],
    widths: { audit_id: 95, timestamp: 160, user_email: 190, peran_user: 110, aksi: 175, tabel_target: 145, record_id: 130, detail_perubahan: 320 },
    textCols: ["audit_id", "timestamp", "record_id"],
    wrapCols: ["detail_perubahan"]
  }
};

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("⚙️ Portal Magang L&D")
      .addItem("🚀 Setup / Optimasi Database (Aman)", "setupDatabase")
      .addItem("🔧 Kalibrasi & Perbaiki Anomali Data", "calibrateDatabase")
      .addItem("🔄 Refresh Formula & Dashboard Calc_Data", "refreshAllFormulas")
      .addItem("🌱 Isi Data Contoh Awal (Sheet Kosong)", "seedInitialData")
      .addSeparator()
      .addItem("🩺 Cek Kesehatan Database & Drive", "auditDatabase")
      .addToUi();
  } catch (e) {}
}

function safeRun(fn) {
  try { return fn(); } catch (e) { return null; }
}

function applyStatusConditionalFormatting(sheet, colIndex) {
  safeRun(function() {
    var maxRows = Math.min(Math.max(sheet.getMaxRows(), 200), 1000);
    var range = sheet.getRange(2, colIndex, maxRows - 1, 1);
    var rules = [];

    var positive = ["Aktif", "Diterima", "Disetujui", "Dibayar", "Terbit", "Buka", "Selesai", "Disetujui HR", "Terpenuhi", "Waiting For Payment", "HR Manager Approval"];
    var blueStages = ["Transfer", "Accounting/CC Approval", "Finance Staff Approval"];
    var purpleStages = ["Finance SPV Approval"];
    var warning = ["Pending", "Menunggu", "Wawancara", "Siap Bayar", "Diproses", "Diajukan", "Terjadwal", "Mutasi", "Submit HR Admin"];
    var danger = ["Revisi", "Revised", "Ditolak", "Penuh", "Dihentikan", "Dibatalkan", "Ditolak HR"];

    positive.forEach(function(val) {
      rules.push(
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo(val)
          .setBackground(val === "Waiting For Payment" ? "#166534" : "#dcfce7")
          .setFontColor(val === "Waiting For Payment" ? "#ffffff" : "#166534")
          .setBold(true)
          .setRanges([range])
          .build()
      );
    });
    blueStages.forEach(function(val) {
      rules.push(
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo(val)
          .setBackground(val === "Transfer" ? "#1d4ed8" : "#dbeafe")
          .setFontColor(val === "Transfer" ? "#ffffff" : "#1e40af")
          .setBold(true)
          .setRanges([range])
          .build()
      );
    });
    purpleStages.forEach(function(val) {
      rules.push(
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo(val)
          .setBackground("#ede9fe")
          .setFontColor("#6d28d9")
          .setBold(true)
          .setRanges([range])
          .build()
      );
    });
    warning.forEach(function(val) {
      rules.push(
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo(val)
          .setBackground("#fef3c7")
          .setFontColor("#903f00")
          .setBold(true)
          .setRanges([range])
          .build()
      );
    });
    danger.forEach(function(val) {
      rules.push(
        SpreadsheetApp.newConditionalFormatRule()
          .whenTextEqualTo(val)
          .setBackground("#fee2e2")
          .setFontColor("#b91c1c")
          .setBold(true)
          .setRanges([range])
          .build()
      );
    });
    sheet.setConditionalFormatRules(rules);
  });
}

/**
 * GENERATOR SETTING DATABASE UTAMA (100% AMAN / NON-DESTRUKTIF)
 * - Membuat sheet yang belum ada & melengkapi kolom baru di kanan tanpa menghapus data lama.
 * - Mengatur Freeze Header, Filter, Format Plain Text (No. WA/NIM/Rekening), Tanggal, Rupiah.
 * - Memasang Dropdown Validasi & Conditional Formatting warna status.
 * - Memasang seluruh Formula Live + Dashboard Calc_Data + Subfolder Google Drive.
 */
function setupDatabase(options) {
  var silent = options && options.silent;
  var ss = getSS();
  var report = { createdSheets: [], addedColumns: {}, driveSubfolders: [], errors: [] };

  // 1. Pastikan seluruh sheet & header lengkap
  Object.keys(DB_SCHEMA).forEach(function(sheetName) {
    var cfg = DB_SCHEMA[sheetName];
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.getRange(1, 1, 1, cfg.headers.length).setValues([cfg.headers]);
      report.createdSheets.push(sheetName);
    } else {
      var lastCol = Math.max(sheet.getLastColumn(), 1);
      var existing = sheet.getLastRow() >= 1
        ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function(h) { return String(h).trim(); })
        : [];
      if (existing.every(function(h) { return !h; })) {
        sheet.getRange(1, 1, 1, cfg.headers.length).setValues([cfg.headers]);
      } else {
        var missing = cfg.headers.filter(function(h) { return existing.indexOf(h) === -1; });
        if (missing.length > 0) {
          var startCol = existing.length + 1;
          var neededCols = (startCol + missing.length - 1) - sheet.getMaxColumns();
          if (neededCols > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), neededCols);
          sheet.getRange(1, startCol, 1, missing.length).setValues([missing]);
          report.addedColumns[sheetName] = missing;
        }
      }
    }

    // Baca ulang header aktual (bisa berbeda urutan bila sheet sudah ada sebelumnya)
    var finalHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      .map(function(h) { return String(h).trim(); });

    // Styling Header (aman untuk Google Sheets Table / Typed Columns)
    safeRun(function() {
      var headerRange = sheet.getRange(1, 1, 1, finalHeaders.length);
      headerRange
        .setBackground(cfg.color || "#903f00")
        .setFontColor("#ffffff")
        .setFontWeight("bold")
        .setVerticalAlignment("middle")
        .setWrap(true);
      sheet.setRowHeight(1, 32);
      sheet.setFrozenRows(1);
    });

    // Filter otomatis pada header (dilewati otomatis bila sheet sudah berbentuk Table)
    safeRun(function() {
      if (sheet.getFilter()) sheet.getFilter().remove();
      sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 2), finalHeaders.length).createFilter();
    });

    var applyRows = Math.min(Math.max(sheet.getMaxRows() - 1, 199), 999);

    // Format kolom (aman bila kolom bertipe Typed Column di Google Sheets Table)
    finalHeaders.forEach(function(colName, idx) {
      var colNum = idx + 1;
      safeRun(function() {
        if (cfg.widths && cfg.widths[colName]) {
          sheet.setColumnWidth(colNum, cfg.widths[colName]);
        }
      });
      var colRange = sheet.getRange(2, colNum, applyRows, 1);

      if (cfg.textCols && cfg.textCols.indexOf(colName) !== -1) {
        safeRun(function() { colRange.setNumberFormat("@"); });
      }
      if (cfg.dateCols && cfg.dateCols.indexOf(colName) !== -1) {
        safeRun(function() { colRange.setNumberFormat("yyyy-mm-dd"); });
      }
      if (cfg.currencyCols && cfg.currencyCols.indexOf(colName) !== -1) {
        safeRun(function() { colRange.setNumberFormat('"Rp "#,##0'); });
      }
      if (cfg.wrapCols && cfg.wrapCols.indexOf(colName) !== -1) {
        safeRun(function() { colRange.setWrap(true); });
      }
      if (cfg.validations && cfg.validations[colName]) {
        safeRun(function() {
          var ruleList = SpreadsheetApp.newDataValidation()
            .requireValueInList(cfg.validations[colName], true)
            .setAllowInvalid(true)
            .build();
          colRange.setDataValidation(ruleList);
        });
      }
      if (cfg.statusCol && cfg.statusCol === colName) {
        applyStatusConditionalFormatting(sheet, colNum);
      }
    });
  });

  // 2. Pasang validasi lintas-sheet (setelah semua sheet referensi pasti ada)
  Object.keys(DB_SCHEMA).forEach(function(sheetName) {
    var cfg = DB_SCHEMA[sheetName];
    if (!cfg.rangeValidations) return;
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    var finalHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
      .map(function(h) { return String(h).trim(); });
    var applyRows = Math.min(Math.max(sheet.getMaxRows() - 1, 199), 999);
    Object.keys(cfg.rangeValidations).forEach(function(colName) {
      var colIdx = finalHeaders.indexOf(colName);
      if (colIdx === -1) return;
      try {
        var refRange = ss.getRange(cfg.rangeValidations[colName]);
        var ruleRef = SpreadsheetApp.newDataValidation()
          .requireValueInRange(refRange, true)
          .setAllowInvalid(true)
          .build();
        sheet.getRange(2, colIdx + 1, applyRows, 1).setDataValidation(ruleRef);
      } catch (e) {}
    });
  });

  // 3. Refresh semua formula & bangun Dashboard Calc_Data
  refreshAllFormulas({ silent: true });

  // 4. Siapkan subfolder rapi di Google Drive target
  var subfolders = [
    "01_Bukti_Logbook",
    "02_TTD_Digital_Mentor",
    "03_Berkas_Pendaftaran",
    "04_Dokumen_Surat_dan_Sertifikat"
  ];
  try {
    subfolders.forEach(function(name) {
      var f = getOrCreateDriveSubfolder(name);
      report.driveSubfolders.push({ name: name, id: f.getId() });
    });
  } catch (err) {
    report.errors.push("Drive subfolder belum dapat dibuat (cek izin DriveApp): " + err.message);
  }

  writeAuditLog("setupDatabase", "System", "ALL_SHEETS", ss.getId(), "Setup selesai. Sheet baru: " + (report.createdSheets.join(",") || "tidak ada"));

  var summaryMsg = "Setup & Optimasi Database selesai!\n"
    + "• Sheet baru dibuat: " + (report.createdSheets.length ? report.createdSheets.join(", ") : "Semua sudah ada") + "\n"
    + "• Kolom tambahan ditambahkan: " + (Object.keys(report.addedColumns).length ? JSON.stringify(report.addedColumns) : "Semua sudah lengkap") + "\n"
    + "• Subfolder Google Drive siap: " + report.driveSubfolders.length + " folder\n"
    + "• Formula kuota, uang saku, penilaian & Calc_Data diperbarui.";

  if (!silent) {
    try { SpreadsheetApp.getUi().alert("Portal Magang L&D — Database Siap", summaryMsg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
  }

  return { success: true, message: summaryMsg, report: report };
}

function refreshAllFormulas(options) {
  var silent = options && options.silent;
  var ss = getSS();

  // 1. ref_divisi: kuota_terpakai (F) & status_buka (G)
  var divSheet = ss.getSheetByName("ref_divisi");
  if (divSheet && divSheet.getLastRow() >= 2) {
    for (var r = 2; r <= divSheet.getLastRow(); r++) {
      if (!divSheet.getRange(r, 1).getValue()) continue;
      divSheet.getRange(r, 6).setFormula('=COUNTIFS(penempatan_magang!$C$2:$C$1000, A' + r + ', penempatan_magang!$H$2:$H$1000, "Aktif")');
      divSheet.getRange(r, 7).setFormula('=IF(F' + r + '>=E' + r + ', "Penuh", "Buka")');
    }
  }

  // 2. uangSaku: total_bayar (I)
  var usSheet = ss.getSheetByName("uangSaku");
  if (usSheet && usSheet.getLastRow() >= 2) {
    for (var u = 2; u <= usSheet.getLastRow(); u++) {
      if (!usSheet.getRange(u, 1).getValue()) continue;
      usSheet.getRange(u, 9).setFormula("=(D" + u + "*E" + u + ")+F" + u + "+G" + u + "-H" + u);
    }
  }

  // 3. penilaian: nilai_akhir (G) & predikat_huruf (jika kolom ada)
  var nilSheet = ss.getSheetByName("penilaian");
  if (nilSheet && nilSheet.getLastRow() >= 2) {
    var nilHeaders = nilSheet.getRange(1, 1, 1, nilSheet.getLastColumn()).getValues()[0]
      .map(function(h) { return String(h).trim(); });
    var predCol = nilHeaders.indexOf("predikat_huruf") + 1;
    for (var n = 2; n <= nilSheet.getLastRow(); n++) {
      if (!nilSheet.getRange(n, 1).getValue()) continue;
      nilSheet.getRange(n, 7).setFormula('=IF(COUNTA(D' + n + ':F' + n + ')=3, ROUND(AVERAGE(D' + n + ':F' + n + '), 1), "")');
      if (predCol > 0) {
        nilSheet.getRange(n, predCol).setFormula('=IF(G' + n + '="", "", IF(G' + n + '>=91,"A",IF(G' + n + '>=76,"B",IF(G' + n + '>=61,"C",IF(G' + n + '>=51,"D","E")))))');
      }
    }
  }

  // 4. Bangun / refresh dashboard ringkasan otomatis di Calc_Data
  buildCalcDataSheet(ss);

  if (!silent) {
    try { SpreadsheetApp.getUi().alert("Semua formula & Dashboard Calc_Data berhasil diperbarui!"); } catch (e) {}
  }
  return { success: true, message: "Formula & Calc_Data diperbarui." };
}

function buildCalcDataSheet(ss) {
  var sheet = ss.getSheetByName("Calc_Data");
  if (!sheet) sheet = ss.insertSheet("Calc_Data");
  sheet.clear();

  // Judul Dashboard
  sheet.getRange("A1:E1").merge()
    .setValue("DASHBOARD RINGKASAN DATABASE MAGANG L&D — MERDEKA GOLD RESOURCES")
    .setBackground("#903f00").setFontColor("#ffffff").setFontWeight("bold").setFontSize(12)
    .setVerticalAlignment("middle");
  sheet.setRowHeight(1, 34);

  sheet.getRange("A2:E2").merge()
    .setValue("Diperbarui otomatis menggunakan rumus live Google Sheets (jangan edit kolom Nilai).")
    .setBackground("#fff1eb").setFontColor("#903f00").setFontStyle("italic");

  // Tabel KPI Eksekutif
  var kpiRows = [
    ["INDIKATOR UTAMA (KPI)", "NILAI LIVE", "SUMBER SHEET", "KETERANGAN"],
    ["Total Peserta Terdaftar", '=COUNTA(peserta_magang!A2:A1000)', "peserta_magang", "Seluruh peserta (Aktif & Tidak Aktif)"],
    ["Peserta Status Aktif", '=COUNTIF(periodeMagang!E2:E1000,"Aktif")', "periodeMagang", "Sedang menjalani magang"],
    ["Peserta Status Selesai", '=COUNTIF(periodeMagang!E2:E1000,"Selesai")', "periodeMagang", "Sudah lulus / selesai magang"],
    ["Pendaftar Menunggu / Draft", '=COUNTIF(pendaftaran!H2:H1000,"Menunggu")+COUNTIF(pendaftaran!H2:H1000,"Draft")', "pendaftaran", "Antrean verifikasi HR dari index.html"],
    ["Pendaftar Tahap Wawancara", '=COUNTIF(pendaftaran!H2:H1000,"Wawancara")', "pendaftaran", "Proses seleksi user & HR"],
    ["Logbook Disetujui (Valid)", '=COUNTIF(logbook!H2:H1000,"Disetujui")', "logbook", "Sudah diverifikasi & TTD mentor"],
    ["Logbook Pending Review", '=COUNTIF(logbook!H2:H1000,"Pending")', "logbook", "Menunggu klik link review mentor"],
    ["Logbook Perlu Revisi", '=COUNTIF(logbook!H2:H1000,"Revisi")', "logbook", "Dikembalikan mentor ke peserta"],
    ["Total Permintaan PKL (PBT-FRM-IR-08)", '=COUNTA(permintaan_magang!A2:A1000)', "permintaan_magang", "Pengajuan anak magang dari Mentor/User"],
    ["Total Kuota Tersedia (Semua Divisi)", '=SUM(ref_divisi!E2:E100)-SUM(ref_divisi!F2:F100)', "ref_divisi", "Sisa slot penerimaan aktif"],
    ["Total Pencairan Uang Saku Dibayar", '=SUMIF(uangSaku!L2:L1000,"Dibayar",uangSaku!I2:I1000)', "uangSaku", "Total nominal khusus Admin HR"]
  ];

  sheet.getRange(4, 1, kpiRows.length, 4).setValues(kpiRows);
  safeRun(function() { sheet.getRange("A4:D4").setBackground("#00625b").setFontColor("#ffffff").setFontWeight("bold"); });
  safeRun(function() { sheet.getRange("B5:B14").setNumberFormat("#,##0").setFontWeight("bold").setHorizontalAlignment("right"); });
  safeRun(function() { sheet.getRange("B15").setNumberFormat('"Rp "#,##0').setFontWeight("bold").setHorizontalAlignment("right"); });

  // Tabel Rekap per Divisi
  sheet.getRange("A17:E17").setValues([["DIVISI ID", "NAMA DEPARTEMEN / DIVISI", "KUOTA MAKS", "TERPAKAI (AKTIF)", "STATUS"]]);
  safeRun(function() { sheet.getRange("A17:E17").setBackground("#00625b").setFontColor("#ffffff").setFontWeight("bold"); });
  sheet.getRange("A18").setFormula('=IFERROR(ARRAYFORMULA(FILTER(ref_divisi!A2:B50, ref_divisi!A2:A50<>"")), "")');
  sheet.getRange("C18").setFormula('=IFERROR(ARRAYFORMULA(FILTER(ref_divisi!E2:G50, ref_divisi!A2:A50<>"")), "")');

  sheet.setColumnWidth(1, 280);
  sheet.setColumnWidth(2, 220);
  sheet.setColumnWidth(3, 150);
  sheet.setColumnWidth(4, 280);
  sheet.setColumnWidth(5, 120);
}

/**
 * Mengisi data contoh awal HANYA pada sheet yang masih kosong (row < 2).
 * Aman dijalankan kapan saja tanpa menimpa data produksi.
 */
function seedInitialData(options) {
  var silent = options && options.silent;
  var ss = getSS();
  var seeded = [];

  function seedIfEmpty(sheetName, rows) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) return;
    if (sheet.getLastRow() >= 2) return;
    rows.forEach(function(obj) { appendSheetObject(sheetName, obj); });
    seeded.push(sheetName + " (" + rows.length + ")");
  }

  seedIfEmpty("ref_divisi", [
    { divisi_id: "DIV-01", nama_divisi: "Teknologi Informasi", unit_kerja: "Direktorat Digital", lokasi: "Kantor Pusat Lt. 3", kuota_maks: 6 },
    { divisi_id: "DIV-02", nama_divisi: "Processing & HLO", unit_kerja: "Operations", lokasi: "Pani Gold Project", kuota_maks: 6 },
    { divisi_id: "DIV-03", nama_divisi: "Project Execution", unit_kerja: "Engineering", lokasi: "Pani Gold Project", kuota_maks: 4 },
    { divisi_id: "DIV-04", nama_divisi: "HR & Learning Development", unit_kerja: "Human Resources", lokasi: "Marisa Office", kuota_maks: 4 }
  ]);

  seedIfEmpty("ref_pembimbing", [
    { pembimbing_id: "PB-01", nama_lengkap: "Rina Kusuma, S.Kom.", peran: "Lapangan", divisi_id: "DIV-01", email: "rina.kusuma@merdekagold.com", no_wa: "6281234567001" },
    { pembimbing_id: "PB-02", nama_lengkap: "Marthen Sachio Papalangi", peran: "Lapangan", divisi_id: "DIV-02", email: "marthen.papalangi@merdekagold.com", no_wa: "6281234567002" },
    { pembimbing_id: "PB-03", nama_lengkap: "Budi Hartono", peran: "Lapangan", divisi_id: "DIV-03", email: "budi.hartono@merdekagold.com", no_wa: "6281234567003" },
    { pembimbing_id: "PB-04", nama_lengkap: "Adi Firdaus", peran: "Lapangan", divisi_id: "DIV-04", email: "adi.firdaus@merdekagold.com", no_wa: "6281234567004" }
  ]);

  refreshAllFormulas({ silent: true });

  var msg = seeded.length
    ? "Data awal berhasil diisi ke: " + seeded.join(", ")
    : "Semua sheet referensi sudah memiliki data (tidak ada yang ditimpa).";

  if (!silent) {
    try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  }
  return { success: true, message: msg, seeded: seeded };
}

/**
 * Audit kesehatan database: cek kelengkapan 13 sheet, missing columns, jumlah baris, dan akses Drive.
 */
function auditDatabase(options) {
  var silent = options && options.silent;
  var ss = getSS();
  var details = [];
  var missingSheets = [];
  var missingCols = {};

  Object.keys(DB_SCHEMA).forEach(function(sheetName) {
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      missingSheets.push(sheetName);
      return;
    }
    var headers = sheet.getLastColumn() > 0
      ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function(h) { return String(h).trim(); })
      : [];
    var miss = DB_SCHEMA[sheetName].headers.filter(function(h) { return headers.indexOf(h) === -1; });
    if (miss.length) missingCols[sheetName] = miss;
    details.push(sheetName + ": " + Math.max(0, sheet.getLastRow() - 1) + " baris" + (miss.length ? " [Kurang kolom: " + miss.join(", ") + "]" : " [OK]"));
  });

  var driveOk = false;
  var driveName = "";
  try {
    var folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
    driveName = folder.getName();
    driveOk = true;
  } catch (e) {
    driveName = "GAGAL AKSES: " + e.message;
  }

  var msg = "HASIL CEK KESEHATAN DATABASE:\n"
    + details.join("\n") + "\n\n"
    + "Folder Google Drive: " + driveName + "\n"
    + (missingSheets.length ? "Sheet belum ada: " + missingSheets.join(", ") + " (Jalankan Setup Database!)" : "Semua sheet wajib tersedia!");

  if (!silent) {
    try { SpreadsheetApp.getUi().alert("Audit Database Portal Magang", msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
  }
  return {
    success: missingSheets.length === 0 && Object.keys(missingCols).length === 0 && driveOk,
    missingSheets: missingSheets,
    missingCols: missingCols,
    driveOk: driveOk,
    driveName: driveName,
    details: details,
    message: msg
  };
}

/**
 * KALIBRASI & PERBAIKAN ANOMALI DATA SPREADSHEET LIVE (AMAN / NON-DESTRUKTIF)
 * Memperbaiki temuan kalibrasi langsung pada Spreadsheet:
 * 1. surat_menyurat: memindahkan tanggal yang tergeser di kolom pencairan_id -> tanggal_request
 * 2. Audit_Log: menghapus 4 kolom duplikat lama (action, actor_role, ref_id, detail) & rapikan baris tergeser
 * 3. permintaan_magang: bersihkan angka anomali di kolom tanggal & lengkapi status kosong -> "Diajukan"
 * 4. ref_pembimbing, peserta_magang, permintaan_magang: normalisasi no_wa / calon_hp yang kehilangan angka 0/62
 * 5. Refresh ulang semua formula kuota, uangSaku, penilaian, dan Calc_Data.
 */
function calibrateDatabase(options) {
  var silent = options && options.silent;
  var ss = getSS();
  var fixes = [];

  // 1. Kalibrasi surat_menyurat (SRT-001..003: tanggal masuk ke pencairan_id padahal harusnya di tanggal_request)
  var srtSheet = ss.getSheetByName("surat_menyurat");
  if (srtSheet && srtSheet.getLastRow() >= 2) {
    var srtData = srtSheet.getDataRange().getValues();
    var srtHeaders = srtData[0].map(function(h) { return String(h).trim(); });
    var idxPid = srtHeaders.indexOf("pencairan_id");
    var idxTgl = srtHeaders.indexOf("tanggal_request");
    var srtFixed = 0;
    if (idxPid !== -1 && idxTgl !== -1) {
      for (var r = 1; r < srtData.length; r++) {
        var pidVal = srtData[r][idxPid];
        var tglVal = srtData[r][idxTgl];
        var isPyrCode = typeof pidVal === "string" && pidVal.trim().toUpperCase().indexOf("PYR-") === 0;
        var looksLikeDate = (pidVal instanceof Date) || (typeof pidVal === "number" && pidVal > 30000);
        if (looksLikeDate && !isPyrCode && (tglVal === "" || tglVal === null)) {
          srtSheet.getRange(r + 1, idxTgl + 1).setValue(pidVal);
          srtSheet.getRange(r + 1, idxPid + 1).setValue("");
          srtFixed++;
        }
      }
    }
    if (srtFixed > 0) fixes.push("surat_menyurat: " + srtFixed + " baris tanggal tergeser diperbaiki");
  }

  // 2. Kalibrasi Audit_Log (hapus 4 kolom duplikat & perbaiki baris tergeser)
  var audSheet = ss.getSheetByName("Audit_Log");
  if (audSheet && audSheet.getLastColumn() > 0) {
    var audHeaders = audSheet.getRange(1, 1, 1, audSheet.getLastColumn()).getValues()[0]
      .map(function(h) { return String(h).trim(); });
    var redundant = ["action", "actor_role", "ref_id", "detail"];
    var deletedCols = 0;
    for (var c = audHeaders.length - 1; c >= 0; c--) {
      if (redundant.indexOf(audHeaders[c]) !== -1) {
        safeRun(function() { audSheet.deleteColumn(c + 1); });
        deletedCols++;
      }
    }
    if (deletedCols > 0) fixes.push("Audit_Log: " + deletedCols + " kolom duplikat dibersihkan");

    if (audSheet.getLastRow() >= 2) {
      var audRows = audSheet.getDataRange().getValues();
      var fixedRows = 0;
      for (var ar = 1; ar < audRows.length; ar++) {
        var firstCell = audRows[ar][0];
        if (firstCell instanceof Date || (typeof firstCell === "number" && firstCell > 30000)) {
          var tsStr = firstCell instanceof Date
            ? Utilities.formatDate(firstCell, Session.getScriptTimeZone() || "Asia/Makassar", "yyyy-MM-dd HH:mm:ss")
            : todayStr();
          var aksiVal = String(audRows[ar][1] || "setupDatabase");
          var peranVal = String(audRows[ar][2] || "System");
          var recVal = String(audRows[ar][3] || "");
          var detVal = String(audRows[ar][4] || "");
          audSheet.getRange(ar + 1, 1, 1, 8).setValues([[
            "AUD-000" + ar, tsStr, "system", peranVal, aksiVal, "ALL_SHEETS", recVal, detVal
          ]]);
          fixedRows++;
        }
      }
      if (fixedRows > 0) fixes.push("Audit_Log: " + fixedRows + " baris tergeser dirapikan");
    }
  }

  // 3. Kalibrasi permintaan_magang (bersihkan angka anomali di tanggal & lengkapi status kosong)
  var reqSheet = ss.getSheetByName("permintaan_magang");
  if (reqSheet && reqSheet.getLastRow() >= 2) {
    var reqData = reqSheet.getDataRange().getValues();
    var reqH = reqData[0].map(function(h) { return String(h).trim(); });
    var idxSt = reqH.indexOf("status_request");
    var idxTglK = reqH.indexOf("tanggal_disetujui_kadep");
    var idxTglH = reqH.indexOf("tanggal_diketahui_hr");
    var idxCat = reqH.indexOf("catatan_hr");
    var reqFixed = 0;
    for (var qr = 1; qr < reqData.length; qr++) {
      if (!reqData[qr][0]) continue;
      if (idxSt !== -1 && String(reqData[qr][idxSt] || "").trim() === "") {
        reqSheet.getRange(qr + 1, idxSt + 1).setValue("Diajukan");
        reqFixed++;
      }
      if (idxTglK !== -1 && typeof reqData[qr][idxTglK] === "number" && reqData[qr][idxTglK] < 10000) {
        reqSheet.getRange(qr + 1, idxTglK + 1).setValue("");
        reqFixed++;
      }
      if (idxTglH !== -1 && typeof reqData[qr][idxTglH] === "number" && reqData[qr][idxTglH] < 10000) {
        reqSheet.getRange(qr + 1, idxTglH + 1).setValue("");
        reqFixed++;
      }
      if (idxCat !== -1 && typeof reqData[qr][idxCat] === "number" && reqData[qr][idxCat] < 10000) {
        reqSheet.getRange(qr + 1, idxCat + 1).setValue("");
        reqFixed++;
      }
    }
    if (reqFixed > 0) fixes.push("permintaan_magang: " + reqFixed + " sel anomali dibersihkan");
  }

  // 4. Normalisasi nomor WA (ref_pembimbing, peserta_magang, permintaan_magang) bila kehilangan 0/62 di depan
  var waTargets = [
    ["ref_pembimbing", "no_wa"],
    ["peserta_magang", "no_wa"],
    ["permintaan_magang", "calon_hp"]
  ];
  var waFixed = 0;
  waTargets.forEach(function(pair) {
    var sh = ss.getSheetByName(pair[0]);
    if (!sh || sh.getLastRow() < 2) return;
    var vals = sh.getDataRange().getValues();
    var hdr = vals[0].map(function(h) { return String(h).trim(); });
    var cIdx = hdr.indexOf(pair[1]);
    if (cIdx === -1) return;
    for (var i = 1; i < vals.length; i++) {
      var raw = String(vals[i][cIdx] || "").trim();
      if (/^8\d{8,13}$/.test(raw)) {
        sh.getRange(i + 1, cIdx + 1).setValue("'62" + raw);
        waFixed++;
      }
    }
  });
  if (waFixed > 0) fixes.push("Nomor WA/HP: " + waFixed + " nomor dinormalisasi ke format 628xxx");

  // 5. Refresh ulang semua formula & dashboard Calc_Data
  refreshAllFormulas({ silent: true });
  writeAuditLog("calibrateDatabase", "System", "ALL_SHEETS", ss.getId(), fixes.length ? fixes.join("; ") : "Semua data sudah terkalibrasi");

  var msg = fixes.length
    ? "Kalibrasi Database selesai!\n• " + fixes.join("\n• ") + "\n• Semua formula & Calc_Data diperbarui."
    : "Database sudah rapi & terkalibrasi penuh! Semua formula & Calc_Data telah disegarkan.";

  if (!silent) {
    try { SpreadsheetApp.getUi().alert("Kalibrasi Database Portal Magang", msg, SpreadsheetApp.getUi().ButtonSet.OK); } catch (e) {}
  }
  return { success: true, fixes: fixes, message: msg };
}
