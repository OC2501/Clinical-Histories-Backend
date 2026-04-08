import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { CreateAuthDto } from './dto/create-auth.dto';
import { LoginAuthDto } from './dto/login-auth.dto';
import { UsersService } from '../users/users.service';
import { ManagerError } from './../common/errors/manager.error';
import { OmitPassword } from '../common/types/users';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async register(createAuthDto: CreateAuthDto) {
    try {
      const user = await this.usersService.create(createAuthDto as any);
      return user;
    } catch (error) {
      if (error instanceof ManagerError) throw error;
      throw new ManagerError({
        type: 'INTERNAL_SERVER_ERROR',
        message: 'Error registering user',
      });
    }
  }

  async login(
    loginAuthDto: LoginAuthDto,
  ): Promise<{ user: OmitPassword; token: string }> {
    const { email, password } = loginAuthDto;
    try {
      const user = await this.usersService.findOneByEmail(email);

      if (!user || !(await bcrypt.compare(password, user.password))) {
        throw new ManagerError({
          type: 'BAD_REQUEST',
          message: 'Credencials not valid!',
        });
      }
      const { password: destructuring, ...rest } = user;
      const token = this.jwtService.sign(rest, {
        secret: process.env.JWT_SECRET,
      });
      if (!token) {
        throw new ManagerError({
          type: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
        });
      }
      return { user: rest, token };
    } catch (error) {
      ManagerError.createSignatureError(error.message);
      throw new ManagerError({
        type: 'UNAUTHORIZED',
        message: 'Login failed',
      });
    }
  }
}
