/* CLINED Goes to Co-Ass · Generator Status Pasien & Status Ujian Resmi per Stase
   6 Template Spesialis Siap Cetak (1 atau 2 Rangkap) / Unduh Word (.doc) / Salin Teks:
   1. IPD / Bedah (RPS Sacred 7, PF Head-to-Toe, Status Lokalis Look-Feel-Move, Daftar Masalah, Pengkajian, Plan Dx/Tx/Mx/Ex)
   2. Anak / IKA (Kehamilan/Persalinan, Imunisasi IDAI, Tumbuh Kembang, Nutrisi, Antropometri WHO/CDC)
   3. Obgyn (Status Obstetri G_P_A_, HPHT→HPL & UK otomatis, Leopold I–IV + TBJ, DJJ, HIS, VT & Bishop Score otomatis)
   4. Neurologi (GCS, Meningeal, N. I–XII, Motorik 5/5, Refleks Fisiologis/Patologis, Lokalisasi Lesi 4-Pilar)
   5. Kulit & Kelamin (Builder Efloresensi Primer/Sekunder/Ukuran/Batas/Konfigurasi/Distribusi otomatis)
   6. Psikiatri (Status Mental 12 Poin + Diagnosis Multiaksial Aksis I–V & GAF)
   Strict Zero-Patient-ID Guard (tanpa Nama Lengkap / No. RM / NIK). Zero inline handlers. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 16, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const DRAFTS_KEY = 'clined_coass_status_drafts_v1';

  const TEMPLATES = [
    { id: 'ipd_bedah', label: 'IPD / Bedah', short: 'IPD & Bedah', icon: 'cbt-stethoscope' },
    { id: 'anak', label: 'Anak (IKA)', short: 'Anak', icon: 'doctor-mascot' },
    { id: 'obgyn', label: 'Obgyn', short: 'Obgyn', icon: 'heart-organ' },
    { id: 'neuro', label: 'Neurologi', short: 'Neurologi', icon: 'study-lab-brain' },
    { id: 'kulit', label: 'Kulit (DV)', short: 'Kulit', icon: 'palette' },
    { id: 'psikiatri', label: 'Psikiatri', short: 'Psikiatri', icon: 'lightbulb' },
    { id: 'mata', label: 'Mata', short: 'Mata', icon: 'search-lens' },
    { id: 'tht', label: 'THT-KL', short: 'THT-KL', icon: 'sound' },
    { id: 'igd_anestesi', label: 'IGD / Anestesi', short: 'IGD & Anestesi', icon: 'ambulance-igd' },
    { id: 'forensik', label: 'Forensik (VeR)', short: 'Forensik', icon: 'shield-safe' }
  ];

  const IDAI_VACCINES = [
    'Hep B0 (<24 jam)', 'BCG (0–1 bln)', 'Polio 0–3 / IPV',
    'DPT-HB-Hib 1–3', 'PCV 1–3', 'Rotavirus',
    'MR (9 bln)', 'Booster DPT-HB-Hib (18 bln)', 'Booster MR (18 bln)'
  ];

  const DERM_PRIMER = ['Makula', 'Patch', 'Papul', 'Plak', 'Nodul', 'Vesikel', 'Bula', 'Pustul', 'Urtika', 'Komedo'];
  const DERM_SEKUNDER = ['Skuama', 'Krusta', 'Erosi', 'Ekskoriasi', 'Ulkus', 'Fisura', 'Likenifikasi', 'Sikatriks', 'Hiperpigmentasi', 'Hipopigmentasi'];
  const DERM_DIST = ['Lokalisata', 'Regional', 'Generalisata', 'Unilateral/Dermatomal', 'Bilateral Simetris', 'Area Fleksor', 'Area Ekstensor', 'Intertriginosa', 'Foto-ekspos'];
  const DERM_CONF = ['Diskret', 'Konfluens', 'Linear', 'Anular', 'Herpetiformis', 'Korimbiformis', 'Polisiklik', 'Iris/Target', 'Serpiginosa'];

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function createEmptyForm() {
    return {
      // Identitas Anonim (Zero-Patient-ID)
      initial: 'Tn. A',
      age: '45 tahun',
      sex: 'Laki-laki',
      caseCode: 'Bed 4 / Kasus Ujian 1',
      examDate: todayIso(),
      hospital: '',
      dpjp: '',
      subStase: 'Ilmu Penyakit Dalam',
      chiefComplaint: '',

      // IPD / Bedah (Sacred 7 + PF + Lokalis + Plan)
      s7Lokasi: '',
      s7Onset: '',
      s7Kualitas: '',
      s7Kuantitas: '',
      s7Perberat: '',
      s7Peringan: '',
      s7Penyerta: '',
      rpd: '',
      rpk: '',
      rpoAlergi: '',
      rpsos: '',
      ku: 'Tampak sakit sedang, compos mentis (GCS E4V5M6 = 15)',
      td: '120/80 mmHg',
      nadi: '84 x/mnt, reguler, isi cukup',
      rr: '20 x/mnt',
      suhu: '36.8 °C',
      spo2: '98% room air',
      bb: '65',
      tb: '168',
      pfKepala: 'Normosefal, konjungtiva anemis (-/-), sklera ikterik (-/-), JVP 5+2 cmH2O, KGB tidak teraba membesar',
      pfToraks: 'Cor: S1-S2 reguler, murmur (-), gallop (-). Pulmo: vesikuler (+/+), ronki (-/-), wheezing (-/-)',
      pfAbdomen: 'Datar, supel, BU (+) normal, nyeri tekan (-), hepar/lien tidak teraba membesar, timpani',
      pfEkstremitas: 'Akral hangat, CRT <2 detik, edema (-/-)',
      lokLook: '',
      lokFeel: '',
      lokMove: '',
      penunjang: '',
      daftarMasalah: '',
      dxKerja: '',
      ddx: '',
      planDx: '',
      planTx: '',
      planMx: '',
      planEx: '',
      prognosis: 'Ad vitam: dubia ad bonam | Ad functionam: dubia ad bonam | Ad sanationam: dubia ad bonam',

      // Anak (IKA)
      anakInforman: 'Alloanamnesis dari Ibu kandung (Ny. A)',
      anakRps: '',
      anakKehamilan: 'ANC rutin di bidan/Sp.OG (>6x), konsumsi Fe & asam folat, hipertensi/DM kehamilan (-), infeksi (-)',
      anakPersalinan: 'Lahir spontan pervaginam aterm (39 minggu) ditolong bidan, BBL 3100 g, PBL 49 cm, ketuban jernih, langsung menangis (APGAR 8/9)',
      anakImunisasi: ['Hep B0 (<24 jam)', 'BCG (0–1 bln)', 'Polio 0–3 / IPV', 'DPT-HB-Hib 1–3', 'MR (9 bln)'],
      anakImunNote: 'Imunisasi dasar lengkap sesuai usia (KMS terverifikasi)',
      anakTumbang: 'Motorik kasar, motorik halus, bahasa, dan personal sosial sesuai tahapan usia (tidak ada keterlambatan)',
      anakNutrisi: 'ASI eksklusif 0–6 bulan, MPASI mulai 6 bulan adekuat; saat ini makan keluarga 3x/hari + snack 2x/hari',
      anakLk: '',
      anakLila: '',
      anakBbu: 'Gizi baik (-2 SD s/d +1 SD)',
      anakPbu: 'Normal (-2 SD s/d +2 SD)',
      anakBbpb: 'Gizi baik (-2 SD s/d +1 SD)',
      anakDxGizi: 'Gizi baik, perawakan normal, imunisasi lengkap, tumbuh kembang sesuai usia',

      // Obgyn
      obG: '2',
      obP: '1',
      obA: '0',
      obHidup: '1',
      obHpht: '',
      obKeluhan: 'Mules teratur sejak 6 jam SMRS, keluar lendir darah (+), keluar air-air (-), gerak janin aktif (+)',
      obAnc: 'ANC teratur 8x di Puskesmas/Sp.OG, TT lengkap, konsumsi tablet Fe & kalsium, riwayat hipertensi/DM (-)',
      obTfu: '32',
      obStation: '0', // for TBJ: 12 belum masuk PAP, 11 sudah masuk PAP
      obLeo1: 'Teraba bagian bulat, lunak, tidak melenting (kesan bokong)',
      obLeo2: 'Kanan: teraba tahanan memanjang seperti papan (punggung kanan). Kiri: teraba bagian kecil janin',
      obLeo3: 'Teraba bagian bulat, keras, melenting (kesan kepala), masih/sudah tidak dapat digoyangkan',
      obLeo4: 'Konvergen / Divergen (kepala sudah masuk PAP 3/5)',
      obDjj: '144 x/mnt, reguler',
      obHis: '3x dalam 10 menit, durasi 35–40 detik, intensitas sedang–kuat',
      obVtKetuban: 'Utuh (+), lendir darah (+), bagian terbawah kepala, penunjuk UUK kiri depan, tidak teraba tali pusat/bagian kecil',
      bishopDil: '2',  // 0..3
      bishopEff: '2',  // 0..3
      bishopSta: '1',  // 0..3
      bishopCon: '2',  // 0..2
      bishopPos: '1',  // 0..2

      // Neurologi
      neuroOnset: '',
      gcsE: '4',
      gcsV: '5',
      gcsM: '6',
      neuroLuhur: 'Baik, afasia (-), disartria (-)',
      menKaku: 'Negatif (-)',
      menBrud1: 'Negatif (-)',
      menBrud2: 'Negatif (-)',
      menKernig: 'Negatif (-/-)',
      menLasegue: 'Negatif (>70° / >70°)',
      cn1: 'Normosmia (+/+)',
      cn2: 'Visus kasar baik, lapang pandang normal, pupil bulat isokor 3mm/3mm, RCL +/+, RCTL +/+',
      cn346: 'Gerak bola mata bebas ke segala arah, ptosis (-/-), nistagmus (-)',
      cn5: 'Sensibilitas wajah simetris V1–V3, refleks kornea (+/+), otot maseter kuat simetris',
      cn7: 'Simetris saat diam & bergerak, lipatan nasolabial simetris, lagoftalmos (-)',
      cn8: 'Pendengaran baik (tes bisik normal), keseimbangan baik',
      cn910: 'Uvula di tengah, arkus faring simetris, refleks muntah (+), disfagia (-)',
      cn11: 'Angkat bahu (m. trapezius) & toleh kepala (m. SCM) kuat simetris 5/5',
      cn12: 'Lidah dijulurkan di tengah, atrofi (-), fasikulasi (-)',
      motAtasKa: '5555',
      motAtasKi: '5555',
      motBawahKa: '5555',
      motBawahKi: '5555',
      neuroTonus: 'Normotonus / Eutrofi keempat ekstremitas',
      neuroSens: 'Eksteroseptif (nyeri/raba) & proprioseptif simetris dalam batas normal',
      refBpr: '++ / ++',
      refTpr: '++ / ++',
      refKpr: '++ / ++',
      refApr: '++ / ++',
      patBabinski: '- / -',
      patChaddock: '- / -',
      patOppenheim: '- / -',
      patHoffmann: '- / -',
      neuroKoord: 'Tes telunjuk-hidung baik, disdiadokokinesia (-), miksi & defekasi terkontrol',
      neuroDxKlinis: '',
      neuroDxTopis: '',
      neuroDxEtio: '',
      neuroDxPatologis: '',

      // Kulit (DV)
      dermRegio: 'Regio antebrachii bilateral dan fosa kubiti',
      dermDist: ['Bilateral Simetris', 'Area Fleksor'],
      dermPrimer: ['Papul', 'Plak'],
      dermSekunder: ['Skuama', 'Likenifikasi', 'Ekskoriasi'],
      dermUkuran: 'lentikular hingga numular',
      dermBatas: 'sirkumskripta (tegas)',
      dermConf: ['Konfluens'],
      dermWarna: 'eritematosa kecokelatan',
      dermCustom: '',
      dermLab: 'KOH 10%: tidak ditemukan hifa sejati maupun blastospora',
      dermTopikal: '',

      // Psikiatri (12 Poin Status Mental + Multiaksial I–V)
      psiSumber: 'Autoanamnesis dan Alloanamnesis (keluarga inti)',
      psiRps: '',
      psiPremorbid: 'Riwayat penggunaan zat/NAPZA (-), riwayat gangguan psikiatri keluarga (-)',
      mse1Penampilan: 'Sesuai usia, perawatan diri cukup rapi, kontak mata adekuat, sikap kooperatif',
      mse2Psikomotor: 'Normoaktif, tidak tampak agitasi maupun retardasi psikomotor',
      mse3Bicara: 'Spontan, lancar, intonasi cukup, volume normal, artikulasi jelas',
      mse4MoodAfek: 'Mood: eutimik; Afek: luas, serasi (appropriate) dengan isi pikiran',
      mse5BentukPikir: 'Realistik, logis',
      mse6ArusPikir: 'Koheren, asosiasi baik (tidak ada flight of ideas, tangensial, maupun blocking)',
      mse7IsiPikir: 'Waham (-), obsesi (-), fobia (-), ide bunuh diri/melukai diri (-), ide melukai orang lain (-)',
      mse8Persepsi: 'Halusinasi auditorik (-), visual (-), taktil (-), ilusi (-), depersonalisasi (-)',
      mse9Kognisi: 'Kesadaran compos mentis; orientasi waktu/tempat/orang baik; daya ingat segera/pendek/panjang baik; konsentrasi & berhitung baik; pikiran abstrak baik',
      mse10Impuls: 'Baik, mampu menahan dorongan selama wawancara',
      mse11DayaNilai: 'Daya nilai realita (RTA) & daya nilai sosial baik',
      mse12Tilikan: 'Tilikan derajat 5–6 (menyadari sakit & butuh terapi); Taraf dapat dipercaya: dapat dipercaya',
      aksis1: '',
      aksis2: 'Belum ada diagnosis (ciri kepribadian belum menonjol)',
      aksis3: 'Tidak ada kondisi medik umum yang bermakna',
      aksis4: 'Masalah dukungan primer / pekerjaan / pendidikan (sebutkan)',
      aksis5: 'GAF saat ini: 61–70 | GAF tertinggi 1 tahun terakhir: 81–90',

      // Mata (Oftalmologi)
      mataVisusOd: '6/6 (PH tetap)',
      mataVisusOs: '6/6 (PH tetap)',
      mataTio: 'OD: 15 mmHg / OS: 16 mmHg (digital N / Schiotz)',
      mataGerak: 'Ortoforia, gerak bola mata bebas ke segala arah OD/OS',
      mataPalpebra: 'Edema (-/-), hiperemis (-/-), sekret (-/-), ptosis (-/-)',
      mataKonjungtiva: 'Injeksi konjungtiva (-/-), injeksi siliar (-/-), kemosis (-/-)',
      mataKorneaCoa: 'Kornea jernih (+/+), infiltrat (-/-), COA dalam jernih (+/+)',
      mataPupilLensa: 'Pupil bulat isokor 3 mm, RCL +/+, RAPD (-); Lensa jernih (+/+)',
      mataFundus: 'Refleks fundus (+/+), papil N.II batas tegas, CDR 0.3, rasio A:V 2:3, makula refleks fovea (+)',

      // THT-KL
      thtTelingaAd: 'Aurikula normotia, CAE lapang, sekret (-), MT intak, refleks cahaya (+) arah jam 5',
      thtTelingaAs: 'Aurikula normotia, CAE lapang, sekret (-), MT intak, refleks cahaya (+) arah jam 7',
      thtGarputala: 'Rinne (+/+), Weber tidak ada lateralisasi, Schwabach sama dengan pemeriksa',
      thtHidung: 'Kavum nasi lapang, septum di tengah, konka inferior eutrofi/livide (-), sekret (-), massa (-)',
      thtTenggorok: 'Arkus faring simetris, uvula di tengah, tonsil T1/T1 tenang, kripta tidak melebar, detritus (-), dinding faring posterior tenang',
      thtLeher: 'KGB servikal/submandibula tidak teraba membesar, trakea di tengah',

      // IGD & Pra-Anestesi
      igdAirway: 'Paten, bicara jelas, stridor/gurgling (-), proteksi C-spine (collar bila trauma)',
      igdBreathing: 'Spontan, simetris, RR 20 x/mnt, SpO2 98% room air, vesikuler +/+, deviasi trakea (-)',
      igdCirculation: 'Akral hangat, CRT <2 dtk, TD 120/80 mmHg, HR 84 x/mnt kuat reguler, perdarahan aktif (-)',
      igdDisability: 'GCS E4V5M6 (15), pupil bulat isokor 3/3 mm RCL +/+, GDS stik 110 mg/dL, lateralisasi (-)',
      igdExposure: 'Suhu 36.8°C, log-roll/jejas tersembunyi (-), cegah hipotermia',
      igdAmple: 'Allergy (-), Medication (-), Past illness (-), Last meal (puasa >6 jam), Event (-)',
      anesAsa: 'ASA II (atau ASA I–V + E bila emergensi)',
      anesMallampati: 'Mallampati Kelas I · Buka mulut >3 jari · TMD >6.5 cm · Gerak leher bebas',
      anesPlan: 'Rencana Anestesi Umum (ETT/LMA) / Spinal / Regional · Preoksigenasi, induksi & monitoring standar ASA',

      // Forensik (Visum et Repertum — Pro Justitia)
      verDasar: 'Surat Permintaan Visum (SPV) Kepolisian Resort/Sektor (No. & Tgl: ... · Tanpa Nama/NIK Asli)',
      verJenis: 'Korban Hidup — Pemeriksaan Luka (atau Pemeriksaan Luar Jenazah)',
      verKondisi: 'Kesadaran compos mentis, pakaian rapi/robek (...), kooperatif saat pemeriksaan',
      verLuka1: 'Regio ..., jarak ... cm dari garis tengah tubuh dan ... cm di atas/bawah ..., tampak luka terbuka/memar/lecet ukuran ... × ... cm, tepi rata/tidak rata, sudut lancip/tumpul, jembatan jaringan (+/-), dasar jaringan otot/subkutis, perdarahan aktif (+/-)',
      verLuka2: 'Tidak ditemukan tanda kekerasan lain pada bagian tubuh lainnya (atau tuliskan luka tambahan)',
      verKesimpulan: 'Telah diperiksa seorang laki-laki/perempuan berusia sekitar ... tahun. Ditemukan luka ... akibat kekerasan tumpul/tajam. Luka tersebut menimbulkan/tidak menimbulkan penyakit atau halangan dalam menjalankan pekerjaan jabatan/pencaharian (kualifikasi luka KUHP Pasal 351 / 352 / 90).'
    };
  }

  let lastCtx = {};
  let ui = {
    tpl: 'ipd_bedah',
    copies: 2, // 1 or 2 rangkap for exam print
    form: createEmptyForm(),
    activeDraftId: null,
    showDrafts: false
  };

  /* ── AUTO-CALCULATIONS (Tested in tests/coass.test.mjs) ─────────────── */

  function calcBmi(bb, tb) {
    const w = Number(bb);
    const h = Number(tb);
    if (!(w > 0 && h > 30)) return null;
    const hm = h / 100;
    const val = +(w / (hm * hm)).toFixed(1);
    const cat = val < 18.5 ? 'Underweight' : (val < 23 ? 'Normal (Asia-Pasifik)' : (val < 25 ? 'Overweight' : 'Obesitas'));
    return { bmi: val, cat };
  }

  function calcObgynMetrics(f) {
    const out = { hpl: '', ukText: '', tbj: null, bishopTotal: 0, bishopInterp: '' };
    if (f.obHpht && /^\d{4}-\d{2}-\d{2}$/.test(f.obHpht)) {
      const hpht = new Date(`${f.obHpht}T00:00:00Z`);
      if (!Number.isNaN(hpht.getTime())) {
        // Naegele: +280 days
        const hplDate = new Date(hpht.getTime() + 280 * 86400000);
        out.hpl = hplDate.toISOString().slice(0, 10);
        const ref = f.examDate && /^\d{4}-\d{2}-\d{2}$/.test(f.examDate) ? new Date(`${f.examDate}T00:00:00Z`) : new Date();
        const diffDays = Math.floor((ref.getTime() - hpht.getTime()) / 86400000);
        if (diffDays >= 0 && diffDays <= 320) {
          const wk = Math.floor(diffDays / 7);
          const dy = diffDays % 7;
          out.ukText = `${wk} minggu ${dy} hari`;
        }
      }
    }
    const tfu = Number(f.obTfu);
    if (tfu >= 15 && tfu <= 50) {
      // Johnson-Toshach: station <0 -> n=12, station >=0 -> n=11
      const n = Number(f.obStation) >= 0 ? 11 : 12;
      out.tbj = Math.max(0, Math.round((tfu - n) * 155));
    }
    const b = (Number(f.bishopDil) || 0) + (Number(f.bishopEff) || 0) + (Number(f.bishopSta) || 0)
      + (Number(f.bishopCon) || 0) + (Number(f.bishopPos) || 0);
    out.bishopTotal = b;
    out.bishopInterp = b >= 8
      ? 'Serviks matang (≥8) — probabilitas induksi/persalinan pervaginam tinggi'
      : (b >= 6 ? 'Serviks cukup matang (6–7)' : 'Serviks belum matang (<6) — pertimbangkan pematangan serviks');
    return out;
  }

  function buildDermSentence(f) {
    if (String(f.dermCustom || '').trim()) return String(f.dermCustom).trim();
    const dist = (f.dermDist || []).join(', ').toLowerCase() || 'lokalisata';
    const prim = (f.dermPrimer || []).join(', ').toLowerCase() || 'lesi primer belum dipilih';
    const sek = (f.dermSekunder || []).length ? ` disertai efloresensi sekunder berupa ${(f.dermSekunder || []).join(', ').toLowerCase()}` : '';
    const conf = (f.dermConf || []).join(', ').toLowerCase();
    return `Pada ${f.dermRegio || 'regio yang diperiksa'} dengan distribusi ${dist}, tampak efloresensi primer berupa ${prim}${f.dermWarna ? ` berwarna ${f.dermWarna}` : ''}, berukuran ${f.dermUkuran || 'bervariasi'}, berbatas ${f.dermBatas || 'tegas'}${conf ? `, dengan susunan/konfigurasi ${conf}` : ''}${sek}.`;
  }

  function detectPiiInForm(f) {
    const det = window.CLINED_COASS_STORE?.detectPatientIdentifier;
    if (typeof det !== 'function') {
      // Fallback inline regex identical to coass-store.js
      const allTxt = Object.values(f || {}).filter(v => typeof v === 'string').join(' ');
      if (/\b(?:no\.?\s*rm|rekam\s*medis|mrn)\s*[:#-]?\s*[a-z0-9-]{4,}/i.test(allTxt)) {
        return 'Terdeteksi pola No. RM! Hapus dan gunakan Kode Kasus / Bed saja.';
      }
      if (/\b\d{13,16}\b/.test(allTxt)) {
        return 'Terdeteksi 13–16 digit (diduga NIK/BPJS)! Hapus sebelum menyalin/mencetak.';
      }
      if (/\b(?:[Tt]n\.?|[Nn]y\.?|[Nn]n\.?|[Aa]n\.?|[Bb]y\.?|[Bb]pk\.?|[Ii]bu|[Pp]asien)\s+[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\b/.test(allTxt)) {
        return 'Terdeteksi Nama Lengkap pasien (2 kata)! Ganti dengan inisial 1 huruf saja (mis. Tn. A).';
      }
      return null;
    }
    const joined = Object.values(f || {}).filter(v => typeof v === 'string').join(' ');
    return det(joined);
  }

  /* ── OFFICIAL STATUS BUILDER (Plain Text + Formal Printable HTML / Word) ─ */

  function buildStatusSections(tpl, f, ctx = {}) {
    const hospName = f.hospital || ctx?.activeHospital?.name || 'Rumah Sakit Pendidikan Jejaring';
    const staseTitle = {
      ipd_bedah: f.subStase || 'Ilmu Penyakit Dalam / Bedah',
      anak: 'Ilmu Kesehatan Anak (IKA)',
      obgyn: 'Obstetri & Ginekologi (Obgyn)',
      neuro: 'Neurologi',
      kulit: 'Dermatologi & Venereologi (Kulit)',
      psikiatri: 'Ilmu Kedokteran Jiwa (Psikiatri)',
      mata: 'Ilmu Kesehatan Mata (Oftalmologi)',
      tht: 'Ilmu Kesehatan THT-KL',
      igd_anestesi: 'IGD & Ilmu Anestesiologi',
      forensik: 'Ilmu Kedokteran Forensik (Visum et Repertum)'
    }[tpl] || 'Kepaniteraan Klinik';

    const bmiInfo = calcBmi(f.bb, f.tb);
    const sections = [];

    // Common Zero-Patient-ID Identity
    sections.push({
      heading: 'I. IDENTITAS PASIEN (ZERO-PATIENT-ID)',
      rows: [
        ['Inisial / Kode Kasus', `${f.initial || 'Tn. -'} (${f.caseCode || 'Kasus Ujian'})`],
        ['Usia / Jenis Kelamin', `${f.age || '-'} / ${f.sex || '-'}`],
        ['Tanggal Pemeriksaan', f.examDate || todayIso()],
        ['RS / Stase', `${hospName} — ${staseTitle}`],
        ...(f.dpjp ? [['DPJP / Penguji', f.dpjp]] : [])
      ]
    });

    if (tpl === 'ipd_bedah') {
      sections.push({
        heading: 'II. ANAMNESIS (RPS SACRED 7 & FUNDAMENTAL 4)',
        rows: [
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Lokasi', f.s7Lokasi || '-'],
          ['Onset & Kronologi', f.s7Onset || '-'],
          ['Kualitas', f.s7Kualitas || '-'],
          ['Kuantitas / Keparahan', f.s7Kuantitas || '-'],
          ['Faktor Memperberat', f.s7Perberat || '-'],
          ['Faktor Memperingan', f.s7Peringan || '-'],
          ['Keluhan Penyerta', f.s7Penyerta || '-'],
          ['Riwayat Penyakit Dahulu', f.rpd || '-'],
          ['Riwayat Penyakit Keluarga', f.rpk || '-'],
          ['Riwayat Obat & Alergi', f.rpoAlergi || '-'],
          ['Riwayat Kebiasaan / Sosial', f.rpsos || '-']
        ]
      });
      sections.push({
        heading: 'III. PEMERIKSAAN FISIK (HEAD-TO-TOE)',
        rows: [
          ['Keadaan Umum & GCS', f.ku || '-'],
          ['Tanda Vital', `TD ${f.td} | Nadi ${f.nadi} | RR ${f.rr} | Suhu ${f.suhu} | SpO2 ${f.spo2}`],
          ['Antropometri', `BB ${f.bb || '-'} kg, TB ${f.tb || '-'} cm${bmiInfo ? ` → IMT ${bmiInfo.bmi} kg/m² (${bmiInfo.cat})` : ''}`],
          ['Kepala & Leher', f.pfKepala || '-'],
          ['Toraks (Cor & Pulmo)', f.pfToraks || '-'],
          ['Abdomen', f.pfAbdomen || '-'],
          ['Ekstremitas', f.pfEkstremitas || '-']
        ]
      });
      if (f.subStase === 'Ilmu Bedah' || f.lokLook || f.lokFeel || f.lokMove) {
        sections.push({
          heading: 'IV. STATUS LOKALIS (LOOK – FEEL – MOVE)',
          rows: [
            ['Look (Inspeksi)', f.lokLook || '-'],
            ['Feel (Palpasi)', f.lokFeel || '-'],
            ['Move (ROM / Fungsi)', f.lokMove || '-']
          ]
        });
      }
      sections.push({
        heading: 'V. PEMERIKSAAN PENUNJANG, DAFTAR MASALAH & PENGKAJIAN',
        rows: [
          ['Pemeriksaan Penunjang', f.penunjang || '-'],
          ['Daftar Masalah', f.daftarMasalah || '-'],
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Diagnosis Banding (DDx)', f.ddx || '-']
        ]
      });
      sections.push({
        heading: 'VI. RENCANA TATALAKSANA (Dx / Tx / Mx / Ex) & PROGNOSIS',
        rows: [
          ['Rencana Diagnostik (Dx)', f.planDx || '-'],
          ['Rencana Terapi (Tx)', f.planTx || '-'],
          ['Rencana Monitoring (Mx)', f.planMx || '-'],
          ['Rencana Edukasi (Ex)', f.planEx || '-'],
          ['Prognosis', f.prognosis || '-']
        ]
      });
    } else if (tpl === 'anak') {
      sections.push({
        heading: 'II. ANAMNESIS PEDIATRIK',
        rows: [
          ['Sumber Anamnesis', f.anakInforman || '-'],
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Penyakit Sekarang', f.anakRps || '-'],
          ['Riwayat Penyakit Dahulu', f.rpd || '-'],
          ['Riwayat Penyakit Keluarga', f.rpk || '-']
        ]
      });
      sections.push({
        heading: 'III. RIWAYAT KEHAMILAN, PERSALINAN, IMUNISASI IDAI, TUMBUH KEMBANG & NUTRISI',
        rows: [
          ['Riwayat Kehamilan (ANC)', f.anakKehamilan || '-'],
          ['Riwayat Persalinan & Perinatal', f.anakPersalinan || '-'],
          ['Imunisasi (Jadwal IDAI)', `${(f.anakImunisasi || []).join(', ') || 'Belum dicentang'}${f.anakImunNote ? ` — ${f.anakImunNote}` : ''}`],
          ['Tumbuh Kembang', f.anakTumbang || '-'],
          ['Riwayat Nutrisi', f.anakNutrisi || '-']
        ]
      });
      sections.push({
        heading: 'IV. ANTROPOMETRI & PEMERIKSAAN FISIK',
        rows: [
          ['Pengukuran Antropometri', `BB ${f.bb || '-'} kg | PB/TB ${f.tb || '-'} cm${f.anakLk ? ` | LK ${f.anakLk} cm` : ''}${f.anakLila ? ` | LiLA ${f.anakLila} cm` : ''}`],
          ['Interpretasi WHO / CDC', `BB/U: ${f.anakBbu || '-'} | PB-TB/U: ${f.anakPbu || '-'} | BB/PB-TB: ${f.anakBbpb || '-'}`],
          ['Keadaan Umum & TTV', `${f.ku || '-'} | TD ${f.td}, N ${f.nadi}, RR ${f.rr}, T ${f.suhu}, SpO2 ${f.spo2}`],
          ['Kepala & Leher', f.pfKepala || '-'],
          ['Toraks (Cor & Pulmo)', f.pfToraks || '-'],
          ['Abdomen & Ekstremitas', `${f.pfAbdomen || '-'} | Ekstremitas: ${f.pfEkstremitas || '-'}`]
        ]
      });
      sections.push({
        heading: 'V. PENUNJANG, DIAGNOSIS & RENCANA TATALAKSANA',
        rows: [
          ['Pemeriksaan Penunjang', f.penunjang || '-'],
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Diagnosis Banding', f.ddx || '-'],
          ['Diagnosis Gizi, Imunisasi & Tumbang', f.anakDxGizi || '-'],
          ['Plan Diagnostik (Dx)', f.planDx || '-'],
          ['Plan Terapi (Tx — sesuai kgBB)', f.planTx || '-'],
          ['Plan Monitoring (Mx)', f.planMx || '-'],
          ['Plan Edukasi Orang Tua (Ex)', f.planEx || '-']
        ]
      });
    } else if (tpl === 'obgyn') {
      const m = calcObgynMetrics(f);
      const gpa = `G${f.obG || '_'}P${f.obP || '_'}A${f.obA || '_'}${f.obHidup ? ` (Anak hidup: ${f.obHidup})` : ''}`;
      sections.push({
        heading: 'II. STATUS OBSTETRI & ANAMNESIS',
        rows: [
          ['Paritas', gpa],
          ['HPHT / HPL (Naegele) / UK', `HPHT: ${f.obHpht || '-'} | HPL: ${m.hpl || '-'} | Usia Kehamilan: ${m.ukText || '-'}`],
          ['Keluhan Obstetri', f.obKeluhan || f.chiefComplaint || '-'],
          ['Riwayat ANC & Obstetri Lalu', f.obAnc || '-'],
          ['RPD / Alergi', `${f.rpd || '-'} | Alergi: ${f.rpoAlergi || '-'}`]
        ]
      });
      sections.push({
        heading: 'III. PEMERIKSAAN FISIK UMUM & OBSTETRI (LEOPOLD I–IV)',
        rows: [
          ['KU & TTV', `${f.ku || '-'} | TD ${f.td} | N ${f.nadi} | RR ${f.rr} | T ${f.suhu} | SpO2 ${f.spo2}`],
          ['TFU & Taksiran Berat Janin (TBJ)', `TFU ${f.obTfu || '-'} cm → TBJ Johnson-Toshach: ${m.tbj !== null ? `${m.tbj.toLocaleString('id-ID')} gram` : '-'}`],
          ['Leopold I', f.obLeo1 || '-'],
          ['Leopold II', f.obLeo2 || '-'],
          ['Leopold III', f.obLeo3 || '-'],
          ['Leopold IV', f.obLeo4 || '-'],
          ['DJJ (Denyut Jantung Janin)', f.obDjj || '-'],
          ['HIS / Kontraksi Uterus', f.obHis || '-']
        ]
      });
      sections.push({
        heading: 'IV. PEMERIKSAAN DALAM (VT) & SKOR BISHOP',
        rows: [
          ['Temuan VT & Selaput Ketuban', f.obVtKetuban || '-'],
          ['Skor Bishop Total', `${m.bishopTotal}/13 — ${m.bishopInterp}`]
        ]
      });
      sections.push({
        heading: 'V. PENUNJANG, DIAGNOSIS OBSTETRI & PLAN',
        rows: [
          ['Penunjang (USG / Lab / NST)', f.penunjang || '-'],
          ['Diagnosis Obstetri', f.dxKerja || `${gpa}${m.ukText ? ` hamil ${m.ukText}` : ''}, janin tunggal hidup intrauterin, presentasi kepala`],
          ['Plan (Dx / Tx / Mx / Ex)', `Dx: ${f.planDx || '-'}\nTx: ${f.planTx || '-'}\nMx: ${f.planMx || '-'}\nEx: ${f.planEx || '-'}`]
        ]
      });
    } else if (tpl === 'neuro') {
      const gcsTot = (Number(f.gcsE) || 0) + (Number(f.gcsV) || 0) + (Number(f.gcsM) || 0);
      sections.push({
        heading: 'II. ANAMNESIS & STATUS GENERALIS',
        rows: [
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Penyakit Sekarang (Onset/Defisit)', f.neuroOnset || '-'],
          ['RPD / Faktor Risiko Vaskular', f.rpd || '-'],
          ['TTV & Status Generalis', `TD ${f.td} | N ${f.nadi} | RR ${f.rr} | T ${f.suhu} | SpO2 ${f.spo2}`]
        ]
      });
      sections.push({
        heading: 'III. STATUS NEUROLOGIS TERSTRUKTUR',
        rows: [
          ['Kesadaran & GCS', `GCS E${f.gcsE}V${f.gcsV}M${f.gcsM} = ${gcsTot}/15 | Fungsi luhur: ${f.neuroLuhur || '-'}`],
          ['Rangsang Meningeal', `Kaku Kuduk: ${f.menKaku} | Brudzinski I: ${f.menBrud1} | Brudzinski II: ${f.menBrud2} | Kernig: ${f.menKernig} | Lasègue: ${f.menLasegue}`],
          ['Nervus Kranialis I–XII', [
            `N. I: ${f.cn1}`,
            `N. II: ${f.cn2}`,
            `N. III/IV/VI: ${f.cn346}`,
            `N. V: ${f.cn5}`,
            `N. VII: ${f.cn7}`,
            `N. VIII: ${f.cn8}`,
            `N. IX/X: ${f.cn910}`,
            `N. XI: ${f.cn11}`,
            `N. XII: ${f.cn12}`
          ].join('\n')],
          ['Motorik (Kanan | Kiri)', `Ekstremitas Atas: ${f.motAtasKa} | ${f.motAtasKi}\nEkstremitas Bawah: ${f.motBawahKa} | ${f.motBawahKi}\nTonus/Trofi: ${f.neuroTonus}`],
          ['Sensorik', f.neuroSens || '-'],
          ['Refleks Fisiologis (Ka/Ki)', `BPR ${f.refBpr} | TPR ${f.refTpr} | KPR ${f.refKpr} | APR ${f.refApr}`],
          ['Refleks Patologis (Ka/Ki)', `Babinski ${f.patBabinski} | Chaddock ${f.patChaddock} | Oppenheim ${f.patOppenheim} | Hoffmann-Tromner ${f.patHoffmann}`],
          ['Koordinasi & Fungsi Otonom', f.neuroKoord || '-']
        ]
      });
      sections.push({
        heading: 'IV. PENUNJANG, LOKALISASI LESI (4-PILAR) & PLAN',
        rows: [
          ['Penunjang (CT/MRI/Lab)', f.penunjang || '-'],
          ['Diagnosis Klinis', f.neuroDxKlinis || f.dxKerja || '-'],
          ['Diagnosis Topis (Lokalisasi Lesi)', f.neuroDxTopis || '-'],
          ['Diagnosis Etiologis', f.neuroDxEtio || '-'],
          ['Diagnosis Patologis', f.neuroDxPatologis || '-'],
          ['Plan (Dx / Tx / Mx / Ex)', `Dx: ${f.planDx || '-'}\nTx: ${f.planTx || '-'}\nMx: ${f.planMx || '-'}\nEx: ${f.planEx || '-'}`]
        ]
      });
    } else if (tpl === 'kulit') {
      sections.push({
        heading: 'II. ANAMNESIS DERMATOLOGIS',
        rows: [
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Penyakit Sekarang', f.s7Onset || '-'],
          ['Riwayat Pengobatan Topikal/Sistemik & Alergi', f.rpoAlergi || '-'],
          ['Riwayat Atopi / Kontak Serumah', `${f.rpd || '-'} | Keluarga/Kontak: ${f.rpk || '-'}`]
        ]
      });
      sections.push({
        heading: 'III. STATUS DERMATOLOGIKUS (DESKRIPSI EFLORESENSI)',
        rows: [
          ['Regio & Distribusi', `${f.dermRegio || '-'} — ${(f.dermDist || []).join(', ') || '-'}`],
          ['Efloresensi Primer', (f.dermPrimer || []).join(', ') || '-'],
          ['Efloresensi Sekunder', (f.dermSekunder || []).join(', ') || '-'],
          ['Ukuran / Batas / Konfigurasi', `${f.dermUkuran || '-'} | Batas: ${f.dermBatas || '-'} | Konfigurasi: ${(f.dermConf || []).join(', ') || '-'}`],
          ['Deskripsi Lengkap Baku', buildDermSentence(f)]
        ]
      });
      sections.push({
        heading: 'IV. PENUNJANG KULIT, DIAGNOSIS & TATALAKSANA',
        rows: [
          ['Pemeriksaan Penunjang (KOH/Gram/Wood)', f.dermLab || f.penunjang || '-'],
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Diagnosis Banding (DDx)', f.ddx || '-'],
          ['Terapi Sistemik', f.planTx || '-'],
          ['Terapi Topikal (Vehikulum & Cara Oles)', f.dermTopikal || '-'],
          ['Edukasi (Ex)', f.planEx || '-']
        ]
      });
    } else if (tpl === 'psikiatri') {
      sections.push({
        heading: 'II. ANAMNESIS PSIKIATRI',
        rows: [
          ['Sumber Anamnesis', f.psiSumber || '-'],
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Gangguan Sekarang', f.psiRps || '-'],
          ['Riwayat Gangguan Sebelumnya & Premorbid', `${f.rpd || '-'} | ${f.psiPremorbid || '-'}`]
        ]
      });
      sections.push({
        heading: 'III. PEMERIKSAAN STATUS MENTAL (12 POIN)',
        rows: [
          ['1. Penampilan & Sikap', f.mse1Penampilan || '-'],
          ['2. Perilaku & Aktivitas Psikomotor', f.mse2Psikomotor || '-'],
          ['3. Pembicaraan', f.mse3Bicara || '-'],
          ['4. Mood & Afek', f.mse4MoodAfek || '-'],
          ['5. Bentuk Pikiran', f.mse5BentukPikir || '-'],
          ['6. Arus Pikiran', f.mse6ArusPikir || '-'],
          ['7. Isi Pikiran', f.mse7IsiPikir || '-'],
          ['8. Persepsi', f.mse8Persepsi || '-'],
          ['9. Sensorium & Kognisi', f.mse9Kognisi || '-'],
          ['10. Pengendalian Impuls', f.mse10Impuls || '-'],
          ['11. Daya Nilai (Judgment)', f.mse11DayaNilai || '-'],
          ['12. Tilikan & Taraf Dapat Dipercaya', f.mse12Tilikan || '-']
        ]
      });
      sections.push({
        heading: 'IV. DIAGNOSIS MULTIAKSIAL (PPDGJ-III / DSM-5)',
        rows: [
          ['Aksis I (Gangguan Klinis)', f.aksis1 || f.dxKerja || '-'],
          ['Aksis II (Gangguan Kepribadian / RM)', f.aksis2 || '-'],
          ['Aksis III (Kondisi Medik Umum)', f.aksis3 || '-'],
          ['Aksis IV (Masalah Psikososial & Lingkungan)', f.aksis4 || '-'],
          ['Aksis V (Skala GAF)', f.aksis5 || '-']
        ]
      });
      sections.push({
        heading: 'V. RENCANA TATALAKSANA PSIKIATRI',
        rows: [
          ['Psikofarmaka (Tx)', f.planTx || '-'],
          ['Psikoterapi & Psikoedukasi (Ex)', f.planEx || '-'],
          ['Monitoring Risiko & Follow-Up (Mx)', f.planMx || '-']
        ]
      });
    } else if (tpl === 'mata') {
      sections.push({
        heading: 'II. ANAMNESIS OFTALMOLOGI',
        rows: [
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Penyakit Sekarang', f.s7Onset || f.s7Penyerta || '-'],
          ['RPD (Kacamata, DM, HT, Operasi Mata)', f.rpd || '-']
        ]
      });
      sections.push({
        heading: 'III. STATUS OFTALMOLOGIS (OD / OS)',
        rows: [
          ['Visus OD / OS (Koreksi / Pinhole)', `OD: ${f.mataVisusOd || '-'} | OS: ${f.mataVisusOs || '-'}`],
          ['Tekanan Intraokular (TIO)', f.mataTio || '-'],
          ['Kedudukan & Gerak Bola Mata', f.mataGerak || '-'],
          ['Palpebra & Aparat Lakrimal', f.mataPalpebra || '-'],
          ['Konjungtiva', f.mataKonjungtiva || '-'],
          ['Kornea & Bilik Mata Depan (COA)', f.mataKorneaCoa || '-'],
          ['Iris, Pupil (RCL/RAPD) & Lensa', f.mataPupilLensa || '-'],
          ['Segmen Posterior / Funduskopi', f.mataFundus || '-']
        ]
      });
      sections.push({
        heading: 'IV. DIAGNOSIS & TATALAKSANA MATA',
        rows: [
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Diagnosis Banding (DDx)', f.ddx || '-'],
          ['Terapi Tetes / Sistemik / Rujukan (Tx)', f.planTx || '-'],
          ['Edukasi & Tanda Bahaya (Ex)', f.planEx || '-']
        ]
      });
    } else if (tpl === 'tht') {
      sections.push({
        heading: 'II. ANAMNESIS THT-KL',
        rows: [
          ['Keluhan Utama', f.chiefComplaint || '-'],
          ['Riwayat Penyakit Sekarang', f.s7Onset || f.s7Penyerta || '-'],
          ['Riwayat Alergi / ISPA / Operasi THT', f.rpd || '-']
        ]
      });
      sections.push({
        heading: 'III. STATUS LOKALIS THT-KL',
        rows: [
          ['Telinga Kanan (AD · Otoskopi)', f.thtTelingaAd || '-'],
          ['Telinga Kiri (AS · Otoskopi)', f.thtTelingaAs || '-'],
          ['Tes Garputala (Rinne / Weber / Schwabach)', f.thtGarputala || '-'],
          ['Hidung (Rinoskopi Anterior / Posterior)', f.thtHidung || '-'],
          ['Orofaring, Tonsil (T0–T4) & Laring', f.thtTenggorok || '-'],
          ['Leher & KGB Regional', f.thtLeher || '-']
        ]
      });
      sections.push({
        heading: 'IV. DIAGNOSIS & TATALAKSANA THT-KL',
        rows: [
          ['Penunjang (Audiometri / Foto Sinus)', f.penunjang || '-'],
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Diagnosis Banding (DDx)', f.ddx || '-'],
          ['Plan Terapi (Tx)', f.planTx || '-'],
          ['Edukasi (Ex)', f.planEx || '-']
        ]
      });
    } else if (tpl === 'igd_anestesi') {
      sections.push({
        heading: 'II. PRIMARY SURVEY (A–B–C–D–E) & TRIASE IGD',
        rows: [
          ['A · Airway & C-Spine', f.igdAirway || '-'],
          ['B · Breathing & Ventilasi', f.igdBreathing || '-'],
          ['C · Circulation & Perdarahan', f.igdCirculation || '-'],
          ['D · Disability (GCS / Pupil / GDS)', f.igdDisability || '-'],
          ['E · Exposure & Suhu', f.igdExposure || '-']
        ]
      });
      sections.push({
        heading: 'III. SECONDARY SURVEY (AMPLE) & EVALUASI PRA-ANESTESI',
        rows: [
          ['Keluhan Utama / Mekanisme Kejadian', f.chiefComplaint || '-'],
          ['Riwayat AMPLE & Puasa', f.igdAmple || '-'],
          ['Tanda Vital & Antropometri', `TD ${f.td} | Nadi ${f.nadi} | RR ${f.rr} | SpO2 ${f.spo2} | BB ${f.bb} kg`],
          ['Klasifikasi Status Fisik ASA', f.anesAsa || '-'],
          ['Evaluasi Jalan Napas (Mallampati / LEMON)', f.anesMallampati || '-'],
          ['Rencana Teknik Anestesi & Monitoring', f.anesPlan || '-']
        ]
      });
      sections.push({
        heading: 'IV. DIAGNOSIS KERJA & RESUSITASI / PLAN',
        rows: [
          ['Penunjang CITO (Lab / EKG / AGD / Imaging)', f.penunjang || '-'],
          ['Diagnosis Kerja', f.dxKerja || '-'],
          ['Tindakan Resusitasi & Terapi IGD (Tx)', f.planTx || '-'],
          ['Monitoring & Disposisi (ICU / OK / Bangsal)', f.planMx || '-']
        ]
      });
    } else if (tpl === 'forensik') {
      sections.push({
        heading: 'II. PRO JUSTITIA & DASAR PEMERIKSAAN (VISUM ET REPERTUM)',
        rows: [
          ['Dasar Permintaan Visum (SPV)', f.verDasar || '-'],
          ['Jenis Pemeriksaan', f.verJenis || '-'],
          ['Keadaan Umum & Pakaian Korban', f.verKondisi || '-']
        ]
      });
      sections.push({
        heading: 'III. PEMBERITAAN (DESKRIPSI LUKA SISTEMATIS)',
        rows: [
          ['Temuan Luka Utama (Regio · Koordinat · Ukuran · Sifat)', f.verLuka1 || '-'],
          ['Temuan Luka / Kekerasan Lainnya', f.verLuka2 || '-'],
          ['Tindakan Medis / Penunjang Forensik', f.penunjang || '-']
        ]
      });
      sections.push({
        heading: 'IV. KESIMPULAN MEDIKO-LEGAL (KUALIFIKASI LUKA KUHP)',
        rows: [
          ['Kesimpulan Visum et Repertum', f.verKesimpulan || '-'],
          ['Diagnosis Klinis & Terapi Luka', `${f.dxKerja || '-'} | ${f.planTx || '-'}`]
        ]
      });
    }

    return { staseTitle, hospName, sections };
  }

  function buildPlainText(tpl, f, ctx = {}) {
    const doc = buildStatusSections(tpl, f, ctx);
    const out = [
      `STATUS PASIEN & UJIAN KEPANITERAAN KLINIK — ${doc.staseTitle.toUpperCase()}`,
      `RS: ${doc.hospName} | Tanggal: ${f.examDate || todayIso()} | ZERO-PATIENT-ID`,
      '========================================================================',
      ''
    ];
    for (const sec of doc.sections) {
      out.push(sec.heading);
      for (const [k, v] of sec.rows) {
        const val = String(v || '-');
        if (val.includes('\n')) {
          out.push(`- ${k}:`);
          val.split('\n').forEach(ln => out.push(`    ${ln}`));
        } else {
          out.push(`- ${k}: ${val}`);
        }
      }
      out.push('');
    }
    return out.join('\n');
  }

  function buildPrintableHtml(tpl, f, ctx = {}, copies = 1) {
    const doc = buildStatusSections(tpl, f, ctx);
    const curUser = ctx?.me?.name || window.authCurrentUser?.()?.name || 'Dokter Muda';
    const npm = ctx?.me?.npm ? ` · NPM ${ctx.me.npm}` : '';
    const nCopies = Math.max(1, Math.min(2, Number(copies) || 1));

    const oneCopy = (idx) => `<section class="exam-sheet ${idx > 0 ? 'page-break' : ''}">
      <header class="sheet-head">
        <div class="sheet-title">STATUS PASIEN / STATUS UJIAN KEPANITERAAN KLINIK</div>
        <div class="sheet-sub">${esc(doc.staseTitle)} · ${esc(doc.hospName)}${nCopies === 2 ? ` · Rangkap ${idx + 1}/2` : ''}</div>
        <div class="sheet-priv">ZERO-PATIENT-ID — Dokumen Edukasi Akademik Tanpa Identitas Pasien</div>
      </header>
      ${doc.sections.map(sec => `
        <h2 class="sec-h">${esc(sec.heading)}</h2>
        <table class="st-tbl">
          ${sec.rows.map(([k, v]) => `<tr><td class="st-k">${esc(k)}</td><td class="st-v">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}
        </table>
      `).join('')}
      <table class="sig-tbl">
        <tr>
          <td>Dokter Muda Pemeriksa,<br><br><br><b>${esc(curUser)}</b>${esc(npm)}</td>
          <td>Penguji / DPJP Pembimbing,<br><br><br><b>${esc(f.dpjp || '(........................................)')}</b></td>
        </tr>
      </table>
    </section>`;

    return `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<title>Status Ujian ${esc(doc.staseTitle)} — ${esc(f.initial || 'Pasien')}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: "Times New Roman", Georgia, serif; font-size: 11pt; color: #111; line-height: 1.4; margin: 0; padding: 14px; background: #fff; }
  .exam-sheet { max-width: 780px; margin: 0 auto 24px; }
  .page-break { page-break-before: always; break-before: page; }
  .sheet-head { text-align: center; border-bottom: 2px solid #111; padding-bottom: 8px; margin-bottom: 10px; }
  .sheet-title { font-size: 13pt; font-weight: bold; letter-spacing: 0.4px; }
  .sheet-sub { font-size: 10.5pt; margin-top: 2px; }
  .sheet-priv { font-size: 8.5pt; color: #444; margin-top: 2px; font-style: italic; }
  .sec-h { font-size: 10.5pt; font-weight: bold; margin: 10px 0 4px; padding: 3px 6px; background: #f1f5f9; border-left: 3px solid #1e3a5f; }
  .st-tbl { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
  .st-tbl td { border: 1px solid #cbd5e1; padding: 4px 7px; vertical-align: top; }
  .st-k { width: 29%; font-weight: bold; background: #f8fafc; }
  .st-v { width: 71%; }
  .sig-tbl { width: 100%; border-collapse: collapse; margin-top: 18px; }
  .sig-tbl td { width: 50%; text-align: center; padding: 6px; border: none; font-size: 10.5pt; }
</style>
</head><body>
${Array.from({ length: nCopies }, (_, i) => oneCopy(i)).join('\n')}
</body></html>`;
  }

  function downloadWordDoc(tpl, f, ctx = {}, copies = 1) {
    const html = buildPrintableHtml(tpl, f, ctx, copies);
    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeSlug = String(f.initial || 'pasien').replace(/[^a-z0-9]+/gi, '_').slice(0, 20);
    a.download = `Status_Ujian_${tpl}_${safeSlug}_${f.examDate || todayIso()}.doc`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    window.showToast?.(`File Word (.doc) ${copies} rangkap berhasil diunduh!`);
  }

  function printStatusPdf(tpl, f, ctx = {}, copies = 2) {
    const html = buildPrintableHtml(tpl, f, ctx, copies);
    const w = window.open('', '_blank', 'width=860,height=920');
    if (!w) {
      window.showToast?.('Izinkan pop-up browser untuk membuka tampilan cetak PDF, atau gunakan tombol Unduh Word (.doc).');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch {} }, 350);
  }

  /* ── SYNCED DRAFTS (HP ↔ Laptop via online-sync CRDT) ──────────────── */

  function readRawDrafts() {
    try {
      const raw = JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function readDrafts() {
    return readRawDrafts()
      .filter(d => d && typeof d === 'object' && d.id && !d.deleted)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
  }

  function writeRawDrafts(list) {
    try {
      const arr = Array.isArray(list) ? list : [];
      const alive = arr.filter(d => d && !d.deleted).sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)).slice(0, 30);
      const tombs = arr.filter(d => d && d.deleted).sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)).slice(0, 30);
      localStorage.setItem(DRAFTS_KEY, JSON.stringify([...alive, ...tombs]));
      window.CLINED_ONLINE_SYNC?.sync?.();
    } catch {}
  }

  /* ── TEMPLATE SAMPLE PRESETS (1-Klik Contoh Kasus Ujian) ────────────── */

  function applySamplePreset(tpl) {
    const f = createEmptyForm();
    if (tpl === 'ipd_bedah') {
      f.subStase = 'Ilmu Penyakit Dalam';
      f.initial = 'Tn. R'; f.age = '56 tahun'; f.sex = 'Laki-laki';
      f.chiefComplaint = 'Sesak napas memberat sejak 3 hari SMRS';
      f.s7Lokasi = 'Dada terasa penuh dan napas terasa pendek';
      f.s7Onset = 'Mulai 2 minggu lalu saat aktivitas berat, memberat 3 hari terakhir hingga sesak saat tidur terlentang (ortopnea 3 bantal)';
      f.s7Kualitas = 'Sesak terasa berat terutama malam hari (PND +)';
      f.s7Kuantitas = 'NYHA III–IV, aktivitas ringan langsung sesak';
      f.s7Perberat = 'Berbaring rata dan berjalan >10 meter';
      f.s7Peringan = 'Duduk tegak bersandar';
      f.s7Penyerta = 'Kedua tungkai bengkak sejak 1 minggu, batuk kering malam hari, demam (-)';
      f.rpd = 'Hipertensi tidak terkontrol 10 tahun, DM tipe 2 sejak 5 tahun';
      f.td = '150/90 mmHg'; f.nadi = '104 x/mnt, reguler'; f.rr = '26 x/mnt'; f.spo2 = '94% room air';
      f.pfKepala = 'Konjungtiva tidak anemis, JVP meningkat 5+4 cmH2O';
      f.pfToraks = 'Cor: batas jantung kiri bergeser ke ICS VI linea aksilaris anterior, S3 gallop (+). Pulmo: ronki basah halus di basal bilateral';
      f.pfEkstremitas = 'Edema pitting tungkai bilateral (+/+), akral hangat';
      f.penunjang = 'CXR: Kardiomegali (CTR 58%), kongesti paru. EKG: Sinus takikardia 104x/mnt, LVH. NT-proBNP meningkat';
      f.daftarMasalah = '1. Dyspnea e.c. ADHF\n2. Hipertensi stage II\n3. DM tipe 2';
      f.dxKerja = 'Acute Decompensated Heart Failure (ADHF) wet-warm e.c. HHD + DM tipe 2';
      f.ddx = 'PPOK eksaserbasi akut, Pneumonia komunitas, Penyakit ginjal kronik overload';
      f.planDx = 'Cek elektrolit (Na, K), ureum/kreatinin, troponin, ekokardiografi TTE';
      f.planTx = 'O2 nasal kanul 3 L/mnt, Furosemide 40 mg IV bolus → pantau diuresis, restriksi cairan 1 L/24 jam, lanjutkan GDMT setelah euvolemik';
      f.planMx = 'TTV, SpO2, balance cairan ketat tiap 6 jam, berat badan harian, kalium/kreatinin';
      f.planEx = 'Edukasi batasi garam (<2 g/hr) & cairan, kepatuhan minum obat, tanda bahaya sesak memberat';
    } else if (tpl === 'anak') {
      f.initial = 'An. M'; f.age = '2 tahun 4 bulan'; f.sex = 'Perempuan';
      f.bb = '11.5'; f.tb = '88'; f.anakLk = '48'; f.anakLila = '14.5';
      f.chiefComplaint = 'BAB cair >6x/hari sejak 2 hari SMRS';
      f.anakRps = 'BAB cair warna kuning tanpa lendir dan darah, muntah 2x/hari, anak tampak rewel dan haus, demam sumeng, kencing terakhir 4 jam lalu.';
      f.dxKerja = 'Diare Akut Cair dengan Dehidrasi Ringan-Sedang (Rencana Terapi B)';
      f.ddx = 'Gastroenteritis viral (Rotavirus), Intoleransi laktosa sekunder';
      f.planTx = 'Oralit 75 mL/kgBB dalam 3 jam pertama (= 860 mL), Zinc 20 mg PO 1x1 selama 10 hari, lanjutkan ASI & makan bergizi, antipiretik Parasetamol 10–15 mg/kg/kali bila demam.';
      f.planEx = 'Edukasi 5 Pilar Diare (Lintas Diare) & tanda bahaya (letargi, mata sangat cekung, tidak mau minum, BAB darah).';
    } else if (tpl === 'obgyn') {
      f.initial = 'Ny. S'; f.age = '28 tahun'; f.sex = 'Perempuan';
      f.obG = '2'; f.obP = '1'; f.obA = '0'; f.obHidup = '1';
      const d = new Date(Date.now() - 273 * 86400000); // 39 minggu
      f.obHpht = d.toISOString().slice(0, 10);
      f.obTfu = '33'; f.obStation = '0';
      f.dxKerja = 'G2P1A0 hamil 39 minggu, janin tunggal hidup intrauterin, presentasi kepala, inpartu kala I fase aktif';
      f.planTx = 'Observasi partograf WHO, hidrasi oral adekuat, mobilisasi ringan/miring kiri, siapkan partus set & uterotonika manajemen aktif kala III.';
      f.planMx = 'DJJ tiap 30 menit, HIS tiap 30 menit, VT evaluasi ulang 4 jam lagi atau bila ada indikasi.';
    } else if (tpl === 'neuro') {
      f.initial = 'Tn. H'; f.age = '62 tahun'; f.sex = 'Laki-laki';
      f.chiefComplaint = 'Kelemahan mendadak sisi tubuh kanan sejak 3 jam SMRS';
      f.neuroOnset = 'Mendadak saat bangun pagi disertai bicara pelo, nyeri kepala hebat (-), muntah proyektil (-), kejang (-).';
      f.rpd = 'Hipertensi 12 tahun, merokok 1 bungkus/hari';
      f.td = '170/100 mmHg';
      f.cn7 = 'Paresis N. VII kanan tipe sentral (lipatan nasolabial kanan datar, dahi masih simetris)';
      f.cn12 = 'Deviasi lidah ke sisi kanan saat dijulurkan (paresis N. XII kanan sentral)';
      f.motAtasKa = '2222'; f.motBawahKa = '3333';
      f.patBabinski = '+ / -';
      f.penunjang = 'CT Kepala Non-Kontras: Tidak tampak perdarahan intrakranial akut (lesi hipodens dini kapsula interna kiri)';
      f.neuroDxKlinis = 'Hemiparesis dekstra + Paresis N. VII & N. XII dekstra sentral';
      f.neuroDxTopis = 'Hemisfer serebri sinistra (kapsula interna / teritori a. serebri media sinistra)';
      f.neuroDxEtio = 'Stroke Iskemik Akut (trombotik/aterosklerosis)';
      f.neuroDxPatologis = 'Infark serebri akut';
      f.planTx = 'Evaluasi kriteria trombolisis IV (<4.5 jam); bila tidak kandidat: Aspirin loading 320 mg PO → 80 mg/hr, Atorvastatin 40 mg, head-up 30°, jaga TD <220/120 (tanpa trombolisis).';
    } else if (tpl === 'kulit') {
      f.initial = 'Nn. D'; f.age = '21 tahun'; f.sex = 'Perempuan';
      f.chiefComplaint = 'Bercak merah gatal berulang di lipat siku dan belakang lutut sejak 2 minggu';
      f.s7Onset = 'Kambuh saat stres kuliah dan cuaca panas, sangat gatal terutama malam hari.';
      f.rpd = 'Riwayat asma masa kecil dan rinitis alergi (atopi +)';
      f.dxKerja = 'Dermatitis Atopik (fase dewasa)';
      f.ddx = 'Dermatitis kontak alergi, Psoriasis inversa, Tinea korporis';
      f.planTx = 'Cetirizine 10 mg PO 1x1 malam';
      f.dermTopikal = 'Krim Hidrokortison 2.5% / Mometason furoat 0.1% oles tipis 2x/hari pada lesi aktif (maks 2 minggu) + Pelembap (emolien ceramide) segera setelah mandi.';
      f.planEx = 'Hindari garukan, mandi air hangat singkat dengan sabun pH seimbang tanpa pewangi, rutin pakai emolien.';
    } else if (tpl === 'psikiatri') {
      f.initial = 'Tn. K'; f.age = '26 tahun'; f.sex = 'Laki-laki';
      f.chiefComplaint = 'Sering mendengar suara bisikan dan merasa diawasi tetangga sejak 3 bulan';
      f.psiRps = 'Mulai menarik diri dari pekerjaan 4 bulan lalu, sulit tidur, curiga ponselnya disadap, mendengar 2 suara komentator yang membicarakan dirinya.';
      f.mse4MoodAfek = 'Mood: cemas/curiga; Afek: terbatas (restricted), kurang serasi';
      f.mse7IsiPikir = 'Waham kejar (+), waham rujukan (+), ide bunuh diri (-), ide melukai (-)';
      f.mse8Persepsi = 'Halusinasi auditorik komentar (+), visual (-)';
      f.mse12Tilikan = 'Tilikan derajat 1 (menyangkal sepenuhnya bahwa dirinya sakit); Taraf dapat dipercaya: kurang dapat dipercaya';
      f.aksis1 = 'Skizofrenia Paranoid (F20.0)';
      f.aksis4 = 'Putus pekerjaan & konflik keluarga';
      f.aksis5 = 'GAF saat ini: 41–50 | GAF tertinggi 1 tahun terakhir: 71–80';
      f.planTx = 'Risperidon 2 mg PO 2x1 (titrasi bertahap) + Triheksifenidil 2 mg prn bila gejala ekstrapiramidal';
      f.planEx = 'Psikoedukasi keluarga (ekspresi emosi rendah, pengawasan minum obat rutin, deteksi tanda kekambuhan).';
    } else if (tpl === 'mata') {
      f.initial = 'Ny. M'; f.age = '58 tahun'; f.sex = 'Perempuan';
      f.chiefComplaint = 'Mata kanan merah, nyeri hebat disertai mual muntah dan penglihatan buram mendadak 6 jam lalu';
      f.s7Onset = 'Nyeri berdenyut mata kanan menjalar ke kepala, melihat halo pelangi di sekitar lampu, mual & muntah 2x.';
      f.mataVisusOd = '1/60 (PH tidak membaik)'; f.mataVisusOs = '6/9 (PH 6/6)';
      f.mataTio = 'OD: 48 mmHg (palpasi keras seperti batu) | OS: 16 mmHg';
      f.mataKonjungtiva = 'OD: injeksi konjungtiva (+) dan injeksi siliar (+) hebat; OS: tenang';
      f.mataKorneaCoa = 'OD: kornea edema keruh, COA sangat dangkal; OS: kornea jernih, COA agak dangkal';
      f.mataPupilLensa = 'OD: pupil mid-dilatasi 6 mm vertikal, refleks cahaya (-); OS: bulat 3 mm RCL (+)';
      f.dxKerja = 'Glaukoma Akut Sudut Tertutup Primer OD';
      f.ddx = 'Uveitis Anterior Akut OD; Keratitis Akut OD';
      f.planTx = 'Asetazolamid 500 mg PO loading → 250 mg q6h + Timolol 0.5% 2x1 gtt OD + Pilokarpin 2% (setelah TIO turun) + Manitol 20% IV bila perlu → Rujuk CITO Sp.M untuk LPI';
      f.planEx = 'Edukasi kegawatan mata (risiko kebutaan permanen bila terlambat), jangan pakai obat tetes steroid/midriatikum sembarangan.';
    } else if (tpl === 'tht') {
      f.initial = 'An. D'; f.age = '7 tahun'; f.sex = 'Laki-laki';
      f.chiefComplaint = 'Nyeri telinga kanan sejak 2 hari disertai demam dan pilek 5 hari';
      f.s7Onset = 'Diawali batuk pilek 5 hari lalu, 2 hari terakhir mengeluh telinga kanan terasa penuh, nyeri berdenyut, rewel, demam 38.5°C, keluar cairan (-).';
      f.thtTelingaAd = 'CAE lapang, sekret (-), Membran Timpani hiperemis, menonjol (bulging), refleks cahaya (-)';
      f.thtTelingaAs = 'CAE lapang, MT intak putih mutiara, refleks cahaya (+) jam 7';
      f.thtGarputala = 'AD: Rinne (-), Weber lateralisasi ke kanan (tuli konduktif AD)';
      f.thtHidung = 'Konka inferior edema hiperemis, sekret mukopurulen bilateral (+/+)';
      f.thtTenggorok = 'Tonsil T2/T2 hiperemis ringan, detritus (-), faring posterior hiperemis';
      f.dxKerja = 'Otitis Media Akut (OMA) Stadium Supurasi AD';
      f.ddx = 'Otitis Eksterna Difusa AD; Miringitis Bulosa AD';
      f.planTx = 'Amoksisilin 80 mg/kg/hari bagi 3 dosis 7 hari + Parasetamol 10–15 mg/kg/kali q6h + cuci hidung NaCl 0.9%';
      f.planEx = 'Kontrol 48–72 jam; segera ke IGD bila nyeri belakang telinga/bengkak (mastoiditis) atau keluar nanah (stadium perforasi).';
    } else if (tpl === 'igd_anestesi') {
      f.initial = 'Tn. R'; f.age = '34 tahun'; f.sex = 'Laki-laki';
      f.chiefComplaint = 'KLL motor vs mobil 45 menit SMRS, nyeri paha kanan dan sesak ringan';
      f.igdAirway = 'Paten, bicara kalimat pendek, dipasang Cervical Collar (kecurigaan cedera servikal)';
      f.igdBreathing = 'RR 24 x/mnt, SpO2 96% dengan NRM 10 L/mnt, vesikuler +/+ simetris, jejas toraks (-)';
      f.igdCirculation = 'TD 92/60 mmHg, HR 116 x/mnt lemah, akral dingin, CRT 3 dtk, IV line 16G bilateral + RL hangat 1000 mL';
      f.igdDisability = 'GCS E4V5M6 (15), pupil bulat isokor 3/3 mm RCL +/+, GDS 124 mg/dL';
      f.igdExposure = 'Deformitas + bengkak paha kanan tengah (fraktur tertutup femur dextra), bidai traksi terpasang, selimut hangat';
      f.anesAsa = 'ASA IIE (Emergensi — Syok Hemoragik Kelas II terkompensasi)';
      f.anesMallampati = 'Mallampati II · Buka mulut 3 jari · Proteksi C-spine (MILS bila intubasi)';
      f.anesPlan = 'Resusitasi cairan + crossmatch PRC 2 kolf; rencana ORIF dengan Anestesi Spinal/Umum setelah hemodinamik stabil';
      f.dxKerja = 'Syok Hemoragik Kelas II e.c. Fraktur Tertutup 1/3 Tengah Femur Dextra';
      f.planTx = 'O2 NRM 10 L/mnt, RL hangat 1 L, Asam Traneksamat 1 g IV bolus 10 mnt, Ketorolak/Fentanil titrasi IV, konsul Ortopedi CITO';
      f.planMx = 'Monitor TD/MAP (>65), HR, SpO2, produksi urin (>0.5 mL/kg/jam), & NVD distal tiap 15 mnt.';
    } else if (tpl === 'forensik') {
      f.initial = 'Tn. X'; f.age = '29 tahun'; f.sex = 'Laki-laki';
      f.verDasar = 'SPV Polsek setempat (Nomor & Tanggal terlampir di berkas resmi; tanpa nama/NIK di aplikasi)';
      f.verJenis = 'Korban Hidup — Pemeriksaan Luka Akibat Penganiayaan';
      f.verKondisi = 'Korban datang sadar (GCS 15), kooperatif, memakai kaus berbercak darah di bahu kiri';
      f.verLuka1 = 'Pada regio lengan atas kiri sisi luar, 12 cm di bawah puncak bahu, terdapat satu buah luka terbuka berbentuk celah berukuran panjang 4 cm, lebar 0.8 cm, dalam 1 cm; tepi luka rata, kedua sudut lancip, tidak terdapat jembatan jaringan, dasar jaringan otot, sekitar luka tidak memar';
      f.verLuka2 = 'Pada regio pipi kanan, 4 cm di samping cuping hidung, terdapat luka memar berwarna merah kebiruan batas tidak tegas berukuran 3 × 2 cm';
      f.verKesimpulan = 'Telah diperiksa seorang laki-laki berusia sekitar dua puluh sembilan tahun. Ditemukan luka terbuka akibat kekerasan tajam pada lengan atas kiri dan luka memar akibat kekerasan tumpul pada pipi kanan. Luka tersebut menimbulkan penyakit atau halangan dalam menjalankan pekerjaan jabatan/pencaharian untuk sementara waktu (KUHP Pasal 351 ayat 1).';
      f.dxKerja = 'Vulnus Scissum Regio Brachii Sinistra + Vulnus Contusum Regio Buccalis Dextra';
      f.planTx = 'Irigasi NaCl 0.9%, debridemen & hecting primer 4 jahitan Nylon 3-0, TT profilaksis, antibiotik & analgetik oral.';
    }
    ui.form = f;
  }

  /* ── RENDER FORM BY TEMPLATE ────────────────────────────────────────── */

  function fieldText(key, label, ph = '', rows = 0) {
    const val = ui.form[key] ?? '';
    if (rows > 0) {
      return `<div class="coass-field"><label>${esc(label)}</label><textarea class="coass-textarea" rows="${rows}" data-sg-inp="${key}" placeholder="${esc(ph)}">${esc(val)}</textarea></div>`;
    }
    return `<div class="coass-field"><label>${esc(label)}</label><input class="coass-input" data-sg-inp="${key}" value="${esc(val)}" placeholder="${esc(ph)}"></div>`;
  }

  function renderChips(key, items, label) {
    const cur = Array.isArray(ui.form[key]) ? ui.form[key] : [];
    return `<div class="coass-field">
      <label>${esc(label)}</label>
      <div class="coass-sg-chips">
        ${items.map(it => `<button type="button" class="coass-sg-chip ${cur.includes(it) ? 'active' : ''}" data-coass-act="sg-toggle-chip" data-key="${key}" data-val="${esc(it)}">${esc(it)}</button>`).join('')}
      </div>
    </div>`;
  }

  function renderTemplateFields() {
    const f = ui.form;
    const tpl = ui.tpl;

    if (tpl === 'ipd_bedah') {
      const bmi = calcBmi(f.bb, f.tb);
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Sub-Stase &amp; RPS Terstruktur (Sacred 7 + Fundamental 4)</div>
          <div class="coass-grid-2">
            <div class="coass-field"><label>Sub-Stase</label>
              <select class="coass-select" data-sg-inp="subStase">
                <option value="Ilmu Penyakit Dalam" ${f.subStase === 'Ilmu Penyakit Dalam' ? 'selected' : ''}>Ilmu Penyakit Dalam (IPD)</option>
                <option value="Ilmu Bedah" ${f.subStase === 'Ilmu Bedah' ? 'selected' : ''}>Ilmu Bedah (dengan Status Lokalis Look–Feel–Move)</option>
              </select>
            </div>
            ${fieldText('chiefComplaint', 'Keluhan Utama', 'Mis. Sesak napas sejak 3 hari / Nyeri perut kanan bawah')}
          </div>
          <div class="coass-grid-2">
            ${fieldText('s7Lokasi', '1. Lokasi', 'Lokasi nyeri/keluhan & penjalaran')}
            ${fieldText('s7Onset', '2. Onset & Kronologi', 'Sejak kapan, mendadak/bertahap, perjalanan')}
            ${fieldText('s7Kualitas', '3. Kualitas', 'Tumpul/tajam/terbakar/tertekan')}
            ${fieldText('s7Kuantitas', '4. Kuantitas / Keparahan', 'Skala VAS 0–10, frekuensi, durasi')}
            ${fieldText('s7Perberat', '5. Faktor Memperberat', 'Aktivitas/makan/berbaring')}
            ${fieldText('s7Peringan', '6. Faktor Memperingan', 'Istirahat/obat/posisi tertentu')}
          </div>
          ${fieldText('s7Penyerta', '7. Keluhan Penyerta', 'Demam, mual, muntah, BAB/BAK, penurunan BB...')}
          <div class="coass-grid-2">
            ${fieldText('rpd', 'RPD (Riwayat Penyakit Dahulu)', 'HT, DM, asma, riwayat operasi/rawat inap')}
            ${fieldText('rpk', 'RPK (Riwayat Penyakit Keluarga)', 'HT, DM, jantung, keganasan di keluarga')}
            ${fieldText('rpoAlergi', 'Riwayat Obat & Alergi', 'Obat rutin & alergi obat/makanan')}
            ${fieldText('rpsos', 'Riwayat Kebiasaan & Sosial', 'Merokok, alkohol, pola makan, pekerjaan')}
          </div>
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> PF Head-to-Toe &amp; Status Lokalis (Look–Feel–Move)</div>
          ${fieldText('ku', 'Keadaan Umum & GCS')}
          <div class="coass-grid-3">
            ${fieldText('td', 'TD')}
            ${fieldText('nadi', 'Nadi')}
            ${fieldText('rr', 'RR')}
            ${fieldText('suhu', 'Suhu')}
            ${fieldText('spo2', 'SpO₂')}
            <div class="coass-field"><label>BB (kg) / TB (cm)${bmi ? ` · IMT ${bmi.bmi}` : ''}</label>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                <input class="coass-input" type="number" step="0.5" data-sg-inp="bb" value="${esc(f.bb)}" placeholder="BB">
                <input class="coass-input" type="number" step="0.5" data-sg-inp="tb" value="${esc(f.tb)}" placeholder="TB">
              </div>
            </div>
          </div>
          ${fieldText('pfKepala', 'Kepala & Leher')}
          ${fieldText('pfToraks', 'Toraks (Cor & Pulmo)')}
          ${fieldText('pfAbdomen', 'Abdomen (I–A–P–P)')}
          ${fieldText('pfEkstremitas', 'Ekstremitas')}
          <div class="coass-grid-3">
            ${fieldText('lokLook', 'Status Lokalis — Look', 'Deformitas, edema, luka, warna kulit')}
            ${fieldText('lokFeel', 'Status Lokalis — Feel', 'Nyeri tekan, krepitasi, suhu, NVD distal')}
            ${fieldText('lokMove', 'Status Lokalis — Move', 'ROM aktif/pasif, nyeri gerak')}
          </div>
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Penunjang, Daftar Masalah, Pengkajian &amp; Plan (Dx/Tx/Mx/Ex)</div>
          ${fieldText('penunjang', 'Hasil Pemeriksaan Penunjang', 'Lab darah, EKG, Foto Toraks, USG...', 2)}
          ${fieldText('daftarMasalah', 'Daftar Masalah (Problem List)', '1. ...\n2. ...', 2)}
          <div class="coass-grid-2">
            ${fieldText('dxKerja', 'Diagnosis Kerja')}
            ${fieldText('ddx', 'Diagnosis Banding (DDx)')}
            ${fieldText('planDx', 'Plan Diagnostik (Dx)', 'Pemeriksaan lanjutan yang diusulkan', 2)}
            ${fieldText('planTx', 'Plan Terapi (Tx)', 'Farmakologi & non-farmakologi', 2)}
            ${fieldText('planMx', 'Plan Monitoring (Mx)', 'Parameter evaluasi & tanda bahaya', 2)}
            ${fieldText('planEx', 'Plan Edukasi (Ex)', 'KIE pasien & keluarga', 2)}
          </div>
          ${fieldText('prognosis', 'Prognosis')}
        </div>`;
    }

    if (tpl === 'anak') {
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Anamnesis &amp; Riwayat Kehamilan/Persalinan</div>
          <div class="coass-grid-2">
            ${fieldText('anakInforman', 'Sumber Anamnesis')}
            ${fieldText('chiefComplaint', 'Keluhan Utama', 'Demam 4 hari / BAB cair / Batuk sesak')}
          </div>
          ${fieldText('anakRps', 'Riwayat Penyakit Sekarang', 'Kronologi lengkap keluhan anak...', 2)}
          ${fieldText('anakKehamilan', 'Riwayat Kehamilan Ibu (ANC)', '', 2)}
          ${fieldText('anakPersalinan', 'Riwayat Persalinan & Perinatal (BBL/PBL/APGAR)', '', 2)}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Imunisasi IDAI, Tumbuh Kembang, Nutrisi &amp; Antropometri</div>
          ${renderChips('anakImunisasi', IDAI_VACCINES, 'Checklist Imunisasi IDAI yang Sudah Diterima')}
          ${fieldText('anakImunNote', 'Catatan Status Imunisasi')}
          ${fieldText('anakTumbang', 'Tumbuh Kembang (Motorik Kasar/Halus, Bahasa, Personal Sosial)', '', 2)}
          ${fieldText('anakNutrisi', 'Riwayat Nutrisi (ASI/MPASI/Asupan Harian)', '', 2)}
          <div class="coass-grid-3">
            ${fieldText('bb', 'BB (kg)')}
            ${fieldText('tb', 'PB / TB (cm)')}
            ${fieldText('anakLk', 'Lingkar Kepala (cm)')}
            ${fieldText('anakLila', 'LiLA (cm)')}
            ${fieldText('anakBbu', 'Z-Score BB/U')}
            ${fieldText('anakBbpb', 'Z-Score BB/PB-TB')}
          </div>
          ${fieldText('anakDxGizi', 'Kesan Status Gizi, Imunisasi & Tumbuh Kembang')}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> PF Pediatrik, Diagnosis &amp; Plan (Sesuai kgBB)</div>
          <div class="coass-grid-2">
            ${fieldText('ku', 'KU & Kesadaran')}
            ${fieldText('pfToraks', 'Toraks (Cor & Pulmo)')}
            ${fieldText('pfAbdomen', 'Abdomen & Turgor')}
            ${fieldText('penunjang', 'Penunjang')}
            ${fieldText('dxKerja', 'Diagnosis Kerja')}
            ${fieldText('ddx', 'Diagnosis Banding')}
            ${fieldText('planTx', 'Terapi (Hitung Dosis per kgBB)', '', 2)}
            ${fieldText('planEx', 'Edukasi Orang Tua & Tanda Bahaya', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'obgyn') {
      const m = calcObgynMetrics(f);
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Status Obstetri (G_P_A_, HPHT → HPL &amp; UK Otomatis)</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>G / P / A / Anak Hidup</label>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">
                <input class="coass-input" type="number" min="0" data-sg-inp="obG" value="${esc(f.obG)}" placeholder="G">
                <input class="coass-input" type="number" min="0" data-sg-inp="obP" value="${esc(f.obP)}" placeholder="P">
                <input class="coass-input" type="number" min="0" data-sg-inp="obA" value="${esc(f.obA)}" placeholder="A">
                <input class="coass-input" type="number" min="0" data-sg-inp="obHidup" value="${esc(f.obHidup)}" placeholder="H">
              </div>
            </div>
            <div class="coass-field"><label>HPHT (Tanggal Hari Pertama Haid Terakhir)</label>
              <input class="coass-input" type="date" data-sg-inp="obHpht" value="${esc(f.obHpht)}">
            </div>
            <div class="coass-field"><label>Kalkulasi Naegele Otomatis</label>
              <div class="coass-sg-auto-box">
                <div>HPL: <b>${esc(m.hpl || 'Isi HPHT')}</b></div>
                <div>UK: <b>${esc(m.ukText || '—')}</b></div>
              </div>
            </div>
          </div>
          ${fieldText('obKeluhan', 'Keluhan Obstetri (Mules, Lendir Darah, Ketuban, Gerak Janin)', '', 2)}
          ${fieldText('obAnc', 'Riwayat ANC & Obstetri Sebelumnya')}
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Leopold I–IV, TBJ Otomatis, DJJ &amp; HIS</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>TFU (cm)</label><input class="coass-input" type="number" step="0.5" data-sg-inp="obTfu" value="${esc(f.obTfu)}"></div>
            <div class="coass-field"><label>Penurunan Kepala (Rumus TBJ)</label>
              <select class="coass-select" data-sg-inp="obStation">
                <option value="-1" ${String(f.obStation) === '-1' ? 'selected' : ''}>Belum masuk PAP (TFU − 12)</option>
                <option value="0" ${String(f.obStation) === '0' ? 'selected' : ''}>Sudah masuk PAP / Hodge ≥II (TFU − 11)</option>
              </select>
            </div>
            <div class="coass-field"><label>TBJ Johnson-Toshach</label>
              <div class="coass-sg-auto-box"><b>${m.tbj !== null ? `${m.tbj.toLocaleString('id-ID')} gram` : '—'}</b></div>
            </div>
          </div>
          <div class="coass-grid-2">
            ${fieldText('obLeo1', 'Leopold I (Fundus)')}
            ${fieldText('obLeo2', 'Leopold II (Punggung Kanan/Kiri)')}
            ${fieldText('obLeo3', 'Leopold III (Bagian Terbawah)')}
            ${fieldText('obLeo4', 'Leopold IV (Konvergen/Divergen)')}
            ${fieldText('obDjj', 'DJJ (x/menit)')}
            ${fieldText('obHis', 'HIS (Frekuensi/10 mnt, Durasi, Intensitas)')}
          </div>
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> VT &amp; Kalkulator Skor Bishop (${m.bishopTotal}/13)</div>
          <div class="coass-grid-3">
            <div class="coass-field"><label>Pembukaan Serviks</label>
              <select class="coass-select" data-sg-inp="bishopDil">
                <option value="0" ${f.bishopDil === '0' ? 'selected' : ''}>Tertutup (0)</option>
                <option value="1" ${f.bishopDil === '1' ? 'selected' : ''}>1–2 cm (+1)</option>
                <option value="2" ${f.bishopDil === '2' ? 'selected' : ''}>3–4 cm (+2)</option>
                <option value="3" ${f.bishopDil === '3' ? 'selected' : ''}>≥5 cm (+3)</option>
              </select>
            </div>
            <div class="coass-field"><label>Pendataran (Effacement)</label>
              <select class="coass-select" data-sg-inp="bishopEff">
                <option value="0" ${f.bishopEff === '0' ? 'selected' : ''}>0–30% (0)</option>
                <option value="1" ${f.bishopEff === '1' ? 'selected' : ''}>40–50% (+1)</option>
                <option value="2" ${f.bishopEff === '2' ? 'selected' : ''}>60–70% (+2)</option>
                <option value="3" ${f.bishopEff === '3' ? 'selected' : ''}>≥80% (+3)</option>
              </select>
            </div>
            <div class="coass-field"><label>Station Kepala</label>
              <select class="coass-select" data-sg-inp="bishopSta">
                <option value="0" ${f.bishopSta === '0' ? 'selected' : ''}>-3 (0)</option>
                <option value="1" ${f.bishopSta === '1' ? 'selected' : ''}>-2 (+1)</option>
                <option value="2" ${f.bishopSta === '2' ? 'selected' : ''}>-1 / 0 (+2)</option>
                <option value="3" ${f.bishopSta === '3' ? 'selected' : ''}>+1 / +2 (+3)</option>
              </select>
            </div>
            <div class="coass-field"><label>Konsistensi Serviks</label>
              <select class="coass-select" data-sg-inp="bishopCon">
                <option value="0" ${f.bishopCon === '0' ? 'selected' : ''}>Kaku / Firm (0)</option>
                <option value="1" ${f.bishopCon === '1' ? 'selected' : ''}>Sedang (+1)</option>
                <option value="2" ${f.bishopCon === '2' ? 'selected' : ''}>Lunak (+2)</option>
              </select>
            </div>
            <div class="coass-field"><label>Posisi Serviks</label>
              <select class="coass-select" data-sg-inp="bishopPos">
                <option value="0" ${f.bishopPos === '0' ? 'selected' : ''}>Posterior (0)</option>
                <option value="1" ${f.bishopPos === '1' ? 'selected' : ''}>Tengah (+1)</option>
                <option value="2" ${f.bishopPos === '2' ? 'selected' : ''}>Anterior (+2)</option>
              </select>
            </div>
            <div class="coass-field"><label>Hasil Bishop Score</label>
              <div class="coass-sg-auto-box"><b>${m.bishopTotal}/13</b><small>${esc(m.bishopInterp)}</small></div>
            </div>
          </div>
          ${fieldText('obVtKetuban', 'Detail VT (Ketuban, Penunjuk, Bagian Terbawah)', '', 2)}
          <div class="coass-grid-2">
            ${fieldText('dxKerja', 'Diagnosis Obstetri Resmi')}
            ${fieldText('penunjang', 'USG / NST / Lab')}
            ${fieldText('planTx', 'Plan Terapi / Tindakan', '', 2)}
            ${fieldText('planMx', 'Plan Monitoring (Partograf / DJJ / HIS)', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'neuro') {
      const gcsTot = (Number(f.gcsE) || 0) + (Number(f.gcsV) || 0) + (Number(f.gcsM) || 0);
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Anamnesis Neurologis, GCS (${gcsTot}/15) &amp; Rangsang Meningeal</div>
          <div class="coass-grid-2">
            ${fieldText('chiefComplaint', 'Keluhan Utama')}
            ${fieldText('td', 'TD & TTV Utama')}
          </div>
          ${fieldText('neuroOnset', 'Onset & Kronologi Defisit Neurologis', '', 2)}
          <div class="coass-grid-3">
            <div class="coass-field"><label>GCS E (1–4)</label><input type="number" min="1" max="4" class="coass-input" data-sg-inp="gcsE" value="${esc(f.gcsE)}"></div>
            <div class="coass-field"><label>GCS V (1–5)</label><input type="number" min="1" max="5" class="coass-input" data-sg-inp="gcsV" value="${esc(f.gcsV)}"></div>
            <div class="coass-field"><label>GCS M (1–6)</label><input type="number" min="1" max="6" class="coass-input" data-sg-inp="gcsM" value="${esc(f.gcsM)}"></div>
            ${fieldText('menKaku', 'Kaku Kuduk')}
            ${fieldText('menKernig', 'Kernig (Ka/Ki)')}
            ${fieldText('menLasegue', 'Lasègue (Ka/Ki)')}
          </div>
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Nervus Kranialis I–XII, Motorik 5/5 &amp; Refleks</div>
          <div class="coass-grid-2">
            ${fieldText('cn1', 'N. I (Olfaktorius)')}
            ${fieldText('cn2', 'N. II (Optikus & Pupil)')}
            ${fieldText('cn346', 'N. III, IV, VI (Okulomotor)')}
            ${fieldText('cn5', 'N. V (Trigeminus)')}
            ${fieldText('cn7', 'N. VII (Fasialis — Sentral vs Perifer)')}
            ${fieldText('cn8', 'N. VIII (Vestibulokoklear)')}
            ${fieldText('cn910', 'N. IX & X (Glosofaringeus/Vagus)')}
            ${fieldText('cn11', 'N. XI (Aksesorius)')}
            ${fieldText('cn12', 'N. XII (Hipoglosus)')}
            ${fieldText('neuroSens', 'Sensorik')}
          </div>
          <div class="coass-grid-2">
            ${fieldText('motAtasKa', 'Motorik Ekstremitas Atas KANAN')}
            ${fieldText('motAtasKi', 'Motorik Ekstremitas Atas KIRI')}
            ${fieldText('motBawahKa', 'Motorik Ekstremitas Bawah KANAN')}
            ${fieldText('motBawahKi', 'Motorik Ekstremitas Bawah KIRI')}
            ${fieldText('refBpr', 'Refleks BPR (Ka/Ki)')}
            ${fieldText('refKpr', 'Refleks KPR (Ka/Ki)')}
            ${fieldText('patBabinski', 'Babinski (Ka/Ki)')}
            ${fieldText('patHoffmann', 'Hoffmann–Tromner (Ka/Ki)')}
          </div>
        </div>

        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Lokalisasi Lesi (Diagnosis 4-Pilar Neurologi) &amp; Plan</div>
          <div class="coass-grid-2">
            ${fieldText('neuroDxKlinis', '1. Diagnosis Klinis', 'Hemiparesis dekstra + Paresis N. VII sentral')}
            ${fieldText('neuroDxTopis', '2. Diagnosis Topis (Lokalisasi Lesi)', 'Kapsula interna sinistra / Teritori ACM kiri')}
            ${fieldText('neuroDxEtio', '3. Diagnosis Etiologis', 'Stroke iskemik / perdarahan / infeksi')}
            ${fieldText('neuroDxPatologis', '4. Diagnosis Patologis', 'Infark serebri / Perdarahan intraserebral')}
          </div>
          ${fieldText('penunjang', 'CT Kepala / MRI / Lab')}
          <div class="coass-grid-2">
            ${fieldText('planTx', 'Plan Terapi (Tx)', '', 2)}
            ${fieldText('planMx', 'Plan Monitoring & Rehabilitasi (Mx/Ex)', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'kulit') {
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Anamnesis Dermatologis</div>
          <div class="coass-grid-2">
            ${fieldText('chiefComplaint', 'Keluhan Utama', 'Bercak merah gatal di lipat siku sejak 2 minggu')}
            ${fieldText('s7Onset', 'Kronologi & Penyebaran Lesi')}
            ${fieldText('rpoAlergi', 'Riwayat Obat Topikal/Sistemik & Alergi')}
            ${fieldText('rpd', 'Riwayat Atopi / Kontak Serumah')}
          </div>
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Builder Status Dermatologikus (Klik Chip Efloresensi)</div>
          <div class="coass-grid-2">
            ${fieldText('dermRegio', 'Regio Anatomi')}
            ${fieldText('dermWarna', 'Warna Lesi', 'eritematosa / hiperpigmentasi / hipopigmentasi')}
            ${fieldText('dermUkuran', 'Ukuran Lesi', 'miliar / lentikular / numular / plakat')}
            ${fieldText('dermBatas', 'Batas Lesi', 'sirkumskripta (tegas) / difus (tidak tegas)')}
          </div>
          ${renderChips('dermDist', DERM_DIST, 'Distribusi')}
          ${renderChips('dermPrimer', DERM_PRIMER, 'Efloresensi Primer')}
          ${renderChips('dermSekunder', DERM_SEKUNDER, 'Efloresensi Sekunder')}
          ${renderChips('dermConf', DERM_CONF, 'Konfigurasi / Susunan')}
          <div class="coass-sg-auto-box" style="margin-top:8px">
            <b>Kalimat Status Dermatologikus Otomatis:</b>
            <div style="margin-top:3px">${esc(buildDermSentence(f))}</div>
          </div>
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Penunjang Kulit, Diagnosis &amp; Resep Topikal/Sistemik</div>
          <div class="coass-grid-2">
            ${fieldText('dermLab', 'Penunjang (KOH / Gram / Wood\'s Lamp / Tzanck)')}
            ${fieldText('dxKerja', 'Diagnosis Kerja')}
            ${fieldText('ddx', 'Diagnosis Banding (DDx)')}
            ${fieldText('planTx', 'Terapi Sistemik')}
            ${fieldText('dermTopikal', 'Terapi Topikal (Vehikulum + Cara Oles)', '', 2)}
            ${fieldText('planEx', 'Edukasi Perawatan Kulit (Ex)', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'psikiatri') {
      return `
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>1</span> Anamnesis Psikiatri</div>
        <div class="coass-grid-2">
          ${fieldText('psiSumber', 'Sumber Anamnesis')}
          ${fieldText('chiefComplaint', 'Keluhan Utama')}
        </div>
        ${fieldText('psiRps', 'Riwayat Gangguan Sekarang (Onset, Stresor, Gejala)', '', 2)}
        ${fieldText('psiPremorbid', 'Riwayat Gangguan Dahulu, NAPZA & Premorbid')}
      </div>
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>2</span> Pemeriksaan Status Mental 12 Poin</div>
        <div class="coass-grid-2">
          ${fieldText('mse1Penampilan', '1. Penampilan & Sikap')}
          ${fieldText('mse2Psikomotor', '2. Perilaku & Psikomotor')}
          ${fieldText('mse3Bicara', '3. Pembicaraan')}
          ${fieldText('mse4MoodAfek', '4. Mood & Afek')}
          ${fieldText('mse5BentukPikir', '5. Bentuk Pikiran')}
          ${fieldText('mse6ArusPikir', '6. Arus Pikiran')}
          ${fieldText('mse7IsiPikir', '7. Isi Pikiran (Waham / Ide Bunuh Diri)')}
          ${fieldText('mse8Persepsi', '8. Persepsi (Halusinasi / Ilusi)')}
          ${fieldText('mse9Kognisi', '9. Sensorium & Kognisi')}
          ${fieldText('mse10Impuls', '10. Pengendalian Impuls')}
          ${fieldText('mse11DayaNilai', '11. Daya Nilai (Judgment)')}
          ${fieldText('mse12Tilikan', '12. Tilikan (Derajat 1–6) & Kepercayaan')}
        </div>
      </div>
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>3</span> Diagnosis Multiaksial (Aksis I–V) &amp; Plan</div>
        <div class="coass-grid-2">
          ${fieldText('aksis1', 'Aksis I (Gangguan Klinis & Kode F)')}
          ${fieldText('aksis2', 'Aksis II (Kepribadian / Retardasi Mental)')}
          ${fieldText('aksis3', 'Aksis III (Kondisi Medik Umum)')}
          ${fieldText('aksis4', 'Aksis IV (Stresor Psikososial)')}
        </div>
        ${fieldText('aksis5', 'Aksis V (GAF Saat Ini & Tertinggi 1 Tahun)')}
        <div class="coass-grid-2">
          ${fieldText('planTx', 'Psikofarmaka', '', 2)}
          ${fieldText('planEx', 'Psikoterapi & Psikoedukasi Keluarga', '', 2)}
        </div>
      </div>`;
    }

    if (tpl === 'mata') {
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Anamnesis Oftalmologi</div>
          <div class="coass-grid-2">
            ${fieldText('chiefComplaint', 'Keluhan Utama', 'Mata merah / buram / nyeri / silau')}
            ${fieldText('rpd', 'RPD (Kacamata, DM, HT, Operasi Mata)')}
          </div>
          ${fieldText('s7Onset', 'Riwayat Penyakit Sekarang (Onset, Halo, Sekret, Trauma)', '', 2)}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Status Oftalmologis (OD / OS)</div>
          <div class="coass-grid-2">
            ${fieldText('mataVisusOd', 'Visus OD (Kanan · + Pinhole/Koreksi)')}
            ${fieldText('mataVisusOs', 'Visus OS (Kiri · + Pinhole/Koreksi)')}
            ${fieldText('mataTio', 'Tekanan Intraokular (TIO OD / OS)')}
            ${fieldText('mataGerak', 'Kedudukan & Gerak Bola Mata')}
          </div>
          ${fieldText('mataPalpebra', 'Palpebra & Aparat Lakrimal')}
          ${fieldText('mataKonjungtiva', 'Konjungtiva (Injeksi Konjungtiva vs Siliar)')}
          ${fieldText('mataKorneaCoa', 'Kornea & Bilik Mata Depan (COA)')}
          ${fieldText('mataPupilLensa', 'Iris, Pupil (RCL/RAPD) & Lensa')}
          ${fieldText('mataFundus', 'Segmen Posterior / Funduskopi (Papil, CDR, Makula)', '', 2)}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Diagnosis &amp; Plan Oftalmologi</div>
          <div class="coass-grid-2">
            ${fieldText('dxKerja', 'Diagnosis Kerja')}
            ${fieldText('ddx', 'Diagnosis Banding (DDx)')}
            ${fieldText('planTx', 'Terapi Tetes / Sistemik / Rujukan', '', 2)}
            ${fieldText('planEx', 'Edukasi & Red Flags Mata', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'tht') {
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Anamnesis THT-KL</div>
          <div class="coass-grid-2">
            ${fieldText('chiefComplaint', 'Keluhan Utama', 'Nyeri telinga / otore / hidung tersumbat / nyeri telan')}
            ${fieldText('rpd', 'Riwayat Alergi / ISPA / Operasi THT')}
          </div>
          ${fieldText('s7Onset', 'Riwayat Penyakit Sekarang', '', 2)}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Status Lokalis THT-KL (Otoskopi, Rinoskopi, Orofaring)</div>
          ${fieldText('thtTelingaAd', 'Telinga Kanan (AD · Aurikula, CAE, Membran Timpani)')}
          ${fieldText('thtTelingaAs', 'Telinga Kiri (AS · Aurikula, CAE, Membran Timpani)')}
          ${fieldText('thtGarputala', 'Tes Garputala 512 Hz (Rinne / Weber / Schwabach)')}
          ${fieldText('thtHidung', 'Hidung (Rinoskopi Anterior / Posterior, Septum, Konka, Sekret)')}
          ${fieldText('thtTenggorok', 'Orofaring, Tonsil (T0–T4), Kripta, Detritus & Laring', '', 2)}
          ${fieldText('thtLeher', 'Leher & KGB Regional')}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Penunjang, Diagnosis &amp; Plan THT-KL</div>
          ${fieldText('penunjang', 'Penunjang (Audiometri / Timpanometri / Foto Sinus)')}
          <div class="coass-grid-2">
            ${fieldText('dxKerja', 'Diagnosis Kerja')}
            ${fieldText('ddx', 'Diagnosis Banding (DDx)')}
            ${fieldText('planTx', 'Plan Terapi (Tx)', '', 2)}
            ${fieldText('planEx', 'Edukasi (Ex)', '', 2)}
          </div>
        </div>`;
    }

    if (tpl === 'igd_anestesi') {
      return `
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>1</span> Primary Survey IGD (A–B–C–D–E)</div>
          ${fieldText('igdAirway', 'A · Airway & Proteksi C-Spine')}
          ${fieldText('igdBreathing', 'B · Breathing & Oksigenasi')}
          ${fieldText('igdCirculation', 'C · Circulation, Nadi, TD, CRT & Perdarahan')}
          ${fieldText('igdDisability', 'D · Disability (GCS, Pupil, GDS, Lateralisasi)')}
          ${fieldText('igdExposure', 'E · Exposure, Jejas & Suhu')}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>2</span> Secondary Survey (AMPLE) &amp; Evaluasi Pra-Anestesi</div>
          ${fieldText('chiefComplaint', 'Keluhan Utama / Mekanisme Kejadian')}
          ${fieldText('igdAmple', 'AMPLE (Allergy, Medication, Past Illness, Last Meal/Puasa, Event)', '', 2)}
          <div class="coass-grid-3">
            ${fieldText('td', 'TD')}
            ${fieldText('nadi', 'Nadi')}
            ${fieldText('spo2', 'SpO₂')}
          </div>
          <div class="coass-grid-2">
            ${fieldText('anesAsa', 'Klasifikasi Fisik ASA (I–V + E)')}
            ${fieldText('anesMallampati', 'Evaluasi Jalan Napas (Mallampati / LEMON)')}
          </div>
          ${fieldText('anesPlan', 'Rencana Teknik Anestesi & Monitoring ASA', '', 2)}
        </div>
        <div class="coass-dx-step">
          <div class="coass-dx-step-title"><span>3</span> Penunjang CITO, Diagnosis &amp; Resusitasi</div>
          ${fieldText('penunjang', 'Penunjang CITO (Lab, AGD, EKG, FAST, CT/Rontgen)', '', 2)}
          ${fieldText('dxKerja', 'Diagnosis Kerja IGD')}
          <div class="coass-grid-2">
            ${fieldText('planTx', 'Tindakan Resusitasi & Terapi (Tx)', '', 2)}
            ${fieldText('planMx', 'Monitoring & Disposisi (ICU / OK / Bangsal)', '', 2)}
          </div>
        </div>`;
    }

    // forensik
    return `
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>1</span> Pro Justitia &amp; Dasar Permintaan Visum (VeR)</div>
        ${fieldText('verDasar', 'Dasar Surat Permintaan Visum (SPV · Tanpa Nama/NIK Asli)')}
        <div class="coass-grid-2">
          ${fieldText('verJenis', 'Jenis Pemeriksaan (Korban Hidup / Jenazah)')}
          ${fieldText('verKondisi', 'Keadaan Umum & Kondisi Pakaian Korban')}
        </div>
      </div>
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>2</span> Pemberitaan — Deskripsi Luka Baku Forensik</div>
        ${fieldText('verLuka1', 'Luka Utama (Regio, Koordinat, Jenis, Ukuran P×L×D, Tepi, Sudut, Jembatan Jaringan, Dasar)', '', 4)}
        ${fieldText('verLuka2', 'Luka Tambahan / Temuan Kekerasan Lainnya', '', 2)}
        ${fieldText('penunjang', 'Tindakan Medis / Penunjang Forensik', '', 2)}
      </div>
      <div class="coass-dx-step">
        <div class="coass-dx-step-title"><span>3</span> Kesimpulan Mediko-Legal &amp; Kualifikasi Luka (KUHP)</div>
        ${fieldText('verKesimpulan', 'Kesimpulan Visum et Repertum (Kekerasan Tumpul/Tajam + Kualifikasi KUHP 351/352/90)', '', 3)}
        <div class="coass-grid-2">
          ${fieldText('dxKerja', 'Diagnosis Klinis Luka')}
          ${fieldText('planTx', 'Penatalaksanaan Medis Luka')}
        </div>
      </div>`;
  }

  function patchStatusLiveDom(card) {
    if (!card || typeof card.querySelector !== 'function') return false;
    const f = ui.form;
    const piiWarn = detectPiiInForm(f);
    const plainTxt = buildPlainText(ui.tpl, f, lastCtx);

    const piiSlot = card.querySelector('[data-sg-pii-slot]');
    if (piiSlot) piiSlot.innerHTML = piiWarn ? `<div class="coass-alert-red" style="margin-bottom:10px">${esc(piiWarn)}</div>` : '';

    const pre = card.querySelector('[data-sg-preview]');
    if (pre) pre.textContent = plainTxt;

    const stTitle = card.querySelector('[data-sg-sticky-title]');
    if (stTitle) stTitle.textContent = f.initial || 'Pasien';

    const stSub = card.querySelector('[data-sg-sticky-sub]');
    if (stSub) stSub.textContent = piiWarn ? 'Hapus identitas pasien!' : `${ui.copies} rangkap siap ekspor`;

    if (typeof card.querySelectorAll === 'function') {
      card.querySelectorAll('[data-sg-export-btn]').forEach(btn => {
        btn.disabled = Boolean(piiWarn);
      });
    }
    return true;
  }

  function renderView(ctx = {}) {
    lastCtx = ctx || {};
    const f = ui.form;
    const piiWarn = detectPiiInForm(f);
    const plainTxt = buildPlainText(ui.tpl, f, ctx);
    const drafts = readDrafts();

    return `<div class="coass-card" data-sg-card>
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-status-chart', 26, 'coass-ico coass-ico-lg')} Generator Status Pasien &amp; Status Ujian per Stase</h3>
          <small>Format resmi ${TEMPLATES.length} stase (IPD/Bedah, Anak, Obgyn, Neuro, Kulit, Psikiatri, Mata, THT-KL, IGD/Anestesi, Forensik VeR) · Zero-Patient-ID · Siap cetak 2 rangkap &amp; unduh Word (.doc).</small>
        </div>
        <div class="coass-row-actions">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-toggle-drafts">Draf (${drafts.length})</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-fill-sample">Isi Contoh Ujian</button>
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-reset">Reset</button>
        </div>
      </div>

      <div class="coass-sg-priv-bar">
        ${duo('shield-safe', 16)} <span><b>Zero-Patient-ID Aktif:</b> Gunakan inisial 1 huruf + Bed/Kode Kasus saja (mis. <code>Tn. A</code>, <code>Bed 4</code>). Jangan tulis Nama Lengkap, No. RM, atau NIK.</span>
      </div>
      <div data-sg-pii-slot>${piiWarn ? `<div class="coass-alert-red" style="margin-bottom:10px">${esc(piiWarn)}</div>` : ''}</div>

      <div class="coass-subnav" role="tablist" aria-label="Pilih Template Stase">
        ${TEMPLATES.map(t => `<button type="button" class="coass-pill-btn ${ui.tpl === t.id ? 'active' : ''}" data-coass-act="sg-tpl" data-tpl="${t.id}">
          ${duo(t.icon, 14, 'coass-ico coass-ico-sm')} ${esc(t.label)}
        </button>`).join('')}
      </div>

      ${ui.showDrafts ? `<div class="coass-list-item" style="margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap">
          <b>Draf Status Ujian Tersinkron HP ↔ Laptop (${drafts.length})</b>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-sync-now">↻ Sync</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-toggle-drafts">Tutup</button>
          </div>
        </div>
        ${drafts.length ? drafts.map(d => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)">
          <span style="font-size:12.5px"><b>${esc(d.title)}</b>${ui.activeDraftId === d.id ? ' <span class="coass-badge coass-badge-green">Aktif</span>' : ''} · <small style="color:var(--muted)">${esc(d.savedAt)}</small></span>
          <div class="coass-row-actions">
            <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="sg-load-draft" data-id="${esc(d.id)}">Muat</button>
            <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="sg-del-draft" data-id="${esc(d.id)}">Hapus</button>
          </div>
        </div>`).join('') : '<div style="font-size:12px;color:var(--muted)">Belum ada draf tersimpan. Catat di HP saat jaga lalu klik "Simpan &amp; Sync Draf" agar otomatis muncul di Laptop saat malam ujian!</div>'}
      </div>` : ''}

      <div class="coass-dx-grid">
        <div class="coass-dx-form">
          <div class="coass-dx-step">
            <div class="coass-dx-step-title"><span>0</span> Identitas Anonim &amp; Kop Status Ujian</div>
            <div class="coass-grid-3">
              ${fieldText('initial', 'Inisial Pasien (1 huruf)', 'Tn. A / Ny. S / An. R')}
              ${fieldText('age', 'Usia', '45 tahun / 2 th 4 bln')}
              <div class="coass-field"><label>Jenis Kelamin</label>
                <select class="coass-select" data-sg-inp="sex">
                  <option value="Laki-laki" ${f.sex === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
                  <option value="Perempuan" ${f.sex === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
                </select>
              </div>
              ${fieldText('caseCode', 'Kode Kasus / Bed', 'Bed 4 / Kasus Ujian 1')}
              <div class="coass-field"><label>Tanggal Periksa</label><input type="date" class="coass-input" data-sg-inp="examDate" value="${esc(f.examDate)}"></div>
              ${fieldText('dpjp', 'DPJP / Penguji (opsional)', 'dr. ..., Sp.PD')}
            </div>
          </div>

          ${renderTemplateFields()}
        </div>

        <aside class="coass-dx-out">
          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Ekspor &amp; Cetak Status Ujian</b>
              <div class="coass-row-actions">
                <button type="button" class="coass-pill-btn ${ui.copies === 1 ? 'active' : ''}" data-coass-act="sg-copies" data-val="1">1 Rangkap</button>
                <button type="button" class="coass-pill-btn ${ui.copies === 2 ? 'active' : ''}" data-coass-act="sg-copies" data-val="2">2 Rangkap</button>
              </div>
            </div>
            <div class="coass-sg-export-actions">
              <button type="button" class="coass-btn" data-sg-export-btn data-coass-act="sg-print" ${piiWarn ? 'disabled' : ''}>Cetak / Simpan PDF (${ui.copies} Rangkap)</button>
              <button type="button" class="coass-btn coass-btn-blue" data-sg-export-btn data-coass-act="sg-word" ${piiWarn ? 'disabled' : ''}>Unduh Word (.doc)</button>
              <button type="button" class="coass-btn coass-btn-wa" data-sg-export-btn data-coass-act="sg-copy" ${piiWarn ? 'disabled' : ''}>Salin Teks Resmi</button>
              <button type="button" class="coass-btn coass-btn-ghost" data-sg-export-btn data-coass-act="sg-save-draft" ${piiWarn ? 'disabled' : ''}>Simpan &amp; Sync Draf (HP ↔ Laptop)</button>
            </div>
          </div>

          <div class="coass-dx-report-box">
            <div class="coass-dx-report-head">
              <b>Pratinjau Status Resmi</b>
              <span class="coass-badge coass-badge-green">Siap Cetak</span>
            </div>
            <pre class="coass-dx-pre coass-sg-pre" data-sg-preview>${esc(plainTxt)}</pre>
          </div>
        </aside>
      </div>

      <div class="coass-sticky-bar" role="region" aria-label="Aksi cepat status ujian">
        <div class="coass-sticky-meta">
          <b data-sg-sticky-title>${esc(f.initial || 'Pasien')}</b>
          <small data-sg-sticky-sub>${piiWarn ? 'Hapus identitas pasien!' : `${ui.copies} rangkap siap ekspor`}</small>
        </div>
        <div class="coass-sticky-btns">
          <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-sg-export-btn data-coass-act="sg-save-draft" ${piiWarn ? 'disabled' : ''}>Sync Draf</button>
          <button type="button" class="coass-btn coass-btn-wa coass-btn-sm" data-sg-export-btn data-coass-act="sg-copy" ${piiWarn ? 'disabled' : ''}>Salin</button>
          <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-sg-export-btn data-coass-act="sg-word" ${piiWarn ? 'disabled' : ''}>Word</button>
          <button type="button" class="coass-btn coass-btn-sm" data-sg-export-btn data-coass-act="sg-print" ${piiWarn ? 'disabled' : ''}>PDF (${ui.copies}×)</button>
        </div>
      </div>
    </div>`;
  }

  /* ── EVENT DELEGATION ───────────────────────────────────────────────── */

  function handleAction(act, btn, rerender, ctx = {}) {
    if (act === 'sg-tpl') {
      ui.tpl = btn.dataset.tpl || 'ipd_bedah';
      rerender();
      return true;
    }
    if (act === 'sg-copies') {
      ui.copies = Number(btn.dataset.val) === 1 ? 1 : 2;
      rerender();
      return true;
    }
    if (act === 'sg-toggle-chip') {
      const k = btn.dataset.key;
      const v = btn.dataset.val;
      if (k && v) {
        const cur = Array.isArray(ui.form[k]) ? [...ui.form[k]] : [];
        const idx = cur.indexOf(v);
        if (idx >= 0) cur.splice(idx, 1); else cur.push(v);
        ui.form[k] = cur;
        rerender();
      }
      return true;
    }
    if (act === 'sg-fill-sample') {
      applySamplePreset(ui.tpl);
      window.showToast?.('Contoh kasus ujian diisi! Edit sesuai pasienmu.');
      rerender();
      return true;
    }
    if (act === 'sg-reset') {
      ui.form = createEmptyForm();
      ui.activeDraftId = null;
      window.showToast?.('Form status direset.');
      rerender();
      return true;
    }
    if (act === 'sg-sync-now') {
      window.CLINED_ONLINE_SYNC?.sync?.({ force: true });
      window.showToast?.('Menyinkronkan draf status antar perangkat…');
      return true;
    }
    if (act === 'sg-copy') {
      if (detectPiiInForm(ui.form)) { window.showToast?.('Hapus identitas pasien terlebih dahulu!'); return true; }
      navigator.clipboard?.writeText(buildPlainText(ui.tpl, ui.form, ctx)).catch(() => {});
      window.showToast?.('Status resmi disalin ke clipboard!');
      return true;
    }
    if (act === 'sg-word') {
      if (detectPiiInForm(ui.form)) { window.showToast?.('Hapus identitas pasien terlebih dahulu!'); return true; }
      downloadWordDoc(ui.tpl, ui.form, ctx, ui.copies);
      return true;
    }
    if (act === 'sg-print') {
      if (detectPiiInForm(ui.form)) { window.showToast?.('Hapus identitas pasien terlebih dahulu!'); return true; }
      printStatusPdf(ui.tpl, ui.form, ctx, ui.copies);
      return true;
    }
    if (act === 'sg-save-draft') {
      if (detectPiiInForm(ui.form)) { window.showToast?.('Hapus identitas pasien sebelum menyimpan draf!'); return true; }
      const rawList = readRawDrafts();
      const tplObj = TEMPLATES.find(t => t.id === ui.tpl);
      const now = Date.now();
      const id = ui.activeDraftId || ('sg_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6));
      ui.activeDraftId = id;
      const rec = {
        id,
        tpl: ui.tpl,
        title: `${tplObj ? tplObj.short : ui.tpl} · ${ui.form.initial || 'Pasien'} (${(ui.form.dxKerja || ui.form.chiefComplaint || 'Draf').slice(0, 32)})`,
        savedAt: new Date(now).toLocaleString('id-ID'),
        updatedAt: now,
        deleted: false,
        form: JSON.parse(JSON.stringify(ui.form))
      };
      const filtered = rawList.filter(d => d && d.id !== id);
      filtered.unshift(rec);
      writeRawDrafts(filtered);
      window.showToast?.('Draf disimpan & disinkronkan ke akun (HP ↔ Laptop)!');
      rerender();
      return true;
    }
    if (act === 'sg-toggle-drafts') {
      ui.showDrafts = !ui.showDrafts;
      rerender();
      return true;
    }
    if (act === 'sg-load-draft') {
      const found = readDrafts().find(d => d.id === btn.dataset.id);
      if (found) {
        ui.tpl = found.tpl || 'ipd_bedah';
        ui.activeDraftId = found.id;
        ui.form = Object.assign(createEmptyForm(), found.form || {});
        ui.showDrafts = false;
        window.showToast?.('Draf status dimuat!');
        rerender();
      }
      return true;
    }
    if (act === 'sg-del-draft') {
      const id = btn.dataset.id;
      const now = Date.now();
      const next = readRawDrafts().filter(d => d && d.id !== id);
      next.unshift({ id, deleted: true, updatedAt: now });
      if (ui.activeDraftId === id) ui.activeDraftId = null;
      writeRawDrafts(next);
      window.showToast?.('Draf dihapus & disinkronkan.');
      rerender();
      return true;
    }
    return false;
  }

  function handleInput(el, rerender) {
    if (!el || !el.dataset || !el.dataset.sgInp) return false;
    const key = el.dataset.sgInp;
    ui.form[key] = el.value;
    const card = typeof el.closest === 'function' ? el.closest('[data-sg-card]') : null;
    const needsStructuralRerender = key === 'subStase' || key === 'obHpht' || key === 'obTfu' || key === 'obStation' || key.startsWith('bishop') || key === 'bb' || key === 'tb';
    if (!needsStructuralRerender && card && patchStatusLiveDom(card)) return true;
    const pos = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    rerender();
    const nextEl = document.querySelector(`[data-sg-inp="${key}"]`);
    if (nextEl && /^(INPUT|TEXTAREA)$/i.test(nextEl.tagName)) {
      nextEl.focus();
      try { if (pos !== null && nextEl.type !== 'number' && nextEl.type !== 'date') nextEl.setSelectionRange(pos, pos); } catch {}
    }
    return true;
  }

  window.CLINED_COASS_STATUS_GEN = {
    TEMPLATES,
    calcBmi,
    calcObgynMetrics,
    buildDermSentence,
    detectPiiInForm,
    buildStatusSections,
    buildPlainText,
    buildPrintableHtml,
    renderView,
    handleAction,
    handleInput
  };
})();
