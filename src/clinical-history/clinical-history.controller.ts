import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { ClinicalHistoryService } from './clinical-history.service';
import { CreateClinicalHistoryDto } from './dto/create-clinical-history.dto';
import { UpdateClinicalHistoryDto } from './dto/update-clinical-history.dto';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { ClinicalHistoryEntity } from './entities/clinical-history.entity';

@ApiTags('Clinical History')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('clinical-history')
export class ClinicalHistoryController {
  constructor(
    private readonly clinicalHistoryService: ClinicalHistoryService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a clinical history' })
  @ApiResponse({
    status: 201,
    description: 'Clinical history created successfully',
    type: ClinicalHistoryEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  create(
    @Body() createClinicalHistoryDto: CreateClinicalHistoryDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.create(
      createClinicalHistoryDto,
      user.id,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all clinical histories' })
  @ApiResponse({
    status: 200,
    description: 'Get all clinical histories',
    type: [ClinicalHistoryEntity],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get clinical history by id' })
  @ApiParam({
    name: 'id',
    description: 'Clinical History ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Clinical history found',
    type: ClinicalHistoryEntity,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Clinical history not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update clinical history' })
  @ApiParam({
    name: 'id',
    description: 'Clinical History ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Clinical history updated successfully',
    type: ClinicalHistoryEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Clinical history not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClinicalHistoryDto: UpdateClinicalHistoryDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.update(
      id,
      updateClinicalHistoryDto,
      user,
    );
  }

  @Patch(':id/documents')
  @ApiOperation({ summary: 'Update clinical history documents list' })
  @ApiParam({
    name: 'id',
    description: 'Clinical History ID',
    type: 'string',
    format: 'uuid',
  })
  updateDocuments(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('documents') documents: any[],
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.updateDocuments(id, documents, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete clinical history' })
  @ApiParam({
    name: 'id',
    description: 'Clinical History ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Clinical history deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Clinical history not found' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryService.remove(id, user);
  }
}
