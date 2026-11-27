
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

## 🗄️ Database Schema (ERD)

```mermaid
erDiagram
    USER {
        int id PK
        string name
        string email
        string phone
        string address
        string password
        decimal walletBalance
        enum role
    }

    CHILD {
        int id PK
        int userId FK
        string name
        date birthDate
        float height
        json stylePrefs
    }

    SUBSCRIPTION_PLAN {
        int id PK
        string name
        decimal monthlyPrice
        int itemsCount
    }

    SUBSCRIPTION {
        int id PK
        int userId FK
        int childId FK
        int planId FK
        enum status
        date startDate
        date endDate
    }

    CLOTHING_BOX {
        int id PK
        int subscriptionId FK
        datetime shippedAt
        datetime returnedAt
        enum status
    }

    SIZE_EXCHANGE {
        int id PK
        int subscriptionId FK
        int oldBoxId FK
        int newBoxId FK
        string reason
        enum status
    }

    BOX_ITEM {
        int id PK
        int boxId FK
        int clothingItemId FK
    }

    CLOTHING_ITEM {
        int id PK
        string name
        string category
        string size
        string condition
        decimal salePrice
        decimal rentPrice
        enum status
        int sourceTradeInId FK
    }

    CLEANING_RECORD {
        int id PK
        int clothingItemId FK
        string method
        datetime cleanedAt
        enum status
    }

    RENTAL {
        int id PK
        int userId FK
        int clothingItemId FK
        date startDate
        date endDate
        decimal price
        enum status
    }

    PURCHASE {
        int id PK
        int userId FK
        int clothingItemId FK
        decimal price
        enum status
    }

    TRADE_IN {
        int id PK
        int userId FK
        string description
        decimal creditValue
        enum status
    }

    PAYMENT {
        int id PK
        int userId FK
        decimal amount
        enum type
        string refType
        int refId
        datetime paidAt
    }

    WALLET_TRANSACTION {
        int id PK
        int userId FK
        decimal amount
        enum type
        string refType
        int refId
        datetime transactedAt
    }

    USER ||--o{ CHILD : "has"
    USER ||--o{ SUBSCRIPTION : "owns"
    USER ||--o{ RENTAL : "rents"
    USER ||--o{ PURCHASE : "buys"
    USER ||--o{ TRADE_IN : "sells"
    USER ||--o{ PAYMENT : "pays"
    USER ||--o{ WALLET_TRANSACTION : "records"

    CHILD ||--o{ SUBSCRIPTION : "for"
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION : "defines"

    SUBSCRIPTION ||--o{ CLOTHING_BOX : "generates"
    SUBSCRIPTION ||--o{ SIZE_EXCHANGE : "requests"

    CLOTHING_BOX ||--o{ BOX_ITEM : "contains"
    CLOTHING_ITEM ||--o{ BOX_ITEM : "included_in"

    TRADE_IN ||--o{ CLOTHING_ITEM : "becomes"
    CLOTHING_ITEM ||--o{ CLEANING_RECORD : "sanitized"
    CLOTHING_ITEM ||--o{ RENTAL : "rented_in"
    CLOTHING_ITEM ||--o{ PURCHASE : "sold_in"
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

