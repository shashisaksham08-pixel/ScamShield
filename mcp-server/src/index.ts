import { createHash } from "node:crypto";
import { saveComplaint, getComplaint } from "./database/complaints.js";
import { hybridAssessment } from "./engines/ai/hybrid-engine.js";
import { secureInput } from "./engines/security/security-engine.js";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import process from "node:process";
import * as z from "zod/v4";
import { calculateRisk } from "./engines/fraud/risk-engine.js";
import {
  detectRegisteredSignals,
} from "./engines/intelligence/signal-registry.js";
import { registerUpiPaymentDemo } from "./apps/upi-payment-demo.js";

const server = new McpServer({
  name: "scamshield",
  version: "1.0.0",
});

function result(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function detectMessageSignals(message: string): string[] {
  const lower = message.toLowerCase();

  const patterns = [
    ["urgent", /urgent|act immediately|act now/],
    ["account blocked", /account.{0,30}(blocked|suspended|frozen)/],
    ["verify your account", /verify your (account|kyc|identity)/],
    ["click here", /click here|click this link/],
    ["otp", /share.{0,20}otp|send.{0,20}otp|provide.{0,20}otp/],
    ["kyc", /\bkyc\b/],
    ["send money", /send money|transfer money|pay immediately/],
    ["digital arrest", /digital arrest/],
    ["prize", /claim.{0,20}prize|won.{0,20}prize/],
    ["refund scam", /refund.{0,30}(fee|payment|deposit)/],
    ["bank details request", /share.{0,20}(pin|cvv|password)/],
    ["legal threat", /arrest warrant|police case|legal action/],
  ] as const;

  return patterns
    .filter(([, pattern]) => pattern.test(lower))
    .map(([label]) => label);
}

function assessRisk(
  signals: string[],
  weight = 20
) {
  const uniqueSignals = [...new Set(signals)];

  const assessment = calculateRisk(
    uniqueSignals.map((signal) => {
      const registered = detectRegisteredSignals(
        signal,
        "MESSAGE"
      );

      const match = registered[0];

      return {
        id: match?.id ?? signal,
        label: match?.description ?? signal,
        weight: match?.weight ?? weight,
        confidence: match?.confidence ?? 0.8,
        sourceReliability: 0.7,
        source: "rule-based",
        evidence: signal,
      };
    })
  );

  return {
    ...assessment,
    detectedIndicators: uniqueSignals,
  };
}// TOOL 1: Analyze suspicious messages
server.registerTool(
  "analyze_message",
  {
    title: "Analyze Suspicious Message",
    description: "Analyzes a message for common scam indicators.",
    inputSchema: {
      message: z.string().min(1),
    },
  },
 async ({ message }) => {
    const secured = secureInput(message);

    if (!secured.success) {
      return result({
        tool: "analyze_message",
        error: secured.error,
        allowedForLLM: false,
      });
    }

    const detected = detectMessageSignals(
      secured.sanitizedText
    );

    const assessment = assessRisk(detected, 15);

    const hybrid = await hybridAssessment(
      message,
      assessment.riskScore
    );

    return result({
     tool: "analyze_message",
...assessment,
riskScore: hybrid.finalRiskScore,
      verdict: hybrid.verdict,
      hybridAssessment: hybrid,
security: secured.security,
allowedForLLM: secured.allowedForLLM,
      recommendation:
        hybrid.finalRiskScore >= 60
          ? "Do not click links or transfer money. Verify independently."
          : "Be cautious and verify the sender.",
      disclaimer:
        "Preliminary hybrid risk assessment with rule-based fallback. This is not proof of fraud.",
    });
  }
);

// TOOL 2: Check URL
server.registerTool(
  "check_url",
  {
    title: "Advanced URL Threat Detection",
    description: "Analyzes suspicious URLs, brand impersonation and phishing indicators.",
    inputSchema: {
      url: z.string().trim().min(1).max(2048),
    },
  },
  async ({ url }) => {
    const signals: string[] = [];
    let score = 0;

    function flag(signal: string, weight: number) {
      if (!signals.includes(signal)) {
        signals.push(signal);
        score += weight;
      }
    }

    const normalizedUrl = url
      .replace(/\[\.\]|\(\.\)|\{\.\}/g, ".")
      .replace(/^hxxps:/i, "https:")
      .replace(/^hxxp:/i, "http:");

    if (normalizedUrl !== url) {
      flag("Defanged URL notation detected", 10);
    }

    let hostname = "";
    let formatValid = false;
    let credentialPath = false;
    let impersonation = false;

    try {
      const parsed = new URL(normalizedUrl);
      hostname = parsed.hostname.toLowerCase();

      formatValid =
        ["http:", "https:"].includes(parsed.protocol) &&
        hostname.length > 0;

      if (!formatValid) {
        flag("Unsupported URL protocol", 35);
      }

      if (parsed.protocol === "http:") {
        flag("Unencrypted HTTP connection", 15);
      }

      if (hostname.includes("xn--")) {
        flag("Punycode domain detected", 25);
      }

      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
        flag("Raw IP address used as hostname", 20);
      }

      if (parsed.username || parsed.password) {
        flag("Embedded URL credentials", 35);
      }

      credentialPath =
        /login|verify|password|signin|kyc|account|credential/i
          .test(parsed.pathname + parsed.search);

      if (credentialPath) {
        flag("Credential-related URL path", 15);
      }

      const brands = [
        { name: "paypal", domains: ["paypal.com"] },
        { name: "google", domains: ["google.com"] },
        { name: "amazon", domains: ["amazon.com", "amazon.in"] },
        { name: "microsoft", domains: ["microsoft.com", "live.com"] },
        { name: "netflix", domains: ["netflix.com"] },
        { name: "paytm", domains: ["paytm.com"] },
        { name: "phonepe", domains: ["phonepe.com"] },
      ];

      const foldedHost = hostname
        .replace(/0/g, "o")
        .replace(/1/g, "l")
        .replace(/3/g, "e")
        .replace(/4/g, "a")
        .replace(/5/g, "s")
        .replace(/7/g, "t");

      for (const brand of brands) {
        const official = brand.domains.some(
          domain => hostname === domain ||
            hostname.endsWith("." + domain)
        );

        if (
          !official &&
          (hostname.includes(brand.name) ||
           foldedHost.includes(brand.name))
        ) {
          impersonation = true;
          flag(
            "Possible brand impersonation: " + brand.name,
            45
          );
        }
      }

      if (impersonation && credentialPath) {
        flag("Correlated phishing indicators", 20);
      }

      if (
        /^(www\.)?(bit\.ly|tinyurl\.com|t\.co)$/
          .test(hostname)
      ) {
        flag("Shortened URL hides destination", 15);
      }

    } catch {
      flag("Invalid URL format - verification required", 35);
    }

    const ruleScore = Math.min(score, 100);

    const ai = formatValid
      ? await hybridAssessment(
          `Assess possible phishing based on hostname: ${hostname}.
           Structural indicators: ${signals.join(", ")}.
           No live reputation verification performed.`,
          ruleScore
        )
      : null;

    const riskScore = Math.max(
      ruleScore,
      ai?.finalRiskScore ?? 0
    );

    const verdict =
      riskScore >= 80 ? "Critical Risk" :
      riskScore >= 60 ? "High Risk" :
      riskScore >= 30 ? "Medium Risk" :
      "Low Risk";

    return result({
      tool: "check_url",
      url,
      normalizedUrl,
      hostname,
      formatValid,
      riskScore,
      verdict,
      signalsDetected: signals.length,
      detectedIndicators: signals,
      reasons: signals,
      brandImpersonation: impersonation,
      hybridAssessment: ai,
      requiresManualReview:
        !formatValid || ai?.requiresManualReview !== false,
      recommendation:
        riskScore >= 60
          ? "Avoid entering credentials. Verify through the official website."
          : "Verify the destination independently before proceeding.",
      disclaimer:
        "Heuristic and AI assessment only. No live domain reputation verification.",
    });
  }
);

