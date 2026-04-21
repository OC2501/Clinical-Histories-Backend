import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuditModule1776380000000 implements MigrationInterface {
  name = 'AddAuditModule1776380000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Agregar columna allow_admin_audit a organizations (solo si no existe)
    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'organizations' AND column_name = 'allow_admin_audit'
                ) THEN
                    ALTER TABLE "organizations" ADD "allow_admin_audit" boolean NOT NULL DEFAULT false;
                END IF;
            END $$;
        `);

    // 2. Crear tabla auditorias si no existe
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "auditorias" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "is_active" boolean NOT NULL DEFAULT true,
                "accion" character varying(100) NOT NULL,
                "entidad" character varying(100) NOT NULL,
                "entidad_id" character varying,
                "descripcion" text NOT NULL,
                "ip" character varying(50),
                "user_id" uuid,
                "organization_id" uuid,
                CONSTRAINT "PK_auditorias" PRIMARY KEY ("id")
            )
        `);

    // 3. FK a users
    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_auditorias_user'
                ) THEN
                    ALTER TABLE "auditorias" ADD CONSTRAINT "FK_auditorias_user"
                    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);

    // 4. FK a organizations
    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_auditorias_organization'
                ) THEN
                    ALTER TABLE "auditorias" ADD CONSTRAINT "FK_auditorias_organization"
                    FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT IF EXISTS "FK_auditorias_organization"`,
    );
    await queryRunner.query(
      `ALTER TABLE "auditorias" DROP CONSTRAINT IF EXISTS "FK_auditorias_user"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "auditorias"`);
    await queryRunner.query(
      `ALTER TABLE "organizations" DROP COLUMN IF EXISTS "allow_admin_audit"`,
    );
  }
}
