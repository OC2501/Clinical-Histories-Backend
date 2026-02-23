import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  HttpException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { OmitPassword } from '../../common/types/users'; 
import { UsersService } from '../../users/users.service';
// ManagerError is not used here to produce HTTP responses; use HttpExceptions directly
import { ApiOneResponse } from './../../common/interfaces/api-response.interface';
import { UserEntity } from './../../users/entities/user.entity';

const UNAUTHORIZED_ERROR = new UnauthorizedException('Unauthorized!');

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);
    if (!token) {
      throw UNAUTHORIZED_ERROR;
    }
    
    try {
      const payload = await this.verifyToken(token);

      await this.getUser(payload.id);

      request['user'] = payload;
      return true;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new UnauthorizedException('Unauthorized!');
    }
  }

  private async verifyToken(token: string): Promise<OmitPassword> {
    const payload = await this.jwtService.verifyAsync<OmitPassword>(token, {
      secret: process.env.JWT_SECRET,
    });
    if (!payload.id) {
      throw new UnauthorizedException('Invalid token!');
    }
    return payload;
  }

  private async getUser(userId: string) {
    const user = await this.usersService.findOne(userId);
    if (!user) {
      throw UNAUTHORIZED_ERROR;
    }
    return user;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}