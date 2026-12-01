import { useEffect, useState } from "react";
import "./StartupScreen.css";

export default function StartupScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 2400);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="samarthan-startup">
      <div className="startup-grid" />
      <div className="startup-content">
        <div className="startup-emblem">
          <div className="startup-ring" />
          <div className="startup-ring-inner" />
          <img src="/icon-512.png" alt="Samarthan" />
        </div>

        <h1>SAMARTHAN</h1>
        <p>INTELLIGENT FRAUD DEFENCE</p>

        <div className="startup-progress">
          <div />
        </div>

        <span>INITIALIZING INTERFACE</span>
      </div>
    </div>
  );
}
