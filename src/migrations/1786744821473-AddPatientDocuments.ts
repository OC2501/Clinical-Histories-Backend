import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPatientDocuments1786744821473 implements MigrationInterface {
    name = 'AddPatientDocuments1786744821473'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "patients" ADD "photo_url" character varying`);
        await queryRunner.query(`ALTER TABLE "patients" ADD "documents" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "documents"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "photo_url"`);
    }

}
