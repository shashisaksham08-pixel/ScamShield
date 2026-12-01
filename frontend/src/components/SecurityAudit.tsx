import { useState } from "react";
import { ShieldCheck, Terminal, LoaderCircle } from "lucide-react";
import { callMCPTool } from "../services/api";

export default function SecurityAudit() {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAudit() {
    setLoading(true);
    setError("");
    setReport(null);

    try {
      const output = await callMCPTool(
        "scamshield_security_audit", {}
      );
      setReport(output);
    } catch {
      setError("Audit unavailable. Check backend connectivity.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="samarthan-card p-5 mt-6">
      <div className="flex items-center gap-3">
        <Terminal className="text-emerald-400" size={25} />
        <div>
          <h2 className="font-bold">Security Terminal</h2>
          <p className="text-xs text-slate-400">
            MCP capability inspection
          </p>
        </div>
      </div>

      <button
        onClick={runAudit}
        disabled={loading}
        className="w-full mt-4 rounded-xl border
        border-emerald-400/30 bg-emerald-400/10
        text-emerald-400 font-bold py-3
        flex items-center justify-center gap-2"
      >
        {loading
          ? <LoaderCircle className="animate-spin" size={18} />
          : <ShieldCheck size={18} />}
        {loading ? "Retrieving report..." : "Run System Audit"}
      </button>

      {error && (
        <p className="text-red-400 text-xs mt-3">{error}</p>
      )}

      {report && (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-black/30 rounded-xl p-4">
              <p className="text-xs text-slate-400">MCP Tools</p>
              <p className="text-3xl font-bold text-emerald-400">
                {report.totalTools ?? "--"}
              </p>
            </div>
            <div className="bg-black/30 rounded-xl p-4">
              <p className="text-xs text-slate-400">Capabilities</p>
              <p className="text-3xl font-bold text-blue-400">
                {Array.isArray(report.capabilities)
                  ? report.capabilities.length : "--"}
              </p>
            </div>
          </div>

          <div className="bg-black/40 border border-white/10
            rounded-xl p-4">
            <p className="text-xs text-emerald-400 mb-3">
              &gt; MCP RESPONSE RECEIVED
            </p>
            <pre className="text-[10px] text-emerald-300
              whitespace-pre-wrap break-all max-h-80
              overflow-auto font-mono">
              {JSON.stringify(report, null, 2)}
            </pre>
          </div>

          <p className="text-[10px] text-slate-400 mt-3">
            Self-reported prototype capabilities.
            Not an independent security certification.
          </p>
        </div>
      )}
    </section>
  );
}
