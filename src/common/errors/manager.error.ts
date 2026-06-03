import { HttpException, HttpStatus } from '@nestjs/common';

export class ManagerError extends Error {
  constructor({
    type,
    message,
  }: {
    type: keyof typeof HttpStatus;
    message: string;
  }) {
    super(`${type} :: ${message}`);
  }

  static createSignatureError(message: string): never {
    let name: string = 'INTERNAL_SERVER_ERROR';
    let description: string = message;

    // Detectar conflictos comunes de BD
    if (message.includes('duplicate key value') || message.includes('23505')) {
      name = 'CONFLICT';
      description = 'El registro ya existe (valor duplicado)';
    } else {
      const parts = message.split(' :: ');
      if (parts.length > 1) {
        name = parts[0];
        description = parts[1];
      }
    }

    const statusCode =
      HttpStatus[name] !== undefined
        ? HttpStatus[name]
        : HttpStatus.INTERNAL_SERVER_ERROR;

    throw new HttpException(
      {
        error: name,
        statusCode: statusCode,
        message: description,
      },
      statusCode,
      {
        cause: new Error(message),
      },
    );
  }
}
