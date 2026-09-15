import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNurseAndCreatedByToConsultas1788600000000 implements MigrationInterface {
    name = 'AddNurseAndCreatedByToConsultas1788600000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultas" ADD COLUMN IF NOT EXISTS "nurse_id" uuid`);
        await queryRunner.query(`ALTER TABLE "consultas" ADD COLUMN IF NOT EXISTS "created_by_id" uuid`);
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_consultas_nurse'
                ) THEN
                    ALTER TABLE "consultas" 
                    ADD CONSTRAINT "FK_consultas_nurse" 
                    FOREIGN KEY ("nurse_id") REFERENCES "users"("id") 
                    ON DELETE SET NULL ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_consultas_created_by'
                ) THEN
                    ALTER TABLE "consultas" 
                    ADD CONSTRAINT "FK_consultas_created_by" 
                    FOREIGN KEY ("created_by_id") REFERENCES "users"("id") 
                    ON DELETE SET NULL ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);

        // Backfill de consultas previas realizadas por enfermería sin doctor asignado
        await queryRunner.query(`
            UPDATE "consultas" 
            SET "nurse_id" = 'b1c5eebd-a6ab-4e04-9c46-f11f6b3484cc',
                "created_by_id" = 'b1c5eebd-a6ab-4e04-9c46-f11f6b3484cc'
            WHERE "doctor_id" IS NULL;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT IF EXISTS "FK_consultas_created_by"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP CONSTRAINT IF EXISTS "FK_consultas_nurse"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP COLUMN IF EXISTS "created_by_id"`);
        await queryRunner.query(`ALTER TABLE "consultas" DROP COLUMN IF EXISTS "nurse_id"`);
    }
}
