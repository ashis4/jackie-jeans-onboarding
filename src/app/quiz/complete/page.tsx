"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { REDIRECT_URL } from "@/lib/quiz";

function CompleteInner() {
  const params = useSearchParams();
  const next = params.get("next") ?? REDIRECT_URL;
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    if (secondsLeft <= 0) {
      window.location.href = next;
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, next]);

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 max-w-md mx-auto w-full text-center">
      <div className="fade-up flex flex-col items-center">
        <div className="w-16 h-16 rounded-full bg-ink flex items-center justify-center mb-6">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path
              d="M6 14.5l5.5 5.5L22 9"
              stroke="#C77B4A"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="font-display text-3xl text-ink leading-tight">
          That&apos;s your fit profile.
        </h1>
        <p className="text-ink-soft mt-3 leading-relaxed">
          We&apos;ve saved everything you told us. Taking you to Jackie Jeans
          now to see what fits.
        </p>

        <a
          href={next}
          className="mt-8 w-full rounded-2xl bg-ink text-bone py-4 font-display text-lg transition-transform active:scale-[0.98]"
        >
          Continue to Jackie Jeans
        </a>
        <p className="text-xs text-thread mt-4">
          Redirecting automatically in {secondsLeft}s…
        </p>
      </div>
    </main>
  );
}

export default function CompletePage() {
  return (
    <Suspense fallback={null}>
      <CompleteInner />
    </Suspense>
  );
}
