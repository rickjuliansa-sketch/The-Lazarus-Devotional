// Recommended reading. A short, honest shelf: books that explain the early Church
// and the Orthodox tradition to people coming from other churches, classic texts
// of the Fathers in readable translations, and well-loved evangelical and Anglican
// books on the same themes. Dates are first publication (English where noted).

export type RecBook = { id: string; title: string; author: string; year: string; why: string };
export type RecShelf = { name: string; books: RecBook[] };

export const RECOMMENDED: RecShelf[] = [
  {
    name: 'Start here',
    books: [
      { id: 'ware-church', title: 'The Orthodox Church', author: 'Timothy (Kallistos) Ware', year: '1963, revised 2015', why: 'The standard introduction: history, belief and worship, written clearly for outsiders.' },
      { id: 'ware-way', title: 'The Orthodox Way', author: 'Kallistos Ware', year: '1979', why: 'The companion volume: not the history but the inner life, God, prayer and the spiritual path.' },
      { id: 'schmemann-life', title: 'For the Life of the World', author: 'Alexander Schmemann', year: '1963', why: 'A short, beautiful book on worship and sacraments: how the whole world becomes a gift offered back to God.' },
      { id: 'clendenin', title: 'Eastern Orthodox Christianity: A Western Perspective', author: 'Daniel B. Clendenin', year: '1994', why: 'An evangelical scholar explains Orthodoxy fairly to fellow evangelicals, with sympathy and honest questions.' },
      { id: 'gillquist', title: 'Becoming Orthodox', author: 'Peter E. Gillquist', year: '1989', why: 'The story of a group of evangelical leaders who searched for the early Church and became Orthodox.' },
      { id: 'gallatin', title: 'Thirsting for God in a Land of Shallow Wells', author: 'Matthew Gallatin', year: '2002', why: 'A former evangelical pastor on what drew him: written for people asking the same questions.' },
    ],
  },
  {
    name: 'Theology',
    books: [
      { id: 'athanasius-inc', title: 'On the Incarnation', author: 'St Athanasius', year: '4th century', why: 'Why God became man. Short and still fresh; C. S. Lewis wrote a famous introduction to one translation.' },
      { id: 'lossky', title: 'The Mystical Theology of the Eastern Church', author: 'Vladimir Lossky', year: '1944 (English 1957)', why: 'A demanding classic on the Trinity, grace and theosis. For when you want to go deep.' },
      { id: 'freeman', title: 'Everywhere Present', author: 'Stephen Freeman', year: '2010', why: 'How the Orthodox see God as present in all things, against the modern habit of a distant God.' },
      { id: 'lewis-mere', title: 'Mere Christianity', author: 'C. S. Lewis', year: '1952', why: 'The faith most Christians share, with Lewis’s striking pictures of becoming “little Christs”.' },
      { id: 'packer', title: 'Knowing God', author: 'J. I. Packer', year: '1973', why: 'An evangelical classic on God’s character, holiness and grace.' },
      { id: 'stott', title: 'The Cross of Christ', author: 'John Stott', year: '1986', why: 'A careful evangelical account of the atonement, good to read beside Orthodox writing on the Cross.' },
    ],
  },
  {
    name: 'Prayer',
    books: [
      { id: 'bloom', title: 'Beginning to Pray', author: 'Anthony Bloom', year: '1970', why: 'Short, wise and often funny: how to begin to pray when God feels absent.' },
      { id: 'pilgrim', title: 'The Way of a Pilgrim', author: 'Anonymous', year: '19th century', why: 'A Russian wanderer learns the Jesus Prayer. The book that brought the prayer to the wider world.' },
      { id: 'fmg-jesus', title: 'The Jesus Prayer', author: 'Frederica Mathewes-Green', year: '2009', why: 'A clear, warm guide to the Jesus Prayer by a writer who came to Orthodoxy from the evangelical world.' },
      { id: 'keller-prayer', title: 'Prayer', author: 'Timothy Keller', year: '2014', why: 'An evangelical book on prayer that draws on Augustine, Luther and Calvin.' },
      { id: 'foster', title: 'Celebration of Discipline', author: 'Richard J. Foster', year: '1978', why: 'Fasting, silence, simplicity and other ancient practices, for Christians of every church.' },
      { id: 'climacus', title: 'The Ladder of Divine Ascent', author: 'St John Climacus', year: '7th century', why: 'Thirty steps of the spiritual life, read in Orthodox monasteries every Lent. Read slowly.' },
    ],
  },
  {
    name: 'Fathers and saints',
    books: [
      { id: 'confessions', title: 'Confessions', author: 'St Augustine', year: 'c. 400', why: 'The first great spiritual autobiography: restless, honest and full of prayer.' },
      { id: 'desert', title: 'The Sayings of the Desert Fathers', author: 'tr. Benedicta Ward', year: '1975', why: 'Short sayings and stories of the first monks and nuns of Egypt. A page a day.' },
      { id: 'basil-spirit', title: 'On the Holy Spirit', author: 'St Basil the Great', year: '4th century', why: 'The classic defence of the Spirit’s divinity, and a window into early worship and tradition.' },
      { id: 'arseny', title: 'Father Arseny, 1893–1973', author: 'tr. Vera Bouteneff', year: 'English 1998', why: 'Stories of a priest in the Soviet labour camps: faith and love under persecution.' },
      { id: 'porphyrios', title: 'Wounded by Love', author: 'St Porphyrios', year: 'English 2005', why: 'The sayings of a Greek elder: joy, love for Christ, and prayer without anxiety.' },
      { id: 'everyday-saints', title: 'Everyday Saints and Other Stories', author: 'Archimandrite Tikhon (Shevkunov)', year: 'English 2012', why: 'True stories of Russian monks and believers: funny, moving and full of grace.' },
    ],
  },
  {
    name: 'Marriage and family',
    books: [
      { id: 'ford', title: 'Marriage as a Path to Holiness', author: 'David and Mary Ford', year: '1994', why: 'Lives of married saints, showing marriage as a way to God, not a detour from it.' },
      { id: 'chrysostom-marriage', title: 'On Marriage and Family Life', author: 'St John Chrysostom', year: '4th century', why: 'Sermons on marriage as “a little Church”, with surprisingly practical advice.' },
      { id: 'keller-marriage', title: 'The Meaning of Marriage', author: 'Timothy and Kathy Keller', year: '2011', why: 'An evangelical couple on covenant, friendship and serving each other.' },
      { id: 'thomas', title: 'Sacred Marriage', author: 'Gary Thomas', year: '2000', why: '“What if God designed marriage to make us holy more than to make us happy?”' },
    ],
  },
  {
    name: 'Church history and life together',
    books: [
      { id: 'shelley', title: 'Church History in Plain Language', author: 'Bruce L. Shelley', year: '1982', why: 'All of Church history in one readable volume, by an evangelical historian.' },
      { id: 'chadwick', title: 'The Early Church', author: 'Henry Chadwick', year: '1967', why: 'A trusted short history of the first centuries: apostles, martyrs, councils and Fathers.' },
      { id: 'bonhoeffer', title: 'Life Together', author: 'Dietrich Bonhoeffer', year: '1939', why: 'A small classic on Christian community, prayer and confession, written under the Nazis.' },
      { id: 'lewis-abolition', title: 'The Abolition of Man', author: 'C. S. Lewis', year: '1943', why: 'On objective goodness and the modern world: short, sharp and prophetic.' },
    ],
  },
];

export const RECOMMENDED_BY_ID: Record<string, RecBook> = Object.fromEntries(RECOMMENDED.flatMap((s) => s.books).map((b) => [b.id, b]));
