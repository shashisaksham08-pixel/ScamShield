# Frontend Engineering

## Technology Stack

- React
- TypeScript
- Vite
- CSS
- Progressive Web App configuration

## User Interface

The mobile-first interface provides a centralized dashboard
for scam prevention, threat assessment and incident response.

## Major Components

| Component | Responsibility |
|---|---|
| ThreatRadar | Threat intelligence visualization |
| ThreatChecker | URL and phone assessment |
| UpiChecker | UPI identifier assessment |
| QRScanner | QR payload extraction and assessment |
| PaymentModal | Simulated payment verification |
| PaymentLockdown | Visual restriction of risky demo payments |
| CriticalThreatModal | High-risk warning and user guidance |
| FamilyGuard | Family-oriented scam assessment |
| EmergencyCenter | Fraud response and complaint management |
| SecurityAudit | Security capability reporting |
| StartupScreen | Application introduction |

## Progressive Web App

The application includes installable PWA configuration,
application icons and a service worker.

A share receiver is implemented, but Android share-target
registration requires further verification.

## Important Limitations

Payment restrictions operate inside the demonstration
application. Samarthan does not freeze external banking apps,
intercept operating-system payments or access private messages.

[Frontend source](../frontend/src/)

[Documentation index](README.md)