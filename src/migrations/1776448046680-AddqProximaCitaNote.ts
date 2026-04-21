import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddqProximaCitaNote1776448046680 implements MigrationInterface {
  name = 'AddqProximaCitaNote1776448046680';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT "FK_auditorias_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT "FK_auditorias_organization"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" ADD "is_discharge" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."patients_status_enum" AS ENUM('ACTIVE', 'DISCHARGED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "patients" ADD "status" "public"."patients_status_enum" NOT NULL DEFAULT 'ACTIVE'`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" ADD CONSTRAINT "FK_21b7d36a2eed9a8d26ebb80f51e" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" ADD CONSTRAINT "FK_75b4bfb2ed7f1dbed2811fd26c7" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT "FK_75b4bfb2ed7f1dbed2811fd26c7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT "FK_21b7d36a2eed9a8d26ebb80f51e"`,
    );
    await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "status"`);
    await queryRunner.query(`DROP TYPE "public"."patients_status_enum"`);
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" DROP COLUMN "is_discharge"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" ADD CONSTRAINT "FK_auditorias_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" ADD CONSTRAINT "FK_auditorias_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }
}
