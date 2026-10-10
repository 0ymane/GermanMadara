# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Job seekers looking for apprenticeships or employment. While currently optimized for a Fachinformatiker search in Berlin, the architecture must support flexible configuration for other users and different roles/locations in the future.

## Product Purpose
A local, autonomous desktop agent that scrapes job boards (Arbeitsagentur, Stepstone, ausbildung.de), filters and scores opportunities, and dispatches AI-generated cover letters via email. Success means landing interviews through high-volume, high-quality, and rapid application dispatch.

## Positioning
A desktop-native personal AI recruiter. It differentiates itself by aggressively targeting three metrics simultaneously:
1. Total automation (set-and-forget background operation)
2. Quality and control (intelligent scoring and AI letter review)
3. Speed and stealth (beating human applicants to fresh postings)

## Operating Context
Runs locally as an Electron desktop application on the user's machine. Operates continuously to poll for jobs, while providing a persistent, rich desktop interface for monitoring status, reviewing generated letters, and configuring search parameters.

## Capabilities and Constraints
- Must stick to the current stack: React frontend, Electron shell, Python 3.14+ backend, and SQLite (WAL mode).
- Backend and frontend operate across a strictly defined IPC/stdout contract.

## Brand Commitments
The visual language must explicitly mirror the "Steam UI" aesthetic (as provided in the reference image): a dark, immersive, premium gaming-client feel.