// TOOL 3: Check UPI ID
server.registerTool(
  "check_upi",
  {
    title: "Check UPI ID",
    description: "Checks UPI ID format and suspicious naming patterns.",
    inputSchema: {
      upiId: z.string().min(1),
    },
  },
  async ({ upiId }) => {
    const signals: string[] = [];

    const valid = /^[a-z0-9._-]{2,256}@[a-z0-9.-]{2,64}$/i.test(upiId);

    if (!valid) {
      signals.push("Invalid UPI ID format");
    }

    const lower = upiId.toLowerCase();
    const suspiciousWords = [
      "refund",
      "lottery",
      "prize",
      "reward",
      "cashback",
      "claim",
    ];

    for (const word of suspiciousWords) {
      if (lower.includes(word)) {
        signals.push(`Suspicious keyword: ${word}`);
      }
    }

    const username = upiId.split("@")[0] ?? "";

    if (username.length < 4) {
      signals.push("Very short UPI username");
    }

    if (/unknown|temporary|unverified/i.test(upiId)) {
      signals.push("Unverified-looking identifier");
    }

    const baseAssessment = assessRisk(signals, 25);

    const keywordCount = suspiciousWords.filter(
      word => lower.includes(word)
    ).length;

    const correlatedRisk =
      keywordCount >= 2 &&
      /unknown|temporary|unverified/i.test(upiId);

    const riskScore = correlatedRisk
      ? Math.max(baseAssessment.riskScore, 60)
      : baseAssessment.riskScore;

    const assessment = {
      ...baseAssessment,
      riskScore,
      verdict: riskScore >= 80 ? "Critical Risk"
        : riskScore >= 60 ? "High Risk"
        : riskScore >= 30 ? "Medium Risk"
        : "Low Risk",
      correlationApplied: correlatedRisk
    };

    const upiHybrid = valid
      ? await hybridAssessment(
          `Assess potential financial scam or brand impersonation based only on this UPI identifier: ${upiId}. Account ownership is not verified.`,
          assessment.riskScore
        )
      : null;

    return result({
      tool: "check_upi",
      upiId,
      formatValid: valid,
      ...assessment,
      riskScore: upiHybrid?.finalRiskScore ?? assessment.riskScore,
      verdict: upiHybrid?.verdict ?? assessment.verdict,
      hybridAssessment: upiHybrid,
      disclaimer:
        "UPI format analysis does not verify the account holder or establish fraud.",
    });
  }
);

