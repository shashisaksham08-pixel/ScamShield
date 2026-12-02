# Security Architecture

## Implemented Mechanisms

- Zod input validation
- Sensitive-pattern redaction
- Prompt injection detection
- Structured tool inputs and outputs
- Risk-based simulated payment restrictions
- Cloud HTTP Basic authentication
- Tools API rate limiting
- Environment-based credential configuration
- Restricted cloud Telegram integration

## Threat Interceptor

High-risk assessments can trigger a centralized warning
dialog with recommendations to stop suspicious activity.

The warning does not grant permission to bypass the
simulated payment restrictions.

## Privacy

Observability logs use route information instead of
raw request bodies or URL query parameters.

The prototype should be demonstrated with synthetic data.

## Security Limitations

Redaction is pattern-based and cannot guarantee removal
of every sensitive value.

The security audit tool is a development capability report,
not an independent security certification.

Production deployment would require stronger authentication,
per-user authorization, comprehensive privacy controls,
persistent audit storage and independent security testing.

[Security Engines](../mcp-server/src/engines/security/)

[Documentation index](README.md)