// Chat: how a message is read, who may write what, what helpers can do, and that nothing is lost, doubled or leaked.
import assert from 'node:assert/strict';
import { readFileSync, rmSync, watch } from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { hasLink, isBlank, measureMessage, parseMessage, shortWait, tidyMessage } from '../src/shared/chat';
import type { ChatCall } from '../server/chat';
import type { StoredUser } from '../server/store';
import type { KabSession, UserRole } from '../src/types/kabmeet';
import { Page, call, firstAdmin, newDataDir, signUp, staff, startServer, type Person, type Server } from './helpers/server';

// The rules are tested on the server module itself, with the time passed in. It gets its own empty data folder.
const ownData = newDataDir();
process.env.KABMEET_DATA_DIR = ownData;
const { handleChat, chatSnapshot, trimStoredChats } = await import('../server/chat');
const { store } = await import('../server/store');
after(() => {
  store.flush();
  rmSync(ownData, { recursive: true, force: true });
});

describe('reading a message', () => {
  const kinds = (text: string, names?: string[]) => parseMessage(text, names).map((p) => p.kind);

  test('emotes stand inside the text, and unknown codes stay text', () => {
    assert.deepEqual(parseMessage('ready :shipit: now'), [
      { kind: 'text', text: 'ready ' },
      { kind: 'emote', code: 'shipit', text: ':shipit:' },
      { kind: 'text', text: ' now' },
    ]);
    assert.deepEqual(kinds('at 10:30:45 :nothing-like-this: ok'), ['text']);
    assert.deepEqual(kinds(':ShipIt::bug:'), ['emote', 'emote']);
  });

  test('a link shows the domain it really goes to', () => {
    const [link] = parseMessage('https://example.org@bad.example/login');
    assert.equal(link!.kind === 'link' && link.text, 'bad.example/login');
    assert.deepEqual(parseMessage('see www.example.org/a.'), [
      { kind: 'text', text: 'see ' },
      { kind: 'link', href: 'https://www.example.org/a', text: 'www.example.org/a' },
      { kind: 'text', text: '.' },
    ]);
    assert.equal((parseMessage('(https://example.org/wiki/Tree_(graph))')[1] as any).href, 'https://example.org/wiki/Tree_(graph)');
    // A letter from another alphabet that looks the same is shown as what it is.
    assert.match((parseMessage('https://ex\u0430mple.org')[0] as any).text, /^xn--/);
    for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'https://', 'http://nodots/x']) assert.equal(hasLink(bad), false, bad);
  });

  test('code is code: no links, emotes or names inside it', () => {
    assert.deepEqual(parseMessage('try `pip install :bug:` first'), [
      { kind: 'text', text: 'try ' },
      { kind: 'code', text: 'pip install :bug:' },
      { kind: 'text', text: ' first' },
    ]);
    assert.deepEqual(parseMessage('look:\n```python\nprint("https://example.org")\n```\nok?'), [
      { kind: 'text', text: 'look:' },
      { kind: 'block', language: 'python', text: 'print("https://example.org")' },
      { kind: 'text', text: 'ok?' },
    ]);
    assert.deepEqual(parseMessage('```npm install```'), [{ kind: 'block', language: '', text: 'npm install' }]);
    assert.deepEqual(kinds('```js\nnever closed'), ['block']);
    assert.deepEqual(kinds('``` ```'), ['text']);
  });

  test('a mention is a person of this chat, by the whole name or the first word of it', () => {
    const names = ['Amina Test', 'Amina Test Two', 'Joel'];
    assert.deepEqual(parseMessage('hi @amina test two!', names)[1], { kind: 'mention', name: 'Amina Test Two', text: '@amina test two' });
    assert.deepEqual(parseMessage('@Joel?', names)[0], { kind: 'mention', name: 'Joel', text: '@Joel' });
    assert.deepEqual(kinds('@joelle @dataclass me@joel', names), ['text']);
  });

  test('HTML stays text', () => {
    assert.deepEqual(parseMessage('<img src=x onerror=alert(1)>'), [{ kind: 'text', text: '<img src=x onerror=alert(1)>' }]);
  });

  test('text has 500 characters, code 4,000, and code does not open the door for a long text', () => {
    assert.equal(measureMessage('x'.repeat(500)).tooLong, false);
    assert.equal(measureMessage('x'.repeat(501)).tooLong, true);
    assert.equal(measureMessage('```\n' + 'x'.repeat(3900) + '\n```').tooLong, false);
    assert.equal(measureMessage('```\n' + 'x'.repeat(4000) + '\n```').tooLong, true);
    assert.equal(measureMessage('``` y ```' + 'x'.repeat(501)).tooLong, true);
  });

  test('hidden direction marks, towers of accents and empty pages are taken out', () => {
    assert.equal(tidyMessage('a\u202egnp.exe'), 'agnp.exe');
    assert.equal(tidyMessage('a' + '\u0301'.repeat(40)), 'a' + '\u0301'.repeat(3));
    assert.equal(tidyMessage('  one\r\n\n\n\n\n\ntwo '), 'one\n\ntwo');
    assert.equal(isBlank('\u200b \u200d\n'), true);
    assert.equal(isBlank('👍'), false);
    assert.equal(tidyMessage('مرحبا بالجميع'), 'مرحبا بالجميع');
  });

  test('waiting times are short and never zero', () => {
    assert.deepEqual([1, 7900, 99_000, 240_000, 7_200_000].map(shortWait), ['1 s', '8 s', '99 s', '4 min', '2 h']);
  });
});

