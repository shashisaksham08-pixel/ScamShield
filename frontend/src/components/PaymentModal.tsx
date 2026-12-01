import PaymentLockdown from "./PaymentLockdown";

import { useState } from "react";
import { X, ShieldCheck, ShieldAlert, Send, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

interface Props {
  balance: number;
  onClose: () => void;
  onPayment: (amount: number) => void;
}

export default function PaymentModal({
  balance,
  onClose,
  onPayment
}: Props) {
  const [upiId, setUpiId] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);

  function reset() {
    setResult(null);
    setError("");
  }

  async function checkPayment() {
    const value = Number(amount);

    if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
      setError("Enter a valid UPI ID.");
      return;
    }

    if (!Number.isFinite(value) || value <= 0 || value > balance) {
      setError("Invalid amount or insufficient balance.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const output = await callMCPTool("before_you_pay", {
        upiId: upiId.trim(),
        ...(message.trim() ? { message } : {})
      });

      setResult(output);
    } catch {
      setError("Risk assessment unavailable. Payment restricted.");
    } finally {
      setLoading(false);
    }
  }

  const score = result?.overallRiskScore;

  const injection =
    result?.individualChecks?.message?.security?.promptInjectionDetected === true;

  const limited =
    !!message.trim() &&
    result?.individualChecks?.message?.hybridAssessment?.aiAvailable !== true;

  const manualReview = result?.individualChecks?.message?.hybridAssessment?.requiresManualReview === true;

    const allowed = !manualReview &&
    result !== null &&
    typeof score === "number" &&
    score >= 0 &&
    score < 30 &&
    !injection &&
    !limited;

  function confirmPayment() {
    const value = Number(amount);

    if (!allowed || paid || loading ||
        !Number.isFinite(value) ||
        value <= 0 || value > balance) return;

    setPaid(true);
    onPayment(value);
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#11161e] border border-white/10 rounded-3xl p-6 max-h-[90vh] overflow-y-auto">

        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <Send className="text-emerald-400" />
            <h2 className="text-xl font-bold">Send Money</h2>
          </div>
          <button onClick={onClose}>
            <X className="text-slate-400" />
          </button>
        </div>

        {paid ? (
          <div className="text-center py-8">
            <ShieldCheck size={64} className="text-emerald-400 mx-auto" />
            <h2 className="text-2xl font-bold mt-4">
              Payment Simulated
            </h2>
            <p className="text-slate-400 mt-2">
              ₹{amount} to {upiId}
            </p>
            <p className="text-xs text-slate-500 mt-3">
              No real money was transferred.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-6"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400 mb-2">
              RECIPIENT UPI ID
            </p>

            <input
              value={upiId}
              disabled={loading}
              onChange={(e) => {
                setUpiId(e.target.value);
                reset();
              }}
              placeholder="example@upi"
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 outline-none focus:border-emerald-400"
            />

            <p className="text-xs text-slate-400 mt-5 mb-2">
              AMOUNT (₹)
            </p>

            <input
              type="number"
              min="1"
              step="0.01"
              value={amount}
              disabled={loading}
              onChange={(e) => {
                setAmount(e.target.value);
                reset();
              }}
              placeholder="0.00"
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 text-2xl outline-none"
            />

            <p className="text-xs text-slate-400 mt-5 mb-2">
              RELATED MESSAGE (OPTIONAL)
            </p>

            <textarea
              value={message}
              disabled={loading}
              onChange={(e) => {
                setMessage(e.target.value);
                reset();
              }}
              placeholder="Paste any message requesting payment..."
              className="w-full bg-[#080b10] rounded-xl border border-white/10 p-4 min-h-24 outline-none"
            />

            <button
              onClick={checkPayment}
              disabled={loading}
              className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-4 flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle className="animate-spin" size={18} />
                  Checking Risk...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  Check Before Paying
                </>
              )}
            </button>

            {error && (
              <p className="text-red-400 text-sm mt-3">
                {error}
              </p>
            )}

            {result && !allowed && (
  <PaymentLockdown
    score={score}
    reason={
      injection
        ? "Prompt injection detected. AI analysis restricted."
        : limited
        ? "AI assessment unavailable. Independent verification required."
        : manualReview
        ? "AI consensus not achieved. Manual verification required."
        : typeof score !== "number" || !Number.isFinite(score) || score < 0 || score > 100
        ? "Risk assessment incomplete. Payment restricted."
        : "Elevated fraud risk detected by the payment assessment."
    }
  />
)}
{result && (
              <div className={`rounded-2xl p-5 mt-5 border ${
                allowed
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-red-500/10 border-red-500/30"
              }`}>
                <div className="flex items-center gap-3">
                  {allowed ? (
                    <ShieldCheck className="text-emerald-400" />
                  ) : (
                    <ShieldAlert className="text-red-400" />
                  )}

                  <h3 className="font-bold">
                    {injection
                      ? "Security Threat Detected"
                      : result.overallVerdict}
                  </h3>
                </div>

                <p className="text-4xl font-bold mt-4">
                  {score ?? "N/A"}
                  <span className="text-sm text-slate-400">/100</span>
                </p>

                <p className="text-sm mt-3">
                  {allowed
                    ? "Low preliminary risk. Verify recipient independently."
                    : "Payment restricted. Verify recipient before proceeding."}
                </p>

                {result?.individualChecks?.message?.hybridAssessment && (
                  <div className="mt-5 p-4 rounded-2xl bg-[#080b10] border border-white/10">
                    <h3 className="font-bold text-emerald-400">
                      SCAMSHIELD INTELLIGENCE
                    </h3>

                    <p className="text-xs text-slate-400 mt-2">
                      {result.individualChecks.message.hybridAssessment.analysisMode ??
                       result.individualChecks.message.hybridAssessment.mode}
                    </p>

                    {[
                      {
                        name: "Rule Engine",
                        score: result.individualChecks.message.hybridAssessment.ruleScore,
                        color: "#94a3b8"
                      },
                      {
                        name: "Gemini AI",
                        score: result.individualChecks.message.hybridAssessment.geminiAvailable
                          ? result.individualChecks.message.hybridAssessment.geminiScore : null,
                        color: "#60a5fa"
                      },
                      {
                        name: "Simple Jev",
                        score: result.individualChecks.message.hybridAssessment.jevAvailable
                          ? result.individualChecks.message.hybridAssessment.jevScore : null,
                        color: "#a78bfa"
                      }
                    ].map((engine) => {
                      const valid =
                        typeof engine.score === "number" &&
                        Number.isFinite(engine.score) &&
                        engine.score >= 0 &&
                        engine.score <= 100;

                      return (
                        <div key={engine.name} className="mt-4">
                          <div className="flex justify-between text-xs mb-2">
                            <span>{engine.name}</span>
                            <span style={{ color: engine.color }}>
                              {valid ? `${engine.score}/100` : "Unavailable"}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: valid ? `${engine.score}%` : "0%",
                                backgroundColor: engine.color
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}

                    <div className="mt-5 pt-4 border-t border-white/10">
                      <p className="text-xs text-slate-400">
                        Combined Message Risk
                      </p>
                      <p className="text-2xl font-bold">
                        {result.individualChecks.message.hybridAssessment.finalRiskScore ?? "N/A"}/100
                      </p>
                      <p className="text-sm text-amber-400 mt-2">
                        {result.individualChecks.message.hybridAssessment.scamType}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">
                        Model disagreement: {
                          result.individualChecks.message.hybridAssessment.modelDisagreement ?? "N/A"
                        }
                      </p>
                      <p className="text-xs text-slate-300 mt-3">
                        {result.individualChecks.message.hybridAssessment.explanation}
                      </p>
                      <p className="text-xs text-slate-500 mt-3">
                        Advisory assessment. Model agreement does not guarantee accuracy.
                      </p>
                    </div>
                  </div>
                )}

                {result?.individualChecks?.message?.hybridAssessment?.consensusStatus && (
                  <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3">
                    <p className="text-xs font-bold text-slate-400">
                      AI CONSENSUS ENGINE
                    </p>
                    <p className={`mt-2 font-semibold ${
                      manualReview ? "text-amber-400" : "text-emerald-400"
                    }`}>
                      {manualReview
                        ? "Manual Verification Required"
                        : "AI Consensus Achieved"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Model difference: {
                        result.individualChecks.message.hybridAssessment.modelDisagreement ?? "N/A"
                      } | Tolerance: 15 points
                    </p>
                    <p className="mt-2 text-xs text-slate-300">
                      {manualReview
                        ? "Rule-based fallback activated."
                        : "Both AI scores agree within the accepted tolerance."}
                    </p>
                  </div>
                )}

                {limited && (
                  <p className="text-amber-400 text-xs mt-2">
                    AI analysis unavailable.
                  </p>
                )}

                <button
                  disabled={!allowed}
                  onClick={confirmPayment}
                  className={`w-full rounded-xl py-3 mt-4 font-bold ${
                    allowed
                      ? "bg-emerald-400 text-black"
                      : "bg-red-500/20 text-red-400 cursor-not-allowed"
                  }`}
                >
                  {allowed
                    ? "Confirm Simulated Payment"
                    : "Payment Restricted"}
                </button>
              </div>
            )}

            <p className="text-center text-xs text-slate-500 mt-5">
              DEMO ONLY - NO REAL TRANSACTIONS
            </p>
          </>
        )}
      </div>
    </div>
  );
}





