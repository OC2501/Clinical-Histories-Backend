export enum SystemRole {
  SUPERADMIN = 'SUPERADMIN',
  USER = 'USER', // Un usuario regular del sistema
}

export enum OrganizationRole {
  OWNER = 'OWNER', // Dueño o Socio Principal
  MEDICAL_DIRECTOR = 'MEDICAL_DIRECTOR', // Director Médico
  ADMIN = 'ADMIN', // Administrador del centro
  DOCTOR = 'DOCTOR', // Médico Especialista / General
  NURSE = 'NURSE', // Enfermero/a
  SECRETARY = 'SECRETARY', // Recepcionista / Secretaria
}

export enum OrganizationPlanType {
  INDEPENDENT = 'INDEPENDENT', // Médico Independiente
  CLINIC = 'CLINIC', // Centro Médico
}
