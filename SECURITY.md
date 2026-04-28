# Security Policy

## Reporting a Vulnerability

Please report vulnerabilities privately to: `security@rungo.app`.

Do not open public GitHub issues for exploitable security findings.

Include:
- affected component(s)
- reproduction steps
- impact assessment
- suggested mitigation if available

## Supported Versions

This repository currently supports the active default branch only.

## Security Baseline

RunGo uses:
- argon2 password hashing with server-side pepper
- refresh token hashing + rotation
- admin role guards
- environment validation and production safety checks

Operational guidance is in `docs/security.md`.

