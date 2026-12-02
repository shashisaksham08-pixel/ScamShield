<div align="center">

<img src="./frontend/public/icon-192.png" width="110" alt="Samarthan Logo"/>

# SAMARTHAN

### Your Digital Guardian

**Think Before You Pay. Act Before It's Too Late.**

An MCP-powered, hybrid AI platform for intelligent financial fraud prevention, real-time threat warnings and post-fraud recovery.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-Protocol-8B5CF6?style=for-the-badge)

![Gemini](https://img.shields.io/badge/Gemini-AI-4285F4?style=for-the-badge&logo=google)
![Simple Jev](https://img.shields.io/badge/Simple_Jev-Classifier-FF6B35?style=for-the-badge)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite)
![Telegram](https://img.shields.io/badge/Telegram-Alerts-26A5E4?style=for-the-badge&logo=telegram)
![PWA](https://img.shields.io/badge/PWA-Mobile_Ready-5A0FC8?style=for-the-badge)

**wHACKiest 2026 | Track 1: Make MCP Matter**

[Problem](#the-problem) |
[Solution](#our-solution) |
[Features](#core-features) |
[Architecture](#system-architecture) |
[MCP Tools](#mcp-tool-registry) |
[Demo](#demo) |
[Quick Start](#quick-start)

---

| MCP Tools | Detection Engines | Tool Invocations Verified | Security Checks Passed |
|:---:|:---:|:---:|:---:|
| **12** | **3** | **12/12** | **5/5** |

*Development prototype testing results, not production security certification.*

</div>

---

## The Problem

Imagine receiving a message claiming that your bank account will be blocked unless you complete your KYC immediately.

Would you recognize the scam?

Would your parents?

And if you had already transferred money, would you know what to do during the next critical hour?

Financial scams exploit urgency, fear, impersonation and a lack of accessible security guidance.

Most users need more than a warning. They need to understand:

- Why an activity is suspicious.
- Whether they should proceed with a payment.
- How to protect their family.
- What to do immediately after losing money.

Samarthan brings these capabilities into one intelligent platform.

## Our Solution

Samarthan, powered by the ScamShield MCP server, combines deterministic fraud detection with contextual AI analysis.

Instead of relying entirely on a single AI model, it uses three complementary detection engines and evaluates agreement between the AI providers.

### Prevent. Protect. Respond.

| Prevent | Protect | Respond |
|---|---|---|
| Message analysis | Critical scam warnings | Golden Hour assistance |
| UPI verification checks | Family Guard | Bank complaint drafts |
| URL forensics | Telegram notifications | Complaint tracking |
| Phone intelligence | Payment restrictions | Incident history |
| QR inspection | Sound and vibration | Emergency resources |

## Demo

[![Watch Demo](https://img.shields.io/badge/Watch-Original_Project_Demo-red?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/QYnCnlIhPIM)

[![Source Code](https://img.shields.io/badge/Explore-MCP_Server-blue?style=for-the-badge&logo=github)](./mcp-server)

[![Frontend](https://img.shields.io/badge/Explore-Mobile_Interface-16A34A?style=for-the-badge&logo=react)](./frontend)

The original submission video demonstrates an earlier prototype. The current repository includes the expanded mobile interface and hybrid intelligence system.

---

## Core Features

### 01. Hybrid Threat Intelligence

Three complementary detection engines:

- **Rule Engine:** Weighted fraud indicators, suspicious patterns and deterministic checks.
- **Gemini:** Contextual scam analysis, social engineering detection and explanations.
- **Simple Jev:** Independent classification of scam category and severity.

The engines contribute to a structured risk assessment rather than an unverified binary scam verdict.

### 02. Critical Threat Interceptor

When a critical assessment is detected, Samarthan interrupts the application with a compact warning:

> Likely Scam Detected!
>
> This activity is highly likely to be a scam.
> Do you still want to continue?

Users can choose:

- No, stay safe.
- Yes, continue.

The interceptor supports audible warning tones and vibration on compatible devices.

Dismissing the warning does not override existing simulated payment restrictions.

### 03. Secure Pay

A simulated payment environment that evaluates suspicious payment requests before confirmation.

- UPI identifier analysis.
- Contextual message analysis.
- Risk-based restrictions.
- Payment lockdown visualization.
- Independent verification recommendations.

No real financial transaction is performed.

### 04. QR Interceptor

Inspect UPI payment QR codes using camera scanning or image uploads.

The recipient identifier is extracted and evaluated using the existing MCP-powered UPI analysis tool.

Elevated risk or incomplete verification produces a payment restriction warning.

### 05. URL Forensics

Detect suspicious URL characteristics, including:

- Brand impersonation patterns.
- Punycode domains.
- Embedded credentials.
- Defanged URLs.
- Suspicious login and verification paths.
- IP-based URLs.
- URL shortening services.

The system evaluates indicators rather than claiming live domain reputation verification.

### 06. Caller Intelligence

Analyze phone number formats, suspicious number patterns and optional conversation context.

Contextual AI analysis helps identify social engineering patterns such as digital arrest and impersonation.

### 07. Family Guard

Designed to help users protect vulnerable family members.

- Analyze forwarded suspicious messages.
- Generate protective warning drafts.
- Automatically notify a configured Telegram recipient when the risk threshold is reached.
- Suppress duplicate notifications within a short time window.
- Support manually reviewed WhatsApp and SMS sharing.

The current implementation uses a configured demonstration recipient rather than a multi-user contact management system.

### 08. Golden Hour Mode

Immediate assistance after suspected financial fraud:

1. Contact the bank through official channels.
2. Call the National Cybercrime Helpline: 1930.
3. Report the incident through cybercrime.gov.in.
4. Preserve transaction evidence.
5. Secure compromised accounts.

Samarthan also generates structured bank complaint drafts for manual review.

### 09. Persistent Complaint Tracking

SQLite-backed complaint management supports:

- Complaint creation.
- Acknowledgment number lookup.
- Status updates.
- Timestamped status history.
- Duplicate update suppression.

Complaint records are maintained locally. Status information is not automatically retrieved from government systems.

### 10. Mobile-First Experience

The React Progressive Web App includes:

- Branded startup interface.
- Animated threat radar.
- Centralized risk dashboard.
- Three-engine assessment visualization.
- Mobile navigation.
- Installable application manifest.
- Critical threat warning dialogs.
- Shared text and URL receiving support.

Android share-menu registration is pending verification.

---

## System Architecture

```mermaid
flowchart TD
    U[Mobile or Desktop User] --> PWA[Samarthan React PWA]
    PWA --> API[Express REST API Bridge]
    HOST[MCP Compatible Host] <--> MCP[ScamShield MCP Server]
    API <--> MCP

    MCP --> SEC[Input Validation and Security Layer]
    SEC --> RULE[Weighted Rule Engine]
    SEC --> GEM[Gemini AI]
    SEC --> JEV[Simple Jev Classifier]

    RULE --> FUSION[Hybrid Risk Assessment]
    GEM --> FUSION
    JEV --> FUSION

    FUSION --> CONSENSUS[Consensus and Fallback Logic]
    CONSENSUS --> RESULT[Structured Risk Response]
    RESULT --> MCP

    MCP <--> DB[(SQLite Complaint Database)]
    MCP --> TG[Telegram Bot API]
    MCP --> REC[Emergency Guidance and Complaint Drafts]

    PWA --> ALERT[Critical Threat Interceptor]
    PWA --> PAY[Simulated Secure Pay]
    PWA --> QR[QR Interceptor]
```

### Why MCP?

MCP is the reusable tool layer of Samarthan, not merely a chat integration.

The fraud detection capabilities are exposed as structured tools that can be invoked by compatible AI hosts or accessed through our Express API bridge.

This separates:

- User interface.
- Tool invocation.
- Fraud detection logic.
- AI provider integration.
- Persistent complaint management.

The same MCP tools power multiple application workflows.

## Hybrid Risk Assessment

```mermaid
flowchart LR
    A[Untrusted Input] --> B[Validation and Redaction]
    B --> C[Prompt Injection Checks]
    C --> D[Rule Score]
    C --> E[Gemini Score]
    C --> F[Jev Score]
    E --> G{AI Agreement}
    F --> G
    G -->|Agreement| H[Weighted Risk Fusion]
    G -->|Disagreement or Unavailable| I[Rule-Based Fallback]
    D --> H
    D --> I
    H --> J[Final Assessment]
    I --> J
    J --> K[Warning and Recommendations]
```

### Risk Classification

| Score | Classification | User Guidance |
|---|---|---|
| 0-29 | Low | Remain cautious |
| 30-59 | Medium | Verify independently |
| 60-79 | High | Avoid proceeding without verification |
| 80-100 | Critical | Strong protective warning |

The AI consensus mechanism evaluates the difference between Gemini and Simple Jev risk scores.

When sufficient agreement is unavailable, the system can fall back to deterministic assessment and recommend manual verification.

The critical interceptor triggers automatically for valid final scores of 90 or above, with additional evidence-based triggers in the 80-89 range. Prompt injection is handled through a separate security warning.

Risk scores are heuristic assessments, not calibrated probabilities of fraud.

---

## MCP Tool Registry

### Prevention

| Tool | Responsibility |
|---|---|
| `analyze_message` | Detect suspicious messages and social engineering |
| `check_url` | Analyze suspicious URL indicators |
| `check_upi` | Evaluate UPI identifier format and risk patterns |
| `check_phone` | Analyze phone patterns and optional context |
| `before_you_pay` | Combine payment-related risk assessments |

### Response and Recovery

| Tool | Responsibility |
|---|---|
| `golden_hour_help` | Generate immediate fraud response guidance |
| `generate_bank_complaint` | Generate bank complaint drafts |
| `track_complaint` | Create or update local complaint records |
| `get_complaint` | Retrieve saved complaints and history |

### Protection and Interactive Tools

| Tool | Responsibility |
|---|---|
| `family_guard_review` | Evaluate family threats and trigger eligible notifications |
| `scamshield_security_audit` | Report prototype capabilities and verification status |
| `open_upi_payment_demo` | Launch the native MCP payment demonstration |

## Native MCP App

Samarthan also includes an interactive UPI payment demonstration built using MCP Apps.

**Resource URI:**

`ui://scamshield/upi-payment-demo.html`

The payment demo is designed to render inside a compatible MCP host and invoke `check_upi` through the host connection.

- No real money moves.
- No payment gateway is contacted.
- No OTP, PIN or password is requested.
- UPI format validity is not treated as ownership verification.

The launcher tool invocation has been verified. Native interactive rendering still requires end-to-end verification.

---

## Safety by Design

A fraud prevention platform should never become another security risk.

| Security Mechanism | Purpose |
|---|---|
| Zod validation | Validate tool inputs |
| Sensitive data redaction | Reduce exposure of recognized sensitive values |
| Prompt injection detection | Identify malicious instructions in untrusted input |
| AI consensus | Reduce dependence on a single model |
| Conservative fallback | Handle disagreement and provider failures |
| Payment restrictions | Prevent unsafe simulated payment confirmation |
| Critical threat interception | Interrupt high-risk in-app activities |
| Telegram deduplication | Reduce repeated alerts |
| Environment variables | Keep credentials outside application source |

### Explicit Safety Boundaries

- No automatic financial transactions.
- No automatic bank or government complaint submission.
- No requests for banking credentials.
- No claim of guaranteed fraud detection.
- No control over external banking or messaging applications.

Telegram alerts are an explicitly configured external notification capability.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Animations | Motion |
| Icons | Lucide React |
| Build System | Vite |
| Mobile Experience | Progressive Web App |
| Backend | Node.js, Express |
| Tool Protocol | Model Context Protocol SDK |
| Validation | Zod |
| Contextual AI | Google Gemini |
| Classification | Simple Jev |
| Database | SQLite |
| Notifications | Telegram Bot API |
| Audio Alerts | Web Audio API |
| QR Scanning | HTML5 QR Code |
| Version Control | Git and GitHub |
| Automation | GitHub Actions |

## Project Structure

```text
ScamShield/
|
|-- frontend/
|   |-- public/
|   |   |-- icon-192.png
|   |   |-- icon-512.png
|   |   `-- samarthan-logo.png
|   |-- src/
|   |   |-- components/
|   |   |   |-- CriticalThreatModal.tsx
|   |   |   |-- EmergencyCenter.tsx
|   |   |   |-- FamilyGuard.tsx
|   |   |   |-- PaymentModal.tsx
|   |   |   |-- PaymentLockdown.tsx
|   |   |   |-- QRScanner.tsx
|   |   |   |-- SecurityAudit.tsx
|   |   |   |-- ThreatChecker.tsx
|   |   |   |-- ThreatRadar.tsx
|   |   |   `-- UpiChecker.tsx
|   |   |-- services/
|   |   |   `-- api.ts
|   |   `-- App.tsx
|   `-- vite.config.ts
|
|-- api-server/
|
|-- mcp-server/
|   |-- app/
|   |-- src/
|   |   |-- apps/
|   |   |-- database/
|   |   |-- engines/
|   |   |   |-- ai/
|   |   |   |-- fraud/
|   |   |   `-- intelligence/
|   |   |-- jev-engine.ts
|   |   `-- index.ts
|   `-- .env.example
|
|-- brownie-readme-agent/
|-- .github/workflows/
|-- README.generated.md
`-- README.md
```

---

## Brownie Challenge

### AI-Powered Repository Intelligence

The repository also includes a GitHub Actions-powered README intelligence agent.

The agent analyzes repository commit metadata and generates:

- AI-assisted commit classification.
- Contributor statistics.
- Module-level development summaries.
- Generated project documentation.

The generated report is maintained separately from the primary README.

[View Generated Report](./README.generated.md)

[Explore Repository Intelligence Agent](./brownie-readme-agent)

---

## Quick Start

### Prerequisites

- Node.js 26 recommended for the tested development environment.
- npm.
- Git.
- Configured AI provider credentials where required.

### 1. Clone the Repository

```bash
git clone https://github.com/shashisaksham08-pixel/ScamShield.git
cd ScamShield
```

### 2. Install Dependencies

```bash
cd mcp-server
npm install
cd ../api-server
npm install
cd ../frontend
npm install
cd ..
```

### 3. Configure Environment

Use `mcp-server/.env.example` as the starting point for local environment configuration.

Configure the required AI provider settings and optional Telegram notification credentials.

Never commit actual credentials or local complaint databases.

Use synthetic inputs when accessing public AI demonstration endpoints.

### 4. Start the API Server

Open a separate terminal:

```bash
cd api-server
npm run dev
```

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run build
npm run preview -- --host 127.0.0.1 --port 5173
```

Open:

http://localhost:5173

The current frontend uses a local API bridge on port 3001.

### 6. Test the MCP Server Independently

```bash
cd mcp-server
npx tsc --noEmit
```

Windows PowerShell:

```powershell
npx.cmd -y @modelcontextprotocol/inspector node_modules/.bin/tsx.cmd src/index.ts
```

Connect through MCP Inspector and explore the available tools.

### 7. Build and Test the Native MCP App

```bash
cd mcp-server
npm run build:app
npm run check:app
npm run test:app
```

Windows users can substitute `npm.cmd` and `npx.cmd` when PowerShell execution policies prevent normal commands.

---

## Testing and Verification

| Verification | Status |
|---|---|
| Registered MCP tools | 12 |
| Tool invocations verified | 12/12 |
| Preliminary security regression checks | 5/5 passed |
| TypeScript compilation | Passed |
| Production frontend build | Passed |
| Gemini and Jev integration | Verified with sample inputs |
| Telegram delivery | Verified |
| SQLite complaint creation and retrieval | Verified |
| Critical popup triggering | Verified |
| Local mobile PWA access | Verified |
| Native MCP interactive rendering | Pending |
| Android share-menu registration | Pending |
| Audible warning on mobile | Pending |
| Complete mobile regression | Pending |
| Database restart persistence regression | Pending |
| Telegram deduplication regression | Pending |
| AI provider outage regression | Pending |
| Independent security evaluation | Pending |

These results describe development prototype testing and are not a guarantee of real-world detection accuracy.

### Example Test Scenarios

| Scenario | Expected Behavior |
|---|---|
| Digital arrest message | Elevated risk and protective guidance |
| Suspicious UPI identifier | Risk indicators and independent verification advice |
| Brand impersonation URL | Suspicious domain indicators |
| Legitimate message | No unnecessary critical warning |
| Prompt injection attempt | Security warning and restricted AI processing |
| Critical payment request | Simulated payment restriction |
| Reported financial loss | Golden Hour emergency checklist |

Exact scores can vary between assessments and AI provider responses.

---

## Roadmap

- [x] MCP-powered fraud detection.
- [x] Hybrid AI intelligence.
- [x] Cross-model consensus.
- [x] Mobile-first interface.
- [x] QR and UPI analysis.
- [x] Critical threat interception.
- [x] Telegram Family Guard integration.
- [x] SQLite complaint management.
- [ ] Complete mobile regression testing.
- [ ] HTTPS cloud deployment.
- [ ] Verified Android share-target registration.
- [ ] Authentication and per-user authorization.
- [ ] Encrypted and access-controlled storage.
- [ ] Verified fraud intelligence sources.
- [ ] Independent accuracy and security evaluation.

## Current Limitations

Samarthan is a hackathon prototype, not a certified financial security product.

- No live bank account or UPI ownership verification.
- No live phone reputation database.
- No direct government complaint status integration.
- No real financial transactions.
- No interception of external applications.
- Telegram notifications use a configured demonstration recipient.
- Public AI demonstration endpoints require synthetic data.
- GET-based share receiving can temporarily expose shared content in URLs.
- Production authentication and secure multi-user storage remain pending.
- Risk scores require further calibration and evaluation.
- A low risk score does not guarantee safety.

## Emergency Resources

For suspected financial cyber fraud in India:

**National Cybercrime Helpline: 1930**

**Official Reporting Portal:** [cybercrime.gov.in](https://cybercrime.gov.in)

Contact your bank immediately using its official contact details.

## Disclaimer

Samarthan provides preliminary fraud risk assessments and protective guidance. It does not guarantee fraud detection, financial safety or recovery of lost funds.

---

<div align="center">

<img src="./frontend/public/icon-192.png" width="65" alt="Samarthan"/>

## SAMARTHAN

**Prevent. Protect. Respond.**

Because digital security should be accessible to everyone.

**Built for wHACKiest 2026**

Track 1 - Make MCP Matter

</div>

## Engineering Documentation

[Explore the complete technical documentation](docs/README.md)
