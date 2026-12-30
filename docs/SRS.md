# Industrial Sentinel - Software Requirements Specification (SRS)

## 1. Project Overview
AI-Powered Industrial Intelligence, Cybersecurity & Infrastructure Operations Platform.

**Goal:** Monitor and manage asset health, predictive maintenance, cybersecurity, IT infrastructure, and operational incidents of Oil & Gas or industrial facilities from a unified platform.

**Scope Limitation:** This is a simulated industrial environment. It does not connect to real Aramco systems, SCADA, or production networks.

## 2. User Roles
- Super Admin
- Organization Admin
- Facility Manager
- SOC Analyst
- IT/System Engineer
- Maintenance Engineer
- Data/AI Engineer
- Viewer/Auditor

## 3. Pages (42 total)
- Authentication (4)
- Executive Dashboard (2)
- Asset Management (5)
- AI Intelligence (6)
- Cybersecurity/SOC (8)
- IT Infrastructure (5)
- Incident & Maintenance (3)
- Notifications & Reports (2)
- Administration (7)

## 4. Technology Stack
- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: NestJS, TypeScript, Prisma, PostgreSQL/TimescaleDB
- Cache/Queue: Redis
- AI: Python, FastAPI, XGBoost, scikit-learn
- Monitoring: Prometheus, Grafana, Node Exporter
- Deployment: Docker, Docker Compose, Nginx
- CI/CD: GitHub Actions
- Testing: Jest, Pytest, Playwright

## 5. AI/ML Models
- Predictive Maintenance: XGBoost (RUL prediction)
- Anomaly Detection: Isolation Forest
- Intrusion Detection: XGBoost (TON_IoT dataset)

## 6. Security
- MFA/TOTP
- RBAC
- Zero Trust risk engine
- Audit hash-chain
- Rate limiting
- XSS sanitization

## 7. Completion Criteria
All 12 criteria met.