import { useState } from "react";
import { X, Link, Phone, ShieldAlert, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

interface Props {
  mode: "url" | "phone";
  onClose: () => void;
}

export default function ThreatChecker({ mode, onClose }: Props) {
  const [value, setValue] = useState("");
  const [context, setContext] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isUrl = mode === "url";
  const ai = result?.hybridAssessment;
  const score = result?.riskScore;

  const validScore = typeof score === "number" &&
    Number.isFinite(score) && score >= 0 && score <= 100;

  const consensus = ai?.consensusStatus === "AGREEMENT";

  const riskColor = !validScore ? "#f59e0b"
    : score >= 60 ? "#ef4444"
    : score >= 30 ? "#f59e0b"
    : "#34d399";

  async function analyze() {
    if (!value.trim() || loading) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const output = await callMCPTool(
        isUrl ? "check_url" : "check_phone",
        isUrl
          ? { url: value.trim() }
          : {
              phone: value.trim(),
              ...(context.trim() ? { context: context.trim() } : {})
            }
      );

      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80
      backdrop-blur-sm flex items-center justify-center p-4">

      <div className="w-full max-w-md bg-[#11161e]
        rounded-3xl border border-white/10 p-6
        max-h-[90vh] overflow-y-auto">

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            {isUrl
              ? <Link className="text-emerald-400" />
              : <Phone className="text-emerald-400" />}
            <h2 className="text-xl font-bold">
              {isUrl ? "URL Intelligence" : "Caller Intelligence"}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <p className="text-sm text-slate-400 mb-4">
          {isUrl
            ? "Inspect suspicious links before opening them."
            : "Check number patterns and suspicious conversation context."}
        </p>

        <input
          value={value}
          disabled={loading}
          maxLength={isUrl ? 2048 : 30}
          onChange={e => {
            setValue(e.target.value);
            setResult(null);
            setError("");
          }}
          placeholder={isUrl ? "Paste suspicious URL" : "+91 XXXXX XXXXX"}
          className="w-full bg-black/30 border border-white/10
            rounded-xl p-4 outline-none focus:border-emerald-400"
        />

        {!isUrl && (
          <textarea
            value={context}
            disabled={loading}
            maxLength={5000}
            onChange={e => {
              setContext(e.target.value);
              setResult(null);
              setError("");
            }}
            placeholder="What did the caller say? Optional AI analysis context."
            className="w-full bg-black/30 border border-white/10
              rounded-xl p-4 mt-3 min-h-28 outline-none"
          />
        )}

        <button
          onClick={analyze}
          disabled={loading || !value.trim()}
          className="w-full bg-emerald-400 text-black font-bold
            rounded-xl py-3 mt-4 flex justify-center
            items-center gap-2 disabled:opacity-50">

          {loading
            ? <LoaderCircle className="animate-spin" />
            : <ShieldAlert size={20} />}

          {loading ? "Analyzing Threat..." : "Analyze Threat"}
        </button>

        {error && <p className="text-red-400 mt-4">{error}</p>}

        {result && (
          <>
            <div className="rounded-2xl p-5 mt-5 border text-center"
              style={{ borderColor: riskColor, background: riskColor + "12" }}>

              <p className="text-xs text-slate-400">THREAT SCORE</p>

              <p className="text-4xl font-bold mt-2"
                style={{ color: riskColor }}>
                {validScore ? score : "N/A"}/100
              </p>

              <p className="font-bold mt-2">
                {validScore ? result.verdict : "Assessment unavailable"}
              </p>

              <p className="text-sm mt-2">{ai?.scamType}</p>
            </div>

            {!isUrl && (
              <p className="text-sm mt-3 text-slate-400">
                Number format: {result.formatValid === true
                  ? "Valid" : "Invalid or unverified"}
              </p>
            )}

            <div className="bg-black/30 rounded-xl p-4 mt-4">
              <p className="text-xs font-bold text-emerald-400">
                DETECTED INDICATORS
              </p>

              {Array.isArray(result.detectedIndicators) &&
                result.detectedIndicators.map((item: string, i: number) => (
                  <p key={i} className="text-sm mt-2 text-amber-300">
                    - {item}
                  </p>
                ))}

              {!result.detectedIndicators?.length && (
                <p className="text-sm mt-2 text-slate-400">
                  No configured indicators detected.
                </p>
              )}
            </div>

            <div className="bg-black/30 rounded-xl p-4 mt-4">
              <p className="text-xs font-bold text-emerald-400">
                MULTI-ENGINE INTELLIGENCE
              </p>

              {[
                { name: "Rule Engine", score: ai?.ruleScore ?? score, color: "#94a3b8" },
                { name: "Gemini AI", score: ai?.geminiScore, color: "#60a5fa" },
                { name: "Simple Jev", score: ai?.jevScore, color: "#a78bfa" }
              ].map(engine => (
                <div key={engine.name} className="mt-4">
                  <div className="flex justify-between text-xs mb-2">
                    <span>{engine.name}</span>
                    <span>{typeof engine.score === "number"
                      ? `${engine.score}/100` : "Unavailable"}</span>
                  </div>

                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full"
                      style={{
                        backgroundColor: engine.color,
                        width: `${typeof engine.score === "number" &&
                          Number.isFinite(engine.score)
                          ? Math.max(0, Math.min(100, engine.score))
                          : 0}%`
                      }}
                    />
                  </div>
                </div>
              ))}

              <p className="text-sm font-bold mt-4"
                style={{ color: consensus ? "#34d399" : "#f59e0b" }}>
                {consensus ? "AI Consensus Achieved"
                  : !ai ? "Pattern Analysis Only"
                  : "Manual Verification Required"}
              </p>

              <p className="text-xs text-slate-400 mt-2">
                Model disagreement: {ai?.modelDisagreement ?? "N/A"}
              </p>
            </div>

            <div className="bg-black/30 rounded-xl p-4 mt-4">
              <p className="text-xs font-bold text-emerald-400">
                SECURITY ADVISORY
              </p>

              <p className="text-sm mt-3">
                {ai?.explanation ?? result.explanation}
              </p>

              <p className="text-sm text-amber-300 mt-3">
                {ai?.recommendation ??
                  "Verify independently before sharing information or making payments."}
              </p>
            </div>

            <p className="text-xs text-slate-500 mt-4">
              {result.disclaimer}
            </p>
          </>
        )}

        <p className="text-xs text-slate-500 text-center mt-5">
          Preliminary assessment. Never enter OTPs, PINs or passwords.
        </p>
      </div>
    </div>
  );
}
