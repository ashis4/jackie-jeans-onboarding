"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import SeamProgress from "@/components/SeamProgress";
import SelectPills from "@/components/SelectPills";
import MultiSelectPills from "@/components/MultiSelectPills";
import {
  QUESTIONS,
  FitProfile,
  BRAND_OPTIONS,
  buildRedirectUrl,
} from "@/lib/quiz";

// Build the visible step list: brand-sizes step is included only if
// the user picked at least one brand, and is rendered as N sub-steps
// (one per selected brand) for clarity rather than one cluttered screen.
function useSteps(profile: FitProfile) {
  return useMemo(() => {
    const steps: { id: string; subId?: string }[] = [];
    for (const q of QUESTIONS) {
      if (q.type === "brand-sizes") {
        const brands = profile.brands ?? [];
        for (const b of brands) {
          steps.push({ id: q.id, subId: b });
        }
        if (brands.length === 0) continue; // no brands picked, skip entirely
      } else {
        steps.push({ id: q.id });
      }
    }
    return steps;
  }, [profile.brands]);
}

export default function ManualQuiz() {
  const router = useRouter();
  const [profile, setProfile] = useState<FitProfile>({});
  const [stepIdx, setStepIdx] = useState(0);
  const [weightSkipped, setWeightSkipped] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const steps = useSteps(profile);
  const currentStep = steps[stepIdx];
  const question = QUESTIONS.find((q) => q.id === currentStep?.id)!;
  const isLast = stepIdx === steps.length - 1;

  function update<K extends keyof FitProfile>(key: K, value: FitProfile[K]) {
    setProfile((p) => ({ ...p, [key]: value }));
    setError(null);
  }

  function canAdvance(): boolean {
    if (question.optional) return true;
    switch (question.id) {
      case "height":
        return !!profile.height;
      case "waist":
        return !!profile.waist;
      case "hip":
        return !!profile.hip;
      case "waistFit":
        return !!profile.waistFit;
      case "rise":
        return !!profile.rise;
      case "thighFit":
        return !!profile.thighFit;
      case "brands":
        return true; // brands list can be empty (no brands bought)
      case "brandSizes": {
        const size = profile.brandSizes?.[currentStep.subId!];
        return !!size;
      }
      case "frustration":
        return !!profile.frustration;
      default:
        return true;
    }
  }

  function goNext() {
    if (question.id === "weight") {
      if (!weightSkipped) {
        const n = parseFloat(weightInput);
        if (weightInput && (isNaN(n) || n < 60 || n > 400)) {
          setError("That doesn't look like a valid weight. Try again or skip.");
          return;
        }
        update("weight", weightInput || null);
      }
    }
    if (!canAdvance()) {
      setError("Pick an option to continue.");
      return;
    }
    if (isLast) {
      finish();
      return;
    }
    setStepIdx((i) => i + 1);
    setError(null);
  }

  function goBack() {
    if (stepIdx === 0) {
      router.push("/");
      return;
    }
    setStepIdx((i) => i - 1);
    setError(null);
  }

  function finish() {
    const url = buildRedirectUrl(profile);
    router.push(`/quiz/complete?next=${encodeURIComponent(url)}`);
  }

  return (
    <main className="flex-1 flex flex-col px-6 py-6 max-w-md mx-auto w-full min-h-screen">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={goBack}
          aria-label="Go back"
          className="w-9 h-9 rounded-full flex items-center justify-center text-ink/70 hover:bg-ink/5 -ml-1 shrink-0"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M11 3L5 9l6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <SeamProgress current={stepIdx + 1} total={steps.length} />
      </div>

      <div key={`${question.id}-${currentStep.subId ?? ""}`} className="flex-1 flex flex-col fade-up">
        <QuestionBody
          questionId={question.id}
          subId={currentStep.subId}
          profile={profile}
          update={update}
          weightInput={weightInput}
          setWeightInput={setWeightInput}
          weightSkipped={weightSkipped}
          setWeightSkipped={setWeightSkipped}
        />

        {error && (
          <p className="text-sm text-rivet mt-3 font-medium">{error}</p>
        )}

        <div className="flex-1" />

        <button
          onClick={goNext}
          className="w-full rounded-2xl bg-ink text-bone py-4 font-display text-lg mt-8 transition-transform active:scale-[0.98]"
        >
          {isLast ? "Finish" : "Continue"}
        </button>
      </div>
    </main>
  );
}

