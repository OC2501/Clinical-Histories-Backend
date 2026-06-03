import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCamposennotadeevolcion1777383139613 implements MigrationInterface {
    name = 'AddCamposennotadeevolcion1777383139613'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ADD "objetivo" text`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ADD "diagnostico" text`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ADD "tratamiento_actual" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" DROP COLUMN "tratamiento_actual"`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" DROP COLUMN "diagnostico"`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" DROP COLUMN "objetivo"`);
    }

}
