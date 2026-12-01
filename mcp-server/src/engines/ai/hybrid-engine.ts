import { analyzeWithGemini } from "./gemini-engine.js";
import { analyzeWithJev } from "../../jev-engine.js";
import { secureInput } from "../security/security-engine.js";

function getVerdict(score: number) {
  if (score >= 80) return "Critical Risk";
  if (score >= 60) return "High Risk";
  if (score >= 30) return "Medium Risk";
  return "Low Risk";
}

async function withTimeout<T, F>(
  task: Promise<T>,
  fallback: F,
  ms = 15000
): Promise<T | F> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      task.catch(() => fallback),
      new Promise<F>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function hybridAssessment(
  message: string,
  ruleScore: number
) {
  const secured = secureInput(message);

  const geminiFallback = {
    success: false as const,
    reason: "Gemini unavailable or restricted",
  };

  const jevFallback = {
    available: false as const,
    reason: "Simple Jev unavailable or restricted",
  };

  // Security validation before external AI requests
  if (!secured.success || !secured.allowedForLLM) {
    return {
      mode: "RULE_BASED_FALLBACK",
      aiAvailable: false,
      ruleScore,
      aiScore: null,
      finalRiskScore: ruleScore,
      verdict: getVerdict(ruleScore),
      reason: "Security validation restricted AI analysis",
      geminiAvailable: false,
      jevAvailable: false,
    };
  }

  // Run both AI engines concurrently
  const [gemini, jev] = await Promise.all([
    withTimeout(
      analyzeWithGemini(message),
      geminiFallback
    ),
    withTimeout(
      analyzeWithJev(secured.sanitizedText),
      jevFallback
    ),
  ]);

  const geminiScore = gemini.success
    ? gemini.riskScore
    : null;

  const jevScore =
    jev.available && typeof jev.riskScore === "number"
      ? jev.riskScore
      : null;

  const scores = [geminiScore, jevScore].filter(
    (score): score is number => score !== null
  );

  // Both AI engines unavailable
  if (scores.length === 0) {
    return {
      mode: "RULE_BASED_FALLBACK",
      aiAvailable: false,
      ruleScore,
      aiScore: null,
      finalRiskScore: ruleScore,
      verdict: getVerdict(ruleScore),
      reason: "Both AI engines unavailable",
      geminiAvailable: false,
      jevAvailable: false,
    };
  }

  // Dual-AI consensus validation
  const consensusThreshold = 15;

  const disagreement =
    geminiScore !== null && jevScore !== null
      ? Math.abs(geminiScore - jevScore)
      : null;

  if (disagreement === null || disagreement > consensusThreshold) {
    return {
      mode: "RULE_BASED_FALLBACK",
      analysisMode: "CONSENSUS_FALLBACK",
      consensusStatus: disagreement === null
        ? "INSUFFICIENT_MODELS"
        : "DISAGREEMENT",
      consensusThreshold,
      requiresManualReview: true,
      aiAvailable: false,
      ruleScore,
      aiScore: null,
      finalRiskScore: ruleScore,
      verdict: getVerdict(ruleScore),
      geminiAvailable: geminiScore !== null,
      jevAvailable: jevScore !== null,
      geminiScore,
      jevScore,
      modelDisagreement: disagreement,
      reason: disagreement === null
        ? "Both AI engines are required for consensus."
        : "AI models disagree beyond the accepted threshold.",
      recommendation:
        "Restrict payment pending independent verification.",
    };
  }

  // Conservative AI score fusion
  const aiScore = Math.max(...scores);

  const aiWeight = aiScore >= 80 ? 0.7 : 0.4;
  const ruleWeight = 1 - aiWeight;

  const weightedScore = Math.round(
    ruleScore * ruleWeight +
    aiScore * aiWeight
  );

  const finalRiskScore = Math.min(
    100,
    Math.max(ruleScore, weightedScore)
  );

  return {
    // Preserve existing frontend compatibility
    mode: "HYBRID_AI",
    consensusStatus: "AGREEMENT",
    consensusThreshold: 15,
    requiresManualReview: false,

    analysisMode:
      geminiScore !== null && jevScore !== null
        ? "DUAL_AI"
        : geminiScore !== null
          ? "GEMINI_ONLY"
          : "JEV_ONLY",

    aiAvailable: true,
    ruleScore,
    aiScore,
    finalRiskScore,
    verdict: getVerdict(finalRiskScore),

    geminiAvailable: geminiScore !== null,
    jevAvailable: jevScore !== null,

    geminiScore,
    jevScore,

    scamType: gemini.success
      ? gemini.scamType
      : jev.available
        ? jev.scamType
        : "Unknown",

    aiIndicators: gemini.success
      ? gemini.indicators
      : [],

    explanation: gemini.success
      ? gemini.explanation
      : "Risk assessed using Simple Jev and fraud rules.",

    recommendation: gemini.success
      ? gemini.recommendation
      : "Verify the sender independently before proceeding.",

    jevAssessment: jev.available ? jev : null,

    modelDisagreement:
      geminiScore !== null && jevScore !== null
        ? Math.abs(geminiScore - jevScore)
        : null,
  };
}
