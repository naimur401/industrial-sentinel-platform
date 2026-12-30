\# 🏭 Industrial Sentinel



\*\*AI-Powered Industrial Intelligence, Cybersecurity \& Infrastructure Operations Platform\*\*



Portfolio / Enterprise Simulation — simulated industrial environment only.

No connection to real Aramco / SCADA / production network.



\---



\## 📋 Overview



Industrial Sentinel is a unified platform for monitoring and managing:



\- \*\*Asset Health \& Predictive Maintenance\*\* — AI-powered RUL prediction

\- \*\*Cybersecurity\*\* — Intrusion detection, Zero Trust access control

\- \*\*IT Infrastructure\*\* — Linux server monitoring, log aggregation

\- \*\*Operational Incidents\*\* — Incident lifecycle, maintenance workflows

\- \*\*Enterprise Security\*\* — MFA, RBAC, audit hash-chain, rate limiting



\---



\## 🛠️ Tech Stack



| Layer | Technology |

|---|---|

| Frontend | Next.js 16, React, TypeScript, Tailwind CSS |

| Backend | NestJS (modular monolith), Prisma |

| Database | PostgreSQL 16 + TimescaleDB |

| Cache/Queue | Redis 7 |

| AI Service | Python, FastAPI, scikit-learn, XGBoost |

| Monitoring | Prometheus, Grafana, Node Exporter |

| Deployment | Docker, Docker Compose, Nginx |

| CI/CD | GitHub Actions |

| Testing | Jest (unit), Pytest (AI), Playwright (E2E/Integration/Security) |



\---



\## 🤖 AI Models



| Model | Algorithm | Dataset | Metrics |

|---|---|---|---|

| \*\*Predictive Maintenance (RUL)\*\* | XGBoost Regressor | NASA C-MAPSS | MAE/RMSE |

| \*\*Anomaly Detection\*\* | Isolation Forest | Synthetic sensor streams | Precision/Recall/F1 |

| \*\*Intrusion Detection\*\* | XGBoost (10 classes) | TON\_IoT Network (211K rows) | Precision 0.95, Recall 0.98, F1 0.96, ROC-AUC 0.9998 |



\---



\## 🔐 Security Features



\- ✅ MFA/TOTP (QR code setup + recovery codes)

\- ✅ RBAC (8 roles, resource-action permissions)

\- ✅ Zero Trust risk engine (risk score 0-100 → Allow/Limited/MFA/Deny)

\- ✅ Audit hash-chain (tamper-evident)

\- ✅ Rate limiting (10/min on auth endpoints)

\- ✅ XSS sanitization

\- ✅ Organization-scoped data isolation (IDOR protection)

\- ✅ SQL injection protection (Prisma parameterized queries)



\---



\## 🚀 Quick Start



\### Prerequisites

\- Docker Desktop

\- Node.js 20+

\- PowerShell (Windows)



\### 1. Clone \& Configure

```powershell

git clone https://github.com/naimur401/industrial-sentinel-platform.git

cd industrial-sentinel-platform

Copy-Item .env.example .env

