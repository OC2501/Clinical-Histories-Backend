import { Controller, Post, Get, Body, UseGuards, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginAuthDto } from './dto/login-auth.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifySecurityAnswersDto } from './dto/verify-security-answers.dto';
import { ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('maintenance-status')
  async getMaintenanceStatus() {
    const active = await this.authService.getMaintenanceStatus();
    return { active };
  }

  @Get('security-questions')
  getSecurityQuestions(@Query('identifier') identifier: string) {
    return this.authService.getSecurityQuestions(identifier);
  }

  @Post('register')
  register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  login(@Body() loginAuthDto: LoginAuthDto) {
    return this.authService.login(loginAuthDto);
  }

  @Post('verify-security-answers')
  verifySecurityAnswers(@Body() verifySecurityAnswersDto: VerifySecurityAnswersDto) {
    return this.authService.verifySecurityAnswers(verifySecurityAnswersDto);
  }

  @Throttle({ default: { limit: 3, ttl: 60000 } }) // Máximo 3 solicitudes por minuto
  @Post('forgot-password')
  forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.forgotPassword(forgotPasswordDto.email);
  }

  @Post('reset-password')
  resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.resetPassword(resetPasswordDto);
  }
}
