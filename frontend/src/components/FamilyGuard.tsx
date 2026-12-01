import { useState } from "react";
import { X, Users, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

export default function FamilyGuard({ onClose }: {
  onClose: () => void;
}) {
  const [sender, setSender] = useState("Father");
  const [phone, setPhone] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const data = await callMCPTool("family_guard_review", {
        forwardedMessage: message.trim(),
        senderLabel: sender,
        trustedContactName: contact.trim() || "Family member"
      });

      setResult(data);
    } catch {
      setError("Analysis unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const ai = result?.hybridAssessment;
  const restricted =
    result?.security?.promptInjectionDetected === true;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[#11161e] border border-white/10 rounded-3xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto text-white">

        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-3">
            <Users className="text-emerald-400" />
            <div>
              <h2 className="text-xl font-bold">Family Guard</h2>
              <p className="text-xs text-slate-400">
                Protect your loved ones
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-2">
          Message forwarded by
        </p>

        <select
          value={sender}
          disabled={loading}
          onChange={e => {setSender(e.target.value); setResult(null);}}
          className="w-full bg-[#080b10] rounded-xl p-3 border border-white/10 mb-3"
        >
          {["Father", "Mother", "Grandparent", "Sibling", "Other"].map(name => (
            <option key={name}>{name}</option>
          ))}
        </select>

        <input
          value={contact}
          disabled={loading}
          onChange={e => {setContact(e.target.value); setResult(null);}}
          placeholder="Trusted contact name"
          className="w-full bg-[#080b10] rounded-xl p-3 border border-white/10 mb-3"
        />

        <input
  type="tel"
  value={phone}
  disabled={loading}
  onChange={e => setPhone(e.target.value)}
  placeholder="Mobile number with country code (+91)"
  maxLength={20}
  className="w-full bg-[#080b10] rounded-xl p-3 border border-white/10 mb-3"
/>
<textarea
          value={message}
          disabled={loading}
          maxLength={10000}
          onChange={e => {setMessage(e.target.value); setResult(null);}}
          placeholder="Paste the suspicious forwarded message..."
          className="w-full bg-[#080b10] rounded-xl p-3 border border-white/10 min-h-28"
        />

        <button
          onClick={analyze}
          disabled={loading || !message.trim()}
          className="w-full bg-emerald-400 text-black font-bold rounded-xl py-3 mt-3 disabled:opacity-40"
        >
          {loading ? (
            <LoaderCircle className="animate-spin mx-auto" />
          ) : "Protect My Family"}
        </button>

        {error && <p className="text-red-400 mt-3">{error}</p>}

        {result && (
          <div className="mt-5 border-t border-white/10 pt-5">

            <p className="text-center text-4xl font-bold">
              {result.riskScore}/100
            </p>

            <p className="text-center text-amber-400 font-bold mt-2">
              {restricted ? "SECURITY THREAT" : result.verdict}
            </p>

            <div className="bg-black/30 rounded-xl p-4 mt-4">
              <p className="text-xs text-slate-400 font-bold">
                FAMILY INTELLIGENCE
              </p>

              {[
                {name: "Rule Engine", score: ai?.ruleScore, color: "#94a3b8"},
                {name: "Gemini AI", score: ai?.geminiScore, color: "#60a5fa"},
                {name: "Simple Jev", score: ai?.jevScore, color: "#a78bfa"}
              ].map(engine => (
                <div key={engine.name} className="mt-4">
                  <div className="flex justify-between text-xs mb-2">
                    <span>{engine.name}</span>
                    <span>
                      {typeof engine.score === "number"
                        ? `${engine.score}/100`
                        : "Unavailable"}
                    </span>
                  </div>
                  <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{
                      backgroundColor: engine.color,
                      width: `${typeof engine.score === "number"
                        ? Math.max(0, Math.min(100, engine.score))
                        : 0}%`
                    }} />
                  </div>
                </div>
              ))}

              <p className="text-sm font-bold text-amber-400 mt-4">
                {!restricted && ai?.consensusStatus === "AGREEMENT"
                  ? "AI Consensus Achieved"
                  : "Manual Verification Required"}
              </p>

              <p className="text-xs text-slate-400 mt-2">
                Model disagreement: {ai?.modelDisagreement ?? "N/A"}
              </p>

              <p className="text-sm mt-3">{ai?.explanation}</p>
            </div>

                        {/* Telegram notification status */}
            <div className={`rounded-2xl p-4 mt-4 border ${
              result.telegramNotification?.status === "sent"
                ? "bg-emerald-400/5 border-emerald-400/30"
                : "bg-blue-400/5 border-blue-400/20"
            }`}>

              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-blue-500/20 flex items-center justify-center text-xl">
                  &#10148;
                </div>

                <div>
                  <p className="font-bold text-sm">
                    TELEGRAM FAMILY ALERT
                  </p>
                  <p className="text-xs text-slate-400">
                    Automatic protection channel
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-black/30 p-3">

                <p className={`font-bold text-sm ${
                  result.telegramNotification?.status === "sent"
                    ? "text-emerald-400"
                    : "text-amber-400"
                }`}>

                  {({
                    sent: "Alert sent successfully",
                    duplicate_suppressed: "Duplicate alert prevented",
                    not_eligible: "Automatic alert not required",
                    disabled: "Telegram alerts disabled",
                    not_configured: "Telegram not configured",
                    failed: "Telegram delivery failed"
                  } as Record<string, string>)[
                    result.telegramNotification?.status ?? ""
                  ] ?? "Telegram status unavailable"}

                </p>

                <p className="text-xs text-slate-400 mt-2">
                  {result.telegramNotification?.status === "sent"
                    ? "Telegram accepted the alert for your configured recipient."
                    : result.telegramNotification?.status === "duplicate_suppressed"
                    ? "A similar alert was recently processed."
                    : result.telegramNotification?.status === "not_eligible"
                    ? "The risk score is below the automatic alert threshold."
                    : "You can still share the notification manually."}
                </p>

                {result.telegramNotification?.messageId && (
                  <p className="text-xs text-emerald-400 mt-2">
                    Message ID: {result.telegramNotification.messageId}
                  </p>
                )}

              </div>

              <a
                href="https://t.me/SamarthanShieldBot"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-blue-500 text-white font-bold rounded-xl py-3 mt-3"
              >
                Open Telegram
              </a>

              <p className="text-xs text-slate-500 mt-3">
                Automatic alerts are sent to the configured Telegram recipient.
                The mobile number below is for manual sharing only.
              </p>

            </div>
<div className="bg-amber-400/5 border border-amber-400/20 rounded-xl p-4 mt-4">
              <p className="text-xs font-bold text-amber-400">
                MANUAL NOTIFICATION DRAFT
              </p>

              <p className="text-sm whitespace-pre-wrap mt-3">
                {result.notificationDraft}
              </p>

              <p className="text-xs text-amber-400 mt-3">
                Review this draft before sharing manually
              </p>

              {typeof result.notificationDraft === "string" &&
               result.notificationDraft.trim() && (
                <div className="mt-4 space-y-2">

                  <button
                    disabled={!/^\+[1-9]\d{7,14}$/.test(phone.replace(/[\s-]/g, ""))}
                    onClick={() => {
                      const number = phone.replace(/\D/g, "");
                      const text = encodeURIComponent(result.notificationDraft);
                      window.open(
                        `https://wa.me/${number}?text=${text}`,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    }}
                    className="w-full bg-[#25D366] text-black font-bold rounded-xl py-3 disabled:opacity-40"
                  >
                    Send via WhatsApp
                  </button>

                  <button
                    disabled={!/^\+[1-9]\d{7,14}$/.test(phone.replace(/[\s-]/g, ""))}
                    onClick={() => {
                      const number = phone.replace(/[\s-]/g, "");
                      const text = encodeURIComponent(result.notificationDraft);
                      window.location.href = `sms:${number}?body=${text}`;
                    }}
                    className="w-full bg-blue-600 text-white font-bold rounded-xl py-3 disabled:opacity-40"
                  >
                    Send via SMS
                  </button>

                  <p className="text-xs text-slate-400">
                    Enter a number with country code.
                    Review the alert before sending.
                  </p>
                </div>
              )}

              <p className="text-xs text-slate-500 mt-2">
                WhatsApp and SMS require manual confirmation.
              </p>
            </div>

            <p className="text-xs text-slate-500 mt-4">
              Preliminary assessment. Always verify independently.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