// TOOL 4: Check phone number
server.registerTool(
  "check_phone",
  {
    title: "Check Phone Number",
    description: "Checks Indian mobile number formatting and patterns.",
    inputSchema: {
      phone: z.string().min(1).max(30),
      context: z.string().max(5000).optional(),
    },
  },
  async ({ phone, context }) => {
    let normalized = phone.replace(/[\s-()]/g, "");

    if (normalized.startsWith("+91")) {
      normalized = normalized.slice(3);
    } else if (normalized.startsWith("91") && normalized.length === 12) {
      normalized = normalized.slice(2);
    }

    const signals: string[] = [];
    const valid = /^[6-9]\d{9}$/.test(normalized);

    if (!valid) {
      signals.push("Invalid Indian mobile number format");
    }

    if (/^(\d)\1{9}$/.test(normalized)) {
      signals.push("Repeated-digit number pattern");
    }

    if (
      normalized === "1234567890" ||
      normalized === "9876543210"
    ) {
      signals.push("Sequential number pattern");
    }

    const assessment = assessRisk(signals, 30);

    const phoneHybrid = context?.trim()
      ? await hybridAssessment(
          context,
          assessment.riskScore
        )
      : null;

    return result({
      tool: "check_phone",
      originalPhone: phone,
      normalizedPhone: normalized,
      formatValid: valid,
      ...assessment,
      riskScore: phoneHybrid?.finalRiskScore ?? assessment.riskScore,
      verdict: phoneHybrid?.verdict ?? assessment.verdict,
      hybridAssessment: phoneHybrid,
      analysisMode: phoneHybrid ? phoneHybrid.analysisMode : "PATTERN_ONLY",
      disclaimer: "Number-pattern and optional context analysis only. No caller identity or reputation verification.",
    });
  }
);

