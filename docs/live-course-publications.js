// The versioned curriculum authority remains immutable. This overlay exposes
// newer, independently verified owner publications between central releases.
// It also records distinct translation, integration, canonical, and public
// boundaries so that a translated helper packet is never presented as an
// admitted learner edition.

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

function publication(value) {
  const frozen = { ...value };
  if (value.progress) frozen.progress = Object.freeze({ ...value.progress });
  if (value.verification) frozen.verification = Object.freeze({ ...value.verification });
  for (const field of ['supplements', 'additionalSupplements']) {
    if (value[field]) frozen[field] = Object.freeze(value[field].map((item) => Object.freeze({ ...item })));
  }
  return Object.freeze(frozen);
}

export const liveCoursePublications = Object.freeze({
  D110: publication({
    "edition": "https://github.com/KokunoYumeto/mathematics-in-lean-id/releases/download/v4.30.0-id.3/matematika-dalam-lean-bahasa-indonesia.pdf",
    "zenodo": "",
  }),
  C130: publication({
    "edition": "https://github.com/KokunoYumeto/open-optimization-or-book-id/releases/download/v2026.08.23-id.5/pemrograman-matematis-dan-riset-operasi-buku-1-id-ID.pdf",
    "zenodo": "",
  }),
  C120: publication({
    "edition": "https://github.com/KokunoYumeto/mathematical-modeling-nonlinear-dynamics-id/releases/download/v1.01-id-complete-reader-20260823-r5/01_Pengantar_Pemodelan_Matematika_Edisi_Bahasa_Indonesia_Lengkap.pdf",
    "zenodo": "",
  }),
  C110: publication({
    "edition": "https://github.com/KokunoYumeto/tea-time-numerical-analysis-id/releases/download/v3.0-id.2-r1/Tea-Time-Numerical-Analysis-id-ID.pdf",
    "zenodo": "",
  }),
  C70: publication({
    "edition": "https://github.com/KokunoYumeto/applied-combinatorics-id/releases/download/2026.08.22.2/00_KOMBINATORIKA_TERAPAN_ID-ID_COMPLETE_LINKED_READER_2026.08.22.2.pdf",
    "zenodo": "",
  }),
  C60: publication({
    "edition": "https://github.com/KokunoYumeto/yet-another-introductory-number-theory-textbook-id/releases/download/v1.0.0/YAINTT_ID.pdf",
    "zenodo": "",
  }),
  C40: publication({
    "edition": "https://kokunoyumeto.github.io/abstract-algebra-theory-and-applications-id/",
    "zenodo": "",
  }),
  C30: publication({
    "edition": "https://kokunoyumeto.github.io/abstract-algebra-theory-and-applications-id/",
    "zenodo": "",
  }),
  B90: publication({
    "edition": "https://github.com/KokunoYumeto/introduction-to-probability-id/releases/download/v2026.08.22.1/PENGANTAR_PELUANG_GRINSTEAD_SNELL_ID.pdf",
    "zenodo": "",
  }),
  B80: publication({
    "edition": "https://github.com/KokunoYumeto/mathematical-computing-reproducible-experiments-id/releases/download/v2026.08.22.1/Komputasi-Matematis-dan-Eksperimen-yang-Dapat-Direproduksi.pdf",
    "zenodo": "",
  }),
  B60: publication({
    "edition": "https://github.com/KokunoYumeto/clp4-vector-calculus-id/releases/download/v2026.08.26-complete/CLP-4-Kalkulus-Vektor-Bahasa-Indonesia.pdf",
    "zenodo": "",
    "supplements": [
      {"id": "clp4-problem-book-complete", "title": "Buku latihan CLP4 lengkap", "resourceType": "problem-book", "state": "complete", "scope": "Seluruh buku latihan kalkulus vektor, 486 halaman.", "license": "CC BY-NC-SA 4.0", "pages": 486, "url": "https://github.com/KokunoYumeto/clp4-vector-calculus-id/releases/download/v2026.08.26-complete/CLP-4-Latihan-Kalkulus-Vektor-Bahasa-Indonesia.pdf", "zenodo": "", "bytes": 3939483, "sha256": "a6253809eaa4a465d5efcc4372b1321ad828aa4964ec45042aab9130a358835b"},
    ],
  }),
  B40: publication({
    "edition": "https://github.com/KokunoYumeto/hefferon-linear-algebra-id/releases/download/v2026.08.22/01_HEFFERON_LINEAR_ALGEBRA_ID_TEXTBOOK_2026.08.22.pdf",
    "zenodo": "",
    "supplements": [
      {
        "id": "hefferon-jawaban-bekerja",
        "title": "Jawaban Bekerja Aljabar Linear",
        "resourceType": "solutions",
        "state": "complete",
        "scope": "Jawaban bekerja lengkap, 435 halaman.",
        "license": "CC BY-SA 2.5",
        "pages": 435,
        "url": "https://github.com/KokunoYumeto/hefferon-linear-algebra-id/releases/download/v2026.08.22/02_HEFFERON_LINEAR_ALGEBRA_ID_WORKED_ANSWERS_2026.08.22.pdf",
        "zenodo": "",
        "bytes": 2672266,
        "sha256": "61f8a344cade529249d4f165bb62bce17579b6a4408b11634999e9f73ec9c01b"
      },
      {
        "id": "hefferon-laboratorium-sage",
        "title": "Laboratorium Sage Aljabar Linear",
        "resourceType": "workbook",
        "state": "complete",
        "scope": "Laboratorium komputasi Sage lengkap, 109 halaman.",
        "license": "CC BY-SA 2.5",
        "pages": 109,
        "url": "https://github.com/KokunoYumeto/hefferon-linear-algebra-id/releases/download/v2026.08.22/03_HEFFERON_LINEAR_ALGEBRA_ID_SAGE_LAB_2026.08.22.pdf",
        "zenodo": "",
        "bytes": 13164259,
        "sha256": "adb78966020355a90442c7ae68c734f1fd6b44b5d935a3f75e531ea666eeee4a"
      }
    ],
  }),
  B10: publication({
    "edition": "https://github.com/KokunoYumeto/discrete-mathematics-open-introduction-id/releases/download/v2026.08.17/00_MATEMATIKA_DISKRET_EDISI_KEEMPAT_BAHASA_INDONESIA_READER.pdf",
    "zenodo": "",
  }),
  A00: publication({
    "edition": "https://github.com/KokunoYumeto/openstax-prealgebra-2e-id-ID/releases/download/prealgebra-2e-id-ID-v0.2.7/prealgebra-2e-id-ID-v0.2.7-reader.pdf",
    "zenodo": "",
  }),
  C80: publication({
    edition: 'https://github.com/KokunoYumeto/OpenLogic-id/releases/download/id-olp-0722-20260814/08_OPENLOGIC_id_STANDALONE_READER_ALL_722_20260905.pdf',
    zenodo: '',
    note: 'PDF gabungan: 1.255 halaman (1.116 utama + 139 suplemen), 642 + 80 unit. Kedua komponen cocok halaman demi halaman; bukan audit terjemahan. Pemetaan latihan belum selesai.',
  }),
  A10: publication({
    learner: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/A10/reader/index.html',
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/A10/reader/index.html',
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/openstax-elementary-algebra-2e-id/releases/download/v1.0.3/00-elementary-algebra-2e-bahasa-indonesia-EA2-C0082-reader.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/openstax-elementary-algebra-2e-id',
    release: 'https://github.com/KokunoYumeto/openstax-elementary-algebra-2e-id/releases/tag/v1.0.3',
    version: '1.0.3',
    note: 'Elementary Algebra 2e lengkap telah diterjemahkan, diintegrasikan, dan diterbitkan: 82/82 modul, pembaca reflow 1.627 halaman, serta backend 561.994 rekaman yang lolos 30/30 pengujian. Seluruh delapan berkas Zenodo telah dibaca kembali secara anonim; pembaca, sumber, dan backend terikat pada SHA-256 rilis v1.0.3.',
    supplements: [
      {
        id: 'elementary-algebra-2e-source-complete',
        title: 'Sumber edisi lengkap Elementary Algebra 2e',
        resourceType: 'reference',
        state: 'complete',
        scope: 'Arsip sumber kanonis edisi Bahasa Indonesia lengkap; bukan pembaca utama.',
        license: 'CC BY-NC-SA 4.0',
        pages: 1,
        url: 'https://github.com/KokunoYumeto/openstax-elementary-algebra-2e-id/releases/download/v1.0.3/elementary-algebra-2e-id-ID-1.0.3-source.zip',
        zenodo: '',
        bytes: 7264274,
        sha256: '77a6ecfa22c4a5b58b0b7f72e5ec9db11ac4656bc7fc9c4944a4a7916a2472f3',
      },
      {
        id: 'elementary-algebra-2e-backend-complete',
        title: 'Backend modular edisi lengkap Elementary Algebra 2e',
        resourceType: 'reference',
        state: 'complete',
        scope: 'Arsip backend inti dan bukti deterministik 561.994 rekaman; bukan pembaca utama.',
        license: 'CC BY-NC-SA 4.0',
        pages: 1,
        url: 'https://github.com/KokunoYumeto/openstax-elementary-algebra-2e-id/releases/download/v1.0.3/elementary-algebra-2e-id-ID-1.0.3-backend-core.zip',
        zenodo: '',
        bytes: 147766660,
        sha256: '6dc5ddafb3178d82308819ced69f724919dcb388168c5c63ec39db9e99777b13',
      },
    ],
    verification: {
      anonymousReadback: true,
      publicInventoryFileCount: 8,
      readerBytes: 74917277,
      readerSha256: 'e4bc958edeb60a41604862dd0b67692bbfbcbb85b5de906c92af1f6c93bda505',
      backendRecordCount: 561994,
      backendTestsPassed: 30,
    },
    progress: {
      unitLabel: 'modul OpenStax',
      totalUnits: 82,
      translationBearingUnits: 82,
      integrationReadyUnits: 82,
      canonicalUnits: 82,
      publicUnits: 82,
      publicPages: 1627,
      publicBoundary: 'EA2-C0082 — edisi lengkap 82/82 modul',
      updatedAt: '2026-09-01T20:05:45.8231+02:00',
    },
  }),
  A20: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/openstax-intermediate-algebra-2e-id/releases/download/v1.0.0/openstax-intermediate-algebra-2e-id-ID-1.0.0-reader.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/openstax-intermediate-algebra-2e-id',
    release: 'https://github.com/KokunoYumeto/openstax-intermediate-algebra-2e-id/releases/tag/v1.0.0',
    version: '1.0.0',
    note: 'Intermediate Algebra 2e lengkap telah diterjemahkan, diintegrasikan, dan diterbitkan: 83/83 modul dalam pembaca reflow 3.438 halaman. Pembaca, sumber edisi, dan backend modular 174.535 rekaman telah dibaca kembali secara anonim dan terikat pada rilis final v1.0.0.',
    verification: {
      anonymousReadback: true,
      readerBytes: 412049461,
      readerSha256: '76276eeab590cd8181fd531378c4b4860bf30289a5e8093c9af5788d1eca3a9c',
      backendRecordCount: 174535,
    },
    progress: {
      unitLabel: 'modul OpenStax',
      totalUnits: 83,
      translationBearingUnits: 83,
      integrationReadyUnits: 83,
      canonicalUnits: 83,
      publicUnits: 83,
      publicPages: 3438,
      publicBoundary: 'edisi lengkap 83/83 modul',
      updatedAt: '2026-09-04T00:00:00Z',
    },
  }),
  A30: publication({
    "state": "published",
    "edition": "https://github.com/KokunoYumeto/openstax-precalculus-2e-id/releases/download/v1.0.0/OpenStax-Precalculus-2e-id-ID-1.0.0-reader.pdf",
    "zenodo": "",
    "repository": "https://github.com/KokunoYumeto/openstax-precalculus-2e-id",
    "version": "1.0.0",
    "note": "Edisi Bahasa Indonesia lengkap dan terverifikasi publik: 87/87 modul sampai m50414, pembaca PDF 3.165 halaman, sumber sunting, dan backend native deterministik. Pembaca tetap berbasis PDF; HTML semantik, MathML, EPUB, dan paket HTML luring tidak diklaim.",
    "progress": {
      "unitLabel": "modul OpenStax",
      "totalUnits": 87,
      "translationBearingUnits": 87,
      "integrationReadyUnits": 87,
      "canonicalUnits": 87,
      "publicUnits": 87,
      "publicPages": 3165,
      "publicBoundary": "edisi lengkap 87/87 modul; sampai m50414",
      "updatedAt": "2026-09-04T00:00:00Z"
    },
    "release": "https://github.com/KokunoYumeto/openstax-precalculus-2e-id/releases/tag/v1.0.0",
    "verification": {
      "readerBytes": 305654938,
      "readerSha256": "3cfd5294b91252cc766992f158b6601e80aa31b719b0b8bf69e1ff6d08a4fa3e",
      "backendRecords": 220680,
      "publicAssets": 7
    },
    "additionalSupplements": [
      {
        "id": "a30-current-native-backend",
        "title": "Backend native edisi lengkap",
        "resourceType": "reference",
        "state": "complete",
        "scope": "Paket backend native edisi lengkap; memerlukan paket sumber pendamping untuk replay raw penuh dan bukan pembaca HTML luring.",
        "url": "https://github.com/KokunoYumeto/openstax-precalculus-2e-id/releases/download/v1.0.0/precalculus-2e-id-ID-1.0.0-backend-core.zip",
        "bytes": 97424500,
        "sha256": "7c0d63a13a0cd3246fdb58a5faabd3f4f75e2f37a005581ff8ff97d14329fa91"
      },
      {
        "id": "a30-current-source",
        "title": "Sumber sunting edisi lengkap",
        "resourceType": "reference",
        "state": "complete",
        "scope": "Paket sumber sunting edisi lengkap; bukan pembaca HTML luring.",
        "url": "https://github.com/KokunoYumeto/openstax-precalculus-2e-id/releases/download/v1.0.0/precalculus-2e-id-ID-1.0.0-source-core.zip",
        "bytes": 96797004,
        "sha256": "04d364ad89005a13999ea27c1398e043ac56886af88d9a7add70aee3ae0d6126"
      }
    ]
  }),
  B20: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/clp1-differential-calculus-id/releases/download/v2026.08.14.1/00_CLP1_KALKULUS_DIFERENSIAL_BAHASA_INDONESIA_2026.08.14.1_BUKU_TEKS.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/clp1-differential-calculus-id',
    version: '2026.08.31-rights-repair.1',
    note: 'CLP Calculus 1 lengkap dan terverifikasi publik pada rilis rights-repair.1: buku teks 442 halaman, buku soal dan penyelesaian 646 halaman, serta backend modular yang telah diperbaiki hak dan provenansnya. Kedua PDF tetap byte-identik; paket backend lama dipertahankan sebagai riwayat dan paket rights-repair menjadi rujukan mutakhir.',
    supplements: [
      {
        id: 'clp1-soal-dan-penyelesaian',
        title: 'Soal dan penyelesaian CLP1 lengkap',
        resourceType: 'problem-book',
        state: 'complete',
        scope: 'Buku soal, petunjuk, jawaban, dan penyelesaian CLP1 lengkap, 646 halaman.',
        license: 'CC BY-NC-SA 4.0',
        pages: 646,
        url: 'https://github.com/KokunoYumeto/clp1-differential-calculus-id/releases/download/v2026.08.14.1/01_CLP1_KALKULUS_DIFERENSIAL_BAHASA_INDONESIA_2026.08.14.1_SOAL_DAN_PENYELESAIAN.pdf',
        zenodo: '',
        conceptDoi: '',
        bytes: 3263082,
        sha256: '911b2a0e3a9de6eccb9dd93042fa697e8f02e4bb1ecdacec86ade68744245021',
      },
      {"id":"clp1-modular-backend","title":"Backend modular CLP1 — arsip rights-repair","resourceType":"reference","state":"complete","scope":"Backend rights-repair, manifest, skema, dan bukti provenans; rujukan backend mutakhir, bukan pembaca utama.","license":"CC BY-NC-SA 4.0","pages":1,"url":"https://github.com/KokunoYumeto/clp1-differential-calculus-id/releases/download/v2026.08.31-rights-repair.1/09_CLP1_KALKULUS_DIFERENSIAL_2026.08.31_BACKEND_RIGHTS_REPAIR.zip","zenodo":"","conceptDoi":"https://github.com/KokunoYumeto/clp1-differential-calculus-id/releases","bytes":2502563,"sha256":"813fc553f52e0d6d4463c1ee8732a921f51180734acca8d3c2822c573999360f"},
      
    ],
    progress: {
      unitLabel: 'unit backend CLP1',
      totalUnits: 5178,
      translationBearingUnits: 5178,
      integrationReadyUnits: 5178,
      canonicalUnits: 5178,
      publicUnits: 5178,
      publicPages: 442,
      publicBoundary: 'CLP1 lengkap — buku teks 442 halaman; buku soal 646 halaman; backend 5.178 unit dan 25.223 relasi',
      updatedAt: '2026-08-29T00:00:00+02:00',
    },
  }),
  B30: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/b30-clp2-2026.08.31/CLP-2_Kalkulus_Integral_Bahasa_Indonesia_edisi_lengkap_2026-08-30.pdf',
    zenodo: '',
    repository: null,
    version: '2026.08.31',
    note: 'Edisi lengkap CLP2 memuat pembaca gabungan 1.243 halaman: buku teks 461 halaman dan buku latihan 782 halaman. Latihan sumber-native berakhir pada Bagian 3.6 karena sumber CLP2 tidak menyediakan lapisan soal untuk Bagian 3.7. Backend modular, sumber, dan bukti publik terikat pada versi final; repositori turunan CLP2 publik belum terverifikasi.',
    progress: {
      unitLabel: 'edisi gabungan CLP2',
      totalUnits: 1,
      translationBearingUnits: 1,
      integrationReadyUnits: 1,
      canonicalUnits: 1,
      publicUnits: 1,
      totalPages: 1243,
      publicPages: 1243,
      publicBoundary: 'CLP2 lengkap — buku teks 461 halaman + buku latihan 782 halaman',
      updatedAt: '2026-08-31T00:00:00+02:00',
    },
  }),
  B50: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/b50-clp3-2026.08.31/CLP-3-Kalkulus-Multivariabel-Bahasa-Indonesia.pdf',
    zenodo: '',
    repository: null,
    version: '2026.08.31-complete.3',
    note: 'CLP Calculus 3 lengkap dan terverifikasi publik pada rilis complete.3: buku teks 410 halaman, buku latihan 534 halaman, 138 permukaan sumber PreTeXt/LaTeX, serta sumber dan backend rights-repair yang dibaca kembali secara anonim. Repositori khusus CLP3 belum tersedia pada readback sehingga tautan repositori sengaja tidak ditampilkan.',
    supplements: [
      {"id":"clp3-problem-book-complete","title":"Buku latihan CLP3 lengkap","resourceType":"problem-book","state":"complete","scope":"Buku latihan CLP3 lengkap, 534 halaman; soal, petunjuk, jawaban, dan solusi dipertahankan.","license":"CC BY-NC-SA 4.0","pages":534,"url":"https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/b50-clp3-2026.08.31/CLP-3-Latihan-Kalkulus-Multivariabel-Bahasa-Indonesia.pdf","zenodo":"","conceptDoi":"https://github.com/KokunoYumeto/program-matematika-indonesia/releases","bytes":5750878,"sha256":"ad1d184825fd7ac58933512b62a60997ddcfb2beae87dde5ec679503f31dae2d"},
      {"id":"clp3-source-backend-archive","title":"Sumber dan backend CLP3 — arsip reproduksibilitas","resourceType":"reference","state":"complete","scope":"Arsip sumber, overlay, backend, dan bukti rilis CLP3, 7.019 entri; bukan pembaca utama.","license":"CC BY-NC-SA 4.0","pages":1,"url":"https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/b50-clp3-2026.08.31/CLP-3-Kalkulus-Multivariabel-Bahasa-Indonesia-sumber-backend.zip","zenodo":"","conceptDoi":"https://github.com/KokunoYumeto/program-matematika-indonesia/releases","bytes":64200140,"sha256":"156ffc793249a68e1fbc078ec965d507cdee73150c7a71f4b638d612e40c7d29"},
      
      
    ],
    progress: {
      unitLabel: 'permukaan sumber CLP3',
      totalUnits: 138,
      translationBearingUnits: 138,
      integrationReadyUnits: 138,
      canonicalUnits: 138,
      publicUnits: 138,
      publicPages: 410,
      publicBoundary: 'CLP3 lengkap — buku teks 410 halaman; buku latihan 534 halaman; 138/138 permukaan; sumber/backend 7.019 entri; GitHub khusus CLP3 belum tersedia',
      updatedAt: '2026-08-29T12:30:00+00:00',
    },
  }),
  B70: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/download/lebl-family-id.2026.08.31.terminology/Catatan_tentang_Diffy_Qs_Bahasa_Indonesia_v6.11.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id',
    release: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/tag/lebl-family-id.2026.08.30.complete',
    version: 'lebl-family-id-complete.2026.08.30',
    note: 'Persamaan diferensial R007 lengkap dan terbuka sebagai pembaca Bahasa Indonesia 502 halaman. Backend keluarga Lebl memuat 1.732 unit R007; rilis akhir yang sama telah dibaca kembali secara anonim dari GitHub dan Zenodo dengan identitas bita yang cocok.',
    progress: {
      unitLabel: 'unit backend R007',
      totalUnits: 1732,
      translationBearingUnits: 1732,
      integrationReadyUnits: 1732,
      canonicalUnits: 1732,
      publicUnits: 1732,
      publicPages: 502,
      publicBoundary: 'R007 lengkap — 1.732/1.732 unit backend; pembaca 502 halaman',
      updatedAt: '2026-08-31',
    },
    verification: {
      readerBytes: 5135134,
      readerSha256: '1c18dfc1572d22ef7fc5d8ad25be18f3b91f1bffea5b9f9d521ff4e56ca969d4',
      publicReadback: 'pass',
    },
  }),
  B95: publication({
    "state": "published",
    "learner": "https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/B95/",
    "edition": "https://github.com/KokunoYumeto/statistika-berbasis-data-id/releases/download/r011-b039-2026.09.01.2/00_STATISTIKA_BERBASIS_DATA_ID_R011-B039_WORKING_READER.pdf",
    "zenodo": "",
    "repository": "https://github.com/KokunoYumeto/statistika-berbasis-data-id",
    "release": "https://github.com/KokunoYumeto/statistika-berbasis-data-id/releases/tag/r011-b039-2026.09.01.2",
    "version": "2026.09.01.2-R011-B039",
    "note": "OpenIntro Statistics lengkap telah diterjemahkan, diintegrasikan, dan diterbitkan: seluruh 1.245 berkas sumber yang dapat didistribusikan, Bab 1–9, latihan dan jawaban publik, pembaca 462 halaman, serta backend 21.746 rekaman. Sembilan berkas publik pada GitHub dan Zenodo telah dibaca kembali secara anonim dengan identitas bita dan SHA-256 yang cocok; solusi instruktur terbatas tetap dikecualikan.",
    "verification": {
      "anonymousReadback": true,
      "readerBytes": 57049904,
      "readerSha256": "7ef1ed4390cd846cc636345d34a1ba3765f8afc32eb9446fd60c7862b7fde049",
      "backendRecords": 21746,
      "publicAssets": 9
    },
    "progress": {
      "unitLabel": "berkas sumber yang dapat didistribusikan",
      "totalUnits": 1245,
      "translationBearingUnits": 1245,
      "integrationReadyUnits": 1245,
      "canonicalUnits": 1245,
      "publicUnits": 1245,
      "publicPages": 462,
      "publicBoundary": "R011-B039 — seluruh korpus yang dapat didistribusikan",
      "updatedAt": "2026-09-03T00:00:00+02:00"
    },
    "additionalSupplements": [
      {
        "id": "b95-current-native-backend",
        "title": "Backend modular edisi lengkap",
        "resourceType": "reference",
        "state": "complete",
        "scope": "Paket backend 21.746 rekaman untuk edisi lengkap; bukan pembaca HTML luring.",
        "url": "https://github.com/KokunoYumeto/statistika-berbasis-data-id/releases/download/r011-b039-2026.09.01.2/02_STATISTIKA_BERBASIS_DATA_ID_R011-B039_MODULAR_BACKEND.zip",
        "bytes": 9495632,
        "sha256": "aeed9e35a97e7c8ab5e62473365362616b34e3fad79134b8de1a965bd1732c76"
      },
      {
        "id": "b95-current-source",
        "title": "Sumber sunting edisi lengkap",
        "resourceType": "reference",
        "state": "complete",
        "scope": "Arsip sumber sunting untuk seluruh korpus yang dapat didistribusikan.",
        "url": "https://github.com/KokunoYumeto/statistika-berbasis-data-id/releases/download/r011-b039-2026.09.01.2/01_STATISTIKA_BERBASIS_DATA_ID_R011-B039_EDITABLE_SOURCE.zip",
        "bytes": 43928517,
        "sha256": "0edd9b035b959ff88dcc2c2c277994f5a857597d44634f3ab625ac238f038967"
      }
    ]
  }),
  C10: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/download/lebl-family-id.2026.08.31.terminology/Analisis_Dasar_I_Bahasa_Indonesia_v6.3.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id',
    release: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/tag/lebl-family-id.2026.08.30.complete',
    version: 'lebl-family-id-complete.2026.08.30',
    note: 'Analisis Dasar Jilid I lengkap dan terbuka sebagai pembaca Bahasa Indonesia 334 halaman pada rilis akhir keluarga Lebl. Rilis GitHub dan Zenodo telah dibaca kembali secara anonim dengan identitas bita yang cocok.',
    progress: {
      unitLabel: 'jilid Analisis Dasar I',
      totalUnits: 1,
      translationBearingUnits: 1,
      integrationReadyUnits: 1,
      canonicalUnits: 1,
      publicUnits: 1,
      publicPages: 334,
      publicBoundary: 'Analisis Dasar Jilid I lengkap — rilis akhir keluarga Lebl',
      updatedAt: '2026-08-31',
    },
    verification: {
      readerBytes: 2870909,
      readerSha256: '38743ea0e7ce52bdadf5233fc9d6e79e00717f9ba55a393f2bf46ea21c65ef56',
      publicReadback: 'pass',
    },
  }),
  C20: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/download/lebl-family-id.2026.08.31.terminology/Analisis_Dasar_II_Bahasa_Indonesia_v6.3.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id',
    release: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/tag/lebl-family-id.2026.08.30.complete',
    version: 'lebl-family-id-complete.2026.08.30',
    note: 'Analisis Dasar Jilid II lengkap dan terbuka sebagai pembaca Bahasa Indonesia 241 halaman pada rilis akhir keluarga Lebl. Rilis GitHub dan Zenodo telah dibaca kembali secara anonim dengan identitas bita yang cocok.',
    progress: {
      unitLabel: 'jilid Analisis Dasar II',
      totalUnits: 1,
      translationBearingUnits: 1,
      integrationReadyUnits: 1,
      canonicalUnits: 1,
      publicUnits: 1,
      publicPages: 241,
      publicBoundary: 'Analisis Dasar Jilid II lengkap — rilis akhir keluarga Lebl',
      updatedAt: '2026-08-31',
    },
    verification: {
      readerBytes: 2427379,
      readerSha256: 'e70c74bb7edc466a7cb6ff0eff0de33dfcc7b3bc63010d018aff758a14d2dea3',
      publicReadback: 'pass',
    },
  }),
  C50: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/download/lebl-family-id.2026.08.31.terminology/Panduan_Mengolah_Analisis_Kompleks_Bahasa_Indonesia_v1.9.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id',
    release: 'https://github.com/KokunoYumeto/lebl-mathematics-family-id/releases/tag/lebl-family-id.2026.08.30.complete',
    version: 'lebl-family-id-complete.2026.08.30',
    note: 'Analisis kompleks R008 lengkap dan terbuka sebagai pembaca Bahasa Indonesia 338 halaman. Backend keluarga Lebl memuat 1.527 unit R008; rilis akhir yang sama telah dibaca kembali secara anonim dari GitHub dan Zenodo dengan identitas bita yang cocok.',
    progress: {
      unitLabel: 'unit backend R008',
      totalUnits: 1527,
      translationBearingUnits: 1527,
      integrationReadyUnits: 1527,
      canonicalUnits: 1527,
      publicUnits: 1527,
      publicPages: 338,
      publicBoundary: 'R008 lengkap — 1.527/1.527 unit backend; pembaca 338 halaman',
      updatedAt: '2026-08-31',
    },
    verification: {
      readerBytes: 2822132,
      readerSha256: '87e4810abdedbdd8121995a8e53936891135037f03054dce76a06beebc3cfaae',
      publicReadback: 'pass',
    },
  }),
  C90: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/topology-an-inquiry-based-approach-id/reader/complete/',
    edition: 'https://github.com/KokunoYumeto/topology-an-inquiry-based-approach-id/releases/download/complete-edition-2026.09.01/topologi-pendekatan-berbasis-inkuiri-edisi-lengkap-id.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/topology-an-inquiry-based-approach-id',
    version: '2026.08.29-complete',
    note: 'Edisi lengkap memuat seluruh 20 bab, delapan modul pelengkap C90, pendamping belajar mandiri, dan laboratorium epsilon-delta. Pembaca PDF berjumlah 645 halaman; HTML luring dan backend sumber telah diterbitkan serta diverifikasi byte demi byte.',
    progress: {
      unitLabel: 'bab',
      totalUnits: 20,
      translationBearingUnits: 20,
      integrationReadyUnits: 20,
      canonicalUnits: 20,
      publicUnits: 20,
      publicPages: 645,
      publicBoundary: 'edisi lengkap 20/20 bab; delapan modul pelengkap C90',
      updatedAt: '2026-08-29T19:42:59+02:00',
    },
  }),
  C100: publication({
    state: 'published',
    learner: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/C100/',
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/C100/reader/',
    edition: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id/releases/download/2026.08.25-complete-course-a11y-ch20-portable/BIDANG_EUKLIDES_DAN_KERABATNYA_ID_SPINE_COMPLETE.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id',
    release: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id/releases/tag/2026.08.25-complete-course-a11y-ch20-portable',
    version: '2026.08.25-complete-course-a11y-ch20-portable',
    note: 'Kursus utama lengkap tetap terbuka melalui rute belajar pusat, repositori edisi khusus, Zenodo, dan rilis GitHub dengan 17 aset yang dibaca kembali secara anonim. Buku kerja Clemens/Snapp selesai 22/22 unit dan diterbitkan sebagai rilis GitHub terpisah enam aset karena lisensinya berbeda.',
    supplements: [
      {
        id: 'clemens-snapp-workbook-u022',
        title: 'Buku kerja geometri dua dimensi — lengkap 22/22 unit',
        resourceType: 'workbook',
        state: 'complete',
        scope: 'Seluruh 22 unit, pembaca 276 halaman; lini lisensi terpisah dari kursus utama.',
        license: 'CC BY-NC-SA 4.0',
        pages: 276,
        url: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id/releases/download/2026.08.29-unit001-022/buku-kerja-geometri-dua-dimensi-id-unit001-022.pdf',
        zenodo: '',
        release: 'https://github.com/KokunoYumeto/bidang-euklides-dan-kerabatnya-id/releases/tag/2026.08.29-unit001-022',
        conceptDoi: '',
        bytes: 1143531,
        sha256: '436239ee2918f2ea43538c665aa9241ea207474e9c9ffcfc599121115ed1a90b',
      },
    ],
    progress: {
      unitLabel: 'bab kursus utama',
      totalUnits: 20,
      translationBearingUnits: 20,
      integrationReadyUnits: 20,
      canonicalUnits: 20,
      publicUnits: 20,
      publicPages: 226,
      publicBoundary: 'kursus utama 20/20; buku kerja terpisah 22/22',
      updatedAt: '2026-08-29T00:00:00+02:00',
    },
  }),
  C140: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/penn-state-stat-415-id/',
    edition: 'https://github.com/KokunoYumeto/penn-state-stat-415-id/releases/download/v2026.08.31.c140-companion-c5/00_00_stat415-pengantar-statistika-matematis-id.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/penn-state-stat-415-id',
    release: 'https://github.com/KokunoYumeto/penn-state-stat-415-id/releases/tag/v2026.08.31.c140-companion-c5',
    version: '2026.08.31.c140-companion-c5',
    note: 'C140 lengkap dan terverifikasi publik: tulang punggung Penn State STAT 415, donor Random, serta pendamping orisinal 39 dokumen dengan 146 soal, masing-masing disertai petunjuk bertahap, jawaban singkat, dan solusi lengkap. Pembaca HTML, backend 1.523 entitas/1.949 relasi, GitHub Pages 259 berkas, serta rilis GitHub dan Zenodo 65 berkas telah direplay dan dibaca kembali secara anonim.',
    supplements: [
      { id: 'c140-companion-reader', title: 'Pendamping orisinal C140 lengkap', resourceType: 'companion-reader', state: 'complete', url: 'https://kokunoyumeto.github.io/penn-state-stat-415-id/components/c140-companion/' },
      { id: 'c140-companion-offline', title: 'Pendamping orisinal C140 — HTML luring lengkap', resourceType: 'offline-reader', state: 'complete', url: 'https://github.com/KokunoYumeto/penn-state-stat-415-id/releases/download/v2026.08.31.c140-companion-c5/06_C140_COMPANION_C5_OFFLINE_READER.zip', bytes: 15803617, sha256: '1abdd3746b2886216ef70b35e6f3064ddc60afa490bdd134b92995068abccf4b' },
      { id: 'c140-companion-source-backend', title: 'Sumber, backend, data, dan hak C140 lengkap', resourceType: 'reference', state: 'complete', url: 'https://github.com/KokunoYumeto/penn-state-stat-415-id/releases/download/v2026.08.31.c140-companion-c5/16_C140_COMPANION_C5_SOURCE_BACKEND_DATA_RIGHTS.zip', bytes: 24928931, sha256: '4de938596957e2116d6292f4a5e493a98212e7f9d1c49de32ae6e57c5b746deb' },
      { id: 'random-mathematical-statistics-html', title: 'Komponen Random lengkap — HTML', resourceType: 'donor-reader', state: 'complete', url: 'https://kokunoyumeto.github.io/mathematical-statistics-id/' },
      { id: 'random-mathematical-statistics-pdf', title: 'Komponen Random lengkap — PDF', resourceType: 'donor-reader', state: 'complete', url: 'https://github.com/KokunoYumeto/mathematical-statistics-id/releases/download/v2026.08.24.29/statistika-matematis-id-reader.pdf' },
      
    ],
    verification: {
      anonymousReadback: true,
      publicInventoryFileCount: 65,
      nativeHtmlDocumentCount: 54,
      readerBytes: 20170549,
      readerSha256: 'f39c1c438cc3e793fe9522eb11f5b02704d89fcdc7aecb2207a599087d458964',
      stableEntityIds: 8358,
      structuralRelations: 2423,
    },
    progress: {
      unitLabel: 'dokumen publik lintas-komponen',
      totalUnits: 54,
      translationBearingUnits: 54,
      integrationReadyUnits: 54,
      canonicalUnits: 54,
      publicUnits: 54,
      publicPages: 219,
      publicBoundary: '54 dokumen publik: 14 Penn, 1 Random, dan 39 pendamping C5',
      updatedAt: '2026-09-07T00:00:00+02:00',
    },
    verification: {
      anonymousReadback: true,
      publicInventoryFileCount: 65,
      publicInventoryBytes: 134904267,
      pagesFileCount: 259,
      backendEntities: 1523,
      backendRelations: 1949,
    },
  }),
  D10: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D10/reader/',
    edition: 'https://github.com/KokunoYumeto/fremlin-measure-theory-id/releases/download/v1.0.0/00_READ_FIRST_FONDASI_TEORI_UKURAN_JILID_1_DAN_2_LENGKAP.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/fremlin-measure-theory-id',
    release: 'https://github.com/KokunoYumeto/fremlin-measure-theory-id/releases/tag/v1.0.0',
    version: 'v1.0.0',
    note: 'O007 / Fondasi Teori Ukuran telah selesai dan terbuka: 672/672 halaman sumber resmi (Jilid I 102 + Jilid II 570), pembaca reflow 715 halaman, backend lengkap, serta pembaca HTML daring dan luring. GitHub dan Zenodo sama-sama mengembalikan tiga aset publik dengan byte dan checksum yang cocok.',
    progress: {
      unitLabel: 'halaman sumber resmi',
      totalUnits: 672,
      translationBearingUnits: 672,
      integrationReadyUnits: 672,
      canonicalUnits: 672,
      publicUnits: 672,
      totalPages: 672,
      publicPages: 715,
      publicBoundary: '672/672 halaman resmi; Jilid I–II lengkap',
      updatedAt: '2026-09-05',
    },
  }),
  D20: publication({
    state: 'published',
    learner: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D20/',
    reader: 'https://kokunoyumeto.github.io/functional-analysis-erdman-id/',
    edition: 'https://github.com/KokunoYumeto/functional-analysis-erdman-id/releases/download/v2026.08.25-backend-artifact-reconciliation/analisis-fungsional-dan-aljabar-operator-id-edisi-lengkap-dengan-pendamping.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/functional-analysis-erdman-id',
    version: '2026.08.25-backend-artifact-reconciliation',
    note: 'Edisi lengkap memuat prakata, seluruh 17 bab, bibliografi, indeks terjemahan, 52 solusi latihan sumber, 10 solusi kerja pembaca terpilih, dan jembatan spektral kompak/SVD 13 unit. Pembaca PDF 298 halaman serta pembaca HTML sumber dan pendamping telah diterbitkan dan diverifikasi byte demi byte.',
    progress: {
      unitLabel: 'bab',
      totalUnits: 17,
      translationBearingUnits: 17,
      integrationReadyUnits: 17,
      canonicalUnits: 17,
      publicUnits: 17,
      totalPages: 298,
      publicPages: 298,
      publicBoundary: 'edisi lengkap 17/17 bab',
      updatedAt: '2026-08-25T16:15:29+02:00',
    },
  }),
  D30: publication({
    state: 'published',
    learner: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D30/',
    reader: 'https://kokunoyumeto.github.io/measure-theoretic-probability-stochastic-processes-id/',
    edition: 'https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id/releases/download/checkpoint-38-2026.08.31/00_PROBABILITAS_TEORI_UKURAN_PROSES_STOKASTIK_ID_READER_CHECKPOINT_38.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/measure-theoretic-probability-stochastic-processes-id',
    version: '2026.08.30-checkpoint.38',
    corpus: '36 unit teori (24 Random + 4 jembatan asli + 8 QuantEcon), 3 unit ikhtisar, 5 laboratorium, 14 unit penguasaan, dan 2 formulir asesmen kumulatif ekuivalen',
    note: 'Edisi lengkap publik memuat 36 unit teori, tiga unit ikhtisar, delapan unit QuantEcon terpilih, seluruh 27 halaman Random yang dipilih, empat jembatan asli, lima laboratorium, 36/36 masalah penguasaan terselesaikan, dan dua formulir asesmen ekuivalen. Pembaca PDF 447 halaman serta lima payload rilis terikat SHA-256 telah dibaca kembali secara anonim dari Zenodo; rute HTML publik dibekukan pada commit pembaca d0111bc20dc813f5fde12eb715be4cf6dd5a94bd.',
    progress: {
      unitLabel: 'unit teori inti',
      totalUnits: 36,
      translationBearingUnits: 36,
      integrationReadyUnits: 36,
      canonicalUnits: 36,
      publicUnits: 36,
      publicPages: 447,
      publicBoundary: 'kursus lengkap — 36 unit teori, 5 laboratorium, 36/36 masalah penguasaan, 2 formulir asesmen',
      updatedAt: '2026-08-31',
    },
  }),
  D40: publication({
    state: 'published',
    learner: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D40/',
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/readers/d40/unit14/',
    edition: 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/PERSAMAAN_DIFERENSIAL_PARSIAL_DIONNE_ID_LENGKAP.pdf',
    zenodo: '',
    version: '2026.08.31-d40-complete',
    corpus: 'Dionne lengkap (18 berkas sumber tingkat atas) + pendamping FEniCSx + 48 masalah dengan petunjuk dan solusi + 16 butir asesmen + 4 laboratorium + 2 backend semantik',
    note: 'Edisi lengkap publik memuat pembaca PDF Bahasa Indonesia 679 halaman, pembaca HTML luring 72 berkas, pendamping FEniCSx yang dieksekusi, 48 masalah terselesaikan, 16 butir asesmen, empat laboratorium, dan dua backend semantik. Seluruh tujuh berkas Zenodo / 13.989.998 byte telah dibaca kembali secara anonim. Pembaca HTML Unit 14 lama tetap ditautkan sebagai checkpoint web; repositori GitHub khusus edisi D40 belum diproduksi.',
    supplements: [
      {
        id: 'd40-complete-package',
        title: 'Paket lengkap D40: HTML luring, sumber, backend, latihan, dan bukti',
        resourceType: 'reference',
        state: 'complete',
        scope: 'Arsip lengkap berorientasi pembaca dengan entry point reader/html/index.html; mencakup backend dan bahan pengajar tanpa mengganti PDF utama.',
        license: 'Lisensi komponen campuran; batas lisensi dipertahankan dalam COMPONENT_LICENSE_BOUNDARIES.json',
        url: 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-complete-2026.08.31/D40_COMPLETE_ID_20260831.zip',
        zenodo: '',
        bytes: 9436983,
        sha256: 'a370bba5ddb54081387a484a304b24af92691c3bc167db964c486625a79add59',
      },
      {
        id: 'dionne-unit14-source',
        title: 'Sumber, backend, dan bukti rilis Unit 14',
        resourceType: 'reference',
        state: 'partial',
        scope: 'Arsip sumber checkpoint kumulatif Unit 14; bukan pembaca utama.',
        license: 'CC BY-NC-SA 4.0',
        url: 'https://github.com/KokunoYumeto/program-matematika-indonesia/releases/download/d40-unit14-source-2026.08.29/SUMBER_DIONNE_UNIT14_20260829.zip',
        zenodo: '',
        bytes: 12141309,
        sha256: '248b65a225e96f0a342ab2f6288aa303d28bfd2a8e108db14f7e125ef5401f0e',
      },
    ],
    progress: {
      unitLabel: 'berkas sumber Dionne tingkat atas',
      totalUnits: 18,
      translationBearingUnits: 18,
      integrationReadyUnits: 18,
      canonicalUnits: 18,
      publicUnits: 18,
      totalPages: 679,
      publicPages: 679,
      publicBoundary: 'edisi lengkap — 18/18 berkas Dionne, pendamping FEniCSx, 48 masalah, 16 butir asesmen, 4 laboratorium, 2 backend',
      updatedAt: '2026-08-31',
    },
  }),
  D50: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/backend/d50/reader/index.html',
    edition: 'https://github.com/KokunoYumeto/brenner-differentialgeometrie-id/releases/download/v1.0.1/geometri-diferensial-manifold-mulus-edisi-lengkap-id.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/brenner-differentialgeometrie-id',
    release: 'https://github.com/KokunoYumeto/brenner-differentialgeometrie-id/releases/tag/v1.0.1',
    version: '2026.08.29-complete-r1',
    note: 'Edisi lengkap terkoreksi memuat 29 unit, 712 halaman, 576 latihan inti, 84 solusi sumber, sepuluh formulir ujian, dua jembatan asli, dan 6.912 rekaman backend. Rilis r1 memperbaiki judul dan uraian cakupan warisan checkpoint tanpa mengubah matematika; seluruh tujuh berkas publik telah diverifikasi anonim.',
    progress: {
      unitLabel: 'unit kuliah dan lembar kerja',
      totalUnits: 29,
      translationBearingUnits: 29,
      integrationReadyUnits: 29,
      canonicalUnits: 29,
      publicUnits: 29,
      publicPages: 712,
      publicBoundary: 'edisi lengkap di GitHub dan Zenodo',
      updatedAt: '2026-08-29T00:00:00+02:00',
    },
  }),
  D60: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/algebraic-topology-id/roberts-001-030-fomberg-001-007-ca01-hints-r01-r06-ca02-ca03-lab01-lab02-lab03-lab04-capstone/',
    edition: 'https://github.com/KokunoYumeto/algebraic-topology-id/releases/download/roberts-001-030-fomberg-001-007-capstone/00_TOPOLOGI_ALJABAR_ID_ROBERTS_001_030_FOMBERG_001_007_CA01_HINTS_R01_R06_CA02_CA03_LAB01_LAB02_LAB03_LAB04_CAPSTONE_READER.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/algebraic-topology-id',
    version: '0.31.7',
    note: 'Edisi komposit lengkap memuat Roberts 30/30, Fomberg §§1.1–1.13, 84/84 butir penguasaan biasa, 24/24 asesmen kumulatif, 108/108 butir penguasaan bersolusi, laboratorium komputasi 4/4, empat graf perbaikan bukti, dan capstone D60. Pembaca PDF berjumlah 564 halaman; sembilan berkas Zenodo telah dibaca balik dua kali secara anonim dan cocok byte demi byte. Adapter v2.3.1 memvalidasi 27.642 rekaman kanonik, 2.204 unit, 6.279 pemetaan reversibel, 19 tabel JSONL/CSV, dan mempertahankan 8.338 rekaman native tanpa menyalin prosa.',
    supplements: [
      {"id":"d60-editable-source-backend-complete","title":"Sumber dan backend D60 — arsip reproduksibilitas sekunder","resourceType":"reference","state":"complete","scope":"Sumber sunting dan backend native edisi komposit lengkap; bukan pembaca utama. Mulai belajar melalui HTML di atas.","license":"Hak komponen dipertahankan; lihat manifest hak dalam arsip","url":"https://github.com/KokunoYumeto/algebraic-topology-id/releases/download/roberts-001-030-fomberg-001-007-capstone/TOPOLOGI_ALJABAR_ID_ROBERTS_001_030_FOMBERG_001_007_CA01_HINTS_R01_R06_CA02_CA03_LAB01_LAB02_LAB03_LAB04_CAPSTONE_EDITABLE_SOURCE_BACKEND.zip","zenodo":"","bytes":8406450,"sha256":"f7670f6e6ad9a95ff808a1ddf4c2fdd8b41c6bce1916d33ac6fe5063be184b1b"},
      
    ],
    progress: {
      unitLabel: 'laboratorium komputasi',
      totalUnits: 4,
      translationBearingUnits: 4,
      integrationReadyUnits: 4,
      canonicalUnits: 4,
      publicUnits: 4,
      publicPages: 564,
      publicBoundary: 'edisi komposit lengkap; capstone D60 publik',
      updatedAt: '2026-08-30T04:08:17+02:00',
    },
  }),
  D70: publication({
    state: 'published',
    edition: 'https://github.com/KokunoYumeto/metode-aljabar-jilid-1-id/releases/download/o013-aggregate-1.0.0/01_metode-aljabar-jilid-1-id-lengkap.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/metode-aljabar-jilid-1-id',
    version: '1.0.0',
    note: 'Paket O013 lengkap dan publik memuat empat komponen: Li Jilid I lengkap 521 halaman, tujuh akar TeX Duncan lengkap 114 halaman, enam pilihan CRing tepat 74 halaman, serta lapisan rute dan penguasaan asli 7 halaman. Totalnya 716 halaman pembaca; seluruh sembilan berkas Zenodo telah diverifikasi anonim.',
    progress: {
      unitLabel: 'komponen paket',
      totalUnits: 4,
      translationBearingUnits: 4,
      integrationReadyUnits: 4,
      canonicalUnits: 4,
      publicUnits: 4,
      totalPages: 716,
      publicPages: 716,
      publicBoundary: 'paket empat komponen lengkap',
      updatedAt: '2026-08-29T13:39:24+02:00',
    },
  }),
  D80: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/metode-aljabar-jilid-2-id/',
    edition: 'https://github.com/KokunoYumeto/metode-aljabar-jilid-2-id/releases/download/complete-2026.08.31/00_metode-dalam-aljabar-jilid-2-edisi-bahasa-indonesia.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/metode-aljabar-jilid-2-id',
    version: 'complete-edition-html-reader-correction-2026-08-30',
    note: 'Edisi lengkap memuat 146 unit berurutan, 194 latihan sumber, 117 petunjuk sumber, dua Jembatan Penguasaan asli, pembaca PDF 864 halaman, serta 6.347 segmen backend semantik. Pembaca HTML daring yang diperbaiki pada commit Pages b6ea8ca menampilkan 27.308 formula dengan nol kesalahan MathJax; audit desktop dan seluler membuktikan kolom baca terpusat, tanpa luapan halaman, dan matematika lebar menggulir secara lokal. Paket HTML luring terkoreksi telah diterbitkan dalam versi Zenodo yang sama dengan edisi lengkap dan tersedia sebagai unduhan tambahan.',
    supplements: [
      {"id":"metode-aljabar-jilid-2-backend","title":"Backend semantik lengkap","resourceType":"reference","state":"complete","scope":"Arsip backend modular untuk 146 unit dan 6.347 segmen; bukan pembaca utama.","license":"CC BY 4.0; kredit komponen dipertahankan","pages":1,"url":"https://github.com/KokunoYumeto/metode-aljabar-jilid-2-id/releases/download/complete-2026.08.31/02_backend-semantik.zip","zenodo":"","bytes":235654,"sha256":"6fe9db92148b6adb7a2c8cd2bc12eedebffd133ee485f78c3e36ed455f56e9fc"},
      {"id":"metode-aljabar-jilid-2-html-offline-corrected","title":"Pembaca HTML luring terkoreksi","resourceType":"reference","state":"complete","scope":"Paket 31 berkas untuk membaca edisi lengkap tanpa jaringan; pembaca HTML daring tetap rute utama.","license":"CC BY 4.0; kredit komponen dipertahankan","pages":1,"url":"https://github.com/KokunoYumeto/metode-aljabar-jilid-2-id/releases/download/complete-2026.08.31/03_pembaca-html-offline.zip","zenodo":"","bytes":1373063,"sha256":"064dc97e9ae58217622a768f1a989eb316892a607d219211f4be17e6cf44d03c"},
      
      
    ],
    progress: {
      unitLabel: 'unit sumber',
      totalUnits: 146,
      translationBearingUnits: 146,
      integrationReadyUnits: 146,
      canonicalUnits: 146,
      publicUnits: 146,
      totalPages: 864,
      publicPages: 864,
      publicBoundary: 'edisi lengkap 146/146 unit',
      updatedAt: '2026-08-30T03:10:29+02:00',
    },
  }),
  D90: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/advanced-optimization-convex-analysis-id/',
    edition: 'https://github.com/KokunoYumeto/advanced-optimization-convex-analysis-id/releases/download/d90-integrated-2026.08.28/D90-O015-optimisasi-lanjut-analisis-konveks-id.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/advanced-optimization-convex-analysis-id',
    version: 'd90-integrated-2026.08.28+program-nav-2026.09.06',
    note: 'Edisi terintegrasi Bahasa Indonesia lengkap. GitHub Pages menyajikan halaman isi dan 17 pembaca sebagai HTML langsung; setiap halaman memiliki satu navigasi ke antarmuka program Indonesia dan Inggris serta sumber asli. Zenodo 22543810 mempertahankan 100 berkas terbuka, termasuk 17 salinan HTML luring; seluruh inventaris dibaca kembali secara anonim dan cocok byte demi byte.',
  }),
  D100: publication({
    state: 'published',
    reader: 'https://kokunoyumeto.github.io/algebraic-geometry-bridge-id/',
    edition: 'https://github.com/KokunoYumeto/algebraic-geometry-bridge-id/releases/download/unit-30-corr1/01_Kurva-Aljabar_id-ID_Units-01-30_corr1.pdf',
    zenodo: '',
    repository: 'https://github.com/KokunoYumeto/algebraic-geometry-bridge-id',
    version: 'en-v1.0.0+program-nav-2026.09.06',
    note: 'Edisi Bahasa Indonesia dan Inggris selesai dan terverifikasi publik. GitHub Pages menyediakan pembaca HTML langsung dengan navigasi kembali ke kedua antarmuka program dan tautan sumber asli; Zenodo 22543825 mempertahankan 43 berkas terbuka sebagai unduhan, termasuk 30 unit Kurva Aljabar, 30 unit Bundel, Berkas, dan Kohomologi, dan pendamping editorial varietas-ke-skema. Pembacaan balik anonim membuktikan ukuran dan SHA-256 seluruh berkas.',
    supplements: [
      {
        id: 'bgk-units-01-30-corr1',
        title: 'Bundel, Berkas, dan Kohomologi — Unit 1–30',
        resourceType: 'course-volume',
        state: 'complete',
        scope: 'Jilid BGK lengkap: 30 unit sumber, pembaca Bahasa Indonesia 380 halaman, 495 latihan sumber, dan 25 solusi sumber publik.',
        license: 'CC BY-SA 4.0; hak komponen dipertahankan',
        pages: 380,
        url: 'https://kokunoyumeto.github.io/algebraic-geometry-bridge-id/bgk/',
        zenodo: '',
        conceptDoi: '',
        bytes: 2943608,
        sha256: '34fb81e572f60e20e4dadff9f5040da7abf9882bbf5cf64a425a03297428a436',
      },
      {"id":"original-bridge-corr1","title":"Pendamping Editorial: Dari Varietas ke Skema","resourceType":"companion-reader","state":"complete","scope":"Pendamping editorial 90 halaman: 32 unit, 44 solusi penguasaan baru, 13 rujukan solusi sumber, 12 masalah integratif, satu seam, dan satu capstone.","license":"CC BY-SA 4.0; atribusi dan hak komponen dipertahankan","pages":90,"url":"https://github.com/KokunoYumeto/algebraic-geometry-bridge-id/releases/download/original-bridge-corr1/01_Pendamping-Editorial-Varietas-ke-Skema_id-ID_corr1.pdf","zenodo":"","conceptDoi":"https://doi.org/10.5281/zenodo.22059686","bytes":747673,"sha256":"ed54f440409b2aa7beb5a1ff24be0e54de7845576f3f4d06e88fd58c9feb2131"},
      
    ],
    progress: {
      unitLabel: 'unit sumber dua jilid',
      totalUnits: 60,
      translationBearingUnits: 60,
      integrationReadyUnits: 60,
      canonicalUnits: 60,
      publicUnits: 60,
      totalPages: 602,
      publicPages: 975,
      publicBoundary: 'Edisi lengkap: 60/60 unit sumber + pendamping editorial 32 unit; tiga pembaca berjumlah 975 halaman',
      updatedAt: '2026-09-06T17:48:29+02:00',
    },
  }),
  D120: publication({
    "edition": "https://github.com/KokunoYumeto/kerja-matematika-yang-dapat-ditelusuri-id/releases/download/v2026.08.24/o017-d120-id-2026.08.24-reader-html.zip",
    "zenodo": "",
    reader: 'https://kokunoyumeto.github.io/program-matematika-indonesia/id-ID/courses/D120/reader/',
    additionalSupplements: [
      {
        id: 'd120-owner-html-reader',
        title: 'Pembaca HTML asli edisi D120',
        resourceType: 'course-reader',
        state: 'complete',
        scope: 'Pembaca HTML lengkap sembilan unit pada repositori edisi; dipertahankan sebagai rute asli selain salinan pusat byte-identik.',
        license: 'CC0 1.0; hak komponen dipertahankan',
        url: 'https://kokunoyumeto.github.io/kerja-matematika-yang-dapat-ditelusuri-id/',
        zenodo: '',
      },
    ],
  }),
});

