import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Res,
  UploadedFile,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import type { Response } from 'express';
import { UploadsService } from './uploads.service';
import { Auth } from 'src/common/decorators/auth.decorators';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { join, extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

import { PublicAccess } from 'src/auth/decorators/public.decorator';

const multerOptions = {
  storage: diskStorage({
    destination: join(process.cwd(), 'uploads'),
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB
  },
};

@ApiTags('Uploads')
@ApiBearerAuth()
@Auth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('file')
  @ApiOperation({ summary: 'Subir un archivo (imagen o PDF)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', multerOptions))
  uploadFile(@UploadedFile() file: Express.Multer.File) {
    this.uploadsService.validateFile(file);
    return {
      message: 'Archivo subido exitosamente',
      filename: file.filename,
      originalname: file.originalname,
      size: file.size,
      url: this.uploadsService.getFileUrl(file.filename),
    };
  }

  @Post('files')
  @ApiOperation({ summary: 'Subir múltiples archivos (imágenes o PDFs)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        files: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    },
  })
  @UseInterceptors(FilesInterceptor('files', 10, multerOptions))
  uploadFiles(@UploadedFiles() files: Express.Multer.File[]) {
    return files.map((file) => {
      this.uploadsService.validateFile(file);
      return {
        message: 'Archivo subido exitosamente',
        filename: file.filename,
        originalname: file.originalname,
        size: file.size,
        url: this.uploadsService.getFileUrl(file.filename),
      };
    });
  }

  @PublicAccess()
  @Get('file/:filename')
  @ApiOperation({ summary: 'Obtener un archivo por nombre' })
  getFile(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = this.uploadsService.getFilePath(filename);
    return res.sendFile(filePath);
  }

  @Delete('file/:filename')
  @ApiOperation({ summary: 'Eliminar un archivo por nombre' })
  deleteFile(@Param('filename') filename: string) {
    this.uploadsService.deleteFile(filename);
    return { message: 'Archivo eliminado exitosamente' };
  }
}