// TOOL 5: Before You Pay
server.registerTool(
  "before_you_pay",
  {
    title: "Before You Pay",
    description: "Combines message, URL, UPI and phone checks.",
    inputSchema: {
      message: z.string().optional(),
      url: z.string().optional(),
      upiId: z.string().optional(),
      phone: z.string().optional(),
    },
  },
  async ({ message, url, upiId, phone }) => {
    if (![message, url, upiId, phone].some(value => value?.trim())) {
  return result({
    tool: "before_you_pay",
    error: "Provide at least one input for risk assessment.",
    overallRiskScore: null,
    overallVerdict: "Insufficient Data",
  });
}
    const checks: Record<string, unknown> = {};
    const scores: number[] = [];
    const verdicts: string[] = [];

    if (message) {
      const secured = secureInput(message);

      if (!secured.success) {
        return result({
          tool: "before_you_pay",
          error: secured.error,
          allowedForLLM: false,
        });
      }

      const detected = detectMessageSignals(secured.sanitizedText);
      const assessment = assessRisk(detected, 15);

      
      const paymentHybrid = await hybridAssessment(
        message,
        assessment.riskScore
      );

      checks.message = {
        ...assessment,
        riskScore: paymentHybrid.finalRiskScore,
        verdict: paymentHybrid.verdict,
        security: secured.security,
        allowedForLLM: secured.allowedForLLM,
        hybridAssessment: paymentHybrid,
      };

      scores.push(paymentHybrid.finalRiskScore);
      verdicts.push(paymentHybrid.verdict);
    }

    if (url) {
      const signals: string[] = [];

      try {
        const parsed = new URL(url);

        if (parsed.protocol !== "https:") signals.push("Non-HTTPS URL");
        if (parsed.hostname.includes("xn--")) signals.push("Punycode domain");
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
          signals.push("IP address used as hostname");
        }
        if (parsed.username || parsed.password) {
          signals.push("Credentials embedded in URL");
        }
        if (/bit\.ly|tinyurl\.com|t\.co|cutt\.ly/i.test(parsed.hostname)) {
          signals.push("URL shortener detected");
        }
        if (/login|verify|account|bank|kyc|password/i.test(
          parsed.hostname + parsed.pathname + parsed.search
        )) {
          signals.push("Sensitive wording in URL");
        }
      } catch {
        signals.push("Invalid URL format");
      }

      const assessment = assessRisk(signals, 20);
      checks.url = assessment;
      scores.push(assessment.riskScore);
      verdicts.push(assessment.verdict);
    }

    if (upiId) {
      const signals: string[] = [];
      const valid = /^[a-z0-9._-]{2,256}@[a-z0-9.-]{2,64}$/i.test(upiId);

      if (!valid) signals.push("Invalid UPI ID format");
      if (/refund|lottery|prize|reward|cashback|claim/i.test(upiId)) {
        signals.push("Suspicious UPI keyword");
      }
      if ((upiId.split("@")[0] ?? "").length < 4) {
        signals.push("Very short UPI username");
      }
      if (/unknown|temporary|unverified/i.test(upiId)) {
        signals.push("Unverified-looking identifier");
      }

      const assessment = assessRisk(signals, 25);
      checks.upi = assessment;
      scores.push(assessment.riskScore);
      verdicts.push(assessment.verdict);
    }

    if (phone) {
      let normalized = phone.replace(/[\s-()]/g, "");
      if (normalized.startsWith("+91")) normalized = normalized.slice(3);
      else if (normalized.startsWith("91") && normalized.length === 12) {
        normalized = normalized.slice(2);
      }

      const signals: string[] = [];
      if (!/^[6-9]\d{9}$/.test(normalized)) {
        signals.push("Invalid Indian mobile number format");
      }
      if (/^(\d)\1{9}$/.test(normalized)) {
        signals.push("Repeated-digit number pattern");
      }

      const assessment = assessRisk(signals, 30);
      checks.phone = assessment;
      scores.push(assessment.riskScore);
      verdicts.push(assessment.verdict);
    }

    // Cross-category risk correlation
const highestScore = scores.length
  ? Math.max(...scores)
  : 0;

// Count categories with meaningful risk indicators
const suspiciousCategories = scores.filter(
  score => score >= 30
).length;

// Apply a limited corroboration bonus
const correlationBonus = Math.min(
  20,
  Math.max(0, suspiciousCategories - 1) * 10
);

// Calculate combined risk
const overallScore = Math.min(
  100,
  highestScore + correlationBonus
);

// Determine final verdict
const overallVerdict =
  overallScore >= 80 ? "Critical Risk" :
  overallScore >= 60 ? "High Risk" :
  overallScore >= 30 ? "Medium Risk" :
  "Low Risk";

    return result({
      tool: "before_you_pay",
      checksPerformed: Object.keys(checks),
      overallRiskScore: overallScore,
      overallVerdict,
      individualChecks: checks,
      recommendation:
        overallScore >= 60
          ? "Pause the transaction. Do not transfer money until independently verified."
          : "Verify the recipient and payment details before proceeding.",
      disclaimer:
        "Preliminary multi-signal risk assessment with optional AI analysis. A low score does not guarantee safety.",
    });
  }
);

