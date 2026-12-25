/*
 * Emotes: tiny pictures inside a line of chat, written as :code:. Files live in public/emotes/<code>.svg.
 * A message keeps the text (":shipit:"), and the browser draws the picture.
 */

export interface EmoteDef {
  /** Small letters and numbers only, without the colons. */
  code: string;
  label: string;
  /** One of EMOTE_GROUPS. */
  group: string;
  tags: readonly string[];
}

export const EMOTE_GROUPS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'moods', label: 'Moods' },
  { id: 'code', label: 'Code' },
];

export const EMOTES: readonly EmoteDef[] = [
  { code: 'kablol', label: 'Laughing crane', group: 'moods', tags: ['funny', 'haha', 'joke', 'tears'] },
  { code: 'kabsmile', label: 'Happy crane', group: 'moods', tags: ['smile', 'good', 'joy', 'nice'] },
  { code: 'kabhype', label: 'Excited crane', group: 'moods', tags: ['star', 'wow', 'yes', 'ready'] },
  { code: 'kablove', label: 'Crane in love', group: 'moods', tags: ['heart', 'like', 'beautiful'] },
  { code: 'kabrage', label: 'Furious crane', group: 'moods', tags: ['angry', 'fire', 'mad', 'hot'] },
  { code: 'kabcry', label: 'Crying crane', group: 'moods', tags: ['sad', 'tears', 'pain', 'failed'] },
  { code: 'kabthink', label: 'Thinking crane', group: 'moods', tags: ['idea', 'hmm', 'question', 'wait'] },
  { code: 'kabhuh', label: 'Confused crane', group: 'moods', tags: ['lost', 'what', 'why', 'question'] },
  { code: 'kabcool', label: 'Cool crane', group: 'moods', tags: ['sunglasses', 'calm', 'boss', 'easy'] },
  { code: 'kabwow', label: 'Shocked crane', group: 'moods', tags: ['surprise', 'no way', 'scared'] },
  { code: 'kabsweat', label: 'Nervous crane', group: 'moods', tags: ['worried', 'afraid', 'stress', 'exam'] },
  { code: 'kabwink', label: 'Winking crane', group: 'moods', tags: ['ok', 'sure', 'joke', 'secret'] },
  { code: 'kabhi', label: 'Hello from the crane', group: 'moods', tags: ['hi', 'hello', 'calm', 'listening'] },
  { code: 'kabproud', label: 'Proud crane', group: 'moods', tags: ['done', 'success', 'winner'] },
  { code: 'kabmeh', label: 'Bored crane', group: 'moods', tags: ['annoyed', 'whatever', 'really'] },
  { code: 'kabmad', label: 'Angry crane', group: 'moods', tags: ['serious', 'no', 'focus'] },
  { code: 'kabsad', label: 'Sad crane', group: 'moods', tags: ['tear', 'sorry', 'miss'] },
  { code: 'kabplease', label: 'Begging crane', group: 'moods', tags: ['please', 'hope', 'ask', 'cute'] },
  { code: 'kabparty', label: 'Party crane', group: 'moods', tags: ['celebrate', 'birthday', 'win'] },
  { code: 'kabtired', label: 'Tired crane', group: 'moods', tags: ['exhausted', 'long day', 'break'] },
  { code: 'kabsleep', label: 'Sleeping crane', group: 'moods', tags: ['night', 'bed', 'boring', 'zzz'] },
  { code: 'kabsick', label: 'Sick crane', group: 'moods', tags: ['ill', 'dizzy', 'virus'] },
  { code: 'kabdead', label: 'Finished crane', group: 'moods', tags: ['dead', 'too much', 'over', 'exam'] },
  { code: 'kabevil', label: 'Crane with a plan', group: 'moods', tags: ['evil', 'trick', 'idea', 'smile'] },

  { code: 'shipit', label: 'Ship it', group: 'code', tags: ['rocket', 'launch', 'deploy', 'release'] },
  { code: 'bug', label: 'Bug', group: 'code', tags: ['error', 'insect', 'problem', 'broken'] },
];

const BY_CODE = new Map(EMOTES.map((e) => [e.code, e]));
export const getEmote = (code: string): EmoteDef | undefined => BY_CODE.get(code.toLowerCase());
export const emoteUrl = (code: string): string => `/emotes/${code}.svg`;
