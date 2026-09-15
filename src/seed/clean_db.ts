import { Client } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({
  path: path.resolve(__dirname, '../../.env.development'),
});

async function cleanDatabase() {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ ERROR CRÍTICO: No se permite ejecutar la limpieza de base de datos en entorno de PRODUCCIÓN.');
    process.exit(1);
  }

  if (process.env.ALLOW_DB_CLEAN !== 'true') {
    console.error('⚠️ ADVERTENCIA: Debes definir ALLOW_DB_CLEAN=true para ejecutar esta acción destructiva en desarrollo.');
    console.error('Ejemplo: ALLOW_DB_CLEAN=true npx ts-node src/seed/clean_db.ts');
    process.exit(1);
  }

  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.POSTGRES_USER || 'clinical_history_user',
    password: process.env.POSTGRES_PASSWORD || 'secret123456',
    database: process.env.POSTGRES_DB || 'clinical_history',
  });

  try {
    await client.connect();
    console.log('Connected to database successfully.');

    // Tablas transaccionales y de prueba a limpiar
    const tablesToClean = [
      'alert_reads',
      'alerts',
      'auditorias',
      'consultas',
      'clinical_history_notes',
      'clinical_histories',
      'appointments',
      'schedules',
      'patients',
    ];

    console.log('Truncating test data tables...');
    for (const table of tablesToClean) {
      await client.query(`TRUNCATE TABLE "${table}" CASCADE;`);
      console.log(`- Truncated table: ${table}`);
    }

    console.log('\nDatabase cleanup completed successfully!');
    console.log('Preserved tables: users, doctors, organizations, consulting_rooms, specialty_templates, configurations.');
  } catch (error) {
    console.error('Error cleaning database:', error);
  } finally {
    await client.end();
  }
}

cleanDatabase();
