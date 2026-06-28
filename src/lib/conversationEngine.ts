import {
  QUESTIONS,
  FitProfile,
  BRAND_OPTIONS,
  WAIST_OPTIONS,
  HIP_OPTIONS,
  WAIST_FIT_OPTIONS,
  RISE_OPTIONS,
  THIGH_FIT_OPTIONS,
  FIT_FRUSTRATION_OPTIONS,
  labelFor,
} from "./quiz";
import {
  parseSpokenNumber,
  isSkipPhrase,
  matchOption,
  splitListUtterance,
  matchBrand,
  inchesToFeetInches,
} from "./voiceParser";

export type ConversationStage =
  | "height"
  | "weight"
  | "waist"
  | "hip"
  | "waistFit"
  | "rise"
  | "thighFit"
  | "brands"
  | "brandSizes" // iterates over selected brands
  | "frustration"
  | "done";

export interface ConversationState {
  stage: ConversationStage;
  profile: FitProfile;
  brandQueue: string[]; // remaining brand values awaiting a size
  pendingClarify: boolean; // true if we just re-asked due to unclear input
  transcriptLog: { speaker: "ai" | "user"; text: string }[];
}

export function initialConversationState(): ConversationState {
  return {
    stage: "height",
    profile: {},
    brandQueue: [],
    pendingClarify: false,
    transcriptLog: [],
  };
}

export function promptFor(state: ConversationState): string {
  const q = QUESTIONS.find((q) => q.id === state.stage);
  if (state.stage === "brandSizes") {
    const brand = state.brandQueue[0];
    const label = labelFor(BRAND_OPTIONS, brand);
    return `What size did you buy in ${label}?`;
  }
  if (state.stage === "done") return "";
  return q?.voicePrompt ?? "";
}

export function stageIndex(stage: ConversationStage): number {
  const order: ConversationStage[] = [
    "height", "weight", "waist", "hip", "waistFit", "rise", "thighFit",
    "brands", "brandSizes", "frustration", "done",
  ];
  return order.indexOf(stage);
}

export const TOTAL_DISPLAY_STEPS = 10;

export function displayStepNumber(state: ConversationState): number {
  const map: Record<ConversationStage, number> = {
    height: 1, weight: 2, waist: 3, hip: 4, waistFit: 5, rise: 6,
    thighFit: 7, brands: 8, brandSizes: 9, frustration: 10, done: 10,
  };
  return map[state.stage];
}

interface ProcessResult {
  next: ConversationState;
  aiReply: string; // confirmation + transition, spoken next
  needsClarify: boolean;
}

export function processAnswer(
  state: ConversationState,
  rawTranscript: string
): ProcessResult {
  const text = rawTranscript.trim();
  const log = [...state.transcriptLog, { speaker: "user" as const, text }];

  switch (state.stage) {
    case "height":
      return handleHeight(state, text, log);
    case "weight":
      return handleWeight(state, text, log);
    case "waist":
      return handleMeasurement(state, text, log, "waist", WAIST_OPTIONS, 24, 52, "waist");
    case "hip":
      return handleMeasurement(state, text, log, "hip", HIP_OPTIONS, 32, 60, "hip");
    case "waistFit":
      return handleSelect(state, text, log, "waistFit", WAIST_FIT_OPTIONS, "rise", () =>
        `Where should the waistband sit — high rise, mid rise, or low rise?`
      );
    case "rise":
      return handleSelect(state, text, log, "rise", RISE_OPTIONS, "thighFit", () =>
        `How should jeans fit through the thighs — fitted, relaxed, or loose?`
      );
    case "thighFit":
      return handleSelect(state, text, log, "thighFit", THIGH_FIT_OPTIONS, "brands", () =>
        `Which denim brands have you bought before? Name a few, or say "none".`
      );
    case "brands":
      return handleBrands(state, text, log);
    case "brandSizes":
      return handleBrandSize(state, text, log);
    case "frustration":
      return handleFrustration(state, text, log);
    default:
      return { next: state, aiReply: "", needsClarify: false };
  }
}

function clarifyReply(question: string): string {
  return `Sorry, I didn't quite catch that. ${question}`;
}

function handleHeight(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"]
): ProcessResult {
  const totalInches = parseSpokenNumber(text);
  if (totalInches === null || totalInches < 50 || totalInches > 84) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `What's your height? You can say something like "five foot six".`
      ),
      needsClarify: true,
    };
  }
  const rounded = Math.round(totalInches);
  const clamped = Math.max(58, Math.min(74, rounded));
  const spoken = inchesToFeetInches(clamped);
  const next: ConversationState = {
    ...state,
    stage: "weight",
    profile: { ...state.profile, height: String(clamped) },
    transcriptLog: [...log, { speaker: "ai", text: `Got it — ${spoken}.` }],
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `Got it — ${spoken}. Next, your weight — totally optional, so feel free to skip it.`,
    needsClarify: false,
  };
}

function handleWeight(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"]
): ProcessResult {
  if (isSkipPhrase(text)) {
    const next: ConversationState = {
      ...state,
      stage: "waist",
      profile: { ...state.profile, weight: null },
      transcriptLog: log,
      pendingClarify: false,
    };
    return {
      next,
      aiReply: `No problem, skipping that. What's your waist measurement, in inches, at the narrowest point?`,
      needsClarify: false,
    };
  }
  const n = parseSpokenNumber(text);
  if (n === null || n < 60 || n > 400) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `What's your weight? Or just say "skip" if you'd rather not.`
      ),
      needsClarify: true,
    };
  }
  const next: ConversationState = {
    ...state,
    stage: "waist",
    profile: { ...state.profile, weight: String(Math.round(n)) },
    transcriptLog: log,
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `Got it. What's your waist measurement, in inches, at the narrowest point?`,
    needsClarify: false,
  };
}

