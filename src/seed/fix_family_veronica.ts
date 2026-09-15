import * as xlsx from 'xlsx';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env.development') });

async function executeFix() {
  console.log('==================================================');
  console.log('PASO 1: ACTUALIZANDO ARCHIVO EXCEL');
  console.log('==================================================');

  const excelPath = 'c:/Users/oscar/historias-clinicas-hidroven/backend-historias-clinicas-hidroven/DATA DE TRABAJADOR Y FAMILIARES (10).xlsx';
  const wb = xlsx.readFile(excelPath);

  const ws = wb.Sheets['FAMILIARES DEL TRABAJADOR'];
  if (!ws) {
    throw new Error('No se encontró la hoja FAMILIARES DEL TRABAJADOR');
  }

  // 1. Corregir fila 2814: ROMERP DE MORA NALIF -> ROMERO DE MORA NALIF
  console.log('Fila 2814 antes:', ws['D2814']?.v);
  ws['D2814'] = { t: 's', v: 'ROMERO DE MORA NALIF' };
  console.log('Fila 2814 después:', ws['D2814']?.v);

  // 2. Corregir fila 2286: Madre de Veronica Mora (29641110)
  // Establecer fecha de nacimiento (24243 = 16/05/1966), edad 60, y nombre correcto
  console.log('Fila 2286 antes:', {
    nombre: ws['D2286']?.v,
    fecNac: ws['F2286']?.v,
    edad: ws['G2286']?.v
  });
  ws['D2286'] = { t: 's', v: 'ROMERO DE MORA, NALIF MARIA' };
  ws['F2286'] = { t: 'n', v: 24243 }; // Serial Excel para 16/05/1966
  ws['G2286'] = { t: 'n', v: 60 };
  console.log('Fila 2286 después:', {
    nombre: ws['D2286']?.v,
    fecNac: ws['F2286']?.v,
    edad: ws['G2286']?.v
  });

  // 3. Corregir fila 2287: Padre de Veronica Mora (29641110)
  // Establecer fecha de nacimiento (23370 = 26/12/1963), edad 62
  console.log('Fila 2287 antes:', {
    nombre: ws['D2287']?.v,
    fecNac: ws['F2287']?.v,
    edad: ws['G2287']?.v
  });
  ws['D2287'] = { t: 's', v: 'MORA SANCHEZ, LUIS JESUS' };
  ws['F2287'] = { t: 'n', v: 23370 }; // Serial Excel para 26/12/1963
  ws['G2287'] = { t: 'n', v: 62 };
  console.log('Fila 2287 después:', {
    nombre: ws['D2287']?.v,
    fecNac: ws['F2287']?.v,
    edad: ws['G2287']?.v
  });

  // Guardar archivo Excel
  xlsx.writeFile(wb, excelPath);
  console.log('Archivo Excel guardado con éxito!\n');

  console.log('==================================================');
  console.log('PASO 2: ACTUALIZANDO BASE DE DATOS POSTGRESQL');
  console.log('==================================================');

  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    username: process.env.POSTGRES_USER || 'clinical_history_user',
    password: process.env.POSTGRES_PASSWORD || 'secret123456',
    database: process.env.POSTGRES_DB || 'clinical_history_db',
  });

  await ds.initialize();

  // 1. Obtener ID de Veronica Mora
  const [veronica] = await ds.query(`
    SELECT id, first_name, last_name, identification_number 
    FROM patients 
    WHERE identification_number = '29641110'
  `);

  if (!veronica) {
    throw new Error('No se encontró a Verónica Mora en la base de datos');
  }
  console.log('Verónica Mora encontrada:', veronica);

  // Limpiar trailing comma en el apellido de Verónica si la tiene
  await ds.query(`
    UPDATE patients
    SET last_name = 'Mora Romero',
        updated_at = NOW()
    WHERE id = $1
  `, [veronica.id]);

  // 2. Actualizar Nalif Romero de Mora (9506706):
  // - Corregir apellido de "Romerp de Mora" a "Romero de Mora"
  // - Vincularla como MADRE de Verónica (titular_id = veronica.id, relationship = 'MADRE')
  // - Asegurar fecha de nacimiento 1966-05-16 (años 1960s, 60 años)
  await ds.query(`
    UPDATE patients
    SET first_name = 'Nalif Maria',
        last_name = 'Romero de Mora',
        relationship = 'MADRE',
        titular_id = $1,
        birth_date = '1966-05-16T04:00:00.000Z',
        gender = 'FEMALE',
        updated_at = NOW()
    WHERE identification_number = '9506706'
  `, [veronica.id]);
  console.log('Nalif Romero de Mora actualizada como MADRE de Verónica.');

  // 3. Actualizar Jesus Mora Luis (7568704):
  // - Asegurar fecha de nacimiento coherente con su cédula (1963-12-26, 62 años en vez de 36 años)
  // - Asegurar que está vinculado como PADRE de Verónica
  await ds.query(`
    UPDATE patients
    SET first_name = 'Luis Jesus',
        last_name = 'Mora Sanchez',
        relationship = 'PADRE',
        titular_id = $1,
        birth_date = '1963-12-26T04:00:00.000Z',
        gender = 'MALE',
        updated_at = NOW()
    WHERE identification_number = '7568704'
  `, [veronica.id]);
  console.log('Luis Jesus Mora Sanchez actualizado como PADRE de Verónica con fecha 1963.');

  console.log('==================================================');
  console.log('PASO 3: VERIFICACIÓN FINAL EN LA BASE DE DATOS');
  console.log('==================================================');

  const veronicaActualizada = await ds.query(`
    SELECT id, first_name, last_name, identification_number, birth_date, patient_type
    FROM patients
    WHERE id = $1
  `, [veronica.id]);
  console.log('Titular:', veronicaActualizada);

  const familiares = await ds.query(`
    SELECT id, first_name, last_name, identification_number, birth_date, relationship, titular_id
    FROM patients
    WHERE titular_id = $1
    ORDER BY relationship ASC
  `, [veronica.id]);
  console.log('Familiares vinculados a Verónica (' + familiares.length + '):');
  console.log(JSON.stringify(familiares, null, 2));

  await ds.destroy();
  console.log('\nTODO COMPLETADO CON ÉXITO.');
}

executeFix().catch(console.error);
