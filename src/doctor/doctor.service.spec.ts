import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DoctorService } from './doctor.service';
import { DoctorEntity } from './entities/doctor.entity';
import { Repository } from 'typeorm';
import { UsersService } from 'src/users/users.service';
import { PatientEntity } from 'src/patient/entities/patient.entity';
import { AppointmentEntity } from 'src/appointment/entities/appointment.entity';
import { UserRole } from 'src/common/enums/roles';

describe('DoctorService', () => {
  let service: DoctorService;
  let repository: Repository<DoctorEntity>;

  const mockDoctor = {
    id: 'doc-1',
    user: { id: 'user-1' },
    isActive: true,
  };

  const mockDoctorRepository = {
    findOne: jest.fn().mockResolvedValue(mockDoctor),
    createQueryBuilder: jest.fn(),
    manager: {
      createQueryBuilder: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(5),
        clone: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest
          .fn()
          .mockResolvedValue([{ status: 'SCHEDULED', count: '3' }]),
      }),
    },
  };

  const mockUsersService = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DoctorService,
        {
          provide: getRepositoryToken(DoctorEntity),
          useValue: mockDoctorRepository,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    service = module.get<DoctorService>(DoctorService);
    repository = module.get<Repository<DoctorEntity>>(
      getRepositoryToken(DoctorEntity),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDashboard', () => {
    it('should return correct dashboard data for a doctor', async () => {
      const userPayload = { id: 'user-1', role: 'DOCTOR' };

      const result = await service.getDashboard(userPayload as any);

      expect(result.data.totalPatients).toBe(5);
      expect(result.data.appointmentsByStatus).toEqual({ SCHEDULED: 3 });
      expect(mockDoctorRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { user: { id: 'user-1' }, isActive: true },
        }),
      );
    });

    it('should return global stats for an admin', async () => {
      const userPayload = { id: 'admin-1', role: 'ADMIN' };

      const result = await service.getDashboard(userPayload as any);

      expect(result.data.totalPatients).toBe(5);
      expect(mockDoctorRepository.findOne).not.toHaveBeenCalled();
    });
  });
});
