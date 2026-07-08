/**
 * Robust WhatsApp chat export parser.
 *
 * Supported export formats:
 *  ANDROID  → dd/mm/yy, hh:mm - Sender: Message
 *  ANDROID  → dd/mm/yyyy, hh:mm - Sender: Message
 *  ANDROID  → mm/dd/yy, hh:mm - Sender: Message           (US locale)
 *  IOS      → [dd/mm/yy, hh:mm:ss AM] Sender: Message
 *  IOS      → [dd/mm/yyyy, hh:mm:ss AM] Sender: Message
 *  IOS      → [mm/dd/yy, hh:mm:ss AM] Sender: Message     (US locale)
 *
 * Features:
 *  - Auto-detects Android vs iOS export format
 *  - Auto-detects DD/MM vs MM/DD date ordering
 *  - Strips all invisible Unicode control characters
 *  - Multi-line message grouping
 *  - Comprehensive system message filtering (30+ patterns)
 *  - Multi-locale media omission detection
 *  - Tracks deleted messages separately
 */

// ─── Invisible / directional Unicode markers WhatsApp inserts ─────────────────
import { sampleChatLog } from './sampleData';

const CONTROL_CHAR_RE = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\uFEFF]/g;

function cleanString(str) {
  return str.replace(CONTROL_CHAR_RE, '').trim();
}

// ─── Regexes for the two line-header formats ──────────────────────────────────

// Android: "dd/mm/yy, HH:MM - " or "dd/mm/yy, HH:MM AM - "
const ANDROID_HEADER_RE =
  /^(\d{1,2})\/(\d{1,2})\/(\d{2,4}),\s*(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([aApP][mM]))?\s*-\s*([\s\S]*)$/;

// iOS:     "[dd/mm/yy, HH:MM:SS AM] Sender: Message"
const IOS_HEADER_RE =
  /^\[(\d{1,2})\/(\d{1,2})\/(\d{2,4}),\s*(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([aApP][mM]))?\]\s*([\s\S]*)$/;

// A quick probe regex (no capture groups, just tests if a line looks like a header)
const ANDROID_PROBE_RE = /^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}/;
const IOS_PROBE_RE     = /^\[\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}/;

