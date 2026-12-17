// Preset mood -> kombinasi mata, alis, mulut saat diam, kemiringan kepala.
// Dipakai juga oleh server (komik/engine.js) sebagai daftar enum valid.
export const MOODS = {
  normal: { eyes: 'normal', brows: 'normal', idleMouth: 'tutup', tilt: 0, blush: false },
  senang: { eyes: 'normal', brows: 'naik', idleMouth: 'nyengir', tilt: -3, blush: true },
  kaget_melotot: { eyes: 'melotot', brows: 'tinggi', idleMouth: 'O', tilt: 0, blush: false },
  curiga: { eyes: 'sipit', brows: 'curiga', idleMouth: 'cemberut', tilt: 6, blush: false },
  datar: { eyes: 'datar', brows: 'datar', idleMouth: 'tutup', tilt: 0, blush: false },
  marah: { eyes: 'normal', brows: 'marah', idleMouth: 'cemberut', tilt: -2, blush: false },
  sedih_nangis: { eyes: 'nangis', brows: 'sedih', idleMouth: 'cemberut', tilt: 4, blush: false },
  ngakak: { eyes: 'ngakak', brows: 'naik', idleMouth: 'lebar', tilt: -6, blush: true },
  panik: { eyes: 'melotot', brows: 'sedih', idleMouth: 'lebar', tilt: 0, blush: false },
  bingung: { eyes: 'normal', brows: 'bingung', idleMouth: 'cemberut', tilt: 8, blush: false }
};

export const MOOD_KEYS = Object.keys(MOODS);
export const getMood = (m) => MOODS[m] || MOODS.normal;

// Pose tangan: sudut bahu (a1) & siku (a2) dalam derajat. 0 = lurus ke bawah, 90 = ke samping luar, 180 = ke atas.
// 'front' = tangan yang menghadap lawan bicara, 'back' = tangan yang menjauhi.
export const POSES = {
  diam: { front: [10, 6], back: [10, 6] },
  nunjuk: { front: [96, 92], back: [12, 8], point: 'front' },
  angkat_bahu: { front: [52, 150], back: [52, 150] },
  pegang_kepala: { front: [150, 200], back: [150, 200] },
  tangan_pinggang: { front: [42, -42], back: [42, -42] },
  dadah: { front: [140, 172], back: [10, 6], wave: 'front' },
  nunjuk_diri: { front: [30, 255], back: [10, 6] },
  angkat_tangan: { front: [165, 175], back: [165, 175] }
};

export const POSE_KEYS = Object.keys(POSES);
export const getPose = (p) => POSES[p] || POSES.diam;