// TOOL 6: Golden Hour Help
server.registerTool(
  "golden_hour_help",
  {
    title: "Golden Hour Emergency Help",
    description: "Provides immediate steps after suspected financial fraud.",
    inputSchema: {
      amountLost: z.string().optional(),
      paymentMethod: z.string().optional(),
    },
  },
  async ({ amountLost, paymentMethod }) => {
    return result({
      tool: "golden_hour_help",
      amountLost: amountLost ?? "Not provided",
      paymentMethod: paymentMethod ?? "Not provided",
      emergencySteps: [
        "Immediately contact your bank using its official app or verified phone number.",
        "Request the bank to report and investigate the fraudulent transaction.",
        "Call India's cybercrime helpline 1930 as soon as possible.",
        "Submit a complaint at https://cybercrime.gov.in.",
        "Preserve transaction IDs, screenshots, phone numbers, messages and other evidence.",
        "Change compromised passwords and secure affected accounts.",
        "Keep complaint and bank reference numbers for follow-up.",
      ],
      safetyWarnings: [
        "Never share OTP, UPI PIN, CVV or passwords.",
        "Do not pay anyone claiming they can recover your money for a fee.",
        "Do not delete messages or transaction evidence.",
      ],
      disclaimer:
        "This is general emergency guidance, not a guarantee of fund recovery.",
    });
  }
);

// TOOL 7: Generate Bank Complaint
server.registerTool(
  "generate_bank_complaint",
  {
    title: "Generate Bank Complaint",
    description: "Creates a bank complaint draft. It does not send the complaint.",
    inputSchema: {
      bankName: z.string().min(1),
      amountLost: z.string().min(1),
      transactionId: z.string().min(1),
      incidentDate: z.string().min(1),
      incidentDescription: z.string().min(1),
    },
  },
  async ({
    bankName,
    amountLost,
    transactionId,
    incidentDate,
    incidentDescription,
  }) => {
    const draft = `
To,
The Customer Support / Fraud Department,
${bankName}

Subject: Urgent Complaint Regarding Suspected Fraudulent Transaction

Dear Sir/Madam,

I wish to report a suspected fraudulent transaction associated with my bank account.

Amount involved: ${amountLost}
Transaction ID: ${transactionId}
Incident date: ${incidentDate}

Incident description:
${incidentDescription}

I request you to investigate this transaction urgently, secure my account if necessary, and take appropriate steps to attempt to hold, trace or recover the funds wherever possible.

Please register my complaint and provide an acknowledgment or reference number.

I can provide relevant transaction records and supporting evidence through your official secure channel.

Thank you.

Regards,
[Your Name]
[Registered Contact Details]
`;

    return result({
      tool: "generate_bank_complaint",
      subject: "Urgent Complaint Regarding Suspected Fraudulent Transaction",
      complaintDraft: draft.trim(),
      status: "Draft generated - not sent",
      safetyNote:
        "Do not include OTP, UPI PIN, CVV, password or full card number.",
    });
  }
);

// TOOL 8: Save or update complaint
server.registerTool(
  "track_complaint",
  {
    title: "Save or Update Complaint",
    description: "Persists user-reported complaint details and status history.",
    inputSchema: {
      acknowledgmentNumber: z.string().trim().min(1).max(100),
      complaintDate: z.string().min(1),
      amountLost: z.string().min(1),
      currentStatus: z.enum([
        "Submitted",
        "Under Review",
        "Investigation",
        "Resolved",
        "Rejected",
      ]),
      notes: z.string().max(2000).optional(),
    },
  },
  async ({
    acknowledgmentNumber,
    complaintDate,
    amountLost,
    currentStatus,
    notes,
  }) => {
    const record = saveComplaint(
      acknowledgmentNumber,
      complaintDate,
      amountLost,
      currentStatus,
      notes
    );

    return result({
      tool: "track_complaint",
      acknowledgmentNumber,
      currentStatus,
      saved: true,
      ...record,
      nextAction: "Check the official portal for updates and record any confirmed status changes.",
      limitation: "Locally stored, user-reported status. Not live government tracking.",
    });
  }
);

