# Gemini Project Context: Clinical Histories (historias-clinicas)

This project is a NestJS-based backend application for managing clinical histories, appointments, doctors, and patients.

## Project Overview

- **Architecture:** Domain-driven NestJS architecture.
- **Main Technologies:**
  - **Framework:** [NestJS](https://nestjs.com/) (Express-based).
  - **Database:** PostgreSQL with [TypeORM](https://typeorm.io/).
  - **Authentication:** JWT (JSON Web Tokens) with Role-Based Access Control (RBAC).
  - **Validation:** class-validator and class-transformer.
  - **Documentation:** Swagger (OpenAPI).

## Domain Modules

- **Users:** Authentication and user profile management.
- **Doctor:** Doctor profiles and specialties.
- **Patient:** Patient registration and management.
- **Appointment:** Medical appointment scheduling.
- **Clinical History:** Main records for patient medical history.
- **Clinical History Note:** Detailed notes for clinical histories.
- **Schedule:** Doctor availability management.
- **Specialty:** Medical specialties.
- **Consulting Room:** Physical or virtual room management.
- **Configuration:** System-wide or user-specific settings.

## Technical Conventions

### Data Layer
- **Base Entity:** Most entities extend `BaseEntity` (`src/common/config/base.entity.ts`), which provides:
  - `id`: UUID primary key.
  - `createdAt`, `updatedAt`: Automatic timestamps.
  - `isActive`: Boolean for soft-deletion/status.
- **Naming Strategy:** Database columns use `snake_case` (managed by `SnakeNamingStrategy`).
- **Migrations:** Managed via TypeORM CLI. Entities should NOT use `synchronize: true` in production.

### API & Validation
- **Global Prefix:** All API routes are prefixed with `/api`.
- **Validation:** Strict `ValidationPipe` is enabled:
  - `whitelist: true`
  - `forbidNonWhitelisted: true`
  - `transform: true`
- **Error Handling:** Uses a custom `ManagerError` (`src/common/errors/manager.error.ts`) to standardize `HttpException` responses.
- **Documentation:** Swagger UI is available at `/docs` in development mode.

### Security
- **Auth Guard:** `AuthGuard` (`src/auth/guards/auth.guard.ts`) verifies JWT and attaches the user to the request.
- **Roles:** Defined in `UserRole` enum (`ADMIN`, `USER`, `DOCTOR`, `SECRETARY`).

## Building and Running

### Prerequisites
- Node.js & npm
- Docker (for PostgreSQL)

### Setup
1.  **Environment Variables:** Rename `.env.example` to `.env.development`.
2.  **Database:** Start the database container:
    ```bash
    docker compose up -d
    ```
3.  **Install Dependencies:**
    ```bash
    npm install
    ```

### Execution Commands
- **Development:** `npm run start:dev`
- **Production Build:** `npm run build`
- **Run Production:** `npm run start:prod`

### Database Migrations
- **Generate Migration:** `npm run m:gen:dev -- ./src/migrations/migration_name`
- **Run Migrations:** `npm run m:run:dev`

### Testing
- **Unit Tests:** `npm run test`
- **E2E Tests:** `npm run test:e2e`
- **Coverage:** `npm run test:cov`

## Development Guidelines
- Always extend `BaseEntity` for new entities.
- Use `class-validator` decorators in DTOs.
- Add `@Exclude()` to sensitive fields in entities (like passwords).
- Ensure new modules are imported in `AppModule`.
- Follow the existing folder structure: `src/[domain]/[dto|entities|guards|...]`.