export function materializeLiveCourses(authorityCourses, overlay = liveCoursePublications) {
  const authorityIds = new Set(authorityCourses.map(({ id }) => id));
  for (const id of Object.keys(overlay)) {
    if (!authorityIds.has(id)) throw new TypeError(`Unknown live-publication course ID: ${id}`);
  }

  return Object.freeze(authorityCourses.map((authorityCourse) => {
    const update = overlay[authorityCourse.id] ?? {};
    const replaceSupplements = hasOwn(update, 'supplements');
    const supplements = replaceSupplements
      ? (update.supplements ?? [])
      : [...(authorityCourse.supplements ?? []), ...(update.additionalSupplements ?? [])];
    const { additionalSupplements: _additionalSupplements, ...fields } = update;
    const merged = { ...authorityCourse, ...fields };
    if (replaceSupplements || hasOwn(authorityCourse, 'supplements') || supplements.length) {
      merged.supplements = Object.freeze(supplements.map((item) => Object.freeze({ ...item })));
    }
    return Object.freeze(merged);
  }));
}

export function deriveNextCourseIdsById(courses) {
  const next = Object.fromEntries(courses.map(({ id }) => [id, []]));
  for (const course of courses) {
    for (const prerequisite of course.prerequisites) {
      if (!next[prerequisite]) throw new TypeError(`${course.id}: unknown prerequisite ${prerequisite}`);
      next[prerequisite].push(course.id);
    }
  }
  return Object.freeze(Object.fromEntries(Object.entries(next).map(([id, ids]) => [id, Object.freeze(ids)])));
}
