import { createHash } from 'node:crypto';
import { eq, and } from 'drizzle-orm';
import { db } from '../db/index.js';
import { translationCache } from '../db/schema.js';
import { config } from '../config.js';

// ─── Built-in dictionary (common phrases) ────────────────────────────
const DICT: Record<string, Record<string, string>> = {
  'en|hi': {
    'hello': '\u0928\u092E\u0938\u094D\u0924\u0947',
    'hi': '\u0928\u092E\u0938\u094D\u0924\u0947',
    'hey': '\u0905\u0930\u0947',
    'how are you': '\u0906\u092A \u0915\u0948\u0938\u0947 \u0939\u0948\u0902',
    'how are you?': '\u0906\u092A \u0915\u0948\u0938\u0947 \u0939\u0948\u0902?',
    'good morning': '\u0938\u0941\u092A\u094D\u0930\u092D\u093E\u0924',
    'good night': '\u0936\u0941\u092D \u0930\u093E\u0924\u094D\u0930\u093F',
    'thank you': '\u0927\u0928\u094D\u092F\u0935\u093E\u0926',
    'thanks': '\u0927\u0928\u094D\u092F\u0935\u093E\u0926',
    'yes': '\u0939\u093E\u0901',
    'no': '\u0928\u0939\u0940\u0902',
    'ok': '\u0920\u0940\u0915 \u0939\u0948',
    'okay': '\u0920\u0940\u0915 \u0939\u0948',
    'bye': '\u0905\u0932\u0935\u093F\u0926\u093E',
    'please': '\u0915\u0943\u092A\u092F\u093E',
    'sorry': '\u092E\u093E\u092B\u093C \u0915\u0940\u091C\u093F\u090F',
    'i am fine': '\u092E\u0948\u0902 \u0920\u0940\u0915 \u0939\u0942\u0901',
    'what happened?': '\u0915\u094D\u092F\u093E \u0939\u0941\u0906?',
    'tell me': '\u092C\u0924\u093E\u0913',
    "let's go": '\u091A\u0932\u094B',
    'good': '\u0905\u091A\u094D\u091B\u093E',
    'friend': '\u0926\u094B\u0938\u094D\u0924',
    'very good': '\u092C\u0939\u0941\u0924 \u0905\u091A\u094D\u091B\u093E',
    'no problem': '\u0915\u094B\u0908 \u092C\u093E\u0924 \u0928\u0939\u0940\u0902',
    'take care': '\u0905\u092A\u0928\u093E \u0916\u094D\u092F\u093E\u0932 \u0930\u0916\u094B',
  },
  'hi|en': {
    '\u0928\u092E\u0938\u094D\u0924\u0947': 'Hello',
    '\u0905\u0930\u0947': 'Hey',
    '\u0906\u092A \u0915\u0948\u0938\u0947 \u0939\u0948\u0902?': 'How are you?',
    '\u0938\u0941\u092A\u094D\u0930\u092D\u093E\u0924': 'Good morning',
    '\u0936\u0941\u092D \u0930\u093E\u0924\u094D\u0930\u093F': 'Good night',
    '\u0927\u0928\u094D\u092F\u0935\u093E\u0926': 'Thank you',
    '\u0939\u093E\u0901': 'Yes',
    '\u0928\u0939\u0940\u0902': 'No',
    '\u0920\u0940\u0915 \u0939\u0948': 'Okay',
    '\u0905\u0932\u0935\u093F\u0926\u093E': 'Goodbye',
    '\u0915\u0943\u092A\u092F\u093E': 'Please',
    '\u092E\u093E\u092B\u093C \u0915\u0940\u091C\u093F\u090F': 'Sorry',
    '\u092E\u0948\u0902 \u0920\u0940\u0915 \u0939\u0942\u0901': 'I am fine',
    '\u092C\u0924\u093E\u0913': 'Tell me',
    '\u091A\u0932\u094B': "Let's go",
    '\u0905\u091A\u094D\u091B\u093E': 'Good',
    '\u0926\u094B\u0938\u094D\u0924': 'Friend',
    '\u092C\u0939\u0941\u0924 \u0905\u091A\u094D\u091B\u093E': 'Very good',
    '\u0915\u094B\u0908 \u092C\u093E\u0924 \u0928\u0939\u0940\u0902': 'No problem',
  },
  'en|ta': {
    'hello': '\u0BB5\u0BA3\u0B95\u0BCD\u0B95\u0BAE\u0BCD',
    'hi': '\u0BB5\u0BA3\u0B95\u0BCD\u0B95\u0BAE\u0BCD',
    'how are you?': '\u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BCD \u0B8E\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B87\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BB1\u0BC0\u0BB0\u0BCD\u0B95\u0BB3\u0BCD?',
    'good morning': '\u0B95\u0BBE\u0BB2\u0BC8 \u0BB5\u0BA3\u0B95\u0BCD\u0B95\u0BAE\u0BCD',
    'thank you': '\u0BA8\u0BA9\u0BCD\u0BB1\u0BBF',
    'yes': '\u0B86\u0BAE\u0BCD',
    'no': '\u0B87\u0BB2\u0BCD\u0BB2\u0BC8',
    'okay': '\u0B9A\u0BB0\u0BBF',
    'bye': '\u0BAA\u0BCB\u0BAF\u0BCD \u0BB5\u0BB0\u0BC1\u0B95\u0BBF\u0BB1\u0BC7\u0BA9\u0BCD',
    'good': '\u0BA8\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1',
  },
  'en|te': {
    'hello': '\u0C39\u0C32\u0C4B',
    'hi': '\u0C39\u0C3E\u0C2F\u0C4D',
    'how are you?': '\u0C2E\u0C40\u0C30\u0C41 \u0C0E\u0C32\u0C3E \u0C09\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41?',
    'good morning': '\u0C36\u0C41\u0C2D\u0C4B\u0C26\u0C2F\u0C02',
    'thank you': '\u0C27\u0C28\u0C4D\u0C2F\u0C35\u0C3E\u0C26\u0C3E\u0C32\u0C41',
    'yes': '\u0C05\u0C35\u0C41\u0C28\u0C41',
    'no': '\u0C15\u0C3E\u0C26\u0C41',
    'okay': '\u0C38\u0C30\u0C47',
    'bye': '\u0C35\u0C40\u0C21\u0C4D\u0C15\u0C4B\u0C32\u0C41',
    'good': '\u0C2E\u0C02\u0C1A\u0C3F\u0C26\u0C3F',
  },
  'en|kn': {
    'hello': '\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0',
    'hi': '\u0CB9\u0CBE\u0CAF\u0CCD',
    'how are you?': '\u0CA8\u0CC0\u0CB5\u0CC1 \u0CB9\u0CC7\u0C97\u0CBF\u0CA6\u0CCD\u0CA6\u0CC0\u0CB0\u0CBF?',
    'good morning': '\u0CB6\u0CC1\u0CAD\u0CCB\u0CA6\u0CAF',
    'thank you': '\u0CA7\u0CA8\u0CCD\u0CAF\u0CB5\u0CBE\u0CA6\u0C97\u0CB3\u0CC1',
    'yes': '\u0CB9\u0CCC\u0CA6\u0CC1',
    'no': '\u0C87\u0CB2\u0CCD\u0CB2',
    'okay': '\u0CB8\u0CB0\u0CBF',
    'bye': '\u0CB5\u0CBF\u0CA6\u0CBE\u0CAF',
    'good': '\u0C92\u0CB3\u0CCD\u0CB3\u0CC6\u0CAF\u0CA6\u0CC1',
  },
  'en|mr': {
    'hello': '\u0928\u092E\u0938\u094D\u0915\u093E\u0930',
    'hi': '\u0928\u092E\u0938\u094D\u0915\u093E\u0930',
    'how are you?': '\u0924\u0941\u092E\u094D\u0939\u0940 \u0915\u0938\u0947 \u0906\u0939\u093E\u0924?',
    'good morning': '\u0936\u0941\u092D \u0938\u0915\u093E\u0933',
    'thank you': '\u0927\u0928\u094D\u092F\u0935\u093E\u0926',
    'yes': '\u0939\u094B',
    'no': '\u0928\u093E\u0939\u0940',
    'okay': '\u0920\u0940\u0915 \u0906\u0939\u0947',
    'bye': '\u0928\u093F\u0930\u094B\u092A',
    'good': '\u091A\u093E\u0902\u0917\u0932\u0947',
  },
};

