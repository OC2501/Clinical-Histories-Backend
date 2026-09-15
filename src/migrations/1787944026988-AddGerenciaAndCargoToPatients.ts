import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGerenciaAndCargoToPatients1787944026988 implements MigrationInterface {
    name = 'AddGerenciaAndCargoToPatients1787944026988'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "patients" ADD "gerencia" character varying`);
        await queryRunner.query(`ALTER TABLE "patients" ADD "cargo" character varying`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_username"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "username"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "username" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username")`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_1"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_question_1" character varying`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_1"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_1" character varying`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_2"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_question_2" character varying`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_2"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_2" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_2"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_2" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_2"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_question_2" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_1"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_1" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_1"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "security_question_1" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "username"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "username" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_username" UNIQUE ("username")`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "cargo"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "gerencia"`);
    }

}
