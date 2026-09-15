import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailToPatients1788213611617 implements MigrationInterface {
    name = 'AddEmailToPatients1788213611617';

    public async up(queryRunner: QueryRunner): Promise<void> {
        const columnExists = await queryRunner.query(
            `SELECT column_name FROM information_schema.columns WHERE table_name='patients' AND column_name='email'`
        );
        if (columnExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "patients" ADD "email" character varying`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "email"`);
    }
}