// Retrieve a saved complaint
server.registerTool(
  "get_complaint",
  {
    title: "Retrieve Saved Complaint",
    description: "Retrieves a locally stored complaint and its status history.",
    inputSchema: {
      acknowledgmentNumber: z.string().trim().min(1).max(100),
    },
  },
  async ({ acknowledgmentNumber }) => {
    const record = getComplaint(acknowledgmentNumber);

    return result({
      tool: "get_complaint",
      found: record.complaint !== null,
      ...record,
      limitation: "Local records only. Status is not independently verified.",
    });
  }
);


/* ==========================================
   SAMARTHAN TELEGRAM NOTIFICATION SERVICE
========================================== */

const recentTelegramAlerts = new Map<string, number>();

async function sendTelegramAlert(
  riskScore: number,
  verdict: string,
  indicators: string[],
  _senderLabel?: string,
  messageForDeduplication?: string,
  aiDetails?: {
    ruleScore?: number | null;
    geminiScore?: number | null;
    jevScore?: number | null;
    consensusStatus?: string;
  }
): Promise<{
  status: string;
  messageId?: number;
  reason?: string;
}> {

  if (process.env.TELEGRAM_ALERTS_ENABLED !== "true") {
    return { status: "disabled" };
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return {
      status: "not_configured",
      reason: "Telegram configuration missing",
    };
  }

  const alertKey = createHash("sha256")
    .update(
      `${verdict}:${messageForDeduplication?.trim().toLowerCase() ?? indicators.join(",")}`
    )
    .digest("hex");

  const now = Date.now();
  const duplicateWindow = 10 * 60 * 1000;

  // Remove expired duplicate records
  for (const [key, timestamp] of recentTelegramAlerts) {
    if (now - timestamp > duplicateWindow) {
      recentTelegramAlerts.delete(key);
    }
  }

  if (recentTelegramAlerts.has(alertKey)) {
    return { status: "duplicate_suppressed" };
  }

  // Limit memory usage
  if (recentTelegramAlerts.size >= 500) {
    const oldestKey = recentTelegramAlerts.keys().next().value;
    if (oldestKey) recentTelegramAlerts.delete(oldestKey);
  }

  recentTelegramAlerts.set(alertKey, now);

  const alertMessage = [
    "ðŸ›¡ï¸ SAMARTHAN FAMILY GUARD",
    "",
    "ðŸš¨ Suspicious activity detected",
    "",
    `Risk level: ${verdict}`,
    `Risk score: ${riskScore}/100`,
    "",
    "ðŸ§  HYBRID THREAT INTELLIGENCE",
    "",
    `Rule Engine: ${aiDetails?.ruleScore ?? "N/A"}/100`,
    `Gemini AI: ${aiDetails?.geminiScore ?? "N/A"}/100`,
    `Simple Jev: ${aiDetails?.jevScore ?? "N/A"}/100`,
    `Consensus: ${aiDetails?.consensusStatus ?? "Unavailable"}`,
    "",
    "RULE-BASED INDICATORS:",
    indicators.length
      ? indicators.join(", ")
      : "No configured keyword matches",
    "",
    "AI ASSESSMENT:",
    aiDetails?.consensusStatus === "AGREEMENT"
      ? "Both AI engines produced sufficiently similar risk scores."
      : "Independent manual verification recommended.",
    "",
    "RECOMMENDED ACTIONS:",
    "â€¢ Do not click suspicious links.",
    "â€¢ Never share OTP, UPI PIN or passwords.",
    "â€¢ Do not transfer money without verification.",
    "â€¢ Verify the sender independently.",
    "",
    "This is an automated risk assessment, not proof of fraud.",
  ].join("\n");

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: alertMessage,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );

    const data = await response.json() as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };

    if (!response.ok || !data.ok) {
      recentTelegramAlerts.delete(alertKey);

      return {
        status: "failed",
        reason: data.description || "Telegram delivery failed",
      };
    }

 return {
  status: "sent",
  ...(typeof data.result?.message_id === "number"
    ? { messageId: data.result.message_id }
    : {}),
};
  } catch {
    recentTelegramAlerts.delete(alertKey);

    return {
      status: "failed",
      reason: "Telegram request failed or timed out",
    };
  }
}


/* ==========================================
   TOOL 9: SAMARTHAN FAMILY GUARD
========================================== */

