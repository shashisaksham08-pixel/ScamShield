type RadarProps = {
  score: number | null;
  loading: boolean;
  verdict: string;
  color: string;
};

export default function ThreatRadar({
  score, loading, verdict, color
}: RadarProps) {
  return (
    <div className="relative flex flex-col items-center py-5">
      <div
        className="threat-radar"
        style={{ color: loading ? "#fbbf24" : color }}
      >
        <div className="radar-sweep" />
        <div className="radar-ring radar-ring-one" />
        <div className="radar-ring radar-ring-two" />
        <div className="radar-ring radar-ring-three" />
        <div className="radar-axis-x" />
        <div className="radar-axis-y" />

        <div className="radar-core">
          <span className="radar-score">
            {loading ? "..." : score ?? "--"}
          </span>
          <span className="radar-label">
            {loading ? "ANALYZING" : score === null
              ? "STANDBY" : "RISK SCORE"}
          </span>
        </div>
      </div>

      <p
        className="text-sm font-bold tracking-widest mt-5"
        style={{ color }}
        aria-live="polite"
      >
        {loading ? "PROCESSING THREAT" : verdict}
      </p>

      <p className="text-xs text-slate-500 mt-2">
        {score === null
          ? "Submit a message to begin analysis"
          : "Intelligence assessment completed"}
      </p>
    </div>
  );
}
