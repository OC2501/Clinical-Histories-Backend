import { MigrationInterface, QueryRunner } from 'typeorm';
import * as bcrypt from 'bcrypt';

export class AddUsernameAndSeedUsers1786744821475 implements MigrationInterface {
  name = 'AddUsernameAndSeedUsers1786744821475';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add username column if it doesn't exist
    const columnExists = await queryRunner.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name='users' AND column_name='username'`
    );

    if (columnExists.length === 0) {
      await queryRunner.query(`ALTER TABLE "users" ADD "username" character varying(255)`);
      await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_username" UNIQUE ("username")`);
    }

    // 2. Hash passwords
    const superadminPassword = await bcrypt.hash('SuperAdmin123!', 10);
    const adminPassword = await bcrypt.hash('Admin123!', 10);

    // 3. Seed Superadmin
    const superadminExists = await queryRunner.query(
      `SELECT id FROM "users" WHERE "email" = 'superadmin@gmail.com' OR "username" = 'superadmin' LIMIT 1`
    );

    if (superadminExists.length === 0) {
      await queryRunner.query(
        `INSERT INTO "users" ("email", "password", "name", "system_role", "username") VALUES ($1, $2, $3, 'SUPERADMIN', $4)`,
        ['superadmin@gmail.com', superadminPassword, 'Super Administrador', 'superadmin']
      );
    } else {
      await queryRunner.query(
        `UPDATE "users" SET "username" = 'superadmin', "password" = $1, "system_role" = 'SUPERADMIN' WHERE "id" = $2`,
        [superadminPassword, superadminExists[0].id]
      );
    }

    // 4. Seed Admin
    const adminExists = await queryRunner.query(
      `SELECT id FROM "users" WHERE "email" = 'admin@gmail.com' OR "username" = 'admin' LIMIT 1`
    );

    if (adminExists.length === 0) {
      const orgId = 'd3b07384-d113-4ec5-a587-3d16fa1f2115'; // Clínica Hidroven ID
      await queryRunner.query(
        `INSERT INTO "users" ("email", "password", "name", "system_role", "organization_role", "organization_id", "username") VALUES ($1, $2, $3, 'USER', 'ADMIN', $4, $5)`,
        ['admin@gmail.com', adminPassword, 'Administrador Hidroven', orgId, 'admin']
      );
    } else {
      await queryRunner.query(
        `UPDATE "users" SET "username" = 'admin', "password" = $1, "organization_role" = 'ADMIN' WHERE "id" = $2`,
        [adminPassword, adminExists[0].id]
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert changes if needed
    await queryRunner.query(`DELETE FROM "users" WHERE "username" IN ('superadmin', 'admin')`);
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_username"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "username"`);
  }
}
