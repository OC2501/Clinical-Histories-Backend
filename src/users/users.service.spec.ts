import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UserEntity } from './entities/user.entity';
import { Repository } from 'typeorm';
import { UserRole } from 'src/common/enums/roles';
import * as bcrypt from 'bcrypt';
import { ManagerError } from 'src/common/errors/manager.error';

describe('UsersService', () => {
  let service: UsersService;
  let repository: Repository<UserEntity>;

  const mockUser: UserEntity = {
    id: '1',
    email: 'test@test.com',
    password: 'hashedPassword',
    name: 'Test User',
    role: UserRole.ADMIN,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as UserEntity;

  const mockUserRepository = {
    save: jest.fn().mockResolvedValue(mockUser),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue({
      where: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[mockUser], 1]),
      getOne: jest.fn().mockResolvedValue(mockUser),
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(UserEntity),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    repository = module.get<Repository<UserEntity>>(
      getRepositoryToken(UserEntity),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should successfully create a user', async () => {
      const createUserDto = {
        email: 'test@test.com',
        password: 'password123',
        name: 'Test',
        role: UserRole.ADMIN,
      };
      jest
        .spyOn(bcrypt, 'hash')
        .mockImplementation(() => Promise.resolve('hashedPassword'));

      const result = await service.create(createUserDto);

      expect(result).toEqual({
        id: '1',
        email: 'test@test.com',
        name: 'Test User',
        role: UserRole.ADMIN,
        isActive: true,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      expect(repository.save).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return a paginated list of users for ADMIN', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const adminUser = { id: 'admin-id', role: 'ADMIN' };

      const result = await service.findAll(paginationDto, adminUser as any);

      expect(result.data).toEqual([mockUser]);
      expect(result.total).toBe(1);
    });

    it('should throw UNAUTHORIZED for non-admin user', async () => {
      const paginationDto = { page: 1, limit: 10 };
      const regularUser = { id: 'user-id', role: 'USER' };

      await expect(
        service.findAll(paginationDto, regularUser as any),
      ).rejects.toThrow();
    });
  });

  describe('findOne', () => {
    it('should return a user if found', async () => {
      const result = await service.findOne('1', {
        id: '1',
        role: 'USER',
      } as any);
      expect(result).toEqual(mockUser);
    });

    it('should throw NOT_FOUND if user not found', async () => {
      mockUserRepository
        .createQueryBuilder()
        .getOne.mockResolvedValueOnce(null);
      await expect(
        service.findOne('999', { id: 'admin', role: 'ADMIN' } as any),
      ).rejects.toThrow();
    });
  });
});
