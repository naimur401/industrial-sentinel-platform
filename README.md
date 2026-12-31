\# ðŸ­ Industrial Sentinel



\*\*AI-Powered Industrial Intelligence, Cybersecurity \& Infrastructure Operations Platform\*\*



Portfolio / Enterprise Simulation â€” simulated industrial environment only.

No connection to real Aramco / SCADA / production network.



\---



\## ðŸ“‹ Overview



Industrial Sentinel is a unified platform for monitoring and managing:



\- \*\*Asset Health \& Predictive Maintenance\*\* â€” AI-powered RUL prediction

\- \*\*Cybersecurity\*\* â€” Intrusion detection, Zero Trust access control

\- \*\*IT Infrastructure\*\* â€” Linux server monitoring, log aggregation

\- \*\*Operational Incidents\*\* â€” Incident lifecycle, maintenance workflows

\- \*\*Enterprise Security\*\* â€” MFA, RBAC, audit hash-chain, rate limiting



\---



\## ðŸ› ï¸ Tech Stack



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



\## ðŸ¤– AI Models



| Model | Algorithm | Dataset | Metrics |

|---|---|---|---|

| \*\*Predictive Maintenance (RUL)\*\* | XGBoost Regressor | NASA C-MAPSS | MAE/RMSE |

| \*\*Anomaly Detection\*\* | Isolation Forest | Synthetic sensor streams | Precision/Recall/F1 |

| \*\*Intrusion Detection\*\* | XGBoost (10 classes) | TON\_IoT Network (211K rows) | Precision 0.95, Recall 0.98, F1 0.96, ROC-AUC 0.9998 |



\---



\## ðŸ” Security Features



\- âœ… MFA/TOTP (QR code setup + recovery codes)

\- âœ… RBAC (8 roles, resource-action permissions)

\- âœ… Zero Trust risk engine (risk score 0-100 â†’ Allow/Limited/MFA/Deny)

\- âœ… Audit hash-chain (tamper-evident)

\- âœ… Rate limiting (10/min on auth endpoints)

\- âœ… XSS sanitization

\- âœ… Organization-scoped data isolation (IDOR protection)

\- âœ… SQL injection protection (Prisma parameterized queries)



\---



\## ðŸš€ Quick Start



\### Prerequisites

\- Docker Desktop

\- Node.js 20+

\- PowerShell (Windows)



\### 1. Clone \& Configure

```powershell

git clone https://github.com/naimur401/industrial-sentinel-platform.git

cd industrial-sentinel-platform

Copy-Item .env.example .env


## ?? Screenshots

### OpenSearch Centralized Logs
![OpenSearch Discover](docs/screenshots/opensearch-discover.png)

