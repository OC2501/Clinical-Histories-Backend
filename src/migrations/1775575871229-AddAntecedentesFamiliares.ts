import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAntecedentesFamiliares1775575871229 implements MigrationInterface {
  name = 'AddAntecedentesFamiliares1775575871229';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "clinical_histories" ADD "antecedentes_familiares" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "clinical_histories" DROP COLUMN "antecedentes_familiares"`,
    );
  }
}