// ─── System message patterns ──────────────────────────────────────────────────
// All matched against lower-cased content AFTER the header is stripped.
const SYSTEM_PATTERNS = [
  // Encryption notice
  /messages and calls are end-to-end encrypted/,
  // Group admin actions
  /created (group|community)/,
  /changed the (group|subject|icon|description|community)/,
  /changed this group('s|s') (icon|name|description|settings)/,
  /changed the (subject|description) to/,
  /pinned a message/,
  /unpinned a message/,
  // Membership changes
  /added you/,
  /added \+?[\d\s\-()]+/,   // added a phone number
  /was added/,
  /joined using (this group's|an) invite (link|code)/,
  /joined via invite link/,
  /left the group/,
  /left$/,
  /removed you/,
  /you were removed/,
  /you left/,
  // Number changes
  /changed (their |your |to a )?phone number/,
  /changed number/,
  /changed to/,
  // Call events
  /missed (voice|video) call/,
  /started a (voice|video) call/,
  /ended (a|the) call/,
  // Security / admin
  /security code (changed|with)/,
  /your security code with/,
  /turned on disappearing messages/,
  /turned off disappearing messages/,
  /changed the disappearing messages/,
  // Broadcast
  /you created a broadcast list/,
  // Waiting
  /waiting for this message/,
  // Business
  /this is a business account/,
  // Status
  /this message was deleted/,
  /you deleted this message/,
];

function isSystemMessage(content) {
  if (!content) return false;
  const lower = cleanString(content).toLowerCase();
  return SYSTEM_PATTERNS.some((re) => re.test(lower));
}

// ─── Deleted message detection ────────────────────────────────────────────────
const DELETED_RE = /^(this message was deleted|you deleted this message)$/i;

function isDeletedMessage(content) {
  return DELETED_RE.test(cleanString(content));
}

// ─── Media message detection ──────────────────────────────────────────────────
// Covers English, Spanish, Portuguese, French, German, Italian, Arabic, Hindi
const MEDIA_PATTERNS = [
  // Generic "<Media omitted>" / "‎<Media omitted>"
  /^<media omitted>$/i,
  // Typed omissions: "image omitted", "video omitted", etc.
  /^(image|photo|foto|video|audio|gif|sticker|document|contact|location|media|archivo|imagen|ubicaci[oó]n|fichier|datei|documento|immagine|posizione|وسائط|मीडिया)\s+(omitted|omitido|omitida|omis|weggelassen|omesso)s?$/i,
  // Bracketed: "[image omitted]"
  /^\[(image|photo|foto|video|audio|gif|sticker|document|contact|location|media|archivo|imagen|ubicaci[oó]n)\s+(omitted|omitido|omitida)s?\]$/i,
  // Attached file lines (e.g. "photo (attachment)" or "audio (1 page document)")
  /^(photo|video|audio|gif|sticker|document)\s*\(/i,
  // Common attachment filename patterns WhatsApp embeds in some exports
  /\.(jpg|jpeg|png|gif|mp4|mp3|aac|ogg|opus|pdf|webp|heic|heif|mov|avi|doc|docx|xlsx|pptx|zip)\s*(omitted)?$/i,
];

function isMediaMessage(content) {
  const clean = cleanString(content);
  return MEDIA_PATTERNS.some((re) => re.test(clean));
}

// ─── Date format auto-detection ───────────────────────────────────────────────
/**
 * Scans ALL parseable header lines to determine whether field 1 or field 2
 * is the day. Uses frequency voting: whichever field exceeds 12 more often
 * across the entire log is the day. Falls back to DD/MM.
 */
function detectDateFormat(lines, headerRe) {
  let ddmmVotes = 0;
  let mmddVotes = 0;

  for (const line of lines) {
    const m = line.match(headerRe);
    if (!m) continue;
    const f1 = parseInt(m[1], 10);
    const f2 = parseInt(m[2], 10);
    if (f1 > 12 && f1 <= 31) ddmmVotes++;
    if (f2 > 12 && f2 <= 31) mmddVotes++;
  }

  return mmddVotes > ddmmVotes ? 'MM/DD' : 'DD/MM';
}

// ─── Timestamp builder ────────────────────────────────────────────────────────
function buildTimestamp(f1, f2, yearStr, hourStr, minuteStr, secondStr, ampm, dateFormat) {
  let day, month;
  if (dateFormat === 'DD/MM') {
    day   = f1;
    month = f2 - 1; // 0-indexed
  } else {
    month = f1 - 1;
    day   = f2;
  }

  let year = parseInt(yearStr, 10);
  if (year < 100) year += 2000;

  let hours   = parseInt(hourStr, 10);
  const mins  = parseInt(minuteStr, 10);
  const secs  = secondStr ? parseInt(secondStr, 10) : 0;

  if (ampm) {
    const ap = ampm.trim().toLowerCase();
    if (ap === 'pm' && hours < 12) hours += 12;
    if (ap === 'am' && hours === 12) hours  = 0;
  }

  return new Date(year, month, day, hours, mins, secs);
}

// ─── Main export ──────────────────────────────────────────────────────────────
/**
 * Parses a raw WhatsApp .txt export (Android or iOS) and returns structured data.
 *
 * @param {string} rawText
 * @returns {{
 *   messages: Array<{ sender: string, content: string, timestamp: Date }>,
 *   mediaCounts: Record<string, number>,
 *   deletedCounts: Record<string, number>,
 *   format: 'android' | 'ios' | 'unknown',
 *   dateFormat: 'DD/MM' | 'MM/DD',
 * }}
 */
export function parseChat(rawText) {
  const empty = {
    messages: [],
    mediaCounts: {},
    deletedCounts: {},
    format: 'unknown',
    dateFormat: 'DD/MM',
  };

  if (!rawText || typeof rawText !== 'string') return empty;

  // Normalize line endings
  const raw = cleanString(rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n'));
  const lines = raw.split('\n');

  if (lines.length === 0) return empty;

  // ── Detect export format ───────────────────────────────────────────────────
  let format = 'unknown';
  let headerRe = null;

  for (const line of lines) {
    const cl = cleanString(line);
    if (IOS_PROBE_RE.test(cl)) {
      format   = 'ios';
      headerRe = IOS_HEADER_RE;
      break;
    }
    if (ANDROID_PROBE_RE.test(cl)) {
      format   = 'android';
      headerRe = ANDROID_HEADER_RE;
      break;
    }
  }

  if (!headerRe) return empty; // Unrecognized format

  // ── Detect date ordering ───────────────────────────────────────────────────
  const dateFormat = detectDateFormat(lines, headerRe);

  // ── Parse messages ─────────────────────────────────────────────────────────
  const messages      = [];
  const mediaCounts   = {};
  const deletedCounts = {};

  let currentMsg = null; // { sender, content, timestamp }

  function finalizeMessage() {
    if (!currentMsg) return;

    const { sender, timestamp } = currentMsg;
    const content = currentMsg.content.trim();

    // No sender → system message (already filtered by isSystemMessage usually,
    // but guard here too for lines without ":" after the header dash)
    if (!sender) return;

    // Filter system-level content
    if (isSystemMessage(content)) return;

    // Deleted messages → count but don't add to messages
    if (isDeletedMessage(content)) {
      deletedCounts[sender] = (deletedCounts[sender] || 0) + 1;
      return;
    }

    // Media
    if (isMediaMessage(content)) {
      mediaCounts[sender] = (mediaCounts[sender] || 0) + 1;
      return;
    }

    // Real text message
    messages.push({ sender, content, timestamp });
  }

  for (const rawLine of lines) {
    const line = cleanString(rawLine);
    if (!line) continue;

    const match = line.match(headerRe);

    if (match) {
      finalizeMessage();

      const [, f1Str, f2Str, yearStr, hourStr, minuteStr, secondStr, ampm, rest] = match;
      const f1 = parseInt(f1Str, 10);
      const f2 = parseInt(f2Str, 10);

      const timestamp = buildTimestamp(f1, f2, yearStr, hourStr, minuteStr, secondStr, ampm, dateFormat);

      // Split sender from content on the first ":"
      const colonIdx = rest.indexOf(':');
      let sender  = null;
      let content = '';

      if (colonIdx !== -1) {
        const potentialSender = rest.substring(0, colonIdx).trim();
        const potentialContent = rest.substring(colonIdx + 1).trim();

        // Sanity check: sender should not be unusually long (system lines have no sender)
        // and should not contain brackets (iOS system lines can have "[...]:")
        if (potentialSender.length <= 80 && !isSystemMessage(potentialSender + ' ' + potentialContent)) {
          sender  = potentialSender;
          content = potentialContent;
        } else {
          // Treat whole rest as system content
          content = rest.trim();
        }
      } else {
        // No colon → definitely a system message (no sender)
        content = rest.trim();
      }

      currentMsg = { sender, content, timestamp };
    } else {
      // Continuation line of a multi-line message
      if (currentMsg) {
        currentMsg.content += '\n' + line;
      }
    }
  }

  // Finalize the last buffered message
  finalizeMessage();

  return { messages, mediaCounts, deletedCounts, format, dateFormat };
}

/**
 * Alias kept for backward compatibility with WelcomeScreen.js
 */
export const parseWhatsAppChat = parseChat;

/**
 * Generates a sample chat raw text string for the "Try Sample Chat" button.
 */
export function generateSampleChat() {
  return sampleChatLog;
}