function QuestionBody({
  questionId,
  subId,
  profile,
  update,
  weightInput,
  setWeightInput,
  weightSkipped,
  setWeightSkipped,
}: {
  questionId: string;
  subId?: string;
  profile: FitProfile;
  update: <K extends keyof FitProfile>(key: K, value: FitProfile[K]) => void;
  weightInput: string;
  setWeightInput: (v: string) => void;
  weightSkipped: boolean;
  setWeightSkipped: (v: boolean) => void;
}) {
  const question = QUESTIONS.find((q) => q.id === questionId)!;

  if (questionId === "weight") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <div className="flex items-center gap-3">
          <input
            type="number"
            inputMode="numeric"
            disabled={weightSkipped}
            value={weightInput}
            onChange={(e) => {
              setWeightInput(e.target.value);
              setWeightSkipped(false);
            }}
            placeholder="e.g. 150"
            className="flex-1 rounded-2xl border-2 border-ink/15 bg-white/50 px-5 py-4 text-lg font-display focus:border-rivet outline-none disabled:opacity-40"
          />
          <span className="text-thread font-medium">lb</span>
        </div>
        <button
          onClick={() => {
            setWeightSkipped(true);
            setWeightInput("");
            update("weight", null);
          }}
          className={`mt-4 text-sm font-medium underline underline-offset-4 ${
            weightSkipped ? "text-rivet" : "text-thread"
          }`}
        >
          {weightSkipped ? "Skipped — tap to enter instead" : "Skip this question"}
        </button>
      </div>
    );
  }

  if (questionId === "height") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.height} onChange={(v) => update("height", v)} long />
      </div>
    );
  }

  if (questionId === "waist") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.waist} onChange={(v) => update("waist", v)} long />
      </div>
    );
  }

  if (questionId === "hip") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.hip} onChange={(v) => update("hip", v)} long />
      </div>
    );
  }

  if (questionId === "waistFit") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.waistFit} onChange={(v) => update("waistFit", v)} />
      </div>
    );
  }

  if (questionId === "rise") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.rise} onChange={(v) => update("rise", v)} />
      </div>
    );
  }

  if (questionId === "thighFit") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.thighFit} onChange={(v) => update("thighFit", v)} />
      </div>
    );
  }

  if (questionId === "brands") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <MultiSelectPills
          options={BRAND_OPTIONS}
          values={profile.brands ?? []}
          onChange={(v) => update("brands", v)}
        />
        <p className="text-xs text-thread mt-4">
          Haven&apos;t bought denim before? Just continue without selecting any.
        </p>
      </div>
    );
  }

  if (questionId === "brandSizes") {
    const brandLabel = BRAND_OPTIONS.find((b) => b.value === subId)?.label ?? subId;
    const size = profile.brandSizes?.[subId!] ?? "";
    return (
      <div>
        <Heading title={`What size did you buy in ${brandLabel}?`} />
        <input
          type="text"
          value={size}
          onChange={(e) =>
            update("brandSizes", { ...(profile.brandSizes ?? {}), [subId!]: e.target.value })
          }
          placeholder="e.g. 32 x 32, or M"
          className="w-full rounded-2xl border-2 border-ink/15 bg-white/50 px-5 py-4 text-lg font-display focus:border-rivet outline-none"
        />
      </div>
    );
  }

  if (questionId === "frustration") {
    return (
      <div>
        <Heading title={question.prompt} helper={question.helper} />
        <SelectPills options={question.options!} value={profile.frustration} onChange={(v) => update("frustration", v)} />
      </div>
    );
  }

  return null;
}

function Heading({ title, helper }: { title: string; helper?: string }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-2xl text-ink leading-tight">{title}</h2>
      {helper && <p className="text-sm text-thread mt-1.5">{helper}</p>}
    </div>
  );
}