server.registerTool(
  "family_guard_review",
  {
    title: "Samarthan Family Guard",
    description:
      "Reviews forwarded messages and sends eligible high-risk Telegram alerts.",

    inputSchema: {
      forwardedMessage: z.string().min(1).max(10000),
      senderLabel: z.string().max(100).optional(),
      trustedContactName: z.string().max(100).optional(),
    },
  },

  async ({
    forwardedMessage,
    senderLabel,
    trustedContactName,
  }) => {

    // STEP 1: Security validation
    const secured = secureInput(forwardedMessage);

    if (!secured.success) {
      return result({
        tool: "family_guard_review",
        error: secured.error,
        allowedForLLM: false,
        notificationStatus: "not_sent",
      });
    }

    // STEP 2: Detect suspicious indicators
    const detected = detectMessageSignals(
      secured.sanitizedText
    );

    // STEP 3: Rule-based assessment
    const ruleAssessment = assessRisk(detected, 15);

    // STEP 4: Hybrid AI assessment
    const familyHybrid = await hybridAssessment(
      secured.sanitizedText,
      ruleAssessment.riskScore
    );

    // STEP 5: Final risk assessment
    const assessment = {
      ...ruleAssessment,
      riskScore: familyHybrid.finalRiskScore,
      verdict: familyHybrid.verdict,
    };

    // STEP 6: Notification draft
    const notificationDraft = `
SAMARTHAN FAMILY GUARD ALERT

Message sender: ${senderLabel ?? "Not specified"}

Risk verdict: ${assessment.verdict}

Risk score: ${assessment.riskScore}/100

Detected indicators:
${detected.length
  ? detected.join(", ")
  : "No configured indicators detected"}

Please independently verify this message before clicking links, sharing information or making payments.
`;

    // STEP 7: Determine notification eligibility
    const alertEligible = assessment.riskScore >= 60;

    let telegramNotification: {
      status: string;
      messageId?: number;
      reason?: string;
    } = {
      status: "not_eligible",
    };

    // STEP 8: Send Telegram alert
    if (alertEligible) {
      telegramNotification = await sendTelegramAlert(
        assessment.riskScore,
        assessment.verdict,
        detected,
        senderLabel,
        secured.sanitizedText,
        familyHybrid
      );
    }

    // STEP 9: Return complete assessment
    return result({
      tool: "family_guard_review",
      product: "Samarthan",

      trustedContact:
        trustedContactName ?? "Not specified",

      ...assessment,

      security: secured.security,
      allowedForLLM: secured.allowedForLLM,

      hybridAssessment: familyHybrid,

      alertEligible,

      notificationDraft: notificationDraft.trim(),

      notificationStatus: telegramNotification.status,

      telegramNotification,

      disclaimer:
        "Hybrid risk assessment with rule-based fallback. Risk scores are heuristic and do not independently prove fraud.",
    });
  }
);

// END OF SAMARTHAN FAMILY GUARD

