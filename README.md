
## Project Structure

```text
src/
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
```






## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ CHILD : has
    USER ||--o{ SUBSCRIPTION : owns
    CHILD ||--o{ SUBSCRIPTION : receives
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION : uses
    SUBSCRIPTION ||--o{ CLOTHING_BOX : generates
    CLOTHING_BOX ||--o{ BOX_ITEM : contains
    CLOTHING_ITEM ||--o{ BOX_ITEM : included_in
    CHILD ||--o{ SIZE_EXCHANGE : requests
    CLOTHING_ITEM ||--o{ SIZE_EXCHANGE : old_item
    CLOTHING_ITEM ||--o{ SIZE_EXCHANGE : new_item
    USER ||--o{ PURCHASE : makes
    CLOTHING_ITEM ||--o{ PURCHASE : sold
    USER ||--o{ RENTAL : makes
    CLOTHING_ITEM ||--o{ RENTAL : rented
    USER ||--o{ TRADE_IN : submits
    USER ||--o{ CREDIT : owns
    CLOTHING_ITEM ||--o{ CLEANING_RECORD : receives
    USER ||--o{ PAYMENT : makes

    USER {
        int id PK
        string name
        string email
        string password
        string phone
    }

    CHILD {
        int id PK
        int userId FK
        string name
        date birthDate
        float height
        string size
    }

    SUBSCRIPTION_PLAN {
        int id PK
        string name
        decimal monthlyPrice
        int itemsPerBox
    }

    SUBSCRIPTION {
        int id PK
        int userId FK
        int childId FK
        int planId FK
        string status
        date startDate
        date endDate
    }

    CLOTHING_BOX {
        int id PK
        int subscriptionId FK
        string status
    }

    CLOTHING_ITEM {
        int id PK
        string name
        string category
        string size
        string condition
        string status
    }

    BOX_ITEM {
        int id PK
        int boxId FK
        int clothingItemId FK
    }

    SIZE_EXCHANGE {
        int id PK
        int childId FK
        int oldItemId FK
        int newItemId FK
        string status
    }

    PURCHASE {
        int id PK
        int userId FK
        int clothingItemId FK
        decimal price
        string status
    }

    RENTAL {
        int id PK
        int userId FK
        int clothingItemId FK
        date startDate
        date endDate
        string status
    }

    TRADE_IN {
        int id PK
        int userId FK
        decimal creditValue
        string status
    }

    CREDIT {
        int id PK
        int userId FK
        decimal amount
        string type
    }

    CLEANING_RECORD {
        int id PK
        int clothingItemId FK
        date cleaningDate
        string status
    }

    PAYMENT {
        int id PK
        int userId FK
        decimal amount
        string status
    }
```






## Use Case Diagram

```mermaid
flowchart LR
    Parent["Parent / Customer"]
    Admin["Admin / Staff"]

    subgraph System["Ma Kبرت System"]
        UC1(("Register / Login"))
        UC2(("Manage Children"))
        UC3(("Manage Subscription"))
        UC4(("Pay Subscription"))
        UC5(("Receive Clothing Box"))
        UC6(("Exchange Size"))
        UC7(("Purchase Clothing"))
        UC8(("Rent Occasion Clothing"))
        UC9(("Submit Used Clothing"))
        UC10(("Use Credit"))
        UC11(("Track Orders"))

        UC12(("Manage Users"))
        UC13(("Manage Inventory"))
        UC14(("Manage Subscriptions"))
        UC15(("Manage Clothing Boxes"))
        UC16(("Manage Exchanges"))
        UC17(("Manage Rentals"))
        UC18(("Inspect Used Clothing"))
        UC19(("Manage Cleaning"))
        UC20(("Manage Payments"))
    end

    Parent --> UC1
    Parent --> UC2
    Parent --> UC3
    Parent --> UC4
    Parent --> UC5
    Parent --> UC6
    Parent --> UC7
    Parent --> UC8
    Parent --> UC9
    Parent --> UC10
    Parent --> UC11

    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC18
    Admin --> UC19
    Admin --> UC20
```



# Ma Kبرت - Backend

## Project Overview
Description of the project.

## Technology Stack
NestJS, Prisma, PostgreSQL.

## System Architecture
[Architecture Diagram]

## Database Design
[ERD Diagram]

## Use Case Diagram
[Use Case Diagram]

## Project Structure
[Folder Structure]

## Installation
[Setup Instructions]






## System Architecture

```mermaid
flowchart TB
    Client["Flutter / Web Client"]

    subgraph API["NestJS Backend"]
        direction TB

        API_LAYER["API Layer"]
        AUTH["Authentication & Authorization"]

        subgraph MODULES["Business Modules"]
            direction LR
            USERS["Users & Children"]
            CATALOG["Catalog & Inventory"]
            SUBS["Subscriptions & Boxes"]
            SALES["Orders & Rentals"]
            TRADE["Trade-in & Credits"]
        end

        SERVICES["Business Logic Services"]
        PRISMA["Prisma ORM"]
    end

    DB[("PostgreSQL Database")]

    Client --> API_LAYER
    API_LAYER --> AUTH
    AUTH --> MODULES
    MODULES --> SERVICES
    SERVICES --> PRISMA
    PRISMA --> DB
```

