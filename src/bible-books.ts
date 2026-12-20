// Books of the Bible in the Orthodox canon, with their chapter counts, for the
// "Reading together" tracker (no Bible text is needed for tracking).
//
// Old Testament: the Septuagint books, in the order of the Greek Bible, with the
// usual English (Brenton) names; Hebrew-Bible names are given where they differ.
// Chapter counts follow Brenton's Septuagint and the World English Bible:
//  - Psalms has 151 (the Septuagint adds Psalm 151).
//  - Joel has 3 and Malachi 4 chapters (Septuagint/English division).
//  - Esther has 10 chapters (the Greek additions are within them).
//  - Daniel has 14 chapters, as in the Russian Bible: 13 is Susanna and 14 is
//    Bel and the Dragon (Brenton prints these two as separate books).
//  - Ezra and Nehemiah (together "2 Esdras" in the Septuagint) are listed apart.
//  - The appendix books (4 Maccabees; 3 Esdras of the Slavonic Bible) are left out.
// New Testament: 27 books (World English Bible), in the Slavonic order, where the
// Catholic Epistles follow Acts. Checked against the printed tables, 2026-12-20.

export type BibleBook = { name: string; alt?: string; chapters: number; testament: 'OT' | 'NT' };

const ot = (name: string, chapters: number, alt?: string): BibleBook => ({ name, chapters, alt, testament: 'OT' });
const nt = (name: string, chapters: number): BibleBook => ({ name, chapters, testament: 'NT' });

export const BIBLE_BOOKS: BibleBook[] = [
  ot('Genesis', 50),
  ot('Exodus', 40),
  ot('Leviticus', 27),
  ot('Numbers', 36),
  ot('Deuteronomy', 34),
  ot('Joshua', 24),
  ot('Judges', 21),
  ot('Ruth', 4),
  ot('1 Kingdoms', 31, '1 Samuel'),
  ot('2 Kingdoms', 24, '2 Samuel'),
  ot('3 Kingdoms', 22, '1 Kings'),
  ot('4 Kingdoms', 25, '2 Kings'),
  ot('1 Chronicles', 29),
  ot('2 Chronicles', 36),
  ot('1 Esdras', 9),
  ot('Ezra', 10),
  ot('Nehemiah', 13),
  ot('Tobit', 14),
  ot('Judith', 16),
  ot('Esther', 10),
  ot('1 Maccabees', 16),
  ot('2 Maccabees', 15),
  ot('3 Maccabees', 7),
  ot('Psalms', 151),
  ot('Job', 42),
  ot('Proverbs', 31),
  ot('Ecclesiastes', 12),
  ot('Song of Songs', 8),
  ot('Wisdom of Solomon', 19),
  ot('Sirach', 51, 'Ecclesiasticus'),
  ot('Hosea', 14),
  ot('Amos', 9),
  ot('Micah', 7),
  ot('Joel', 3),
  ot('Obadiah', 1),
  ot('Jonah', 4),
  ot('Nahum', 3),
  ot('Habakkuk', 3),
  ot('Zephaniah', 3),
  ot('Haggai', 2),
  ot('Zechariah', 14),
  ot('Malachi', 4),
  ot('Isaiah', 66),
  ot('Jeremiah', 52),
  ot('Baruch', 5),
  ot('Lamentations', 5),
  ot('Epistle of Jeremiah', 1),
  ot('Ezekiel', 48),
  ot('Daniel', 14),

  nt('Matthew', 28),
  nt('Mark', 16),
  nt('Luke', 24),
  nt('John', 21),
  nt('Acts', 28),
  nt('James', 5),
  nt('1 Peter', 5),
  nt('2 Peter', 3),
  nt('1 John', 5),
  nt('2 John', 1),
  nt('3 John', 1),
  nt('Jude', 1),
  nt('Romans', 16),
  nt('1 Corinthians', 16),
  nt('2 Corinthians', 13),
  nt('Galatians', 6),
  nt('Ephesians', 6),
  nt('Philippians', 4),
  nt('Colossians', 4),
  nt('1 Thessalonians', 5),
  nt('2 Thessalonians', 3),
  nt('1 Timothy', 6),
  nt('2 Timothy', 4),
  nt('Titus', 3),
  nt('Philemon', 1),
  nt('Hebrews', 13),
  nt('Revelation', 22),
];

export function bookByName(name: string): BibleBook | undefined {
  return BIBLE_BOOKS.find((b) => b.name === name);
}

export function bookLabel(b: BibleBook): string {
  return b.alt ? `${b.name} (${b.alt})` : b.name;
}
