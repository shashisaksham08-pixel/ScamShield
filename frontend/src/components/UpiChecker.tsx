import { useState } from "react";
import { X, Wallet, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

export default function UpiChecker({ onClose }: {
  onClose: () => void;
}) {
  const [upiId, setUpiId] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await callMCPTool("check_upi", {
        upiId: upiId.trim()
      });
      setResult(data);
    } catch {
      setError("UPI analysis unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const score = result?.riskScore;
  const validScore = typeof score === "number" &&
    Number.isFinite(score) && score >= 0 && score <= 100;

  const color = !validScore ? "#fbbf24"
    : score >= 60 ? "#f87171"
    : score >= 30 ? "#fbbf24"
    : "#34d399";

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[#11161e] border border-white/10 rounded-3xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto text-white">

        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-3">
            <Wallet className="text-emerald-400" />
            <div>
              <h2 className="text-xl font-bold">UPI ID Checker</h2>
              <p className="text-xs text-slate-400">
                Check before you trust
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>

        <input
          value={upiId}
          disabled={loading}
          maxLength={321}
          onChange={e => {
            setUpiId(e.target.value);
            setResult(null);
            setError("");
          }}
          placeholder="Enter UPI ID"
          className="w-full bg-[#080b10] border border-white/10 rounded-xl p-4 outline-none focus:border-emerald-400"
        />

        <button
          onClick={check}
          disabled={loading || !upiId.trim()}
          className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-3 disabled:opacity-40"
        >
          {loading ? (
            <LoaderCircle className="animate-spin mx-auto" />
          ) : "Check UPI Risk"}
        </button>

        {error && (
          <p className="text-red-400 text-sm mt-3">{error}</p>
        )}

        {result && (
          <div className="mt-5 border-t border-white/10 pt-5">

            <p className="text-center text-4xl font-bold"
               style={{color}}>
              {validScore ? `${score}/100` : "Unavailable"}
            </p>

            <p className="text-center font-bold mt-2"
               style={{color}}>
              {validScore ? result.verdict : "Unknown Risk"}
            </p>

            <div className="bg-black/30 rounded-xl p-4 mt-4">
              <p className="text-xs text-slate-400">
                UPI FORMAT
              </p>
              <p className="font-semibold mt-1">
                {result.formatValid === true
                  ? "Valid format"
                  : "Invalid or unknown format"}
              </p>
            </div>

            <div className="bg-black/30 rounded-xl p-4 mt-4">
  <p className="text-xs font-bold text-slate-400 mb-2">
    DETECTED INDICATORS
  </p>
  {Array.isArray(result.detectedIndicators) &&
   result.detectedIndicators.length > 0 ? (
    result.detectedIndicators.map((item: string, i: number) => (
      <p key={i} className="text-sm text-amber-400 mt-1">
        {item}
      </p>
    ))
  ) : (
    <p className="text-sm text-slate-400">
      No configured indicators detected.
    </p>
  )}
</div>
{result.hybridAssessment && (
  <div className="bg-black/30 rounded-xl p-4 mt-4">
    <p className="text-xs font-bold text-emerald-400 mb-4">
      UPI INTELLIGENCE
    </p>

    {[
      {
        name: "Rule Engine",
        score: result.hybridAssessment.ruleScore,
        color: "#94a3b8"
      },
      {
        name: "Gemini AI",
        score: result.hybridAssessment.geminiScore,
        color: "#60a5fa"
      },
      {
        name: "Simple Jev",
        score: result.hybridAssessment.jevScore,
        color: "#a78bfa"
      }
    ].map(engine => {
      const valid = typeof engine.score === "number" &&
        Number.isFinite(engine.score) &&
        engine.score >= 0 && engine.score <= 100;

      return (
        <div key={engine.name} className="mb-3">
          <div className="flex justify-between text-sm mb-1">
            <span>{engine.name}</span>
            <span>
              {valid ? `${engine.score}/100` : "Unavailable"}
            </span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full rounded-full"
              style={{
                width: `${valid ? engine.score : 0}%`,
                backgroundColor: engine.color
              }}
            />
          </div>
        </div>
      );
    })}

    <div className="border-t border-white/10 pt-3 mt-4">
      <p className="text-xs text-slate-400">
        AI CONSENSUS
      </p>
      <p className="text-sm font-semibold mt-1">
        {result.hybridAssessment.consensusStatus === "AGREEMENT"
          ? "AI Consensus Achieved"
          : "Manual Verification Required"}
      </p>
      <p className="text-xs text-slate-400 mt-1">
        Model disagreement: {
          result.hybridAssessment.modelDisagreement ?? "N/A"
        }
      </p>
    </div>

    <p className="text-sm font-bold text-amber-400 mt-4">
      {result.hybridAssessment.scamType ?? "Preliminary Assessment"}
    </p>

    <p className="text-sm text-slate-300 mt-2">
      {result.hybridAssessment.explanation ??
        result.hybridAssessment.reason ??
        "Independent verification recommended."}
    </p>

    <p className="text-xs text-slate-400 mt-3">
      AI analysis cannot verify UPI account ownership.
    </p>
  </div>
)}
<div className="bg-amber-400/5 border border-amber-400/20 rounded-xl p-4 mt-4">
              <p className="text-xs font-bold text-amber-400">
                SAFETY RECOMMENDATION
              </p>
              <p className="text-sm mt-2">
                {result.recommendation ??
                  "Verify the recipient independently before paying."}
              </p>
            </div>

            <p className="text-xs text-slate-400 mt-4">
              {result.disclaimer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}


