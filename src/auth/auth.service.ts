import { Injectable, HttpException } from '@nestjs/common';
import { ConfigurationEntity } from 'src/configuration/entities/configuration.entity';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { LoginAuthDto } from './dto/login-auth.dto';
import { UsersService } from '../users/users.service';
import { ManagerError } from './../common/errors/manager.error';
import { OmitPassword } from '../common/types/users';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { UserEntity } from '../users/entities/user.entity';
import { OrganizationEntity } from '../organization/entities/organization.entity';
import {
  OrganizationPlanType,
  OrganizationRole,
  SystemRole,
} from '../common/enums/roles';
import { DoctorEntity } from '../doctor/entities/doctor.entity';
import { ConsultingRoomEntity } from '../consulting-room/entities/consulting-room.entity';
import { MailService } from './mail.service';
import * as crypto from 'crypto';
import { MoreThan } from 'typeorm';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
    private readonly mailService: MailService,
  ) {}

  async register(registerDto: RegisterDto) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Verificar que el usuario no exista
      const existingUser = await queryRunner.manager.findOne(UserEntity, {
        where: { email: registerDto.email },
      });
      if (existingUser) {
        throw new ManagerError({
          type: 'CONFLICT',
          message: 'User with this email already exists',
        });
      }

      // 2. Obtener u Obtener/Crear la Organización por defecto "Clínica Hidroven"
      const defaultOrgId = 'd3b07384-d113-4ec5-a587-3d16fa1f2115';
      let savedOrg = await queryRunner.manager.findOne(OrganizationEntity, {
        where: { id: defaultOrgId },
      });

      if (!savedOrg) {
        savedOrg = await queryRunner.manager.findOne(OrganizationEntity, {
          where: { name: 'Clínica Hidroven' },
        });
      }

      if (!savedOrg) {
        const organization = new OrganizationEntity();
        organization.id = defaultOrgId;
        organization.name = 'Clínica Hidroven';
        organization.type = 'Clínica General';
        organization.size = '+50 médicos';
        organization.planType = OrganizationPlanType.CLINIC;
        organization.allowAdminAudit = true;
        savedOrg = await queryRunner.manager.save(organization);
      }

      // 3. Crear el Usuario
      const user = new UserEntity();
      user.email = registerDto.email;
      user.password = await bcrypt.hash(registerDto.password, 10);
      user.name = registerDto.name;
      user.systemRole = SystemRole.USER;
      user.organization = savedOrg;

      // Definir rol en la organización (usar el enviado por el frontend o por defecto DOCTOR)
      user.organizationRole = registerDto.organizationRole || OrganizationRole.DOCTOR;

      const savedUser = await queryRunner.manager.save(user);

      // Si es un médico (Independiente siempre es médico, Clínica puede crear como Administrador o Médico)
      if (
        registerDto.planType === OrganizationPlanType.INDEPENDENT ||
        user.organizationRole === OrganizationRole.DOCTOR ||
        user.organizationRole === OrganizationRole.MEDICAL_DIRECTOR
      ) {
        const doctor = new DoctorEntity();
        doctor.user = savedUser;
        doctor.organization = savedOrg;
        await queryRunner.manager.save(doctor);
      }

      // 4. Crear un Consultorio por defecto
      const consultingRoom = new ConsultingRoomEntity();
      consultingRoom.nombre =
        registerDto.planType === OrganizationPlanType.INDEPENDENT
          ? `Consultorio ${registerDto.name}`
          : 'Consultorio Principal';
      consultingRoom.organization = savedOrg;
      consultingRoom.user = savedUser;
      await queryRunner.manager.save(consultingRoom);

      await queryRunner.commitTransaction();

      const { password, ...userWithoutPassword } = savedUser;
      return userWithoutPassword;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof ManagerError) throw error;
      throw new ManagerError({
        type: 'INTERNAL_SERVER_ERROR',
        message: error.message || 'Error registering user',
      });
    } finally {
      await queryRunner.release();
    }
  }

  async login(
    loginAuthDto: LoginAuthDto,
  ): Promise<{ user: OmitPassword; token: string }> {
    const { email, password } = loginAuthDto;
    try {
      const user = await this.dataSource.getRepository(UserEntity).findOne({
        where: [
          { email, isActive: true },
          { username: email, isActive: true },
        ],
        relations: ['doctorProfile', 'organization'], // Incluir organización
      });

      if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new ManagerError({
          type: 'BAD_REQUEST',
          message: 'Credencials not valid!',
        });
      }

      if (user.systemRole !== SystemRole.SUPERADMIN) {
        const config = await this.dataSource.getRepository(ConfigurationEntity).findOne({
          where: { clave: 'maintenance_mode', isActive: true },
        });
        if (config && config.valor && config.valor.active === true) {
          throw new HttpException('El sistema está en mantenimiento. Solo el Superadmin tiene acceso.', 503);
        }
      }
      const { password: destructuring, ...rest } = user;
      // El secret es tomado del JwtModule.registerAsync (ConfigService)
      const token = this.jwtService.sign(rest);
      if (!token) {
        throw new ManagerError({
          type: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
        });
      }
      return { user: rest, token };
    } catch (error) {
      if (error instanceof ManagerError) throw error;
      ManagerError.createSignatureError(error.message);
    }
  }

  async forgotPassword(email: string) {
    const user = await this.dataSource.getRepository(UserEntity).findOne({
      where: { email, isActive: true },
    });

    if (!user) {
      // Por seguridad, no revelamos si el usuario existe
      return { message: 'Si el correo está registrado, recibirá un enlace en breve' };
    }

    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hora

    await this.dataSource.getRepository(UserEntity).save(user);

    try {
      await this.mailService.sendPasswordResetEmail(user.email, token, user.name);
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await this.dataSource.getRepository(UserEntity).save(user);
      throw new ManagerError({
        type: 'INTERNAL_SERVER_ERROR',
        message: 'Error enviando el correo',
      });
    }

    return { message: 'Si el correo está registrado, recibirá un enlace en breve' };
  }

  async resetPassword(resetPasswordDto: { token: string; password: string }) {
    const { token, password } = resetPasswordDto;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await this.dataSource.getRepository(UserEntity).findOne({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: MoreThan(new Date()),
      },
    });

    if (!user) {
      throw new ManagerError({
        type: 'BAD_REQUEST',
        message: 'Token inválido o expirado',
      });
    }

    const newPasswordHash = await bcrypt.hash(password, 10);
    
    await this.dataSource.getRepository(UserEntity).update(user.id, {
      password: newPasswordHash,
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
    });

    return { message: 'Contraseña actualizada con éxito' };
  }

  async getSecurityQuestions(identifier: string) {
    const user = await this.dataSource.getRepository(UserEntity).findOne({
      where: [
        { email: identifier, isActive: true },
        { username: identifier, isActive: true },
      ],
    });

    if (!user) {
      throw new ManagerError({
        type: 'NOT_FOUND',
        message: 'Usuario no encontrado',
      });
    }

    if (!user.securityQuestion1 || !user.securityQuestion2) {
      throw new ManagerError({
        type: 'BAD_REQUEST',
        message: 'El usuario no tiene configuradas las preguntas de seguridad',
      });
    }

    return {
      question1: user.securityQuestion1,
      question2: user.securityQuestion2,
    };
  }

  async verifySecurityAnswers(dto: import('./dto/verify-security-answers.dto').VerifySecurityAnswersDto) {
    const user = await this.dataSource.getRepository(UserEntity)
      .createQueryBuilder('user')
      .where('(user.email = :identifier OR user.username = :identifier) AND user.is_active = true', { identifier: dto.identifier })
      .addSelect('user.securityAnswer1')
      .addSelect('user.securityAnswer2')
      .getOne();

    if (!user) {
      throw new ManagerError({
        type: 'NOT_FOUND',
        message: 'Usuario no encontrado',
      });
    }

    if (!user.securityQuestion1 || !user.securityAnswer1 || !user.securityQuestion2 || !user.securityAnswer2) {
      throw new ManagerError({
        type: 'BAD_REQUEST',
        message: 'El usuario no tiene configuradas las preguntas de seguridad',
      });
    }

    const isAnswer1Correct = await bcrypt.compare(
      dto.answer1.toLowerCase().trim(),
      user.securityAnswer1,
    );

    const isAnswer2Correct = await bcrypt.compare(
      dto.answer2.toLowerCase().trim(),
      user.securityAnswer2,
    );

    if (!isAnswer1Correct || !isAnswer2Correct) {
      throw new ManagerError({
        type: 'BAD_REQUEST',
        message: 'Las respuestas de seguridad no son correctas',
      });
    }

    if (dto.action === 'password') {
      const token = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      user.resetPasswordToken = hashedToken;
      user.resetPasswordExpires = new Date(Date.now() + 600000); // 10 minutos
      await this.dataSource.getRepository(UserEntity).save(user);

      return { token };
    } else if (dto.action === 'username') {
      return { username: user.username };
    } else if (dto.action === 'email') {
      return { email: user.email };
    }
  }

  async getMaintenanceStatus(): Promise<boolean> {
    const config = await this.dataSource.getRepository(ConfigurationEntity).findOne({
      where: { clave: 'maintenance_mode', isActive: true },
    });
    return config?.valor?.active === true;
  }
}
