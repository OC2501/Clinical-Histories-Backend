import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { join, extname, basename, resolve } from 'path';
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
    '.svg',
    '.pdf',
    '.doc',
    '.docx',
    '.xls',
    '.xlsx',
    '.txt',
    '.csv',
    '.zip',
    '.rar',
    '.dcm',
  ];

  private readonly allowedMimeTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
    'application/zip',
    'application/x-rar-compressed',
    'application/x-zip-compressed',
    'application/octet-stream',
    'application/dicom',
  ];

  /**
   * Max file size in bytes (25MB)
   */
  private readonly maxFileSize = 25 * 1024 * 1024;

  /**
   * Validates the uploaded file by extension AND MIME type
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

    // Verificar también el MIME type real del archivo (no solo la extensión)
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de archivo no permitido. MIME type recibido: ${file.mimetype}`,
      );
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(
        `El archivo excede el tamaño máximo permitido de ${this.maxFileSize / (1024 * 1024)}MB`,
      );
    }
  }

  /**
   * Sanitizes a filename to prevent path traversal attacks.
   * Uses basename() to strip any directory components.
   */
  private sanitizeFilename(filename: string): string {
    // basename() elimina cualquier prefijo de ruta como '../../' o '../'
    const safe = basename(filename);
    if (!safe || safe === '.' || safe === '..') {
      throw new BadRequestException('Nombre de archivo inválido');
    }
    return safe;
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
   * Deletes a file by filename (sanitized to prevent path traversal)
   */
  deleteFile(filename: string): void {
    const safeName = this.sanitizeFilename(filename);
    const filePath = join(this.uploadPath, safeName);

    // Verificar que el path resuelto siga dentro del directorio de uploads
    const resolvedPath = resolve(filePath);
    const resolvedUploadPath = resolve(this.uploadPath);
    if (!resolvedPath.startsWith(resolvedUploadPath)) {
      throw new BadRequestException('Nombre de archivo inválido');
    }

    if (existsSync(filePath)) {
      unlinkSync(filePath);
    } else {
      throw new NotFoundException('Archivo no encontrado');
    }
  }

  /**
   * Gets the full path on disk for a file (sanitized to prevent path traversal)
   */
  getFilePath(filename: string): string {
    const safeName = this.sanitizeFilename(filename);
    const filePath = join(this.uploadPath, safeName);

    // Verificar que el path resuelto siga dentro del directorio de uploads
    const resolvedPath = resolve(filePath);
    const resolvedUploadPath = resolve(this.uploadPath);
    if (!resolvedPath.startsWith(resolvedUploadPath)) {
      throw new BadRequestException('Nombre de archivo inválido');
    }

    if (!existsSync(filePath)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return filePath;
  }
}
