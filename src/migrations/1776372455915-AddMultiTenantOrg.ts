import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMultiTenantOrg1776372455915 implements MigrationInterface {
  name = 'AddMultiTenantOrg1776372455915';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."organizations_plan_type_enum" AS ENUM('INDEPENDENT', 'CLINIC')`,
    );
    await queryRunner.query(
      `CREATE TABLE "organizations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "is_active" boolean NOT NULL DEFAULT true, "name" character varying(255) NOT NULL, "type" character varying(150), "size" character varying(50), "plan_type" "public"."organizations_plan_type_enum" NOT NULL DEFAULT 'INDEPENDENT', CONSTRAINT "PK_6b031fcd0863e3f6b44230163f9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`);
    await queryRunner.query(
      `ALTER TABLE "specialty_templates" ADD "organization_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" ADD "organization_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD "organization_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "patients" ADD "organization_id" uuid`,
    );
    await queryRunner.query(`ALTER TABLE "doctors" ADD "organization_id" uuid`);
    await queryRunner.query(
      `CREATE TYPE "public"."users_system_role_enum" AS ENUM('SUPERADMIN', 'USER')`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "system_role" "public"."users_system_role_enum" NOT NULL DEFAULT 'USER'`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."users_organization_role_enum" AS ENUM('OWNER', 'MEDICAL_DIRECTOR', 'ADMIN', 'DOCTOR', 'SECRETARY')`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "organization_role" "public"."users_organization_role_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "users" ADD "organization_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "specialty_templates" ADD CONSTRAINT "FK_7ffff373ceb212ec561094cc2b8" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" ADD CONSTRAINT "FK_53d8f9b15b52f60db345f8fb6ea" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" ADD CONSTRAINT "FK_6766cb4aab4ff80c6c95e2d2fa9" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "patients" ADD CONSTRAINT "FK_231c2a4693ed4edb7ccf29d9111" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctors" ADD CONSTRAINT "FK_4406d3dd57abe21a48ffcc8a575" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "FK_21a659804ed7bf61eb91688dea7" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" DROP CONSTRAINT "FK_21a659804ed7bf61eb91688dea7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "doctors" DROP CONSTRAINT "FK_4406d3dd57abe21a48ffcc8a575"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patients" DROP CONSTRAINT "FK_231c2a4693ed4edb7ccf29d9111"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP CONSTRAINT "FK_6766cb4aab4ff80c6c95e2d2fa9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" DROP CONSTRAINT "FK_53d8f9b15b52f60db345f8fb6ea"`,
    );
    await queryRunner.query(
      `ALTER TABLE "specialty_templates" DROP CONSTRAINT "FK_7ffff373ceb212ec561094cc2b8"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "organization_role"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."users_organization_role_enum"`,
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "system_role"`);
    await queryRunner.query(`DROP TYPE "public"."users_system_role_enum"`);
    await queryRunner.query(
      `ALTER TABLE "doctors" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "patients" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "appointments" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "specialty_templates" DROP COLUMN "organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "role" character varying NOT NULL`,
    );
    await queryRunner.query(`DROP TABLE "organizations"`);
    await queryRunner.query(
      `DROP TYPE "public"."organizations_plan_type_enum"`,
    );
  }
}
