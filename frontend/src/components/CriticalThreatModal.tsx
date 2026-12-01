import { useEffect, useRef } from "react";
import { ShieldAlert } from "lucide-react";

type Props = {
  assessment: any;
  onStop: () => void;
  onContinue: () => void;
};

export function shouldIntercept(a: any): boolean {
  if (!a || a.injection) return false;

  const h = a.hybridAssessment;
  const valid = (n: unknown): n is number =>
    typeof n === "number" &&
    Number.isFinite(n) && n >= 0 && n <= 100;

  if (!valid(a.score) || a.score < 80) return false;

  if (a.score >= 90) return true;

  const strongRules =
    valid(h?.ruleScore) && h.ruleScore >= 80;

  const strongAI =
    h?.consensusStatus === "AGREEMENT" &&
    h?.requiresManualReview === false &&
    valid(h?.geminiScore) &&
    valid(h?.jevScore) &&
    h.geminiScore >= 85 &&
    h.jevScore >= 85 &&
    Math.abs(h.geminiScore - h.jevScore) <= 15;

  return strongRules || strongAI;
}

export default function CriticalThreatModal({
  onStop,
  onContinue
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;

    if (!el.open) el.showModal();
    navigator.vibrate?.(200);

    let audio: AudioContext | undefined;

    try {
      audio = new AudioContext();
      const ctx = audio;

      void ctx.resume().then(() => {
        if (ctx.state !== "running") return;

        [0, 0.28].forEach((delay) => {
          const oscillator = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = ctx.currentTime + delay;

          oscillator.type = "triangle";
          oscillator.frequency.setValueAtTime(880, start);
          oscillator.frequency.linearRampToValueAtTime(
            660, start + 0.18
          );

          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(
            0.15, start + 0.02
          );
          gain.gain.exponentialRampToValueAtTime(
            0.001, start + 0.2
          );

          oscillator.connect(gain);
          gain.connect(ctx.destination);
          oscillator.start(start);
          oscillator.stop(start + 0.21);
        });
      }).catch(() => {});
    } catch {
      // Audio unavailable; visual warning remains active.
    }

    return () => {
      if (el.open) el.close();
      navigator.vibrate?.(0);
      if (audio && audio.state !== "closed") void audio.close().catch(() => {});
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="critical-title"
      onCancel={(e) => e.preventDefault()}
      className="fixed inset-0 m-auto w-[90%] max-w-[340px] rounded-2xl border border-red-500/50 bg-[#141820] p-5 text-white backdrop:bg-black/70"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-full bg-red-500/10 p-3">
          <ShieldAlert size={26} className="text-red-400" />
        </div>
        <div>
          <h2 id="critical-title" className="font-bold text-lg text-red-400">
            Likely Scam Detected!
          </h2>
          <p className="text-xs text-slate-400">
            Samarthan Security
          </p>
        </div>
      </div>

      <p className="text-sm text-slate-300 mt-4 leading-relaxed">
        This activity is highly likely to be a scam.
        Do you still want to continue?
      </p>

      <div className="grid grid-cols-2 gap-2 mt-5">
        <button
          autoFocus
          onClick={onStop}
          className="rounded-xl bg-emerald-500 py-3 text-sm font-bold text-black"
        >
          No, stay safe
        </button>

        <button
          onClick={onContinue}
          className="rounded-xl border border-red-500/50 py-3 text-sm font-semibold text-red-400"
        >
          Yes, continue
        </button>
      </div>
    </dialog>
  );
}