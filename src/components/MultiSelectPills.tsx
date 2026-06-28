"use client";

import { QuizOption } from "@/lib/quiz";

interface Props {
  options: QuizOption[];
  values: string[];
  onChange: (values: string[]) => void;
}

export default function MultiSelectPills({ options, values, onChange }: Props) {
  function toggle(value: string) {
    if (values.includes(value)) {
      onChange(values.filter((v) => v !== value));
    } else {
      onChange([...values, value]);
    }
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {options.map((opt) => {
        const active = values.includes(opt.value);
        return (
          <button
            key={opt.value}
            onClick={() => toggle(opt.value)}
            aria-pressed={active}
            className={`px-4 py-2.5 rounded-full border-2 text-[0.9rem] font-medium transition-all active:scale-[0.97] flex items-center gap-1.5 ${
              active
                ? "bg-rivet text-bone border-rivet"
                : "bg-transparent text-ink border-ink/15 hover:border-ink/35"
            }`}
          >
            {active && (
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path
                  d="M2.5 6.5l3 3 5-6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
