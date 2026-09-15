
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPerformanceIndexes1788300000000 implements MigrationInterface {
  name = 'AddPerformanceIndexes1788300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Índices para la tabla 'patients'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_org_active" ON "patients" ("organization_id", "is_active");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_titular_id" ON "patients" ("titular_id");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_created_by" ON "patients" ("created_by_id");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_doctor_id" ON "patients" ("doctor_id");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_identification" ON "patients" ("identification_number");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_names" ON "patients" ("first_name", "last_name");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_gerencia" ON "patients" ("gerencia");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_patients_patient_type" ON "patients" ("patient_type");`,
    );

    // 2. Índices para la tabla 'consultas'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_consultas_org_active_fecha" ON "consultas" ("organization_id", "is_active", "fecha" DESC);`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_consultas_patient_id" ON "consultas" ("patient_id");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_consultas_doctor_id" ON "consultas" ("doctor_id");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_consultas_reposo" ON "consultas" ("reposo_medico", "fecha_inicio_reposo", "fecha_fin_reposo");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_consultas_tipo_consulta" ON "consultas" ("tipo_consulta");`,
    );

    // 3. Índices para 'clinical_histories'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_clinical_histories_patient" ON "clinical_histories" ("patientId");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_clinical_histories_doctor" ON "clinical_histories" ("doctorId");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_clinical_histories_active" ON "clinical_histories" ("is_active");`,
    );

    // 4. Índices para 'clinical_history_notes'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_clinical_history_notes_history" ON "clinical_history_notes" ("clinicalHistoryId");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_clinical_history_notes_active" ON "clinical_history_notes" ("is_active");`,
    );

    // 5. Índices para 'appointments'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_appointments_org_patient_date" ON "appointments" ("organization_id", "patientId", "start_time");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_appointments_doctor_date" ON "appointments" ("doctorId", "start_time");`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_appointments_active" ON "appointments" ("is_active");`,
    );

    // 6. Índices para 'auditorias'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_auditorias_org_created" ON "auditorias" ("organization_id", "created_at" DESC);`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_auditorias_user_id" ON "auditorias" ("user_id");`,
    );

    // 7. Índices para 'users'
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_users_org_active" ON "users" ("organization_id", "is_active");`,
    );

    // 8. Intento de extensión pg_trgm para acelerar LIKE '%palabra%' si el hosting lo permite
    try {
      await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm";`);
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "idx_patients_first_name_trgm" ON "patients" USING gin ("first_name" gin_trgm_ops);`,
      );
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "idx_patients_last_name_trgm" ON "patients" USING gin ("last_name" gin_trgm_ops);`,
      );
      await queryRunner.query(
        `CREATE INDEX IF NOT EXISTS "idx_patients_ident_trgm" ON "patients" USING gin ("identification_number" gin_trgm_ops);`,
      );
    } catch (error) {
      console.warn('La extensión pg_trgm no está disponible en este servidor. Se continuará con los índices B-Tree estándar.', error?.message);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    try {
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_ident_trgm";`);
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_last_name_trgm";`);
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_first_name_trgm";`);
    } catch (_) { }

    await queryRunner.query(`DROP INDEX IF EXISTS "idx_users_org_active";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_auditorias_user_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_auditorias_org_created";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_appointments_active";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_appointments_doctor_date";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_appointments_org_patient_date";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_clinical_history_notes_active";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_clinical_history_notes_history";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_clinical_histories_active";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_clinical_histories_doctor";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_clinical_histories_patient";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_consultas_tipo_consulta";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_consultas_reposo";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_consultas_doctor_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_consultas_patient_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_consultas_org_active_fecha";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_patient_type";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_gerencia";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_names";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_identification";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_doctor_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_created_by";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_titular_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_patients_org_active";`);
  }
}
