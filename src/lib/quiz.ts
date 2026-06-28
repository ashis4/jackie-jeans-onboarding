// Jackie Jeans Fit Quiz — single source of truth for both
// the manual flow and the voice flow.

export type QuestionType =
  | "select" // single choice from a fixed list
  | "number" // free numeric entry, optionally skippable
  | "multiselect" // choose several from a fixed list
  | "brand-sizes"; // follow-up: a size per brand selected in Q8

export interface QuizOption {
  value: string;
  label: string;
}

export interface QuizQuestion {
  id: string;
  index: number; // 1-based, matches the brief's numbering
  type: QuestionType;
  prompt: string; // written form, shown in manual flow
  voicePrompt: string; // spoken form, used in voice flow (slightly warmer)
  helper?: string; // small supporting copy under the prompt
  options?: QuizOption[];
  optional?: boolean;
  min?: number;
  max?: number;
  unit?: string;
  dependsOn?: string; // id of question this depends on (for brand-sizes)
}

export const HEIGHT_OPTIONS: QuizOption[] = (() => {
  const opts: QuizOption[] = [];
  // 4'10" to 6'2"
  for (let totalInches = 58; totalInches <= 74; totalInches++) {
    const feet = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    const label = `${feet}'${inches}"`;
    opts.push({ value: String(totalInches), label });
  }
  return opts;
})();

export const WAIST_OPTIONS: QuizOption[] = Array.from(
  { length: 52 - 24 + 1 },
  (_, i) => {
    const v = 24 + i;
    return { value: String(v), label: `${v}"` };
  }
);

export const HIP_OPTIONS: QuizOption[] = Array.from(
  { length: 60 - 32 + 1 },
  (_, i) => {
    const v = 32 + i;
    return { value: String(v), label: `${v}"` };
  }
);

export const WAIST_FIT_OPTIONS: QuizOption[] = [
  { value: "snug", label: "Snug" },
  { value: "slightly-relaxed", label: "Slightly relaxed" },
  { value: "relaxed", label: "Relaxed" },
];

export const RISE_OPTIONS: QuizOption[] = [
  { value: "high-rise", label: "High rise" },
  { value: "mid-rise", label: "Mid rise" },
  { value: "low-rise", label: "Low rise" },
];

export const THIGH_FIT_OPTIONS: QuizOption[] = [
  { value: "fitted", label: "Fitted" },
  { value: "relaxed", label: "Relaxed" },
  { value: "loose", label: "Loose" },
];

export const BRAND_OPTIONS: QuizOption[] = [
  "Levi's",
  "Wrangler",
  "Lee",
  "Gap",
  "American Eagle",
  "Zara",
  "H&M",
  "Uniqlo",
  "Diesel",
  "True Religion",
  "Calvin Klein",
  "Tommy Hilfiger",
  "Abercrombie & Fitch",
  "Madewell",
  "Old Navy",
  "Hollister",
  "Nudie Jeans",
  "AG Jeans",
  "Citizens of Humanity",
  "Other",
].map((b) => ({ value: b.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label: b }));

export const FIT_FRUSTRATION_OPTIONS: QuizOption[] = [
  { value: "waist-gap", label: "Gaps at the waist" },
  { value: "hip-tightness", label: "Too tight at the hips" },
  { value: "wrong-length", label: "Wrong length" },
  { value: "thigh-fit", label: "Thigh fit (too tight or too loose)" },
  { value: "rise", label: "Rise sits in the wrong place" },
  { value: "other", label: "Something else" },
];

