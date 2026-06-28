"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSpeech, isSpeechSupported } from "@/lib/useSpeech";
import {
  initialConversationState,
  processAnswer,
  promptFor,
  displayStepNumber,
  ConversationState,
} from "@/lib/conversationEngine";
import { buildRedirectUrl } from "@/lib/quiz";
import SeamProgress from "@/components/SeamProgress";

type Phase = "intro" | "speaking" | "listening" | "thinking" | "done";

export default function VoiceQuiz() {
  const router = useRouter();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [state, setState] = useState<ConversationState>(initialConversationState());
  const [phase, setPhase] = useState<Phase>("intro");
  const [started, setStarted] = useState(false);
  const [caption, setCaption] = useState("");
  const [userCaption, setUserCaption] = useState("");

  const { interimText, startListening, speak, cancelSpeak } =
    useSpeech({
      onResult: handleResult,
    });

  // One-time browser feature detection on mount: SpeechRecognition only
  // exists client-side, so this can't be computed during render or SSR.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(isSpeechSupported());
  }, []);

  function speakAndListen(text: string) {
    setCaption(text);
    setPhase("speaking");
    speak(text, () => {
      setPhase("listening");
      startListening();
    });
  }

  function handleResult(transcript: string) {
    setUserCaption(transcript);
    setPhase("thinking");
    setTimeout(() => {
      setState((prev) => {
        const result = processAnswer(prev, transcript);
        if (result.next.stage === "done") {
          setPhase("done");
          setCaption(result.aiReply);
          speak(result.aiReply, () => {
            const url = buildRedirectUrl(result.next.profile);
            router.push(`/quiz/complete?next=${encodeURIComponent(url)}`);
          });
        } else {
          speakAndListen(result.aiReply);
        }
        return result.next;
      });
    }, 250);
  }

  function begin() {
    setStarted(true);
    const firstQuestion = promptFor(initialConversationState());
    speakAndListen(
      `Hi! I'm here to help find your perfect fit. ${firstQuestion}`
    );
  }

  function repeatQuestion() {
    cancelSpeak();
    const q = promptFor(state);
    speakAndListen(state.pendingClarify ? caption : q);
  }

  if (supported === null) {
    return null; // avoid flash before client check resolves
  }

  if (!supported) {
    return <UnsupportedFallback />;
  }

  if (!started && phase === "intro") {
    return <IntroScreen onBegin={begin} />;
  }

  const stepNum = displayStepNumber(state);

  return (
    <main className="flex-1 flex flex-col px-6 py-6 max-w-md mx-auto w-full min-h-screen">
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/"
          aria-label="Go back"
          className="w-9 h-9 rounded-full flex items-center justify-center text-ink/70 hover:bg-ink/5 -ml-1 shrink-0"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M11 3L5 9l6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <SeamProgress current={stepNum} total={10} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <VoiceOrb phase={phase} />

        <div className="w-full min-h-[120px] flex flex-col gap-3">
          {caption && (
            <div className="fade-up rounded-2xl bg-ink text-bone px-5 py-4 self-start max-w-[88%]">
              <p className="text-[0.98rem] leading-relaxed">{caption}</p>
            </div>
          )}
          {(userCaption || interimText) && (
            <div className="fade-up rounded-2xl bg-rivet/15 border border-rivet/30 text-ink px-5 py-4 self-end max-w-[88%]">
              <p className="text-[0.98rem] leading-relaxed">
                {interimText || userCaption}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 pb-4">
        <PhaseLabel phase={phase} />
        <button
          onClick={repeatQuestion}
          disabled={phase === "speaking" || phase === "thinking"}
          className="text-sm text-thread underline underline-offset-4 disabled:opacity-30"
        >
          Repeat the question
        </button>
      </div>
    </main>
  );
}

function VoiceOrb({ phase }: { phase: Phase }) {
  const active = phase === "listening" || phase === "speaking";
  return (
    <div className="relative w-32 h-32 flex items-center justify-center">
      {phase === "listening" && (
        <>
          <span className="absolute inset-0 rounded-full bg-rivet/30 listening-ring" />
          <span
            className="absolute inset-0 rounded-full bg-rivet/20 listening-ring"
            style={{ animationDelay: "0.4s" }}
          />
        </>
      )}
      <div
        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 ${
          active ? "bg-ink scale-100" : "bg-ink/80 scale-95"
        }`}
      >
        {phase === "thinking" ? (
          <ThinkingDots />
        ) : (
          <svg width="32" height="32" viewBox="0 0 20 20" fill="none">
            <rect x="7" y="2" width="6" height="10" rx="3" stroke="#F7F3EC" strokeWidth="1.6" />
            <path d="M4 9.5a6 6 0 0012 0M10 15.5v2.5" stroke="#F7F3EC" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        )}
      </div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <div className="flex gap-1.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-bone animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  );
}

function PhaseLabel({ phase }: { phase: Phase }) {
  const label =
    phase === "speaking"
      ? "Speaking…"
      : phase === "listening"
      ? "Listening — go ahead"
      : phase === "thinking"
      ? "Got it, one sec…"
      : phase === "done"
      ? "All done"
      : "";
  return (
    <p className="text-xs uppercase tracking-[0.18em] text-thread font-medium h-4">
      {label}
    </p>
  );
}

function IntroScreen({ onBegin }: { onBegin: () => void }) {
  return (
    <main className="flex-1 flex flex-col px-6 py-10 max-w-md mx-auto w-full">
      <div className="flex-1 flex flex-col justify-center gap-8 fade-up text-center items-center">
        <div className="w-20 h-20 rounded-full bg-ink flex items-center justify-center">
          <svg width="30" height="30" viewBox="0 0 20 20" fill="none">
            <rect x="7" y="2" width="6" height="10" rx="3" stroke="#C77B4A" strokeWidth="1.7" />
            <path d="M4 9.5a6 6 0 0012 0M10 15.5v2.5" stroke="#C77B4A" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="font-display text-3xl text-ink leading-tight">
            Let&apos;s talk it through.
          </h1>
          <p className="mt-3 text-ink-soft leading-relaxed">
            I&apos;ll ask you a few quick questions out loud. Just answer
            naturally — say things like &quot;about thirty inches&quot; or
            &quot;skip&quot;. Find somewhere with a little quiet.
          </p>
        </div>
        <button
          onClick={onBegin}
          className="w-full rounded-2xl bg-ink text-bone py-4 font-display text-lg transition-transform active:scale-[0.98]"
        >
          Start talking
        </button>
        <p className="text-xs text-thread">
          Your browser will ask permission to use the microphone.
        </p>
      </div>
    </main>
  );
}

function UnsupportedFallback() {
  return (
    <main className="flex-1 flex flex-col px-6 py-10 max-w-md mx-auto w-full">
      <div className="flex-1 flex flex-col justify-center gap-6 fade-up text-center items-center">
        <div className="w-16 h-16 rounded-full bg-ink/10 flex items-center justify-center">
          <svg width="26" height="26" viewBox="0 0 20 20" fill="none">
            <path d="M5 5l10 10M15 5L5 15" stroke="#1C2B3A" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="font-display text-2xl text-ink leading-tight">
            Voice isn&apos;t available in this browser
          </h1>
          <p className="mt-3 text-ink-soft leading-relaxed">
            Voice onboarding needs speech support — it works best in
            Chrome on desktop or Android. Try opening this link in Chrome,
            or use the manual quiz instead.
          </p>
        </div>
        <Link
          href="/quiz/manual"
          className="w-full rounded-2xl bg-ink text-bone py-4 font-display text-lg transition-transform active:scale-[0.98]"
        >
          Take the manual quiz
        </Link>
      </div>
    </main>
  );
}
