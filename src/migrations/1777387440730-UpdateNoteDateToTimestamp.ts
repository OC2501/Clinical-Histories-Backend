import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateNoteDateToTimestamp1777387440730 implements MigrationInterface {
    name = 'UpdateNoteDateToTimestamp1777387440730'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ALTER COLUMN "fecha" TYPE TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ALTER COLUMN "proxima_cita" TYPE TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ALTER COLUMN "proxima_cita" TYPE date`);
        await queryRunner.query(`ALTER TABLE "clinical_history_notes" ALTER COLUMN "fecha" TYPE date`);
    }

}
