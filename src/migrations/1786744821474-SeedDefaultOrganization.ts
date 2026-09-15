import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDefaultOrganization1786744821474 implements MigrationInterface {
  name = 'SeedDefaultOrganization1786744821474';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Insert default organization if it doesn't exist
    const orgId = 'd3b07384-d113-4ec5-a587-3d16fa1f2115';
    const orgName = 'Clínica Hidroven';
    const orgType = 'Clínica General';
    const orgSize = '+50 médicos';
    const planType = 'CLINIC';

    const orgExists = await queryRunner.query(
      `SELECT id FROM "organizations" WHERE "name" = $1 OR "id" = $2 LIMIT 1`,
      [orgName, orgId]
    );

    if (orgExists.length === 0) {
      await queryRunner.query(
        `INSERT INTO "organizations" ("id", "name", "type", "size", "plan_type", "allow_admin_audit") VALUES ($1, $2, $3, $4, $5, true)`,
        [orgId, orgName, orgType, orgSize, planType]
      );
    } else {
      // Use existing org ID if already created
      const id = orgExists[0].id;
      // Update any orphaned records in clinical entities to point to this organization
      await this.linkOrphaned(queryRunner, id);
      return;
    }

    await this.linkOrphaned(queryRunner, orgId);
  }

  private async linkOrphaned(queryRunner: QueryRunner, orgId: string): Promise<void> {
    // Link users
    await queryRunner.query(
      `UPDATE "users" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
    // Link patients
    await queryRunner.query(
      `UPDATE "patients" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
    // Link doctors
    await queryRunner.query(
      `UPDATE "doctors" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
    // Link consulting rooms
    await queryRunner.query(
      `UPDATE "consulting_rooms" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
    // Link appointments
    await queryRunner.query(
      `UPDATE "appointments" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
    // Link specialty_templates
    await queryRunner.query(
      `UPDATE "specialty_templates" SET "organization_id" = $1 WHERE "organization_id" IS NULL`,
      [orgId]
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No-op
  }
}