describe('the rules', () => {
  let n = 0;
  const person = (role: UserRole = 'MEMBER', extra: Partial<StoredUser> = {}): StoredUser => {
    const user: StoredUser = {
      id: `usr-test-${++n}`,
      email: `rules.${n}@example.com`,
      universityId: null,
      fullName: `Person ${n}`,
      department: null,
      role,
      createdAt: new Date(0).toISOString(),
      passwordHash: null,
      isActive: true,
      ...extra,
    };
    store.state.users.push(user);
    return user;
  };
  const newSession = (extra: Partial<KabSession> = {}): KabSession => ({
    ...store.state.sessions[0]!,
    id: `sess-rules-${++n}`,
    hostId: 'usr-nobody',
    communitySlug: 'indabax',
    ...extra,
  });

  /** One page of a person: `sent` is what the server answered or told to everyone. */
  function page(session: KabSession, user: StoredUser, onStage = false) {
    const sent: Array<{ event: string; payload: any; to?: (u: StoredUser | null) => boolean }> = [];
    const chat: ChatCall = {
      session,
      user,
      onStage,
      bursts: [],
      reply: (event, payload) => sent.push({ event, payload, to: (u) => u?.id === user.id }),
      tell: (event, payload, to) => sent.push({ event, payload, to }),
    };
    const say = (event: string, payload: Record<string, unknown>, now = T): any => {
      sent.length = 0;
      assert.equal(handleChat(event, payload, chat, now), true);
      return sent[0]?.payload;
    };
    return { sent, say, chat };
  }
  const T = Date.UTC(2026, 0, 5, 10, 0, 0);

  test('events that are not about the chat are left alone', () => {
    const session = newSession();
    const a = page(session, person());
    assert.equal(handleChat('room:join', {}, a.chat, T), false);
    assert.equal(handleChat('toString', {}, a.chat, T), false);
  });

  test('a locked chat stops members, not helpers and not the organizer, whatever their role is', () => {
    const organizer = person('MEMBER');
    const session = newSession({ hostId: organizer.id });
    const moderator = page(session, person('MODERATOR'));
    moderator.say('host:moderation', { chatLocked: true });
    assert.match(page(session, person()).say('chat:send', { text: 'hi' }).message, /locked/);
    assert.equal(page(session, person('LECTURER')).say('chat:send', { text: 'hi' }).text, 'hi');
    const own = page(session, organizer).say('chat:send', { text: 'hi' });
    assert.equal(own.fromHost, true);
  });

  test('slow mode counts for the person, on every page they open', () => {
    const session = newSession();
    page(session, person('HOST')).say('host:moderation', { slowModeSeconds: 10 });
    const amina = person();
    assert.equal(page(session, amina).say('chat:send', { text: 'one' }).text, 'one');
    const refused = page(session, amina).say('chat:send', { text: 'two' }, T + 4000);
    assert.equal(refused.waitMs, 6000);
    assert.equal(chatSnapshot(session, amina, true, T + 4000).chat.waitMs, 6000);
    assert.equal(page(session, amina).say('chat:send', { text: 'two' }, T + 10_000).text, 'two');
  });

  test('a script is stopped after 30 messages in 10 seconds', () => {
    const session = newSession();
    const a = page(session, person());
    for (let i = 0; i < 30; i++) assert.equal(a.say('chat:send', { text: `m${i}` }, T + i).text, `m${i}`);
    assert.match(a.say('chat:send', { text: 'more' }, T + 100).message, /very fast/);
    assert.equal(a.say('chat:send', { text: 'more' }, T + 10_100).text, 'more');
  });

  test('paused people cannot write or ask, and it ends by itself', () => {
    const session = newSession();
    const host = page(session, person('HOST'));
    const noisy = person();
    host.say('chat:quiet', { userId: noisy.id, time: 5 });
    const [standing, list] = host.sent;
    assert.equal(standing!.event, 'chat:standing');
    assert.equal(standing!.payload.quietMs, 300_000);
    assert.deepEqual([standing!.to!(noisy), standing!.to!(person())], [true, false], 'nobody else hears about it');
    assert.equal(list!.payload.paused[0].userId, noisy.id);
    assert.deepEqual([list!.to!(noisy), list!.to!(person('MODERATOR'))], [false, true], 'only helpers get the list');

    const again = page(session, noisy);
    assert.match(again.say('chat:send', { text: 'hey' }, T + 60_000).message, /paused you.*4 min/);
    assert.match(again.say('qa:ask', { text: 'hey' }, T + 60_000).message, /paused you/);
    assert.equal(again.say('chat:send', { text: 'hey' }, T + 300_000).text, 'hey');

    host.say('chat:quiet', { userId: noisy.id, time: 'session' });
    assert.match(again.say('chat:send', { text: 'hey' }, T + 9e9).message, /paused you for this session/);
    host.say('chat:quiet', { userId: noisy.id, time: null });
    assert.equal(again.say('chat:send', { text: 'hey' }, T + 9e9).text, 'hey');
  });

  test('the organizer and helpers cannot be paused, and other times than the listed ones are refused', () => {
    const organizer = person();
    const session = newSession({ hostId: organizer.id });
    const moderator = page(session, person('MODERATOR'));
    for (const target of [organizer, person('LECTURER'), person('ADMIN')]) {
      assert.match(moderator.say('chat:quiet', { userId: target.id, time: 5 }).message, /cannot be paused/);
    }
    for (const time of [7, -1, 'forever', undefined]) moderator.say('chat:quiet', { userId: person().id, time });
    assert.deepEqual(store.getModeration(session.id).quiet ?? {}, {});
  });

  test('a member can do none of what helpers do', () => {
    const session = newSession();
    const other = person();
    const id = page(session, other).say('chat:send', { text: 'mine' }).id;
    const member = page(session, person());
    for (const [event, payload] of [
      ['chat:pin', { messageId: id }],
      ['chat:delete', { messageId: id }],
      ['chat:clear', {}],
      ['chat:quiet', { userId: other.id, time: 5 }],
      ['host:moderation', { chatLocked: true, links: 'everyone' }],
    ] as const) {
      member.say(event, payload);
      assert.deepEqual(member.sent.map((m) => m.event), ['error'], event);
    }
    const mod = store.getModeration(session.id);
    assert.deepEqual([mod.chatLocked, mod.pinnedMessageId, store.state.messages[session.id]!.length], [false, null, 1]);
  });

  test('links are for members of the club unless the host says otherwise', () => {
    const session = newSession();
    const host = page(session, person('HOST'));
    const outsider = page(session, person());
    const member = person();
    store.state.communityFollows.indabax!.push(member.id);
    const text = 'look at https://example.org';
    assert.match(outsider.say('chat:send', { text }).message, /Only members of .* links/);
    assert.equal(outsider.say('chat:send', { text: 'call `fetch("https://example.org")`' }).upvotes, 0, 'code may hold an address');
    assert.equal(page(session, member).say('chat:send', { text }).text, text);
    host.say('host:moderation', { links: 'helpers' });
    assert.match(page(session, member).say('chat:send', { text }).message, /Only the host and helpers/);
    host.say('host:moderation', { links: 'everyone' });
    assert.equal(outsider.say('chat:send', { text }).text, text);
    host.say('host:moderation', { links: 'nobody-knows' });
    assert.equal(store.getModeration(session.id).links, 'everyone', 'an unknown choice changes nothing');
    assert.equal(page(newSession({ isPrivateClass: true }), person()).say('chat:send', { text }).text, text, 'students of a class are members');
  });

  test('pictures: only known ones, words chosen here, and the host can switch them off', () => {
    const session = newSession();
    const a = page(session, person());
    const sticker = a.say('chat:send', { stickerId: 'ship-it', text: 'my own words' });
    assert.deepEqual([sticker.stickerId, sticker.text], ['ship-it', 'Ship it']);
    assert.match(a.say('chat:send', { stickerId: '../../secret' }).message, /not available/);
    assert.match(a.say('chat:send', { gifId: 'toString' }).message, /not available/);
    page(session, person('HOST')).say('host:moderation', { pictures: 'helpers' });
    assert.match(a.say('chat:send', { stickerId: 'ship-it' }).message, /Only the host and helpers/);
    assert.match(a.say('chat:send', { gifId: 'it-works' }).message, /Only the host and helpers/);
  });

  test('one moving picture for each person in 20 seconds', () => {
    const session = newSession();
    const amina = person();
    assert.deepEqual([page(session, amina).say('chat:send', { gifId: 'it-works' }).gifId], ['it-works']);
    assert.equal(page(session, amina).say('chat:send', { gifId: 'still-loading' }, T + 5000).waitMs, 15_000);
    assert.equal(page(session, amina).say('chat:send', { text: 'words are fine' }, T + 5000).text, 'words are fine');
    assert.equal(page(session, person()).say('chat:send', { gifId: 'it-works' }, T + 5000).gifId, 'it-works');
    assert.equal(page(session, amina).say('chat:send', { gifId: 'still-loading' }, T + 20_000).gifId, 'still-loading');
  });

  test('a quote is what the message really said, and goes when that message is deleted', () => {
    const session = newSession();
    const a = page(session, person());
    const first = a.say('chat:send', { text: 'the first\nmessage' });
    const answer = a.say('chat:send', { text: 'an answer', replyTo: first.id });
    assert.deepEqual(answer.replyTo, { id: first.id, userId: first.userId, userName: first.userName, text: 'the first message' });
    assert.equal(a.say('chat:send', { text: 'to nothing', replyTo: 'msg-made-up' }).replyTo, undefined);
    const forged = a.say('chat:send', { text: 'x', replyTo: { id: first.id, userName: 'Somebody', text: 'never said' } });
    assert.match(forged.message, /could not be read/);

    page(session, person('HOST')).say('chat:delete', { messageId: first.id });
    const kept = store.state.messages[session.id]!.find((m) => m.id === answer.id)!;
    assert.deepEqual(kept.replyTo, { id: first.id, userName: '', text: '' });
    assert.ok(!JSON.stringify(store.state.messages[session.id]).includes('the first'));
  });

  test('Bytes: a highlight without them is refused, and only the listed amounts exist', () => {
    const session = newSession();
    const a = page(session, person());
    assert.match(a.say('chat:send', { text: 'look here', cheer: 128 }).message, /You need 128 Bytes/);
    assert.match(a.say('chat:send', { text: 'look here', cheer: 1 }).message, /could not be read/);
    assert.equal(store.state.messages[session.id], undefined);
  });

  test('the same id from the same browser is one message, also in slow mode, and only for that person', () => {
    const session = newSession();
    page(session, person('HOST')).say('host:moderation', { slowModeSeconds: 30 });
    const amina = person();
    const first = page(session, amina).say('chat:send', { text: 'once', nonce: 'browser-id-1' });
    const again = page(session, amina);
    assert.equal(again.say('chat:send', { text: 'once', nonce: 'browser-id-1' }, T + 2000).id, first.id);
    assert.equal(again.sent[0]!.to!(person()), false, 'the others already have it');
    page(session, person()).say('chat:send', { text: 'someone else', nonce: 'browser-id-1' });
    assert.deepEqual(store.state.messages[session.id]!.map((m) => m.text), ['once', 'someone else']);
  });

  test('a like is taken back by a second press, and pages do not learn who likes what', () => {
    const session = newSession();
    const amina = person();
    const a = page(session, amina);
    const { id } = a.say('chat:send', { text: 'like me' });
    assert.equal(a.say('chat:upvote', { messageId: id }).upvotes, 1);
    assert.equal(page(session, person()).say('chat:upvote', { messageId: id }).upvotes, 2);
    const seen = chatSnapshot(session, amina, true, T).messages[0]!;
    assert.deepEqual([seen.liked, seen.upvotes, 'likedBy' in seen], [true, 2, false]);
    assert.equal(chatSnapshot(session, null, true, T).messages[0]!.liked, undefined);
    assert.equal(a.say('chat:upvote', { messageId: id }).upvotes, 1);
    for (let i = 0; i < 20; i++) a.say('chat:upvote', { messageId: id });
    assert.ok(store.state.messages[session.id]![0]!.upvotes <= 2);
  });

  test('blocked words are hidden, also in a quote of an older message', () => {
    const session = newSession();
    const a = page(session, person());
    const old = a.say('chat:send', { text: 'a badword here' });
    page(session, person('HOST')).say('host:moderation', { blockedWords: ['BadWord', '(', ''] });
    assert.equal(a.say('chat:send', { text: 'another BADWORD (' }).text, 'another *** ***');
    assert.equal(a.say('chat:send', { text: 'yes', replyTo: old.id }).replyTo.text, 'a *** here');
  });

  test('500 messages are kept, 200 go to a new page, and the pinned one is always there', () => {
    const session = newSession();
    store.state.messages[session.id] = Array.from({ length: 900 }, (_, i) => ({
      id: `msg-old-${i}`,
      sessionId: session.id,
      userId: 'usr-nobody',
      userName: 'Nobody',
      userRole: 'MEMBER',
      text: `old ${i}`,
      upvotes: 0,
      createdAt: new Date(i).toISOString(),
    }));
    page(session, person('HOST')).say('chat:pin', { messageId: 'msg-old-3' });
    trimStoredChats();
    const kept = store.state.messages[session.id]!;
    assert.deepEqual([kept.length, kept[0]!.id, kept[1]!.id], [500, 'msg-old-3', 'msg-old-401']);
    page(session, person()).say('chat:send', { text: 'new' });
    assert.equal(store.state.messages[session.id]!.length, 500);
    assert.equal(store.getModeration(session.id).droppedMessages, 401);
    const { messages, pinnedMessageId } = chatSnapshot(session, null, true, T);
    assert.deepEqual([messages.length, messages[0]!.id, messages.at(-1)!.text, pinnedMessageId], [201, 'msg-old-3', 'new', 'msg-old-3']);
  });

  test('someone who is not inside gets no messages, no pinned one and no names of paused people', () => {
    const session = newSession();
    const host = person('HOST');
    page(session, host).say('chat:send', { text: 'secret' });
    page(session, host).say('chat:quiet', { userId: person().id, time: 5 });
    const door = chatSnapshot(session, host, false, T);
    assert.deepEqual([door.messages, door.pinnedMessageId, door.blockedWords, door.chat.paused, door.chat.helper], [[], null, [], undefined, false]);
  });

  test('clearing takes everything, also the pinned one', () => {
    const session = newSession();
    const host = page(session, person('HOST'));
    const { id } = host.say('chat:send', { text: 'one' });
    host.say('chat:pin', { messageId: id });
    host.say('chat:clear', {});
    assert.deepEqual([store.state.messages[session.id], store.getModeration(session.id).pinnedMessageId], [[], null]);
  });
});

