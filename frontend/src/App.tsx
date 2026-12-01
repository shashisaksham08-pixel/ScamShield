import CriticalThreatModal, { shouldIntercept } from "./components/CriticalThreatModal";
import SecurityAudit from "./components/SecurityAudit";
import ThreatRadar from "./components/ThreatRadar";
import StartupScreen from "./components/StartupScreen";
import EmergencyCenter from "./components/EmergencyCenter";
import ThreatChecker from "./components/ThreatChecker";
import UpiChecker from "./components/UpiChecker";
import FamilyGuard from "./components/FamilyGuard";

import PaymentModal from "./components/PaymentModal";
import QRScanner from "./components/QRScanner";
import { useState, useEffect } from "react";
import {
  ShieldCheck, ShieldAlert, ScanLine,
  Send, Wallet, Users, Siren, Phone,
  ArrowUpRight, Home,
  ChevronRight, LoaderCircle
} from "lucide-react";
import { motion } from "motion/react";

const API = (import.meta.env.VITE_API_URL ?? "http://127.0.0.1:3001").replace(/\/+$/, "");

export default function App() {
  const [showEmergency, setShowEmergency] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showFamily, setShowFamily] = useState(false);
  const [showUpi, setShowUpi] = useState(false);
  const [threatMode, setThreatMode] = useState<"url" | "phone" | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [balance, setBalance] = useState(25000);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [latestAssessment, setLatestAssessment] = useState<any>(null);
  const [criticalThreat, setCriticalThreat] = useState<any>(null);

  useEffect(() => {
    function receiveAssessment(event: Event) {
      const { name, output } = (event as CustomEvent).detail;

      const labels: Record<string, string> = {
        analyze_message: "Message Analysis",
        check_phone: "Caller Intelligence",
        check_url: "URL Forensics",
        check_upi: "UPI / QR Defence",
        before_you_pay: "Secure Pay",
        family_guard_review: "Family Guard"
      };

      if (!labels[name] || !output) return;

      const risk = output.overallRiskScore ?? output.riskScore;

      if (
        typeof risk !== "number" ||
        !Number.isFinite(risk) ||
        risk < 0 || risk > 100
      ) return;

      const hybrid = output.hybridAssessment ??
        output.individualChecks?.message?.hybridAssessment;

      const assessment = {
        source: labels[name],
        score: risk,
        verdict: output.overallVerdict ?? output.verdict,
        hybridAssessment: hybrid,
        injection:
          output.security?.promptInjectionDetected === true ||
          output.individualChecks?.message?.security?.promptInjectionDetected === true
      };

      setLatestAssessment(assessment);

      if (shouldIntercept(assessment)) {
        setCriticalThreat(assessment);
      }
    }

    window.addEventListener("samarthan:assessment", receiveAssessment);

    return () => window.removeEventListener(
      "samarthan:assessment", receiveAssessment
    );
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const shared = [
      params.get("shared_title"),
      params.get("shared_text"),
      params.get("shared_url")
    ].filter(Boolean);

    if (shared.length === 0) return;

    const content = [...new Set(shared)]
      .join("\n")
      .slice(0, 10000);

    setMessage(content);
    setResult(null);
    setError("");

    params.delete("shared_title");
    params.delete("shared_text");
    params.delete("shared_url");

    const query = params.toString();

    window.history.replaceState(
      null,
      "",
      window.location.pathname +
        (query ? "?" + query : "") +
        window.location.hash
    );

    requestAnimationFrame(() => {
      document.getElementById("message-analysis")
        ?.scrollIntoView({ behavior: "smooth" });
    });
  }, []);


