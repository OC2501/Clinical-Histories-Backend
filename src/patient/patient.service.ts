import { Injectable } from '@nestjs/common';
import { ManagerError } from 'src/common/errors/manager.error';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PatientEntity } from './entities/patient.entity';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { LinkFamilyMemberDto } from './dto/link-family-member.dto';
import { DoctorEntity } from 'src/doctor/entities/doctor.entity';
import { DoctorService } from 'src/doctor/doctor.service';
import { UsersService } from 'src/users/users.service';
import { UserPayload } from 'src/common/types/users';
import { OrganizationRole, SystemRole } from 'src/common/enums/roles';
import { AuditoriasService } from 'src/auditorias/auditorias.service';

const formatTitleCase = (str: string | null | undefined): string => {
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
};

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(PatientEntity)
    private readonly patientRepository: Repository<PatientEntity>,
    private readonly doctorService: DoctorService,
    private readonly usersService: UsersService,
    private readonly auditoriasService: AuditoriasService,
  ) {}

  async create(createPatientDto: CreatePatientDto, authUserId: string) {
    const { doctorId, titularId, ...rest } = createPatientDto;
    if (rest.firstName) rest.firstName = formatTitleCase(rest.firstName);
    if (rest.lastName) rest.lastName = formatTitleCase(rest.lastName);
    try {
      const user = await this.usersService.findOne(authUserId);
      if (!user) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'User not found!',
        });
      }

      // LÓGICA DE SEGURIDAD MEJORADA:
      // 1. Si el usuario es Doctor, se asigna a sí mismo automáticamente.
      // 2. Si NO es Doctor (Admin/Secretaria), puede asignar manualmente.
      const doctorProfile = user.doctorProfile;
      let doctor: DoctorEntity | undefined = undefined;

      if (doctorProfile) {
        doctor = doctorProfile;
      } else if (doctorId) {
        doctor = await this.doctorService.findOne(doctorId);
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found!',
          });
        }
      }

      let titular: PatientEntity | undefined = undefined;
      if (titularId) {
        const foundTitular = await this.patientRepository.findOne({
          where: { id: titularId },
        });
        if (foundTitular) {
          titular = foundTitular;
          if (!rest.gerencia && foundTitular.gerencia) {
            rest.gerencia = foundTitular.gerencia;
          }
        }
      }

      const entity = this.patientRepository.create({
        ...rest,
        createdBy: { id: authUserId },
        organization: user.organization,
        ...(doctor ? { doctor } : {}),
        ...(titular ? { titular } : {}),
      } as any);

      const patient = (await this.patientRepository.save(
        entity,
      )) as unknown as PatientEntity;

      if (!patient) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'Patient not created!',
        });
      }

      if (patient) {
        await this.auditoriasService.record(
          user,
          user.organization,
          'CREATE',
          'PACIENTE',
          patient.id,
          `Se registró al paciente ${patient.firstName} ${patient.lastName}`,
        );
      }

      return patient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findAll(paginationDto: PaginationDto, user: UserPayload) {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;
    const { id: userId, systemRole, organizationRole } = user;

    try {
      const qb = this.patientRepository.createQueryBuilder('patient');

      qb.where({ isActive: true })
        .leftJoinAndSelect('patient.titular', 'titular')
        .leftJoin('patient.doctor', 'doctor_alias')
        .leftJoin('doctor_alias.user', 'doctor_user')
        .addSelect(['doctor_alias.id', 'doctor_alias.specialty', 'doctor_user.name']);

      if (paginationDto.search) {
        const words = paginationDto.search.toLowerCase().trim().split(/\s+/);
        words.forEach((word, idx) => {
          const pattern = `%${word}%`;
          const cleanDigits = word.replace(/\D/g, '');
          const cleanPattern = cleanDigits ? `%${cleanDigits}%` : null;

          if (cleanPattern && cleanDigits.length >= 3) {
            qb.andWhere(
              `(LOWER(patient.firstName) LIKE :word_${idx} OR LOWER(patient.lastName) LIKE :word_${idx} OR LOWER(patient.identificationNumber) LIKE :word_${idx} OR patient.identificationNumber LIKE :clean_${idx} OR LOWER(titular.firstName) LIKE :word_${idx} OR LOWER(titular.lastName) LIKE :word_${idx} OR LOWER(titular.identificationNumber) LIKE :word_${idx} OR titular.identificationNumber LIKE :clean_${idx})`,
              { [`word_${idx}`]: pattern, [`clean_${idx}`]: cleanPattern },
            );
          } else {
            qb.andWhere(
              `(LOWER(patient.firstName) LIKE :word_${idx} OR LOWER(patient.lastName) LIKE :word_${idx} OR LOWER(patient.identificationNumber) LIKE :word_${idx} OR LOWER(titular.firstName) LIKE :word_${idx} OR LOWER(titular.lastName) LIKE :word_${idx} OR LOWER(titular.identificationNumber) LIKE :word_${idx})`,
              { [`word_${idx}`]: pattern },
            );
          }
        });
      }

      if (paginationDto.gender) {
        qb.andWhere('patient.gender = :gender', { gender: paginationDto.gender });
      }

      if (paginationDto.gerencia) {
        qb.andWhere('patient.gerencia = :gerencia', { gerencia: paginationDto.gerencia });
      }

      if (paginationDto.patientType) {
        if (paginationDto.patientType === 'TITULAR') {
          qb.andWhere("(patient.patientType = 'TITULAR' OR patient.patientType IS NULL)");
        } else {
          qb.andWhere('patient.patientType = :patientType', {
            patientType: paginationDto.patientType,
          });
        }
      }

      if (paginationDto.relationship) {
        qb.andWhere('patient.relationship = :relationship', {
          relationship: paginationDto.relationship,
        });
      }

      // 1. Filtrado por organización (Obligatorio para todos excepto SUPERADMIN)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      const [data, total] = await qb.take(limit).skip(skip).getManyAndCount();

      const lastPage = Math.ceil(total / limit);

      return {
        data,
        total,
        page,
        limit,
        lastPage,
      };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async findUniqueGerencias() {
    try {
      const result = await this.patientRepository
        .createQueryBuilder('patient')
        .select('DISTINCT(patient.gerencia)', 'gerencia')
        .where('patient.gerencia IS NOT NULL AND patient.isActive = :isActive', { isActive: true })
        .orderBy('patient.gerencia')
        .getRawMany();
      return result.map((r) => r.gerencia);
    } catch (error) {
      ManagerError.createSignatureError(error.message);
    }
  }

  async findOne(id: string, user: UserPayload) {
    const { id: userId, systemRole, organizationRole } = user;
    try {
      const qb = this.patientRepository
        .createQueryBuilder('patient')
        .leftJoinAndSelect('patient.createdBy', 'createdBy_alias')
        .leftJoinAndSelect('patient.doctor', 'doctor_alias')
        .leftJoinAndSelect('doctor_alias.user', 'doctor_user')
        .leftJoinAndSelect(
          'patient.clinicalHistories',
          'clinicalHistories',
          'clinicalHistories.isActive = :isActive',
        )
        .leftJoinAndSelect('clinicalHistories.doctor', 'ch_doctor_info')
        .leftJoinAndSelect('ch_doctor_info.user', 'ch_user_info')
        .leftJoinAndSelect(
          'clinicalHistories.notes',
          'ch_notes',
          'ch_notes.isActive = :isActive',
        )
        .leftJoinAndSelect(
          'patient.appointments',
          'appointments',
          'appointments.isActive = :isActive',
        )
        .leftJoinAndSelect('patient.titular', 'titular')
        .leftJoinAndSelect(
          'patient.familyMembers',
          'familyMembers',
          'familyMembers.isActive = :isActive',
        )
        .where('patient.id = :id AND patient.isActive = :isActive', {
          id,
          isActive: true,
        })
        .addOrderBy('clinicalHistories.createdAt', 'DESC')
        .addOrderBy('ch_notes.createdAt', 'DESC');

      // 1. Filtrado por organización (vía paciente)
      if (systemRole !== SystemRole.SUPERADMIN) {
        qb.andWhere('patient.organization_id = :orgId', {
          orgId: user['organization']?.id,
        });
      }

      // Acceso compartido a nivel de organización.

      const patient = await qb.getOne();

      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      return patient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async update(
    id: string,
    updatePatientDto: UpdatePatientDto,
    user: UserPayload,
  ) {
    const { doctorId, titularId, ...rest } = updatePatientDto;
    if (rest.firstName) rest.firstName = formatTitleCase(rest.firstName);
    if (rest.lastName) rest.lastName = formatTitleCase(rest.lastName);
    try {
      // Verificar existencia y propiedad antes de actualizar
      await this.findOne(id, user);

      let doctor: DoctorEntity | undefined = undefined;
      if (doctorId) {
        doctor = await this.doctorService.findOne(doctorId);
        if (!doctor) {
          throw new ManagerError({
            type: 'NOT_FOUND',
            message: 'Doctor not found!',
          });
        }
      }

      let titular: PatientEntity | null | undefined = undefined;
      if (titularId !== undefined) {
        if (titularId) {
          const foundTitular = await this.patientRepository.findOne({
            where: { id: titularId },
          });
          if (foundTitular) {
            titular = foundTitular;
            if (!rest.gerencia && foundTitular.gerencia) {
              rest.gerencia = foundTitular.gerencia;
            }
          }
        } else {
          titular = null;
        }
      }

      // Preparamos el objeto para actualizar, manejando la relación explícitamente
      const patientToUpdate = await this.patientRepository.preload({
        id,
        ...rest,
        ...(doctor ? { doctor } : {}),
        ...(titular !== undefined ? { titular } : {}),
      } as any);

      if (!patientToUpdate) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      await this.patientRepository.save(patientToUpdate);
      const updatedPatient = await this.findOne(id, user);

      const orgId = user['organization']?.id || updatedPatient?.organization?.id;
      if (updatedPatient && orgId) {
        this.auditoriasService.record(
          { id: user.id },
          { id: orgId },
          'UPDATE',
          'PACIENTE',
          id,
          `Se actualizó la información del paciente ${updatedPatient.firstName} ${updatedPatient.lastName}`,
        );
      }
      return updatedPatient;
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async updateDocuments(
    id: string,
    documents: any[],
    user: UserPayload,
  ) {
    try {
      // Verify patient exists and user has access
      await this.findOne(id, user);

      // Save documents directly to the JSONB column, bypassing DTO validation
      await this.patientRepository.update({ id }, { documents } as any);

      // Return updated patient
      return this.findOne(id, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async remove(id: string, user: UserPayload) {
    try {
      // Verificar existencia y propiedad antes de eliminar
      const patient = await this.findOne(id, user);

      if (!patient) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      const result = await this.patientRepository.update(
        { id, isActive: true },
        { isActive: false },
      );
      if (result.affected && result.affected === 0) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Patient not found',
        });
      }

      const orgId = user['organization']?.id || patient?.organization?.id;
      if (orgId) {
        this.auditoriasService.record(
          { id: user.id },
          { id: orgId },
          'DELETE',
          'PACIENTE',
          id,
          `Se eliminó (desactivó) al paciente ${patient.firstName} ${patient.lastName}`,
        );
      }

      return { ...patient, isActive: false };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async linkFamilyMember(
    titularId: string,
    dto: LinkFamilyMemberDto,
    user: UserPayload,
  ) {
    try {
      if (titularId === dto.memberId) {
        throw new ManagerError({
          type: 'BAD_REQUEST',
          message: 'Un paciente no puede vincularse a sí mismo como familiar.',
        });
      }

      const titular = await this.findOne(titularId, user);
      if (!titular) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Titular no encontrado',
        });
      }

      const member = await this.findOne(dto.memberId, user);
      if (!member) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Familiar no encontrado',
        });
      }

      // Asignar titular y parentesco
      await this.patientRepository.update(dto.memberId, {
        titular: { id: titular.id } as any,
        relationship: dto.relationship,
      });

      const orgId = user['organization']?.id || titular?.organization?.id;
      if (orgId) {
        await this.auditoriasService.record(
          { id: user.id },
          { id: orgId },
          'UPDATE',
          'PACIENTE',
          dto.memberId,
          `Se vinculó al paciente ${member.firstName} ${member.lastName} como familiar (${dto.relationship}) del titular ${titular.firstName} ${titular.lastName}`,
        );
      }

      return await this.findOne(titularId, user);
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async unlinkFamilyMember(
    titularId: string,
    memberId: string,
    user: UserPayload,
  ) {
    try {
      const titular = await this.findOne(titularId, user);
      if (!titular) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Titular no encontrado',
        });
      }

      const member = await this.findOne(memberId, user);
      if (!member) {
        throw new ManagerError({
          type: 'NOT_FOUND',
          message: 'Familiar no encontrado',
        });
      }

      // Limpiar titular y parentesco
      await this.patientRepository.update(memberId, {
        titular: null as any,
        relationship: null as any,
      });

      const orgId = user['organization']?.id || titular?.organization?.id;
      if (orgId) {
        await this.auditoriasService.record(
          { id: user.id },
          { id: orgId },
          'UPDATE',
          'PACIENTE',
          memberId,
          `Se desvinculó al paciente ${member.firstName} ${member.lastName} de la carga familiar del titular ${titular.firstName} ${titular.lastName}`,
        );
      }

      return { success: true, message: 'Familiar desvinculado exitosamente' };
    } catch (error) {
      if (error instanceof Error && 'getStatus' in error) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }
}
