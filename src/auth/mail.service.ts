import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('MAIL_HOST'),
      port: this.configService.get<number>('MAIL_PORT'),
      auth: {
        user: this.configService.get<string>('MAIL_USER'),
        pass: this.configService.get<string>('MAIL_PASS'),
      },
    });
  }

  async sendPasswordResetEmail(to: string, token: string, userName: string) {
    const resetUrl = `${this.configService.get<string>('FRONTEND_URL')}/reset-password/${token}`;
    
    const mailOptions = {
      from: `"EHR System Support" <${this.configService.get<string>('MAIL_FROM')}>`,
      to,
      subject: 'Restablecer su contraseña - EHR System',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <h2 style="color: #2563eb; text-align: center;">EHR System</h2>
          <p>Hola, <strong>${userName}</strong>,</p>
          <p>Hemos recibido una solicitud para restablecer la contraseña de su cuenta en EHR System.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Restablecer Contraseña
            </a>
          </div>
          <p>Este enlace expirará en 1 hora. Si no solicitó este cambio, puede ignorar este correo de forma segura.</p>
          <hr style="border: 0; border-top: 1px solid #eeeeee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666666; text-align: center;">
            Este es un correo automático, por favor no responda a este mensaje.
          </p>
        </div>
      `,
    };

    await this.transporter.sendMail(mailOptions);
  }
}
