import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migracion21771768474804 implements MigrationInterface {
  name = 'Migracion21771768474804';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" DROP COLUMN "fecha"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" ADD "fecha" date NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" DROP COLUMN "fecha"`,
    );
    await queryRunner.query(
      `ALTER TABLE "clinical_history_notes" ADD "fecha" TIMESTAMP NOT NULL`,
    );
  }
}
