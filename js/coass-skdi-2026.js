/* CLINED Goes to Co-Ass · Official Standar Kompetensi Dokter (SKD / SKDI 2026)
   Sumber Resmi: Keputusan Ketua Konsil Kesehatan Indonesia
   Nomor HK.01.02/KKI/2183/2026 tentang Standar Kompetensi Dokter (16 Juli 2026).
   Tabel 4 (Spektrum Penyakit: Tuntas & Tatalaksana Awal dan Rujuk),
   Tabel 6 (Daftar Keterampilan Klinis), dan Tabel 7 (Spektrum Prosedur Klinis + ICD-10),
   dipetakan sesuai 19 Stase Kurikulum Profesi Dokter (48 SKS). */
(() => {
  'use strict';

  const META = {
    regulation: 'Keputusan Ketua KKI No. HK.01.02/KKI/2183/2026',
    title: 'Standar Kompetensi Dokter Indonesia (SKD / SKDI 2026)',
    date: '16 Juli 2026',
    totalSks: 48,
    areas: [
      'Area 1: Keselamatan Pasien',
      'Area 2: Penatalaksanaan Klinis',
      'Area 3: Keterampilan Klinis dan Prosedur Klinis',
      'Area 4: Promotif dan Preventif',
      'Area 5: Profesionalisme'
    ]
  };

  const STASE_LIST = [
    {
      no: 1,
      sks: 3,
      dept: 'Kepaniteraan Umum Dasar',
      label: 'Kepaniteraan Umum Dasar (3 SKS)',
      systems: 'Pembekalan Klinik Dasar, 6 Sasaran Keselamatan Pasien, PPI, Rekam Medis SOAP, Komunikasi Efektif & BHD Dasar',
      diseasesTuntas: [
        'Penerapan 6 Sasaran Keselamatan Pasien (Identifikasi, Komunikasi SBAR, Obat High-Alert, Tepat Prosedur, Pencegahan Infeksi, Risiko Jatuh)',
        'Anamnesis Terstruktur (Sacred Seven & Fundamental Four) & Pemeriksaan Fisik Head-to-Toe',
        'Pencatatan Rekam Medis SOAP, Informed Consent & Kerahasiaan Medis',
        'Pencegahan & Pengendalian Infeksi (5 Moments Hand Hygiene WHO, Etika Batuk, APD & Pengelolaan Limbah Tajam)',
        'Penulisan Resep Rasional (Inscriptio, Prescriptio, Signatura, Pro) & Kalkulasi Dosis Dasar'
      ],
      diseasesRujuk: [
        'Pengenalan Tanda Kegawatan Dini (Early Warning Score / NEWS2 & Aktivasi Code Blue)',
        'Penanganan Kejadian Tidak Diharapkan (KTD), Kejadian Nyaris Cedera (KNC) & Pelaporan Insiden Keselamatan Pasien',
        'Komunikasi Penyampaian Berita Buruk (Protokol SPIKES) di bawah Supervisi DPJP'
      ],
      procedures: [
        { code: 'SKILL-KUD-PPI', name: '6 Langkah Cuci Tangan (5 Moments WHO), Pemakaian APD & Dekontaminasi Instrumen', icd10: 'Z29.9', target: 5 },
        { code: 'SKILL-KUD-TTV', name: 'Pengukuran Tanda Vital Lengkap (TD, Nadi, RR, Suhu, SpO2, Nyeri) & EWS/NEWS2', icd10: 'Z00.0', target: 5 },
        { code: 'SKILL-KUD-SOAP', name: 'Dokumentasi Rekam Medis SOAP, Informed Consent & Handover SBAR', icd10: 'Z02.9', target: 5 },
        { code: 'SKILL-KUD-RESEP', name: 'Penulisan Resep Rasional & Edukasi Penggunaan Obat Aman', icd10: 'Z76.0', target: 3 }
      ]
    },
    {
      no: 2,
      sks: 4,
      dept: 'Ilmu Penyakit Dalam',
      label: 'Ilmu Penyakit Dalam (4 SKS)',
      systems: 'Respirasi, Kardiovaskuler, GI-Hepatobilier-Pankreas, Ginjal & Saluran Kemih, Endokrin-Metabolik-Nutrisi, Hemato-Imunologi',
      diseasesTuntas: [
        // Sistem Respirasi (Tabel 4.7a)
        'Flu musiman (seasonal flu)', 'Asma bronkial', 'Bronkitis akut',
        'TB paru tanpa komplikasi', 'TB Laten (Latent Tuberculosis Infection)',
        'Rujuk balik MDR TB', 'Covid-19',
        // Sistem Kardiovaskuler (Tabel 4.8a)
        'Palpitasi ringan', 'Sinkop simple vasovagal', 'Hipotensi ortostatik',
        'Hipertensi derajat 1 tanpa komplikasi', 'Hipertensi derajat 2 stabil',
        'Sinus takikardi', 'Sinus bradikardi', 'Superficial thrombophlebitis ringan',
        // Sistem GI, Hepatobilier, Pankreas (Tabel 4.9a)
        'Gastritis', 'Gastroenteritis (termasuk kolera, giardiasis)', 'Refluks gastroesofagus (GERD)',
        'Demam tifoid', 'Intoleransi makanan', 'Alergi makanan', 'Keracunan makanan',
        'Penyakit cacingan (Askariasis, Strongiloidiasis, Skistosomiasis, Taeniasis, Trichuriasis, Oxyuriasis)',
        'Hepatitis A', 'Rujuk Balik Hepatitis C', 'Disentri basiler & amuba',
        // Sistem Ginjal & Saluran Kemih (Tabel 4.10a)
        'Sistitis', 'Infeksi saluran kemih (ISK)', 'Pielonefritis tanpa komplikasi',
        // Sistem Endokrin, Metabolik & Nutrisi (Tabel 4.12a)
        'Diabetes melitus tipe 1 tanpa komplikasi', 'Diabetes mellitus tipe 2', 'Hipoglikemia ringan',
        'Rujuk balik Hipertiroid', 'Rujuk balik Goiter', 'Defisiensi vitamin & mineral',
        'Obesitas', 'Dislipidemia', 'Hiperurisemia', 'Sindroma metabolik', 'Malnutrisi energi-protein',
        // Sistem Hemato & Imunologi (Tabel 4.13a)
        'Anemia defisiensi vitamin/mineral (Besi, B12)', 'Demam dengue & DHF',
        'Malaria tanpa komplikasi', 'Leptospirosis tanpa komplikasi',
        'Lupus eritematosus sistemik ringan & remisi (rujuk balik)', 'Reaksi anafilaktik', 'Limfadenitis',
        // Reumatologi (Tabel 4.14a)
        'Artritis Gout', 'Artritis Reumatoid rujuk balik', 'Osteoarthritis grade 1 dan 2'
      ],
      diseasesRujuk: [
        // Respirasi (Tabel 4.7b)
        'Status asmatikus', 'Bronkitis kronis', 'Community-Acquired Pneumonia (CAP)',
        'Hospital-Acquired Pneumonia (HAP)', 'Pneumonia aspirasi / virus / jamur / parasit',
        'Emboli paru', 'Efusi pleura masif', 'PPOK stabil & eksaserbasi', 'Edema paru', 'Gagal napas & ARDS',
        // Kardiovaskuler (Tabel 4.8b)
        'Syok (septik, kardiogenik, neurogenik)', 'Sindrom koroner akut (SKA)',
        'Gagal jantung akut & kronik', 'Bradikardi simtomatik', 'Takikardi',
        'Fibrilasi atrial & Atrial flutter', 'Fibrilasi ventrikular', 'Krisis hipertensi',
        'Radang dinding jantung', 'Obstructive Sleep Apnea', 'Kor pulmonale akut',
        // GI-Hepatobilier (Tabel 4.9b)
        'Demam tifoid dengan komplikasi', 'Perdarahan gastrointestinal', 'Kolesistitis', 'Pankreatitis',
        'Kolitis', 'Divertikulitis/Divertikulosis', 'Irritable Bowel Syndrome', 'Keracunan racun alam / insektisida / botulisme',
        // Ginjal (Tabel 4.10b)
        'Acute kidney injury (AKI)',
        // Endokrin (Tabel 4.12b)
        'Ketoasidosis diabetikum (KAD)', 'Hiperglikemia hiperosmolar non ketotik (HHS)',
        'Hipoglikemia berat', 'Tirotoksikosis', 'Cushing’s disease', 'Krisis adrenal',
        'Gangguan elektrolit karena metabolik', 'Ulkus gangrenosa',
        // Hemato-Imunologi & Reumatologi (Tabel 4.13b, 4.14b)
        'Leishmaniasis & tripanosomiasis', 'Keganasan / kanker', 'Leptospirosis dengan komplikasi',
        'Osteoarthritis grade 3 dan 4', 'Artritis septik', 'Artritis Psoriatik'
      ],
      procedures: [
        { code: 'SKILL-EKG', name: 'Perekaman & Interpretasi EKG 12 Sadapan', icd10: '89.52', target: 5 },
        { code: 'SKILL-FLEBOTOMI', name: 'Punksi Vena / Flebotomi & Finger Prick', icd10: '38.99', target: 5 },
        { code: 'SKILL-AGD', name: 'Punksi Arteri (AGD) & Interpretasi', icd10: 'R09.02, R06.02', target: 3 },
        { code: 'SKILL-INJEKSI', name: 'Injeksi (IM, IV, Subkutan, Intrakutan / Skin Test)', icd10: 'Z99.21', target: 5 },
        { code: 'SKILL-NEBUL', name: 'Terapi Inhalasi / Nebulisasi & Edukasi Berhenti Merokok', icd10: 'J45', target: 3 },
        { code: 'SKILL-TRANSFUSI', name: 'Penentuan Indikasi & Transfusi Darah Dewasa', icd10: 'Z51.3', target: 2 },
        { code: 'SKILL-ASITES', name: 'Pengambilan Cairan Asites (Parasentesis Darurat)', icd10: 'R18.8', target: 2 },
        { code: 'SKILL-SPUTUM-BTA', name: 'Persiapan & Interpretasi Sputum (Gram & Ziehl-Neelsen BTA)', icd10: 'A15', target: 3 },
        { code: 'SKILL-POCT-INSULIN', name: 'POCT Gula Darah & Pemberian Insulin DM Tanpa Komplikasi', icd10: 'E11', target: 5 },
        { code: 'SKILL-APUS-MALARIA', name: 'Sediaan Apus Darah Malaria & Filaria', icd10: 'B54, B74.9', target: 2 },
        { code: 'SKILL-HOLTER-ABPM', name: 'Pemasangan Holter Jantung & ABPM', icd10: 'I49.9', target: 1 },
        { code: 'SKILL-DIET-OBES', name: 'Konseling Diet Malnutrisi & Obesitas', icd10: 'E66, Z71.3', target: 3 }
      ]
    },
    {
      no: 3,
      sks: 2,
      dept: 'Ilmu Penyakit Saraf',
      label: 'Ilmu Penyakit Saraf (2 SKS)',
      systems: 'Sistem Saraf (Tabel 4.1 & Tabel 6.1 #1–69)',
      diseasesTuntas: [
        'Tension headache', 'Migren tanpa aura', 'Vertigo (Benign paroxysmal positional vertigo)',
        'Kejang demam sederhana', 'Carpal tunnel syndrome', 'Neuropati diabetes ringan',
        'Bell’s palsy', 'Insomnia primer', 'Tremor esensial'
      ],
      diseasesRujuk: [
        'Kejang demam komplikata', 'Kejang pada neonatus', 'Meningitis', 'Ensefalitis', 'Malaria serebral',
        'Neuritis vestibularis', 'AIDS dengan komplikasi', 'Myelitis', 'Poliomielitis',
        'Complete spinal transection', 'Neurogenic bladder', 'Acute medulla compression',
        'Radicular syndrome', 'Hernia nucleus pulposus (HNP)', 'Hematom epidural & subdural',
        'Trauma medula spinalis', 'Fraktur basis kranii', 'Rabies', 'Ensefalopati & Koma',
        'Cluster headache', 'TIA', 'Infark serebral', 'Hematom intraserebral', 'Perdarahan subarachnoid',
        'Ensefalopati hipertensi', 'Meniere’s disease', 'Parkinson', 'Epilepsi & Status epilepticus',
        'Nyeri neuropatik, jeratan, & simetris', 'Guillain Barre syndrome',
        'Miastenia gravis & Krisis miastenik', 'Amnesia pasca trauma', 'Gangguan pergerakan lainnya'
      ],
      procedures: [
        { code: 'SKILL-GCS-NEURO', name: 'Pemeriksaan GCS, Saraf Kranial I–XII & Kaku Kuduk', icd10: 'R40', target: 5 },
        { code: 'SKILL-MOTOR-SENSOR', name: 'Pemeriksaan Motorik, Sensorik & Koordinasi (Romberg, Gait)', icd10: 'R29', target: 5 },
        { code: 'SKILL-REFLEKS-NEURO', name: 'Refleks Fisiologis, Patologis (Babinski, Hoffman-Tromner) & Primitif', icd10: 'R29.2', target: 5 },
        { code: 'SKILL-PROVOKASI-NYERI', name: 'Tes Provokasi (Lasegue, Patrick/Kontra-Patrick, Chvostek)', icd10: 'M54', target: 3 },
        { code: 'SKILL-FUNGSI-LUHUR', name: 'Pemeriksaan Fungsi Luhur (Afasia, Apraksia, Agnosia, Memori)', icd10: 'R41', target: 3 }
      ]
    },
    {
      no: 4,
      sks: 2,
      dept: 'Ilmu Kedokteran Jiwa',
      label: 'Ilmu Kedokteran Jiwa (2 SKS)',
      systems: 'Psikiatri (Tabel 4.2 & Tabel 6.2 #1–28)',
      diseasesTuntas: [
        'Gangguan penyesuaian', 'Gangguan kecemasan ringan', 'Sleep disorder ringan',
        'Phobia spesifik', 'Gangguan depresi ringan-sedang', 'Ketergantungan nikotin', 'Insomnia'
      ],
      diseasesRujuk: [
        'Gangguan panik', 'Obsessive Compulsive Disorder (OCD) ringan & berat',
        'Post-traumatic Stress Disorder (PTSD)', 'Acute stress disorder',
        'Gangguan depresi berat & resisten pengobatan', 'Gangguan afektif bipolar',
        'Gangguan psikotik & Skizofrenia', 'Gangguan waham & Skizoafektif',
        'Alcohol withdrawal syndrome', 'Intoksikasi zat psikoaktif',
        'Demensia dengan gejala tambahan', 'Delirium', 'Ide/percobaan bunuh diri & Self-harm behavior',
        'Gangguan kecemasan kronik', 'Eating disorder (anorexia nervosa, bulimia)',
        'Gangguan somatisasi, disosiatif, & kepribadian', 'Disfungsi seksual & paraphilia',
        'Gangguan identitas gender', 'Adiksi game/internet', 'Child abuse / domestic violence'
      ],
      procedures: [
        { code: 'SKILL-STATUS-MENTAL', name: 'Anamnesis Psikiatri & Pemeriksaan Status Mental (Mood, Afek, Pikir, Tilikan)', icd10: 'Z00.4', target: 5 },
        { code: 'SKILL-MMSE', name: 'Mini Mental State Examination (MMSE) & Penilaian GAF', icd10: 'F03', target: 3 },
        { code: 'SKILL-DARURAT-PSIK', name: 'Identifikasi Kedaruratan Psikiatrik & Diagnosis Multiaksial', icd10: 'F99', target: 3 },
        { code: 'SKILL-PSIKOFARMAKA', name: 'Terapi Psikofarmaka Dasar & Indikasi Rujuk Psikiatri', icd10: 'F32, F41', target: 3 }
      ]
    },
    {
      no: 5,
      sks: 4,
      dept: 'Ilmu Kesehatan Anak',
      label: 'Ilmu Kesehatan Anak (4 SKS)',
      systems: 'Neonatologi, Resusitasi Anak, Infeksi & Tumbuh Kembang Anak (Tabel 4 catatan & Tabel 6.13)',
      diseasesTuntas: [
        'Kejang demam sederhana', 'Pertusis', 'Flu musiman & ISPA anak', 'Asma bronkial anak',
        'TB paru anak tanpa komplikasi', 'Infeksi pada umbilikus', 'Gastroenteritis akut anak',
        'Demam tifoid anak', 'Penyakit cacingan (Askariasis, Oxyuriasis, Trichuriasis)',
        'Morbili / campak tanpa komplikasi', 'Varisela', 'Hand, mouth and foot disease (HFMD)',
        'Napkin eczema', 'Demam dengue & DHF', 'Anemia defisiensi besi anak',
        'Malnutrisi energi-protein & Defisiensi vitamin/mineral'
      ],
      diseasesRujuk: [
        'Kejang demam komplikata', 'Kejang pada neonatus', 'Meningitis & Ensefalitis anak',
        'Poliomielitis', 'Sindroma Croup', 'Bronkiolitis', 'Bronkopneumonia & CAP anak',
        'Difteria', 'Gawat napas (respiratory distress)', 'Aspirasi benda asing',
        'Kelainan jantung kongenital & Blue Child', 'Intususepsi anak',
        'Stunting / perawakan pendek', 'Child abuse / domestic violence'
      ],
      procedures: [
        { code: 'SKILL-RESUS-NEO', name: 'Resusitasi Bayi Baru Lahir, VTP & Skor APGAR', icd10: 'P21.0, Z00.110', target: 3 },
        { code: 'SKILL-ANTROPOMETRI', name: 'Penilaian Pertumbuhan, Perkembangan & Antropometri / Biometri', icd10: 'Z00.110', target: 5 },
        { code: 'SKILL-IMUNISASI', name: 'Pemberian Imunisasi Dasar & Booster + Edukasi KIPI', icd10: 'Z23', target: 5 },
        { code: 'SKILL-IV-ANAK', name: 'Punksi Vena, Insersi Kanula Perifer & Infus Anak Syok', icd10: 'E86.0, R57.9', target: 3 },
        { code: 'SKILL-KEJANG-ANAK', name: 'Tatalaksana Kejang & Cairan Glukosa IV Anak', icd10: 'R56.9, E16.2', target: 3 },
        { code: 'SKILL-RUMPLE-LEED', name: 'Tes Rumple Leed', icd10: 'A91', target: 3 },
        { code: 'SKILL-NEONATUS-BBLR', name: 'Perawatan Neonatus Sehat, BBLR (KMC) & Infeksi BBL', icd10: 'Z00.110', target: 3 },
        { code: 'SKILL-INTUBASI-ANAK', name: 'Intubasi Anak, LMA Bayi & Tatalaksana Anak Tersedak', icd10: 'J96.00, P21.0', target: 2 },
        { code: 'SKILL-FRENOTOMI', name: 'Tongue Tie / Ankyloglossia (Frenotomi)', icd10: 'Q38.1', target: 1 },
        { code: 'SKILL-REFLEKS-BAYI', name: 'Pemeriksaan Refleks Primitif Bayi (Moro, Grasp, Rooting, ATNR)', icd10: 'Z00.110', target: 3 }
      ]
    },
    {
      no: 6,
      sks: 2,
      dept: 'Ilmu Kesehatan Kulit dan Kelamin',
      label: 'Ilmu Kesehatan Kulit dan Kelamin (2 SKS)',
      systems: 'Sistem Kulit & Integumen + IMS (Tabel 4.15, Tabel 6.12 #1–27, Tabel 7 #48–50, #111–114)',
      diseasesTuntas: [
        'Varisela', 'Herpes Zoster & Herpes Simpleks tanpa komplikasi', 'Morbili/campak tanpa komplikasi',
        'Impetigo, Ektima, Folikulitis superfisial, Furunkel/karbunkel, Erisipelas, Eritrasma',
        'Paronikia', 'Lepra/Kusta tanpa komplikasi', 'Skrofuloderma', 'Frambusia',
        'Sifilis primer & laten', 'Gonore & Uretritis non-gonore tanpa komplikasi', 'Herpes tipe 2',
        'Dermatofitosis / Tinea (Kapitis, Barbae, Korporis, Manus, Unguium, Kruris, Pedis)',
        'Pitiriasis versikolor, alba, & rosea', 'Kandidosis kutis & mukokutan ringan',
        'Skabies', 'Pedikulosis kapitis & pubis', 'Cutaneus larva migran', 'Filariasis tanpa komplikasi',
        'Dermatitis (Atopik non-recalcitrant, Kontak iritan, Seboroik, Numularis, Perioral, Napkin)',
        'Dishidrosis', 'Urtikaria akut', 'Psoriasis vulgaris ringan', 'Miliaria',
        'Akne vulgaris & scar', 'Rosacea', 'Hidradenitis supuratif', 'Alopecia areata',
        'Xerosis cutis', 'Melasma, Lentigo, Hiper/Hipopigmentasi pasca inflamasi',
        'Clavus, Kalus, Veruka vulgaris, Moluskum kontagiosum',
        'Exanthematous & Fixed drug eruption', 'Reaksi gigitan serangga'
      ],
      diseasesRujuk: [
        'Eritroderma', 'Dermatitis kontak alergika', 'Liken simpleks kronik / neurodermatitis',
        'Sindrom Stevens-Johnson (SSJ) & Toxic epidermal necrolysis (TEN)',
        'DRESS & AGEP', 'Angioedema', 'Selulitis & Ulkus piogenik', 'Abses multipel kelenjar keringat',
        'Kerion Celsi', 'Keganasan pada kulit', 'Post herpetic neuralgia', 'Telogen effluvium',
        'Kondiloma akuminata', 'Psoriasis vulgaris sedang-berat', 'Vitiligo & Albino',
        'Lupus eritematosus kulit', 'Sifilis sekunder dengan penyulit & Sifilis tersier', 'Pemphigus vulgaris'
      ],
      procedures: [
        { code: 'SKILL-KOH-GRAM', name: 'Penyiapan & Penilaian Sediaan KOH, Metilen Biru, Gram & Lampu Wood', icd10: 'B35', target: 3 },
        { code: 'SKILL-LESI-KULIT', name: 'Deskripsi Efloresensi Primer/Sekunder & Pemilihan Obat Topikal', icd10: 'L30', target: 5 },
        { code: 'SKILL-AKNE-KAUTER', name: 'Ekstraksi Akne/Komedo, Kauterisasi Lesi Jinak & Terapi Estetik Non-Bedah', icd10: 'L70.0, 86.24', target: 2 },
        { code: 'SKILL-IMS-KONSELING', name: 'Swab Uretra/Vagina & Konseling Infeksi Menular Seksual (IMS)', icd10: 'Z70.8, Z11.3', target: 3 },
        { code: 'SKILL-PUNCH-PATCH', name: 'Uji Tempel (Patch Test), Uji Tusuk (Prick Test) & Biopsi Plong', icd10: 'L23', target: 1 }
      ]
    },
    {
      no: 7,
      sks: 2,
      dept: 'Ilmu Radiologi',
      label: 'Ilmu Radiologi (2 SKS)',
      systems: 'Interpretasi Pencitraan Dasar & USG Primer (Tabel 5 #3–4, Tabel 6 & Tabel 7 #3, #79–80, #109, #117)',
      diseasesTuntas: [
        'Interpretasi Foto Polos Toraks normal & kelainan umum (Pneumonia, TB, Efusi, Pneumotoraks, Kardiomegali)',
        'Interpretasi Foto Polos Ekstremitas / Fraktur & Tulang Belakang dasar',
        'Penerapan prinsip proteksi radiasi ALARA & rasionalitas permintaan pencitraan'
      ],
      diseasesRujuk: [
        'Indikasi & rujukan CT-Scan, MRI, DEXA, Echocardiography, & Foto Kontras',
        'Identifikasi hasil imaging emergensi / kritikal (Tension pneumotoraks, Perforasi udara bebas, EDH/SDH)'
      ],
      procedures: [
        { code: 'SKILL-XRAY-TORAKS', name: 'Permintaan & Interpretasi Foto Polos Toraks, Tengkorak, Sinus & Tulang Belakang', icd10: 'Z01.6', target: 5 },
        { code: 'SKILL-USG-ABDOMEN', name: 'Prosedur USG Abdomen (Perut) & USG Ginjal-Saluran Kemih', icd10: '88.76, N20', target: 3 },
        { code: 'SKILL-USG-FAST', name: 'USG FAST (Trauma Emergensi)', icd10: 'S', target: 2 },
        { code: 'SKILL-BNO-IVP', name: 'Permintaan & Interpretasi BNO-IVP / Foto Polos Abdomen', icd10: 'R10.9', target: 2 }
      ]
    },
    {
      no: 8,
      sks: 4,
      dept: 'Ilmu Penyakit Bedah',
      label: 'Ilmu Penyakit Bedah (4 SKS)',
      systems: 'Bedah Umum, Digestif, Urologi, Muskuloskeletal & Trauma',
      diseasesTuntas: [
        'Hemoroid grade 1-2', 'Fimosis', 'Parafimosis',
        'Luka akut (Vulnus laceratum, punctum)', 'Luka bakar derajat 1',
        'Ulkus ringan pada tungkai', 'Lipoma', 'Inflamasi ringan otot, tendon dan ligamen',
        'Nyeri sendi non spesifik', 'Varises ringan', 'Ingrown toenail', 'Furunkel & karbunkel'
      ],
      diseasesRujuk: [
        'Hernia strangulata/inkarserata', 'Peritonitis', 'Perforasi usus',
        'Ileus obstruksi & Ileus paralitik', 'Apendisitis akut & Abses apendiks',
        'Hemoroid grade 3-4', 'Intususepsi / invaginasi', 'Abses (peri)anal & Prolaps rektum',
        'Lesi korosif esofagus', 'Polip/adenoma GI',
        'Torsio testis', 'Ruptur uretra', 'Ruptur kandung kencing', 'Ruptur ginjal', 'Priapismus',
        'Fraktur terbuka/tertutup', 'Ruptur tendon Achilles', 'Osteomielitis',
        'Sprain (ankle and muscle)', 'Ruptur ligamen lutut',
        'Pneumotoraks & Tension pneumotoraks', 'Hematotoraks', 'Trauma vaskular',
        'Hematom epidural (EDH) & subdural (SDH)', 'Fraktur basis kranii', 'Trauma medula spinalis',
        'Vulnus perforatum/penetratum', 'Luka bakar derajat 2 >10% & derajat 3',
        'Luka sengatan listrik, bahan kimia, & trauma dingin'
      ],
      procedures: [
        { code: 'SKILL-HECTING', name: 'Jahit Luka (Hecting) & Anestesi Infiltrasi / Blok Saraf Lokal', icd10: 'S / Z48.00', target: 5 },
        { code: 'SKILL-AFF-HECTING', name: 'Pengambilan Benang Jahitan (Aff Hecting)', icd10: 'Z48.0', target: 3 },
        { code: 'SKILL-RAWAT-LUKA', name: 'Perawatan Luka Akut Sederhana, Kompleks & Luka Kronis', icd10: 'Z48.00, L97.', target: 5 },
        { code: 'SKILL-INSISI-ABSES', name: 'Insisi & Drainase Abses / Bursa / Ganglion', icd10: 'L02., M67.4', target: 2 },
        { code: 'SKILL-KATETER', name: 'Pemasangan Kateter Uretra (Foley) & CIC', icd10: 'R33.9, N31.9', target: 3 },
        { code: 'SKILL-SIRKUMSISI', name: 'Sirkumsisi', icd10: 'Z41.3', target: 2 },
        { code: 'SKILL-SUPRAPUBIK', name: 'Punksi Suprapubik', icd10: 'R33.9', target: 1 },
        { code: 'SKILL-BIDAI', name: 'Stabilisasi Fraktur (Tanpa Gips) & Dressing (Sling/Bandage)', icd10: 'S / T, Z48.00', target: 3 },
        { code: 'SKILL-REPOSISI', name: 'Reposisi Fraktur Tertutup & Reduksi Dislokasi', icd10: 'S / T', target: 2 },
        { code: 'SKILL-EKSISI-LIPOMA', name: 'Eksisi Tumor Jinak (Lipoma Kecil/Single, Kista Ateroma)', icd10: 'D17., L72.3', target: 2 },
        { code: 'SKILL-EKSTR-KUKU', name: 'Ekstraksi Kuku / Rozerplasty & Removal of Splinter', icd10: 'L60.0, S90.1', target: 2 },
        { code: 'SKILL-WSD-NEEDLE', name: 'Dekompresi Jarum Pneumotoraks & Mini WSD', icd10: 'J93.9, Z47.81', target: 2 },
        { code: 'SKILL-KOLOSTOMI', name: 'Mengganti Kantong Kolostomi & Colok Dubur (DRE)', icd10: 'Z43.3', target: 2 },
        { code: 'SKILL-VASEKTOMI', name: 'Vasektomi Tanpa Pisau', icd10: 'Z30.2', target: 1 }
      ]
    },
    {
      no: 9,
      sks: 2,
      dept: 'Ilmu Kesehatan Mata',
      label: 'Ilmu Kesehatan Mata (2 SKS)',
      systems: 'Sistem Indera – Mata (Tabel 4.3, Tabel 6.3 #1–35 & #57–67, Tabel 7 #59–61, #65)',
      diseasesTuntas: [
        'Miopia ringan', 'Hipermetropia ringan', 'Astigmatisme ringan', 'Presbiopia',
        'Blefaritis', 'Hordeolum', 'Benda asing di konjungtiva ringan',
        'Konjungtivitis (bakteri, virus, alergi)', 'Mata kering',
        'Episkleritis', 'Perdarahan subkonjungtiva', 'Chemical burn ringan'
      ],
      diseasesRujuk: [
        'Laserasi kelopak mata', 'Perdarahan subkonjungtiva karena trauma',
        'Trauma kornea & Luka bakar kornea', 'Benda asing di kornea',
        'Anisometropia pada dewasa', 'Keratitis', 'Edema kornea',
        'Keratokonjungtivitis sika', 'Xerophtalmia', 'Masalah kornea terkait lensa kontak',
        'Dakrioadenitis', 'Glaukoma akut & Glaukoma lainnya'
      ],
      procedures: [
        { code: 'SKILL-VISUS-FUNDUS', name: 'Pemeriksaan Visus, Refraksi Subjektif/Objektif, Lapang Pandang & Funduskopi', icd10: 'Z01.00', target: 5 },
        { code: 'SKILL-TIO-SLIT', name: 'Pengukuran TIO (Palpasi/Schiötz), Tes Fluoresensi & Ishihara 12 Plate', icd10: 'H40', target: 3 },
        { code: 'SKILL-EVERSI-BA-MATA', name: 'Eversi Kelopak, Pembersihan Benda Asing Konjungtiva & Kornea Tanpa Komplikasi', icd10: 'T15.0', target: 3 },
        { code: 'SKILL-TETES-DRESS-MATA', name: 'Pemberian Tetes/Salep Mata, Irigasi (Flood Ocular) & Eye Dressing', icd10: 'T85.39', target: 3 },
        { code: 'SKILL-KACAMATA', name: 'Peresepan Kacamata Baca & Pelepasan Lensa Kontak/Protesa', icd10: 'Z46.0, Z44.2', target: 2 }
      ]
    },
    {
      no: 10,
      sks: 2,
      dept: 'Ilmu Kes Telinga Hidung & Tenggorokan',
      label: 'Ilmu Kes Telinga Hidung & Tenggorokan (2 SKS)',
      systems: 'Sistem Indera – Telinga, Hidung, Kepala & Leher (Tabel 4.4–4.6, Tabel 6.3 #36–56 & #68–74, Tabel 7 #58, #62–64)',
      diseasesTuntas: [
        'Otitis eksterna', 'Otitis media serosa', 'Serumen prop',
        'Vertigo posisional paroksismal jinak (BPPV)', 'Benda asing telinga', 'Tinnitus ringan',
        'Rhinitis akut, vasomotor, & alergika', 'Epistaksis anterior / ringan',
        'Sinusitis akut', 'Benda asing hidung', 'Laringitis akut'
      ],
      diseasesRujuk: [
        'Otitis media akut (OMA) & kronik (OMSK)', 'Mastoiditis akut', 'Sensorineural hearing loss',
        'Labyrinthitis', 'Perforasi membran timpani', 'Trauma tulang temporal & Trauma akustik akut',
        'Miringitis bulosa', 'Otosklerosis', 'Presbiakusis',
        'Rhinitis kronik', 'Epistaksis sedang-berat & posterior', 'Trauma hidung',
        'Tortikolis', 'Abses Bezold', 'Stridor laring akut', 'Laringotrakeobronkitis',
        'Benda asing laring, orofaring & trakea', 'Vocal cord dysfunction akut',
        'Faringitis & Tonsilitis (rujuk bila indikasi/komplikasi)', 'Laringitis kronik'
      ],
      procedures: [
        { code: 'SKILL-EKSTR-SERUMEN', name: 'Otoskopi, Irigasi Telinga & Pengambilan Serumen / Benda Asing Telinga', icd10: 'H61.2, T16.', target: 3 },
        { code: 'SKILL-TAMPON-ANT', name: 'Rinoskopi, Tampon Anterior/Posterior Epistaksis & Benda Asing Hidung', icd10: 'R04.0, T17.1', target: 3 },
        { code: 'SKILL-GARPU-TALA', name: 'Tes Garpu Tala (Weber, Rinne, Schwabach), Tes Berbisik & Interpretasi Audiometri', icd10: 'H91', target: 3 },
        { code: 'SKILL-THROAT-SWAB', name: 'Usap Tenggorokan (Throat Swab), Laringoskopi Indirek & Manuver Valsava', icd10: 'J03', target: 2 }
      ]
    },
    {
      no: 11,
      sks: 4,
      dept: 'Ilmu Obstetri dan Ginekologi',
      label: 'Ilmu Obstetri dan Ginekologi (4 SKS)',
      systems: 'Sistem Reproduksi Pria & Wanita, Kehamilan, Persalinan, Nifas & KB (Tabel 4.11, Tabel 6.8, Tabel 7 #3-40)',
      diseasesTuntas: [
        'Antenatal care terpadu (Buku KIA) & Kehamilan normal', 'Emesis gravidarum',
        'Abortus insipien <13 minggu', 'Abortus inkomplit <13 minggu', 'Abortus komplit / spontan komplit',
        'Anemia defisiensi besi pada kehamilan', 'ISK pada kehamilan', 'Kecacingan pada kehamilan',
        'Malaria, TB, ISPA, & GEA pada kehamilan tanpa komplikasi', 'Discharge vagina pada kehamilan',
        'Pertolongan Persalinan Normal (APN)', 'Hipotonia uteri', 'Ruptur perineum derajat 1-2',
        'Retensio plasenta', 'Keluarga berencana masa nifas', 'Mastitis',
        'Lesi pra kanker serviks (IVA)', 'Vulvovaginitis candida', 'Vaginosis bakterialis',
        'Vulvitis, Vaginitis, & Servisitis', 'Sindrom duh genital gonore & non-gonore'
      ],
      diseasesRujuk: [
        'Hiperemesis gravidarum', 'Kehamilan ektopik terganggu (KET)', 'Abortus iminen',
        'Abortus inkomplit >=13 minggu', 'Mola hidatidosa', 'Partus prematurus iminen & Persalinan preterm',
        'Solusio plasenta', 'Plasenta previa', 'Eklampsia & Sindrom HELLP', 'Gawat janin',
        'Ketuban pecah dini (KPD)', 'Malpresentasi', 'Kala I memanjang, Partus lama & Partus tak maju',
        'Kala II tidak maju', 'Prolaps tali pusat', 'Disproporsi kepala panggul (CPD)', 'Distosia bahu',
        'Atonia uteri', 'Ruptur perineum derajat 3-4', 'Laserasi vagina/serviks', 'Retensio sisa plasenta',
        'Inversio uteri', 'Hematoma vulva & Vulnus vulva/vagina', 'Perdarahan uterus abnormal berat',
        'Torsi/ruptur kista ovarium', 'Kista & Abses kelenjar Bartolini', 'Toxoplasmosis', 'Infertil wanita & pria'
      ],
      procedures: [
        { code: 'SKILL-APN', name: 'Pertolongan Persalinan Normal (Kala I–IV APN) & IMD', icd10: 'O80, Z39.1', target: 3 },
        { code: 'SKILL-EPISIOTOMI', name: 'Episiotomi & Perineorafi Derajat 1–2', icd10: 'O82.0, O70.0-1', target: 3 },
        { code: 'SKILL-VT', name: 'Pemeriksaan Obstetri (Leopold, DJJ, VT, Pelvimetri, Tes Osborn)', icd10: 'O80, O66.0', target: 5 },
        { code: 'SKILL-INSPEKULO', name: 'Pemeriksaan Inspekulo, IVA, Pap Smear & Krioterapi Serviks', icd10: 'Z12.4, N87.0', target: 3 },
        { code: 'SKILL-USG-ANC', name: 'USG ANC Trimester I, II, III', icd10: 'Z36.81-83', target: 3 },
        { code: 'SKILL-AVM', name: 'Kuretase / AVM Emergensi (<13 mgg) & Blok Paraservikal', icd10: 'O03.0-4', target: 2 },
        { code: 'SKILL-KB-IUD', name: 'Konseling KB (ABPK), Pemasangan & Pelepasan IUD/AKDR & Implan', icd10: 'Z30.432, Z30.46', target: 3 },
        { code: 'SKILL-KB-HORMON', name: 'Asuhan & Injeksi Kontrasepsi Hormonal + Vaksinasi Kehamilan/HPV', icd10: 'Z30.011-013, Z23', target: 3 },
        { code: 'SKILL-MCROBERT', name: 'Manuver Mc-Robert, Manual Plasenta & Kompresi Bimanual', icd10: 'O66.0, O72.', target: 2 },
        { code: 'SKILL-SWAB-VAGINA', name: 'Swab Vagina & Pemeriksaan Duh (pH, Gram, Salin, KOH)', icd10: 'N76.0, B37.3', target: 3 },
        { code: 'SKILL-ABSES-VULVA', name: 'Insisi & Drainase Abses Bartholini / Vulva Superfisial', icd10: 'N81., R32', target: 1 }
      ]
    },
    {
      no: 12,
      sks: 2,
      dept: 'Ilmu Anestesi',
      label: 'Ilmu Anestesi (2 SKS)',
      systems: 'Anestesiologi, Terapi Intensif (ICU), Resusitasi & Manajemen Jalan Napas/Nyeri (Tabel 6.13 #64–70, Tabel 7 #20, #57, #92, #104–107, #118–119)',
      diseasesTuntas: [
        'Reaksi anafilaktik (penanganan awal tuntas & observasi)',
        'Sinkop simple vasovagal', 'Hipoglikemia ringan', 'Manajemen nyeri akut pascaoperasi ringan-sedang'
      ],
      diseasesRujuk: [
        'Cardiorespiratory arrest', 'Syok (septik, kardiogenik, hipovolemik, neurogenik)',
        'Gagal napas & ARDS', 'Tension pneumotoraks & Hematotoraks',
        'Status epileptikus & Koma', 'Status asmatikus', 'Sindrom koroner akut (SKA)',
        'Krisis hipertensi & Edema paru akut', 'Ketoasidosis diabetikum (KAD) & HHS',
        'Keracunan bahan kimia, insektisida & intoksikasi zat', 'Triase bencana / korban massal (START/SALT)'
      ],
      procedures: [
        { code: 'SKILL-RJP', name: 'Bantuan Hidup Dasar & Resusitasi Jantung Paru (RJP/CPR)', icd10: '99.60', target: 3 },
        { code: 'SKILL-BVM', name: 'Ventilasi Masker (BVM), Pipa Orofaring (OPA) & Manuver Heimlich', icd10: 'J96.0', target: 3 },
        { code: 'SKILL-INTUBASI', name: 'Intubasi Endotrakeal & Manajemen Jalan Napas (Supervisi)', icd10: 'J96.00', target: 2 },
        { code: 'SKILL-O2', name: 'Stabilisasi Jalan Napas, Terapi Oksigen & Transport Pasien', icd10: 'R57.9, J96.00', target: 5 },
        { code: 'SKILL-IV-LINE', name: 'Pemasangan IV Line Perifer, Vena Seksi & Resusitasi Cairan', icd10: 'R57.9, 99.18', target: 5 },
        { code: 'SKILL-NGT', name: 'Pemasangan Pipa Nasogastrik (NGT) & Nasogastric Suction', icd10: 'K31.84', target: 3 },
        { code: 'SKILL-HEMODINAMIK', name: 'Pemantauan Hemodinamik, Evaluasi Pra-Anestesi ASA & EWS', icd10: '89.6', target: 3 }
      ]
    },
    {
      no: 13,
      sks: 2,
      dept: 'Ilmu Kedokteran Forensik',
      label: 'Ilmu Kedokteran Forensik (2 SKS)',
      systems: 'Sistem Kedokteran Forensik & Medikolegal (Tabel 4.16 & Tabel 6.13 #99–138)',
      diseasesTuntas: [
        'Kekerasan tumpul', 'Kekerasan tajam', 'Cedera dan kematian akibat kecelakaan lalu lintas',
        'Pemeriksaan luar jenazah', 'Surat Keterangan Kematian'
      ],
      diseasesRujuk: [
        'Kejahatan terhadap kesusilaan', 'Luka tembak', 'Luka listrik dan petir',
        'Trauma kimia', 'Barotrauma', 'Trauma suhu', 'Asfiksia', 'Tenggelam',
        'Toksikologi forensik', 'Identifikasi forensik', 'Pengguguran kandungan',
        'Kematian mendadak', 'Pembunuhan anak sendiri'
      ],
      procedures: [
        { code: 'SKILL-VER', name: 'Prosedur Medikolegal, Pembuatan Visum et Repertum (VeR) & Surat Keterangan Medis', icd10: 'Z04', target: 3 },
        { code: 'SKILL-SKK', name: 'Penerbitan Sertifikat / Surat Keterangan Kematian', icd10: 'R99', target: 2 },
        { code: 'SKILL-DESKRIPSI-LUKA', name: 'Forensik Klinik: Deskripsi & Pemeriksaan Derajat Luka', icd10: 'T14', target: 3 },
        { code: 'SKILL-LUAR-JENAZAH', name: 'Pemeriksaan Luar Jenazah (Label, Lebam, Kaku Mayat, Tanda Asfiksia/Trauma)', icd10: 'R99', target: 2 },
        { code: 'SKILL-SAMPEL-FORENSIK', name: 'Pengambilan & Pengemasan Barang Bukti / Sampel Forensik & Fotografi', icd10: 'Z04', target: 2 }
      ]
    },
    {
      no: 14,
      sks: 2,
      dept: 'Ilmu Kesehatan Masyarakat',
      label: 'Ilmu Kesehatan Masyarakat (2 SKS)',
      systems: 'Promotif-Preventif, 6 Program Dasar Puskesmas, Surveilans KLB/PTM, Epidemiologi & K3/PAK (Tabel 6.13 #78–98, Tabel 7 #98–102, #108)',
      diseasesTuntas: [
        'Skrining PTM prioritas (Hipertensi, DM, Obesitas, Dislipidemia)',
        '6 Program Dasar Puskesmas (Promkes, Kesling, KIA/KB, Gizi, P2P, Pengobatan)',
        'Diagnosis komunitas & pemecahan masalah kesehatan wilayah (PDCA / Fishbone)',
        'Pencegahan spesifik (Imunisasi, PHBS, Vaksinasi & Pemeriksaan Berkala)'
      ],
      diseasesRujuk: [
        'Investigasi & Pelaporan Kejadian Luar Biasa (KLB / EWARS / SIKDA)',
        'Penyakit Akibat Kerja (PAK) — 7 Langkah Diagnosis & Pelaporan',
        'Manajemen Risiko Bencana (HVA, ICS, Triase Massal START/SALT)',
        'Advokasi & Policy Brief Kesehatan Masyarakat'
      ],
      procedures: [
        { code: 'SKILL-IKM-PUSKESMAS', name: '6 Program Dasar Puskesmas, Diagnosis Komunitas & Perencanaan UKM', icd10: 'Z00.00', target: 3 },
        { code: 'SKILL-IKM-SURVEILANS', name: 'Pelaporan Surveilans Penyakit Menular/PTM/KLB (SIKDA/EWARS <=24 Jam)', icd10: 'Z11', target: 2 },
        { code: 'SKILL-IKM-K3', name: '7 Langkah Penyakit Akibat Kerja (PAK), Fit to Work, Return to Work & HRA', icd10: 'Z57.9, Z02.1, Z10.8', target: 2 },
        { code: 'SKILL-IKM-MCU', name: 'Medical Check Up Review & Pemeriksaan Kesehatan Umum Rutin', icd10: 'Z00.00', target: 3 },
        { code: 'SKILL-IKM-EDUKASI', name: 'Penyuluhan Komunitas, Konseling Motivasi & Evaluasi Media Promosi', icd10: 'Z71', target: 3 }
      ]
    },
    {
      no: 15,
      sks: 2,
      dept: 'Ilmu Kedokteran Keluarga',
      label: 'Ilmu Kedokteran Keluarga (2 SKS)',
      systems: 'Pendekatan Kedokteran Keluarga, Diagnosis Holistik 5 Aspek, Family Assessment, Home Visit, PROLANIS & Paliatif Layanan Primer',
      diseasesTuntas: [
        'Diagnosis Holistik 5 Aspek (Personal, Klinis, Risiko Internal, Risiko Eksternal/Keluarga, Derajat Fungsional)',
        'Manajemen Penyakit Kronis Berkelanjutan di FKTP (DM Tipe 2, Hipertensi, Asma, TB Paru dalam konteks keluarga)',
        'Konseling Perubahan Perilaku (5A / Motivational Interviewing) & Kepatuhan Obat Jangka Panjang',
        'Program Rujuk Balik (PRB) BPJS & Integrasi Layanan Primer (ILP) Siklus Hidup'
      ],
      diseasesRujuk: [
        'Asuhan Paliatif & Home Care Pasien Geriatri / Keganasan Stadium Lanjut dengan Koordinasi Spesialis',
        'Disfungsi Keluarga Berat, Kekerasan Dalam Rumah Tangga (KDRT) & Beban Caregiver Kronis',
        'Koordinasi Rujukan Vertikal-Horizontal Berjenjang pada Pasien Multimorbiditas Kompleks'
      ],
      procedures: [
        { code: 'SKILL-KK-HOLISTIK', name: 'Penyusunan Diagnosis Holistik 5 Aspek & Rencana Tatalaksana Komprehensif Pasien-Keluarga', icd10: 'Z00.0', target: 3 },
        { code: 'SKILL-KK-GENOGRAM', name: 'Pembuatan Family Assessment Tools (Genogram 3 Generasi, Family APGAR, SCREEM, Family Map)', icd10: 'Z63.9', target: 3 },
        { code: 'SKILL-KK-HOMEVISIT', name: 'Kunjungan Rumah (Home Visit), Penilaian Lingkungan & Intervensi Keluarga', icd10: 'Z74.9', target: 2 },
        { code: 'SKILL-KK-KONSELING', name: 'Konseling Berpusat Pasien (Patient-Centered Care) & Edukasi PROLANIS/PRB', icd10: 'Z71.9', target: 3 }
      ]
    },
    {
      no: 16,
      sks: 2,
      dept: 'Elektif',
      label: 'Elektif (2 SKS)',
      systems: 'Stase Peminatan Klinis / Subspesialistik / Riset / Kesehatan Digital & Manajemen Layanan Kesehatan',
      diseasesTuntas: [
        'Pendalaman Kompetensi Peminatan Klinis Pilihan (Kardiologi, Pulmonologi, Bedah Khusus, Kegawatdaruratan, Kesehatan Digital/Telemedisin)',
        'Analisis Kasus Terintegrasi Berbasis Bukti Ilmiah Terkini di Bidang Peminatan',
        'Refleksi Pengembangan Karier & Profesionalisme Dokter Berkelanjutan (CPD)'
      ],
      diseasesRujuk: [
        'Observasi Prosedur Diagnostik & Terapi Lanjut Subspesialistik di RS Jejaring / Pusat Rujukan',
        'Identifikasi Alur Rujukan Kasus Kompleks Bidang Peminatan dari FKTP ke FKRTL'
      ],
      procedures: [
        { code: 'SKILL-ELEKTIF-LOG', name: 'Logbook Observasi / Asistensi Klinis Bidang Peminatan Elektif', icd10: 'Z02.9', target: 3 },
        { code: 'SKILL-ELEKTIF-PRES', name: 'Presentasi Laporan Kasus / Mini-Review Bidang Elektif', icd10: 'Z02.9', target: 1 }
      ]
    },
    {
      no: 17,
      sks: 2,
      dept: 'Tugas Akhir',
      label: 'Tugas Akhir (2 SKS)',
      systems: 'Evidence-Based Medicine (EBM), Telaah Kritis Jurnal, Metodologi Riset Klinis, Biostatistik & Publikasi Ilmiah Profesi',
      diseasesTuntas: [
        'Formulasi Pertanyaan Klinis Terstruktur (PICO/PECO) & Strategi Pencarian Literatur Sistematis (PubMed, Cochrane, Google Scholar)',
        'Telaah Kritis Bukti Ilmiah (VIA: Validity, Importance, Applicability) untuk Terapi, Diagnosis & Prognosis',
        'Pemilihan Desain Studi & Uji Statistik Klinis (RR, OR, NNT, Sensitivitas, Spesifisitas, ROC)'
      ],
      diseasesRujuk: [
        'Penyusunan Protokol Kaji Etik (KEPK) & Informed Consent Penelitian Klinis Berbasis Deklarasi Helsinki',
        'Penulisan Naskah Ilmiah / Laporan Kasus / Systematic Review Sesuai Panduan EQUATOR (CONSORT, STROBE, PRISMA, CARE)'
      ],
      procedures: [
        { code: 'SKILL-TA-PICO', name: 'Formulasi PICO, Pencarian Literatur Medis & Manajemen Referensi (Mendeley/Zotero)', icd10: 'Z02.9', target: 2 },
        { code: 'SKILL-TA-VIA', name: 'Telaah Kritis Jurnal (Critical Appraisal VIA) & Kalkulasi EBM (ARR, RRR, NNT, LR)', icd10: 'Z02.9', target: 2 },
        { code: 'SKILL-TA-SIDANG', name: 'Penyusunan & Presentasi Sidang Tugas Akhir / Laporan Kasus Ilmiah Profesi', icd10: 'Z02.9', target: 1 }
      ]
    },
    {
      no: 18,
      sks: 2,
      dept: 'Ruhul Islam',
      label: 'Ruhul Islam (2 SKS)',
      systems: 'Kedokteran Islam, Maqashid Syariah, Fiqih Ibadah Pasien Sakit, Bioetika Islam, Halal-Thayyib Obat/Vaksin & Pendampingan Spiritual',
      diseasesTuntas: [
        'Penerapan 5 Prinsip Maqashid Syariah (Hifdz ad-Din, an-Nafs, al-Aql, an-Nasl, al-Mal) & Kaidah Fiqih Medis (Ad-Dhararu Yuzal)',
        'Bimbingan Fiqih Ibadah Pasien Sakit (Rukhsah Tayamum, Shalat Duduk/Berbaring, Puasa pada DM & Penyakit Kronis)',
        'Komunikasi Empatik Islami, Menjaga Aurat & Privasi Pasien, serta Adab Dokter Muslim',
        'Konseling Kehalalan Obat/Vaksin & Penerapan Kaidah Darurat Syar’i (Fatwa MUI Kesehatan)'
      ],
      diseasesRujuk: [
        'Dilema Bioetika Islam Akhir Kehidupan (Withholding/Withdrawing Life Support, DNR, Kematian Batang Otak — Fatwa MUI)',
        'Dilema Bioetika Awal Kehidupan & Reproduksi (Abortus Medisinalis atas Indikasi Nyawa Ibu, Bayi Tabung, Transplantasi Organ)',
        'Pendampingan Spiritual Pasien Kritis, Keluarga Berduka & Bimbingan Talqin Sakaratul Maut'
      ],
      procedures: [
        { code: 'SKILL-RI-IBADAH', name: 'Edukasi Fiqih Ibadah Pasien Rawat Inap (Tayamum, Shalat Pasien Infus/Kateter, Rukhsah Puasa)', icd10: 'Z71.8', target: 3 },
        { code: 'SKILL-RI-SPIRITUAL', name: 'Pendampingan Spiritual Pasien Kritis/Paliatif, Doa Kesembuhan & Bimbingan Talqin', icd10: 'Z71.8', target: 2 },
        { code: 'SKILL-RI-BIOETIKA', name: 'Analisis Kasus Dilema Bioetika Islam (Maqashid Syariah & Fatwa MUI Bidang Kesehatan)', icd10: 'Z71.8', target: 2 }
      ]
    },
    {
      no: 19,
      sks: 3,
      dept: 'Kepaniteraan Umum Komprehensif',
      label: 'Kepaniteraan Umum Komprehensif (3 SKS)',
      systems: 'Integrasi Klinis Lintas Stase, Simulasi OSCE Nasional 12 Stasion, Persiapan CBT UKMPPD & Kepemimpinan Layanan Primer',
      diseasesTuntas: [
        'Integrasi Diagnosis & Tatalaksana Komprehensif Penyakit SKDI 4A Lintas Sistem (IPD, Bedah, Anak, Obgyn, Saraf, Jiwa, Mata, THT, Kulit)',
        'Manajemen Waktu & Alur OSCE Nasional (Anamnesis Terfokus, PF, Usulan Penunjang, Diagnosis, Resep Rasional, KIE dalam 15 Menit)',
        'Strategi Pengerjaan CBT UKMPPD (200 Soal / 200 Menit) & Analisis Vignette Klinis Terpadu'
      ],
      diseasesRujuk: [
        'Stabilisasi Emergensi Multidisiplin Pra-Rujukan (Syok, Gagal Napas, Trauma Multipel, Kegawatan Obstetri & Anak)',
        'Pengambilan Keputusan Rujukan Tepat Waktu, Komunikasi SBAR & Keselamatan Transfer Pasien'
      ],
      procedures: [
        { code: 'SKILL-KUK-OSCE', name: 'Simulasi OSCE Komprehensif Lintas Stase (15 Menit/Stasion) & Umpan Balik Terstruktur', icd10: 'Z02.9', target: 5 },
        { code: 'SKILL-KUK-CBT', name: 'Tryout CBT UKMPPD Terintegrasi & Evaluasi Kesenjangan Kompetensi per Sistem', icd10: 'Z02.9', target: 3 },
        { code: 'SKILL-KUK-EMERG', name: 'Simulasi Kegawatdaruratan Terpadu (Code Blue / Trauma / Obstetri / Pediatri)', icd10: 'R57.9', target: 3 }
      ]
    }
  ];

  // Flatten all official KKI 2026 & curriculum skills across all 19 Stase (preserving all legacy skill codes!)
  const ALL_SKILLS = STASE_LIST.flatMap(st =>
    st.procedures.map(p => ({
      code: p.code,
      name: p.name,
      dept: st.dept,
      skdi: 'SKD 2026',
      icd10: p.icd10 || '',
      target: p.target || 3
    }))
  );

  const DEPT_ALIAS_MAP = {
    'kepaniteraan umum dasar': 'Kepaniteraan Umum Dasar',
    'panum dasar': 'Kepaniteraan Umum Dasar',
    'kud': 'Kepaniteraan Umum Dasar',
    'ipd': 'Ilmu Penyakit Dalam',
    'penyakit dalam': 'Ilmu Penyakit Dalam',
    'ilmu penyakit dalam': 'Ilmu Penyakit Dalam',
    'neurologi': 'Ilmu Penyakit Saraf',
    'saraf': 'Ilmu Penyakit Saraf',
    'ilmu penyakit saraf': 'Ilmu Penyakit Saraf',
    'psikiatri': 'Ilmu Kedokteran Jiwa',
    'jiwa': 'Ilmu Kedokteran Jiwa',
    'ilmu kedokteran jiwa': 'Ilmu Kedokteran Jiwa',
    'anak': 'Ilmu Kesehatan Anak',
    'ika': 'Ilmu Kesehatan Anak',
    'ilmu kesehatan anak': 'Ilmu Kesehatan Anak',
    'kulit & kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
    'kulit dan kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
    'ikkk': 'Ilmu Kesehatan Kulit dan Kelamin',
    'ilmu kesehatan kulit dan kelamin': 'Ilmu Kesehatan Kulit dan Kelamin',
    'radiologi': 'Ilmu Radiologi',
    'ilmu radiologi': 'Ilmu Radiologi',
    'bedah': 'Ilmu Penyakit Bedah',
    'ilmu penyakit bedah': 'Ilmu Penyakit Bedah',
    'mata': 'Ilmu Kesehatan Mata',
    'ilmu kesehatan mata': 'Ilmu Kesehatan Mata',
    'tht-kl': 'Ilmu Kes Telinga Hidung & Tenggorokan',
    'tht': 'Ilmu Kes Telinga Hidung & Tenggorokan',
    'ilmu kesehatan tht-kl': 'Ilmu Kes Telinga Hidung & Tenggorokan',
    'ilmu kes telinga hidung & tenggorokan': 'Ilmu Kes Telinga Hidung & Tenggorokan',
    'obgyn': 'Ilmu Obstetri dan Ginekologi',
    'obsgin': 'Ilmu Obstetri dan Ginekologi',
    'ilmu obstetri dan ginekologi': 'Ilmu Obstetri dan Ginekologi',
    'igd': 'Ilmu Anestesi',
    'anestesi': 'Ilmu Anestesi',
    'igd & anestesi': 'Ilmu Anestesi',
    'anestesi & igd': 'Ilmu Anestesi',
    'ilmu anestesi': 'Ilmu Anestesi',
    'forensik': 'Ilmu Kedokteran Forensik',
    'ilmu kedokteran forensik': 'Ilmu Kedokteran Forensik',
    'ikm': 'Ilmu Kesehatan Masyarakat',
    'ikm & kedkel': 'Ilmu Kesehatan Masyarakat',
    'ilmu kesehatan masyarakat': 'Ilmu Kesehatan Masyarakat',
    'kedkel': 'Ilmu Kedokteran Keluarga',
    'kedokteran keluarga': 'Ilmu Kedokteran Keluarga',
    'ilmu kedokteran keluarga': 'Ilmu Kedokteran Keluarga',
    'elektif': 'Elektif',
    'tugas akhir': 'Tugas Akhir',
    'ta': 'Tugas Akhir',
    'ruhul islam': 'Ruhul Islam',
    'kepaniteraan umum komprehensif': 'Kepaniteraan Umum Komprehensif',
    'panum komprehensif': 'Kepaniteraan Umum Komprehensif',
    'kuk': 'Kepaniteraan Umum Komprehensif'
  };

  // Normalize legacy & shorthand department names into canonical 19 Stase
  function normalizeDept(dept) {
    const raw = String(dept || '').trim();
    if (!raw) return 'Ilmu Penyakit Dalam';
    return DEPT_ALIAS_MAP[raw.toLowerCase()] || raw;
  }

  function getStase(dept) {
    const norm = normalizeDept(dept);
    return STASE_LIST.find(s => s.dept === norm) || STASE_LIST[1] || STASE_LIST[0];
  }

  window.CLINED_COASS_SKDI_2026 = {
    META,
    STASE_LIST,
    ALL_SKILLS,
    DEPARTMENTS: STASE_LIST.map(s => s.dept),
    normalizeDept,
    getStase
  };
})();
