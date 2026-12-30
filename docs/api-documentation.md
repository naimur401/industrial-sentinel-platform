# API Documentation

## Base URL
`http://localhost:3000`

## Swagger/OpenAPI
Interactive documentation: `http://localhost:3000/api/docs`

## Authentication
All protected endpoints require `Authorization: Bearer <access_token>` header.

## Endpoints

### Auth
- `POST /auth/login`
- `POST /auth/mfa/verify`
- `POST /auth/forgot-password`

### Users
- `GET /users`, `POST /users`, `PATCH /users/:id`

### Assets
- `GET /assets`, `POST /assets`, `GET /assets/:id`, `PATCH /assets/:id`

### AI
- `GET /ai/models`, `POST /ai/predict`, `GET /ai/predictions`

### Security
- `GET /security/threats`, `GET /security/stats`, `POST /security/network-events`

### Zero Trust
- `POST /zero-trust/evaluate`, `GET /zero-trust/decisions`

### Infrastructure
- `GET /infrastructure/servers`, `GET /infrastructure/network-health`, `GET /infrastructure/system-logs`

### Incidents
- `GET /incidents`, `POST /incidents`, `PATCH /incidents/:id`

### Settings
- `GET /organizations/current`, `PATCH /organizations/current`
- `GET /settings/system`, `PATCH /settings/system`

## AI Service (Port 8000)
- `GET /health` - Health check (3 models)
- `POST /predict/rul` - RUL prediction
- `POST /detect/anomaly` - Anomaly detection
- `POST /predict/intrusion` - Intrusion detection