/**
 * ==============================================================================
 * MAGANG L&D DATA STORE & GOOGLE SPREADSHEET SYNC ENGINE
 * Sumber Skema: MAGANG - LND.xlsx & Google Sheet 1Gb25cbl76KvqYOfu2KqYuCZ9DqFAIppdoevoRc0pw44
 * ==============================================================================
 */
(function (global) {
  const STORAGE_DB_KEY = "pani_magang_lnd_db_v2";
  const STORAGE_SESSION_KEY = "pani_magang_session_v2";
  const STORAGE_API_KEY = "pani_magang_apps_script_url";
  const DEFAULT_API_URL = "https://script.google.com/macros/s/AKfycbwx7Rj7W1XjgrT_ifc2ywQXE4Lmhxy5Q8v9ezCjq_L4zDyuf5rfNJ9REBUxtHOI0d3O/exec";
  const SPREADSHEET_URL = "https://docs.google.com/spreadsheets/d/1Gb25cbl76KvqYOfu2KqYuCZ9DqFAIppdoevoRc0pw44/edit?usp=sharing";
  const DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1QhifS3YbUYAa-CY3k7KXmcBG3e9-JJjL?usp=sharing";

  // Seed data persis mengikuti MAGANG - LND.xlsx & Google Sheet
  function createSeedDB() {
    return {
      ref_divisi: [
        { divisi_id: "DIV-01", nama_divisi: "Teknologi Informasi", unit_kerja: "Direktorat Digital", lokasi: "Kantor Pusat Lt. 3", kuota_maks: 6, kuota_terpakai: 2, status_buka: "Buka" },
        { divisi_id: "DIV-02", nama_divisi: "Pemasaran & Kemitraan", unit_kerja: "Direktorat Komersial", lokasi: "Kantor Pusat Lt. 2", kuota_maks: 4, kuota_terpakai: 1, status_buka: "Buka" },
        { divisi_id: "DIV-03", nama_divisi: "Keuangan & Akuntansi", unit_kerja: "Direktorat Umum", lokasi: "Kantor Pusat Lt. 1", kuota_maks: 3, kuota_terpakai: 0, status_buka: "Buka" },
        { divisi_id: "DIV-04", nama_divisi: "Sumber Daya Manusia", unit_kerja: "Direktorat Umum", lokasi: "Kantor Pusat Lt. 2", kuota_maks: 2, kuota_terpakai: 0, status_buka: "Buka" }
      ],
      ref_pembimbing: [
        { pembimbing_id: "PB-01", nama_lengkap: "Rina Kusuma, S.Kom.", peran: "Lapangan", divisi_id: "DIV-01", email: "rina.kusuma@perusahaan.co.id", no_wa: "6281234567001" },
        { pembimbing_id: "PB-02", nama_lengkap: "Dr. Hendra Wijaya, M.T.", peran: "Kampus", divisi_id: "DIV-01", email: "hendra.wijaya@kampus.ac.id", no_wa: "6281234567002" },
        { pembimbing_id: "PB-03", nama_lengkap: "Dewi Anggraini, M.M.", peran: "Lapangan", divisi_id: "DIV-02", email: "dewi.anggraini@perusahaan.co.id", no_wa: "6281234567003" },
        { pembimbing_id: "PB-04", nama_lengkap: "Ahmad Fauzi, S.E., Ak.", peran: "Lapangan", divisi_id: "DIV-03", email: "ahmad.fauzi@perusahaan.co.id", no_wa: "6281234567004" }
      ],
      peserta_magang: [
        {
          magang_id: "MGN-2026-001", nama_lengkap: "Nadia Putri Maharani", nim_nis: "2210511045",
          no_wa: "081244001001", email: "nadia.putri@ung.ac.id", "Doh/Mulai": "2026-08-01",
          Asal: "Gorontalo", AlamatLengkap: "Jl. Jenderal Sudirman No. 18, Kota Gorontalo",
          asal_instansi: "Universitas Negeri Gorontalo", prodi: "Sistem Informasi",
          "LokasiUniversitas/Sekolah": "Gorontalo", picSekolah: "Dr. Hendra Wijaya, M.T. (081234567002)",
          JenisMagang: "Magang Reguler / KP", Departemen: "Teknologi Informasi", Section: "Enterprise Application",
          Pic_Departement: "Rina Kusuma, S.Kom.", "Nomor Surat": "012/FT-UNG/VII/2026",
          no_rekening: "BRI 0021-01-045812-50-3 a.n. Nadia Putri Maharani"
        },
        {
          magang_id: "MGN-2026-002", nama_lengkap: "Bima Sakti Pratama", nim_nis: "2210511088",
          no_wa: "081244001002", email: "bima.sakti@ung.ac.id", "Doh/Mulai": "2026-08-01",
          Asal: "Gorontalo", AlamatLengkap: "Jl. Palma No. 9, Limboto, Kab. Gorontalo",
          asal_instansi: "Universitas Negeri Gorontalo", prodi: "Teknik Informatika",
          "LokasiUniversitas/Sekolah": "Gorontalo", picSekolah: "Dr. Hendra Wijaya, M.T. (081234567002)",
          JenisMagang: "Magang Reguler / KP", Departemen: "Teknologi Informasi", Section: "QA & Web Engineering",
          Pic_Departement: "Rina Kusuma, S.Kom.", "Nomor Surat": "013/FT-UNG/VII/2026",
          no_rekening: "Mandiri 150-00-1284920-1 a.n. Bima Sakti Pratama"
        },
        {
          magang_id: "MGN-2026-003", nama_lengkap: "Siti Rahmawati", nim_nis: "2304120019",
          no_wa: "081244001003", email: "siti.rahmawati@polimdo.ac.id", "Doh/Mulai": "2026-09-01",
          Asal: "Manado", AlamatLengkap: "Jl. Kampus Politeknik Buha, Manado",
          asal_instansi: "Politeknik Negeri Manado", prodi: "Akuntansi Keuangan",
          "LokasiUniversitas/Sekolah": "Manado, Sulawesi Utara", picSekolah: "Dra. Meiske Lumintang, M.Ak.",
          JenisMagang: "PKL / Magang Industri", Departemen: "Keuangan & Akuntansi", Section: "Treasury & Kas Kecil",
          Pic_Departement: "Ahmad Fauzi, S.E., Ak.", "Nomor Surat": "089/POLIMDO/VIII/2026",
          no_rekening: "BNI 0845129901 a.n. Siti Rahmawati"
        },
        {
          magang_id: "MGN-2026-004", nama_lengkap: "Kevin Ardiansyah", nim_nis: "2208102034",
          no_wa: "081244001004", email: "kevin.ardiansyah@unsrat.ac.id", "Doh/Mulai": "2026-10-01",
          Asal: "Pohuwato", AlamatLengkap: "Jl. Trans Sulawesi Marisa, Pohuwato",
          asal_instansi: "Universitas Sam Ratulangi", prodi: "Ilmu Komunikasi",
          "LokasiUniversitas/Sekolah": "Manado, Sulawesi Utara", picSekolah: "Dr. Rully Mantiri, M.Si.",
          JenisMagang: "Magang Reguler / KP", Departemen: "Pemasaran & Kemitraan", Section: "Digital Campaign",
          Pic_Departement: "Dewi Anggraini, M.M.", "Nomor Surat": "104/FISIP-UNSRAT/IX/2026",
          no_rekening: "BCA 7890234112 a.n. Kevin Ardiansyah"
        },
        {
          magang_id: "MGN-2026-005", nama_lengkap: "Aulia Zahra", nim_nis: "2311004012",
          no_wa: "", email: "", "Doh/Mulai": "",
          Asal: "Pohuwato", AlamatLengkap: "",
          asal_instansi: "Universitas Negeri Gorontalo", prodi: "Teknik Industri",
          "LokasiUniversitas/Sekolah": "Gorontalo", picSekolah: "",
          JenisMagang: "Magang Reguler / KP", Departemen: "Teknologi Informasi", Section: "",
          Pic_Departement: "", "Nomor Surat": "",
          no_rekening: ""
        }
      ],
      pendaftaran: [
        { daftar_id: "DFT-001", magang_id: "MGN-2026-001", tanggal_daftar: "2026-07-05", divisi_id: "DIV-01", link_cv: "https://drive.google.com/cv-nadia", link_proposal: "https://drive.google.com/prop-nadia", link_surat_kampus: "https://drive.google.com/srt-nadia", status_seleksi: "Diterima", catatan_admin: "Berkas lengkap & lolos wawancara" },
        { daftar_id: "DFT-002", magang_id: "MGN-2026-002", tanggal_daftar: "2026-07-06", divisi_id: "DIV-01", link_cv: "https://drive.google.com/cv-bima", link_proposal: "https://drive.google.com/prop-bima", link_surat_kampus: "https://drive.google.com/srt-bima", status_seleksi: "Diterima", catatan_admin: "Ditempatkan di tim QA & Web" },
        { daftar_id: "DFT-003", magang_id: "MGN-2026-003", tanggal_daftar: "2026-08-10", divisi_id: "DIV-03", link_cv: "https://drive.google.com/cv-siti", link_proposal: "https://drive.google.com/prop-siti", link_surat_kampus: "https://drive.google.com/srt-siti", status_seleksi: "Diterima", catatan_admin: "Periode magang telah rampung" },
        { daftar_id: "DFT-004", magang_id: "MGN-2026-004", tanggal_daftar: "2026-09-12", divisi_id: "DIV-02", link_cv: "https://drive.google.com/cv-kevin", link_proposal: "https://drive.google.com/prop-kevin", link_surat_kampus: "https://drive.google.com/srt-kevin", status_seleksi: "Diterima", catatan_admin: "Fokus konten kampanye digital" },
        { daftar_id: "DFT-005", magang_id: "MGN-2026-005", tanggal_daftar: "2026-12-10", divisi_id: "DIV-01", link_cv: "https://drive.google.com/cv-aulia", link_proposal: "https://drive.google.com/prop-aulia", link_surat_kampus: "https://drive.google.com/srt-aulia", status_seleksi: "Menunggu", catatan_admin: "Menunggu verifikasi surat pengantar" }
      ],
      periodeMagang: [
        { periode_id: "PRD-001", magang_id: "MGN-2026-001", periode_mulai: "2026-08-01", periode_selesai: "2026-12-31", status_magang: "Aktif", durasi_hari: 152, keterangan_status: "Sedang berjalan semester ganjil" },
        { periode_id: "PRD-002", magang_id: "MGN-2026-002", periode_mulai: "2026-08-01", periode_selesai: "2026-12-31", status_magang: "Aktif", durasi_hari: 152, keterangan_status: "Sedang berjalan semester ganjil" },
        { periode_id: "PRD-003", magang_id: "MGN-2026-003", periode_mulai: "2026-09-01", periode_selesai: "2026-12-20", status_magang: "Selesai", durasi_hari: 110, keterangan_status: "Sudah sidang & terbit sertifikat" },
        { periode_id: "PRD-004", magang_id: "MGN-2026-004", periode_mulai: "2026-10-01", periode_selesai: "2027-01-31", status_magang: "Aktif", durasi_hari: 122, keterangan_status: "Sedang berjalan" },
        { periode_id: "PRD-005", magang_id: "MGN-2026-005", periode_mulai: "2027-01-10", periode_selesai: "2027-04-10", status_magang: "Draft", durasi_hari: 90, keterangan_status: "Menunggu konfirmasi mulai" }
      ],
      penempatan_magang: [
        { penempatan_id: "PNM-001", magang_id: "MGN-2026-001", divisi_id: "DIV-01", pembimbing_lapangan_id: "PB-01", pembimbing_kampus_id: "PB-02", tanggal_mulai: "2026-08-01", tanggal_selesai: "2026-12-31", status_penempatan: "Aktif", catatan_mutasi: "Penempatan awal Tim IT" },
        { penempatan_id: "PNM-002", magang_id: "MGN-2026-002", divisi_id: "DIV-01", pembimbing_lapangan_id: "PB-01", pembimbing_kampus_id: "PB-02", tanggal_mulai: "2026-08-01", tanggal_selesai: "2026-12-31", status_penempatan: "Aktif", catatan_mutasi: "Penempatan awal QA & Web" },
        { penempatan_id: "PNM-003", magang_id: "MGN-2026-003", divisi_id: "DIV-03", pembimbing_lapangan_id: "PB-04", pembimbing_kampus_id: "", tanggal_mulai: "2026-09-01", tanggal_selesai: "2026-12-20", status_penempatan: "Selesai", catatan_mutasi: "Selesai periode magang" },
        { penempatan_id: "PNM-004", magang_id: "MGN-2026-004", divisi_id: "DIV-02", pembimbing_lapangan_id: "PB-03", pembimbing_kampus_id: "", tanggal_mulai: "2026-10-01", tanggal_selesai: "2027-01-31", status_penempatan: "Aktif", catatan_mutasi: "Konten & kampanye digital" },
        { penempatan_id: "PNM-005", magang_id: "MGN-2026-005", divisi_id: "DIV-01", pembimbing_lapangan_id: "PB-01", pembimbing_kampus_id: "", tanggal_mulai: "2027-01-10", tanggal_selesai: "2027-04-10", status_penempatan: "Draft", catatan_mutasi: "Menunggu onboarding" }
      ],
      logbook: [
        { log_id: "LOG-001", magang_id: "MGN-2026-001", tanggal: "2026-12-21", jam_kerja: 7.5, ringkasan_kegiatan: "Merancang skema database & validasi form", output_hasil: "Draft ERD v2", link_bukti: "https://drive.google.com/log-001", status_verifikasi: "Disetujui", pembimbing_id: "PB-01", komentar_review: "Bagus, lanjutkan integrasi" },
        { log_id: "LOG-002", magang_id: "MGN-2026-002", tanggal: "2026-12-21", jam_kerja: 8, ringkasan_kegiatan: "Menjalankan pengujian regresi fitur logbook", output_hasil: "Laporan QA #12", link_bukti: "https://drive.google.com/log-002", status_verifikasi: "Disetujui", pembimbing_id: "PB-01", komentar_review: "Dokumentasi rapi" },
        { log_id: "LOG-003", magang_id: "MGN-2026-003", tanggal: "2026-12-17", jam_kerja: 6.5, ringkasan_kegiatan: "Rekonsiliasi jurnal kas kecil bulan berjalan", output_hasil: "Kertas kerja final", link_bukti: "https://drive.google.com/log-003", status_verifikasi: "Disetujui", pembimbing_id: "PB-04", komentar_review: "Sesuai standar" },
        { log_id: "LOG-004", magang_id: "MGN-2026-004", tanggal: "2026-12-21", jam_kerja: 7, ringkasan_kegiatan: "Menyusun draft copywriting kampanye akhir tahun", output_hasil: "3 opsi caption", link_bukti: "https://drive.google.com/log-004", status_verifikasi: "Revisi", pembimbing_id: "PB-03", komentar_review: "Sesuaikan tone dengan brand guide" },
        { log_id: "LOG-005", magang_id: "MGN-2026-001", tanggal: "2026-12-22", jam_kerja: 4, ringkasan_kegiatan: "Uji coba ekspor rekap bulanan ke Excel", output_hasil: "File uji coba", link_bukti: "https://drive.google.com/log-005", status_verifikasi: "Pending", pembimbing_id: "PB-01", komentar_review: "Menunggu pengecekan" }
      ],
      uangSaku: [
        { pencairan_id: "PYR-001", magang_id: "MGN-2026-001", periode_bulan: "2026-12", tarif_per_hari: 50000, hari_hadir_valid: 1, biaya_makan: 0, biaya_mcu: 0, potongan: 0, total_bayar: 50000, tanggal_bayar: "2026-12-22", metode_bayar: "Transfer", status_bayar: "Dibayar", surat_id: "SRT-006", catatan_bayar: "Uang saku peserta magang periode Desember 2026", nomor_pani_payment: "PANI/EXP/26/12/7260", progress_bayar: "Transfer", company: "GSM", program_magang: "PPDN Gorontalo", departemen_bayar: "ITC", submit_hr_date: "2026-12-20", kategori_bayar: "Uang Saku" },
        { pencairan_id: "PYR-002", magang_id: "MGN-2026-002", periode_bulan: "2026-12", tarif_per_hari: 50000, hari_hadir_valid: 1, biaya_makan: 0, biaya_mcu: 0, potongan: 0, total_bayar: 50000, tanggal_bayar: "2026-12-22", metode_bayar: "Transfer", status_bayar: "Dibayar", surat_id: "SRT-007", catatan_bayar: "Uang saku peserta magang periode Desember 2026", nomor_pani_payment: "PANI/EXP/26/12/7264", progress_bayar: "Transfer", company: "PETS", program_magang: "PPDN Gorontalo", departemen_bayar: "TS", submit_hr_date: "2026-12-20", kategori_bayar: "Uang Saku" },
        { pencairan_id: "PYR-003", magang_id: "MGN-2026-003", periode_bulan: "2026-12", tarif_per_hari: 50000, hari_hadir_valid: 1, biaya_makan: 0, biaya_mcu: 362000, potongan: 0, total_bayar: 412000, tanggal_bayar: "2026-12-20", metode_bayar: "Transfer", status_bayar: "Dibayar", surat_id: "SRT-008", catatan_bayar: "Pelunasan akhir & claim MCU", nomor_pani_payment: "PANI/EXP/26/12/6982", progress_bayar: "Transfer", company: "PBT", program_magang: "Politeknik Negeri Manado", departemen_bayar: "Finance", submit_hr_date: "2026-12-18", kategori_bayar: "Pembayaran MCU" },
        { pencairan_id: "PYR-004", magang_id: "MGN-2026-004", periode_bulan: "2026-12", tarif_per_hari: 45000, hari_hadir_valid: 0, biaya_makan: 0, biaya_mcu: 0, potongan: 0, total_bayar: 0, tanggal_bayar: "", metode_bayar: "Transfer", status_bayar: "Siap Bayar", surat_id: "", catatan_bayar: "Menunggu proses pembayaran Finance", nomor_pani_payment: "PANI/EXP/26/12/7702", progress_bayar: "Waiting For Payment", company: "PETS", program_magang: "PPDN Pohuwato", departemen_bayar: "EA", submit_hr_date: "2026-12-21", kategori_bayar: "Uang Saku" },
        { pencairan_id: "PYR-005", magang_id: "MGN-2026-005", periode_bulan: "2027-01", tarif_per_hari: 50000, hari_hadir_valid: 0, biaya_makan: 0, biaya_mcu: 0, potongan: 0, total_bayar: 0, tanggal_bayar: "", metode_bayar: "Transfer", status_bayar: "Draft", surat_id: "", catatan_bayar: "Pengajuan awal HR Admin", nomor_pani_payment: "PANI/EXP/27/01/7708", progress_bayar: "Submit HR Admin", company: "GSM", program_magang: "SMK 1 Marisa", departemen_bayar: "HR", submit_hr_date: "2026-12-22", kategori_bayar: "Uang Saku" }
      ],
      surat_menyurat: [
        { surat_id: "SRT-001", magang_id: "MGN-2026-001", pencairan_id: "", tanggal_request: "2026-07-20", jenis_surat: "Balasan", nomor_surat: "045/HRD-BAL/VII/2026", status_surat: "Terbit", tujuan_surat: "Dekan Fakultas Teknik UNG", link_file_pdf: "https://drive.google.com/srt-001", diunduh_at: "2026-07-25" },
        { surat_id: "SRT-002", magang_id: "MGN-2026-002", pencairan_id: "", tanggal_request: "2026-07-21", jenis_surat: "Balasan", nomor_surat: "046/HRD-BAL/VII/2026", status_surat: "Terbit", tujuan_surat: "Dekan Fakultas Teknik UNG", link_file_pdf: "https://drive.google.com/srt-002", diunduh_at: "2026-07-25" },
        { surat_id: "SRT-003", magang_id: "MGN-2026-003", pencairan_id: "", tanggal_request: "2026-12-15", jenis_surat: "Sertifikat", nomor_surat: "112/HRD-SRT/XII/2026", status_surat: "Terbit", tujuan_surat: "Direktur Politeknik Negeri Manado", link_file_pdf: "https://drive.google.com/srt-003", diunduh_at: "2026-12-20" },
        { surat_id: "SRT-006", magang_id: "MGN-2026-001", pencairan_id: "PYR-001", tanggal_request: "2026-12-22", jenis_surat: "Tanda Terima Uang Saku", nomor_surat: "KW-2026-12-001", status_surat: "Terbit", tujuan_surat: "Arsip Keuangan & Nadia Putri", link_file_pdf: "https://drive.google.com/kw-001", diunduh_at: "2026-12-22" },
        { surat_id: "SRT-007", magang_id: "MGN-2026-002", pencairan_id: "PYR-002", tanggal_request: "2026-12-22", jenis_surat: "Tanda Terima Uang Saku", nomor_surat: "KW-2026-12-002", status_surat: "Terbit", tujuan_surat: "Arsip Keuangan & Bima Sakti", link_file_pdf: "https://drive.google.com/kw-002", diunduh_at: "2026-12-22" },
        { surat_id: "SRT-008", magang_id: "MGN-2026-003", pencairan_id: "PYR-003", tanggal_request: "2026-12-20", jenis_surat: "Tanda Terima Uang Saku", nomor_surat: "KW-2026-12-003", status_surat: "Terbit", tujuan_surat: "Arsip Keuangan & Siti Rahmawati", link_file_pdf: "https://drive.google.com/kw-003", diunduh_at: "2026-12-20" }
      ],
      penilaian: [
        { nilai_id: "NIL-001", magang_id: "MGN-2026-001", pembimbing_id: "PB-01", nilai_disiplin: 92, nilai_teknis: 90, nilai_komunikasi: 88, nilai_akhir: 90, link_sertifikat: "", catatan_akhir: "Sangat proaktif dan komunikatif" },
        { nilai_id: "NIL-002", magang_id: "MGN-2026-002", pembimbing_id: "PB-01", nilai_disiplin: 89, nilai_teknis: 93, nilai_komunikasi: 86, nilai_akhir: 89.3, link_sertifikat: "", catatan_akhir: "Kuat di analisis teknis & QA" },
        { nilai_id: "NIL-003", magang_id: "MGN-2026-003", pembimbing_id: "PB-04", nilai_disiplin: 95, nilai_teknis: 91, nilai_komunikasi: 92, nilai_akhir: 92.7, link_sertifikat: "https://drive.google.com/sert-003", catatan_akhir: "Lulus dengan predikat sangat baik" },
        { nilai_id: "NIL-004", magang_id: "MGN-2026-004", pembimbing_id: "PB-03", nilai_disiplin: 86, nilai_teknis: 85, nilai_komunikasi: 90, nilai_akhir: 87, link_sertifikat: "", catatan_akhir: "Evaluasi tengah periode berjalan" }
      ],
      jadwal_kegiatan: [
        { jadwal_id: "JDW-001", magang_id: "MGN-2026-001", nama_kegiatan: "Onboarding & Orientasi IT", kategori: "Onboarding", tanggal_mulai: "2026-08-03", tanggal_selesai: "2026-08-05", pic: "PB-01", status: "Selesai", lokasi_link: "Kantor Pusat Lt. 3", catatan: "Pengenalan sistem & akses repo" },
        { jadwal_id: "JDW-002", magang_id: "MGN-2026-002", nama_kegiatan: "Review Tengah Periode QA", kategori: "Evaluasi", tanggal_mulai: "2026-10-15", tanggal_selesai: "2026-10-15", pic: "PB-01", status: "Selesai", lokasi_link: "https://meet.google.com/abc-defg-hij", catatan: "Evaluasi progres pengujian" },
        { jadwal_id: "JDW-003", magang_id: "MGN-2026-003", nama_kegiatan: "Sidang Akhir & Presentasi", kategori: "Presentasi", tanggal_mulai: "2026-12-18", tanggal_selesai: "2026-12-18", pic: "PB-04", status: "Selesai", lokasi_link: "Kantor Pusat Lt. 1", catatan: "Lulus dengan predikat sangat baik" },
        { jadwal_id: "JDW-004", magang_id: "MGN-2026-004", nama_kegiatan: "Workshop Kampanye Digital", kategori: "Pelatihan", tanggal_mulai: "2026-12-28", tanggal_selesai: "2026-12-29", pic: "PB-03", status: "Terjadwal", lokasi_link: "Kantor Pusat Lt. 2", catatan: "Materi konten media sosial" },
        { jadwal_id: "JDW-005", magang_id: "MGN-2026-005", nama_kegiatan: "Sesi Induksi Peserta Baru", kategori: "Onboarding", tanggal_mulai: "2027-01-11", tanggal_selesai: "2027-01-12", pic: "PB-01", status: "Draft", lokasi_link: "Kantor Pusat Lt. 3", catatan: "Menunggu konfirmasi kehadiran" }
      ],
      permintaan_magang: [],
      signatures: {} // Local digital signature images keyed by surat_id / request_id
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.peserta_magang) && Array.isArray(parsed.ref_divisi)) {
          if (!parsed.signatures) parsed.signatures = {};
          if (!Array.isArray(parsed.permintaan_magang)) parsed.permintaan_magang = [];
          return recalculateFormulas(parsed);
        }
      }
    } catch (e) {}
    const fresh = recalculateFormulas(createSeedDB());
    saveDB(fresh);
    return fresh;
  }

  function saveDB(db) {
    const computed = recalculateFormulas(db);
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(computed));
    return computed;
  }

  function resetDB() {
    const fresh = recalculateFormulas(createSeedDB());
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function parseNumericMoney(val) {
    if (typeof val === "number") return isFinite(val) ? val : 0;
    let s = String(val === null || val === undefined ? "" : val).replace(/rp|\s/gi, "");
    if (!s) return 0;
    if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
    else if (/^-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
    const n = Number(s);
    return isFinite(n) ? n : 0;
  }

  function isUangSakuPaid(u) {
    return String(u?.status_bayar || "").trim().toLowerCase() === "dibayar"
      || String(u?.progress_bayar || "").trim().toLowerCase() === "transfer";
  }

  function isUangSakuReady(u) {
    if (isUangSakuPaid(u)) return false;
    return String(u?.status_bayar || "").trim().toLowerCase() === "siap bayar"
      || String(u?.progress_bayar || "").trim().toLowerCase() === "waiting for payment";
  }

  // Jalankan ulang formula persis seperti di Google Sheet (ref_divisi & uangSaku)
  function recalculateFormulas(db) {
    db.ref_divisi.forEach(div => {
      const aktifCount = db.penempatan_magang.filter(
        p => p.divisi_id === div.divisi_id && String(p.status_penempatan).toLowerCase() === "aktif"
      ).length;
      div.kuota_terpakai = aktifCount;
      div.status_buka = aktifCount >= Number(div.kuota_maks || 0) ? "Penuh" : "Buka";
    });

    db.uangSaku.forEach(u => {
      const hasAnyComponent = [u.tarif_per_hari, u.hari_hadir_valid, u.biaya_makan, u.biaya_mcu, u.potongan]
        .some(v => v !== undefined && v !== null && String(v).trim() !== "");
      if (hasAnyComponent) {
        const tarif = parseNumericMoney(u.tarif_per_hari);
        const hari = parseNumericMoney(u.hari_hadir_valid);
        const makan = parseNumericMoney(u.biaya_makan);
        const mcu = parseNumericMoney(u.biaya_mcu);
        const pot = parseNumericMoney(u.potongan);
        u.total_bayar = (tarif * hari) + makan + mcu - pot;
      } else {
        u.total_bayar = parseNumericMoney(u.total_bayar);
      }
    });
    return db;
  }

  function getApiUrl() {
    const saved = localStorage.getItem(STORAGE_API_KEY);
    if (saved === "__LOCAL__") return "";
    if (saved && saved.trim()) return saved.trim();
    return DEFAULT_API_URL;
  }

  function setApiUrl(url) {
    const clean = String(url || "").trim();
    if (clean) localStorage.setItem(STORAGE_API_KEY, clean);
    else localStorage.setItem(STORAGE_API_KEY, "__LOCAL__");
    return clean;
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(magangId, extra) {
    const session = Object.assign({ magang_id: magangId, loginAt: new Date().toISOString() }, extra || {});
    localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
    return session;
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_SESSION_KEY);
  }

  function todayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function nextId(list, key, prefix, pad = 3) {
    let max = 0;
    const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("^" + esc + "(\\d+)$");
    list.forEach(item => {
      const match = String(item[key] || "").match(re);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > max) max = num;
      }
    });
    return prefix + String(max + 1).padStart(pad, "0");
  }

  // Panggilan remote ke Google Apps Script (bila API URL dikonfigurasi)
  async function callRemote(action, payload) {
    const apiUrl = getApiUrl();
    if (!apiUrl) return null;
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        redirect: "follow",
        body: JSON.stringify(Object.assign({ action }, payload || {}))
      });
      const text = await response.text();
      if (text.trim().startsWith("<")) {
        console.warn("[MagangStore] Web App mengembalikan HTML (kemungkinan izin akses belum diset ke 'Anyone / Siapa saja').");
        return {
          success: false,
          authError: true,
          networkError: true,
          message: "Web App Apps Script memerlukan izin 'Siapa saja (Anyone)' agar bisa diakses dari browser."
        };
      }
      const json = JSON.parse(text);
      return json;
    } catch (err) {
      const isFileProto = typeof window !== "undefined" && window.location && window.location.protocol === "file:";
      const hint = isFileProto
        ? "Aplikasi dibuka langsung dari file:// (origin 'null'). Jalankan lewat http://localhost (mis. Live Server / hosting) dan pastikan Web App Apps Script di-deploy dengan akses 'Anyone (Siapa saja)'."
        : "Gagal terhubung ke Web App Apps Script. Pastikan deployment diset ke 'Anyone (Siapa saja)' dan versi terbaru sudah di-deploy.";
      console.warn("[MagangStore] Remote API fallback ke mode lokal:", hint, err);
      return { success: false, networkError: true, authError: true, message: hint };
    }
  }

  function mergeBundleIntoLocal(bundle) {
    if (!bundle || !bundle.peserta) return;
    const db = loadDB();
    const mid = bundle.peserta.magang_id;

    if (Array.isArray(bundle.ref_divisi) && bundle.ref_divisi.length) db.ref_divisi = bundle.ref_divisi;
    if (Array.isArray(bundle.ref_pembimbing) && bundle.ref_pembimbing.length) db.ref_pembimbing = bundle.ref_pembimbing;

    const upsertSingle = (arr, item, key) => {
      const idx = arr.findIndex(x => x[key] === item[key]);
      if (idx >= 0) arr[idx] = item;
      else arr.push(item);
    };
    const replaceForParticipant = (tableKey, items) => {
      if (!Array.isArray(items)) return;
      db[tableKey] = db[tableKey].filter(x => x.magang_id !== mid).concat(items);
    };

    upsertSingle(db.peserta_magang, bundle.peserta, "magang_id");
    replaceForParticipant("pendaftaran", bundle.pendaftaran);
    replaceForParticipant("periodeMagang", bundle.periodeMagang);
    replaceForParticipant("penempatan_magang", bundle.penempatan_magang);
    replaceForParticipant("logbook", bundle.logbook);
    if (Array.isArray(bundle.uangSaku) && bundle.uangSaku.length) {
      replaceForParticipant("uangSaku", bundle.uangSaku);
    }
    if (Array.isArray(bundle.surat_menyurat)) {
      const preservedReceipts = db.surat_menyurat.filter(
        x => x.magang_id === mid && (String(x.jenis_surat || "").toLowerCase().includes("uang saku") || Boolean(x.pencairan_id))
      );
      const nonReceiptIds = new Set(bundle.surat_menyurat.map(x => x.surat_id));
      const keptReceipts = preservedReceipts.filter(r => !nonReceiptIds.has(r.surat_id));
      db.surat_menyurat = db.surat_menyurat.filter(x => x.magang_id !== mid).concat(bundle.surat_menyurat, keptReceipts);
    }
    replaceForParticipant("penilaian", bundle.penilaian);
    replaceForParticipant("jadwal_kegiatan", bundle.jadwal_kegiatan);

    saveDB(db);
  }

  // ============================================================================
  // PUBLIC API METHODS
  // ============================================================================

  const MagangStore = {
    SPREADSHEET_URL,
    DRIVE_FOLDER_URL,
    DEFAULT_API_URL,
    getApiUrl,
    setApiUrl,
    getSession,
    setSession,
    clearSession,
    resetDB,
    todayISO,

    listAllParticipants() {
      const db = loadDB();
      return db.peserta_magang.map(p => {
        const pendaftaran = db.pendaftaran.find(x => x.magang_id === p.magang_id) || null;
        const periode = db.periodeMagang.find(x => x.magang_id === p.magang_id) || null;
        const logs = db.logbook.filter(x => x.magang_id === p.magang_id);
        const revisiCount = logs.filter(l => l.status_verifikasi === "Revisi").length;
        return {
          peserta: p,
          pendaftaran,
          periode,
          revisiCount
        };
      });
    },

    getRefData() {
      const db = loadDB();
      return {
        ref_divisi: db.ref_divisi,
        ref_pembimbing: db.ref_pembimbing
      };
    },

    async login(identifier) {
      const clean = String(identifier || "").trim().toLowerCase();
      if (!clean) return { success: false, message: "Masukkan ID Magang, NIM/NIS, atau Email Anda." };

      // Coba remote terlebih dahulu bila API terhubung
      if (getApiUrl()) {
        const remote = await callRemote("login", { identifier: clean });
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          setSession(remote.data.peserta.magang_id, { source: "spreadsheet" });
          return { success: true, source: "spreadsheet", bundle: this.getParticipantBundle(remote.data.peserta.magang_id) };
        }
        if (remote && !remote.networkError) {
          return { success: false, message: remote.message || "Akun tidak ditemukan di Spreadsheet." };
        }
      }

      const db = loadDB();
      const found = db.peserta_magang.find(p =>
        String(p.magang_id || "").toLowerCase() === clean ||
        String(p.nim_nis || "").toLowerCase() === clean ||
        (p.email && String(p.email).toLowerCase() === clean)
      );

      if (!found) {
        return { success: false, message: `Peserta "${identifier}" belum terdaftar. Silakan gunakan tab Pendaftaran Baru.` };
      }

      setSession(found.magang_id, { source: "local" });
      return { success: true, source: "local", bundle: this.getParticipantBundle(found.magang_id) };
    },

    async refreshFromRemote(magangId) {
      if (!getApiUrl() || !magangId) return { synced: false, bundle: this.getParticipantBundle(magangId) };
      const remote = await callRemote("getParticipantBundle", { magang_id: magangId });
      if (remote && remote.success && remote.data) {
        mergeBundleIntoLocal(remote.data);
        return { synced: true, bundle: this.getParticipantBundle(magangId) };
      }
      return { synced: false, authError: Boolean(remote?.authError), message: remote?.message, bundle: this.getParticipantBundle(magangId) };
    },

    getParticipantBundle(magangId) {
      const db = loadDB();
      const peserta = db.peserta_magang.find(p => p.magang_id === magangId);
      if (!peserta) return null;

      const pendaftaran = db.pendaftaran.find(x => x.magang_id === magangId) || null;
      const periode = db.periodeMagang.find(x => x.magang_id === magangId) || null;
      const riwayatPenempatan = db.penempatan_magang.filter(x => x.magang_id === magangId);
      const penempatan = riwayatPenempatan.find(x => String(x.status_penempatan).toLowerCase() === "aktif")
        || riwayatPenempatan[riwayatPenempatan.length - 1]
        || null;
      const divisi = db.ref_divisi.find(d => d.divisi_id === (penempatan?.divisi_id || pendaftaran?.divisi_id)) || null;
      const pembimbingLapangan = penempatan?.pembimbing_lapangan_id
        ? db.ref_pembimbing.find(pb => pb.pembimbing_id === penempatan.pembimbing_lapangan_id) || null
        : null;
      const pembimbingKampus = penempatan?.pembimbing_kampus_id
        ? db.ref_pembimbing.find(pb => pb.pembimbing_id === penempatan.pembimbing_kampus_id) || null
        : null;

      const logbook = db.logbook
        .filter(x => x.magang_id === magangId)
        .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
      const uangSaku = db.uangSaku
        .filter(x => x.magang_id === magangId)
        .sort((a, b) => String(b.periode_bulan).localeCompare(String(a.periode_bulan)));
      const surat_menyurat = db.surat_menyurat
        .filter(x => x.magang_id === magangId)
        .sort((a, b) => String(b.tanggal_request).localeCompare(String(a.tanggal_request)));
      const penilaian = db.penilaian.find(x => x.magang_id === magangId) || null;
      const jadwal_kegiatan = db.jadwal_kegiatan
        .filter(x => x.magang_id === magangId)
        .sort((a, b) => String(a.tanggal_mulai).localeCompare(String(b.tanggal_mulai)));

      return {
        peserta,
        pendaftaran,
        periode,
        penempatan,
        divisi,
        pembimbingLapangan,
        pembimbingKampus,
        logbook,
        uangSaku,
        surat_menyurat,
        penilaian,
        jadwal_kegiatan,
        ref_divisi: db.ref_divisi,
        ref_pembimbing: db.ref_pembimbing,
        signatures: db.signatures || {}
      };
    },

    // Hitung status 5 tahapan workflow peserta secara otomatis (Uang Saku hanya di Admin Panel)
    computeLifecycle(bundle) {
      if (!bundle) return { currentStage: 1, stages: [], profileCompleteness: 0 };

      const p = bundle.peserta;
      const dft = bundle.pendaftaran;
      const prd = bundle.periode;
      const pnm = bundle.penempatan;
      const logs = bundle.logbook || [];
      const srts = bundle.surat_menyurat || [];
      const nil = bundle.penilaian;
      const jdws = bundle.jadwal_kegiatan || [];

      // Hitung kelengkapan profil (12 field inti)
      const requiredFields = [
        p.nama_lengkap, p.nim_nis, p.no_wa, p.email, p.Asal, p.AlamatLengkap,
        p.asal_instansi, p.prodi, p.picSekolah, p.JenisMagang, p.no_rekening,
        dft?.link_cv
      ];
      const filledCount = requiredFields.filter(v => String(v || "").trim().length > 0).length;
      const profileCompleteness = Math.round((filledCount / requiredFields.length) * 100);

      const selStatus = (dft?.status_seleksi || "Draft").toLowerCase();
      const isSubmitted = selStatus !== "draft";
      const isAccepted = selStatus === "diterima";
      const isRejected = selStatus === "ditolak";
      const isPeriodActiveOrDone = prd && ["aktif", "selesai"].includes(String(prd.status_magang).toLowerCase());
      const isPeriodDone = prd && String(prd.status_magang).toLowerCase() === "selesai";
      const hasPlacement = pnm && ["aktif", "selesai"].includes(String(pnm.status_penempatan).toLowerCase());
      const approvedLogs = logs.filter(l => l.status_verifikasi === "Disetujui").length;
      const revisiLogs = logs.filter(l => l.status_verifikasi === "Revisi").length;
      const hasSertifikat = Boolean(
        nil?.link_sertifikat ||
        srts.some(s => ["sertifikat", "surat keterangan selesai"].includes(String(s.jenis_surat).toLowerCase()) && s.status_surat === "Terbit")
      );
      const hasFinalPresentation = jdws.some(j => j.kategori === "Presentasi" && j.status === "Selesai");

      const stages = [
        {
          id: 1,
          key: "pendaftaran",
          title: "Pendaftaran & Profil",
          short: "Profil",
          status: isSubmitted ? "done" : "current",
          note: isSubmitted ? `Status: ${dft.status_seleksi}` : "Lengkapi & kirim form"
        },
        {
          id: 2,
          key: "seleksi",
          title: "Seleksi & Konfirmasi Mulai",
          short: "Seleksi",
          status: isRejected ? "error" : (isAccepted && isPeriodActiveOrDone ? "done" : (isSubmitted ? "current" : "locked")),
          note: isRejected ? "Tidak lolos seleksi" : (isAccepted ? `DoH: ${prd?.periode_mulai || p["Doh/Mulai"] || "Terjadwal"}` : `Tahap: ${dft?.status_seleksi || "Draft"}`)
        },
        {
          id: 3,
          key: "onboarding",
          title: "Onboarding & Penempatan",
          short: "Onboarding",
          status: hasPlacement ? (logs.length > 0 || isPeriodDone ? "done" : "current") : (isAccepted ? "current" : "locked"),
          note: hasPlacement ? `${bundle.divisi?.nama_divisi || p.Departemen}` : "Menunggu penempatan"
        },
        {
          id: 4,
          key: "logbook",
          title: "Aktivitas Harian & Logbook",
          short: "Logbook",
          status: isPeriodDone ? "done" : (revisiLogs > 0 ? "warning" : (hasPlacement ? "current" : "locked")),
          note: revisiLogs > 0 ? `${revisiLogs} perlu revisi!` : `${approvedLogs} hari disetujui`
        },
        {
          id: 5,
          key: "penutupan",
          title: "Penutupan & Administrasi Akhir",
          short: "Penutupan",
          status: hasSertifikat ? "done" : ((isPeriodDone || hasFinalPresentation || nil) ? "current" : "locked"),
          note: hasSertifikat ? "Sertifikat terbit" : (nil ? `Nilai akhir: ${nil.nilai_akhir}` : "Menunggu akhir periode")
        }
      ];

      // Tentukan tahap fokus utama saat ini
      let currentStage = 1;
      if (!isSubmitted) currentStage = 1;
      else if (!isAccepted || !isPeriodActiveOrDone) currentStage = 2;
      else if (revisiLogs > 0) currentStage = 4;
      else if (isPeriodDone || hasSertifikat) currentStage = 5;
      else if (logs.length === 0) currentStage = 3;
      else currentStage = 4;

      return { currentStage, stages, profileCompleteness, approvedLogs, revisiLogs };
    },

    // --- MUTATIONS (Sync ke Apps Script bila ada + simpan lokal) ---

    async registerParticipant(formData) {
      if (getApiUrl()) {
        const remote = await callRemote("register", formData);
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          setSession(remote.data.peserta.magang_id, { source: "spreadsheet" });
          return { success: true, synced: true, magang_id: remote.data.peserta.magang_id };
        }
      }

      const db = loadDB();
      const year = new Date().getFullYear();
      const magangId = nextId(db.peserta_magang, "magang_id", `MGN-${year}-`, 3);
      const daftarId = nextId(db.pendaftaran, "daftar_id", "DFT-", 3);
      const divObj = db.ref_divisi.find(d => d.divisi_id === formData.divisi_id);
      const statusAwal = formData.status_seleksi === "Draft" ? "Draft" : "Menunggu";

      db.peserta_magang.push({
        magang_id: magangId,
        nama_lengkap: formData.nama_lengkap || "",
        nim_nis: formData.nim_nis || "",
        no_wa: formData.no_wa || "",
        email: formData.email || "",
        "Doh/Mulai": formData.doh_mulai || "",
        Asal: formData.asal || "",
        AlamatLengkap: formData.alamat_lengkap || "",
        asal_instansi: formData.asal_instansi || "",
        prodi: formData.prodi || "",
        "LokasiUniversitas/Sekolah": formData.lokasi_instansi || "",
        picSekolah: formData.pic_sekolah || "",
        JenisMagang: formData.jenis_magang || "",
        Departemen: formData.departemen || divObj?.nama_divisi || "",
        Section: formData.section || "",
        Pic_Departement: formData.pic_departemen || "",
        "Nomor Surat": formData.nomor_surat || "",
        no_rekening: formData.no_rekening || ""
      });

      db.pendaftaran.push({
        daftar_id: daftarId,
        magang_id: magangId,
        tanggal_daftar: todayISO(),
        divisi_id: formData.divisi_id || "",
        link_cv: formData.link_cv || "",
        link_proposal: formData.link_proposal || "",
        link_surat_kampus: formData.link_surat_kampus || "",
        status_seleksi: statusAwal,
        catatan_admin: statusAwal === "Draft"
          ? "Draft pendaftaran disimpan peserta"
          : "Menunggu verifikasi berkas oleh tim L&D"
      });

      saveDB(db);
      setSession(magangId, { source: "local" });
      return { success: true, synced: false, magang_id: magangId };
    },

    async updateProfile(magangId, updates) {
      if (getApiUrl()) {
        const remote = await callRemote("updateProfile", Object.assign({ magang_id: magangId }, updates));
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          return { success: true, synced: true };
        }
      }

      const db = loadDB();
      const p = db.peserta_magang.find(x => x.magang_id === magangId);
      if (!p) return { success: false, message: "Peserta tidak ditemukan" };

      const mapFields = {
        nama_lengkap: "nama_lengkap",
        nim_nis: "nim_nis",
        no_wa: "no_wa",
        email: "email",
        doh_mulai: "Doh/Mulai",
        asal: "Asal",
        alamat_lengkap: "AlamatLengkap",
        asal_instansi: "asal_instansi",
        prodi: "prodi",
        lokasi_instansi: "LokasiUniversitas/Sekolah",
        pic_sekolah: "picSekolah",
        jenis_magang: "JenisMagang",
        departemen: "Departemen",
        section: "Section",
        nomor_surat: "Nomor Surat",
        no_rekening: "no_rekening"
      };
      Object.keys(mapFields).forEach(k => {
        if (updates[k] !== undefined) p[mapFields[k]] = updates[k];
      });

      let dft = db.pendaftaran.find(x => x.magang_id === magangId);
      if (!dft) {
        dft = {
          daftar_id: nextId(db.pendaftaran, "daftar_id", "DFT-", 3),
          magang_id: magangId,
          tanggal_daftar: todayISO(),
          divisi_id: updates.divisi_id || "",
          link_cv: "",
          link_proposal: "",
          link_surat_kampus: "",
          status_seleksi: "Draft",
          catatan_admin: ""
        };
        db.pendaftaran.push(dft);
      }
      if (updates.divisi_id !== undefined) {
        dft.divisi_id = updates.divisi_id;
        const divObj = db.ref_divisi.find(d => d.divisi_id === updates.divisi_id);
        if (divObj && !updates.departemen) p.Departemen = divObj.nama_divisi;
      }
      if (updates.link_cv !== undefined) dft.link_cv = updates.link_cv;
      if (updates.link_proposal !== undefined) dft.link_proposal = updates.link_proposal;
      if (updates.link_surat_kampus !== undefined) dft.link_surat_kampus = updates.link_surat_kampus;
      if (updates.status_seleksi && ["Draft", "Menunggu"].includes(updates.status_seleksi)) {
        // Hanya boleh mengubah Draft <-> Menunggu jika belum diproses lebih lanjut
        if (["Draft", "Menunggu"].includes(dft.status_seleksi)) {
          dft.status_seleksi = updates.status_seleksi;
          dft.catatan_admin = updates.status_seleksi === "Menunggu"
            ? "Berkas diajukan peserta, menunggu verifikasi tim L&D"
            : "Draft disimpan peserta";
        }
      }

      saveDB(db);
      return { success: true, synced: false };
    },

    async confirmStartDate(magangId, periodeId, dohMulai) {
      const note = `DoH/Mulai (${dohMulai}) dikonfirmasi sesuai oleh peserta pada ${todayISO()}`;
      if (getApiUrl()) {
        const remote = await callRemote("confirmStart", {
          magang_id: magangId,
          periode_id: periodeId,
          doh_mulai: dohMulai,
          keterangan_status: note
        });
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          return { success: true, synced: true };
        }
      }

      const db = loadDB();
      const p = db.peserta_magang.find(x => x.magang_id === magangId);
      if (p && dohMulai) p["Doh/Mulai"] = dohMulai;
      const prd = db.periodeMagang.find(x => x.periode_id === periodeId || x.magang_id === magangId);
      if (prd) {
        prd.keterangan_status = note;
      }
      saveDB(db);
      return { success: true, synced: false };
    },

    async submitLogbook(magangId, entry) {
      const db = loadDB();
      const penempatan = db.penempatan_magang.find(x => x.magang_id === magangId && x.status_penempatan === "Aktif")
        || db.penempatan_magang.find(x => x.magang_id === magangId);
      const rawPbId = entry.pembimbing_id && entry.pembimbing_id !== "__CUSTOM__" ? String(entry.pembimbing_id).trim() : "";
      const pembimbingId = rawPbId || penempatan?.pembimbing_lapangan_id || "";

      if (entry.mentor_wa && !entry.is_custom_mentor) {
        try { localStorage.setItem(`pani_mentor_wa_${magangId}`, entry.mentor_wa); } catch (e) {}
      }

      let remoteLogId = "";
      let uploadedDriveLink = entry.link_bukti || "";

      if (getApiUrl()) {
        const remotePayload = Object.assign({}, entry, {
          magang_id: magangId,
          pembimbing_id: pembimbingId
        });
        delete remotePayload.is_custom_mentor;
        const remote = await callRemote("submitLogbook", remotePayload);
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          remoteLogId = remote.log_id || "";
          uploadedDriveLink = remote.link_bukti || uploadedDriveLink;
          const refreshed = loadDB();
          if ((entry.local_preview_url || entry.mentor_wa) && remoteLogId) {
            if (!refreshed.logbookPreviews) refreshed.logbookPreviews = {};
            refreshed.logbookPreviews[remoteLogId] = {
              dataUrl: entry.local_preview_url || "",
              fileName: entry.file_name || "",
              fileMime: entry.file_mime || "",
              mentorWa: entry.mentor_wa || ""
            };
            saveDB(refreshed);
          }
          return { success: true, synced: true, log_id: remoteLogId, link_bukti: uploadedDriveLink };
        }
      }

      const logId = nextId(db.logbook, "log_id", "LOG-", 3);
      const finalLink = uploadedDriveLink || (entry.file_name ? DRIVE_FOLDER_URL : "");
      db.logbook.push({
        log_id: logId,
        magang_id: magangId,
        tanggal: entry.tanggal || todayISO(),
        jam_kerja: Number(entry.jam_kerja || 0),
        ringkasan_kegiatan: entry.ringkasan_kegiatan || "",
        output_hasil: entry.output_hasil || "",
        link_bukti: finalLink,
        status_verifikasi: "Pending",
        pembimbing_id: pembimbingId,
        no_wa_mentor: entry.mentor_wa || "",
        komentar_review: "Menunggu verifikasi pembimbing lapangan"
      });
      if (!db.logbookPreviews) db.logbookPreviews = {};
      if (entry.local_preview_url || entry.file_name || entry.mentor_wa) {
        db.logbookPreviews[logId] = {
          dataUrl: entry.local_preview_url || "",
          fileName: entry.file_name || "",
          fileMime: entry.file_mime || "",
          mentorWa: entry.mentor_wa || ""
        };
      }
      saveDB(db);
      return { success: true, synced: false, log_id: logId, link_bukti: finalLink };
    },

    async resubmitLogbook(magangId, logId, entry) {
      if (getApiUrl()) {
        const remote = await callRemote("resubmitLogbook", Object.assign({
          magang_id: magangId,
          log_id: logId
        }, entry));
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          return { success: true, synced: true };
        }
      }

      const db = loadDB();
      const target = db.logbook.find(l => l.log_id === logId && l.magang_id === magangId);
      if (!target) return { success: false, message: "Logbook tidak ditemukan" };

      target.tanggal = entry.tanggal || target.tanggal;
      target.jam_kerja = Number(entry.jam_kerja || target.jam_kerja);
      target.ringkasan_kegiatan = entry.ringkasan_kegiatan;
      target.output_hasil = entry.output_hasil;
      target.link_bukti = entry.link_bukti || target.link_bukti || (entry.file_name ? DRIVE_FOLDER_URL : "");
      if (entry.pembimbing_id) target.pembimbing_id = entry.pembimbing_id;
      target.status_verifikasi = "Pending";
      target.komentar_review = entry.catatan_perbaikan
        ? `[Perbaikan peserta] ${entry.catatan_perbaikan}`
        : "Telah diperbaiki peserta, menunggu verifikasi ulang mentor";

      if (entry.local_preview_url || entry.file_name) {
        if (!db.logbookPreviews) db.logbookPreviews = {};
        db.logbookPreviews[logId] = Object.assign({}, db.logbookPreviews[logId] || {}, {
          dataUrl: entry.local_preview_url || "",
          fileName: entry.file_name || "",
          fileMime: entry.file_mime || ""
        });
      }

      saveDB(db);
      return { success: true, synced: false };
    },

    getLogbookMeta(logId) {
      const db = loadDB();
      return {
        preview: (db.logbookPreviews && db.logbookPreviews[logId]) || null,
        signature: (db.signatures && db.signatures[logId]) || null
      };
    },

    async fetchLogbookReviewDetail(logId) {
      // Coba ambil live dari Apps Script terlebih dahulu
      if (getApiUrl() && logId) {
        const remote = await callRemote("getLogbookReviewDetail", { log_id: logId });
        if (remote && remote.success && remote.data && remote.data.log) {
          return { success: true, source: "spreadsheet", data: remote.data };
        }
      }
      // Fallback ke data lokal
      const db = loadDB();
      const log = db.logbook.find(l => String(l.log_id).toLowerCase() === String(logId || "").toLowerCase());
      if (!log) return { success: false, message: "Logbook tidak ditemukan." };
      const peserta = db.peserta_magang.find(p => p.magang_id === log.magang_id) || null;
      const mentor = db.ref_pembimbing.find(pb => pb.pembimbing_id === log.pembimbing_id) || null;
      const divisi = mentor ? db.ref_divisi.find(d => d.divisi_id === mentor.divisi_id) : null;
      return {
        success: true,
        source: "local",
        data: {
          log,
          peserta,
          mentor,
          divisi,
          preview: (db.logbookPreviews && db.logbookPreviews[log.log_id]) || null,
          signature: (db.signatures && db.signatures[log.log_id]) || null
        }
      };
    },

    async submitMentorLinkReview({ log_id, pembimbing_id, status_verifikasi, nilai_logbook, komentar_review, signature_base64, signed_by }) {
      if (status_verifikasi === "Revisi" && !String(komentar_review || "").trim()) {
        return { success: false, message: "Komentar revisi wajib diisi." };
      }

      let remoteRes = null;
      if (getApiUrl()) {
        remoteRes = await callRemote("submitMentorLinkReview", {
          log_id,
          pembimbing_id,
          status_verifikasi,
          nilai_logbook,
          komentar_review,
          signature_base64,
          signed_by
        });
      }

      const db = loadDB();
      const target = db.logbook.find(l => String(l.log_id).toLowerCase() === String(log_id || "").toLowerCase());
      const parts = [];
      if (nilai_logbook) parts.push(`[Nilai: ${nilai_logbook}/100]`);
      if (komentar_review) parts.push(String(komentar_review).trim());
      if (remoteRes?.signature_url) parts.push(`[TTD Mentor: ${remoteRes.signature_url}]`);
      else if (signed_by) parts.push(`[Ditandatangani oleh ${signed_by} pada ${todayISO()}]`);
      const finalComment = remoteRes?.komentar_review || parts.join(" ");

      if (target) {
        target.status_verifikasi = status_verifikasi;
        if (pembimbing_id) target.pembimbing_id = pembimbing_id;
        target.komentar_review = finalComment;
      }
      if (signature_base64) {
        if (!db.signatures) db.signatures = {};
        db.signatures[log_id] = {
          dataUrl: signature_base64,
          signedBy: signed_by || "",
          signedAt: new Date().toISOString(),
          score: nilai_logbook || "",
          driveUrl: remoteRes?.signature_url || ""
        };
      }
      saveDB(db);
      return {
        success: true,
        synced: Boolean(remoteRes && remoteRes.success),
        komentar_review: finalComment,
        signature_url: remoteRes?.signature_url || ""
      };
    },

    async markDocumentDownloaded(magangId, suratId, signatureDataUrl) {
      if (getApiUrl()) {
        const remote = await callRemote("markDocumentDownloaded", { magang_id: magangId, surat_id: suratId });
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
        }
      }

      const db = loadDB();
      const srt = db.surat_menyurat.find(s => s.surat_id === suratId);
      if (srt) {
        srt.diunduh_at = todayISO();
      }
      if (signatureDataUrl) {
        if (!db.signatures) db.signatures = {};
        db.signatures[suratId] = {
          dataUrl: signatureDataUrl,
          signedAt: new Date().toISOString()
        };
      }
      saveDB(db);
      return { success: true };
    },

    async requestSurat(magangId, payload) {
      if (getApiUrl()) {
        const remote = await callRemote("requestSurat", Object.assign({ magang_id: magangId }, payload));
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          return { success: true, synced: true };
        }
      }

      const db = loadDB();
      const suratId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
      db.surat_menyurat.push({
        surat_id: suratId,
        magang_id: magangId,
        pencairan_id: payload.pencairan_id || "",
        tanggal_request: todayISO(),
        jenis_surat: payload.jenis_surat || "Sertifikat",
        nomor_surat: "Menunggu penomoran L&D",
        status_surat: "Diproses",
        tujuan_surat: payload.tujuan_surat || "",
        link_file_pdf: payload.link_laporan_akhir || "",
        diunduh_at: ""
      });
      saveDB(db);
      return { success: true, synced: false, surat_id: suratId };
    },

    async confirmSchedule(magangId, jadwalId, note) {
      const updatedNote = note || `Kehadiran dikonfirmasi peserta (${todayISO()})`;
      if (getApiUrl()) {
        const remote = await callRemote("confirmSchedule", {
          magang_id: magangId,
          jadwal_id: jadwalId,
          status: "Terjadwal",
          catatan: updatedNote
        });
        if (remote && remote.success && remote.data) {
          mergeBundleIntoLocal(remote.data);
          return { success: true, synced: true };
        }
      }

      const db = loadDB();
      const j = db.jadwal_kegiatan.find(x => x.jadwal_id === jadwalId && x.magang_id === magangId);
      if (j) {
        if (j.status === "Draft") j.status = "Terjadwal";
        j.catatan = updatedNote;
      }
      saveDB(db);
      return { success: true, synced: false };
    },

    // ==========================================================================
    // ADMIN HR (L&D) METHODS — WORKFLOW 2
    // ==========================================================================

    getAdminBundle() {
      const db = loadDB();
      const totalPeserta = db.peserta_magang.length;
      const pesertaAktif = db.periodeMagang.filter(p => String(p.status_magang).toLowerCase() === "aktif").length;
      const pesertaSelesai = db.periodeMagang.filter(p => String(p.status_magang).toLowerCase() === "selesai").length;
      const pesertaDraft = db.periodeMagang.filter(p => String(p.status_magang).toLowerCase() === "draft").length;
      const paidRows = db.uangSaku.filter(isUangSakuPaid);
      const readyRows = db.uangSaku.filter(isUangSakuReady);
      const totalUangSakuDibayar = paidRows.reduce((s, u) => s + parseNumericMoney(u.total_bayar), 0);
      const totalUangSakuSiapBayar = readyRows.reduce((s, u) => s + parseNumericMoney(u.total_bayar), 0);
      const nilaiScores = db.penilaian.map(n => Number(n.nilai_akhir || 0)).filter(n => n > 0);
      const rataNilaiAkhir = nilaiScores.length
        ? Math.round((nilaiScores.reduce((a, b) => a + b, 0) / nilaiScores.length) * 10) / 10
        : 0;

      const pendingSeleksi = db.pendaftaran.filter(d => ["Draft", "Menunggu", "Wawancara"].includes(d.status_seleksi)).length;
      const pendingSurat = db.surat_menyurat.filter(s => ["Draft", "Diproses"].includes(s.status_surat)).length;
      const pendingPermintaan = (db.permintaan_magang || []).filter(r => r.status_request === "Diajukan").length;
      const readyToClose = db.peserta_magang.filter(p => {
        const prd = db.periodeMagang.find(x => x.magang_id === p.magang_id);
        const nil = db.penilaian.find(x => x.magang_id === p.magang_id);
        return prd && prd.status_magang === "Aktif" && nil;
      }).length;

      return {
        db,
        metrics: {
          totalPeserta,
          pesertaAktif,
          pesertaSelesai,
          pesertaDraft,
          totalUangSakuDibayar,
          totalUangSakuSiapBayar,
          uangSakuDibayarCount: paidRows.length,
          uangSakuSiapBayarCount: readyRows.length,
          rataNilaiAkhir,
          pendingSeleksi,
          pendingSurat,
          pendingPermintaan,
          readyToClose
        }
      };
    },

    async refreshAdminFromRemote() {
      if (!getApiUrl()) return { synced: false, data: this.getAdminBundle() };
      const remote = await callRemote("getAdminBundle", {});
      if (remote && remote.success && remote.data) {
        const current = loadDB();
        const merged = Object.assign({}, current, remote.data);
        saveDB(merged);
        return { synced: true, data: this.getAdminBundle() };
      }
      return { synced: false, authError: Boolean(remote?.authError), message: remote?.message, data: this.getAdminBundle() };
    },

    // 1. Verifikasi Pendaftaran & Kuota
    async adminUpdateSeleksi(daftarId, { status_seleksi, divisi_id, catatan_admin }) {
      const db = loadDB();
      const dft = db.pendaftaran.find(x => x.daftar_id === daftarId);
      if (!dft) return { success: false, message: "Data pendaftaran tidak ditemukan." };

      // Cek ketersediaan kuota bila akan mengubah menjadi Diterima
      const targetDivId = divisi_id || dft.divisi_id;
      const targetDiv = db.ref_divisi.find(d => d.divisi_id === targetDivId);
      if (status_seleksi === "Diterima" && targetDiv && Number(targetDiv.kuota_terpakai) >= Number(targetDiv.kuota_maks)) {
        return {
          success: false,
          message: `Kuota divisi ${targetDiv.nama_divisi} sudah PENUH (${targetDiv.kuota_terpakai}/${targetDiv.kuota_maks}). Pindahkan divisi atau tambah kuota terlebih dahulu.`
        };
      }

      if (getApiUrl()) {
        const remote = await callRemote("adminUpdateSeleksi", {
          daftar_id: daftarId,
          status_seleksi,
          divisi_id: targetDivId,
          catatan_admin
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      dft.status_seleksi = status_seleksi;
      if (targetDivId) dft.divisi_id = targetDivId;
      dft.catatan_admin = catatan_admin !== undefined ? catatan_admin : dft.catatan_admin;
      saveDB(db);
      return { success: true, synced: false };
    },

    // 2. Penempatan & Master Data (Buat/Update magang_id + periodeMagang + penempatan_magang + optional Surat Balasan)
    async adminSaveMasterAndPlacement(payload) {
      const db = loadDB();
      const divObj = db.ref_divisi.find(d => d.divisi_id === payload.divisi_id);
      const pbObj = db.ref_pembimbing.find(p => p.pembimbing_id === payload.pembimbing_lapangan_id);

      // Validasi kuota jika menetapkan penempatan Aktif baru pada divisi yang penuh
      const existingActivePnm = payload.magang_id
        ? db.penempatan_magang.find(x => x.magang_id === payload.magang_id && x.status_penempatan === "Aktif")
        : null;
      const isChangingDivOrActivating = (payload.status_penempatan || "Aktif") === "Aktif" &&
        (!existingActivePnm || existingActivePnm.divisi_id !== payload.divisi_id);
      if (isChangingDivOrActivating && divObj && Number(divObj.kuota_terpakai) >= Number(divObj.kuota_maks)) {
        return {
          success: false,
          message: `Kuota divisi ${divObj.nama_divisi} penuh (${divObj.kuota_terpakai}/${divObj.kuota_maks}).`
        };
      }

      if (getApiUrl()) {
        const remote = await callRemote("adminSaveMasterAndPlacement", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true, magang_id: payload.magang_id };
        }
      }

      const year = new Date().getFullYear();
      const magangId = payload.magang_id || nextId(db.peserta_magang, "magang_id", `MGN-${year}-`, 3);

      let peserta = db.peserta_magang.find(p => p.magang_id === magangId);
      const pesertaRecord = {
        magang_id: magangId,
        nama_lengkap: payload.nama_lengkap || peserta?.nama_lengkap || "",
        nim_nis: payload.nim_nis || peserta?.nim_nis || "",
        no_wa: payload.no_wa !== undefined ? payload.no_wa : (peserta?.no_wa || ""),
        email: payload.email !== undefined ? payload.email : (peserta?.email || ""),
        "Doh/Mulai": payload.periode_mulai || payload.doh_mulai || peserta?.["Doh/Mulai"] || "",
        Asal: payload.asal !== undefined ? payload.asal : (peserta?.Asal || ""),
        AlamatLengkap: payload.alamat_lengkap !== undefined ? payload.alamat_lengkap : (peserta?.AlamatLengkap || ""),
        asal_instansi: payload.asal_instansi !== undefined ? payload.asal_instansi : (peserta?.asal_instansi || ""),
        prodi: payload.prodi !== undefined ? payload.prodi : (peserta?.prodi || ""),
        "LokasiUniversitas/Sekolah": payload.lokasi_instansi !== undefined ? payload.lokasi_instansi : (peserta?.["LokasiUniversitas/Sekolah"] || ""),
        picSekolah: payload.pic_sekolah !== undefined ? payload.pic_sekolah : (peserta?.picSekolah || ""),
        JenisMagang: payload.jenis_magang !== undefined ? payload.jenis_magang : (peserta?.JenisMagang || ""),
        Departemen: payload.departemen || divObj?.nama_divisi || peserta?.Departemen || "",
        Section: payload.section !== undefined ? payload.section : (peserta?.Section || ""),
        Pic_Departement: payload.pic_departemen || pbObj?.nama_lengkap || peserta?.Pic_Departement || "",
        "Nomor Surat": payload.nomor_surat !== undefined ? payload.nomor_surat : (peserta?.["Nomor Surat"] || ""),
        no_rekening: payload.no_rekening !== undefined ? payload.no_rekening : (peserta?.no_rekening || "")
      };

      if (peserta) Object.assign(peserta, pesertaRecord);
      else db.peserta_magang.push(pesertaRecord);

      // Periode Magang
      if (payload.periode_mulai && payload.periode_selesai) {
        const d1 = new Date(payload.periode_mulai);
        const d2 = new Date(payload.periode_selesai);
        const durasi = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
        let prd = db.periodeMagang.find(x => x.magang_id === magangId);
        const prdData = {
          magang_id: magangId,
          periode_mulai: payload.periode_mulai,
          periode_selesai: payload.periode_selesai,
          status_magang: payload.status_magang || "Aktif",
          durasi_hari: durasi,
          keterangan_status: payload.keterangan_status || "Ditetapkan oleh Admin HR"
        };
        if (prd) Object.assign(prd, prdData);
        else {
          prdData.periode_id = nextId(db.periodeMagang, "periode_id", "PRD-", 3);
          db.periodeMagang.push(prdData);
        }
      }

      // Penempatan Magang
      if (payload.divisi_id) {
        let pnm = payload.penempatan_id
          ? db.penempatan_magang.find(x => x.penempatan_id === payload.penempatan_id)
          : db.penempatan_magang.find(x => x.magang_id === magangId && ["Draft", "Aktif"].includes(x.status_penempatan));
        const pnmData = {
          magang_id: magangId,
          divisi_id: payload.divisi_id,
          pembimbing_lapangan_id: payload.pembimbing_lapangan_id || "",
          pembimbing_kampus_id: payload.pembimbing_kampus_id || "",
          tanggal_mulai: payload.periode_mulai || todayISO(),
          tanggal_selesai: payload.periode_selesai || "",
          status_penempatan: payload.status_penempatan || "Aktif",
          catatan_mutasi: payload.catatan_mutasi || "Penempatan awal oleh HR"
        };
        if (pnm) Object.assign(pnm, pnmData);
        else {
          pnmData.penempatan_id = nextId(db.penempatan_magang, "penempatan_id", "PNM-", 3);
          db.penempatan_magang.push(pnmData);
        }
      }

      // Opsional: Terbitkan Surat Balasan / Pengantar
      if (payload.terbitkan_surat_balasan) {
        const srtId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
        db.surat_menyurat.push({
          surat_id: srtId,
          magang_id: magangId,
          pencairan_id: "",
          tanggal_request: todayISO(),
          jenis_surat: payload.jenis_surat_balasan || "Balasan",
          nomor_surat: payload.nomor_surat_balasan || `${srtId.replace("SRT-", "")}/HRD-BAL/${new Date().getFullYear()}`,
          status_surat: "Terbit",
          tujuan_surat: payload.tujuan_surat_balasan || `Pimpinan ${pesertaRecord.asal_instansi || "Instansi"}`,
          link_file_pdf: payload.link_surat_balasan || "",
          diunduh_at: ""
        });
      }

      // Opsional: Jika ada pendaftaran dan masih Menunggu, tandai Diterima
      const dft = db.pendaftaran.find(x => x.magang_id === magangId);
      if (dft && ["Draft", "Menunggu", "Wawancara"].includes(dft.status_seleksi) && (payload.status_magang === "Aktif" || payload.status_penempatan === "Aktif")) {
        dft.status_seleksi = "Diterima";
      }

      saveDB(db);
      return { success: true, synced: false, magang_id: magangId };
    },

    // 3a. Mutasi Departemen / Pembimbing (Tambah baris baru di penempatan_magang)
    async adminMutatePlacement({ magang_id, divisi_id, pembimbing_lapangan_id, pembimbing_kampus_id, section, tanggal_mulai, tanggal_selesai, catatan_mutasi }) {
      const db = loadDB();
      const targetDiv = db.ref_divisi.find(d => d.divisi_id === divisi_id);
      const oldActive = db.penempatan_magang.find(p => p.magang_id === magang_id && p.status_penempatan === "Aktif");

      if (targetDiv && (!oldActive || oldActive.divisi_id !== divisi_id) && Number(targetDiv.kuota_terpakai) >= Number(targetDiv.kuota_maks)) {
        return { success: false, message: `Kuota divisi tujuan (${targetDiv.nama_divisi}) sudah penuh (${targetDiv.kuota_terpakai}/${targetDiv.kuota_maks}).` };
      }

      if (getApiUrl()) {
        const remote = await callRemote("adminMutatePlacement", {
          old_penempatan_id: oldActive?.penempatan_id || "",
          magang_id,
          divisi_id,
          pembimbing_lapangan_id,
          pembimbing_kampus_id,
          section,
          tanggal_mulai,
          tanggal_selesai,
          catatan_mutasi
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      if (oldActive) {
        oldActive.status_penempatan = "Mutasi";
        oldActive.tanggal_selesai = tanggal_mulai || todayISO();
      }

      const prd = db.periodeMagang.find(x => x.magang_id === magang_id);
      const newPnmId = nextId(db.penempatan_magang, "penempatan_id", "PNM-", 3);
      db.penempatan_magang.push({
        penempatan_id: newPnmId,
        magang_id,
        divisi_id,
        pembimbing_lapangan_id: pembimbing_lapangan_id || "",
        pembimbing_kampus_id: pembimbing_kampus_id || oldActive?.pembimbing_kampus_id || "",
        tanggal_mulai: tanggal_mulai || todayISO(),
        tanggal_selesai: tanggal_selesai || prd?.periode_selesai || "",
        status_penempatan: "Aktif",
        catatan_mutasi: catatan_mutasi || "Mutasi penempatan oleh Admin HR"
      });

      const peserta = db.peserta_magang.find(p => p.magang_id === magang_id);
      const pbObj = db.ref_pembimbing.find(pb => pb.pembimbing_id === pembimbing_lapangan_id);
      if (peserta) {
        if (targetDiv) peserta.Departemen = targetDiv.nama_divisi;
        if (section) peserta.Section = section;
        if (pbObj) peserta.Pic_Departement = pbObj.nama_lengkap;
      }

      saveDB(db);
      return { success: true, synced: false, penempatan_id: newPnmId };
    },

    // 3b. Perpanjangan Periode Magang
    async adminExtendPeriod({ magang_id, periode_selesai, keterangan_status }) {
      const db = loadDB();
      const prd = db.periodeMagang.find(x => x.magang_id === magang_id);
      if (!prd) return { success: false, message: "Periode magang tidak ditemukan." };
      const d1 = new Date(prd.periode_mulai);
      const d2 = new Date(periode_selesai);
      const durasi = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
      const activePnm = db.penempatan_magang.find(x => x.magang_id === magang_id && x.status_penempatan === "Aktif");

      if (getApiUrl()) {
        const remote = await callRemote("adminExtendPeriod", {
          periode_id: prd.periode_id,
          active_penempatan_id: activePnm?.penempatan_id || "",
          periode_selesai,
          durasi_hari: durasi,
          status_magang: "Aktif",
          keterangan_status: keterangan_status || `Diperpanjang hingga ${periode_selesai}`
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      prd.periode_selesai = periode_selesai;
      prd.durasi_hari = durasi;
      prd.status_magang = "Aktif";
      prd.keterangan_status = keterangan_status || `Periode diperpanjang s.d. ${periode_selesai}`;
      if (activePnm) activePnm.tanggal_selesai = periode_selesai;

      saveDB(db);
      return { success: true, synced: false };
    },

    // 4. Rekonsiliasi & Pencairan Uang Saku (Draft -> Siap Bayar -> Dibayar + auto link Tanda Terima)
    async adminSaveUangSaku(payload) {
      const db = loadDB();
      const peserta = db.peserta_magang.find(p => p.magang_id === payload.magang_id);

      if (getApiUrl()) {
        const remote = await callRemote("adminSaveUangSaku", Object.assign({
          nama_lengkap: peserta?.nama_lengkap || ""
        }, payload));
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      let record = payload.pencairan_id
        ? db.uangSaku.find(u => u.pencairan_id === payload.pencairan_id)
        : null;

      const pencairanId = record ? record.pencairan_id : nextId(db.uangSaku, "pencairan_id", "PYR-", 3);
      let suratId = payload.surat_id !== undefined ? payload.surat_id : (record?.surat_id || "");

      // Sinkronkan status_bayar <-> 8 tahap progress_bayar Pani Payment
      let progressBayar = payload.progress_bayar !== undefined ? payload.progress_bayar : (record?.progress_bayar || "");
      let statusBayar = payload.status_bayar !== undefined ? payload.status_bayar : (record?.status_bayar || "Draft");
      if (progressBayar === "Transfer") statusBayar = "Dibayar";
      else if (progressBayar === "Waiting For Payment") statusBayar = "Siap Bayar";
      else if (!progressBayar) {
        progressBayar = statusBayar === "Dibayar" ? "Transfer" : (statusBayar === "Siap Bayar" ? "Waiting For Payment" : "Submit HR Admin");
      }

      // Saat status diubah menjadi Dibayar / Transfer dan belum punya surat Tanda Terima Uang Saku, terbitkan otomatis!
      if (statusBayar === "Dibayar" && !suratId) {
        suratId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
        const periodeStr = String(payload.periode_bulan || todayISO().slice(0, 7));
        const kwNum = payload.nomor_kwitansi || `KW-${periodeStr}-${suratId.replace("SRT-", "")}`;
        db.surat_menyurat.push({
          surat_id: suratId,
          magang_id: payload.magang_id,
          pencairan_id: pencairanId,
          tanggal_request: payload.tanggal_bayar || todayISO(),
          jenis_surat: "Tanda Terima Uang Saku",
          nomor_surat: kwNum,
          status_surat: "Terbit",
          tujuan_surat: `Arsip Keuangan & ${peserta?.nama_lengkap || payload.magang_id}`,
          link_file_pdf: payload.link_kwitansi || "",
          diunduh_at: ""
        });
      }

      const updated = {
        pencairan_id: pencairanId,
        magang_id: payload.magang_id,
        periode_bulan: payload.periode_bulan,
        tarif_per_hari: Number(payload.tarif_per_hari || 0),
        hari_hadir_valid: Number(payload.hari_hadir_valid || 0),
        biaya_makan: Number(payload.biaya_makan || 0),
        biaya_mcu: Number(payload.biaya_mcu || 0),
        potongan: Number(payload.potongan || 0),
        total_bayar: 0, // recalculated by saveDB
        tanggal_bayar: statusBayar === "Dibayar" ? (payload.tanggal_bayar || todayISO()) : (payload.tanggal_bayar || ""),
        metode_bayar: payload.metode_bayar || "Transfer",
        status_bayar: statusBayar,
        surat_id: suratId,
        catatan_bayar: payload.catatan_bayar || "",
        nomor_pani_payment: payload.nomor_pani_payment !== undefined ? payload.nomor_pani_payment : (record?.nomor_pani_payment || ""),
        progress_bayar: progressBayar,
        company: payload.company || record?.company || "GSM",
        program_magang: payload.program_magang !== undefined ? payload.program_magang : (record?.program_magang || peserta?.asal_instansi || ""),
        departemen_bayar: payload.departemen_bayar !== undefined ? payload.departemen_bayar : (record?.departemen_bayar || peserta?.Departemen || ""),
        submit_hr_date: payload.submit_hr_date !== undefined ? payload.submit_hr_date : (record?.submit_hr_date || todayISO()),
        kategori_bayar: payload.kategori_bayar || record?.kategori_bayar || "Uang Saku"
      };

      if (record) Object.assign(record, updated);
      else db.uangSaku.push(updated);

      saveDB(db);
      return { success: true, synced: false, pencairan_id: pencairanId, surat_id: suratId };
    },

    // 5a. Terbitkan / Update Surat di surat_menyurat
    async adminPublishSurat(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminPublishSurat", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      let srt = payload.surat_id ? db.surat_menyurat.find(s => s.surat_id === payload.surat_id) : null;
      if (srt) {
        if (payload.jenis_surat) srt.jenis_surat = payload.jenis_surat;
        if (payload.nomor_surat !== undefined) srt.nomor_surat = payload.nomor_surat;
        if (payload.status_surat) srt.status_surat = payload.status_surat;
        if (payload.tujuan_surat !== undefined) srt.tujuan_surat = payload.tujuan_surat;
        if (payload.link_file_pdf !== undefined) srt.link_file_pdf = payload.link_file_pdf;
        if (payload.pencairan_id !== undefined) srt.pencairan_id = payload.pencairan_id;
      } else {
        const newId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
        srt = {
          surat_id: newId,
          magang_id: payload.magang_id,
          pencairan_id: payload.pencairan_id || "",
          tanggal_request: todayISO(),
          jenis_surat: payload.jenis_surat || "Balasan",
          nomor_surat: payload.nomor_surat || "",
          status_surat: payload.status_surat || "Terbit",
          tujuan_surat: payload.tujuan_surat || "",
          link_file_pdf: payload.link_file_pdf || "",
          diunduh_at: ""
        };
        db.surat_menyurat.push(srt);
      }

      // Bila jenis Sertifikat terbit & punya link PDF, sinkronkan juga ke penilaian.link_sertifikat
      if (String(srt.jenis_surat).toLowerCase() === "sertifikat" && srt.status_surat === "Terbit" && srt.link_file_pdf) {
        const nil = db.penilaian.find(n => n.magang_id === srt.magang_id);
        if (nil) nil.link_sertifikat = srt.link_file_pdf;
      }

      saveDB(db);
      return { success: true, synced: false, surat_id: srt.surat_id };
    },

    // 5b. Penutupan Magang: Verifikasi nilai -> Ubah periode Selesai -> Terbitkan Sertifikat/Arsip PDF
    async adminCloseInternship({ magang_id, nomor_surat, tujuan_surat, link_sertifikat, jenis_surat, surat_id, keterangan_status }) {
      const db = loadDB();
      const nil = db.penilaian.find(n => n.magang_id === magang_id);
      if (!nil) {
        return { success: false, message: "Penilaian dari pembimbing lapangan belum lengkap di sheet penilaian." };
      }

      if (getApiUrl()) {
        const remote = await callRemote("adminCloseInternship", {
          magang_id,
          nomor_surat,
          tujuan_surat,
          link_sertifikat,
          jenis_surat: jenis_surat || "Sertifikat",
          surat_id: surat_id || "",
          keterangan_status
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      const prd = db.periodeMagang.find(p => p.magang_id === magang_id);
      if (prd) {
        prd.status_magang = "Selesai";
        prd.keterangan_status = keterangan_status || `Selesai & terbit sertifikat (${todayISO()})`;
      }

      db.penempatan_magang
        .filter(p => p.magang_id === magang_id && p.status_penempatan === "Aktif")
        .forEach(p => { p.status_penempatan = "Selesai"; });

      if (link_sertifikat) {
        nil.link_sertifikat = link_sertifikat;
      }

      const existingSrt = surat_id
        ? db.surat_menyurat.find(s => s.surat_id === surat_id)
        : db.surat_menyurat.find(s => s.magang_id === magang_id && ["sertifikat", "surat keterangan selesai"].includes(String(s.jenis_surat).toLowerCase()) && s.status_surat !== "Terbit");

      if (existingSrt) {
        existingSrt.nomor_surat = nomor_surat || existingSrt.nomor_surat;
        existingSrt.tujuan_surat = tujuan_surat || existingSrt.tujuan_surat;
        existingSrt.link_file_pdf = link_sertifikat || existingSrt.link_file_pdf;
        existingSrt.status_surat = "Terbit";
      } else {
        const newSrtId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
        db.surat_menyurat.push({
          surat_id: newSrtId,
          magang_id,
          pencairan_id: "",
          tanggal_request: todayISO(),
          jenis_surat: jenis_surat || "Sertifikat",
          nomor_surat: nomor_surat || `${newSrtId.replace("SRT-", "")}/HRD-SRT/${new Date().getFullYear()}`,
          status_surat: "Terbit",
          tujuan_surat: tujuan_surat || "",
          link_file_pdf: link_sertifikat || "",
          diunduh_at: ""
        });
      }

      saveDB(db);
      return { success: true, synced: false };
    },

    // Master Data Divisi & Jadwal Kegiatan
    async adminSaveDivision(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminSaveDivision", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      if (payload.divisi_id) {
        const div = db.ref_divisi.find(d => d.divisi_id === payload.divisi_id);
        if (div) {
          div.nama_divisi = payload.nama_divisi;
          div.unit_kerja = payload.unit_kerja;
          div.lokasi = payload.lokasi;
          div.kuota_maks = Number(payload.kuota_maks || 1);
        }
      } else {
        const newId = nextId(db.ref_divisi, "divisi_id", "DIV-", 2);
        db.ref_divisi.push({
          divisi_id: newId,
          nama_divisi: payload.nama_divisi,
          unit_kerja: payload.unit_kerja || "",
          lokasi: payload.lokasi || "",
          kuota_maks: Number(payload.kuota_maks || 2),
          kuota_terpakai: 0,
          status_buka: "Buka"
        });
      }
      saveDB(db);
      return { success: true, synced: false };
    },

    async adminSaveSchedule(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminSaveSchedule", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }
      const newId = nextId(db.jadwal_kegiatan, "jadwal_id", "JDW-", 3);
      db.jadwal_kegiatan.push({
        jadwal_id: newId,
        magang_id: payload.magang_id,
        nama_kegiatan: payload.nama_kegiatan,
        kategori: payload.kategori || "Onboarding",
        tanggal_mulai: payload.tanggal_mulai || todayISO(),
        tanggal_selesai: payload.tanggal_selesai || payload.tanggal_mulai || todayISO(),
        pic: payload.pic || "",
        status: payload.status || "Terjadwal",
        lokasi_link: payload.lokasi_link || "",
        catatan: payload.catatan || ""
      });
      saveDB(db);
      return { success: true, synced: false, jadwal_id: newId };
    },

    // Kelola Biodata Lengkap Peserta (18 Kolom peserta_magang)
    async adminSaveBiodata(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminSaveBiodata", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true, magang_id: payload.magang_id };
        }
      }

      const year = new Date().getFullYear();
      const magangId = payload.magang_id || nextId(db.peserta_magang, "magang_id", `MGN-${year}-`, 3);
      const record = {
        magang_id: magangId,
        nama_lengkap: payload.nama_lengkap || "",
        nim_nis: payload.nim_nis || "",
        no_wa: payload.no_wa || "",
        email: payload.email || "",
        "Doh/Mulai": payload.doh_mulai || "",
        Asal: payload.asal || "",
        AlamatLengkap: payload.alamat_lengkap || "",
        asal_instansi: payload.asal_instansi || "",
        prodi: payload.prodi || "",
        "LokasiUniversitas/Sekolah": payload.lokasi_instansi || "",
        picSekolah: payload.pic_sekolah || "",
        JenisMagang: payload.jenis_magang || "",
        Departemen: payload.departemen || "",
        Section: payload.section || "",
        Pic_Departement: payload.pic_departemen || "",
        "Nomor Surat": payload.nomor_surat || "",
        no_rekening: payload.no_rekening || "",
        fakultas: payload.fakultas || ""
      };

      const existing = db.peserta_magang.find(p => p.magang_id === magangId);
      if (existing) Object.assign(existing, record);
      else db.peserta_magang.push(record);

      saveDB(db);
      return { success: true, synced: false, magang_id: magangId };
    },

    async adminDeleteBiodata(magangId) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminDeleteBiodata", { magang_id: magangId });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      db.peserta_magang = db.peserta_magang.filter(p => p.magang_id !== magangId);
      saveDB(db);
      return { success: true, synced: false };
    },

    // Operasi Bulk / Massal untuk seluruh 6 modul Admin HR
    async adminBulkAction(op, ids, updates) {
      const targetIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
      const u = updates || {};
      if (!targetIds.length) return { success: false, message: "Pilih minimal 1 data terlebih dahulu." };

      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("bulkAdminUpdate", { op, ids: targetIds, updates: u });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return {
            success: true,
            synced: true,
            updated: remote.updated ?? targetIds.length,
            skipped: remote.skipped || []
          };
        }
      }

      let updated = 0;
      const skipped = [];

      if (op === "biodataUpdate") {
        targetIds.forEach(id => {
          const p = db.peserta_magang.find(x => x.magang_id === id);
          if (!p) { skipped.push(id); return; }
          if (u.Departemen) p.Departemen = u.Departemen;
          if (u.Section) p.Section = u.Section;
          if (u.JenisMagang) p.JenisMagang = u.JenisMagang;
          if (u.asal_instansi) p.asal_instansi = u.asal_instansi;
          if (u.fakultas) p.fakultas = u.fakultas;
          if (u.prodi) p.prodi = u.prodi;
          if (u["LokasiUniversitas/Sekolah"]) p["LokasiUniversitas/Sekolah"] = u["LokasiUniversitas/Sekolah"];
          if (u.picSekolah) p.picSekolah = u.picSekolah;
          if (u.Asal) p.Asal = u.Asal;
          if (u["Doh/Mulai"]) p["Doh/Mulai"] = u["Doh/Mulai"];
          updated++;
        });
      } else if (op === "biodataDelete") {
        const idSet = new Set(targetIds);
        const before = db.peserta_magang.length;
        db.peserta_magang = db.peserta_magang.filter(p => !idSet.has(p.magang_id));
        updated = before - db.peserta_magang.length;
      } else if (op === "seleksiUpdate") {
        targetIds.forEach(id => {
          const d = db.pendaftaran.find(x => x.daftar_id === id);
          if (!d) { skipped.push(id); return; }
          if (u.status_seleksi) d.status_seleksi = u.status_seleksi;
          if (u.divisi_id) d.divisi_id = u.divisi_id;
          if (u.catatan_admin !== undefined && u.catatan_admin !== "") d.catatan_admin = u.catatan_admin;
          updated++;
        });
      } else if (op === "placementUpdate") {
        const divObj = u.divisi_id ? db.ref_divisi.find(d => d.divisi_id === u.divisi_id) : null;
        const pbObj = u.pembimbing_lapangan_id ? db.ref_pembimbing.find(pb => pb.pembimbing_id === u.pembimbing_lapangan_id) : null;
        targetIds.forEach((magangId, idx) => {
          const p = db.peserta_magang.find(x => x.magang_id === magangId);
          if (!p) { skipped.push(magangId); return; }
          if (u.periode_mulai || u.periode_selesai || u.status_magang) {
            let prd = db.periodeMagang.find(x => x.magang_id === magangId);
            const pmStart = u.periode_mulai || prd?.periode_mulai || todayISO();
            const pmEnd = u.periode_selesai || prd?.periode_selesai || "";
            const dur = (pmStart && pmEnd)
              ? Math.max(1, Math.round((new Date(pmEnd) - new Date(pmStart)) / (1000 * 60 * 60 * 24)))
              : Number(prd?.durasi_hari || 0);
            if (prd) {
              prd.periode_mulai = pmStart;
              prd.periode_selesai = pmEnd;
              prd.durasi_hari = dur;
              if (u.status_magang) prd.status_magang = u.status_magang;
              if (u.catatan_mutasi) prd.keterangan_status = u.catatan_mutasi;
            } else {
              db.periodeMagang.push({
                periode_id: nextId(db.periodeMagang, "periode_id", "PRD-", 3),
                magang_id: magangId,
                periode_mulai: pmStart,
                periode_selesai: pmEnd,
                status_magang: u.status_magang || "Aktif",
                durasi_hari: dur,
                keterangan_status: u.catatan_mutasi || "Bulk update HR"
              });
            }
          }
          if (u.divisi_id || u.pembimbing_lapangan_id || u.pembimbing_kampus_id || u.status_penempatan || u.periode_mulai || u.periode_selesai) {
            let pnm = db.penempatan_magang.find(x => x.magang_id === magangId && ["Aktif", "Draft"].includes(x.status_penempatan))
              || db.penempatan_magang.filter(x => x.magang_id === magangId).pop();
            if (pnm) {
              if (u.divisi_id) pnm.divisi_id = u.divisi_id;
              if (u.pembimbing_lapangan_id) pnm.pembimbing_lapangan_id = u.pembimbing_lapangan_id;
              if (u.pembimbing_kampus_id) pnm.pembimbing_kampus_id = u.pembimbing_kampus_id;
              if (u.periode_mulai) pnm.tanggal_mulai = u.periode_mulai;
              if (u.periode_selesai) pnm.tanggal_selesai = u.periode_selesai;
              if (u.status_penempatan) pnm.status_penempatan = u.status_penempatan;
              if (u.catatan_mutasi) pnm.catatan_mutasi = u.catatan_mutasi;
            } else {
              db.penempatan_magang.push({
                penempatan_id: nextId(db.penempatan_magang, "penempatan_id", "PNM-", 3),
                magang_id: magangId,
                divisi_id: u.divisi_id || "",
                pembimbing_lapangan_id: u.pembimbing_lapangan_id || "",
                pembimbing_kampus_id: u.pembimbing_kampus_id || "",
                tanggal_mulai: u.periode_mulai || todayISO(),
                tanggal_selesai: u.periode_selesai || "",
                status_penempatan: u.status_penempatan || "Aktif",
                catatan_mutasi: u.catatan_mutasi || "Bulk update HR"
              });
            }
          }
          if (divObj) p.Departemen = divObj.nama_divisi;
          if (pbObj) p.Pic_Departement = pbObj.nama_lengkap;
          if (u.periode_mulai) p["Doh/Mulai"] = u.periode_mulai;
          if (u.terbitkan_surat_balasan) {
            const srtId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
            const seq = String((Number(u.start_seq || 1)) + idx).padStart(3, "0");
            const nomor = u.nomor_surat_prefix
              ? u.nomor_surat_prefix.replace("{SEQ}", seq)
              : `${srtId.replace("SRT-", "")}/HRD-BAL/${new Date().getFullYear()}`;
            db.surat_menyurat.push({
              surat_id: srtId,
              magang_id: magangId,
              pencairan_id: "",
              tanggal_request: todayISO(),
              jenis_surat: "Balasan",
              nomor_surat: nomor,
              status_surat: "Terbit",
              tujuan_surat: u.tujuan_surat_balasan || `Pimpinan ${p.asal_instansi || "Instansi"}`,
              link_file_pdf: "",
              diunduh_at: ""
            });
          }
          updated++;
        });
      } else if (op === "mutate") {
        const divObj = u.divisi_id ? db.ref_divisi.find(d => d.divisi_id === u.divisi_id) : null;
        const pbObj = u.pembimbing_lapangan_id ? db.ref_pembimbing.find(pb => pb.pembimbing_id === u.pembimbing_lapangan_id) : null;
        targetIds.forEach(magangId => {
          const oldActive = db.penempatan_magang.find(x => x.magang_id === magangId && x.status_penempatan === "Aktif");
          const prd = db.periodeMagang.find(x => x.magang_id === magangId);
          if (oldActive) {
            oldActive.status_penempatan = "Mutasi";
            oldActive.tanggal_selesai = u.tanggal_mulai || todayISO();
          }
          db.penempatan_magang.push({
            penempatan_id: nextId(db.penempatan_magang, "penempatan_id", "PNM-", 3),
            magang_id: magangId,
            divisi_id: u.divisi_id || oldActive?.divisi_id || "",
            pembimbing_lapangan_id: u.pembimbing_lapangan_id || oldActive?.pembimbing_lapangan_id || "",
            pembimbing_kampus_id: oldActive?.pembimbing_kampus_id || "",
            tanggal_mulai: u.tanggal_mulai || todayISO(),
            tanggal_selesai: oldActive?.tanggal_selesai || prd?.periode_selesai || "",
            status_penempatan: "Aktif",
            catatan_mutasi: u.catatan_mutasi || "Mutasi massal oleh HR"
          });
          const p = db.peserta_magang.find(x => x.magang_id === magangId);
          if (p) {
            if (divObj) p.Departemen = divObj.nama_divisi;
            if (u.section) p.Section = u.section;
            if (pbObj) p.Pic_Departement = pbObj.nama_lengkap;
          }
          updated++;
        });
      } else if (op === "extend") {
        targetIds.forEach(magangId => {
          const prd = db.periodeMagang.find(x => x.magang_id === magangId);
          if (!prd) { skipped.push(magangId); return; }
          prd.periode_selesai = u.periode_selesai;
          prd.durasi_hari = Math.max(1, Math.round((new Date(u.periode_selesai) - new Date(prd.periode_mulai)) / (1000 * 60 * 60 * 24)));
          prd.status_magang = "Aktif";
          prd.keterangan_status = u.keterangan_status || `Diperpanjang massal s.d. ${u.periode_selesai}`;
          const activePnm = db.penempatan_magang.find(x => x.magang_id === magangId && x.status_penempatan === "Aktif");
          if (activePnm) activePnm.tanggal_selesai = u.periode_selesai;
          updated++;
        });
      } else if (op === "scheduleAdd") {
        targetIds.forEach(magangId => {
          db.jadwal_kegiatan.push({
            jadwal_id: nextId(db.jadwal_kegiatan, "jadwal_id", "JDW-", 3),
            magang_id: magangId,
            nama_kegiatan: u.nama_kegiatan || "Agenda Bersama",
            kategori: u.kategori || "Pelatihan",
            tanggal_mulai: u.tanggal_mulai || todayISO(),
            tanggal_selesai: u.tanggal_selesai || u.tanggal_mulai || todayISO(),
            pic: u.pic || "",
            status: u.status || "Terjadwal",
            lokasi_link: u.lokasi_link || "",
            catatan: u.catatan || ""
          });
          updated++;
        });
      } else if (op === "uangSakuUpdate") {
        targetIds.forEach(pid => {
          const rec = db.uangSaku.find(x => x.pencairan_id === pid);
          if (!rec) { skipped.push(pid); return; }
          if (u.progress_bayar) {
            rec.progress_bayar = u.progress_bayar;
            rec.status_bayar = u.progress_bayar === "Transfer" ? "Dibayar" : (u.progress_bayar === "Waiting For Payment" ? "Siap Bayar" : "Draft");
          }
          if (u.company) rec.company = u.company;
          if (u.kategori_bayar) rec.kategori_bayar = u.kategori_bayar;
          if (u.metode_bayar) rec.metode_bayar = u.metode_bayar;
          if (u.tarif_per_hari !== undefined && u.tarif_per_hari !== "") rec.tarif_per_hari = Number(u.tarif_per_hari);
          if (u.biaya_makan !== undefined && u.biaya_makan !== "") rec.biaya_makan = Number(u.biaya_makan);
          if (u.biaya_mcu !== undefined && u.biaya_mcu !== "") rec.biaya_mcu = Number(u.biaya_mcu);
          if (u.potongan !== undefined && u.potongan !== "") rec.potongan = Number(u.potongan);
          if (u.submit_hr_date) rec.submit_hr_date = u.submit_hr_date;
          if (u.tanggal_bayar) rec.tanggal_bayar = u.tanggal_bayar;
          if (u.catatan_bayar !== undefined && u.catatan_bayar !== "") rec.catatan_bayar = u.catatan_bayar;
          if (u.sync_logbook) {
            rec.hari_hadir_valid = db.logbook.filter(l =>
              l.magang_id === rec.magang_id &&
              String(l.tanggal || "").startsWith(String(rec.periode_bulan || "")) &&
              l.status_verifikasi === "Disetujui"
            ).length;
          }
          if (rec.status_bayar === "Dibayar" && !rec.surat_id) {
            const p = db.peserta_magang.find(x => x.magang_id === rec.magang_id);
            const newSrtId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
            const perTag = String(rec.periode_bulan || todayISO().slice(0, 7));
            db.surat_menyurat.push({
              surat_id: newSrtId,
              magang_id: rec.magang_id,
              pencairan_id: pid,
              tanggal_request: rec.tanggal_bayar || todayISO(),
              jenis_surat: "Tanda Terima Uang Saku",
              nomor_surat: `KW-${perTag}-${newSrtId.replace("SRT-", "")}`,
              status_surat: "Terbit",
              tujuan_surat: `Arsip Keuangan & ${p?.nama_lengkap || rec.magang_id}`,
              link_file_pdf: "",
              diunduh_at: ""
            });
            rec.surat_id = newSrtId;
            if (!rec.tanggal_bayar) rec.tanggal_bayar = todayISO();
          }
          updated++;
        });
      } else if (op === "closeInternship") {
        targetIds.forEach((magangId, idx) => {
          const nil = db.penilaian.find(n => n.magang_id === magangId);
          if (!nil && u.require_nilai !== false) { skipped.push(magangId); return; }
          const prd = db.periodeMagang.find(x => x.magang_id === magangId);
          if (prd) {
            prd.status_magang = "Selesai";
            prd.keterangan_status = u.keterangan_status || `Selesai & terbit sertifikat massal (${todayISO()})`;
          }
          db.penempatan_magang
            .filter(pl => pl.magang_id === magangId && pl.status_penempatan === "Aktif")
            .forEach(pl => { pl.status_penempatan = "Selesai"; });
          if (u.link_sertifikat && nil) nil.link_sertifikat = u.link_sertifikat;
          const newSrtId = nextId(db.surat_menyurat, "surat_id", "SRT-", 3);
          const seq = String((Number(u.start_seq || 1)) + idx).padStart(3, "0");
          const nomor = u.nomor_prefix
            ? u.nomor_prefix.replace("{SEQ}", seq)
            : `${seq}/HR-SRT/${new Date().getFullYear()}`;
          db.surat_menyurat.push({
            surat_id: newSrtId,
            magang_id: magangId,
            pencairan_id: "",
            tanggal_request: todayISO(),
            jenis_surat: u.jenis_surat || "Sertifikat",
            nomor_surat: nomor,
            status_surat: "Terbit",
            tujuan_surat: u.tujuan_surat || "",
            link_file_pdf: u.link_sertifikat || "",
            diunduh_at: ""
          });
          updated++;
        });
      }

      saveDB(db);
      return { success: true, synced: false, updated, skipped };
    },

    // ==========================================================================
    // MENTOR (PEMBIMBING) METHODS — WORKFLOW 3
    // ==========================================================================

    listMentors() {
      const db = loadDB();
      return db.ref_pembimbing.map(pb => {
        const div = db.ref_divisi.find(d => d.divisi_id === pb.divisi_id) || null;
        const menteeIds = [...new Set(
          db.penempatan_magang
            .filter(p => p.pembimbing_lapangan_id === pb.pembimbing_id || p.pembimbing_kampus_id === pb.pembimbing_id)
            .map(p => p.magang_id)
        )];
        const pendingLogs = db.logbook.filter(
          l => (l.pembimbing_id === pb.pembimbing_id || menteeIds.includes(l.magang_id)) && l.status_verifikasi === "Pending"
        ).length;
        return { mentor: pb, divisi: div, menteeCount: menteeIds.length, pendingLogs };
      });
    },

    getMentorBundle(pembimbingId) {
      const db = loadDB();
      const mentor = db.ref_pembimbing.find(p => p.pembimbing_id === pembimbingId) || db.ref_pembimbing[0] || null;
      if (!mentor) return null;

      const pid = mentor.pembimbing_id;
      const divisi = db.ref_divisi.find(d => d.divisi_id === mentor.divisi_id) || null;

      // Cari seluruh penempatan yang diasuh mentor ini (lapangan atau kampus)
      const myPlacements = db.penempatan_magang.filter(
        pl => pl.pembimbing_lapangan_id === pid || pl.pembimbing_kampus_id === pid
      );
      const menteeIds = [...new Set(myPlacements.map(pl => pl.magang_id))];

      const mentees = menteeIds.map(mid => {
        const peserta = db.peserta_magang.find(p => p.magang_id === mid);
        const periode = db.periodeMagang.find(pr => pr.magang_id === mid) || null;
        const placements = myPlacements.filter(pl => pl.magang_id === mid);
        const activePlacement = placements.find(pl => pl.status_penempatan === "Aktif") || placements[placements.length - 1] || null;
        const menteeDiv = activePlacement ? db.ref_divisi.find(d => d.divisi_id === activePlacement.divisi_id) : null;
        const logs = db.logbook
          .filter(l => l.magang_id === mid)
          .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));
        const jadwal = db.jadwal_kegiatan
          .filter(j => j.magang_id === mid)
          .sort((a, b) => String(a.tanggal_mulai).localeCompare(String(b.tanggal_mulai)));
        const penilaian = db.penilaian.find(n => n.magang_id === mid) || null;
        return { peserta, periode, placements, activePlacement, divisi: menteeDiv, logs, jadwal, penilaian };
      }).filter(m => m.peserta);

      const allLogs = db.logbook
        .filter(l => l.pembimbing_id === pid || menteeIds.includes(l.magang_id))
        .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)));

      const allJadwal = db.jadwal_kegiatan
        .filter(j => j.pic === pid || menteeIds.includes(j.magang_id))
        .sort((a, b) => String(a.tanggal_mulai).localeCompare(String(b.tanggal_mulai)));

      const metrics = {
        totalMentees: mentees.length,
        aktifMentees: mentees.filter(m => m.periode?.status_magang === "Aktif").length,
        onboardingNeed: mentees.filter(m =>
          m.activePlacement?.status_penempatan === "Draft" ||
          m.jadwal.some(j => j.kategori === "Onboarding" && j.status !== "Selesai")
        ).length,
        pendingLogs: allLogs.filter(l => l.status_verifikasi === "Pending").length,
        revisiLogs: allLogs.filter(l => l.status_verifikasi === "Revisi").length,
        approvedLogs: allLogs.filter(l => l.status_verifikasi === "Disetujui").length,
        unratedMentees: mentees.filter(m => !m.penilaian).length
      };

      return { mentor, divisi, mentees, allLogs, allJadwal, metrics, db };
    },

    // 1. Kesiapan & Onboarding (sepakati ekspektasi kerja & tandai/jadwalkan orientasi)
    async mentorSaveOnboarding(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("mentorSaveOnboarding", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      if (payload.penempatan_id && payload.catatan_mutasi !== undefined) {
        const pnm = db.penempatan_magang.find(x => x.penempatan_id === payload.penempatan_id);
        if (pnm) pnm.catatan_mutasi = payload.catatan_mutasi;
      }

      if (payload.jadwal_id) {
        const j = db.jadwal_kegiatan.find(x => x.jadwal_id === payload.jadwal_id);
        if (j) {
          if (payload.status) j.status = payload.status;
          if (payload.lokasi_link !== undefined) j.lokasi_link = payload.lokasi_link;
          if (payload.catatan !== undefined) j.catatan = payload.catatan;
        }
      } else if (payload.nama_kegiatan) {
        const newId = nextId(db.jadwal_kegiatan, "jadwal_id", "JDW-", 3);
        db.jadwal_kegiatan.push({
          jadwal_id: newId,
          magang_id: payload.magang_id,
          nama_kegiatan: payload.nama_kegiatan,
          kategori: payload.kategori || "Onboarding",
          tanggal_mulai: payload.tanggal_mulai || todayISO(),
          tanggal_selesai: payload.tanggal_selesai || payload.tanggal_mulai || todayISO(),
          pic: payload.pembimbing_id || "",
          status: payload.status || "Terjadwal",
          lokasi_link: payload.lokasi_link || "",
          catatan: payload.catatan || ""
        });
      }

      saveDB(db);
      return { success: true, synced: false };
    },

    // 2. Review & Verifikasi Logbook (Disetujui / Revisi / Pending dengan komentar)
    async mentorReviewLogbook({ log_id, pembimbing_id, status_verifikasi, komentar_review }) {
      if (status_verifikasi === "Revisi" && !String(komentar_review || "").trim()) {
        return { success: false, message: "Wajib menuliskan komentar review spesifik saat meminta Revisi." };
      }

      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("mentorReviewLogbook", {
          log_id,
          pembimbing_id,
          status_verifikasi,
          komentar_review
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      const log = db.logbook.find(l => l.log_id === log_id);
      if (!log) return { success: false, message: "Entri logbook tidak ditemukan." };

      log.status_verifikasi = status_verifikasi;
      if (pembimbing_id) log.pembimbing_id = pembimbing_id;
      log.komentar_review = komentar_review !== undefined
        ? komentar_review
        : (status_verifikasi === "Disetujui" ? "Disetujui pembimbing lapangan" : log.komentar_review);

      saveDB(db);
      return { success: true, synced: false };
    },

    // 3. Bimbingan & Evaluasi Berkala (tambah/update evaluasi tengah periode & arahan deliverable)
    async mentorSaveEvaluationSchedule(payload) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("mentorSaveEvaluationSchedule", payload);
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      if (payload.jadwal_id) {
        const j = db.jadwal_kegiatan.find(x => x.jadwal_id === payload.jadwal_id);
        if (j) {
          j.nama_kegiatan = payload.nama_kegiatan || j.nama_kegiatan;
          j.kategori = payload.kategori || j.kategori;
          j.tanggal_mulai = payload.tanggal_mulai || j.tanggal_mulai;
          j.tanggal_selesai = payload.tanggal_selesai || j.tanggal_selesai;
          j.status = payload.status || j.status;
          j.lokasi_link = payload.lokasi_link !== undefined ? payload.lokasi_link : j.lokasi_link;
          j.catatan = payload.catatan !== undefined ? payload.catatan : j.catatan;
        }
      } else {
        const newId = nextId(db.jadwal_kegiatan, "jadwal_id", "JDW-", 3);
        db.jadwal_kegiatan.push({
          jadwal_id: newId,
          magang_id: payload.magang_id,
          nama_kegiatan: payload.nama_kegiatan || "Evaluasi Tengah Periode",
          kategori: payload.kategori || "Evaluasi",
          tanggal_mulai: payload.tanggal_mulai || todayISO(),
          tanggal_selesai: payload.tanggal_selesai || payload.tanggal_mulai || todayISO(),
          pic: payload.pembimbing_id || "",
          status: payload.status || "Selesai",
          lokasi_link: payload.lokasi_link || "",
          catatan: payload.catatan || ""
        });
      }

      saveDB(db);
      return { success: true, synced: false };
    },

    // 4. Penilaian Akhir (disiplin, teknis, komunikasi -> nilai_akhir otomatis + catatan_akhir & rekomendasi)
    async mentorSavePenilaian({ nilai_id, magang_id, pembimbing_id, nilai_disiplin, nilai_teknis, nilai_komunikasi, rekomendasi, catatan_akhir }) {
      const d = Number(nilai_disiplin || 0);
      const t = Number(nilai_teknis || 0);
      const k = Number(nilai_komunikasi || 0);
      const nilaiAkhir = Math.round(((d + t + k) / 3) * 10) / 10;

      const finalNote = rekomendasi && !String(catatan_akhir || "").includes(rekomendasi)
        ? `[${rekomendasi}] ${String(catatan_akhir || "").trim()}`.trim()
        : String(catatan_akhir || "").trim();

      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("mentorSavePenilaian", {
          nilai_id,
          magang_id,
          pembimbing_id,
          nilai_disiplin: d,
          nilai_teknis: t,
          nilai_komunikasi: k,
          catatan_akhir: finalNote
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true, nilai_akhir: nilaiAkhir };
        }
      }

      let nil = nilai_id
        ? db.penilaian.find(n => n.nilai_id === nilai_id)
        : db.penilaian.find(n => n.magang_id === magang_id);

      if (nil) {
        nil.pembimbing_id = pembimbing_id || nil.pembimbing_id;
        nil.nilai_disiplin = d;
        nil.nilai_teknis = t;
        nil.nilai_komunikasi = k;
        nil.nilai_akhir = nilaiAkhir;
        nil.catatan_akhir = finalNote;
      } else {
        const newId = nextId(db.penilaian, "nilai_id", "NIL-", 3);
        db.penilaian.push({
          nilai_id: newId,
          magang_id,
          pembimbing_id: pembimbing_id || "",
          nilai_disiplin: d,
          nilai_teknis: t,
          nilai_komunikasi: k,
          nilai_akhir: nilaiAkhir,
          link_sertifikat: "",
          catatan_akhir: finalNote
        });
      }

      saveDB(db);
      return { success: true, synced: false, nilai_akhir: nilaiAkhir };
    },

    // ==========================================================================
    // FORMULIR PERMINTAAN ANAK MAGANG (PBT-FRM-IR-08-00) — MENTOR/USER -> HR
    // ==========================================================================

    listPermintaanMagang(pembimbingId) {
      const db = loadDB();
      const all = (db.permintaan_magang || []).slice().reverse();
      if (!pembimbingId) return all;
      return all.filter(r => r.pembimbing_id === pembimbingId);
    },

    async submitPermintaanMagang(payload) {
      const db = loadDB();
      if (!Array.isArray(db.permintaan_magang)) db.permintaan_magang = [];

      const periodeStr = Array.isArray(payload.periode_bulan_list)
        ? payload.periode_bulan_list.join(",")
        : String(payload.periode_bulan_list || "");

      if (getApiUrl()) {
        const remote = await callRemote("submitPermintaanMagang", Object.assign({}, payload, {
          periode_bulan_list: periodeStr
        }));
        if (remote && remote.success && remote.data) {
          const merged = Object.assign({}, db, remote.data);
          if (payload.signature_pemohon && remote.data.permintaan_magang?.length) {
            const last = remote.data.permintaan_magang[remote.data.permintaan_magang.length - 1];
            merged.signatures = Object.assign({}, db.signatures, { [last.request_id]: payload.signature_pemohon });
          }
          saveDB(merged);
          return { success: true, synced: true, request_id: remote.data.permintaan_magang?.[remote.data.permintaan_magang.length - 1]?.request_id };
        }
      }

      const reqId = nextId(db.permintaan_magang, "request_id", "REQ-", 3);
      db.permintaan_magang.push({
        request_id: reqId,
        tanggal_pengajuan: payload.tanggal_pengajuan || todayISO(),
        pembimbing_id: payload.pembimbing_id || "",
        nama_pemohon: payload.nama_pemohon || "",
        jabatan_pemohon: payload.jabatan_pemohon || "",
        departemen: payload.departemen || "",
        jurusan: payload.jurusan || "",
        pendidikan: payload.pendidikan || "",
        jumlah_dibutuhkan: Number(payload.jumlah_dibutuhkan || 1),
        periode_bulan_list: periodeStr,
        calon_nama: payload.calon_nama || "-",
        calon_jurusan_institusi: payload.calon_jurusan_institusi || "-",
        calon_hp: payload.calon_hp || "-",
        calon_lama: payload.calon_lama || "-",
        manfaat: payload.manfaat || "",
        jabatan_pengaju_label: payload.jabatan_pengaju_label || "Superintendent",
        nama_kadep: payload.nama_kadep || "",
        tanggal_disetujui_kadep: payload.tanggal_disetujui_kadep || "",
        nama_hr: "",
        tanggal_diketahui_hr: "",
        status_request: "Diajukan",
        catatan_hr: ""
      });

      if (payload.signature_pemohon) {
        if (!db.signatures) db.signatures = {};
        db.signatures[reqId] = payload.signature_pemohon;
      }

      saveDB(db);
      return { success: true, synced: false, request_id: reqId };
    },

    async adminReviewPermintaanMagang({ request_id, status_request, nama_hr, tanggal_diketahui_hr, catatan_hr }) {
      const db = loadDB();
      if (getApiUrl()) {
        const remote = await callRemote("adminReviewPermintaanMagang", {
          request_id,
          status_request,
          nama_hr,
          tanggal_diketahui_hr,
          catatan_hr
        });
        if (remote && remote.success && remote.data) {
          saveDB(Object.assign({}, db, remote.data));
          return { success: true, synced: true };
        }
      }

      const target = (db.permintaan_magang || []).find(r => r.request_id === request_id);
      if (!target) return { success: false, message: "Data permintaan tidak ditemukan." };

      target.status_request = status_request || "Disetujui HR";
      target.nama_hr = nama_hr || "Tim IR & Training";
      target.tanggal_diketahui_hr = tanggal_diketahui_hr || todayISO();
      target.catatan_hr = catatan_hr || "";
      saveDB(db);
      return { success: true, synced: false };
    }
  };

  global.MagangStore = MagangStore;
})(window);