function handleMeasurement(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"],
  key: "waist" | "hip",
  options: typeof WAIST_OPTIONS,
  min: number,
  max: number,
  label: string
): ProcessResult {
  const n = parseSpokenNumber(text);
  if (n === null || n < min || n > max) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `What's your ${label} measurement in inches? For example, "thirty two".`
      ),
      needsClarify: true,
    };
  }
  const rounded = Math.max(min, Math.min(max, Math.round(n)));
  const value = String(rounded);
  const opt = options.find((o) => o.value === value);

  const nextStage: ConversationState["stage"] = key === "waist" ? "hip" : "waistFit";
  const nextQuestion =
    key === "waist"
      ? `And your hip measurement, in inches, at the fullest point?`
      : `How do you like your jeans to fit at the waist — snug, slightly relaxed, or relaxed?`;

  const next: ConversationState = {
    ...state,
    stage: nextStage,
    profile: { ...state.profile, [key]: value },
    transcriptLog: log,
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `Got it — ${opt?.label ?? value} inches. ${nextQuestion}`,
    needsClarify: false,
  };
}

function handleSelect(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"],
  key: "waistFit" | "rise" | "thighFit",
  options: typeof WAIST_FIT_OPTIONS,
  nextStage: ConversationState["stage"],
  nextQuestionFn: () => string
): ProcessResult {
  const match = matchOption(text, options);
  if (!match) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `Which option fits best — ${options.map((o) => o.label).join(", ")}?`
      ),
      needsClarify: true,
    };
  }
  const next: ConversationState = {
    ...state,
    stage: nextStage,
    profile: { ...state.profile, [key]: match.value },
    transcriptLog: log,
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `Got it — ${match.label.toLowerCase()}. ${nextQuestionFn()}`,
    needsClarify: false,
  };
}

function handleBrands(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"]
): ProcessResult {
  const lower = text.toLowerCase();
  const isNone = /\b(none|no brands|never bought|n\/?a|nothing)\b/.test(lower);

  if (isNone) {
    const next: ConversationState = {
      ...state,
      stage: "frustration",
      profile: { ...state.profile, brands: [] },
      brandQueue: [],
      transcriptLog: log,
      pendingClarify: false,
    };
    return {
      next,
      aiReply: `Got it, no worries. Last one — what's your biggest frustration when buying jeans? A gap at the waist, tightness at the hips, wrong length, thigh fit, the rise, or something else?`,
      needsClarify: false,
    };
  }

  const segments = splitListUtterance(text);
  const matched: string[] = [];
  for (const seg of segments) {
    const m = matchBrand(seg, BRAND_OPTIONS);
    if (m && !matched.includes(m.value)) matched.push(m.value);
  }

  if (matched.length === 0) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `Which brands have you bought — for example Levi's, Wrangler, or Zara? You can also say "none".`
      ),
      needsClarify: true,
    };
  }

  const next: ConversationState = {
    ...state,
    stage: "brandSizes",
    profile: { ...state.profile, brands: matched },
    brandQueue: matched,
    transcriptLog: log,
    pendingClarify: false,
  };
  const labels = matched.map((v) => labelFor(BRAND_OPTIONS, v));
  const firstLabel = labels[0];
  return {
    next,
    aiReply: `Got it — ${labels.join(", ")}. What size did you buy in ${firstLabel}?`,
    needsClarify: false,
  };
}

function handleBrandSize(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"]
): ProcessResult {
  const currentBrand = state.brandQueue[0];
  if (isSkipPhrase(text)) {
    // allow skipping an individual brand size if unsure
    text = "unspecified";
  }
  const sizeRaw = text.trim();
  const newBrandSizes = { ...(state.profile.brandSizes ?? {}), [currentBrand]: sizeRaw };
  const remaining = state.brandQueue.slice(1);

  if (remaining.length > 0) {
    const nextLabel = labelFor(BRAND_OPTIONS, remaining[0]);
    const next: ConversationState = {
      ...state,
      brandQueue: remaining,
      profile: { ...state.profile, brandSizes: newBrandSizes },
      transcriptLog: log,
      pendingClarify: false,
    };
    return {
      next,
      aiReply: `Got it. And what size did you buy in ${nextLabel}?`,
      needsClarify: false,
    };
  }

  const next: ConversationState = {
    ...state,
    stage: "frustration",
    brandQueue: [],
    profile: { ...state.profile, brandSizes: newBrandSizes },
    transcriptLog: log,
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `Perfect. Last one — what's your biggest frustration when buying jeans? A gap at the waist, tightness at the hips, wrong length, thigh fit, the rise, or something else?`,
    needsClarify: false,
  };
}

function handleFrustration(
  state: ConversationState,
  text: string,
  log: ConversationState["transcriptLog"]
): ProcessResult {
  const match = matchOption(text, FIT_FRUSTRATION_OPTIONS);
  if (!match) {
    return {
      next: { ...state, transcriptLog: log, pendingClarify: true },
      aiReply: clarifyReply(
        `What's your biggest fit frustration — a waist gap, hip tightness, wrong length, thigh fit, the rise, or something else?`
      ),
      needsClarify: true,
    };
  }
  const next: ConversationState = {
    ...state,
    stage: "done",
    profile: { ...state.profile, frustration: match.value },
    transcriptLog: log,
    pendingClarify: false,
  };
  return {
    next,
    aiReply: `That's everything — thank you! Your fit profile is ready. Taking you to Jackie Jeans now.`,
    needsClarify: false,
  };
}
