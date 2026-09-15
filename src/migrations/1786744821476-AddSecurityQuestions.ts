import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSecurityQuestions1786744821476 implements MigrationInterface {
  name = 'AddSecurityQuestions1786744821476';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "security_question_1" character varying(255)`);
    await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_1" character varying(255)`);
    await queryRunner.query(`ALTER TABLE "users" ADD "security_question_2" character varying(255)`);
    await queryRunner.query(`ALTER TABLE "users" ADD "security_answer_2" character varying(255)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_2"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_2"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_question_1"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "security_answer_1"`);
  }
}
