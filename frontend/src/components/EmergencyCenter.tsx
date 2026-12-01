import { useState } from "react";
import { X, Siren, Phone, FileText, ClipboardList } from "lucide-react";
import { callMCPTool } from "../services/api";

export default function EmergencyCenter({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState("help");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("UPI");
  const [bank, setBank] = useState("");
  const [transaction, setTransaction] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [ack, setAck] = useState("");
  const [status, setStatus] = useState("Submitted");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const field = "w-full bg-black/30 border border-white/10 rounded-xl p-3 mt-3 outline-none focus:border-red-400";

  function reset() {
    setResult(null);
    setError("");
    setCopied(false);
  }

  async function searchComplaint() {
    if (loading) return;
    reset();

    if (!ack.trim()) {
      setError("Enter an acknowledgment number.");
      return;
    }

    setLoading(true);

    try {
      const output = await callMCPTool("get_complaint", {
        acknowledgmentNumber: ack.trim()
      });

      if (!output.found || !output.complaint) {
        setError("No saved complaint found.");
        return;
      }

      setAmount(output.complaint.amount_lost);
      setDate(output.complaint.complaint_date);
      setStatus(output.complaint.current_status);
      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  async function execute() {
    if (loading) return;
    reset();

    if (tab !== "help" && (!amount.trim() || !date)) {
      setError("Enter the amount and date.");
      return;
    }

    if (tab === "complaint" &&
        (!bank.trim() || !transaction.trim() || !description.trim())) {
      setError("Complete all complaint fields.");
      return;
    }

    if (tab === "track" && !ack.trim()) {
      setError("Enter your acknowledgment number.");
      return;
    }

    setLoading(true);

    try {
      let output;

      if (tab === "help") {
        output = await callMCPTool("golden_hour_help", {
          amountLost: amount || "Not provided",
          paymentMethod: method
        });
      } else if (tab === "complaint") {
        output = await callMCPTool("generate_bank_complaint", {
          bankName: bank,
          amountLost: amount,
          transactionId: transaction,
          incidentDate: date,
          incidentDescription: description
        });
      } else {
        output = await callMCPTool("track_complaint", {
          acknowledgmentNumber: ack,
          complaintDate: date,
          amountLost: amount,
          currentStatus: status
        });
      }

      setResult(output);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm
      flex items-center justify-center p-4">

      <div className="w-full max-w-md bg-[#11161e] rounded-3xl
        border border-red-500/30 p-6 max-h-[90vh] overflow-y-auto">

        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Siren className="text-red-400" size={28} />
            <h2 className="text-xl font-bold">Golden Hour</h2>
          </div>
          <button onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <div className="bg-red-500/10 border border-red-500/20
          rounded-xl p-4 mt-4">
          <p className="font-bold text-red-400">EVERY MINUTE MATTERS</p>
          <p className="text-sm mt-2">
            Contact your bank immediately after suspected financial fraud.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <a href="tel:1930"
            className="bg-red-500 text-white rounded-xl py-3
              flex items-center justify-center gap-2 font-bold">
            <Phone size={18} /> Call 1930
          </a>

          <a href="https://cybercrime.gov.in"
            target="_blank" rel="noopener noreferrer"
            className="border border-red-500/30 rounded-xl py-3
              text-center font-bold text-red-400">
            Report Fraud
          </a>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-5">
          {[
            { id: "help", label: "Emergency", icon: Siren },
            { id: "complaint", label: "Complaint", icon: FileText },
            { id: "track", label: "Tracker", icon: ClipboardList }
          ].map(({ id, label, icon: Icon }) => (
            <button key={id}
              disabled={loading}
              onClick={() => { setTab(id); reset(); setDate(""); }}
              className={`rounded-xl p-3 text-xs flex flex-col
                items-center gap-2 border ${
                  tab === id
                    ? "bg-red-500/15 border-red-500/40 text-red-400"
                    : "border-white/10 text-slate-400"
                }`}>
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>

        <fieldset disabled={loading}>
          <input className={field}
            value={amount}
            onChange={e => { setAmount(e.target.value); reset(); }}
            placeholder="Amount lost (INR)" />

          {tab === "help" && (
            <select className={field} value={method}
              onChange={e => { setMethod(e.target.value); reset(); }}>
              <option>UPI</option>
              <option>Credit Card</option>
              <option>Debit Card</option>
              <option>Bank Transfer</option>
              <option>Other</option>
            </select>
          )}

          {tab !== "help" && (
            <>
              <p className="text-xs text-slate-400 mt-4">
                {tab === "track" ? "Complaint date" : "Incident date"}
              </p>
              <input type="date" className={field} value={date}
                onChange={e => { setDate(e.target.value); reset(); }} />
            </>
          )}

          {tab === "complaint" && (
            <>
              <input className={field} placeholder="Bank name"
                value={bank}
                onChange={e => { setBank(e.target.value); reset(); }} />

              <input className={field} placeholder="Transaction ID"
                value={transaction}
                onChange={e => { setTransaction(e.target.value); reset(); }} />

              <textarea className={field}
                placeholder="Describe the fraud. Do not include credentials."
                value={description}
                onChange={e => { setDescription(e.target.value); reset(); }} />
            </>
          )}

          {tab === "track" && (
            <>
              <input className={field}
                placeholder="Acknowledgment number"
                value={ack}
                onChange={e => { setAck(e.target.value); reset(); }} />
              <button
                type="button"
                onClick={searchComplaint}
                disabled={loading}
                className="w-full border border-emerald-400/40
                  text-emerald-400 rounded-xl py-3 mt-3 font-bold">
                Search Saved Complaint
              </button>


              <select className={field} value={status}
                onChange={e => { setStatus(e.target.value); reset(); }}>
                {["Submitted", "Under Review", "Investigation",
                  "Resolved", "Rejected"].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>

              <p className="text-xs text-amber-400 mt-2">
                Select your last known official complaint status.
                This is not live government tracking.
              </p>
            </>
          )}
        </fieldset>

        <button onClick={execute} disabled={loading}
          className="w-full bg-red-500 text-white font-bold
            rounded-xl py-3 mt-4 disabled:opacity-50">
          {loading ? "Processing..." :
            tab === "help" ? "Activate Golden Hour" :
            tab === "complaint" ? "Generate Complaint Draft" :
            "Save / Update Complaint"}
        </button>

        {error && <p className="text-red-400 mt-3">{error}</p>}

        {result && tab === "help" && (
          <div className="mt-5">
            <p className="font-bold text-red-400">EMERGENCY ACTION PLAN</p>

            {result.emergencySteps?.map((step: string, i: number) => (
              <div key={i} className="bg-black/30 rounded-xl p-3 mt-3 flex gap-3">
                <span className="text-red-400 font-bold">{i + 1}.</span>
                <p className="text-sm">{step}</p>
              </div>
            ))}

            {result.safetyWarnings?.map((warning: string, i: number) => (
              <p key={i} className="text-sm text-amber-400 mt-3">{warning}</p>
            ))}

            <p className="text-xs text-slate-400 mt-4">{result.disclaimer}</p>
          </div>
        )}

        {result && tab === "complaint" && (
          <div className="mt-5">
            <p className="font-bold text-emerald-400">{result.status}</p>

            <pre className="whitespace-pre-wrap break-words text-sm
              bg-black/30 rounded-xl p-4 mt-3">
              {result.complaintDraft}
            </pre>

            <button onClick={async () => {
                try {
                  await navigator.clipboard.writeText(result.complaintDraft);
                  setCopied(true);
                } catch {
                  setError("Copy unavailable. Select and copy the draft manually.");
                }
              }}
              className="w-full border border-emerald-400/30
                text-emerald-400 rounded-xl py-3 mt-3">
              {copied ? "Copied" : "Copy Complaint"}
            </button>

            <p className="text-xs text-amber-400 mt-3">{result.safetyNote}</p>
          </div>
        )}

        {result && tab === "track" && (
  <div className="bg-black/30 rounded-xl p-4 mt-5">

    <p className="text-xs font-bold text-emerald-400">
      SQLITE COMPLAINT RECORD
    </p>

    <p className="text-3xl font-bold mt-3">
      INR {result.complaint?.amount_lost}
    </p>

    <p className="text-xl font-bold text-amber-400 mt-2">
      {result.complaint?.current_status}
    </p>

    <p className="text-sm mt-2">
      {result.complaint?.acknowledgment_number}
    </p>

    <p className="text-xs text-slate-400 mt-2">
      Complaint date: {result.complaint?.complaint_date}
    </p>

    <p className="text-xs text-emerald-400 mt-3">
      {result.saved ? "Saved successfully" : "Retrieved from database"}
    </p>

    <h3 className="font-bold mt-5">Status History</h3>

    <div className="border-l-2 border-emerald-500/30 ml-2 mt-4">
      {result.history?.map((entry: any, i: number) => (
        <div key={i} className="relative pl-5 pb-5">
          <div className="absolute -left-[5px] top-1
            w-2 h-2 rounded-full bg-emerald-400" />

          <p className="font-semibold text-emerald-400">
            {entry.status}
          </p>

          <p className="text-xs text-slate-400">
            {entry.timestamp} UTC
          </p>

          {entry.notes && (
            <p className="text-sm mt-1">{entry.notes}</p>
          )}
        </div>
      ))}
    </div>

    <a href="https://cybercrime.gov.in"
      target="_blank"
      rel="noopener noreferrer"
      className="block text-center border border-white/10
        rounded-xl p-3 mt-3 text-emerald-400">
      Check Official Complaint Portal
    </a>

    <p className="text-xs text-amber-400 mt-4">
      Local records only. Status is user-reported,
      not automatically verified by government systems.
    </p>
  </div>
)}

<p className="text-xs text-slate-500 text-center mt-5">
          Never enter OTPs, PINs, passwords or full card numbers.
        </p>
      </div>
    </div>
  );
}

