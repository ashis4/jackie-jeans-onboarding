interface SeamProgressProps {
  current: number; // 1-based
  total: number;
}

export default function SeamProgress({ current, total }: SeamProgressProps) {
  const pct = Math.min(100, Math.round((current / total) * 100));
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-xs uppercase tracking-[0.18em] text-thread font-medium">
          Question {current} of {total}
        </span>
        <span className="text-xs text-thread font-medium">{pct}%</span>
      </div>
      <div className="seam-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="seam-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
