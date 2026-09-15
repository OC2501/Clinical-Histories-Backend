import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFechaToSchedule1787953012690 implements MigrationInterface {
    name = 'AddFechaToSchedule1787953012690'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedules" ADD "fecha" date`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "schedules" DROP COLUMN "fecha"`);
    }

}