export const QUESTIONS: QuizQuestion[] = [
  {
    id: "height",
    index: 1,
    type: "select",
    prompt: "What's your height?",
    voicePrompt: "Let's start simple — what's your height?",
    options: HEIGHT_OPTIONS,
  },
  {
    id: "weight",
    index: 2,
    type: "number",
    prompt: "What's your weight?",
    voicePrompt:
      "Next, your weight — this one's totally optional, so feel free to skip it.",
    helper: "Optional — helps calibrate proportional fit",
    optional: true,
    min: 60,
    max: 400,
    unit: "lb",
  },
  {
    id: "waist",
    index: 3,
    type: "select",
    prompt: "What's your waist measurement?",
    helper: "Measure at the narrowest point, in inches",
    voicePrompt:
      "What's your waist measurement, in inches, at the narrowest point?",
    options: WAIST_OPTIONS,
  },
  {
    id: "hip",
    index: 4,
    type: "select",
    prompt: "What's your hip measurement?",
    helper: "Measure at the fullest point, in inches",
    voicePrompt:
      "And your hip measurement, in inches, at the fullest point?",
    options: HIP_OPTIONS,
  },
  {
    id: "waistFit",
    index: 5,
    type: "select",
    prompt: "How do you like jeans to fit at the waist?",
    voicePrompt:
      "How do you like your jeans to fit at the waist — snug, slightly relaxed, or relaxed?",
    options: WAIST_FIT_OPTIONS,
  },
  {
    id: "rise",
    index: 6,
    type: "select",
    prompt: "Where should the waistband sit?",
    voicePrompt: "Where should the waistband sit — high rise, mid rise, or low rise?",
    options: RISE_OPTIONS,
  },
  {
    id: "thighFit",
    index: 7,
    type: "select",
    prompt: "How should jeans fit through the thighs?",
    voicePrompt:
      "How should jeans fit through the thighs — fitted, relaxed, or loose?",
    options: THIGH_FIT_OPTIONS,
  },
  {
    id: "brands",
    index: 8,
    type: "multiselect",
    prompt: "Which denim brands have you bought before?",
    helper: "Select all that apply",
    voicePrompt:
      "Which denim brands have you bought before? You can name a few.",
    options: BRAND_OPTIONS,
  },
  {
    id: "brandSizes",
    index: 9,
    type: "brand-sizes",
    prompt: "What size did you buy in each brand?",
    voicePrompt: "What size did you buy in",
    dependsOn: "brands",
  },
  {
    id: "frustration",
    index: 10,
    type: "select",
    prompt: "What's your biggest fit frustration when buying jeans?",
    voicePrompt:
      "Last one — what's your biggest frustration when buying jeans? A gap at the waist, tightness at the hips, wrong length, thigh fit, the rise, or something else?",
    options: FIT_FRUSTRATION_OPTIONS,
  },
];

export const TOTAL_STEPS = QUESTIONS.length;

export interface FitProfile {
  height?: string;
  weight?: string | null; // null = explicitly skipped
  waist?: string;
  hip?: string;
  waistFit?: string;
  rise?: string;
  thighFit?: string;
  brands?: string[];
  brandSizes?: Record<string, string>;
  frustration?: string;
}

export const REDIRECT_URL = "https://jackie-jeans.vercel.app/";

export function buildRedirectUrl(profile: FitProfile): string {
  const params = new URLSearchParams();
  params.set("onboarded", "1");
  if (profile.height) params.set("height", profile.height);
  if (profile.weight) params.set("weight", profile.weight);
  if (profile.waist) params.set("waist", profile.waist);
  if (profile.hip) params.set("hip", profile.hip);
  if (profile.waistFit) params.set("waistFit", profile.waistFit);
  if (profile.rise) params.set("rise", profile.rise);
  if (profile.thighFit) params.set("thighFit", profile.thighFit);
  if (profile.frustration) params.set("frustration", profile.frustration);
  if (profile.brands?.length) params.set("brands", profile.brands.join(","));
  return `${REDIRECT_URL}?${params.toString()}`;
}

export function heightLabel(value?: string): string {
  if (!value) return "";
  const opt = HEIGHT_OPTIONS.find((o) => o.value === value);
  return opt?.label ?? value;
}

export function labelFor(options: QuizOption[] | undefined, value?: string): string {
  if (!value || !options) return value ?? "";
  return options.find((o) => o.value === value)?.label ?? value;
}
