import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';
import { UsersModule } from 'src/users/users.module';
import { MailService } from './mail.service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtService, AuthGuard, RoleGuard, MailService],
  imports: [
    UsersModule,
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '60s' },
    }),
  ],
  exports: [AuthService, AuthGuard, RoleGuard],
})
export class AuthModule {}
