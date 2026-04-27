import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAlertsSystem1777310539044 implements MigrationInterface {
    name = 'AddAlertsSystem1777310539044'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "alert_reads" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "alert_id" uuid NOT NULL, "user_id" uuid NOT NULL, "read_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cb5384b83ca4ea223abf60ee56d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."alerts_type_enum" AS ENUM('INFO', 'WARNING', 'DANGER', 'SUCCESS')`);
        await queryRunner.query(`CREATE TABLE "alerts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "is_active" boolean NOT NULL DEFAULT true, "title" character varying NOT NULL, "message" text NOT NULL, "type" "public"."alerts_type_enum" NOT NULL DEFAULT 'INFO', "expires_at" TIMESTAMP, CONSTRAINT "PK_60f895662df096bfcdfab7f4b96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "alert_reads" ADD CONSTRAINT "FK_ff86bacc53e51cb8e96a5112f59" FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "alert_reads" ADD CONSTRAINT "FK_97f7c922255d985f5b6a2d62cb9" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "alert_reads" DROP CONSTRAINT "FK_97f7c922255d985f5b6a2d62cb9"`);
        await queryRunner.query(`ALTER TABLE "alert_reads" DROP CONSTRAINT "FK_ff86bacc53e51cb8e96a5112f59"`);
        await queryRunner.query(`DROP TABLE "alerts"`);
        await queryRunner.query(`DROP TYPE "public"."alerts_type_enum"`);
        await queryRunner.query(`DROP TABLE "alert_reads"`);
    }

}
