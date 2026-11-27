src/
│
├── main.ts
├── app.module.ts
│
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
│
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── dto/
│   ├── guards/
│   └── strategies/
│
├── users/
│   ├── users.module.ts
│   ├── users.controller.ts
│   ├── users.service.ts
│   └── dto/
│
├── children/
│   ├── children.module.ts
│   ├── children.controller.ts
│   ├── children.service.ts
│   └── dto/
│
├── catalog/
│   ├── catalog.module.ts
│   ├── catalog.controller.ts
│   ├── catalog.service.ts
│   └── dto/
│
├── inventory/
│   ├── inventory.module.ts
│   ├── inventory.controller.ts
│   ├── inventory.service.ts
│   └── dto/
│
├── subscriptions/
│   ├── subscriptions.module.ts
│   ├── subscriptions.controller.ts
│   ├── subscriptions.service.ts
│   └── dto/
│
├── boxes/
├── exchanges/
├── orders/
├── rentals/
├── trade-ins/
├── credits/
├── cleaning/
├── payments/
├── shipping/
└── admin/









# Ma Kبرت - Backend API

Backend system for a children's clothing subscription and rental platform, built with NestJS, Prisma, and PostgreSQL.

## Project Diagrams

### 1. Entity Relationship Diagram (ERD)

The ERD illustrates the database entities, attributes, and relationships.

![ERD Diagram](docs/erd.png)

[View Editable ERD](docs/erd.drawio)

---

### 2. Use Case Diagram

The Use Case diagram illustrates the main system functionalities and interactions between customers and administrators.

![Use Case Diagram](docs/use-case.png)

[View Editable Use Case](docs/use-case.drawio)

---

## Technology Stack

- NestJS
- TypeScript
- PostgreSQL
- Prisma ORM
- REST API
- JWT Authentication