async function analyzeMessage() {
    if (!message.trim()) return;

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/tools/analyze_message`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ message })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Analysis failed");
      }

      const output = JSON.parse(
        data.result.content[0].text
      );

      if (output.error) {
        throw new Error(output.error);
      }

      setResult(output);

      window.dispatchEvent(
        new CustomEvent("samarthan:assessment", {
          detail: { name: "analyze_message", output }
        })
      );
    } catch {
      setError(
        "Unable to analyze. Check the ScamShield API server."
      );
    } finally {
      setLoading(false);
    }
  }

  const score = result?.riskScore ?? 0;
  const injection =
    result?.security?.promptInjectionDetected;

  const riskColor =
    injection || score >= 60
      ? "#ff5252"
      : score >= 30
      ? "#fbbf24"
      : "#00e59b";



  return (
    <main className="min-h-screen samarthan-shell text-white">
      <div className="max-w-md mx-auto px-5 pt-7 pb-28">

        <header className="flex items-center justify-between mb-6">
  <div className="flex items-center gap-3">
    <img
      src="/icon-192.png"
      alt="Samarthan"
      className="w-12 h-12 rounded-xl"
    />
    <div>
      <h1 className="font-bold text-2xl tracking-tight">
        Samarthan
      </h1>
      <p className="text-[10px] tracking-widest text-emerald-400">
        YOUR DIGITAL GUARDIAN
      </p>
    </div>
  </div>
  <button
    onClick={() => setShowEmergency(true)}
    className="rounded-xl bg-red-500/10 text-red-400 p-3"
    aria-label="Emergency recovery"
  >
    <Siren size={22} />
  </button>
</header>

<section className="samarthan-card p-5 mb-6">
  <div className="flex justify-between items-center">
    <span className="text-[10px] tracking-widest text-slate-400">
      THREAT INTELLIGENCE
    </span>
    <span className="text-[10px] text-emerald-400">
      MCP POWERED
    </span>
  </div>

  <ThreatRadar
    score={latestAssessment?.score ?? null}
    loading={loading}
    verdict={latestAssessment
      ? latestAssessment.injection
        ? "SECURITY THREAT"
        : latestAssessment.verdict
      : "READY TO ANALYZE"}
    color={
      latestAssessment?.injection ||
      (latestAssessment?.score ?? 0) >= 60
        ? "#ff5252"
        : (latestAssessment?.score ?? 0) >= 30
        ? "#fbbf24"
        : "#34d399"
    }
  />

  <p className="text-center text-[10px] tracking-widest text-slate-400 mb-4">
    {latestAssessment
      ? `LATEST SCAN: ${latestAssessment.source.toUpperCase()}`
      : "AWAITING FIRST SCAN"}
  </p>

  <button
  onClick={() => {
    document.getElementById("message-analysis")
      ?.scrollIntoView({ behavior: "smooth" });
  }}
  className="samarthan-scan-button"
>
  <ScanLine size={20} />
  INITIATE THREAT SCAN
  <ChevronRight size={18} />
</button>
<div className="grid grid-cols-3 gap-2">
  {[
    {
      name: "Rule Engine",
      value: latestAssessment?.hybridAssessment?.ruleScore,
      color: "#34d399"
    },
    {
      name: "Gemini",
      value: latestAssessment?.hybridAssessment?.geminiScore,
      color: "#60a5fa"
    },
    {
      name: "Simple Jev",
      value: latestAssessment?.hybridAssessment?.jevScore,
      color: "#a78bfa"
    }
  ].map((engine, index) => {
    const valid = typeof engine.value === "number"
      && Number.isFinite(engine.value)
      && engine.value >= 0
      && engine.value <= 100;

    return (
      <motion.div
        key={engine.name}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.12 }}
        className="intelligence-card"
      >
        <div className="engine-indicator"
          style={{ backgroundColor: loading
            ? "#fbbf24" : valid
            ? engine.color : "#475569" }}
        />

        <p className="text-[10px] text-slate-400 mt-2">
          {engine.name}
        </p>

        <p className="text-2xl font-bold mt-2"
          style={{ color: engine.color }}>
          {loading ? "..." : valid ? engine.value : "--"}
        </p>

        <div className="engine-track">
          <motion.div
            initial={{ width: 0 }}
            animate={{
              width: valid && !loading
                ? `${engine.value}%` : "0%"
            }}
            transition={{
              duration: 0.8,
              delay: index * 0.15
            }}
            style={{ backgroundColor: engine.color }}
          />
        </div>

        <p className="text-[9px] text-slate-400 mt-2">
          {loading ? "Assessing" : valid
            ? "Score received" : latestAssessment
            ? "Unavailable" : "Standby"}
        </p>
      </motion.div>
    );
  })}
</div>

{latestAssessment && (
  <div className={`consensus-banner ${
    !latestAssessment.injection &&
    latestAssessment.hybridAssessment?.consensusStatus === "AGREEMENT"
      ? "consensus-agreed" : "consensus-review"
  }`}>
    <ShieldCheck size={18} />
    <div>
      <p className="font-bold text-xs">
        {!latestAssessment.injection &&
          latestAssessment.hybridAssessment?.consensusStatus === "AGREEMENT"
          ? "AI CONSENSUS ACHIEVED"
          : "MANUAL VERIFICATION REQUIRED"}
      </p>
      <p className="text-[10px] mt-1 opacity-70">
        Model difference:
        {" "}{latestAssessment.hybridAssessment?.modelDisagreement ?? "N/A"}
        {" | Tolerance: 15"}
      </p>
    </div>
  </div>
)}
</section>

<h2 className="text-xs tracking-widest text-slate-400 mb-3">
  PROTECTION TOOLKIT
</h2>

<section className="grid grid-cols-2 gap-3 mb-6">
  {[
    { icon: Send, title: "Secure Pay", desc: "Simulated payment", action: () => setShowPayment(true) },
    { icon: ScanLine, title: "QR Interceptor", desc: "Scan before paying", action: () => setShowScanner(true) },
    { icon: Wallet, title: "UPI Defence", desc: "Assess UPI risk", action: () => setShowUpi(true) },
    { icon: ShieldAlert, title: "URL Forensics", desc: "Detect phishing", action: () => setThreatMode("url") },
    { icon: Phone, title: "Phone Check", desc: "Suspicious callers", action: () => setThreatMode("phone") },
    { icon: Users, title: "Family Guard", desc: "Protect loved ones", action: () => setShowFamily(true) }
  ].map(({ icon: Icon, title, desc, action }) => (
    <button key={title} onClick={action}
      className="samarthan-module">
      <Icon size={24} className="text-emerald-400 mb-3" />
      <p className="font-semibold text-sm">{title}</p>
      <p className="text-[11px] text-slate-500 mt-1">{desc}</p>
    </button>
  ))}
</section>

<section className="samarthan-card p-4 mb-6 flex justify-between items-center">
  <div>
    <p className="text-xs text-slate-400">SIMULATED WALLET</p>
    <p className="font-bold text-xl mt-1">
      {balance.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR"
      })}
    </p>
  </div>
  <button onClick={() => setShowPayment(true)}
    className="bg-emerald-400/10 text-emerald-400 rounded-xl px-4 py-3 text-xs font-bold">
    Test Payment
  </button>
</section>
<div id="message-analysis" className="scroll-mt-6"></div>
{/* Fraud analysis */}
        <section className="bg-[#11161e] rounded-3xl
        border border-white/10 p-5">

          <div className="flex items-center gap-3 mb-4">
            <ShieldAlert className="text-emerald-400" />
            <div>
              <h2 className="font-semibold">
                Before You Pay
              </h2>
              <p className="text-xs text-slate-500">
                Hybrid AI fraud assessment
              </p>
            </div>
          </div>

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Paste a suspicious message here..."
            className="w-full bg-[#080b10] border border-white/10
            rounded-xl p-4 text-sm min-h-28 outline-none
            focus:border-emerald-400 resize-none"
          />

          <button
            onClick={analyzeMessage}
            disabled={loading || !message.trim()}
            className="w-full bg-emerald-400 text-black
            font-bold rounded-xl py-3 mt-3 flex items-center
            justify-center gap-2 disabled:opacity-40"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                Analyzing...
              </>
            ) : (
              <>
                <ShieldCheck size={18} />
                Analyze Risk
              </>
            )}
          </button>

          {error && (
            <p className="text-red-400 text-sm mt-3">
              {error}
            </p>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 border-t border-white/10 pt-5"
            >
              <div
                className="w-32 h-32 rounded-full border-[6px]
                mx-auto flex flex-col items-center justify-center"
                style={{ borderColor: riskColor }}
              >
                <span
                  className="text-4xl font-bold"
                  style={{ color: riskColor }}
                >
                  {score}
                </span>
                <span className="text-xs text-slate-400">
                  OUT OF 100
                </span>
              </div>

              <h3
                className="text-center font-bold mt-3"
                style={{ color: riskColor }}
              >
                {injection
                  ? "SECURITY THREAT"
                  : result.verdict}
              </h3>

              {injection && (
                <p className="text-red-400 text-sm mt-3">
                  Prompt injection detected. AI analysis restricted.
                </p>
              )}

              <div className="mt-5 rounded-2xl bg-black/30 border border-white/10 p-4">
  <p className="text-xs font-bold tracking-wider text-slate-400">
    MESSAGE INTELLIGENCE
  </p>

  {[
    {
      name: "Rule Engine",
      value: result.hybridAssessment?.ruleScore,
      color: "#94a3b8"
    },
    {
      name: "Gemini AI",
      value: result.hybridAssessment?.geminiScore,
      color: "#60a5fa"
    },
    {
      name: "Simple Jev",
      value: result.hybridAssessment?.jevScore,
      color: "#a78bfa"
    }
  ].map(({ name, value, color }) => (
    <div key={name} className="mt-4">
      <div className="flex justify-between text-xs mb-2">
        <span>{name}</span>
        <span>
          {typeof value === "number" && Number.isFinite(value)
            ? `${value}/100`
            : "Unavailable"}
        </span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${typeof value === "number" && Number.isFinite(value)
              ? Math.max(0, Math.min(100, value))
              : 0}%`,
            backgroundColor: color
          }}
        />
      </div>
    </div>
  ))}

  <div className="mt-4 border-t border-white/10 pt-3">
    <p className={`text-sm font-semibold ${
      result.hybridAssessment?.consensusStatus === "AGREEMENT"
        ? "text-emerald-400"
        : "text-amber-400"
    }`}>
      {result.hybridAssessment?.consensusStatus === "AGREEMENT"
        ? "AI Consensus Achieved"
        : "Manual Verification Required"}
    </p>

    <p className="text-xs text-slate-400 mt-2">
      Model disagreement: {
        result.hybridAssessment?.modelDisagreement ?? "N/A"
      } | Tolerance: 15 points
    </p>

    <p className="text-xs text-slate-300 mt-2">
      {result.hybridAssessment?.consensusStatus === "AGREEMENT"
        ? "Both AI scores agree within the accepted tolerance."
        : "Do not rely on the rule score alone. Verify independently."}
    </p>

    <p className="text-xs text-slate-500 mt-2">
      {result.hybridAssessment?.scamType ?? ""}
    </p>
  </div>
