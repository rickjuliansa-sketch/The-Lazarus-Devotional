// Visual theme: an iconographic palette (gold leaf, cinnabar, lapis, umber on gesso).
// See docs/design.md for the full spec. Display only: no content or logic here.

export const colors = {
  gesso: '#F3EBDB', // page ground
  vellum: '#FAF5EA', // framed panel, rows
  lapis: '#1C2541', // app chrome
  lapisSoft: '#2B3A63',
  gold: '#B48A35', // gold-leaf lines and ornaments (decoration, not body text)
  goldDeep: '#86621B', // gold dark enough for small text
  goldBright: '#D8B866', // gold on lapis
  goldLeaf: '#EBD9A8', // gold-leaf ground, used sparingly
  cinnabar: '#9E2A1E',
  ink: '#2A1F17',
  inkSoft: '#5C4A3A',
  rule: '#D9C9A6',
  onLapis: '#CFC4AC',
};

/** Font family names, as registered with useFonts in App.tsx. */
export const fonts = {
  display: 'CormorantGaramond_600SemiBold',
  displayItalic: 'CormorantGaramond_500Medium_Italic',
  caps: 'Cinzel_600SemiBold',
  body: 'EBGaramond_400Regular',
  bodyMedium: 'EBGaramond_500Medium',
  italic: 'EBGaramond_400Regular_Italic',
};

/** Shared sizes, so the type scale stays consistent. */
export const type = {
  display: 34,
  title: 26,
  caps: 12,
  body: 17,
  scripture: 18,
  note: 15,
};

/**
 * A quiet accent colour for the liturgical season of the day. This is a design
 * touch, not a statement of vestment rubrics (parish practice varies).
 */
export function seasonColor(season: string | null): string {
  switch (season) {
    case 'Great Lent':
    case 'Holy Week':
      return '#4E2A5A';
    case 'Pascha':
    case 'Bright Week':
    case 'Paschal season':
    case 'Ascension':
      return '#9E2A1E';
    case 'Lazarus Saturday':
    case 'Palm Sunday':
    case 'Pentecost':
      return '#3D6531';
    case 'Dormition Fast':
    case 'Theophany Eve (fast)':
      return '#27477A';
    case 'Nativity Fast':
    case "Apostles' Fast":
      return '#7A1F2B';
    default:
      return '#86621B';
  }
}
