import { AppDS } from '../common/config/data.source';
export {};

import { PatientEntity } from '../patient/entities/patient.entity';
import { Gender } from '../common/enums/gender';
import { PatientStatus } from '../common/enums/patient-status';
import { PatientType, RelationshipType } from '../common/enums/patient-type';
import { SpecialtyTemplateEntity } from '../specialty/entities/specialty.entity';
import { UserEntity } from '../users/entities/user.entity';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { SystemRole, OrganizationRole } from '../common/enums/roles';
import * as bcrypt from 'bcrypt';
import * as XLSX from 'xlsx';
import * as path from 'path';

function formatTitleCase(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((word, idx) => {
      const prepositions = ['de', 'la', 'las', 'el', 'los', 'y', 'del', 'o', 'a', 'en'];
      if (prepositions.includes(word) && idx !== 0) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return { firstName: formatTitleCase(fullName), lastName: '' };
  
  const prepositions = ['DE', 'DEL', 'LA', 'LAS', 'Y'];
  let lastNameParts: string[] = [];
  let firstNameParts: string[] = [];
  
  let i = 0;
  while (i < parts.length) {
    lastNameParts.push(parts[i]);
    i++;
    if (i < parts.length && prepositions.includes(parts[i].toUpperCase())) {
      lastNameParts.push(parts[i]);
      i++;
      if (i < parts.length) {
        lastNameParts.push(parts[i]);
        i++;
      }
    }
    const nonPrepositionCount = lastNameParts.filter(p => !prepositions.includes(p.toUpperCase())).length;
    if (nonPrepositionCount >= 2 || i >= parts.length / 2 + 1) {
      break;
    }
  }
  
  while (i < parts.length) {
    firstNameParts.push(parts[i]);
    i++;
  }
  
  if (firstNameParts.length === 0) {
    firstNameParts = lastNameParts.splice(Math.ceil(lastNameParts.length / 2));
  }
  
  return {
    firstName: formatTitleCase(firstNameParts.join(' ')),
    lastName: formatTitleCase(lastNameParts.join(' '))
  };
}

function mapRelationship(relStr: string | null | undefined): RelationshipType {
  const norm = String(relStr || '').trim().toUpperCase();
  if (norm.includes('CONYU') || norm.includes('CONJU') || norm.includes('ESPOS')) return RelationshipType.CONYUGE;
  if (norm.includes('HIJ')) return RelationshipType.HIJO;
  if (norm.includes('MADRE') || norm.includes('MAMA')) return RelationshipType.MADRE;
  if (norm.includes('PADRE') || norm.includes('PAPA')) return RelationshipType.PADRE;
  return RelationshipType.OTRO;
}

function parseExcelDate(value: any): Date {
  if (!value) return new Date('1990-01-01');
  if (value instanceof Date && !isNaN(value.getTime())) {
    return value;
  }
  if (typeof value === 'number') {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      return new Date(Date.UTC(date.y, date.m - 1, date.d));
    }
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return new Date('1990-01-01');
}

async function seed() {
  console.log('Initializing database connection...');
  await AppDS.initialize();
  console.log('Database connected.');

  // Ensure email column exists in patients table
  await AppDS.query(`ALTER TABLE "patients" ADD COLUMN IF NOT EXISTS "email" varchar;`);

  // 1. Find Organization (prefer "Centro medico hidroven falcon", then fallback to Clínica Hidroven or any available)
  let orgId = 'd3b07384-d113-4ec5-a587-3d16fa1f2115'; // Default fallback ID
  const targetOrg = await AppDS.query(
    `SELECT id FROM "organizations" WHERE LOWER("name") LIKE '%falcon%' OR LOWER("name") LIKE '%centro%medico%' LIMIT 1`
  );
  if (targetOrg.length > 0) {
    orgId = targetOrg[0].id;
    console.log(`Found target organization: ${orgId}`);
  } else {
    const orgExists = await AppDS.query(
      `SELECT id FROM "organizations" WHERE "id" = $1 LIMIT 1`,
      [orgId]
    );
    if (orgExists.length === 0) {
      const fallbackOrg = await AppDS.query(`SELECT id FROM "organizations" LIMIT 1`);
      if (fallbackOrg.length > 0) {
        orgId = fallbackOrg[0].id;
      } else {
        throw new Error('No organization found in the database. Please run migrations first.');
      }
    }
  }

  // 2. Find Creator User belonging to the resolved organization
  let createdById: string;
  const orgUser = await AppDS.query(
    `SELECT id FROM "users" WHERE "organization_id" = $1 ORDER BY CASE WHEN "system_role" = 'SUPERADMIN' THEN 1 ELSE 2 END LIMIT 1`,
    [orgId]
  );
  if (orgUser.length > 0) {
    createdById = orgUser[0].id;
    console.log(`Found creator user for organization ${orgId}: ${createdById}`);
  } else {
    // Fallback to any user
    const fallbackUser = await AppDS.query(
      `SELECT id FROM "users" LIMIT 1`
    );
    if (fallbackUser.length === 0) {
      throw new Error('No users found in database to assign as patient creator.');
    }
    createdById = fallbackUser[0].id;
    console.log(`Fallback creator user: ${createdById}`);
  }

  // Load Excel files (Process both DATA DE TRABAJADOR Y FAMILIARES (10).xlsx and DATA PARA SISTEMA 19-06-2026.xlsx)
  const fs = require('fs');
  const newExcelPath = path.join(__dirname, '../../DATA DE TRABAJADOR Y FAMILIARES (10).xlsx');
  const legacyExcelPath = path.join(__dirname, '../../DATA PARA SISTEMA 19-06-2026.xlsx');
  
  const patientRepository = AppDS.getRepository(PatientEntity);
  let importedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const titularesMap = new Map<string, PatientEntity>();

  // 1. Process "DATA DE TRABAJADOR Y FAMILIARES (10).xlsx" if present
  if (fs.existsSync(newExcelPath)) {
    console.log(`Reading primary Excel file: ${newExcelPath}`);
    const workbook = XLSX.readFile(newExcelPath, { cellDates: true });
    
    if (workbook.SheetNames.includes('DATOS TRABAJADORES')) {
      console.log('Processing DATOS TRABAJADORES (Titulares)...');
      const workerSheet = workbook.Sheets['DATOS TRABAJADORES'];
      const workerRows = XLSX.utils.sheet_to_json<any>(workerSheet);
      console.log(`Processing ${workerRows.length} Titular workers...`);

      for (const row of workerRows) {
        const cedulaRaw = row['CÉDULA DEL TRABAJADOR '] || row['CÉDULA DEL TRABAJADOR'] || row['CEDULA'];
        if (!cedulaRaw) {
          skippedCount++;
          continue;
        }

        const cleanCedula = String(cedulaRaw).trim().replace(/\D/g, '');
        if (!cleanCedula) {
          skippedCount++;
          continue;
        }

        const rawName = row['APELLIDOS Y NOMBRES'] || '';
        let { firstName, lastName } = splitName(rawName);
        if (cleanCedula === '16830509') {
          firstName = 'Neglis Elena';
          lastName = 'Peniche';
        }

        const rawGender = String(row['SEXO'] || '').toUpperCase().trim();
        const gender = rawGender === 'F' ? Gender.FEMALE : Gender.MALE;
        const birthDate = parseExcelDate(row['FEC. NAC']);
        const phone = row['N° TELEFONICO'] ? String(row['N° TELEFONICO']).trim() : null;
        const email = row['CORREO ELECTRONICO'] ? String(row['CORREO ELECTRONICO']).trim() : null;
        const address = row['DIRECCIÓN DE HABITACION'] ? String(row['DIRECCIÓN DE HABITACION']).trim() : null;
        const cargo = row['CARGO'] ? String(row['CARGO']).trim() : null;
        let gerencia = row['UNIDAD ADMINISTRATIVA'] || row['GERENCIA'] ? String(row['UNIDAD ADMINISTRATIVA'] || row['GERENCIA']).trim() : null;
        if (gerencia === 'GERENCIA DE TECNOLOGIAS DE LA INFORMACION') {
          gerencia = 'GERENCIA DE TECNOLOGIA DE INFORMACION Y COMUNICACIÓN';
        }

        let patient: PatientEntity | null = await patientRepository.findOne({
          where: { identificationNumber: cleanCedula }
        });

        if (!patient) {
          patient = new PatientEntity();
          patient.firstName = firstName;
          patient.lastName = lastName;
          patient.identificationNumber = cleanCedula;
          patient.gender = gender;
          patient.birthDate = birthDate;
          if (phone) patient.phone = phone;
          if (email) patient.email = email;
          if (address) patient.address = address;
          if (cargo) patient.cargo = cargo;
          if (gerencia) patient.gerencia = gerencia;
          patient.patientType = PatientType.TITULAR;
          patient.status = PatientStatus.ACTIVE;
          patient.organization = { id: orgId } as any;
          patient.createdBy = { id: createdById } as any;
          importedCount++;
        } else {
          patient.firstName = firstName;
          patient.lastName = lastName;
          patient.gender = gender;
          patient.birthDate = birthDate;
          if (phone) patient.phone = phone;
          if (email) patient.email = email;
          if (address) patient.address = address;
          if (cargo) patient.cargo = cargo;
          if (gerencia) patient.gerencia = gerencia;
          patient.patientType = PatientType.TITULAR;
          patient.status = PatientStatus.ACTIVE;
          updatedCount++;
        }

        const savedTitular = await patientRepository.save(patient);
        titularesMap.set(cleanCedula, savedTitular);
      }
      console.log(`Titulares import finished. Created: ${importedCount}, Updated: ${updatedCount}`);
    }

    if (workbook.SheetNames.includes('FAMILIARES DEL TRABAJADOR')) {
      let familyCreated = 0;
      let familyUpdated = 0;
      const familySheet = workbook.Sheets['FAMILIARES DEL TRABAJADOR'];
      const familyRows = XLSX.utils.sheet_to_json<any>(familySheet);
      console.log(`Processing ${familyRows.length} Family Members (Beneficiarios)...`);

      for (const row of familyRows) {
        const rawName = row['APELLIDOS Y NOMBRES'] || '';
        if (!rawName) continue;

        const { firstName, lastName } = splitName(rawName);
        if (!firstName && !lastName) continue;

        const workerCedulaRaw = row['CÉDULA DEL TRABAJADOR (SOLO N° CÉDULA DEL TRABAJADOR)'] || row['CÉDULA DEL TRABAJADOR'];
        let cleanWorkerCedula = workerCedulaRaw ? String(workerCedulaRaw).trim().replace(/\D/g, '') : null;

        let titularPatient: PatientEntity | null = null;
        if (cleanWorkerCedula) {
          titularPatient = titularesMap.get(cleanWorkerCedula) || await patientRepository.findOne({ where: { identificationNumber: cleanWorkerCedula } });
        }

        const familyCedulaRaw = row['CÉDULA DEL FAMILIAR'] || row['CEDULA'];
        let cleanFamilyCedula: string | null = null;
        if (familyCedulaRaw) {
          const c = String(familyCedulaRaw).trim().replace(/\D/g, '');
          if (c && c !== '0') cleanFamilyCedula = c;
        }

        const relationship = mapRelationship(row['FAMILIAR '] || row['FAMILIAR']);
        const rawGender = String(row['SEXO'] || '').toUpperCase().trim();
        const gender = rawGender === 'F' ? Gender.FEMALE : Gender.MALE;
        const birthDate = parseExcelDate(row['FEC. NAC']);

        let famPatient: PatientEntity | null = null;

        if (cleanFamilyCedula) {
          famPatient = await patientRepository.findOne({
            where: { identificationNumber: cleanFamilyCedula }
          });
        }

        if (!famPatient && titularPatient) {
          famPatient = await patientRepository.findOne({
            where: {
              firstName,
              lastName,
              titular: { id: titularPatient.id }
            }
          });
        }

        if (!famPatient) {
          famPatient = new PatientEntity();
          famPatient.firstName = firstName;
          famPatient.lastName = lastName;
          if (cleanFamilyCedula) famPatient.identificationNumber = cleanFamilyCedula;
          famPatient.gender = gender;
          famPatient.birthDate = birthDate;
          famPatient.patientType = PatientType.BENEFICIARIO;
          famPatient.relationship = relationship;
          if (titularPatient) famPatient.titular = titularPatient;
          famPatient.status = PatientStatus.ACTIVE;
          famPatient.organization = { id: orgId } as any;
          famPatient.createdBy = { id: createdById } as any;
          familyCreated++;
        } else {
          famPatient.firstName = firstName;
          famPatient.lastName = lastName;
          if (cleanFamilyCedula) famPatient.identificationNumber = cleanFamilyCedula;
          famPatient.gender = gender;
          famPatient.birthDate = birthDate;
          if (famPatient.patientType !== PatientType.TITULAR) {
            famPatient.patientType = PatientType.BENEFICIARIO;
            famPatient.relationship = relationship;
            if (titularPatient && titularPatient.id !== famPatient.id) famPatient.titular = titularPatient;
          }
          famPatient.status = PatientStatus.ACTIVE;
          familyUpdated++;
        }

        await patientRepository.save(famPatient);
      }
      console.log(`Family Members import finished. Created: ${familyCreated}, Updated: ${familyUpdated}`);
    }
  }

  // 2. Process legacy dataset "DATA PARA SISTEMA 19-06-2026.xlsx" to ensure any missing Titulares are added
  if (fs.existsSync(legacyExcelPath)) {
    console.log(`Reading legacy Excel file: ${legacyExcelPath}`);
    const legacyWb = XLSX.readFile(legacyExcelPath, { cellDates: true });
    const sheetName = legacyWb.SheetNames.includes('Hoja2') ? 'Hoja2' : legacyWb.SheetNames[0];
    const worksheet = legacyWb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<any>(worksheet);
    console.log(`Checking ${rows.length} rows in legacy format file (${sheetName})...`);

    let legacyAdded = 0;
    let legacyUpdated = 0;

    for (const row of rows) {
      const cedulaRaw = row.__EMPTY_2 || row['CEDULA'] || row['CÉDULA'];
      if (!cedulaRaw || row.__EMPTY === 'N°') continue;

      const cleanCedula = String(cedulaRaw).trim().replace(/\D/g, '');
      if (!cleanCedula) continue;

      const rawName = row.__EMPTY_1 || row['NOMBRE Y APELLIDOS'] || '';
      if (!rawName) continue;
      let { firstName, lastName } = splitName(rawName);

      const rawGender = String(row.__EMPTY_4 || row['GENERO'] || '').toUpperCase().trim();
      const gender = rawGender === 'F' ? Gender.FEMALE : Gender.MALE;
      const birthDate = parseExcelDate(row.__EMPTY_5 || row['FECHA DE NACIMIENTO ']);
      let gerencia = row.__EMPTY_7 || row['GERENCIA '] ? String(row.__EMPTY_7 || row['GERENCIA ']).trim() : null;
      if (gerencia === 'GERENCIA DE TECNOLOGIAS DE LA INFORMACION') {
        gerencia = 'GERENCIA DE TECNOLOGIA DE INFORMACION Y COMUNICACIÓN';
      }
      const cargo = row.__EMPTY_8 || row['CARGO ASIGNADO'] ? String(row.__EMPTY_8 || row['CARGO ASIGNADO']).trim() : null;

      let patient: PatientEntity | null = titularesMap.get(cleanCedula) || await patientRepository.findOne({
        where: { identificationNumber: cleanCedula }
      });

      if (!patient) {
        patient = new PatientEntity();
        patient.firstName = firstName;
        patient.lastName = lastName;
        patient.identificationNumber = cleanCedula;
        patient.gender = gender;
        patient.birthDate = birthDate;
        if (cargo) patient.cargo = cargo;
        if (gerencia) patient.gerencia = gerencia;
        patient.patientType = PatientType.TITULAR;
        patient.status = PatientStatus.ACTIVE;
        patient.organization = { id: orgId } as any;
        patient.createdBy = { id: createdById } as any;
        
        const saved = await patientRepository.save(patient);
        titularesMap.set(cleanCedula, saved);
        legacyAdded++;
      } else {
        let changed = false;
        if (!patient.gerencia && gerencia) { patient.gerencia = gerencia; changed = true; }
        if (!patient.cargo && cargo) { patient.cargo = cargo; changed = true; }
        if (changed) {
          await patientRepository.save(patient);
          legacyUpdated++;
        }
      }
    }
    console.log(`Legacy dataset check finished. Created missing Titulares: ${legacyAdded}, Updated existing Titulares: ${legacyUpdated}`);
  }

  // Seed/Update Oscar Calzadilla and family nuclear group
  console.log('Seeding/updating Oscar Calzadilla and family members...');
  let oscar = await patientRepository.findOne({
    where: { identificationNumber: '30400991' }
  });

  const oscarData: Partial<PatientEntity> = {
    firstName: 'Oscar Jose Gregorio',
    lastName: 'Calzadilla Lopez',
    identificationNumber: '30400991',
    phone: '04246132348',
    email: 'oscarjosegregorio@gmail.com',
    address: 'urbanizacion virgen morenita calle principal casa pa30',
    cargo: 'PROGRAMADOR',
    gerencia: 'GERENCIA DE TECNOLOGIA DE INFORMACION Y COMUNICACIÓN',
    gender: Gender.MALE,
    birthDate: new Date('2004-01-25T12:00:00'),
    patientType: PatientType.TITULAR,
    status: PatientStatus.ACTIVE,
    organization: { id: orgId } as any,
    createdBy: { id: createdById } as any
  };

  if (!oscar) {
    oscar = patientRepository.create(oscarData);
  } else {
    Object.assign(oscar, oscarData);
  }
  const savedOscar = await patientRepository.save(oscar);

  // Jose Calzadilla (Padre)
  let padre = await patientRepository.findOne({
    where: { identificationNumber: '8184873' }
  });

  const padreData: Partial<PatientEntity> = {
    firstName: 'Jose',
    lastName: 'Calzadilla',
    identificationNumber: '8184873',
    gender: Gender.MALE,
    birthDate: new Date('1963-11-09T12:00:00'),
    patientType: PatientType.BENEFICIARIO,
    relationship: RelationshipType.PADRE,
    titular: savedOscar,
    status: PatientStatus.ACTIVE,
    organization: { id: orgId } as any,
    createdBy: { id: createdById } as any
  };

  if (!padre) {
    padre = patientRepository.create(padreData);
  } else {
    Object.assign(padre, padreData);
  }
  await patientRepository.save(padre);

  // Hilda Lopez (Madre)
  let madre = await patientRepository.findOne({
    where: { identificationNumber: '7497322' }
  });

  const madreData: Partial<PatientEntity> = {
    firstName: 'Hilda',
    lastName: 'Lopez',
    identificationNumber: '7497322',
    gender: Gender.FEMALE,
    birthDate: new Date('1964-11-29T12:00:00'),
    patientType: PatientType.BENEFICIARIO,
    relationship: RelationshipType.MADRE,
    titular: savedOscar,
    status: PatientStatus.ACTIVE,
    organization: { id: orgId } as any,
    createdBy: { id: createdById } as any
  };

  if (!madre) {
    madre = patientRepository.create(madreData);
  } else {
    Object.assign(madre, madreData);
  }
  await patientRepository.save(madre);

  // -------------------------------------------------------------
  // Seed Specialty Templates
  // -------------------------------------------------------------
  console.log('Seeding specialty templates...');
  const specialtyTemplateRepository = AppDS.getRepository(SpecialtyTemplateEntity);
  
  // Clear existing templates
  await specialtyTemplateRepository.query('TRUNCATE TABLE "specialty_templates" CASCADE');
  console.log('Cleared existing specialty templates.');

  const basicTemplate = specialtyTemplateRepository.create({
    name: 'Historia Clínica Estándar (HISTORIA BÁSICA)',
    specialty: 'HISTORIA BÁSICA',
    organization: { id: orgId },
    estructura: {
      secciones: [
        {
          id: 'anamnesis_historia',
          titulo: 'Anamnesis e Historia',
          campos: [
            { id: 'motivo_consulta', label: 'Motivo de Consulta', tipo: 'textarea', layout: 'full', required: true, placeholder: 'Escriba el motivo principal de la visita...' },
            { id: 'enfermedad_actual', label: 'Enfermedad Actual', tipo: 'textarea', layout: 'full', required: true, placeholder: 'Cronología y descripción de los síntomas...' },
          ],
        },
        {
          id: 'antecedentes',
          titulo: 'Antecedentes',
          campos: [
            { id: 'antecedentes_personales', label: 'Enfermedades y Cirugías', tipo: 'rich-text', layout: 'half', required: false, placeholder: 'Ej. Asma, alergias, cirugías previas, etc.' },
            { id: 'antecedentes_familiares', label: 'Enfermedades del núcleo familiar', tipo: 'rich-text', layout: 'half', required: false, placeholder: 'Ej. Padre hipertenso, Madre diabética...' },
            { id: 'habitos', label: 'Hábitos', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Ej. Tabaquismo, alcohol, actividad física, alimentación...' },
          ],
        },
        {
          id: 'constantes_vitales_examen',
          titulo: 'Constantes Vitales y Examen',
          campos: [
            { id: 'presion_arterial', label: 'Presión Arterial', tipo: 'text', layout: 'third', required: false, placeholder: '120/80 mmHg' },
            { id: 'frec_cardiaca', label: 'Frec. Cardíaca', tipo: 'text', layout: 'third', required: false, placeholder: '75 lpm' },
            { id: 'frec_respiratoria', label: 'Frec. Respiratoria', tipo: 'text', layout: 'third', required: false, placeholder: '15 rpm' },
            { id: 'sat_o2', label: 'Sat. O2 (%)', tipo: 'text', layout: 'third', required: false, placeholder: '98' },
            { id: 'temp', label: 'Temp. (°C)', tipo: 'text', layout: 'third', required: false, placeholder: '36.5' },
            { id: 'peso', label: 'Peso (kg)', tipo: 'text', layout: 'third', required: false, placeholder: '70' },
            { id: 'altura', label: 'Altura (cm)', tipo: 'text', layout: 'half', required: false, placeholder: '175' },
            { id: 'imc', label: 'IMC', tipo: 'text', layout: 'half', required: false, placeholder: '22.5' },
            { id: 'otros', label: 'Otros', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Describa hallazgos adicionales relevantes...' },
          ],
        },
      ],
    },
  } as any);

  await specialtyTemplateRepository.save(basicTemplate);
  console.log('Seeded Basic History template.');

  const odontologiaTemplate = specialtyTemplateRepository.create({
    name: 'Historia Clínica Odontológica',
    specialty: 'ODONTOLOGIA',
    organization: { id: orgId },
    estructura: {
      secciones: [
        {
          id: 'odontologia_anamnesis_historia',
          titulo: 'Anamnesis e Historia',
          campos: [
            { id: 'tiempo_inicio_curso', label: 'Tiempo, Inicio y Curso', tipo: 'text', layout: 'full', required: false, placeholder: 'Tiempo de enfermedad, Inicio y Curso...' },
            { id: 'signos_sintomas_principales', label: 'Signos y Síntomas Principales', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Detalle los signos y síntomas principales...' },
            { id: 'funciones_biologicas', label: 'Funciones Biológicas', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Apetito, sed, sueño, sudor, peso, orina, deposiciones, estado de ánimo...' },
            { id: 'riesgos', label: 'Riesgos', tipo: 'text', layout: 'full', required: false, placeholder: 'Describa riesgos del paciente...' },
          ],
        },
        {
          id: 'odontologia_antecedentes',
          titulo: 'Antecedentes',
          campos: [
            { id: 'ant_personales', label: 'Antecedentes Personales (Generales y Fisiológicos)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Residencias, ocupaciones, vivienda, crianza de animales, parto, desarrollo...' },
            { id: 'ant_patologicos', label: 'Antecedentes Patológicos', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Enfermedades previas, alergias, cirugías, hospitalizaciones, hábitos nocivos...' },
            { id: 'ant_estomatologicos', label: 'Antecedentes Estomatológicos', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Última visita al dentista, tratamientos previos, anestesia, reacciones adversas...' },
            { id: 'ant_familiares', label: 'Antecedentes Familiares', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Antecedentes familiares relevantes...' },
            { id: 'rasa', label: 'R.A.S.A. (Sistemas y Aparatos)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Revisión anamnésica de Cabeza, Ojos, Oídos, Nariz, Boca, Faringe, Cuello, Tórax...' },
          ],
        },
        {
          id: 'odontologia_constantes_vitales_examen',
          titulo: 'Constantes Vitales y Examen',
          campos: [
            { id: 'presion_arterial', label: 'Presión Arterial', tipo: 'text', layout: 'third', required: false, placeholder: '120/80 mmHg' },
            { id: 'frec_cardiaca', label: 'Frec. Cardíaca', tipo: 'text', layout: 'third', required: false, placeholder: '75 lpm' },
            { id: 'frec_respiratoria', label: 'Frec. Respiratoria', tipo: 'text', layout: 'third', required: false, placeholder: '15 rpm' },
            { id: 'sat_o2', label: 'Sat. O2 (%)', tipo: 'text', layout: 'third', required: false, placeholder: '98' },
            { id: 'temp', label: 'Temp. (°C)', tipo: 'text', layout: 'third', required: false, placeholder: '36.5' },
            { id: 'peso', label: 'Peso (kg)', tipo: 'text', layout: 'third', required: false, placeholder: '70' },
            { id: 'altura', label: 'Altura (cm)', tipo: 'text', layout: 'half', required: false, placeholder: '175' },
            { id: 'imc', label: 'IMC', tipo: 'text', layout: 'half', required: false, placeholder: '22.5' },
            { id: 'examen_general', label: 'Examen Clínico General', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Ectoscopia, piel y anexos, TCS, sistema oseomioarticular, linfoadenomegalias...' },
            { id: 'examen_extraoral', label: 'Examen Estomatológico Extraoral', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Cráneo, cara, perfil, ATM, cuello, músculos de la masticación...' },
            { id: 'examen_intraoral', label: 'Examen Estomatológico Intraoral', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Apertura bucal, labios, mucosa yugal, paladar, orofaringe, lengua, encías...' },
            { id: 'saliva_lesiones', label: 'Saliva y Mapeo de Lesiones', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Cantidad y tipo de saliva, especificaciones de lesiones buco-maxilofaciales...' },
          ],
        },
        {
          id: 'odontologia_tratamiento_evolucion',
          titulo: 'Tratamiento y Evolución',
          campos: [
            { id: 'plan_trabajo', label: 'Plan de Trabajo y Exámenes Auxiliares', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Plan de trabajo para el diagnóstico y resultado de exámenes auxiliares...' },
            { id: 'diagnostico_definitivo', label: 'Diagnóstico Definitivo', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Escriba el diagnóstico definitivo...' },
            { id: 'plan_tratamiento', label: 'Plan de Tratamiento y Tratamientos Realizados', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Plan de tratamiento y detalles de tratamientos realizados...' },
            { id: 'control_evolucion', label: 'Control y Evolución', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Control de consultas de evolución...' },
          ],
        },
      ],
    },
  } as any);

  await specialtyTemplateRepository.save(odontologiaTemplate);
  console.log('Seeded Odontología template.');

  const fisioterapiaTemplate = specialtyTemplateRepository.create({
    name: 'Historia Clínica Fisioterapéutica',
    specialty: 'FISIOTERAPIA',
    organization: { id: orgId },
    estructura: {
      secciones: [
        {
          id: 'fisio_anamnesis_historia',
          titulo: 'Anamnesis e Historia',
          campos: [
            { id: 'motivo_consulta', label: 'Motivo de Consulta', tipo: 'textarea', layout: 'full', required: true, placeholder: 'Escriba el motivo principal de consulta...' },
            { id: 'tratamientos_previos', label: 'Tratamientos Previos', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Describa tratamientos de rehabilitación recibidos previamente...' },
          ],
        },
        {
          id: 'fisio_exploracion_fisica',
          titulo: 'Exploración Física y Dolor',
          campos: [
            { id: 'peso', label: 'Peso (kg)', tipo: 'text', layout: 'third', required: false, placeholder: 'Ej. 70' },
            { id: 'talla', label: 'Talla (cm)', tipo: 'text', layout: 'third', required: false, placeholder: 'Ej. 170' },
            { id: 'imc', label: 'IMC', tipo: 'text', layout: 'third', required: false, placeholder: 'Ej. 24.2' },
            { id: 'escala_dolor', label: 'Escala de Dolor (EVA: 0 al 10)', tipo: 'text', layout: 'full', required: false, placeholder: 'Describa la intensidad del dolor (ej: 5/10 - Leve/Moderado/Intenso)...' },
          ],
        },
        {
          id: 'fisio_antecedentes_habitos',
          titulo: 'Antecedentes y Hábitos',
          campos: [
            { id: 'antecedentes_patologicos', label: 'Antecedentes Patológicos (Diabetes, Alergias, HTA, Fracturas, Cirugías)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Diabetes, Alergias, HTA, Cáncer, Cirugías, Fracturas...' },
            { id: 'habitos_salud', label: 'Hábitos de Salud (Tabaquismo, Alcoholismo, Deporte, Automedicación)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Tabaquismo, Alcoholismo, Deporte, Automedicación...' },
            { id: 'marcha_deambulacion_traslados', label: 'Marcha, Deambulación y Traslados', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Tipo de marcha (libre, claudicante, espástica, con ayuda, muletas, andador, silla de ruedas)...' },
            { id: 'observaciones_generales', label: 'Observaciones Generales', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Observaciones adicionales...' },
          ],
        },
        {
          id: 'fisio_valoracion_muscular_goniometria',
          titulo: 'Valoración Muscular y Goniometría',
          campos: [
            { id: 'fuerza_muscular', label: 'Valoración de la Fuerza Muscular (Miembros Superiores e Inferiores)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Fuerza Muscular (Escala 0-5) para hombro, codo, muñeca, cadera, rodilla, tobillo...' },
            { id: 'goniometria_miembros_superiores', label: 'Goniometría en Miembros Superiores', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Hombro, codo, antebrazo y muñeca...' },
            { id: 'goniometria_miembros_inferiores', label: 'Goniometría en Miembros Inferiores', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Cadera, rodilla, tobillo y pie...' },
          ],
        },
        {
          id: 'fisio_evaluacion_postural_conclusiones',
          titulo: 'Evaluación Postural y Diagnóstico',
          campos: [
            { id: 'evaluacion_postural', label: 'Evaluación Postural (Vistas Anterior, Lateral, Posterior y Columna)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Cabeza, cuello, hombro, pelvis, rodilla, columna (hipercifosis, hiperlordosis, escoliosis)...' },
            { id: 'diagnostico_medico', label: 'Diagnóstico Médico', tipo: 'textarea', layout: 'half', required: false, placeholder: 'Diagnóstico médico de derivación...' },
            { id: 'diagnostico_fisioterapeutico', label: 'Diagnóstico Fisioterapéutico (Conclusiones)', tipo: 'textarea', layout: 'half', required: false, placeholder: 'Conclusiones y diagnóstico fisioterapéutico...' },
          ],
        },
        {
          id: 'fisio_indicaciones_tratamiento',
          titulo: 'Indicaciones y Plan de Tratamiento',
          campos: [
            { id: 'examenes_auxiliares', label: 'Exámenes Auxiliares (Rx, Eco, RM, TC, EMG)', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Resultados de exámenes auxiliares...' },
            { id: 'agentes_electrofisicos', label: 'Agentes Electrofísicos e Indicaciones (CHC, CHF, Electrodos, US, Magneto, Laser)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'CHC, CHF, Electrodos, Ultrasonido, Terapia Combinada, Magneto, Láser, Punción Seca...' },
            { id: 'plan_tratamiento', label: 'Plan de Tratamiento (Objetivos Corto, Mediano y Largo Plazo)', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Describa los objetivos y plan de tratamiento...' },
            { id: 'contraindicaciones', label: 'Contraindicaciones', tipo: 'textarea', layout: 'full', required: false, placeholder: 'Detalle contraindicaciones...' },
          ],
        },
        {
          id: 'fisio_seguimiento_sesiones',
          titulo: 'Seguimiento del Abordaje Fisioterapéutico',
          campos: [
            { id: 'seguimiento_sesiones', label: 'Seguimiento de Sesiones', tipo: 'rich-text', layout: 'full', required: false, placeholder: 'Registro de sesiones (N° Sesión, EVA inicial, EVA final, observaciones, recomendaciones)...' },
          ],
        },
      ],
    },
  } as any);

  await specialtyTemplateRepository.save(fisioterapiaTemplate);
  console.log('Seeded Fisioterapia template.');

  // -------------------------------------------------------------
  // Seed Production Users and Doctors
  // -------------------------------------------------------------
  console.log('Seeding production users and doctors...');
  const userRepository = AppDS.getRepository(UserEntity);
  const doctorRepository = AppDS.getRepository(DoctorEntity);

  // 1. Get or check Superadmin (keep existing)
  const superadmin = await userRepository.findOne({
    where: { email: 'superadmin@gmail.com' }
  });
  if (!superadmin) {
    throw new Error('Superadmin not found. Please run migrations first.');
  }
  const superadminId = superadmin.id;
  console.log(`Using Superadmin ID: ${superadminId}`);

  // 2. Define list of production users to seed
  const productionDoctorsData = [
    {
      firstName: 'Carlos Junior',
      lastName: 'Garcia Gomez',
      email: 'carlos@hidroven.com',
      username: 'carlos',
      specialty: 'Medicina General',
    },
    {
      firstName: 'Johana Josefina',
      lastName: 'Colina Gonzalez',
      email: 'johana@hidroven.com',
      username: 'johana',
      specialty: 'Medicina General',
    },
    {
      firstName: 'Maria Bethania',
      lastName: 'Medina Paz',
      email: 'mariab@hidroven.com',
      username: 'mariab',
      specialty: 'Medicina General',
    },
    {
      firstName: 'Ismar Jeniree',
      lastName: 'Marte Colina',
      email: 'ismar@hidroven.com',
      username: 'ismar',
      specialty: 'Dermatología',
    },
    {
      firstName: 'Valeria del Carmen',
      lastName: 'Aldama Lugo',
      email: 'valeria@hidroven.com',
      username: 'valeria',
      specialty: 'Medicina General',
    },
    {
      firstName: 'Teresa',
      lastName: 'Garcia Sery',
      email: 'teresa@hidroven.com',
      username: 'teresa',
      specialty: 'Medicina Interna',
    },
    {
      firstName: 'Jorzen Elezender',
      lastName: 'Carache Vargas',
      email: 'jorzen@hidroven.com',
      username: 'jorzen',
      specialty: 'Nefrología',
    },
    {
      firstName: 'Neglis Elena',
      lastName: 'Peniche',
      email: 'neglis@hidroven.com',
      username: 'neglis',
      specialty: 'Salud Ocupacional',
    },
    {
      firstName: 'Milexis',
      lastName: 'Perez Gonzalez',
      email: 'milexis@hidroven.com',
      username: 'milexis',
      specialty: 'Odontología',
    },
    {
      firstName: 'Legna Coromoto',
      lastName: 'Oviedo Mujica',
      email: 'legna@hidroven.com',
      username: 'legna',
      specialty: 'Pediatría',
    },
    {
      firstName: 'Gregory Xavier',
      lastName: 'Rivero Lopez',
      email: 'gregory@hidroven.com',
      username: 'gregory',
      specialty: 'Fisioterapia',
    }
  ];

  const adminData = {
    name: 'Veronica Moreanny Aldama Lugo',
    email: 'veronica@hidroven.com',
    username: 'admin',
    passwordRaw: 'admin123!'
  };

  // 2.5 Ensure Postgres Enum contains NURSE
  try {
    await AppDS.query(`ALTER TYPE "users_organization_role_enum" ADD VALUE IF NOT EXISTS 'NURSE'`);
  } catch (e) {
    // Ignore if already added or not supported in transaction block
  }

  const productionNursesData = [
    {
      firstName: 'Licda. Milagro Coromoto',
      lastName: 'Flores de Soto',
      username: 'milagro',
      email: 'milagro.flores@hidroven.gob.ve',
    },
    {
      firstName: 'Licda. Clara Daniela',
      lastName: 'Miquilena Madriz',
      username: 'clara',
      email: 'clara.miquilena@hidroven.gob.ve',
    },
    {
      firstName: 'Licda. Reisixmar Guadalupe',
      lastName: 'Molleda Diaz',
      username: 'reisixmar',
      email: 'reisixmar.molleda@hidroven.gob.ve',
    },
  ];

  // 2.8 Migrate legacy user 'elena' if present
  const legacyElena = await userRepository.findOne({
    where: [{ username: 'elena' }, { email: 'elena@hidroven.com' }]
  });
  if (legacyElena) {
    legacyElena.username = 'neglis';
    legacyElena.email = 'neglis@hidroven.com';
    await userRepository.save(legacyElena);
  }

  // 3. Find and delete test users (those not in our production list and not superadmin)
  const allowedUsernames = ['admin', 'superadmin', ...productionDoctorsData.map(d => d.username), ...productionNursesData.map(n => n.username)];
  const allowedEmails = ['superadmin@gmail.com', 'veronica@hidroven.com', ...productionDoctorsData.map(d => d.email), ...productionNursesData.map(n => n.email)];

  const usersToDelete = await userRepository.createQueryBuilder('user')
    .where('user.email NOT IN (:...emails)', { emails: allowedEmails })
    .andWhere('user.username IS NULL OR user.username NOT IN (:...usernames)', { usernames: allowedUsernames })
    .andWhere('user.systemRole != :role', { role: SystemRole.SUPERADMIN })
    .getMany();

  if (usersToDelete.length > 0) {
    const deleteIds = usersToDelete.map(u => u.id);
    console.log(`Cleaning up ${deleteIds.length} test users to maintain integrity...`);

    // Assign patients created by these deleted users to the superadmin:
    await AppDS.query(
      `UPDATE "patients" SET "created_by_id" = $1 WHERE "created_by_id" = ANY($2)`,
      [superadminId, deleteIds]
    );

    // Delete configurations, auditorias and update consulting rooms referencing deleted users
    await AppDS.query(`DELETE FROM "configurations" WHERE "user_id" = ANY($1)`, [deleteIds]);
    await AppDS.query(`DELETE FROM "auditorias" WHERE "user_id" = ANY($1)`, [deleteIds]);
    await AppDS.query(`UPDATE "consulting_rooms" SET "user_id" = NULL WHERE "user_id" = ANY($1)`, [deleteIds]);

    const doctorsToDelete = await doctorRepository.createQueryBuilder('doctor')
      .where('doctor.user_id IN (:...userIds)', { userIds: deleteIds })
      .getMany();

    if (doctorsToDelete.length > 0) {
      const docIds = doctorsToDelete.map(d => d.id);
      
      await AppDS.query(`UPDATE "clinical_histories" SET "doctorId" = NULL WHERE "doctorId" = ANY($1)`, [docIds]);
      await AppDS.query(`UPDATE "appointments" SET "doctorId" = NULL WHERE "doctorId" = ANY($1)`, [docIds]);
      await AppDS.query(`DELETE FROM "schedules" WHERE "doctorId" = ANY($1)`, [docIds]);
      await AppDS.query(`UPDATE "specialty_templates" SET "doctorId" = NULL WHERE "doctorId" = ANY($1)`, [docIds]);

      await doctorRepository.remove(doctorsToDelete);
      console.log(`Removed ${doctorsToDelete.length} associated doctor profiles.`);
    }

    await userRepository.remove(usersToDelete);
    console.log('Removed test users.');
  }

  // 4. Create/Update Administrator
  let adminUser = await userRepository.findOne({ where: { username: 'admin' } });
  const adminPasswordHash = await bcrypt.hash(adminData.passwordRaw, 10);
  if (adminUser) {
    adminUser.name = adminData.name;
    adminUser.email = adminData.email;
    adminUser.password = adminPasswordHash;
    adminUser.organizationRole = OrganizationRole.ADMIN;
    adminUser.organization = { id: orgId } as any;
    await userRepository.save(adminUser);
    console.log('Updated Admin: Veronica Moreanny Aldama Lugo');
  } else {
    adminUser = userRepository.create({
      name: adminData.name,
      email: adminData.email,
      username: adminData.username,
      password: adminPasswordHash,
      systemRole: SystemRole.USER,
      organizationRole: OrganizationRole.ADMIN,
      organization: { id: orgId } as any
    });
    await userRepository.save(adminUser);
    console.log('Created Admin: Veronica Moreanny Aldama Lugo');
  }

  // 5. Create/Update Doctors
  let mainGeneralDoctor: DoctorEntity | null = null;
  let mainOdontologoDoctor: DoctorEntity | null = null;

  for (const doc of productionDoctorsData) {
    let user = await userRepository.findOne({ where: { username: doc.username } });
    const passwordHash = await bcrypt.hash(`${doc.username}123!`, 10);

    if (!user) {
      user = userRepository.create({
        name: `${doc.firstName} ${doc.lastName}`,
        email: doc.email,
        username: doc.username,
        password: passwordHash,
        systemRole: SystemRole.USER,
        organizationRole: OrganizationRole.DOCTOR,
        organization: { id: orgId } as any
      });
      await userRepository.save(user);
    } else {
      user.name = `${doc.firstName} ${doc.lastName}`;
      user.email = doc.email;
      user.password = passwordHash;
      user.organization = { id: orgId } as any;
      await userRepository.save(user);
    }

    let doctorProfile = await doctorRepository.findOne({
      where: { user: { id: user.id } },
      relations: ['user']
    });

    const licenseNum = `MPPS-${Math.floor(10000 + Math.random() * 90000)}`;

    if (!doctorProfile) {
      doctorProfile = doctorRepository.create({
        user: user,
        specialty: doc.specialty,
        licenseNumber: licenseNum,
        organization: { id: orgId } as any
      });
      await doctorRepository.save(doctorProfile);
      console.log(`Created doctor profile for Dr. ${user.name} (${doc.specialty})`);
    } else {
      doctorProfile.specialty = doc.specialty;
      doctorProfile.organization = { id: orgId } as any;
      await doctorRepository.save(doctorProfile);
      console.log(`Updated doctor profile for Dr. ${user.name} (${doc.specialty})`);
    }

    if (doc.username === 'carlos') {
      mainGeneralDoctor = doctorProfile;
    } else if (doc.username === 'milexis') {
      mainOdontologoDoctor = doctorProfile;
    }
  }

  // 5.5 Create/Update Nurses
  for (const nurse of productionNursesData) {
    let user = await userRepository.findOne({ where: { username: nurse.username } });
    const passwordHash = await bcrypt.hash(`${nurse.username}123!`, 10);

    if (!user) {
      user = userRepository.create({
        name: `${nurse.firstName} ${nurse.lastName}`,
        email: nurse.email,
        username: nurse.username,
        password: passwordHash,
        systemRole: SystemRole.USER,
        organizationRole: OrganizationRole.NURSE,
        organization: { id: orgId } as any
      });
      await userRepository.save(user);
      console.log(`Created nurse user: ${user.name}`);
    } else {
      user.name = `${nurse.firstName} ${nurse.lastName}`;
      user.email = nurse.email;
      user.password = passwordHash;
      user.organizationRole = OrganizationRole.NURSE;
      user.organization = { id: orgId } as any;
      await userRepository.save(user);
      console.log(`Updated nurse user: ${user.name}`);
    }
  }

  // 6. Re-assign orphaned histories/appointments to the new production doctors
  if (mainGeneralDoctor) {
    const updatedHistories = await AppDS.query(
      `UPDATE "clinical_histories" SET "doctorId" = $1 WHERE "doctorId" IS NULL AND "specialty" = 'HISTORIA BÁSICA'`,
      [mainGeneralDoctor.id]
    );
    console.log('Re-assigned BASIC clinical histories to Dr. Carlos Garcia.');
  }

  if (mainOdontologoDoctor) {
    const updatedHistories = await AppDS.query(
      `UPDATE "clinical_histories" SET "doctorId" = $1 WHERE "doctorId" IS NULL AND "specialty" = 'ODONTOLOGIA'`,
      [mainOdontologoDoctor.id]
    );
    console.log('Re-assigned ODONTOLOGIA clinical histories to Dr. Milexis Perez.');
  }
}

seed()
  .then(() => {
    console.log('Seed execution finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error executing seed:', err);
    process.exit(1);
  });