// TOOL 10: Security Audit
server.registerTool(
  "scamshield_security_audit",
  {
    title: "Samarthan Security Audit",
    description:
      "Reports implemented security capabilities and known limitations.",
    inputSchema: {},
  },
  async () => {
    const availableTools = [
      "analyze_message",
      "check_url",
      "check_upi",
      "check_phone",
      "before_you_pay",
      "golden_hour_help",
      "generate_bank_complaint",
      "track_complaint",
      "get_complaint",
      "family_guard_review",
      "scamshield_security_audit",
      "open_upi_payment_demo",
    ];

    const capabilities = [
      "Three-engine threat intelligence",
      "Gemini and Simple Jev dual-AI assessment",
      "AI consensus and rule-based fallback",
      "Advanced URL normalization",
      "Brand impersonation and typosquatting detection",
      "Hybrid UPI identifier analysis",
      "Context-aware phone risk analysis",
      "QR-based UPI risk assessment",
      "Combined before-you-pay assessment",
      "Simulated payment restriction",
      "Golden Hour emergency assistance",
      "Bank complaint draft generation",
      "SQLite complaint persistence",
      "Complaint retrieval by acknowledgment number",
      "Timestamped complaint status history",
      "Consecutive duplicate history prevention",
      "Family Guard message review",
      "Automatic Telegram alerts for configured recipient",
      "Telegram risk threshold and duplicate suppression",
      "Three-engine assessment in Telegram alerts",
      "Manual WhatsApp and SMS alert sharing",
      "Installable mobile Progressive Web App",
      "Mobile threat intelligence dashboard",
      "Visual simulated payment lockdown",
      "Native MCP payment demonstration",
    ];

    const safetyChecks = [
      "Zod-based input validation",
      "Sensitive data redaction for protected inputs",
      "Heuristic prompt injection detection",
      "Security-based LLM eligibility checks",
      "Rule-based fallback during AI disagreement",
      "AI disagreement threshold of 15 points",
      "AI assessment cannot reduce the rule-based risk score",
      "Independent verification recommended",
      "Complaint drafts are not automatically submitted",
      "Telegram alerts require explicit server configuration",
      "Telegram alerts use a minimum risk threshold of 60",
      "Telegram duplicate suppression within 10 minutes",
      "WhatsApp and SMS alerts require manual sharing",
      "No automatic payments or money transfers",
      "No OTP, UPI PIN, CVV or password requested",
    ];

    const limitations = [
      "WhatsApp and SMS delivery remain manual",
      "Telegram uses a fixed configured recipient",
      "Multi-user trusted-contact registration not implemented",
      "Telegram deduplication resets after server restart",
      "Public AI demo endpoints should receive synthetic data only",
      "Independent cloud deployment not yet completed",
      "Production authentication not implemented",
      "Local SQLite records are not encrypted",
      "Complaint status is user-reported",
      "No live government complaint tracking",
      "No live bank or UPI ownership verification",
      "No live URL or phone reputation database",
      "Brand impersonation rules cover selected brands",
      "AI providers may be unavailable or inaccurate",
      "Risk scores are heuristic, not calibrated probabilities",
      "Payment restriction applies only to the simulated interface",
      "No independent penetration testing or security certification",
    ];

    return result({
      product: "Samarthan",
      feature: "Security Audit",
      version: "3.1.0",
      auditStatus: "Prototype capability report",
      auditType: "SELF_REPORTED_CAPABILITIES",
      timestamp: new Date().toISOString(),
      totalTools: availableTools.length,
      availableTools,
      testing: {
        registeredTools: 12,
        verifiedToolInvocations: 12,
        functionalInvocationFailures: 0,
        securityRegressionChecksPassed: 5,
        verificationType: "Development prototype testing",
        pendingVerification: [
          "Compact warning button behavior",
          "Audible warning and vibration on mobile",
          "Android share-target registration",
          "Share receiver end-to-end testing",
          "Payment restriction bypass regression",
          "Complete mobile end-to-end testing",
          "Native MCP interactive rendering",
          "Telegram duplicate suppression regression",
          "Database restart persistence regression",
          "AI provider outage regression",
          "Independent security testing",
        ],
      },
      capabilities,
      frontendProtection: {
        criticalThreatInterceptor: "Implemented; popup triggering verified",
        compactWarning: "Implemented",
        userDecision: "Stop or dismiss warning",
        paymentOverride: false,
        audibleWarning: "Implemented; device testing pending",
        vibration: "Supported on compatible devices",
        centralizedThreatDashboard: true,
        pwaShareReceiver: "Implemented; verification pending",
        androidShareRegistration: "Pending",
        externalAppInterception: false,
      },
      verificationNotice:
        "Testing results are recorded development snapshots, not live security certification.",
      safetyChecks,
      limitations,
      architecture: {
        protocol: "Model Context Protocol",
        backend: "Node.js and TypeScript",
        api: "Express REST bridge",
        frontend: "React Progressive Web App",
        notifications: "Telegram Bot API",
        manualSharing: ["WhatsApp", "SMS"],
        database: "SQLite",
        intelligence: [
          "Rule Engine",
          "Gemini AI",
          "Simple Jev",
        ],
      },
      recommendation:
        "Complete production authentication, per-user alert permissions, secure storage, cloud deployment and independent security testing.",
      disclaimer:
        "This capability report is not an independent security audit and does not guarantee fraud detection accuracy.",
    });
  }
);

// MCP Apps: simulated UPI payment screen that calls check_upi via the host
registerUpiPaymentDemo(server);

// Start MCP server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error("ScamShield MCP server failed:", error);
  process.exit(1);
});


//npm.cmd exec tsc -- --noEmit

















