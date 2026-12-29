/* CLINED Goes to Co-Ass · Visual Spot-Diagnosis Atlas (Kulit, Mata, THT, PK) & UKMPPD Study Planner (H-90..H-1)
   100% Offline-Safe, Pure Medical Vector SVG Atlas, Cross-Device Synced, Strict CSP. */
(() => {
  'use strict';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const duo = (name, size = 18, cls = 'coass-ico') => `<img class="${cls}" src="assets/icons/duo/${name}.svg" alt="" width="${size}" height="${size}">`;

  const SPOT_KEY = 'clined_coass_spot_v1';
  const PLANNER_KEY = 'clined_coass_planner_v1';

  /* ── MEDICAL VECTOR SVG RENDERER FOR 24 SPOT-DIAGNOSIS CASES ──────────── */
  function renderCaseSvg(kind) {
    const bgSkin = '<rect width="260" height="160" rx="12" fill="#F6D5B8"/>';
    const bgFundus = '<rect width="260" height="160" rx="12" fill="#1E110D"/><circle cx="130" cy="80" r="70" fill="#B93822"/><circle cx="130" cy="80" r="68" fill="none" stroke="#451A12" stroke-width="4"/>';
    const bgOto = '<rect width="260" height="160" rx="12" fill="#18181B"/><circle cx="130" cy="80" r="66" fill="#27272A"/>';
    const bgMicro = '<rect width="260" height="160" rx="12" fill="#E2E8F0"/><circle cx="130" cy="80" r="68" fill="#F8FAFC" stroke="#475569" stroke-width="5"/>';

    const MAP = {
      // KULIT (6)
      psoriasis: `${bgSkin}<ellipse cx="130" cy="82" rx="64" ry="44" fill="#DC2626" opacity="0.85"/><ellipse cx="130" cy="80" rx="54" ry="34" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="2"/><path d="M90 74Q115 62 142 74T175 78M96 90Q128 100 164 88" stroke="#94A3B8" stroke-width="2" fill="none"/><circle cx="118" cy="78" r="2.2" fill="#B91C1C"/><circle cx="136" cy="84" r="2.2" fill="#B91C1C"/><circle cx="127" cy="91" r="2.1" fill="#B91C1C"/>`,
      zoster: `${bgSkin}<path d="M134 52Q188 44 238 68Q234 108 186 112Q144 114 134 94Z" fill="#EF4444" opacity="0.45"/><g fill="#FEF08A" stroke="#DC2626" stroke-width="1.6"><circle cx="148" cy="70" r="6.5"/><circle cx="159" cy="66" r="5.8"/><circle cx="155" cy="78" r="6"/><circle cx="182" cy="76" r="7"/><circle cx="193" cy="72" r="6"/><circle cx="189" cy="84" r="6"/><circle cx="212" cy="84" r="6.5"/><circle cx="222" cy="80" r="5.5"/><circle cx="217" cy="92" r="6"/></g><line x1="130" y1="12" x2="130" y2="148" stroke="#334155" stroke-dasharray="4 4" stroke-width="1.6"/><text x="66" y="84" text-anchor="middle" font-size="10" font-weight="800" fill="#64748B">Sisi Sehat</text>`,
      tinea: `${bgSkin}<circle cx="130" cy="80" r="52" fill="none" stroke="#DC2626" stroke-width="10"/><circle cx="130" cy="80" r="44" fill="#F3CFAF"/><circle cx="130" cy="80" r="54" fill="none" stroke="#FEF2F2" stroke-width="2" stroke-dasharray="5 4"/><g fill="#B91C1C"><circle cx="82" cy="66" r="3"/><circle cx="94" cy="44" r="3"/><circle cx="152" cy="34" r="3"/><circle cx="178" cy="68" r="3"/><circle cx="164" cy="118" r="3"/><circle cx="102" cy="120" r="3"/></g>`,
      impetigo: `${bgSkin}<circle cx="108" cy="76" r="24" fill="#EF4444" opacity="0.6"/><circle cx="148" cy="86" r="26" fill="#EF4444" opacity="0.6"/><path d="M92 66Q108 54 124 68Q128 84 112 92Q94 90 92 66Z" fill="#D97706" stroke="#92400E" stroke-width="2"/><path d="M132 76Q150 64 166 78Q172 96 154 104Q132 102 132 76Z" fill="#F59E0B" stroke="#92400E" stroke-width="2"/><circle cx="106" cy="74" r="4" fill="#FEF3C7" opacity="0.7"/><circle cx="148" cy="86" r="5" fill="#FEF3C7" opacity="0.7"/>`,
      target: `${bgSkin}<g transform="translate(86,80)"><circle r="34" fill="#EF4444"/><circle r="22" fill="#FECACA"/><circle r="11" fill="#7F1D1D"/></g><g transform="translate(174,80)"><circle r="30" fill="#EF4444"/><circle r="19" fill="#FECACA"/><circle r="9" fill="#7F1D1D"/></g>`,
      pemphigus: `${bgSkin}<ellipse cx="92" cy="82" rx="34" ry="26" fill="#FDE68A" stroke="#B45309" stroke-width="2"/><path d="M68 82Q92 96 118 82" stroke="#D97706" stroke-width="2" fill="none"/><ellipse cx="178" cy="82" rx="32" ry="24" fill="#DC2626" opacity="0.88"/><ellipse cx="178" cy="82" rx="22" ry="15" fill="#991B1B" opacity="0.65"/><text x="92" y="128" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">Bula Kendur</text><text x="178" y="128" text-anchor="middle" font-size="10" font-weight="800" fill="#991B1B">Erosi Nikolsky (+)</text>`,

      // MATA (6)
      fundus_norm: `${bgFundus}<circle cx="96" cy="80" r="14" fill="#FDE047" stroke="#F59E0B" stroke-width="1.5"/><circle cx="96" cy="80" r="4.5" fill="#FEF9C3"/><circle cx="152" cy="82" r="12" fill="#7C2D12" opacity="0.55"/><circle cx="152" cy="82" r="3" fill="#FEF08A" opacity="0.7"/><g stroke="#7F1D1D" stroke-width="2.2" fill="none"><path d="M96 80Q122 44 176 48"/><path d="M96 80Q122 116 176 112"/><path d="M96 80Q74 52 66 36"/><path d="M96 80Q74 108 66 124"/></g>`,
      papiledema: `${bgFundus}<circle cx="102" cy="80" r="24" fill="#FACC15" opacity="0.45"/><circle cx="102" cy="80" r="17" fill="#FDE047" stroke="#EF4444" stroke-width="3" stroke-dasharray="4 3"/><g stroke="#450A0A" stroke-width="3.2" fill="none"><path d="M102 80Q126 42 180 48"/><path d="M102 80Q128 118 180 110"/><path d="M102 80Q76 46 66 32"/><path d="M102 80Q76 114 66 128"/></g><g stroke="#DC2626" stroke-width="3" stroke-linecap="round"><line x1="84" y1="66" x2="76" y2="58"/><line x1="118" y1="62" x2="126" y2="54"/><line x1="116" y1="98" x2="125" y2="105"/></g>`,
      glaukoma: `${bgFundus}<circle cx="100" cy="80" r="18" fill="#F59E0B"/><circle cx="100" cy="80" r="14" fill="#FEF9C3"/><g stroke="#7F1D1D" stroke-width="2.2" fill="none"><path d="M88 80Q90 48 168 48"/><path d="M88 80Q90 112 168 112"/><path d="M88 80Q76 58 68 38"/><path d="M88 80Q76 102 68 122"/></g><text x="158" y="84" text-anchor="middle" font-size="10" font-weight="800" fill="#FEF08A">CDR &gt;0,7</text>`,
      ret_dm: `${bgFundus}<circle cx="92" cy="80" r="13" fill="#FDE047"/><g stroke="#7F1D1D" stroke-width="2" fill="none"><path d="M92 80Q124 46 176 52"/><path d="M92 80Q124 114 176 108"/></g><g fill="#7F1D1D"><circle cx="132" cy="64" r="3.5"/><circle cx="148" cy="70" r="4"/><circle cx="160" cy="92" r="3.5"/><circle cx="128" cy="96" r="4.2"/><circle cx="170" cy="72" r="2.8"/></g><g fill="#FEF08A"><circle cx="142" cy="82" r="3"/><circle cx="150" cy="86" r="2.8"/><circle cx="138" cy="88" r="2.4"/><ellipse cx="164" cy="62" rx="7" ry="4" fill="#F8FAFC" opacity="0.85"/></g>`,
      crao: `<rect width="260" height="160" rx="12" fill="#1E110D"/><circle cx="130" cy="80" r="70" fill="#F1D6C8"/><circle cx="92" cy="80" r="13" fill="#FEF3C7" stroke="#D97706" stroke-width="1"/><circle cx="148" cy="80" r="9" fill="#DC2626"/><circle cx="148" cy="80" r="4.5" fill="#991B1B"/><g stroke="#991B1B" stroke-width="1.2" fill="none" opacity="0.7"><path d="M92 80Q124 48 176 52"/><path d="M92 80Q124 112 176 108"/></g>`,
      hsv_dendrit: `<rect width="260" height="160" rx="12" fill="#0B1F4B"/><circle cx="130" cy="80" r="62" fill="#1D4ED8" stroke="#60A5FA" stroke-width="3"/><circle cx="130" cy="80" r="24" fill="#0F172A"/><path d="M104 74L126 78L142 64M126 78L148 92L160 88M148 92L144 106M116 76L110 92" stroke="#4ADE80" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g fill="#BBF7D0"><circle cx="104" cy="74" r="3.5"/><circle cx="142" cy="64" r="3.5"/><circle cx="160" cy="88" r="3.5"/><circle cx="144" cy="106" r="3.5"/><circle cx="110" cy="92" r="3.5"/></g>`,

      // THT OTOSKOPI (6)
      mt_norm: `${bgOto}<circle cx="130" cy="80" r="52" fill="#E2E8F0" stroke="#94A3B8" stroke-width="3"/><line x1="130" y1="36" x2="124" y2="82" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/><circle cx="124" cy="82" r="3.5" fill="#94A3B8"/><polygon points="124,82 152,118 164,104" fill="#FFFFFF" opacity="0.9"/>`,
      oma_oklusi: `${bgOto}<circle cx="130" cy="80" r="52" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/><ellipse cx="130" cy="82" rx="42" ry="38" fill="#94A3B8" opacity="0.45"/><line x1="130" y1="34" x2="122" y2="82" stroke="#F8FAFC" stroke-width="6" stroke-linecap="round"/><circle cx="130" cy="40" r="5" fill="#FFFFFF"/>`,
      oma_hiperemis: `${bgOto}<circle cx="130" cy="80" r="52" fill="#FCA5A5" stroke="#DC2626" stroke-width="4"/><g stroke="#DC2626" stroke-width="2"><line x1="130" y1="28" x2="126" y2="80"/><line x1="168" y1="48" x2="136" y2="76"/><line x1="176" y1="88" x2="138" y2="84"/><line x1="90" y1="54" x2="120" y2="78"/><line x1="92" y1="108" x2="120" y2="88"/></g>`,
      oma_supurasi: `${bgOto}<circle cx="130" cy="80" r="54" fill="#DC2626" stroke="#991B1B" stroke-width="4"/><circle cx="136" cy="84" r="36" fill="#FDE047" opacity="0.88"/><circle cx="138" cy="84" r="22" fill="#FEF08A" opacity="0.85"/><path d="M98 54Q130 40 162 56" stroke="#EF4444" stroke-width="4" fill="none"/>`,
      omsk_aman: `${bgOto}<circle cx="130" cy="80" r="52" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/><line x1="130" y1="36" x2="124" y2="76" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/><ellipse cx="132" cy="96" rx="18" ry="13" fill="#450A0A" stroke="#7F1D1D" stroke-width="2.5"/>`,
      omsk_bahaya: `${bgOto}<circle cx="130" cy="80" r="52" fill="#CBD5E1" stroke="#64748B" stroke-width="3"/><path d="M104 34Q130 22 156 34Q154 64 130 68Q106 64 104 34Z" fill="#450A0A"/><ellipse cx="130" cy="48" rx="18" ry="12" fill="#FEF9C3" stroke="#EAB308" stroke-width="2"/><text x="130" y="114" text-anchor="middle" font-size="9.5" font-weight="800" fill="#7F1D1D">Atik + Kolesteatoma</text>`,

      // MIKROSKOPI PK (6)
      rbc_cast: `${bgMicro}<rect x="76" y="64" width="108" height="32" rx="16" fill="#FCA5A5" stroke="#B91C1C" stroke-width="2.5"/><g fill="#DC2626" stroke="#991B1B" stroke-width="1"><circle cx="94" cy="76" r="6"/><circle cx="106" cy="84" r="6"/><circle cx="118" cy="74" r="6"/><circle cx="132" cy="82" r="6"/><circle cx="146" cy="76" r="6"/><circle cx="160" cy="84" r="6"/><circle cx="170" cy="76" r="5.5"/></g>`,
      ca_oxalate: `${bgMicro}<g stroke="#0369A1" stroke-width="2.4" fill="#E0F2FE"><polygon points="102,52 128,78 102,104 76,78"/><line x1="102" y1="52" x2="102" y2="104"/><line x1="76" y1="78" x2="128" y2="78"/><polygon points="164,62 184,82 164,102 144,82"/><line x1="164" y1="62" x2="164" y2="102"/><line x1="144" y1="82" x2="184" y2="82"/></g>`,
      helminth: `${bgMicro}<g transform="translate(96,80)"><ellipse rx="24" ry="19" fill="#92400E" stroke="#78350F" stroke-width="4" stroke-dasharray="4 2"/><ellipse rx="14" ry="10" fill="#FDE68A"/></g><g transform="translate(164,80)"><ellipse rx="22" ry="11" fill="#B45309" stroke="#78350F" stroke-width="2.5"/><circle cx="-22" cy="0" r="4.5" fill="#FEF3C7" stroke="#78350F" stroke-width="1.5"/><circle cx="22" cy="0" r="4.5" fill="#FEF3C7" stroke="#78350F" stroke-width="1.5"/></g>`,
      malaria: `${bgMicro}<circle cx="98" cy="74" r="22" fill="#FECACA" stroke="#F87171" stroke-width="2"/><circle cx="92" cy="70" r="6" fill="none" stroke="#4F46E5" stroke-width="2"/><circle cx="88" cy="65" r="2.2" fill="#DC2626"/><circle cx="106" cy="80" r="5.5" fill="none" stroke="#4F46E5" stroke-width="2"/><circle cx="110" cy="76" r="2.2" fill="#DC2626"/><path d="M140 96Q156 50 182 64Q164 82 162 104Q150 108 140 96Z" fill="#818CF8" stroke="#312E81" stroke-width="2"/><circle cx="160" cy="80" r="5" fill="#991B1B"/>`,
      target_cell: `${bgMicro}<g stroke="#EF4444" stroke-width="3.5" fill="#FEE2E2"><circle cx="94" cy="72" r="15"/><circle cx="136" cy="64" r="16"/><circle cx="164" cy="94" r="15"/><circle cx="108" cy="102" r="14"/></g><g fill="#EF4444"><circle cx="94" cy="72" r="5"/><circle cx="136" cy="64" r="5.5"/><circle cx="164" cy="94" r="5"/><circle cx="108" cy="102" r="4.5"/></g>`,
      auer_rod: `${bgMicro}<circle cx="130" cy="80" r="34" fill="#DBEAFE" stroke="#3B82F6" stroke-width="2.5"/><circle cx="122" cy="76" r="22" fill="#6366F1" opacity="0.82"/><circle cx="116" cy="72" r="5" fill="#C7D2FE"/><line x1="142" y1="84" x2="158" y2="96" stroke="#DC2626" stroke-width="3.5" stroke-linecap="round"/><line x1="146" y1="76" x2="158" y2="82" stroke="#DC2626" stroke-width="2.8" stroke-linecap="round"/>`
    };
    const inner = MAP[kind] || bgMicro;
    return `<svg class="coass-spot-svg" viewBox="0 0 260 160" role="img" aria-label="Ilustrasi klinis ${esc(kind)}">${inner}</svg>`;
  }

  /* ── DATA #5: 24 KASUS VISUAL SPOT-DIAGNOSIS (KULIT, MATA, THT, PK) ─────── */
  const SPOT_CASES = [
    // Kulit
    { id: 'sp_psor', dept: 'Kulit', svg: 'psoriasis', title: 'Psoriasis Vulgaris', clue: 'Plak eritematosa berbatas tegas dengan skuama tebal berlapis putih keperakan + Auspitz sign (+).', dx: 'Psoriasis Vulgaris', opts: ['Psoriasis Vulgaris', 'Tinea Korporis', 'Dermatitis Seboroik', 'Pitiriasis Rosea'], tx: 'Kortikosteroid topikal potensi sedang–tinggi (Klobetasol/Betametason) + emolien / analog Vit D (Kalsipotriol).' },
    { id: 'sp_zost', dept: 'Kulit', svg: 'zoster', title: 'Herpes Zoster (Dermatomal)', clue: 'Vesikel berkelompok di atas dasar eritematosa tersusun unilateral mengikuti dermatom, TIDAK melewati garis tengah.', dx: 'Herpes Zoster', opts: ['Herpes Zoster', 'Dermatitis Kontak Alergi', 'Varisela', 'Impetigo Bulosa'], tx: 'Asiklovir 5×800 mg/hari selama 7 hari (atau Valasiklovir 3×1000 mg) dalam <72 jam onset + analgesik.' },
    { id: 'sp_tinea', dept: 'Kulit', svg: 'tinea', title: 'Tinea Korporis', clue: 'Plak anular berbatas tegas dengan tepi lebih aktif (papul/vesikel/skuama) & penyembuhan sentral (central healing).', dx: 'Tinea Korporis', opts: ['Tinea Korporis', 'Psoriasis Gutata', 'Eritema Multiforme', 'Dermatitis Numularis'], tx: 'Antijamur topikal (Terbinafin 1% atau Ketokonazol 2% 2×1 selama 2–4 minggu); konfirmasi KOH 10% hifa panjang bersepta.' },
    { id: 'sp_impet', dept: 'Kulit', svg: 'impetigo', title: 'Impetigo Krustosa (Non-Bulosa)', clue: 'Erosi tertutup krusta tebal berwarna kuning kecokelatan seperti madu (honey-colored crust) di sekitar hidung/mulut anak.', dx: 'Impetigo Krustosa', opts: ['Impetigo Krustosa', 'Herpes Simpleks Labialis', 'Ektima', 'Dermatitis Perioral'], tx: 'Kompres NaCl 0,9% angkat krusta + salep Mupirosin 2% / Asam Fusidat 2% (bila luas: Sefaleksin / Amoksiklav PO).' },
    { id: 'sp_target', dept: 'Kulit', svg: 'target', title: 'Lesi Target — Eritema Multiforme / SJS', clue: 'Lesi target klasik 3 zona konsentris (pusat gelap/nekrotik, cincin pucat, tepi eritema); cek mukosa mulut/mata/genital!', dx: 'Eritema Multiforme / SJS', opts: ['Eritema Multiforme / SJS', 'Urtikaria Akut', 'Tinea Korporis', 'Eritema Nodosum'], tx: 'Hentikan segera obat pencetus! Bila keterlibatan mukosa ≥2 lokasi + Nikolsky (+) → rujuk rawat inap SJS/TEN.' },
    { id: 'sp_pemp', dept: 'Kulit', svg: 'pemphigus', title: 'Pemfigus Vulgaris (Bula Kendur + Nikolsky +)', clue: 'Bula berdinding kendur mudah pecah meninggalkan erosi basah nyeri + Nikolsky sign (+), sering melibatkan mukosa oral.', dx: 'Pemfigus Vulgaris', opts: ['Pemfigus Vulgaris', 'Pemfigoid Bulosa', 'Impetigo Bulosa', 'Dermatitis Herpetiformis'], tx: 'Kortikosteroid sistemik dosis tinggi (Prednison 1–1,5 mg/kg/hr) + perawatan luka & rujuk Sp.DVE (bedakan dgn Pemfigoid bula tegang Nikolsky -).' },

    // Mata
    { id: 'sp_fnorm', dept: 'Mata', svg: 'fundus_norm', title: 'Funduskopi Normal', clue: 'Papil N.II batas tegas kuning kemerahan, CDR normal ~0,3, rasio A:V 2:3, refleks fovea (+), tanpa perdarahan/eksudat.', dx: 'Funduskopi Normal', opts: ['Funduskopi Normal', 'Papiledema', 'Glaukoma Kronis', 'CRAO'], tx: 'Dokumentasikan sebagai normal (baseline pembanding untuk evaluasi DM, HT, & peningkatan TIK).' },
    { id: 'sp_papil', dept: 'Mata', svg: 'papiledema', title: 'Papiledema (Peningkatan TIK)', clue: 'Batas papil N.II kabur/menonjol bilateral, hiperemis, vena melebar berkelok, & perdarahan splinter peripapil.', dx: 'Papiledema', opts: ['Papiledema', 'Glaukoma Sudut Terbuka', 'CRAO', 'Retinopati Diabetik'], tx: 'RED FLAG Neuro-Oftalmologi! Segera CT/MRI Kepala evaluasi massa intrakranial / hidrosefalus / trombosis sinus vena!' },
    { id: 'sp_glauk', dept: 'Mata', svg: 'glaukoma', title: 'Glaukoma Cupping (CDR >0,7)', clue: 'Ekskavasi papil N.II melebar (Cup-to-Disc Ratio >0,7) disertai pergeseran pembuluh darah ke nasal (bayoneting).', dx: 'Neuropati Optik Glaukoma', opts: ['Neuropati Optik Glaukoma', 'Papiledema', 'Neuritis Optikus', 'Retinopati Hipertensi'], tx: 'Ukur TIO & perimetri lapang pandang; turunkan TIO (Timolol / Latanoprost tetes) & rujuk Sp.M.' },
    { id: 'sp_retdm', dept: 'Mata', svg: 'ret_dm', title: 'Retinopati Diabetik (NPDR/PDR)', clue: 'Mikroaneurisma, perdarahan dot-blot, eksudat keras kekuningan di makula, serta cotton wool spots (iskemia retina).', dx: 'Retinopati Diabetik', opts: ['Retinopati Diabetik', 'CRAO', 'Glaukoma Akut', 'Ablasio Retina'], tx: 'Kontrol ketat HbA1c (<7%) & TD; rujuk Sp.M untuk foto fundus/OCT, fotokoagulasi laser PRP atau injeksi anti-VEGF.' },
    { id: 'sp_crao', dept: 'Mata', svg: 'crao', title: 'CRAO — Cherry-Red Spot', clue: 'Penurunan visus mendadak tak nyeri; retina pucat iskemik dengan bercak merah ceri (cherry-red spot) di fovea.', dx: 'Oklusi Arteri Retina Sentral (CRAO)', opts: ['Oklusi Arteri Retina Sentral (CRAO)', 'CRVO (Blood & Thunder)', 'Ablasio Retina', 'Papiledema'], tx: 'KEGAWATAN MATA (Stroke Retina)! Masase okular intermiten + turunkan TIO (Asetazolamid) + rujuk Sp.M & evaluasi emboli karotis/jantung.' },
    { id: 'sp_hsv', dept: 'Mata', svg: 'hsv_dendrit', title: 'Keratitis Herpes Simpleks (Lesi Dendritik)', clue: 'Pewarnaan Fluorescein + lampu biru kobalt memperlihatkan ulkus kornea bercabang dengan terminal bulbs khas HSV.', dx: 'Keratitis Herpes Simpleks', opts: ['Keratitis Herpes Simpleks', 'Ulkus Kornea Bakterial', 'Konjungtivitis Alergi', 'Skleritis'], tx: 'Salep mata Asiklovir 3% 5×/hari; DILARANG KERAS kortikosteroid topikal (memicu perforasi kornea / geographic ulcer!).' },

    // THT-KL
    { id: 'sp_mtnorm', dept: 'THT-KL', svg: 'mt_norm', title: 'Membran Timpani Normal', clue: 'Putih mutiara mengkilap translusen, manubrium malei terlihat jelas, refleks cahaya (cone of light) tegas di kuadran anteroinferior.', dx: 'Membran Timpani Normal', opts: ['Membran Timpani Normal', 'OMA Stadium Oklusi', 'OMA Stadium Supurasi', 'OMSK Tipe Bahaya'], tx: 'Normal (telinga kanan cone of light arah jam 5; telinga kiri arah jam 7).' },
    { id: 'sp_oklusi', dept: 'THT-KL', svg: 'oma_oklusi', title: 'OMA Stadium Oklusi Tuba', clue: 'Membran timpani tampak suram/keruh dan tertarik ke dalam (retraksi), prosesus brevis malei menonjol, refleks cahaya memendek/hilang.', dx: 'OMA Stadium Oklusi', opts: ['OMA Stadium Oklusi', 'OMA Stadium Supurasi', 'OMSK Tipe Aman', 'Miringitis Bulosa'], tx: 'Dekongestan nasal (Oksimetazolin tetes maks 3–5 hari / Pseudoefedrin) + analgesik; belum wajib antibiotik.' },
    { id: 'sp_hiper', dept: 'THT-KL', svg: 'oma_hiperemis', title: 'OMA Stadium Hiperemis (Presupurasi)', clue: 'Pembuluh darah membran timpani melebar (hiperemis/kemerahan difus) disertai edema ringan, pasien mengeluh otalgia & demam.', dx: 'OMA Stadium Hiperemis', opts: ['OMA Stadium Hiperemis', 'OMSK Tipe Aman', 'Membran Timpani Normal', 'Kolesteatoma'], tx: 'Amoksisilin 50–90 mg/kg/hari (atau 3×500 mg dewasa) selama 7–10 hari + Parasetamol + dekongestan nasal.' },
    { id: 'sp_supur', dept: 'THT-KL', svg: 'oma_supurasi', title: 'OMA Stadium Supurasi (Bulging)', clue: 'Membran timpani menonjol (bulging) hebat ke arah liang telinga luar, warna merah-kekuningan karena pus di kavum timpani, nyeri hebat.', dx: 'OMA Stadium Supurasi', opts: ['OMA Stadium Supurasi', 'OMA Stadium Oklusi', 'OMSK Tipe Aman', 'Otomikosis'], tx: 'Antibiotik adekuat (Amoksisilin-Klavulanat) + analgesik kuat + rujuk untuk MIRINGOTOMI bila nyeri hebat/mengancam ruptur.' },
    { id: 'sp_omsk1', dept: 'THT-KL', svg: 'omsk_aman', title: 'OMSK Tipe Aman (Perforasi Sentral)', clue: 'Perforasi membran timpani di pars tensa (sentral) yang masih dikelilingi sisa MT, sekret mukoid tidak berbau busuk (>2 bulan).', dx: 'OMSK Tipe Aman (Benigna)', opts: ['OMSK Tipe Aman (Benigna)', 'OMSK Tipe Bahaya (Maligna)', 'OMA Stadium Hiperemis', 'Membran Timpani Normal'], tx: 'Aural toilet (H2O2 3% 3–5 hari) + tetes telinga Ofloksasin (hindari aminoglikosida ototoksik!) + jaga telinga tetap kering.' },
    { id: 'sp_omsk2', dept: 'THT-KL', svg: 'omsk_bahaya', title: 'OMSK Tipe Bahaya (Atik/Kolesteatoma)', clue: 'Perforasi atik (pars flaksida) atau marginal disertai massa putih mutiara berbau busuk (kolesteatoma) — risiko komplikasi intrakranial!', dx: 'OMSK Tipe Bahaya (Maligna)', opts: ['OMSK Tipe Bahaya (Maligna)', 'OMSK Tipe Aman (Benigna)', 'OMA Stadium Oklusi', 'Serumen Prop'], tx: 'WAJIB RUJUK Sp.THT-KL untuk evaluasi CT Mastoid & terapi operatif (Mastoidektomi) — cegah meningitis/abses otak!' },

    // Patologi Klinik (Mikroskopi)
    { id: 'sp_rbccast', dept: 'Mikroskopi PK', svg: 'rbc_cast', title: 'Silinder Eritrosit (RBC Cast · Urin)', clue: 'Silinder matriks Tamm-Horsfall terisi penuh eritrosit (sering dismorfik) pada sedimen urin — patognomonik perdarahan glomerulus!', dx: 'Glomerulonefritis Akut (GNAPS/Sindrom Nefritik)', opts: ['Glomerulonefritis Akut (GNAPS/Sindrom Nefritik)', 'Pielonefritis Akut', 'Batu Saluran Kemih', 'Sistitis Akut'], tx: 'Evaluasi TD, edema, C3, ASTO, kreatinin, & proteinuria (bedakan dgn silinder leukosit = pielonefritis).' },
    { id: 'sp_caox', dept: 'Mikroskopi PK', svg: 'ca_oxalate', title: 'Kristal Kalsium Oksalat (Bentuk Amplop)', clue: 'Kristal oktahedral bening menyerupai amplop surat pada sedimen urin — khas nefrolitiasis kalsium oksalat & intoksikasi etilen glikol!', dx: 'Kristal Kalsium Oksalat', opts: ['Kristal Kalsium Oksalat', 'Kristal Triple Fosfat (Tutup Peti)', 'Kristal Asam Urat', 'Silinder Hialin'], tx: 'Hidrasi adekuat ≥2,5 L/hari; bila asidosis metabolik berat + osmolar gap tinggi → curiga intoksikasi etilen glikol!' },
    { id: 'sp_helm', dept: 'Mikroskopi PK', svg: 'helminth', title: 'Telur Ascaris (Kortikasi) vs Trichuris (Tempayan)', clue: 'Kiri: telur bulat cokelat berdinding tebal berbenjol (Ascaris lumbricoides). Kanan: bentuk tempayan dengan 2 sumbat kutub (Trichuris trichiura).', dx: 'Ascaris & Trichuris (STH)', opts: ['Ascaris & Trichuris (STH)', 'Taenia & Schistosoma', 'Enterobius Vermicularis', 'Giardia Lamblia'], tx: 'Albendazol 400 mg dosis tunggal (Ascaris) atau 400 mg/hari selama 3 hari (Trichuris) + edukasi PHBS.' },
    { id: 'sp_mal', dept: 'Mikroskopi PK', svg: 'malaria', title: 'Plasmodium falciparum (Ring Ganda & Gametosit Pisang)', clue: 'Eritrosit ukuran normal berisi multiple ring forms (accole/headphone) + gametosit berbentuk bulan sabit/pisang.', dx: 'Malaria Falciparum', opts: ['Malaria Falciparum', 'Malaria Vivax (Schuffner)', 'Babesiosis', 'Filariasis'], tx: 'DHP (Dihidroartemisinin-Piperakuin) 3 hari + Primakuin 0,25 mg/kg hari ke-1 (bila berat: Artesunat IV 2,4 mg/kg; <20 kg: 3,0 mg/kg!).' },
    { id: 'sp_thal', dept: 'Mikroskopi PK', svg: 'target_cell', title: 'Sel Target & Hipokrom Mikrositik (Thalassemia)', clue: 'Eritrosit pucat kecil dengan titik hemoglobin sentral menyerupai papan panah (target cell / codocyte) + Mentzer index <13.', dx: 'Thalassemia (atau Penyakit Hati)', opts: ['Thalassemia (atau Penyakit Hati)', 'Anemia Megaloblastik', 'Sferositosis Herediter', 'Leukemia Akut'], tx: 'Konfirmasi Elektroforesis Hb / HPLC & profil besi (feritin/TIBC) — JANGAN beri preparat besi rutin bila feritin normal/tinggi!' },
    { id: 'sp_aml', dept: 'Mikroskopi PK', svg: 'auer_rod', title: 'Mieloblas dengan Auer Rod (AML)', clue: 'Sel blas besar berinti kromatin halus dengan nukleoli prominen + inklusi sitoplasma berbentuk jarum merah (Auer rod).', dx: 'Leukemia Mieloid Akut (AML)', opts: ['Leukemia Mieloid Akut (AML)', 'Leukemia Limfoblastik Akut (ALL)', 'CML Fase Kronis', 'Reaksi Leukemoid'], tx: 'Patognomonik AML (terutama APL M3 bila faggot cells + DIC → segera rujuk hemato-onkologi untuk ATRA + suportif!).' }
  ];

  /* ── DATA #7: OFFICIAL UKMPPD / SKDI 2026 CLINICAL STASE LIST ──────────── */
  const PLANNER_DEPTS = [
    'Ilmu Penyakit Dalam',
    'Ilmu Kesehatan Anak',
    'Ilmu Obstetri dan Ginekologi',
    'Ilmu Penyakit Bedah',
    'Ilmu Penyakit Saraf',
    'Ilmu Kedokteran Jiwa',
    'Ilmu Kesehatan Kulit dan Kelamin',
    'Ilmu Kesehatan Mata',
    'Ilmu Kes Telinga Hidung & Tenggorokan',
    'Ilmu Anestesi',
    'Ilmu Radiologi',
    'Ilmu Kedokteran Forensik',
    'Ilmu Kesehatan Masyarakat',
    'Ilmu Kedokteran Keluarga',
    'Kardiologi',
    'Respirasi / Pulmonologi',
    'Patologi Klinik'
  ];

  function normalizePlannerDept(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    const norm = window.CLINED_COASS_SKDI_2026?.normalizeDept ? window.CLINED_COASS_SKDI_2026.normalizeDept(s) : s;
    const exact = PLANNER_DEPTS.find(p => p.toLowerCase() === norm.toLowerCase() || p.toLowerCase() === s.toLowerCase());
    if (exact) return exact;
    const low = `${s} ${norm}`.toLowerCase();
    if (/\b(kardio|jantung|cardio)/.test(low)) return 'Kardiologi';
    if (/\b(respirasi|pulmo|paru)/.test(low)) return 'Respirasi / Pulmonologi';
    if (/\b(patologi klinik|pk\b|mikroskopi)/.test(low)) return 'Patologi Klinik';
    if (/\b(anak\b|pediatri|ika\b|neonat)/.test(low)) return 'Ilmu Kesehatan Anak';
    if (/\b(obgyn|obstetri|ginekologi|kandungan|kebidanan)/.test(low)) return 'Ilmu Obstetri dan Ginekologi';
    if (/\b(bedah|surgery|orto|urologi)/.test(low)) return 'Ilmu Penyakit Bedah';
    if (/\b(saraf|neuro)/.test(low)) return 'Ilmu Penyakit Saraf';
    if (/\b(jiwa|psikiatri)/.test(low)) return 'Ilmu Kedokteran Jiwa';
    if (/\b(kulit|kelamin|dermato|dve?\b)/.test(low)) return 'Ilmu Kesehatan Kulit dan Kelamin';
    if (/\b(mata\b|oftalmo)/.test(low)) return 'Ilmu Kesehatan Mata';
    if (/\b(tht|telinga|hidung|tenggorok)/.test(low)) return 'Ilmu Kes Telinga Hidung & Tenggorokan';
    if (/\b(anestesi|icu\b|igd\b|gawat)/.test(low)) return 'Ilmu Anestesi';
    if (/\b(radiologi|rontgen|ct\b)/.test(low)) return 'Ilmu Radiologi';
    if (/\b(forensik|bioetik|medikolegal)/.test(low)) return 'Ilmu Kedokteran Forensik';
    if (/\b(kedkel|keluarga)/.test(low)) return 'Ilmu Kedokteran Keluarga';
    if (/\b(ikm\b|masyarakat|komunitas|epidemiologi)/.test(low)) return 'Ilmu Kesehatan Masyarakat';
    if (/\b(ipd\b|penyakit dalam|interna)/.test(low)) return 'Ilmu Penyakit Dalam';
    return null;
  }

  function getShuffledSpotOpts(c) {
    const arr = Array.isArray(c?.opts) ? c.opts.slice() : [];
    if (arr.length <= 1) return arr;
    let h = 2166136261;
    const key = String(c?.id || c?.dx || 'spot');
    for (let i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    for (let i = arr.length - 1; i > 0; i--) {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      const j = h % (i + 1);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /* ── STORAGE HELPERS ────────────────────────────────────────────────── */
  function readSpotStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(SPOT_KEY) || 'null');
      if (raw && typeof raw === 'object') return { mastered: raw.mastered || {}, quizCorrect: Number(raw.quizCorrect) || 0, quizTotal: Number(raw.quizTotal) || 0, updatedAt: raw.updatedAt || 0 };
    } catch {}
    return { mastered: {}, quizCorrect: 0, quizTotal: 0, updatedAt: 0 };
  }

  function saveSpotStore(st) {
    try {
      st.updatedAt = Date.now();
      localStorage.setItem(SPOT_KEY, JSON.stringify(st));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }

  function readPlannerStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(PLANNER_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch {}
    const defExam = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    return {
      examDate: defExam,
      hoursPerDay: 3,
      questionsPerDay: 40,
      focusMode: 'both', // 'both' | 'cbt' | 'osce'
      checkedDays: {},
      updatedAt: 0
    };
  }

  function savePlannerStore(st) {
    try {
      st.updatedAt = Date.now();
      localStorage.setItem(PLANNER_KEY, JSON.stringify(st));
      (window.CLINED_ONLINE_SYNC?.markDirty || window.CLINED_ONLINE_SYNC?.schedulePush)?.();
    } catch {}
  }

  /* ── LIVE PERFORMANCE ANALYTICS FOR UKMPPD PLANNER ──────────────────── */
  function computeUkmppdReadiness(plan) {
    let ukProg = {};
    let osceHist = [];
    try { ukProg = JSON.parse(localStorage.getItem('clined_coass_ukmppd_prog_v1') || '{}') || {}; } catch {}
    try { osceHist = JSON.parse(localStorage.getItem('clined_coass_osce_hist_v1') || '[]') || []; } catch {}

    const deptStats = {};
    PLANNER_DEPTS.forEach(d => { deptStats[d] = { right: 0, total: 0 }; });

    // Build qid -> dept lookup from loaded UKMPPD bank (for real clined_coass_ukmppd_prog_v1.items)
    const qDeptById = new Map();
    try {
      const allQs = window.CLINED_COASS_LEARNING?.getAllUkmppdQuestions?.() || [];
      for (const q of allQs) {
        if (q && q.id) qDeptById.set(String(q.id), q.dept || q.department || '');
      }
    } catch {}

    let totalRight = 0, totalDone = 0;
    const seenIds = new Set();
    const recordEntry = (qid, isOk, rawDept) => {
      if (qid && seenIds.has(qid)) return;
      if (qid) seenIds.add(qid);
      totalDone += 1;
      if (isOk) totalRight += 1;
      const matched = normalizePlannerDept(rawDept || (qid ? qDeptById.get(qid) : ''));
      if (matched && deptStats[matched]) {
        deptStats[matched].total += 1;
        if (isOk) deptStats[matched].right += 1;
      }
    };

    // 1. Primary canonical store: ukProg.items ({ [qid]: { ok: boolean, dept?: string } })
    const itemsMap = ukProg.items && typeof ukProg.items === 'object' ? ukProg.items : {};
    for (const [qid, rec] of Object.entries(itemsMap)) {
      if (!rec || typeof rec !== 'object' || typeof rec.ok !== 'boolean') continue;
      recordEntry(String(qid), rec.ok, rec.dept);
    }

    // 2. Fallback / test format: ukProg.answered ({ [qid]: { correct: boolean, dept?: string } })
    const answeredMap = ukProg.answered && typeof ukProg.answered === 'object' ? ukProg.answered : {};
    for (const [qid, entry] of Object.entries(answeredMap)) {
      if (!entry || typeof entry !== 'object') continue;
      const isOk = typeof entry.correct === 'boolean' ? entry.correct : Boolean(entry.ok);
      recordEntry(String(qid), isOk, entry.dept);
    }

    const cbtAcc = totalDone > 0 ? Math.round((totalRight / totalDone) * 100) : 0;
    const osceAvg = osceHist.length ? Math.round(osceHist.reduce((a, x) => a + (Number(x.pct) || 0), 0) / osceHist.length) : 0;

    // Sort depts: weakest accuracy first (or untouched depts with 0 done prioritized after low-accuracy ones)
    const ranked = PLANNER_DEPTS.map(dept => {
      const s = deptStats[dept];
      const acc = s.total > 0 ? Math.round((s.right / s.total) * 100) : null;
      const priorityScore = acc !== null ? acc : 52; // untouched = medium-high priority
      return { dept, right: s.right, total: s.total, acc, priorityScore };
    }).sort((a, b) => a.priorityScore - b.priorityScore);

    const examMs = Date.parse(`${String(plan.examDate || '').slice(0, 10)}T00:00:00Z`);
    const daysLeft = Number.isFinite(examMs) ? Math.max(0, Math.ceil((examMs - Date.now()) / 86400000)) : 60;
    const phase = daysLeft <= 14
      ? { name: 'Fase Final & Tryout Penuh (H-14 s.d. H-1)', desc: 'Fokus Tryout CBT 150 soal berwaktu, Circuit OSCE 6–10 stasiun, dan review Clinical Pearls / Red Flags.', tone: 'red' }
      : (daysLeft <= 45
        ? { name: 'Fase Intensif Stase Terlemah (H-45 s.d. H-15)', desc: 'Kejar ketertinggalan di 6 stase akurasi terendah + latihan baca EKG/Radiologi & resep Fornas setiap hari.', tone: 'amber' }
        : { name: 'Fase Fondasi & Cakupan Merata (H-90 s.d. H-46)', desc: 'Sisir seluruh bidang klinis UKMPPD secara merata, bangun bank Clinical Pearls, & mulai latihan OSCE rutin.', tone: 'green' });

    // Generate 7-day rolling schedule prioritizing weakest depts
    const qDay = Math.max(10, Math.min(200, Number(plan.questionsPerDay) || 40));
    const hrs = Math.max(1, Math.min(12, Number(plan.hoursPerDay) || 3));
    const schedule = Array.from({ length: 7 }, (_, i) => {
      const dObj = new Date(Date.now() + i * 86400000);
      const iso = dObj.toISOString().slice(0, 10);
      const dayLbl = dObj.toLocaleDateString('id-ID', { weekday: 'short', day: '2-digit', month: 'short' });
      const primary = ranked[i % ranked.length];
      const secondary = ranked[(i + 5) % ranked.length];
      const isTryoutDay = i === 6;
      const task = isTryoutDay
        ? `Tryout CBT Campuran (${Math.min(150, qDay * 2)} soal berwaktu) + Evaluasi Salah + 2 Stasiun OSCE`
        : (plan.focusMode === 'osce'
          ? `2 Stasiun OSCE (${primary.dept}) + 1 Latihan SBAR/Resep + ${Math.round(qDay * 0.5)} Soal ${primary.dept}`
          : (plan.focusMode === 'cbt'
            ? `${qDay} Soal UKMPPD (${primary.dept} & ${secondary.dept}) + Review Spaced Repetition`
            : `${qDay} Soal ${primary.dept} (${Math.round(hrs * 60 * 0.6)} mnt) + 1 Stasiun OSCE / Atlas Visual (${secondary.dept})`));
      return { iso, dayLbl, dept: isTryoutDay ? 'ALL' : primary.dept, task, isTryoutDay };
    });

    const cbtPassLikely = totalDone >= 50 && cbtAcc >= 66;
    return { totalDone, totalRight, cbtAcc, osceAvg, osceCount: osceHist.length, daysLeft, phase, ranked, schedule, cbtPassLikely };
  }

  /* ── DATA #8: RADAR KOMPETENSI 16 STASE (SEMUA STASE SELAIN RUHUL ISLAM, KUD & KUK) ── */
  const RADAR_EXCLUDED_DEPTS = [
    'Kepaniteraan Umum Dasar',
    'Ruhul Islam',
    'Kepaniteraan Umum Komprehensif'
  ];
  const RADAR_EXCLUDED_SET = new Set(RADAR_EXCLUDED_DEPTS);

  const RADAR_STASES = [
    { dept: 'Ilmu Penyakit Dalam', short: 'IPD', sks: 4, type: 'Mayor' },
    { dept: 'Ilmu Penyakit Saraf', short: 'Saraf', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kedokteran Jiwa', short: 'Jiwa', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kesehatan Anak', short: 'Anak', sks: 4, type: 'Mayor' },
    { dept: 'Ilmu Kesehatan Kulit dan Kelamin', short: 'Kulit/DV', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Radiologi', short: 'Radiologi', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Penyakit Bedah', short: 'Bedah', sks: 4, type: 'Mayor' },
    { dept: 'Ilmu Kesehatan Mata', short: 'Mata', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kes Telinga Hidung & Tenggorokan', short: 'THT-KL', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Obstetri dan Ginekologi', short: 'Obgyn', sks: 4, type: 'Mayor' },
    { dept: 'Ilmu Anestesi', short: 'Anestesi', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kedokteran Forensik', short: 'Forensik', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kesehatan Masyarakat', short: 'IKM', sks: 2, type: 'Minor' },
    { dept: 'Ilmu Kedokteran Keluarga', short: 'KedKel', sks: 2, type: 'Minor' },
    { dept: 'Elektif', short: 'Elektif', sks: 2, type: 'Pendukung' },
    { dept: 'Tugas Akhir', short: 'Tugas Akhir', sks: 2, type: 'Akademik' }
  ];

  const RADAR_MODES = [
    { id: 'composite', label: 'Komposit', hint: 'Gabungan UKMPPD CBT, Materi & Drill, serta SKDI & Rotasi', tone: 'green' },
    { id: 'cbt', label: 'UKMPPD CBT', hint: 'Akurasi jawaban Bank Soal UKMPPD per stase (target ≥66%)', tone: 'sky' },
    { id: 'materi', label: 'Materi & Drill', hint: 'Penguasaan Panduan Kasus, Guideline Resmi & Flash-Drill', tone: 'violet' },
    { id: 'skdi', label: 'SKDI & Stase', hint: 'Logbook Penyakit SKDI 2026 & status rotasi stase', tone: 'amber' }
  ];

  function normalizeRadarStase(raw) {
    const s = String(raw || '').trim();
    if (!s) return null;
    const rawLow = s.toLowerCase();
    if (/\b(ruhul\s*islam|kud|kuk|panum|kepaniteraan umum dasar|kepaniteraan umum komprehensif)\b/.test(rawLow)) return null;
    const norm = window.CLINED_COASS_SKDI_2026?.normalizeDept ? window.CLINED_COASS_SKDI_2026.normalizeDept(s) : s;
    if (RADAR_EXCLUDED_SET.has(norm) || RADAR_EXCLUDED_SET.has(s)) return null;
    const exact = RADAR_STASES.find(st => st.dept.toLowerCase() === norm.toLowerCase() || st.dept.toLowerCase() === rawLow);
    if (exact) return exact.dept;
    const low = `${rawLow} ${String(norm || '').toLowerCase()}`;
    if (/\b(elektif)\b/.test(low)) return 'Elektif';
    if (/\b(tugas akhir|ta|skripsi|karya tulis)\b/.test(low)) return 'Tugas Akhir';
    if (/\b(kardio|jantung|cardio|respirasi|pulmo|paru|patologi klinik|mikroskopi|ipd|penyakit dalam|interna)\b/.test(low)) return 'Ilmu Penyakit Dalam';
    const planner = normalizePlannerDept(s);
    if (planner === 'Kardiologi' || planner === 'Respirasi / Pulmonologi' || planner === 'Patologi Klinik') return 'Ilmu Penyakit Dalam';
    if (planner && RADAR_STASES.some(st => st.dept === planner)) return planner;
    return null;
  }

  function computeStaseRadar(ctx = {}) {
    const mode = RADAR_MODES.some(m => m.id === ui.radarMode) ? ui.radarMode : 'composite';

    // 1. UKMPPD CBT accuracy per stase
    let ukProg = {};
    try { ukProg = JSON.parse(localStorage.getItem('clined_coass_ukmppd_prog_v1') || '{}') || {}; } catch {}
    const cbtByDept = {};
    const qLookup = new Map();
    try {
      const qs = window.CLINED_COASS_LEARNING?.getAllUkmppdQuestions?.() || [];
      for (const q of qs) qLookup.set(String(q.id), q.dept || '');
    } catch {}
    const ukItems = (ukProg && typeof ukProg.items === 'object' && ukProg.items) ? ukProg.items : {};
    const ukAnswered = (ukProg && typeof ukProg.answered === 'object' && ukProg.answered) ? ukProg.answered : {};
    const mergedUk = { ...ukAnswered, ...ukItems };
    for (const [qid, item] of Object.entries(mergedUk)) {
      if (!item || typeof item !== 'object') continue;
      const isBool = typeof item.ok === 'boolean' || typeof item.correct === 'boolean';
      if (!isBool) continue;
      const rawDept = item.dept || item.stase || qLookup.get(String(qid)) || '';
      const dept = normalizeRadarStase(rawDept);
      if (!dept) continue;
      if (!cbtByDept[dept]) cbtByDept[dept] = { total: 0, right: 0 };
      cbtByDept[dept].total += 1;
      if (item.ok === true || item.correct === true) cbtByDept[dept].right += 1;
    }

    // 2. Study Mastery (Cases + Guidelines) & Flash-Drill per stase
    let studyMastery = { cases: {}, gl: {} };
    try {
      const raw = JSON.parse(localStorage.getItem('clined_coass_study_mastery_v1') || '{}');
      studyMastery = {
        cases: raw && typeof raw.cases === 'object' && raw.cases ? raw.cases : {},
        gl: raw && typeof raw.gl === 'object' && raw.gl ? raw.gl : {}
      };
    } catch {}
    let drillItems = {};
    try {
      const raw = JSON.parse(localStorage.getItem('clined_coass_drill_prog_v1') || '{}');
      drillItems = raw && typeof raw.items === 'object' && raw.items ? raw.items : {};
    } catch {}

    const matByDept = {};
    for (const st of RADAR_STASES) {
      matByDept[st.dept] = { casesDone: 0, casesTotal: 0, glDone: 0, glTotal: 0, drillDone: 0, drillTotal: 0 };
    }
    for (const t of (window.CLINED_COASS_CLINICAL?.TOPICS || [])) {
      const d = normalizeRadarStase(t.department || t.dept);
      if (!d || !matByDept[d]) continue;
      matByDept[d].casesTotal += 1;
      if (studyMastery.cases[t.id]) matByDept[d].casesDone += 1;
    }
    for (const g of (window.CLINED_COASS_GUIDELINES?.ITEMS || [])) {
      const d = normalizeRadarStase(g.dept);
      if (!d || !matByDept[d]) continue;
      matByDept[d].glTotal += 1;
      if (studyMastery.gl[g.id]) matByDept[d].glDone += 1;
    }
    for (const dr of (window.CLINED_COASS_ROTATION?.FLASH_DRILLS || [])) {
      const d = normalizeRadarStase(dr.dept);
      if (!d || !matByDept[d]) continue;
      matByDept[d].drillTotal += 1;
      if (drillItems[dr.id]?.level === 'hafal') matByDept[d].drillDone += 1;
    }

    // 3. SKDI 2026 Logbook & Rotation status per stase
    const skdiTotalByDept = {};
    const skdiDoneByDept = {};
    const skillDeptByCode = new Map();
    for (const sk of (window.CLINED_COASS_SKDI_2026?.ALL_SKILLS || [])) {
      const d = normalizeRadarStase(sk.dept);
      if (!d) continue;
      skdiTotalByDept[d] = (skdiTotalByDept[d] || 0) + 1;
      if (sk.code) skillDeptByCode.set(String(sk.code), d);
    }
    const skdiLogs = Array.isArray(ctx.skdiLogs) ? ctx.skdiLogs : [];
    for (const log of skdiLogs) {
      if (!log || log.deleted_at) continue;
      const code = String(log.skdi_code || log.skill_code || '').trim();
      const d = normalizeRadarStase(log.department || log.dept || (code ? skillDeptByCode.get(code) : ''));
      if (!d) continue;
      if (!skdiDoneByDept[d]) skdiDoneByDept[d] = new Set();
      skdiDoneByDept[d].add(code || String(log.id || log.title || Math.random()));
    }

    const rotByDept = {};
    for (const r of (Array.isArray(ctx.coassRotations) ? ctx.coassRotations : [])) {
      const d = normalizeRadarStase(r.department);
      if (!d) continue;
      if (!rotByDept[d] || String(r.updated_at || '') >= String(rotByDept[d].updated_at || '')) {
        rotByDept[d] = r;
      }
    }
    const activeRoomDept = normalizeRadarStase(ctx.activeRoom?.department || '');

    const axes = RADAR_STASES.map(st => {
      const cbt = cbtByDept[st.dept] || { total: 0, right: 0 };
      const cbtPct = cbt.total > 0 ? Math.round((cbt.right / cbt.total) * 100) : null;
      const mat = matByDept[st.dept];
      const matTotal = mat.casesTotal + mat.glTotal + mat.drillTotal;
      const matDone = mat.casesDone + mat.glDone + mat.drillDone;
      const materiPct = matTotal > 0 ? Math.round((matDone / matTotal) * 100) : 0;

      const skdiTotal = skdiTotalByDept[st.dept] || 0;
      const skdiDone = skdiDoneByDept[st.dept] ? skdiDoneByDept[st.dept].size : 0;
      const skdiLogPct = skdiTotal > 0 ? Math.min(100, Math.round((skdiDone / skdiTotal) * 100)) : 0;
      const rotStatus = rotByDept[st.dept]?.status || (activeRoomDept === st.dept ? 'active' : 'upcoming');
      const rotFloor = rotStatus === 'completed' ? 85 : (rotStatus === 'active' ? 40 : 0);
      const skdiPct = Math.min(100, Math.max(skdiLogPct, rotFloor));

      const compositePct = cbtPct !== null
        ? Math.round(cbtPct * 0.45 + materiPct * 0.30 + skdiPct * 0.25)
        : Math.round(materiPct * 0.55 + skdiPct * 0.45);

      const value = mode === 'cbt'
        ? (cbtPct !== null ? cbtPct : 0)
        : (mode === 'materi' ? materiPct : (mode === 'skdi' ? skdiPct : compositePct));

      return {
        dept: st.dept,
        short: st.short,
        sks: st.sks,
        type: st.type,
        cbtRight: cbt.right,
        cbtTotal: cbt.total,
        cbtPct,
        casesDone: mat.casesDone,
        casesTotal: mat.casesTotal,
        glDone: mat.glDone,
        glTotal: mat.glTotal,
        drillDone: mat.drillDone,
        drillTotal: mat.drillTotal,
        materiPct,
        skdiDone,
        skdiTotal,
        rotStatus,
        skdiPct,
        compositePct,
        value
      };
    });

    const avgScore = Math.round(axes.reduce((s, a) => s + a.value, 0) / axes.length);
    const activeCount = axes.filter(a => a.value > 0).length;
    const sortedDesc = [...axes].sort((a, b) => b.value - a.value || b.cbtTotal - a.cbtTotal);
    const sortedAsc = [...axes].sort((a, b) => a.value - b.value || a.cbtTotal - b.cbtTotal);
    return {
      mode,
      axes,
      avgScore,
      activeCount,
      strongest: sortedDesc[0],
      weakest: sortedAsc[0],
      activeRoomDept
    };
  }

  function renderStaseRadarSvg(data, selectedDept) {
    const axes = data.axes || [];
    const n = axes.length;
    const cx = 280;
    const cy = 228;
    const maxR = 144;
    const minVisualR = 8;
    const labelR = 172;
    const angleFor = idx => (-Math.PI / 2) + (idx * 2 * Math.PI / n);
    const pt = (idx, r) => {
      const a = angleFor(idx);
      return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)];
    };
    const polyPts = r => axes.map((_, i) => pt(i, r).join(',')).join(' ');

    const rings = [25, 50, 75, 100].map(pct => {
      const r = (maxR * pct) / 100;
      const outerCls = pct === 100 ? ' is-outer' : '';
      return `<polygon class="coass-radar-ring${outerCls}" points="${polyPts(r)}"/>`;
    }).join('');

    const showPassRing = data.mode === 'cbt' || data.mode === 'composite';
    const passRing = showPassRing
      ? `<polygon class="coass-radar-pass-ring" points="${polyPts((maxR * 66) / 100)}"/>`
      : '';

    const spokes = axes.map((_, i) => {
      const [x, y] = pt(i, maxR);
      return `<line class="coass-radar-spoke" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"/>`;
    }).join('');

    const ticks = [25, 50, 75, 100].map(pct => {
      const y = +(cy - (maxR * pct) / 100 + 3).toFixed(1);
      return `<text class="coass-radar-tick" x="${cx + 5}" y="${y}">${pct}%</text>`;
    }).join('');

    const dataPts = axes.map((a, i) => {
      const r = a.value > 0 ? Math.max(minVisualR, (maxR * a.value) / 100) : minVisualR;
      return pt(i, r);
    });
    const dataPoly = dataPts.map(p => p.join(',')).join(' ');
    const modeObj = RADAR_MODES.find(m => m.id === data.mode) || RADAR_MODES[0];

    const dotsAndLabels = axes.map((a, i) => {
      const [dx, dy] = dataPts[i];
      const ang = angleFor(i);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const lx = +(cx + labelR * cos).toFixed(1);
      const ly = +(cy + labelR * sin).toFixed(1);
      const anchor = Math.abs(cos) < 0.14 ? 'middle' : (cos > 0 ? 'start' : 'end');
      const yShift = sin < -0.85 ? -4 : (sin > 0.85 ? 10 : 3);
      const isSel = a.dept === selectedDept;
      const isMajor = a.type === 'Mayor';
      return `<g class="coass-radar-axis-hit ${isSel ? 'is-selected' : ''} ${isMajor ? 'is-major' : ''}" data-coass-act="radar-select-stase" data-dept="${esc(a.dept)}" role="button" tabindex="0" aria-label="${esc(a.dept)} ${a.value}%">
        ${isSel ? `<circle class="coass-radar-dot-halo" cx="${dx}" cy="${dy}" r="9"/>` : ''}
        <circle class="coass-radar-dot ${a.value >= 66 ? 'is-pass' : (a.value > 0 ? 'is-mid' : 'is-zero')}" cx="${dx}" cy="${dy}" r="${isSel ? '5.2' : '3.8'}"/>
        <text class="coass-radar-lbl" x="${lx}" y="${+(ly + yShift).toFixed(1)}" text-anchor="${anchor}">${esc(a.short)} <tspan class="coass-radar-lbl-val">${a.value}%</tspan></text>
      </g>`;
    }).join('');

    return `<svg class="coass-radar-svg is-tone-${esc(modeObj.tone)}" viewBox="0 0 560 456" role="img" aria-label="Grafik radar kompetensi 16 stase Co-Ass tanpa Ruhul Islam, KUD, dan KUK">
      ${rings}
      ${passRing}
      ${spokes}
      ${ticks}
      <polygon class="coass-radar-area" points="${dataPoly}"/>
      ${dotsAndLabels}
    </svg>`;
  }

  function renderStaseRadarCard(ctx = {}, opts = {}) {
    const data = computeStaseRadar(ctx);
    const defaultDept = (ui.radarSelectedDept && RADAR_STASES.some(s => s.dept === ui.radarSelectedDept))
      ? ui.radarSelectedDept
      : (data.activeRoomDept || data.weakest?.dept || RADAR_STASES[0].dept);
    const sel = data.axes.find(a => a.dept === defaultDept) || data.axes[0];
    const modeObj = RADAR_MODES.find(m => m.id === data.mode) || RADAR_MODES[0];
    const rotLbl = sel.rotStatus === 'completed' ? 'Lulus' : (sel.rotStatus === 'active' ? 'Berjalan' : 'Belum');
    const rotCls = sel.rotStatus === 'completed' ? 'coass-badge-green' : (sel.rotStatus === 'active' ? 'coass-badge-blue' : 'coass-badge-slate');
    const wrapCls = opts.embedded ? 'coass-list-item coass-radar-card is-embedded' : 'coass-radar-card';

    return `<section class="${wrapCls}" aria-label="Grafik Radar Kompetensi 16 Stase">
      <div class="coass-radar-head">
        <div>
          <b>${duo('analytics-chart', 18, 'coass-ico')} Radar Kompetensi 16 Stase</b>
          <small>Grafik poligon seluruh stase klinik &amp; akademik (kecuali Ruhul Islam, KUD &amp; KUK) — ketuk titik stase untuk detail.</small>
        </div>
        <span class="coass-badge ${data.avgScore >= 66 ? 'coass-badge-green' : (data.avgScore > 0 ? 'coass-badge-amber' : 'coass-badge-slate')}">Rata-rata ${data.avgScore}%</span>
      </div>

      <div class="coass-pill-row coass-radar-modes">
        ${RADAR_MODES.map(m => `<button type="button" class="coass-pill-btn ${data.mode === m.id ? 'active' : ''}" data-coass-act="radar-mode" data-mode="${esc(m.id)}">${esc(m.label)}</button>`).join('')}
      </div>
      <div class="coass-radar-hint">${esc(modeObj.hint)}${(data.mode === 'cbt' || data.mode === 'composite') ? ' · Garis putus-putus = batas lulus 66%.' : ''}</div>

      <div class="coass-radar-layout">
        <div class="coass-radar-canvas">
          ${renderStaseRadarSvg(data, sel.dept)}
        </div>

        <div class="coass-radar-side">
          <div class="coass-radar-detail">
            <div class="coass-radar-detail-head">
              <div>
                <div class="coass-radar-detail-title">${esc(sel.dept)}</div>
                <div class="coass-radar-detail-meta">
                  <span class="coass-badge">${esc(sel.type)} · ${sel.sks} SKS</span>
                  <span class="coass-badge ${rotCls}">Rotasi: ${rotLbl}</span>
                </div>
              </div>
              <div class="coass-radar-score-big ${sel.value >= 66 ? 'is-pass' : (sel.value > 0 ? 'is-mid' : '')}">${sel.value}%</div>
            </div>

            <div class="coass-radar-bars">
              <div class="coass-radar-bar-row">
                <span>UKMPPD CBT</span>
                <span class="coass-radar-bar-track"><span class="coass-radar-bar-fill is-sky" style="width:${sel.cbtPct !== null ? sel.cbtPct : 0}%"></span></span>
                <b>${sel.cbtPct !== null ? `${sel.cbtPct}% (${sel.cbtRight}/${sel.cbtTotal})` : 'Belum'}</b>
              </div>
              <div class="coass-radar-bar-row">
                <span>Kasus &amp; Guideline</span>
                <span class="coass-radar-bar-track"><span class="coass-radar-bar-fill is-violet" style="width:${(sel.casesTotal + sel.glTotal) ? Math.round(((sel.casesDone + sel.glDone) / (sel.casesTotal + sel.glTotal)) * 100) : 0}%"></span></span>
                <b>${sel.casesDone + sel.glDone}/${sel.casesTotal + sel.glTotal}</b>
              </div>
              <div class="coass-radar-bar-row">
                <span>Flash-Drill</span>
                <span class="coass-radar-bar-track"><span class="coass-radar-bar-fill is-green" style="width:${sel.drillTotal ? Math.round((sel.drillDone / sel.drillTotal) * 100) : 0}%"></span></span>
                <b>${sel.drillDone}/${sel.drillTotal}</b>
              </div>
              <div class="coass-radar-bar-row">
                <span>Logbook SKDI</span>
                <span class="coass-radar-bar-track"><span class="coass-radar-bar-fill is-amber" style="width:${sel.skdiPct}%"></span></span>
                <b>${sel.skdiDone}/${sel.skdiTotal}</b>
              </div>
            </div>

            <div class="coass-row-actions coass-radar-actions">
              <button type="button" class="coass-btn coass-btn-sm" data-coass-act="coass-jump-stase" data-target="ukmppd" data-dept="${esc(sel.dept)}">Soal UKMPPD ›</button>
              <button type="button" class="coass-btn coass-btn-blue coass-btn-sm" data-coass-act="coass-jump-stase" data-target="mod09" data-dept="${esc(sel.dept)}">Kasus ›</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="coass-jump-stase" data-target="drill" data-dept="${esc(sel.dept)}">Flash-Drill ›</button>
              <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="coass-jump-stase" data-target="guidelines" data-dept="${esc(sel.dept)}">Guideline ›</button>
            </div>
          </div>

          <div class="coass-radar-summary">
            <button type="button" class="coass-radar-sum-item is-strong" data-coass-act="radar-select-stase" data-dept="${esc(data.strongest.dept)}">
              <small>Terkuat</small>
              <b>${esc(data.strongest.short)} · ${data.strongest.value}%</b>
            </button>
            <button type="button" class="coass-radar-sum-item is-weak" data-coass-act="radar-select-stase" data-dept="${esc(data.weakest.dept)}">
              <small>Perlu Fokus</small>
              <b>${esc(data.weakest.short)} · ${data.weakest.value}%</b>
            </button>
            <div class="coass-radar-sum-item">
              <small>Stase Aktif</small>
              <b>${data.activeCount}/16 Stase</b>
            </div>
          </div>
        </div>
      </div>

      <div class="coass-radar-chips" aria-label="Pilih stase di grafik radar">
        ${data.axes.map(a => `<button type="button" class="coass-radar-chip ${a.dept === sel.dept ? 'is-selected' : ''} ${a.value >= 66 ? 'is-pass' : ''}" data-coass-act="radar-select-stase" data-dept="${esc(a.dept)}">${esc(a.short)} <span>${a.value}%</span></button>`).join('')}
      </div>
    </section>`;
  }

  /* ── UI STATE ───────────────────────────────────────────────────────── */
  const ui = {
    spotMode: 'atlas', // 'atlas' | 'quiz'
    spotDept: 'ALL',
    spotRecall: false,
    spotRevealed: {},
    spotFocusId: '',
    quizIdx: 0,
    quizPicked: null,
    radarMode: 'composite', // 'composite' | 'cbt' | 'materi' | 'skdi'
    radarSelectedDept: ''
  };

  function focusSpotCase(id) {
    const found = SPOT_CASES.find(c => c.id === id);
    if (!found) return;
    ui.spotMode = 'atlas';
    ui.spotDept = found.dept;
    ui.spotRecall = false;
    ui.spotFocusId = found.id;
  }

  function getSpotSummary() {
    const st = readSpotStore();
    const mastered = SPOT_CASES.filter(c => st.mastered[c.id]).length;
    return { mastered, total: SPOT_CASES.length, quizCorrect: st.quizCorrect, quizTotal: st.quizTotal };
  }

  /* ── VIEW #5: ATLAS VISUAL SPOT-DIAGNOSIS ─────────────────────────────── */
  function renderSpotAtlasView() {
    const store = readSpotStore();
    const depts = ['ALL', ...new Set(SPOT_CASES.map(c => c.dept))];
    const list = SPOT_CASES.filter(c => ui.spotDept === 'ALL' || c.dept === ui.spotDept);
    const masteredCnt = SPOT_CASES.filter(c => store.mastered[c.id]).length;
    const pct = Math.round((masteredCnt / SPOT_CASES.length) * 100);

    const quizCase = list[ui.quizIdx % Math.max(1, list.length)] || SPOT_CASES[0];
    const shuffledOpts = getShuffledSpotOpts(quizCase);

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-spot-atlas', 26, 'coass-ico coass-ico-lg')} Atlas Visual Spot-Diagnosis (Kulit, Mata, THT, PK)</h3>
          <small>${SPOT_CASES.length} ilustrasi klinis khas SKDI 4A offline — Mode Atlas Active Recall &amp; Mode Kuis Spot-Diagnosis.</small>
        </div>
        <span class="coass-badge coass-badge-green">Dikuasai: ${masteredCnt}/${SPOT_CASES.length} (${pct}%)</span>
      </div>

      <div class="coass-seg-tabs" role="tablist">
        <button type="button" class="coass-seg-btn ${ui.spotMode === 'atlas' ? 'active' : ''}" data-coass-act="spot-mode" data-mode="atlas">Mode Atlas Visual (${SPOT_CASES.length})</button>
        <button type="button" class="coass-seg-btn ${ui.spotMode === 'quiz' ? 'active' : ''}" data-coass-act="spot-mode" data-mode="quiz">Mode Kuis Spot-Diagnosis</button>
      </div>

      <div class="coass-subnav" style="margin-bottom:10px">
        ${depts.map(d => `<button type="button" class="coass-pill-btn ${ui.spotDept === d ? 'active' : ''}" data-coass-act="spot-dept" data-dept="${esc(d)}">${d === 'ALL' ? 'Semua Bidang' : esc(d)}</button>`).join('')}
      </div>

      ${ui.spotMode === 'atlas' ? `
        <div class="coass-study-bar" style="margin-bottom:12px">
          <div class="coass-study-bar-top">
            <div class="coass-study-prog-meta">${duo('study-lab-brain', 16)} <span>Tutup diagnosis dengan Mode Hafalan untuk melatih ketajaman visual OSCE/UKMPPD</span></div>
            <button type="button" class="coass-study-chip ${ui.spotRecall ? 'is-on' : ''}" data-coass-act="spot-recall">${ui.spotRecall ? '✓ Mode Hafalan Aktif' : 'Mode Hafalan (Active Recall)'}</button>
          </div>
        </div>
        <div class="coass-spot-grid">
          ${list.map(c => {
            const show = !ui.spotRecall || Boolean(ui.spotRevealed[c.id]);
            const isM = Boolean(store.mastered[c.id]);
            const isFocused = ui.spotFocusId === c.id;
            return `<article class="coass-spot-card ${isM ? 'is-mastered' : ''} ${isFocused ? 'is-focused' : ''}">
              <div class="coass-spot-art">${renderCaseSvg(c.svg)}</div>
              <div class="coass-spot-body">
                <div class="coass-study-badges">
                  <span class="coass-badge coass-badge-blue">${esc(c.dept)}</span>
                  <button type="button" class="coass-pill-btn ${isM ? 'active' : ''}" data-coass-act="spot-master" data-id="${esc(c.id)}" style="margin-left:auto">${isM ? '✓ Hafal' : 'Tandai Hafal'}</button>
                </div>
                <div class="coass-spot-clue">${esc(c.clue)}</div>
                ${show ? `
                  <div class="coass-spot-ans">
                    <b>Diagnosis: ${esc(c.dx)}</b>
                    <small>${esc(c.tx)}</small>
                  </div>
                ` : `<button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="spot-reveal" data-id="${esc(c.id)}" style="width:100%">Buka Diagnosis &amp; Tatalaksana</button>`}
              </div>
            </article>`;
          }).join('')}
        </div>
      ` : `
        <div class="coass-list-item">
          <div class="coass-card-head" style="margin-bottom:8px">
            <b>Kuis Spot-Diagnosis #${(ui.quizIdx % list.length) + 1} / ${list.length} (${esc(quizCase.dept)})</b>
            <span class="coass-badge coass-badge-blue">Skor Kuis: ${store.quizCorrect}/${store.quizTotal}</span>
          </div>
          <div class="coass-spot-quiz-wrap">
            <div class="coass-spot-art is-quiz">${renderCaseSvg(quizCase.svg)}</div>
            <div class="coass-spot-quiz-q">
              <div class="coass-study-box is-teal" style="margin-bottom:10px">
                <div class="coass-study-lbl"><span>Temuan Visual / Petunjuk Klinis</span></div>
                <div>${esc(quizCase.clue)}</div>
              </div>
              <div class="coass-spot-opts">
                ${shuffledOpts.map((opt, idx) => {
                  const picked = ui.quizPicked !== null;
                  const isCorrect = opt === quizCase.dx;
                  const isChosen = opt === ui.quizPicked;
                  const cls = picked ? (isCorrect ? 'is-ok' : (isChosen ? 'is-bad' : '')) : '';
                  return `<button type="button" class="coass-spot-opt ${cls}" data-coass-act="spot-answer" data-opt="${esc(opt)}" ${picked ? 'disabled' : ''}>${String.fromCharCode(65 + idx)}. ${esc(opt)}</button>`;
                }).join('')}
              </div>
              ${ui.quizPicked !== null ? `
                <div class="${ui.quizPicked === quizCase.dx ? 'coass-result-box' : 'coass-alert-red'}" style="margin-top:10px">
                  <b>${ui.quizPicked === quizCase.dx ? 'Tepat!' : 'Belum Tepat.'} Jawaban: ${esc(quizCase.dx)}</b><br>
                  <small>${esc(quizCase.tx)}</small>
                  <div style="margin-top:8px">
                    <button type="button" class="coass-btn coass-btn-sm" data-coass-act="spot-next">Kasus Berikutnya ›</button>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `}
    </div>`;
  }

  /* ── VIEW #7: UKMPPD STUDY PLANNER OTOMATIS (H-90 s.d. H-1) ────────────── */
  function renderUkmppdPlannerView(ctx = {}) {
    const plan = readPlannerStore();
    const r = computeUkmppdReadiness(plan);
    const doneTodayCount = r.schedule.filter(s => plan.checkedDays?.[s.iso]).length;

    return `<div class="coass-card">
      <div class="coass-card-head">
        <div>
          <h3>${duo('coass-study-plan', 26, 'coass-ico coass-ico-lg')} UKMPPD Study Planner Otomatis (H-90 s.d. H-1)</h3>
          <small>Jadwal belajar adaptif berbasis analitik kelemahan soal UKMPPD-mu sendiri + indikator kelulusan CBT (≥66%) &amp; OSCE.</small>
        </div>
        <span class="coass-badge ${r.daysLeft <= 14 ? 'coass-badge-red' : (r.daysLeft <= 45 ? 'coass-badge-amber' : 'coass-badge-green')}">H-${r.daysLeft} Menuju Ujian</span>
      </div>

      <div class="coass-list-item" style="margin-bottom:12px">
        <div class="coass-grid-4">
          <div class="coass-field"><label>Tanggal Ujian UKMPPD</label><input type="date" class="coass-input" data-coass-plan-inp="examDate" value="${esc(plan.examDate)}"></div>
          <div class="coass-field"><label>Jam Belajar / Hari</label><input type="number" min="1" max="12" step="0.5" class="coass-input" data-coass-plan-inp="hoursPerDay" value="${esc(plan.hoursPerDay)}"></div>
          <div class="coass-field"><label>Target Soal CBT / Hari</label><input type="number" min="10" max="200" step="5" class="coass-input" data-coass-plan-inp="questionsPerDay" value="${esc(plan.questionsPerDay)}"></div>
          <div class="coass-field"><label>Mode Fokus</label>
            <select class="coass-select" data-coass-plan-inp="focusMode">
              <option value="both" ${plan.focusMode === 'both' ? 'selected' : ''}>Seimbang (CBT + OSCE)</option>
              <option value="cbt" ${plan.focusMode === 'cbt' ? 'selected' : ''}>Fokus CBT UKMPPD</option>
              <option value="osce" ${plan.focusMode === 'osce' ? 'selected' : ''}>Fokus OSCE Nasional</option>
            </select>
          </div>
        </div>
      </div>

      <div class="coass-calc-metrics" style="margin-bottom:12px">
        <div class="coass-calc-metric">
          <small>Kesiapan CBT (Batas Lulus ≥66%)</small>
          <b>${r.cbtAcc}% (${r.totalRight}/${r.totalDone} soal)</b>
          <span>${r.cbtPassLikely ? 'Di atas passing grade CBT! Pertahankan ritme.' : 'Terus kejar minimal 50+ soal & akurasi ≥66%.'}</span>
        </div>
        <div class="coass-calc-metric">
          <small>Kesiapan OSCE (${r.osceCount} Sesi)</small>
          <b>${r.osceAvg}% Rata-Rata</b>
          <span>Target OSCE nasional ≥75% tanpa Red Flag kritis.</span>
        </div>
        <div class="coass-calc-metric">
          <small>Fase Belajar Aktif</small>
          <b>${esc(r.phase.name)}</b>
          <span>${esc(r.phase.desc)}</span>
        </div>
      </div>

      ${renderStaseRadarCard(ctx, { embedded: true })}

      <div class="coass-grid-2 coass-osce-grid">
        <div class="coass-list-item coass-check-panel">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Target Jadwal 7 Hari ke Depan</div>
            <span class="coass-check-count">${doneTodayCount}/7 Selesai</span>
          </div>
          <div class="coass-check-list">
            ${r.schedule.map(s => {
              const checked = Boolean(plan.checkedDays?.[s.iso]);
              return `<div class="coass-plan-row ${checked ? 'is-checked' : ''}">
                <label class="coass-check-item ${checked ? 'is-checked' : ''}" style="flex:1">
                  <input type="checkbox" class="coass-check-box" data-coass-plan-chk="${esc(s.iso)}" ${checked ? 'checked' : ''}>
                  <span class="coass-check-body">
                    <span class="coass-domain-pill ${s.isTryoutDay ? 'is-amber' : 'is-sky'}">${esc(s.dayLbl)} · ${esc(s.isTryoutDay ? 'TRYOUT' : s.dept)}</span>
                    <span class="coass-check-text">${esc(s.task)}</span>
                  </span>
                </label>
                <button type="button" class="coass-btn coass-btn-ghost coass-btn-sm" data-coass-act="plan-go-ukmppd" data-dept="${esc(s.dept)}" title="Buka latihan UKMPPD ${esc(s.dept)}">Mulai ›</button>
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="coass-list-item coass-check-panel">
          <div class="coass-check-panel-head">
            <div class="coass-check-panel-title">Prioritas Stase Terlemah (Auto-Ranked)</div>
            <span class="coass-badge coass-badge-amber">Fokus Utama</span>
          </div>
          <div class="coass-osce-domains" style="margin-top:4px">
            ${r.ranked.slice(0, 8).map(item => {
              const barW = item.acc !== null ? item.acc : 8;
              return `<div class="coass-osce-dom-row">
                <span class="coass-osce-dom-name">${esc(item.dept)}</span>
                <span class="coass-osce-dom-track"><span class="coass-osce-dom-fill" style="width:${barW}%"></span></span>
                <span class="coass-osce-dom-val">${item.acc !== null ? `${item.acc}%` : 'Belum'}</span>
              </div>`;
            }).join('')}
          </div>
          <div class="coass-result-box" style="margin-top:10px">
            <b>Rekomendasi Hari Ini:</b> Prioritaskan <b>${esc(r.ranked[0]?.dept || 'Ilmu Penyakit Dalam')}</b> &amp; <b>${esc(r.ranked[1]?.dept || 'Ilmu Kesehatan Anak')}</b> — selesaikan minimal <b>${plan.questionsPerDay} soal</b> + 1 sesi OSCE.
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ── ACTION / INPUT HANDLERS ────────────────────────────────────────── */
  function handleAction(act, btn, rerender, openView) {
    if (act === 'spot-mode') { ui.spotMode = btn.dataset.mode === 'quiz' ? 'quiz' : 'atlas'; ui.quizPicked = null; rerender(); return true; }
    if (act === 'spot-dept') { ui.spotDept = btn.dataset.dept || 'ALL'; ui.spotFocusId = ''; ui.quizIdx = 0; ui.quizPicked = null; rerender(); return true; }
    if (act === 'spot-recall') { ui.spotRecall = !ui.spotRecall; ui.spotRevealed = {}; rerender(); return true; }
    if (act === 'spot-reveal') { const id = btn.dataset.id; if (id) ui.spotRevealed[id] = true; rerender(); return true; }
    if (act === 'spot-master') {
      const id = btn.dataset.id;
      if (id) {
        const st = readSpotStore();
        st.mastered[id] = !st.mastered[id];
        saveSpotStore(st);
        rerender();
      }
      return true;
    }
    if (act === 'spot-answer') {
      const opt = btn.dataset.opt;
      if (opt && ui.quizPicked === null) {
        const list = SPOT_CASES.filter(c => ui.spotDept === 'ALL' || c.dept === ui.spotDept);
        const cur = list[ui.quizIdx % Math.max(1, list.length)] || SPOT_CASES[0];
        ui.quizPicked = opt;
        const st = readSpotStore();
        st.quizTotal += 1;
        if (opt === cur.dx) {
          st.quizCorrect += 1;
          st.mastered[cur.id] = true;
        }
        saveSpotStore(st);
        rerender();
      }
      return true;
    }
    if (act === 'spot-next') {
      ui.quizIdx += 1;
      ui.quizPicked = null;
      rerender();
      return true;
    }
    if (act === 'radar-mode') {
      const mode = btn.dataset.mode || 'composite';
      if (RADAR_MODES.some(m => m.id === mode)) {
        ui.radarMode = mode;
        rerender();
      }
      return true;
    }
    if (act === 'radar-select-stase') {
      const dept = normalizeRadarStase(btn.dataset.dept || '');
      if (dept) {
        ui.radarSelectedDept = dept;
        rerender();
      }
      return true;
    }
    if (act === 'plan-go-ukmppd') {
      const dept = btn.dataset.dept || 'ALL';
      if (dept && dept !== 'ALL' && window.CLINED_COASS_LEARNING?.openUkmppdForDept) {
        window.CLINED_COASS_LEARNING.openUkmppdForDept(dept, rerender);
      } else {
        window.CLINED_COASS_LEARNING?.openUkmppdLobby?.();
      }
      if (typeof openView === 'function') openView('ukmppd');
      return true;
    }
    return false;
  }

  function handleInput(el, rerender, evType) {
    if (el?.dataset?.coassPlanInp) {
      if (evType === 'change' && el.type === 'number') return false;
      const key = el.dataset.coassPlanInp;
      const st = readPlannerStore();
      const nextVal = el.type === 'number' ? Number(el.value) || st[key] : el.value;
      if (st[key] === nextVal) return false;
      st[key] = nextVal;
      savePlannerStore(st);
      rerender();
      return true;
    }
    if (el?.dataset?.coassPlanChk) {
      // Checkboxes fire both 'input' and 'change' in modern browsers — handle once on 'change'
      if (evType === 'input') return false;
      const iso = el.dataset.coassPlanChk;
      const st = readPlannerStore();
      st.checkedDays = st.checkedDays || {};
      const nextVal = Boolean(el.checked);
      if (Boolean(st.checkedDays[iso]) === nextVal) return false;
      st.checkedDays[iso] = nextVal;
      savePlannerStore(st);
      rerender();
      return true;
    }
    return false;
  }

  window.CLINED_COASS_VP = {
    SPOT_CASES,
    PLANNER_DEPTS,
    RADAR_STASES,
    RADAR_EXCLUDED_DEPTS,
    RADAR_MODES,
    normalizePlannerDept,
    normalizeRadarStase,
    getShuffledSpotOpts,
    focusSpotCase,
    getSpotSummary,
    computeUkmppdReadiness,
    computeStaseRadar,
    renderStaseRadarSvg,
    renderStaseRadarCard,
    renderSpotAtlasView,
    renderUkmppdPlannerView,
    handleAction,
    handleInput
  };
})();
