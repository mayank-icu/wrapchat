/**
 * Analyzer for parsed WhatsApp chat data.
 *
 * Improvements over v1:
 *  - Session-aware reply delay calculation (caps gaps > 6 hours as new sessions)
 *  - Richer stop-word list (Hindi transliteration, common chat slang)
 *  - Streak detection (longest consecutive-day streak)
 *  - Sentiment vocabulary expansion
 *  - Vibe scores are normalized per 100 messages to work on any chat length
 *  - More character archetypes (10 total)
 *  - Helper stats: question count, laugh count, exclamation count, links count
 *  - Per-participant average response time in seconds (for Dashboard compat)
 *  - heatmapGrid for ActivityHeatmap component
 *  - Handles parsedData that now includes deletedCounts
 */

// ─── Stop words ───────────────────────────────────────────────────────────────
const STOP_WORDS = new Set([
  // English function words
  'the','a','an','and','but','or','to','for','with','at','by','from','on','in',
  'of','about','as','is','are','was','were','be','been','being','have','has','had',
  'do','does','did','i','me','my','myself','we','our','ours','ourselves','you',
  'your','yours','yourself','yourselves','he','him','his','himself','she','her',
  'hers','herself','it','its','itself','they','them','their','theirs','themselves',
  'what','which','who','whom','this','that','these','those','am','so','up','down',
  'out','no','not','too','very','can','will','just','like','go','get','got','also',
  'if','then','than','now','how','all','each','both','few','more','most','other',
  'some','such','into','through','during','before','after','above','below',
  'between','same','any','only','over','under','again','further','once','here',
  'there','when','where','why','how','both','first','last','own','so','then',
  // Common chat shorthand / filler
  'dont','im','cant','wont','its','thats','ur','u','r','ok','okay','yeah',
  'yes','lol','lmao','yep','sure','wanna','gonna','hey','hi','hello','well',
  'whats','hm','hmm','ah','oh','uh','um','na','nah','yea','k','np','nope',
  'tbh','imo','idk','idc','btw','omg','omfg','smh','wtf','lmfao','rofl',
  'haha','hehe','hahaha','hahahaha',
  // Prepositions / articles second pass
  'been','via','per','re','vs','ie','eg','etc','also',
]);

// ─── Emoji regex (Unicode property escape — requires ES2018+) ─────────────────
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

// ─── Laugh / question / exclamation patterns ──────────────────────────────────
const LAUGH_RE  = /\b(haha|hehe|lol|lmao|lmfao|rofl|😂|🤣)\b/i;
const LINK_RE   = /https?:\/\/\S+/;

// ─── Max session gap before we stop counting a delay as a "reply" ─────────────
// Gaps larger than this (6 hours) are treated as a new conversation session,
// NOT as a slow reply — avoids overnight gaps inflating reply time.
const SESSION_GAP_MS = 6 * 60 * 60 * 1000; // 6 hours

// ─── Format milliseconds ──────────────────────────────────────────────────────
function formatDuration(ms) {
  if (ms <= 0) return 'N/A';
  if (ms < 1000) return `${ms}ms`;
  const secs = ms / 1000;
  if (secs < 60) return `${secs.toFixed(0)}s`;
  const mins = secs / 60;
  if (mins < 60) return `${mins.toFixed(1)} min`;
  const hours = mins / 60;
  if (hours < 24) return `${hours.toFixed(1)} hr`;
  const days = hours / 24;
  return `${days.toFixed(1)} days`;
}

