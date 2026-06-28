// Parses raw speech-recognition transcripts into structured quiz answers.
// No LLM call — pure JS heuristics, so the voice flow needs zero API keys.

import { QuizOption } from "./quiz";

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

/** Converts spoken number words ("thirty two") into a number, alongside digit parsing. */
export function parseSpokenNumber(raw: string): number | null {
  const text = raw.toLowerCase().trim();

  // Direct digits first, e.g. "30 inches", "5'6", "150 lbs"
  const digitMatch = text.match(/(\d+(\.\d+)?)/);
  if (digitMatch) {
    return parseFloat(digitMatch[1]);
  }

  // feet/inches spoken form: "five foot six", "5 foot 6"
  const feetInches = text.match(
    /(\w+)\s*(?:foot|feet|ft)\s*(\w+)?/
  );
  if (feetInches) {
    const feet = wordToNumber(feetInches[1]);
    const inches = feetInches[2] ? wordToNumber(feetInches[2]) : 0;
    if (feet !== null) return feet * 12 + (inches ?? 0);
  }

  // word-based numbers: "thirty", "thirty two", "about thirty"
  const words = text.replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  let total: number | null = null;
  let lastTens = 0;
  for (const w of words) {
    if (w in NUMBER_WORDS) {
      const val = NUMBER_WORDS[w];
      if (val === 100) {
        total = (total ?? 1) * 100;
      } else if (val >= 20 && val % 10 === 0) {
        lastTens = val;
        total = (total ?? 0) + val;
      } else if (lastTens && val < 10) {
        total = (total ?? 0) + val;
        lastTens = 0;
      } else {
        total = (total ?? 0) + val;
      }
    }
  }
  return total;
}

function wordToNumber(w: string): number | null {
  const direct = parseInt(w, 10);
  if (!isNaN(direct)) return direct;
  return w in NUMBER_WORDS ? NUMBER_WORDS[w] : null;
}

/** Detects an explicit skip/decline for optional questions. */
export function isSkipPhrase(raw: string): boolean {
  const text = raw.toLowerCase();
  return /\b(skip|pass|no thanks|don't want|rather not|next question|prefer not|n\/?a)\b/.test(
    text
  );
}

/** Detects a "yes/confirm" style utterance, used for confirmation steps. */
export function isAffirmative(raw: string): boolean {
  const text = raw.toLowerCase().trim();
  return /^(yes|yeah|yep|yup|correct|right|that's right|sounds good|perfect|good|ok|okay|sure)\b/.test(
    text
  );
}

export function isNegative(raw: string): boolean {
  const text = raw.toLowerCase().trim();
  return /^(no|nope|nah|not quite|wrong|that's not right|incorrect)\b/.test(
    text
  );
}

/**
 * Fuzzy-matches a spoken phrase against a fixed option list.
 * Tries: exact label match, substring match, then word-overlap scoring.
 */
export function matchOption(
  raw: string,
  options: QuizOption[]
): QuizOption | null {
  const text = normalize(raw);

  // 1. exact / substring against label or value
  for (const opt of options) {
    const label = normalize(opt.label);
    if (text === label || text.includes(label) || label.includes(text)) {
      return opt;
    }
  }

  // 2. keyword aliases for the common quiz options (handles natural speech)
  const aliasMatch = matchByAlias(text, options);
  if (aliasMatch) return aliasMatch;

  // 3. word-overlap scoring fallback
  let best: { opt: QuizOption; score: number } | null = null;
  for (const opt of options) {
    const labelWords = normalize(opt.label).split(/\s+/);
    const textWords = text.split(/\s+/);
    const overlap = labelWords.filter((w) => textWords.includes(w)).length;
    if (overlap > 0 && (!best || overlap > best.score)) {
      best = { opt, score: overlap };
    }
  }
  return best?.opt ?? null;
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/['".]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ALIASES: Record<string, string[]> = {
  snug: ["tight", "close", "fitted snug"],
  "slightly-relaxed": ["a little relaxed", "somewhat relaxed", "in between"],
  relaxed: ["loose", "comfortable", "roomy"],
  "high-rise": ["high waisted", "high", "higher"],
  "mid-rise": ["mid", "middle", "medium"],
  "low-rise": ["low waisted", "low", "lower"],
  fitted: ["tight", "skinny", "slim"],
  loose: ["baggy", "wide", "roomy"],
  "waist-gap": ["gap", "gapping", "gaps", "waist gap"],
  "hip-tightness": ["hips", "tight hips", "hip"],
  "wrong-length": ["length", "too long", "too short", "hem"],
  "thigh-fit": ["thighs", "thigh"],
  rise: ["the rise"],
  other: ["something else", "other thing"],
};

function matchByAlias(text: string, options: QuizOption[]): QuizOption | null {
  for (const opt of options) {
    const aliases = ALIASES[opt.value];
    if (!aliases) continue;
    if (aliases.some((a) => text.includes(a))) return opt;
  }
  return null;
}

/** Splits a multi-brand utterance like "Levi's, Wrangler and Zara" into segments. */
export function splitListUtterance(raw: string): string[] {
  return raw
    .split(/,| and |&/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Matches one spoken brand phrase against the brand option list. */
export function matchBrand(raw: string, options: QuizOption[]): QuizOption | null {
  return matchOption(raw, options);
}

/** Converts a height value in total inches to a spoken-friendly string, e.g. "5 foot 6". */
export function inchesToFeetInches(totalInches: number): string {
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet} foot ${inches}`;
}
