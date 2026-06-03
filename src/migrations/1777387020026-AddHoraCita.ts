import { MigrationInterface, QueryRunner } from "typeorm";

export class AddHoraCita1777387020026 implements MigrationInterface {
    name = 'AddHoraCita1777387020026'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ADD "hora_cita" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" DROP COLUMN "hora_cita"`);
    }

}