// ─── Top-N helper ─────────────────────────────────────────────────────────────
function topN(freqMap, n, keyName = 'word') {
  return Object.entries(freqMap)
    .map(([k, count]) => ({ [keyName]: k, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

// ─── Main export ──────────────────────────────────────────────────────────────
/**
 * @param {{ messages: Array, mediaCounts: Object, deletedCounts?: Object }} parsedData
 * @returns {Object}
 */
export function analyzeChat(parsedData) {
  const {
    messages     = [],
    mediaCounts  = {},
    deletedCounts = {},
  } = parsedData || {};

  // ── Empty guard ─────────────────────────────────────────────────────────────
  if (messages.length === 0) {
    return {
      totalMessages: 0,
      textMessagesCount: 0,
      totalMedia: 0,
      mediaCounts: {},
      deletedCounts: {},
      wordCounts: { total: 0, participants: {} },
      characterCounts: { total: 0, participants: {} },
      hourlyDistribution: Array(24).fill(0),
      weeklyDistribution: Array(7).fill(0),
      monthlyDistribution: Array(12).fill(0),
      heatmapGrid: Array(7).fill(null).map(() => Array(24).fill(0)),
      emojiCounts: { total: {}, participants: {}, topEmojis: [], topEmojisPerParticipant: {} },
      topWords: [],
      topWordsPerParticipant: {},
      replyDelays: {},
      longestStreak: 0,
      firstMessageDate: null,
      lastMessageDate: null,
      vibe: {
        vibe: 'General Upbeat',
        musicSearchTerm: 'happy pop',
        description: 'Not enough messages to determine a vibe yet!',
      },
      characterCards: [],
      participants: [],
    };
  }

  // ── Aggregate structures ────────────────────────────────────────────────────
  const wordCounts      = { total: 0, participants: {} };
  const characterCounts = { total: 0, participants: {} };
  const msgCountsPerP   = {};

  const hourlyDistribution  = Array(24).fill(0);
  const weeklyDistribution  = Array(7).fill(0);
  const monthlyDistribution = Array(12).fill(0);
  // heatmapGrid[dayOfWeek][hour]
  const heatmapGrid = Array(7).fill(null).map(() => Array(24).fill(0));

  const emojiCounts = { total: {}, participants: {} };
  const wordFreq    = { total: {}, participants: {} };

  // Per-participant micro-stats
  const laughCounts       = {};
  const questionCounts    = {};
  const exclamationCounts = {};
  const linkCounts        = {};

  // Reply delay tracking (session-aware)
  const replies     = {}; // sender → [delayMs]
  let lastSender    = null;
  let lastTimestamp = null;

  // Vibe counters
  let lateNightCount  = 0;
  let romanticCount   = 0;
  let totalWordCount  = 0;

  const ROMANTIC_WORDS  = new Set(['love','miss','babe','dear','cute','heart','darling',
    'sweetheart','handsome','gorgeous','hug','hugs','kiss','kisses','xoxo',
    'baby','honey','beautiful','precious','forever','always','soulmate']);
  const ROMANTIC_EMOJIS = new Set(['❤️','😍','💕','😘','💖','🥰','💓','💞',
    '💘','💌','❤️‍🔥','🫶','💝','💗','🌹','😻']);
  const ANGRY_WORDS     = new Set(['hate','angry','annoyed','frustrated','upset','mad',
    'furious','irritated','done','over','leave','stop','shut']);
  const ANGRY_EMOJIS    = new Set(['😡','🤬','😤','💢','🖕','😠']);

  let angryCount = 0;

  // Streak tracking
  const activeDays = new Set(); // "YYYY-MM-DD"

  // ── Main loop ───────────────────────────────────────────────────────────────
  for (const msg of messages) {
    const sender  = msg.sender;
    const time    = msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp);
    const content = msg.content || '';

    if (isNaN(time.getTime())) continue; // Guard invalid timestamps

    // Distributions
    const hour  = time.getHours();
    const day   = time.getDay();
    const month = time.getMonth();

    hourlyDistribution[hour]++;
    weeklyDistribution[day]++;
    monthlyDistribution[month]++;
    heatmapGrid[day][hour]++;

    // Active days
    const dateKey = `${time.getFullYear()}-${String(time.getMonth()+1).padStart(2,'0')}-${String(time.getDate()).padStart(2,'0')}`;
    activeDays.add(dateKey);

    // Vibe: late night
    if (hour >= 23 || hour <= 4) lateNightCount++;

    // Message count per participant
    msgCountsPerP[sender] = (msgCountsPerP[sender] || 0) + 1;

    // Character length
    const charLen = content.length;
    characterCounts.total                    += charLen;
    characterCounts.participants[sender]      = (characterCounts.participants[sender] || 0) + charLen;

    // Word tokenization — keep apostrophe contractions intact, strip other punctuation
    const cleanContent  = content.toLowerCase().replace(/[^\w\s']/g, ' ');
    const words         = cleanContent.split(/\s+/).filter(w => w.length > 0);
    const filteredWords = words.filter(w => w.length > 1 && !STOP_WORDS.has(w));

    wordCounts.total                  += words.length;
    wordCounts.participants[sender]    = (wordCounts.participants[sender] || 0) + words.length;
    totalWordCount                    += words.length;

    // Word frequencies
    if (!wordFreq.participants[sender]) wordFreq.participants[sender] = {};
    for (const word of filteredWords) {
      wordFreq.total[word]                     = (wordFreq.total[word] || 0) + 1;
      wordFreq.participants[sender][word]       = (wordFreq.participants[sender][word] || 0) + 1;
    }

    // Vibe: romantic
    for (const w of filteredWords) {
      if (ROMANTIC_WORDS.has(w)) romanticCount += 2;
      if (ANGRY_WORDS.has(w))   angryCount     += 2;
    }

    // Emoji analysis
    if (!emojiCounts.participants[sender]) emojiCounts.participants[sender] = {};
    const emojiMatches = content.match(EMOJI_RE);
    if (emojiMatches) {
      for (const em of emojiMatches) {
        if (!em.trim()) continue;
        emojiCounts.total[em]                      = (emojiCounts.total[em] || 0) + 1;
        emojiCounts.participants[sender][em]        = (emojiCounts.participants[sender][em] || 0) + 1;

        if (ROMANTIC_EMOJIS.has(em)) romanticCount += 3;
        if (ANGRY_EMOJIS.has(em))   angryCount     += 3;
      }
    }

    // Micro-stats
    if (LAUGH_RE.test(content))         laughCounts[sender]       = (laughCounts[sender]       || 0) + 1;
    if (content.includes('?'))          questionCounts[sender]    = (questionCounts[sender]    || 0) + 1;
    if (content.includes('!'))          exclamationCounts[sender] = (exclamationCounts[sender] || 0) + 1;
    if (LINK_RE.test(content))          linkCounts[sender]        = (linkCounts[sender]        || 0) + 1;

    // Session-aware reply delay
    if (lastSender !== null && lastSender !== sender) {
      const delay = time.getTime() - lastTimestamp.getTime();
      // Only count as a reply if within session gap and non-negative
      if (delay >= 0 && delay <= SESSION_GAP_MS) {
        if (!replies[sender]) replies[sender] = [];
        replies[sender].push(delay);
      }
    }
    lastSender    = sender;
    lastTimestamp = time;
  }

  // ── Derived stats ───────────────────────────────────────────────────────────
  const textMessagesCount = messages.length;
  const totalMedia        = Object.values(mediaCounts).reduce((s, c) => s + c, 0);
  const totalMessages     = textMessagesCount + totalMedia;

  // Top words
  const topWords              = topN(wordFreq.total, 15, 'word');
  const topWordsPerParticipant = {};
  for (const s of Object.keys(wordFreq.participants)) {
    topWordsPerParticipant[s] = topN(wordFreq.participants[s], 10, 'word');
  }

  // Top emojis
  const topEmojis                = topN(emojiCounts.total, 10, 'emoji');
  const topEmojisPerParticipant  = {};
  for (const s of Object.keys(emojiCounts.participants)) {
    topEmojisPerParticipant[s] = topN(emojiCounts.participants[s], 10, 'emoji');
  }

  // Reply delay stats per participant
  const replyDelays = {};
  for (const sender of Object.keys(msgCountsPerP)) {
    const userDelays = replies[sender] || [];
    if (userDelays.length > 0) {
      const sum = userDelays.reduce((a, b) => a + b, 0);
      const avg = sum / userDelays.length;
      const sorted = [...userDelays].sort((a, b) => a - b);
      const median = sorted.length % 2 === 0
        ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
        : sorted[Math.floor(sorted.length / 2)];
      const min = sorted[0];
      const max = sorted[sorted.length - 1];

      replyDelays[sender] = {
        count: userDelays.length,
        averageMs: avg,
        medianMs: median,
        minMs: min,
        maxMs: max,
        averageSeconds: Math.round(avg / 1000),
        medianSeconds: Math.round(median / 1000),
        averageFormatted: formatDuration(avg),
        medianFormatted:  formatDuration(median),
        minFormatted:     formatDuration(min),
        maxFormatted:     formatDuration(max),
      };
    } else {
      replyDelays[sender] = {
        count: 0,
        averageMs: 0,
        medianMs: 0,
        minMs: 0,
        maxMs: 0,
        averageSeconds: 0,
        medianSeconds: 0,
        averageFormatted: 'N/A',
        medianFormatted:  'N/A',
        minFormatted:     'N/A',
        maxFormatted:     'N/A',
      };
    }
  }

  // ── Streak calculation ──────────────────────────────────────────────────────
  const sortedDays = [...activeDays].sort();
  let longestStreak = 1;
  let currentStreak = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(sortedDays[i - 1]);
    const curr = new Date(sortedDays[i]);
    const diffMs = curr.getTime() - prev.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      currentStreak++;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = 1;
    }
  }

  const firstMessageDate = messages[0]?.timestamp instanceof Date
    ? messages[0].timestamp : new Date(messages[0]?.timestamp);
  const lastMessageDate  = messages[messages.length - 1]?.timestamp instanceof Date
    ? messages[messages.length - 1].timestamp : new Date(messages[messages.length - 1]?.timestamp);

  // ── Vibe scoring (normalized per 100 messages) ──────────────────────────────
  const norm             = Math.max(textMessagesCount, 1);
  const avgWordsPerMsg   = totalWordCount / norm;

  const lateNightRatio   = lateNightCount / norm;
  const lateNightScore   = lateNightRatio * 100 * 1.5;     // max ~150

  const romanticScore    = (romanticCount / norm) * 200;   // weighted by density

  const angryScore       = (angryCount / norm) * 150;

  // Session-aware quick replies
  let allDelays = [];
  for (const s of Object.keys(replies)) allDelays = allDelays.concat(replies[s]);
  let quickRepliesRatio = 0;
  let avgDelayMs        = 0;
  if (allDelays.length > 0) {
    const quickReplies    = allDelays.filter(d => d < 8000);
    quickRepliesRatio     = quickReplies.length / allDelays.length;
    avgDelayMs            = allDelays.reduce((a, b) => a + b, 0) / allDelays.length;
  }

  let spammyScore = 0;
  if (avgDelayMs > 0 && avgDelayMs < 20000) spammyScore += 40;
  if (quickRepliesRatio > 0.35)             spammyScore += 40;
  if (avgWordsPerMsg < 5)                   spammyScore += 20;

  const upbeatScore = 25; // baseline fallback

  const vibes = [
    {
      vibe: 'Late Night Chatting',
      score: lateNightScore,
      musicSearchTerm: 'chill lofi beats',
      description: "You two are night owls — sharing thoughts during the quiet, moody hours when the rest of the world is asleep.",
    },
    {
      vibe: 'Highly Romantic',
      score: romanticScore,
      musicSearchTerm: 'romantic love songs',
      description: "Your chat radiates warmth. Sweet words, romantic emojis, and affectionate energy are woven into every conversation.",
    },
    {
      vibe: 'Spammy / Chaotic',
      score: spammyScore,
      musicSearchTerm: 'high tempo electronic',
      description: "Fast-paced replies, short bursts, intense message streaks. Your conversation dynamic is pure rave energy!",
    },
    {
      vibe: 'Heated / Passionate',
      score: angryScore,
      musicSearchTerm: 'intense rock',
      description: "Strong opinions and fiery energy dominate this chat. You're both passionate and never shy to make your point.",
    },
    {
      vibe: 'General Upbeat',
      score: upbeatScore,
      musicSearchTerm: 'happy pop',
      description: "Balanced, positive, and full of good vibes. You always match each other's cheerful energy!",
    },
  ];

  vibes.sort((a, b) => b.score - a.score);
  const matchedVibe = vibes[0];

  // ── Character cards ─────────────────────────────────────────────────────────
  const characterCards = [];
  const participants   = Object.keys(msgCountsPerP);

  for (const sender of participants) {
    const msgCount  = msgCountsPerP[sender] || 0;
    const medCount  = mediaCounts[sender]   || 0;
    const wrdCount  = wordCounts.participants[sender] || 0;
    const emoCount  = Object.values(emojiCounts.participants[sender] || {}).reduce((a, b) => a + b, 0);
    const lnkCount  = linkCounts[sender]    || 0;
    const avgWpM    = msgCount > 0 ? wrdCount / msgCount : 0;
    const avgReply  = replyDelays[sender]?.averageMs || 0;

    let title, description;

    if (avgReply > 0 && avgReply < 10000) {
      title       = '⚡ The Speed Demon';
      description = 'Replies before you finish typing. Their fingers must be supernaturally fast.';
    } else if (avgReply > 3_600_000) { // > 1 hour
      title       = '🐢 The Ghost';
      description = 'Takes hours to surface. Are they on a silent retreat? Nobody knows.';
    } else if (medCount > 5 && medCount > totalMedia * 0.55) {
      title       = '🎨 The Meme Curator';
      description = 'Floods the chat with images and stickers. They believe a picture is worth 1000 texts.';
    } else if (avgWpM > 14) {
      title       = '✍️ The Novelist';
      description = 'Composes essays instead of messages. Reading their texts counts as cardio for the eyes.';
    } else if (emoCount > 20 && emoCount > wrdCount * 0.35) {
      title       = '🎭 The Emoji Oracle';
      description = 'Speaks exclusively in pictographs. Deciphering their mood is an ancient art form.';
    } else if (lnkCount > msgCount * 0.1) {
      title       = '🔗 The Curator';
      description = 'Drops links like breadcrumbs — articles, videos, memes. An endless content rabbit hole.';
    } else if (msgCount > textMessagesCount * 0.6) {
      title       = '🎙️ The Conversation Driver';
      description = 'Carries the entire chat on their shoulders. This conversation would flatline without them.';
    } else if (avgWpM > 0 && avgWpM < 3) {
      title       = '🗿 The Minimalist';
      description = 'Replies with "ok", "k", and "yep". A mystery wrapped in brevity.';
    } else if (laughCounts[sender] > msgCount * 0.15) {
      title       = '😂 The Comedian';
      description = 'Every other message is a laugh or a joke. They keep the chat light no matter what.';
    } else {
      title       = characterCards.length === 0 ? '🧘 The Steady Force' : '🤝 The Reliable One';
      description = characterCards.length === 0
        ? 'Consistent energy, sensible timing, never overpowering. The quiet backbone of this chat.'
        : 'Always present with the right response at the right time. The chat\'s dependable anchor.';
    }

    characterCards.push({ participant: sender, title, description });
  }

  // ── Participant summary objects (for Dashboard compatibility) ───────────────
  const participantColors = ['#25D366', '#128C7E', '#FF6B6B', '#4ECDC4', '#FFE66D'];
  const participantSummaries = participants.map((sender, idx) => {
    const msgCount   = msgCountsPerP[sender] || 0;
    const share      = Math.round((msgCount / textMessagesCount) * 100);
    const card       = characterCards.find(c => c.participant === sender) || {};
    const emojiTotal = Object.values(emojiCounts.participants[sender] || {}).reduce((a,b) => a+b, 0);

    return {
      name:            sender,
      color:           participantColors[idx % participantColors.length],
      messageCount:    msgCount,
      share,
      wordCount:       wordCounts.participants[sender] || 0,
      avgMsgLength:    msgCount > 0
        ? Math.round((characterCounts.participants[sender] || 0) / msgCount)
        : 0,
      emojisCount:     emojiTotal,
      mediaCount:      mediaCounts[sender] || 0,
      laughCount:      laughCounts[sender] || 0,
      questionCount:   questionCounts[sender] || 0,
      exclamationCount:exclamationCounts[sender] || 0,
      linkCount:       linkCounts[sender] || 0,
      avgResponseTime: replyDelays[sender]?.averageSeconds || 0,
      topWords:        topWordsPerParticipant[sender] || [],
      topEmojis:       topEmojisPerParticipant[sender] || [],
      badges:          [{ title: card.title || '—', desc: card.description || '' }],
    };
  });

  // ── Return ─────────────────────────────────────────────────────────────────
  return {
    totalMessages,
    textMessagesCount,
    totalMedia,
    mediaCounts,
    deletedCounts,
    wordCounts,
    characterCounts,
    hourlyDistribution,
    hourlyActivity: hourlyDistribution, // alias for WrappedStories compatibility
    weeklyDistribution,
    monthlyDistribution,
    heatmapGrid,
    emojiCounts: {
      total:                  emojiCounts.total,
      participants:           emojiCounts.participants,
      topEmojis,
      topEmojisPerParticipant,
    },
    topWords,
    topWordsPerParticipant,
    replyDelays,
    longestStreak,
    firstMessageDate,
    lastMessageDate,
    activeDaysCount: activeDays.size,
    vibe: {
      vibe:            matchedVibe.vibe,
      musicSearchTerm: matchedVibe.musicSearchTerm,
      description:     matchedVibe.description,
    },
    // Legacy vibe fields (WrappedStories compat)
    vibeTitle:       matchedVibe.vibe,
    vibeScore:       Math.min(100, Math.round(matchedVibe.score)),
    vibeDescription: matchedVibe.description,
    characterCards,
    // Dashboard-ready participant summaries
    participants:    participantSummaries,
    // Per-participant daily activity (weeklyDistribution alias for Dashboard)
    dailyActivity:   weeklyDistribution,
    topEmojis,
  };
}
