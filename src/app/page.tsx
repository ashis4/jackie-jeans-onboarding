import Link from "next/link";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col px-6 py-10 max-w-md mx-auto w-full">
      <div className="flex-1 flex flex-col justify-center gap-10 fade-up">
        {/* Eyebrow + mark */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-ink flex items-center justify-center shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-rivet" />
          </div>
          <span className="text-xs uppercase tracking-[0.22em] text-thread font-medium">
            Jackie Jeans · Fit Quiz
          </span>
        </div>

        <div>
          <h1 className="font-display text-[2.6rem] leading-[1.05] text-ink">
            Stop guessing.
            <br />
            Start <span className="text-rivet">measuring.</span>
          </h1>
          <p className="mt-5 text-[1.05rem] text-ink-soft leading-relaxed">
            Two minutes of questions, told straight to us — your way. We&apos;ll
            turn your answers into a fit you can trust on the first try.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Link
            href="/quiz/manual"
            className="group flex items-center justify-between rounded-2xl bg-ink text-bone px-6 py-5 transition-transform active:scale-[0.98]"
          >
            <span>
              <span className="block font-display text-lg">Take the quiz</span>
              <span className="block text-sm text-bone/60 mt-0.5">
                Tap through it yourself
              </span>
            </span>
            <Arrow />
          </Link>

          <Link
            href="/quiz/voice"
            className="group flex items-center justify-between rounded-2xl border-2 border-ink/15 bg-white/40 px-6 py-5 transition-transform active:scale-[0.98]"
          >
            <span>
              <span className="block font-display text-lg text-ink">
                Just talk to us
              </span>
              <span className="block text-sm text-thread mt-0.5">
                A voice stylist asks, you answer
              </span>
            </span>
            <MicIcon />
          </Link>
        </div>

        <p className="text-center text-xs text-thread leading-relaxed px-4">
          Takes about 2 minutes either way. Nothing here is shared until you
          say so.
        </p>
      </div>
    </main>
  );
}

function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      className="text-bone/70 group-hover:translate-x-0.5 transition-transform shrink-0"
    >
      <path
        d="M4 10h12M11 5l5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MicIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      className="text-rivet shrink-0"
    >
      <rect x="7" y="2" width="6" height="10" rx="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M4 9.5a6 6 0 0012 0M10 15.5v2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
