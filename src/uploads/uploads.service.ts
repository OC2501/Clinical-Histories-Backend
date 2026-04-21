import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { join, extname } from 'path';
import { existsSync, unlinkSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadsService {
  private readonly uploadPath = join(process.cwd(), 'uploads');

  /**
   * Allowed file extensions for images and PDFs
   */
  private readonly allowedExtensions = [
    '.jpg',
    '.jpeg',
    '.png',
    '.gif',
    '.webp',
    '.pdf',
  ];

  /**
   * Max file size in bytes (10MB)
   */
  private readonly maxFileSize = 10 * 1024 * 1024;

  /**
   * Validates the uploaded file
   */
  validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No se ha proporcionado ningún archivo');
    }

    const ext = extname(file.originalname).toLowerCase();
    if (!this.allowedExtensions.includes(ext)) {
      throw new BadRequestException(
        `Tipo de archivo no permitido. Extensiones permitidas: ${this.allowedExtensions.join(', ')}`,
      );
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `El archivo excede el tamaño máximo permitido de ${this.maxFileSize / (1024 * 1024)}MB`,
      );
    }
  }

  /**
   * Generates a unique filename preserving the original extension
   */
  generateFilename(file: Express.Multer.File): string {
    const ext = extname(file.originalname).toLowerCase();
    return `${uuidv4()}${ext}`;
  }

  /**
   * Returns the file URL path relative to the API
   */
  getFileUrl(filename: string): string {
    return `/api/uploads/file/${filename}`;
  }

  /**
   * Deletes a file by filename
   */
  deleteFile(filename: string): void {
    const filePath = join(this.uploadPath, filename);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
    } else {
      throw new NotFoundException('Archivo no encontrado');
    }
  }

  /**
   * Gets the full path on disk for a file
   */
  getFilePath(filename: string): string {
    const filePath = join(this.uploadPath, filename);
    if (!existsSync(filePath)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return filePath;
  }
}
