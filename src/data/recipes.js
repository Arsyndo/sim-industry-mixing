export const DYE_COLOR_OPTIONS = [
  { label: 'Navy Reaktif', hex: '#1E3A5F', granuleHex: '#94A3B8' },
  { label: 'Merah Crimson', hex: '#881337', granuleHex: '#CBD5E1' },
  { label: 'Hijau Olive', hex: '#365314', granuleHex: '#A3B18A' },
  { label: 'Kuning Kunyit', hex: '#A16207', granuleHex: '#E5D39E' },
  { label: 'Ungu Indigo', hex: '#4C1D95', granuleHex: '#C4B5FD' },
  { label: 'Cokelat Soga', hex: '#7C2D12', granuleHex: '#C9B29B' },
];

export const DEMO_RECIPES = [
  {
    id: 'RX-NAVY-60',
    name: 'Reactive Navy 60L',
    category: 'Pewarna Reaktif Katun [CONTOH DEMO]',
    liquidColor: '#1E3A5F',
    granuleColor: '#94A3B8',
    granules: [
      { code: 'GH-1', label: 'Granule Hopper 1 (Soda Ash)', pct: 14 },
      { code: 'GH-2', label: 'Granule Hopper 2 (Garam Glauber)', pct: 18 },
      { code: 'GH-3', label: 'Granule Hopper 3 (Pigmen Navy)', pct: 12 },
    ],
    liquids: [
      { code: 'LM-1', label: 'Liquid Mix 1 (Pelarut Demin)', pct: 34 },
      { code: 'LM-2', label: 'Liquid Mix 2 (Fixer Reaktif)', pct: 14 },
      { code: 'LP-1', label: 'Liquid Pump 1 (Anti-Foam)', pct: 4 },
      { code: 'LP-2', label: 'Liquid Pump 2 (Buffer Alkali)', pct: 4 },
    ],
    mixingSeconds: 7,
  },
  {
    id: 'DP-CRIMSON-60',
    name: 'Disperse Crimson 60L',
    category: 'Pewarna Disperse Poliester [CONTOH DEMO]',
    liquidColor: '#881337',
    granuleColor: '#CBD5E1',
    granules: [
      { code: 'GH-1', label: 'Granule Hopper 1 (Dispersant)', pct: 10 },
      { code: 'GH-2', label: 'Granule Hopper 2 (Pigmen Crimson)', pct: 20 },
      { code: 'GH-3', label: 'Granule Hopper 3 (Carrier Granul)', pct: 8 },
    ],
    liquids: [
      { code: 'LM-1', label: 'Liquid Mix 1 (Air Proses)', pct: 38 },
      { code: 'LM-2', label: 'Liquid Mix 2 (Asam Asetat Encer)', pct: 16 },
      { code: 'LP-1', label: 'Liquid Pump 1 (Anti-Foam)', pct: 4 },
      { code: 'LP-2', label: 'Liquid Pump 2 (Leveling Agent)', pct: 4 },
    ],
    mixingSeconds: 9,
  },
  {
    id: 'VT-OLIVE-60',
    name: 'Vat Olive 60L',
    category: 'Pewarna Bejana Kain Tebal [CONTOH DEMO]',
    liquidColor: '#365314',
    granuleColor: '#A3B18A',
    granules: [
      { code: 'GH-1', label: 'Granule Hopper 1 (Pigmen Vat Olive)', pct: 16 },
      { code: 'GH-2', label: 'Granule Hopper 2 (Hidrosulfit)', pct: 14 },
      { code: 'GH-3', label: 'Granule Hopper 3 (Kaustik Flake)', pct: 10 },
    ],
    liquids: [
      { code: 'LM-1', label: 'Liquid Mix 1 (Larutan Dasar)', pct: 36 },
      { code: 'LM-2', label: 'Liquid Mix 2 (Oksidator Cair)', pct: 16 },
      { code: 'LP-1', label: 'Liquid Pump 1 (Surfaktan)', pct: 5 },
      { code: 'LP-2', label: 'Liquid Pump 2 (Stabilizer)', pct: 3 },
    ],
    mixingSeconds: 8,
  },
];