// Build reverse dictionaries
for (const key of Object.keys(DICT)) {
  const [from, to] = key.split('|');
  const reverseKey = `${to}|${from}`;
  if (!DICT[reverseKey]) {
    DICT[reverseKey] = {};
    for (const [src, tgt] of Object.entries(DICT[key])) {
      DICT[reverseKey][tgt.toLowerCase()] = src.charAt(0).toUpperCase() + src.slice(1);
    }
  }
}

function hashText(text: string): string {
  return createHash('sha256').update(text.toLowerCase().trim()).digest('hex').slice(0, 64);
}

export async function translate(text: string, from: string, to: string): Promise<string> {
  if (from === to) return text;

  const normalized = text.toLowerCase().trim();

  // 1. Check built-in dictionary
  const dictKey = `${from}|${to}`;
  const dictResult = DICT[dictKey]?.[normalized];
  if (dictResult) return dictResult;

  // 2. Check DB cache
  const hash = hashText(text);
  try {
    const cached = await db
      .select()
      .from(translationCache)
      .where(
        and(
          eq(translationCache.sourceLang, from),
          eq(translationCache.targetLang, to),
          eq(translationCache.sourceHash, hash),
        ),
      )
      .limit(1);

    if (cached.length > 0) {
      return cached[0].translatedText;
    }
  } catch {
    // DB cache miss or error, continue to API
  }

  // 3. Call MyMemory API
  try {
    const emailParam = config.mymemoryEmail ? `&de=${encodeURIComponent(config.mymemoryEmail)}` : '';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}${emailParam}`;
    const response = await fetch(url);
    const json = await response.json() as {
      responseStatus: number;
      responseData?: { translatedText?: string };
    };

    if (json.responseStatus === 200 && json.responseData?.translatedText) {
      const translated = json.responseData.translatedText;
      if (translated && translated.toLowerCase() !== text.toLowerCase()) {
        // Cache in DB
        try {
          await db.insert(translationCache).values({
            sourceLang: from,
            targetLang: to,
            sourceHash: hash,
            sourceText: text,
            translatedText: translated,
          }).onConflictDoNothing();
        } catch {
          // Cache write failure is non-critical
        }
        return translated;
      }
    }
  } catch {
    // API failure, return original text
  }

  return text;
}
