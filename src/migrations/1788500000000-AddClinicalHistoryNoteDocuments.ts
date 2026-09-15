import { MigrationInterface, QueryRunner } from "typeorm";

export class AddClinicalHistoryNoteDocuments1788500000000 implements MigrationInterface {
    name = 'AddClinicalHistoryNoteDocuments1788500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ADD "documents" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" DROP COLUMN "documents"`);
    }
}
