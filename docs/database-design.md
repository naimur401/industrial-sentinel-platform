# Database Design

## Database
- PostgreSQL 16 with TimescaleDB extension
- ORM: Prisma
- Schema: `apps/api/prisma/schema.prisma`

## Core Tables
| Table | Purpose |
|---|---|
| `organizations` | Multi-tenant organization data |
| `users` | User accounts with MFA |
| `roles` | RBAC roles |
| `permissions` | Resource-action permissions |
| `facilities` | Facilities per organization |
| `assets` | Industrial assets |
| `sensors` | Sensor definitions |
| `sensor_readings` | Time-series sensor data |
| `servers` | IT infrastructure servers |
| `server_metrics` | Time-series server metrics |
| `ml_models` | ML model registry |
| `model_evaluations` | Model evaluation results |
| `predictions` | AI predictions |
| `anomalies` | Detected anomalies |
| `NetworkEvent` | Raw network events |
| `threat_events` | Security threats |
| `devices` | Device trust registry |
| `access_policies` | Zero Trust policies |
| `access_decisions` | Access decision history |
| `incidents` | Operational incidents |
| `maintenance_orders` | Maintenance work orders |
| `notifications` | In-app notifications |
| `audit_logs` | Hash-chain audit log |
| `system_settings` | System configuration |

## Key Relationships
- Organization → Users, Roles, Facilities, ThreatEvents
- Facility → Assets, Servers, Incidents
- Asset → Sensors → SensorReadings
- NetworkEvent → ThreatEvent (1:many)