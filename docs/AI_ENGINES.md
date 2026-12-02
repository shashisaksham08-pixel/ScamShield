# Hybrid Threat Intelligence

Samarthan combines deterministic fraud indicators with
AI-assisted contextual classification.

## Engine 1 - Rule-Based Intelligence

Weighted fraud signals provide deterministic risk assessment.

Examples include urgency, OTP requests, digital arrest,
suspicious payment requests and URL impersonation patterns.

## Engine 2 - Gemini

Gemini evaluates suspicious content using contextual
language understanding and structured assessment outputs.

## Engine 3 - Simple Jev

The Simple Jev classifier provides an additional
scam classification and severity assessment.

The prototype uses a hosted demonstration classifier.

## Consensus and Fallback

The hybrid engine compares available AI assessments.

When providers agree sufficiently, AI scores can contribute
to the final assessment alongside deterministic signals.

Provider failures or significant disagreement can trigger
manual-review recommendations and rule-based fallback.

## Limitations

- AI scores are not calibrated fraud probabilities.
- External AI providers may be unavailable.
- No live bank or government fraud database is connected.
- Hosted demonstration services should receive synthetic data.

## Implementation

- [Fraud Engines](../mcp-server/src/engines/fraud/)
- [AI Engines](../mcp-server/src/engines/ai/)
- [Jev Engine](../mcp-server/src/jev-engine.ts)

[Documentation index](README.md)