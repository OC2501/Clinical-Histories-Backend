import { MigrationInterface, QueryRunner } from "typeorm";

export class AddClinicalHistoryDocuments1788400000000 implements MigrationInterface {
    name = 'AddClinicalHistoryDocuments1788400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_histories" ADD "documents" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_histories" DROP COLUMN "documents"`);
    }
}
