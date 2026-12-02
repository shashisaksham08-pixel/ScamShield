# Database and Incident Management

## Technology

Samarthan uses SQLite through Node.js database capabilities.

## Complaint Records

Complaint records include an acknowledgement identifier,
incident date, reported amount, current status and notes.

## Status History

Changes to complaint information are recorded in a
separate history table to support incident tracking.

## Supported Operations

- Create complaint records
- Update complaint status
- Retrieve complaint information
- View complaint history

## Limitations

Complaint tracking is local and manually maintained.
It is not synchronized with official cybercrime portals.

The free cloud deployment uses ephemeral storage.
Database contents may be lost after redeployment.

[Database Implementation](../mcp-server/src/database/complaints.ts)

[Documentation index](README.md)