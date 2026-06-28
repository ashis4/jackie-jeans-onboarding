"use client";

import { QuizOption } from "@/lib/quiz";

interface Props {
  options: QuizOption[];
  value?: string;
  onChange: (value: string) => void;
  /** if long (e.g. height/waist/hip), render as a scrollable wheel-like list */
  long?: boolean;
}

export default function SelectPills({ options, value, onChange, long }: Props) {
  if (long) {
    return (
      <div
        className="max-h-[340px] overflow-y-auto rounded-2xl border border-ink/10 bg-white/50 divide-y divide-ink/[0.06]"
        role="listbox"
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              role="option"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={`w-full text-left px-5 py-3.5 transition-colors ${
                active ? "bg-ink text-bone" : "text-ink hover:bg-ink/5"
              }`}
            >
              <span className="font-display text-base">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`px-5 py-3 rounded-full border-2 text-[0.95rem] font-medium transition-all active:scale-[0.97] ${
              active
                ? "bg-ink text-bone border-ink"
                : "bg-transparent text-ink border-ink/15 hover:border-ink/35"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
