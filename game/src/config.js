// Tumbleforge — configuration: field size, physics constants, the part
// catalogue the toolbar offers, the palette, and the three challenges.
// One job: every number the rest of the game shares lives here.
export const FIELD = { width: 1280, height: 800 };
export const GROUND_Y = 640;
export const GRAVITY = 1500;
export const STEP = 1 / 120;
export const MAX_PARTS = 220;

export const PARTS = {
  beamWood: {
    key: '1', name: 'Balok Kayu', kind: 'rect', w: 132, h: 18,
    density: 1.0, friction: 0.55, restitution: 0.08,
    color: '#b07a3e', edge: '#7d5222', label: 'Kayu',
  },
  beamSteel: {
    key: '2', name: 'Balok Baja', kind: 'rect', w: 132, h: 14,
    density: 2.6, friction: 0.35, restitution: 0.12,
    color: '#8d9aa8', edge: '#5b6774', label: 'Baja',
  },
  blockStone: {
    key: '3', name: 'Batu', kind: 'rect', w: 52, h: 52,
    density: 2.2, friction: 0.7, restitution: 0.02,
    color: '#9a938a', edge: '#6d675f', label: 'Batu',
  },
  wheel: {
    key: '4', name: 'Roda', kind: 'circle', r: 24,
    density: 1.1, friction: 0.9, restitution: 0.25,
    color: '#3f4a5a', edge: '#232b36', label: 'Roda',
  },
  ball: {
    key: '5', name: 'Bola', kind: 'circle', r: 17,
    density: 1.0, friction: 0.4, restitution: 0.55,
    color: '#e2574c', edge: '#9c3226', label: 'Bola',
  },
  balloon: {
    key: '6', name: 'Balon', kind: 'circle', r: 22,
    density: -0.9, friction: 0.2, restitution: 0.4,
    color: '#f2b234', edge: '#b57d12', label: 'Balon',
  },
  cannon: {
    key: '7', name: 'Meriam', kind: 'cannon', w: 74, h: 46,
    density: 3.0, friction: 0.8, restitution: 0.05,
    color: '#4a4f57', edge: '#2c3036', label: 'Meriam',
  },
  bomb: {
    key: '8', name: 'Bom', kind: 'circle', r: 15,
    density: 1.4, friction: 0.5, restitution: 0.2,
    color: '#22242a', edge: '#000000', label: 'Bom', fuse: 1.6,
  },
  crate: {
    key: '9', name: 'Peti Emas', kind: 'rect', w: 46, h: 46,
    density: 1.2, friction: 0.6, restitution: 0.1,
    color: '#f5c542', edge: '#a8841c', label: 'Emas', target: true,
  },
};

export const TOOLBAR = [
  { tool: 'beamWood', part: 'beamWood' },
  { tool: 'beamSteel', part: 'beamSteel' },
  { tool: 'blockStone', part: 'blockStone' },
  { tool: 'wheel', part: 'wheel' },
  { tool: 'ball', part: 'ball' },
  { tool: 'balloon', part: 'balloon' },
  { tool: 'cannon', part: 'cannon' },
  { tool: 'bomb', part: 'bomb' },
  { tool: 'crate', part: 'crate' },
  { tool: 'weld', part: null },
  { tool: 'erase', part: null },
];

export const PALETTE = {
  skyTop: '#7ec3ee', skyMid: '#bfe3f7', skyLow: '#eaf7ff',
  hillFar: '#8fbf7f', hillNear: '#6da85e', ground: '#7a5230',
  groundTop: '#58a34c', groundEdge: '#4c3a22',
  star: '#ffd94a', goal: '#37c978', gapWater: '#3f8fd2',
};

export const CHALLENGES = [
  {
    id: 'star', title: 'Raih Bintang',
    hint: 'Bangun menara sampai menyentuh bintang di ketinggian.',
    star: { x: 640, y: 128, r: 34 },
  },
  {
    id: 'crates', title: 'Jatuhkan 3 Peti Emas',
    hint: 'Runtuhkan peti emas dari podiumnya dengan meriam atau bom.',
    pedestals: [
      { x: 1050, y: GROUND_Y, top: GROUND_Y - 150 },
      { x: 1130, y: GROUND_Y, top: GROUND_Y - 210 },
      { x: 1210, y: GROUND_Y, top: GROUND_Y - 150 },
    ],
  },
  {
    id: 'bridge', title: 'Jembatan Selat',
    hint: 'Bentangkan jembatan di atas selat agar bola sampai ke bendera hijau.',
    gap: { x0: 830, x1: 1000, flag: { x: 990, y: GROUND_Y } },
    ballStart: { x: 800, y: GROUND_Y - 60 },
  },
];