export const PLANT_STAGES = [
  {
    index: 0,
    key: 'prep',
    code: 'ST-01',
    shortTitle: 'Cetak & Tempel QR',
    stationName: 'Mixing Planner & Empty Barrel 60L',
    plcUnit: 'HMI / Printer QR',
    baseDurationSec: 4.0,
    videoPath: '/videos/step-1.mp4',
    summary:
      'Operator menyiapkan antrean racikan bahan baku per ember, mencetak stiker QR unik untuk masing-masing ember 60L, lalu menempelkannya sebelum masuk konveyor.',
  },
  {
    index: 1,
    key: 'scan',
    code: 'ST-02',
    shortTitle: 'Rotator & Scan QR',
    stationName: 'Rotator Conveyor & Recipe QR Scanner',
    plcUnit: 'PLC-01 Identifikasi',
    baseDurationSec: 4.0,
    videoPath: '/videos/step-2.mp4',
    summary:
      'Setiap ember 60L diputar menghadap pemindai QR di stasiun Rotator agar PLC memuat racikan bahan baku unik, persentase, dan timer khusus milik ember tersebut.',
  },
  {
    index: 2,
    key: 'granule',
    code: 'ST-03',
    shortTitle: 'Dosing Granul 1-3',
    stationName: 'Granule Hopper 1, 2, 3 (Screw Feeder)',
    plcUnit: 'PLC-01 Dosing Padat',
    baseDurationSec: 5.5,
    videoPath: '/videos/step-3.mp4',
    summary:
      'Screw feeder Granule Hopper 1, 2, dan 3 menakar proporsi granul unik sesuai hasil scan QR ember aktif. Hopper dengan target 0% otomatis dilewati.',
  },
  {
    index: 3,
    key: 'liquid',
    code: 'ST-04',
    shortTitle: 'Liquid Mix & Pump',
    stationName: 'Liquid Mix 1-2 & Liquid Pump 1-2',
    plcUnit: 'PLC-02 & PLC-03 Cairan',
    baseDurationSec: 6.0,
    videoPath: '/videos/step-4.mp4',
    summary:
      'Katup Liquid Mix 1-2 dan injeksi Liquid Pump 1-2 menyalurkan komposisi cairan pewarna & aditif sesuai persentase unik pada QR ember ini.',
  },
  {
    index: 4,
    key: 'homogenizer',
    code: 'ST-05',
    shortTitle: 'Homogenizer Aduk',
    stationName: 'Homogenizer Agitator Motor',
    plcUnit: 'PLC-04 Homogenisasi',
    baseDurationSec: null,
    videoPath: '/videos/step-5.mp4',
    summary:
      'Poros Homogenizer Agitator turun ke dalam ember 60L dan mengaduk sesuai durasi timer unik yang tertera di QR ember tersebut.',
  },
  {
    index: 5,
    key: 'finish',
    code: 'ST-06',
    shortTitle: 'Ember Selesai',
    stationName: 'Finish Filled Barrel 60L',
    plcUnit: 'Conveyor Output',
    baseDurationSec: 3.5,
    videoPath: '/videos/step-6.mp4',
    summary:
      'Ember 60L hasil racikan unik keluar menuju zona Finish, dicatat di log produksi, lalu ember berikutnya dalam antrean batch otomatis masuk ke ST-01.',
  },
];

export function cloneRecipe(recipe) {
  return {
    ...recipe,
    granules: recipe.granules.map((g) => ({ ...g })),
    liquids: recipe.liquids.map((l) => ({ ...l })),
  };
}

export function createBatchCode(productId, sequenceNumber) {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(sequenceNumber).padStart(3, '0');
  const cleanId = (productId || 'MIX-60').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
  return `${cleanId}-${y}${m}${d}-${seq}`;
}

export function buildQrPayload(recipe, batchCode) {
  const g = recipe.granules.map((item) => `${item.code}:${item.pct}%`).join(',');
  const l = recipe.liquids.map((item) => `${item.code}:${item.pct}%`).join(',');
  return `OIP-MIX|ID=${recipe.id}|BATCH=${batchCode}|VOL=60L|G=[${g}]|L=[${l}]|MIX=${recipe.mixingSeconds}s`;
}

export function sumRecipePercentage(recipe) {
  const gTotal = recipe.granules.reduce((acc, item) => acc + Number(item.pct || 0), 0);
  const lTotal = recipe.liquids.reduce((acc, item) => acc + Number(item.pct || 0), 0);
  return gTotal + lTotal;
}

export function createBatchBarrelItem(recipe, seqNum, note = '') {
  const cloned = cloneRecipe(recipe);
  const batchCode = createBatchCode(cloned.id, seqNum);
  const qrPayload = buildQrPayload(cloned, batchCode);
  return {
    uid: `BBL-${seqNum}-${batchCode}`,
    seqNum,
    batchCode,
    qrPayload,
    qrDataUrl: '',
    status: 'queued',
    note,
    recipe: cloned,
  };
}

export function buildInitialDemoBatchQueue() {
  return [
    createBatchBarrelItem(DEMO_RECIPES[0], 1, 'Racikan standar Navy'),
    createBatchBarrelItem(DEMO_RECIPES[1], 2, 'Racikan Crimson tinggi pigmen'),
    createBatchBarrelItem(DEMO_RECIPES[2], 3, 'Racikan Olive kain tebal'),
  ];
}
