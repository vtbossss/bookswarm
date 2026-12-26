import type { Entry } from './types';

/**
 * A book for people who want to try Blurt before they add their own. The story is an old one
 * from the Panchatantra, and every word here is ours. The entries are ready-made, so the
 * recap works at once.
 *
 * The sample leaves the shelf as soon as there is a real book.
 */
export const SAMPLE_ID = 'sample';

export const sampleBook = {
  id: SAMPLE_ID,
  title: 'The Monkey and the Crocodile',
  author: 'From the Panchatantra',
  cover_url: null,
  catalogue_id: 'blurt/sample',
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const said: Pick<Entry, 'chapter' | 'mood' | 'transcript' | 'takeaways'>[] = [
  {
    chapter: '1',
    mood: 'happy',
    transcript:
      'Yeh bandar kitna bhola hai yaar. Roz magarmach ko jamun khilata hai, aur use apna best friend maanta hai.',
    takeaways: [
      'Bandar roz magarmach ko jamun khilata hai.',
      'Use lagta hai ki magarmach uska best friend hai.',
    ],
  },
  {
    chapter: '2',
    mood: 'tense',
    transcript:
      'Arre, ab magarmach ki biwi ko bandar ka dil chahiye! Aur woh use apni peeth par bitha kar nadi ke beech le ja raha hai. Mujhe darr lag raha hai.',
    takeaways: [
      'Par magarmach ki biwi ko bandar ka dil chahiye!',
      'Woh use nadi ke beech le ja raha hai.',
      'Aapko bandar ke liye darr lag raha hai.',
    ],
  },
];

/** As if they talked about it yesterday, so that today starts a new session */
export const sampleEntries = (now: number) =>
  said.map((words, index) => ({
    ...words,
    id: `${SAMPLE_ID}-${index + 1}`,
    client_id: `${SAMPLE_ID}-${index + 1}`,
    book_id: SAMPLE_ID,
    language: 'hi-IN',
    transcript_shown: words.transcript,
    recap_available: true,
    created_at: new Date(now - DAY_MS + index * 10 * MINUTE_MS).toISOString(),
  }));

/** True for the ready-made entries, and false for what they said themselves */
export const isSampleEntry = (id: string) => id.startsWith(`${SAMPLE_ID}-`);
