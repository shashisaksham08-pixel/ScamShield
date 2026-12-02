# Model Context Protocol Tools

Samarthan exposes twelve MCP tools.

| Tool | Responsibility |
|---|---|
| analyze_message | Detect suspicious message indicators |
| check_url | Assess URL structure and phishing indicators |
| check_upi | Evaluate suspicious UPI identifiers |
| check_phone | Assess phone format and contextual risk |
| before_you_pay | Combine pre-payment risk indicators |
| golden_hour_help | Provide immediate fraud-response guidance |
| generate_bank_complaint | Generate a bank complaint draft |
| track_complaint | Store and update complaint information |
| get_complaint | Retrieve complaint details and history |
| family_guard_review | Assess suspicious family communications |
| scamshield_security_audit | Report prototype security capabilities |
| open_upi_payment_demo | Launch the native MCP payment demo |

## Native MCP Application

The UPI payment demonstration includes an MCP UI resource
and an interactive interface for supported MCP hosts.

Tool invocation has been verified. Native interactive
rendering requires additional host-specific testing.

## Safety Boundaries

Complaint drafts are not automatically submitted.
Risk scores are advisory, not proof of criminal activity.
UPI and phone assessments do not verify real-world ownership.

[MCP Server](../mcp-server/src/index.ts)

[Native MCP App](../mcp-server/app/)

[Documentation index](README.md)