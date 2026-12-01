import { useEffect } from "react";
import { ShieldAlert, Lock } from "lucide-react";

interface Props {
  score: number | undefined;
  reason: string;
}

export default function PaymentLockdown({ score, reason }: Props) {
  useEffect(() => {
    if (
      "vibrate" in navigator &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      navigator.vibrate([150, 80, 150]);
    }
  }, []);

  return (
    <div className="lockdown-panel" role="alert">
      <div className="lockdown-label">
        <Lock size={13} />
        SAMARTHAN LOCKDOWN PROTOCOL
      </div>

      <div className="lockdown-emblem">
        <div className="lockdown-ring" />
        <div className="lockdown-ring-inner" />
        <ShieldAlert size={48} />
      </div>

      <h2>PAYMENT RESTRICTED</h2>
      <p className="lockdown-subtitle">
        SIMULATED TRANSACTION BLOCKED
      </p>

      <div className="lockdown-score">
        {typeof score === "number" && Number.isFinite(score)
          ? score : "--"}
        <span>/100</span>
      </div>

      <div className="lockdown-reason">
        {reason}
      </div>

      <p className="lockdown-footer">
        Verify the recipient independently.
        No real money has been transferred.
      </p>
    </div>
  );
}