describe('on a running server', () => {
  const SESSION = 'sess-ml-python';
  let server: Server;
  let admin: Person;
  const pages: Page[] = [];
  const open = async (person: Person | null, session = SESSION): Promise<Page> => {
    const page = new Page(server.base, session, person);
    pages.push(page);
    await page.until('the page opens', (p) => Boolean(p.state));
    return page;
  };
  const texts = (page: Page) => page.inbox.filter((m) => m.event === 'chat:message').map((m) => m.payload.text);

  before(async () => {
    server = await startServer();
    admin = await firstAdmin(server);
  });
  after(async () => {
    for (const page of pages) page.close();
    await server.stop();
    rmSync(server.dataDir, { recursive: true, force: true });
  });

  test('paused stays paused after a reconnect, and only the person hears it', async () => {
    const noisy = await signUp(server, 'Noisy Test');
    const host = await open(await staff(server, admin, 'Helper Test', 'MODERATOR'));
    const [page, other] = [await open(noisy), await open(await signUp(server, 'Quiet Test'))];
    host.send('chat:quiet', { userId: noisy.user.id, time: 30 });
    await page.until('they hear it', (p) => p.received('chat:standing'));
    page.close();
    const again = await open(noisy);
    assert.ok(again.state.chat.quietMs > 29 * 60_000);
    again.send('chat:send', { text: 'let me in' });
    await again.until('the refusal', (p) => p.received('chat:refused'));
    await other.settled();
    for (const secret of ['chat:standing', 'chat:paused', 'let me in']) assert.equal(other.received(secret), false, secret);
    assert.deepEqual([other.state.chat.helper, other.state.chat.paused], [false, undefined]);
  });

  test('a message goes to everyone inside once, and a normal stop loses nothing', async () => {
    const amina = await signUp(server, 'Amina Test');
    const a = await open(amina);
    const b = await open(null);
    a.send('chat:send', { text: 'kept through the stop', nonce: 'stop-test-1' });
    a.send('chat:send', { text: 'kept through the stop', nonce: 'stop-test-1' });
    await b.until('the message', (p) => p.received('kept through the stop'));
    const { dataDir } = server;
    await server.stop(); // less than a second later: the chat was not in the file yet
    server = await startServer(dataDir);
    const late = await open(amina);
    assert.equal(late.state.messages.filter((m: any) => m.text === 'kept through the stop').length, 1);
    assert.deepEqual(texts(b), ['kept through the stop']);
    late.send('chat:send', { text: 'kept through the stop', nonce: 'stop-test-1' });
    await late.settled();
    assert.equal(JSON.parse(readFileSync(path.join(dataDir, 'kabmeet-store.json'), 'utf8')).messages[SESSION].filter((m: any) => m.nonce === 'stop-test-1').length, 1);
  });

  test('100 people write at once: everyone gets each message once, and the data file is written a few times, not 100', { timeout: 60_000 }, async () => {
    const people = await Promise.all(Array.from({ length: 100 }, (_, i) => signUp(server, `Student ${i}`)));
    const crowd = await Promise.all(people.map((p) => open(p)));
    await crowd[0]!.settled();
    let writes = 0;
    const watcher = watch(server.dataDir, (_type, file) => {
      if (file === 'kabmeet-store.json') writes += 1;
    });
    crowd.forEach((p, i) => p.send('chat:send', { text: `from ${i}`, nonce: `crowd-${1000 + i}` }));
    const wanted = Array.from({ length: 100 }, (_, i) => `from ${i}`).sort();
    await Promise.all(crowd.map((p) => p.until('100 messages', (q) => texts(q).length >= 100)));
    for (const p of crowd) assert.deepEqual(texts(p).sort(), wanted);
    watcher.close();
    assert.ok(writes <= 6, `the data file was written ${writes} times`);
  });
});
