/*
 * Drawn stickers. Files live in public/stickers and are made by scripts/make-stickers.mjs (drawings: scripts/art).
 * The server accepts only these ids, and sets the chat text from `label` itself.
 */

export interface StickerDef {
  id: string;
  /** Read out by screen readers, and used as the text of the chat message. */
  label: string;
  /** One of STICKER_PACKS. */
  pack: string;
  /** Extra words for the search box: moods and topics. */
  tags: readonly string[];
}

export const STICKER_PACKS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'moods', label: 'Moods' },
  { id: 'campus', label: 'Campus' },
];

export const STICKERS: readonly StickerDef[] = [
  { id: 'so-happy', label: 'So happy', pack: 'moods', tags: ['joy', 'yes', 'good news', 'jump', 'great'] },
  { id: 'laughing', label: 'Laughing', pack: 'moods', tags: ['funny', 'haha', 'lol', 'joke', 'tears'] },
  { id: 'pulling-feathers', label: 'Pulling my feathers out', pack: 'moods', tags: ['frustrated', 'stuck', 'stress', 'angry', 'bug', 'help'] },
  { id: 'got-you', label: 'Got you', pack: 'moods', tags: ['wink', 'thumbs up', 'ok', 'sure', 'agree', 'deal'] },
  { id: 'head-on-keyboard', label: 'I give up', pack: 'moods', tags: ['frustrated', 'keyboard', 'stuck', 'error', 'tired', 'enough'] },
  { id: 'let-me-think', label: 'Let me think', pack: 'moods', tags: ['thinking', 'idea', 'wait', 'question', 'hmm'] },
  { id: 'furious', label: 'Furious', pack: 'moods', tags: ['angry', 'rage', 'fire', 'mad', 'hot'] },
  { id: 'in-love', label: 'In love with this', pack: 'moods', tags: ['heart', 'like', 'beautiful', 'favourite', 'crush'] },
  { id: 'so-confused', label: 'I am lost', pack: 'moods', tags: ['confused', 'what', 'why', 'help', 'do not understand'] },
  { id: 'crying', label: 'Crying', pack: 'moods', tags: ['sad', 'tears', 'failed', 'lost', 'pain'] },
  { id: 'table-flip', label: 'Table flip', pack: 'moods', tags: ['angry', 'rage', 'frustrated', 'throw', 'quit', 'enough'] },
  { id: 'too-cool', label: 'Too cool', pack: 'moods', tags: ['sunglasses', 'calm', 'easy', 'relaxed', 'boss'] },
  { id: 'nervous-sweat', label: 'Nervous', pack: 'moods', tags: ['worried', 'afraid', 'sweat', 'exam', 'stress', 'waiting'] },
  { id: 'facepalm', label: 'Facepalm', pack: 'moods', tags: ['oh no', 'mistake', 'silly', 'embarrassed', 'why'] },
  { id: 'shocked', label: 'Shocked', pack: 'moods', tags: ['surprise', 'wow', 'what', 'no way', 'scared'] },
  { id: 'please-work', label: 'Please work', pack: 'moods', tags: ['pray', 'hope', 'demo', 'test', 'luck'] },
  { id: 'exhausted', label: 'Running on empty', pack: 'moods', tags: ['tired', 'exhausted', 'low battery', 'weak', 'break'] },
  { id: 'party-time', label: 'Party time', pack: 'moods', tags: ['celebrate', 'birthday', 'confetti', 'win', 'finished'] },
  { id: 'evil-plan', label: 'I have a plan', pack: 'moods', tags: ['evil', 'trick', 'idea', 'secret', 'smile'] },
  { id: 'proud', label: 'Proud of this', pack: 'moods', tags: ['medal', 'done', 'success', 'winner', 'well done'] },
  { id: 'puppy-eyes', label: 'Pretty please', pack: 'moods', tags: ['beg', 'hope', 'ask', 'cute', 'more time'] },
  { id: 'fast-asleep', label: 'Fast asleep', pack: 'moods', tags: ['sleep', 'night', 'tired', 'bed', 'boring', 'zzz'] },
  { id: 'feeling-sick', label: 'Not feeling well', pack: 'moods', tags: ['sick', 'ill', 'fever', 'absent', 'doctor'] },
  { id: 'not-amused', label: 'Not amused', pack: 'moods', tags: ['bored', 'annoyed', 'serious', 'really', 'no'] },

  { id: 'great-talk', label: 'Great talk', pack: 'campus', tags: ['speaker', 'lecture', 'thank you', 'microphone'] },
  { id: 'mind-blown', label: 'Mind blown', pack: 'campus', tags: ['wow', 'amazing', 'shocked', 'brain'] },
  { id: 'slides-please', label: 'Slides please', pack: 'campus', tags: ['share', 'presentation', 'notes', 'send'] },
  { id: 'louder-please', label: 'Louder please', pack: 'campus', tags: ['sound', 'volume', 'cannot hear', 'microphone'] },
  { id: 'need-a-break', label: 'Need a break', pack: 'campus', tags: ['tired', 'coffee', 'tea', 'pause'] },
  { id: 'thank-you', label: 'Thank you', pack: 'campus', tags: ['thanks', 'grateful', 'heart', 'kind'] },
  { id: 'ship-it', label: 'Ship it', pack: 'campus', tags: ['rocket', 'launch', 'release', 'deploy', 'done'] },
  { id: 'kabale-hills', label: 'Kabale hills', pack: 'campus', tags: ['home', 'mountains', 'green', 'sun'] },
  { id: 'indabax', label: 'IndabaX', pack: 'campus', tags: ['club', 'event', 'machine learning', 'community'] },
  { id: 'kab-ai', label: 'KAB AI', pack: 'campus', tags: ['robot', 'club', 'chip', 'machine learning'] },
  { id: 'cheers', label: 'Cheers', pack: 'campus', tags: ['celebrate', 'drink', 'tea', 'together'] },
  { id: 'well-done', label: 'Well done', pack: 'campus', tags: ['medal', 'success', 'good job', 'congratulations'] },
];

const BY_ID = new Map(STICKERS.map((s) => [s.id, s]));

export const getSticker = (id: unknown): StickerDef | undefined => (typeof id === 'string' ? BY_ID.get(id) : undefined);

export const stickerUrl = (id: string): string => `/stickers/${id}.svg`;
