import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateConsultasTable1787960000000 implements MigrationInterface {
  name = 'CreateConsultasTable1787960000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."consultas_tipo_consulta_enum" AS ENUM(
        'CHEQUEO_RUTINA',
        'CONTROL',
        'CURATIVA',
        'EMERGENCIA',
        'OCUPACIONAL',
        'OTRO'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "consultas" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_active" boolean NOT NULL DEFAULT true,
        "fecha" date NOT NULL,
        "hora" character varying(20),
        "tipo_consulta" "public"."consultas_tipo_consulta_enum" NOT NULL DEFAULT 'CHEQUEO_RUTINA',
        "motivo_consulta" text NOT NULL,
        "sintomas" text,
        "presion_arterial" character varying(20),
        "frecuencia_cardiaca" character varying(20),
        "frecuencia_respiratoria" character varying(20),
        "temperatura" character varying(20),
        "saturacion_oxigeno" character varying(20),
        "peso" character varying(20),
        "altura" character varying(20),
        "imc" character varying(20),
        "glucemia" character varying(30),
        "examen_fisico" text,
        "diagnostico" text,
        "diagnosticos_secundarios" text,
        "tratamiento" text,
        "examenes_solicitados" text,
        "reposo_medico" boolean NOT NULL DEFAULT false,
        "dias_reposo" integer,
        "fecha_inicio_reposo" date,
        "fecha_fin_reposo" date,
        "observaciones" text,
        "proximo_control" date,
        "patient_id" uuid,
        "doctor_id" uuid,
        "organization_id" uuid,
        CONSTRAINT "PK_consultas_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "consultas"
      ADD CONSTRAINT "FK_consultas_patient"
      FOREIGN KEY ("patient_id")
      REFERENCES "patients"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "consultas"
      ADD CONSTRAINT "FK_consultas_doctor"
      FOREIGN KEY ("doctor_id")
      REFERENCES "doctors"("id")
      ON DELETE SET NULL
      ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "consultas"
      ADD CONSTRAINT "FK_consultas_organization"
      FOREIGN KEY ("organization_id")
      REFERENCES "organizations"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_organization"`);
    await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_doctor"`);
    await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT "FK_consultas_patient"`);
    await queryRunner.query(`DROP TABLE "consultas"`);
    await queryRunner.query(`DROP TYPE "public"."consultas_tipo_consulta_enum"`);
  }
}
