import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFamilyNucleusToPatients1788213611616 implements MigrationInterface {
    name = 'AddFamilyNucleusToPatients1788213611616'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_patient"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_doctor"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_organization"`);
        await queryRunner.query(`CREATE TYPE "public"."patients_patient_type_enum" AS ENUM('TITULAR', 'BENEFICIARIO')`);
        await queryRunner.query(`ALTER TABLE "patients" ADD "patient_type" "public"."patients_patient_type_enum" NOT NULL DEFAULT 'TITULAR'`);
        await queryRunner.query(`CREATE TYPE "public"."patients_relationship_enum" AS ENUM('CONYUGE', 'HIJO', 'PADRE', 'MADRE', 'OTRO')`);
        await queryRunner.query(`ALTER TABLE "patients" ADD "relationship" "public"."patients_relationship_enum"`);
        await queryRunner.query(`ALTER TABLE "patients" ADD "titular_id" uuid`);
        await queryRunner.query(`ALTER TABLE "patients" ADD CONSTRAINT "FK_c70ac63672542b40c949a693670" FOREIGN KEY ("titular_id") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_ee3af2dbd55e1cf48a9ace4863f" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_90551a9fff3df8d6c211cf1ed8d" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_60cab627a520e51e7b2c81daae6" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_60cab627a520e51e7b2c81daae6"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_90551a9fff3df8d6c211cf1ed8d"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_ee3af2dbd55e1cf48a9ace4863f"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP CONSTRAINT "FK_c70ac63672542b40c949a693670"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "titular_id"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "relationship"`);
        await queryRunner.query(`DROP TYPE "public"."patients_relationship_enum"`);
        await queryRunner.query(`ALTER TABLE "patients" DROP COLUMN "patient_type"`);
        await queryRunner.query(`DROP TYPE "public"."patients_patient_type_enum"`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_consultas_organization" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_consultas_doctor" FOREIGN KEY ("doctor_id") REFERENCES "doctors"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD CONSTRAINT "FK_consultas_patient" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
