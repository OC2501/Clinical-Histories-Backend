import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migracion41771786037054 implements MigrationInterface {
  name = 'Migracion41771786037054';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" ADD "user_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" ADD CONSTRAINT "FK_70d0d3bab3af1c289db5361e946" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" DROP CONSTRAINT "FK_70d0d3bab3af1c289db5361e946"`,
    );
    await queryRunner.query(
      `ALTER TABLE "consulting_rooms" DROP COLUMN "user_id"`,
    );
  }
}
