# System Architecture

## Overview
Industrial Sentinel is a microservices-based platform deployed via Docker Compose.

## Components
- Nginx (Port 8080) - Reverse Proxy
- Web (Port 3001) - Next.js Frontend
- API (Port 3000) - NestJS Backend
- AI (Port 8000) - FastAPI AI Service
- PostgreSQL/TimescaleDB (Port 5434)
- Redis (Port 6379)

## Observability Stack
- Prometheus (Port 9090)
- Grafana (Port 3002)
- Node Exporter (Port 9100)

## Data Flow
1. Simulated sensor data → API ingestion
2. API → PostgreSQL/TimescaleDB storage
3. API → AI service for prediction
4. AI service → prediction results → API
5. API → Frontend dashboard
6. Prometheus scrapes metrics
7. Grafana visualizes metrics

## Deployment
- Docker Compose (5 core + 4 observability services)
- Production: AWS EC2, S3
- CI/CD: GitHub Actions