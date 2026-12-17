// Katalog variasi karakter Komik 2D & 3D v3 (DNA Unik: Bentuk Tubuh, Kepala, Pakaian, Mata, Rambut, Aksesoris)
export const HAIR_STYLES = [
  'jabrik', 'kuncir', 'belah_tengah', 'bob', 'kribo', 'cepol',
  'topi', 'peci', 'poni_panjang', 'undercut', 'mohawk_lucu', 'hijab'
];
export const ACCESSORIES = ['none', 'kacamata', 'kacamata_bulat', 'kumis', 'pita', 'dasi', 'kalung', 'headphone'];
export const SHIRT_PATTERNS = ['garis', 'hati', 'bintang', 'saku', 'dasi', 'polos'];
export const BODY_TYPES = ['slim', 'average', 'chubby', 'tall', 'petite', 'athletic'];
export const HEAD_SHAPES = ['round', 'oval', 'square', 'heart', 'pear'];
export const OUTFIT_TYPES = ['tshirt', 'hoodie', 'collar_shirt', 'overalls', 'dress', 'vest_jacket'];
export const EYE_SHAPES = ['round', 'almond', 'wide', 'sharp', 'droopy'];
export const NOSE_STYLES = ['button', 'pointed', 'round', 'line'];
export const AGE_GROUPS = ['kid', 'teen', 'adult'];

export const CAST = {
  udin: {
    id: 'udin',
    name: 'UDIN',
    gender: 'male',
    ageGroup: 'teen',
    bodyType: 'average',
    headShape: 'round',
    outfitType: 'tshirt',
    eyeShape: 'round',
    noseStyle: 'line',
    skin: '#F6C9A0',
    hair: '#1E1E1E',
    irisColor: '#2B2D42',
    hairStyle: 'jabrik',
    accessory: 'none',
    shirt: '#FFD43B',
    shirtDetail: '#F59F00',
    shirtPattern: 'garis',
    pants: '#3B5BDB',
    shoes: '#212529',
    labelColor: '#FFD43B',
    defaultSide: 'left'
  },
  sari: {
    id: 'sari',
    name: 'SARI',
    gender: 'female',
    ageGroup: 'teen',
    bodyType: 'slim',
    headShape: 'heart',
    outfitType: 'collar_shirt',
    eyeShape: 'almond',
    noseStyle: 'button',
    skin: '#F9D5B5',
    hair: '#5C3A21',
    irisColor: '#5C3A21',
    hairStyle: 'kuncir',
    accessory: 'none',
    shirt: '#FF8FB1',
    shirtDetail: '#E64980',
    shirtPattern: 'hati',
    pants: '#495057',
    shoes: '#C2255C',
    labelColor: '#FF8FB1',
    defaultSide: 'right'
  }
};

export const CAST_IDS = Object.keys(CAST);

export function getCast(idOrObj) {
  if (idOrObj && typeof idOrObj === 'object') {
    const base = CAST[idOrObj.id] || (idOrObj.gender === 'female' ? CAST.sari : CAST.udin);
    return {
      ...base,
      ...idOrObj,
      name: String(idOrObj.name || base.name || 'TOKOH').toUpperCase().slice(0, 14),
      ageGroup: AGE_GROUPS.includes(idOrObj.ageGroup) ? idOrObj.ageGroup : (base.ageGroup || 'teen'),
      bodyType: BODY_TYPES.includes(idOrObj.bodyType) ? idOrObj.bodyType : (base.bodyType || 'average'),
      headShape: HEAD_SHAPES.includes(idOrObj.headShape) ? idOrObj.headShape : (base.headShape || 'round'),
      outfitType: OUTFIT_TYPES.includes(idOrObj.outfitType) ? idOrObj.outfitType : (base.outfitType || 'tshirt'),
      eyeShape: EYE_SHAPES.includes(idOrObj.eyeShape) ? idOrObj.eyeShape : (base.eyeShape || 'round'),
      noseStyle: NOSE_STYLES.includes(idOrObj.noseStyle) ? idOrObj.noseStyle : (base.noseStyle || 'line'),
      hairStyle: HAIR_STYLES.includes(idOrObj.hairStyle) ? idOrObj.hairStyle : base.hairStyle,
      accessory: ACCESSORIES.includes(idOrObj.accessory) ? idOrObj.accessory : (base.accessory || 'none'),
      shirtPattern: SHIRT_PATTERNS.includes(idOrObj.shirtPattern) ? idOrObj.shirtPattern : (base.shirtPattern || 'polos'),
      irisColor: /^#[0-9a-fA-F]{3,6}$/.test(String(idOrObj.irisColor || '')) ? idOrObj.irisColor : (base.irisColor || '#2B2D42'),
      labelColor: idOrObj.labelColor || idOrObj.shirt || base.labelColor
    };
  }
  return CAST[idOrObj] || CAST.udin;
}