</div>
<p className="text-sm text-slate-300 mt-4">
                {result.hybridAssessment?.explanation
                  ?? result.explanation}
              </p>

              <div className="bg-emerald-400/5 rounded-xl p-3 mt-4">
                <p className="text-xs text-emerald-400 font-bold">
                  RECOMMENDATION
                </p>
                <p className="text-sm mt-1">
                  {result.hybridAssessment?.recommendation
                    ?? result.recommendation}
                </p>
              </div>

              {!result.hybridAssessment?.aiAvailable && (
                <p className="text-amber-400 text-xs mt-3">
                  Limited analysis: rule-based fallback active.
                </p>
              )}

              <p className="text-xs text-slate-500 mt-3">
                Preliminary assessment. A low score does not
                guarantee safety.
              </p>
            </motion.div>
          )}
        </section>

        <SecurityAudit />
{/* Recovery */}
        <section className="mt-7">
          <h2 className="font-semibold mb-4">
            Protection Centre
          </h2>

          <div
  role="button"
  tabIndex={0}
  onClick={() => setShowEmergency(true)}
  onKeyDown={e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setShowEmergency(true);
    }
  }}
  className="bg-red-500/5 border border-red-500/20
  rounded-2xl p-4 flex items-center gap-4 cursor-pointer hover:bg-red-500/10">
            <Siren className="text-red-400" size={28} />
            <div className="flex-1">
              <h3 className="font-semibold">Golden Hour</h3>
              <p className="text-xs text-slate-400">
                Emergency fraud recovery
              </p>
            </div>
            <ArrowUpRight className="text-red-400" />
          </div>

          <div className="bg-[#11161e] border border-white/10
          rounded-2xl p-4 flex items-center gap-4 mt-3 cursor-pointer" onClick={() => setShowFamily(true)}>
            <Users className="text-emerald-400" size={28} />
            <div className="flex-1">
              <h3 className="font-semibold">Family Guard</h3>
              <p className="text-xs text-slate-400">
                Protect your loved ones
              </p>
            </div>
            <ChevronRight className="text-slate-500" />
          </div>
        </section>

        <p className="text-center text-[10px] text-slate-600 mt-7">
          SAMARTHAN | POWERED BY MCP AND HYBRID AI
        </p>

        <nav className="samarthan-nav">
  <div className="max-w-md mx-auto flex justify-around py-3">
    {[
      {
        icon: Home,
        name: "Home",
        action: () => window.scrollTo({
          top: 0, behavior: "smooth"
        })
      },
      {
        icon: ShieldCheck,
        name: "Protect",
        action: () => document
          .getElementById("message-analysis")
          ?.scrollIntoView({ behavior: "smooth" })
      },
      {
        icon: ScanLine,
        name: "Scan",
        action: () => setShowScanner(true)
      },
      {
        icon: Users,
        name: "Family",
        action: () => setShowFamily(true)
      },
      {
        icon: Siren,
        name: "SOS",
        action: () => setShowEmergency(true)
      }
    ].map(({ icon: Icon, name, action }) => (
      <button
        key={name}
        onClick={action}
        className={`samarthan-nav-item ${
          name === "SOS" ? "text-red-400" :
          name === "Home" ? "text-emerald-400" :
          "text-slate-400"
        }`}
      >
        <Icon size={22} />
        <span className="text-[10px]">{name}</span>
      </button>
    ))}
  </div>
</nav>
      </div>
      {showPayment && (
        <PaymentModal
          balance={balance}
          onClose={() => setShowPayment(false)}
          onPayment={(amount) => {
            setBalance((previous) => previous - amount);
          }}
        />
      )}
      {showFamily && <FamilyGuard onClose={() => setShowFamily(false)} />}
      {showUpi && <UpiChecker onClose={() => setShowUpi(false)} />}


{threatMode && (
  <ThreatChecker
    mode={threatMode}
    onClose={() => setThreatMode(null)}
  />
)}
      {showScanner && (
        <QRScanner onClose={() => setShowScanner(false)} />
      )}
          {showEmergency && (
        <EmergencyCenter onClose={() => setShowEmergency(false)} />
      )}
  <StartupScreen />
{criticalThreat && (
  <CriticalThreatModal
    assessment={criticalThreat}
    onStop={() => {
      setCriticalThreat(null);
      setShowPayment(false);
      setShowScanner(false);
      setShowFamily(false);
      setShowUpi(false);
      setThreatMode(null);
      setMessage("");
      setResult(null);
      setShowEmergency(true);
    }}
    onContinue={() => {
      setCriticalThreat(null);
    }}
  />
)}
</main>
  );
}













