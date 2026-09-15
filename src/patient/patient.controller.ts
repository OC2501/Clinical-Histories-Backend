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
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Auth } from 'src/common/decorators/auth.decorators';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { LinkFamilyMemberDto } from './dto/link-family-member.dto';
import { PatientService } from './patient.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { PatientEntity } from './entities/patient.entity';

@ApiTags('Patient')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('patient')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a patient' })
  @ApiResponse({
    status: 201,
    description: 'Patient created successfully',
    type: PatientEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  create(
    @Body() createPatientDto: CreatePatientDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.create(createPatientDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all patients' })
  @ApiResponse({
    status: 200,
    description: 'Get all patients',
    type: [PatientEntity],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.findAll(paginationDto, user);
  }

  @Get('gerencias')
  @ApiOperation({ summary: 'Get all unique gerencias' })
  @ApiResponse({
    status: 200,
    description: 'Get all unique gerencias',
    type: [String],
  })
  findUniqueGerencias() {
    return this.patientService.findUniqueGerencias();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient by id' })
  @ApiParam({
    name: 'id',
    description: 'Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Patient found',
    type: PatientEntity,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update patient' })
  @ApiParam({
    name: 'id',
    description: 'Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Patient updated successfully',
    type: PatientEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePatientDto: UpdatePatientDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.update(id, updatePatientDto, user);
  }

  @Patch(':id/documents')
  @UsePipes(new ValidationPipe({ transform: false, whitelist: false }))
  @ApiOperation({ summary: 'Update patient documents list' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'Documents updated successfully' })
  updateDocuments(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('documents') documents: any[],
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.updateDocuments(id, documents, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete patient' })
  @ApiParam({
    name: 'id',
    description: 'Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Patient deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.remove(id, user);
  }

  @Post(':id/link-family')
  @ApiOperation({ summary: 'Link an existing patient as family member of titular' })
  @ApiParam({
    name: 'id',
    description: 'Titular Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Family member linked successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  linkFamily(
    @Param('id', ParseUUIDPipe) titularId: string,
    @Body() linkFamilyMemberDto: LinkFamilyMemberDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.linkFamilyMember(titularId, linkFamilyMemberDto, user);
  }

  @Delete(':id/unlink-family/:memberId')
  @ApiOperation({ summary: 'Unlink a family member from titular' })
  @ApiParam({
    name: 'id',
    description: 'Titular Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiParam({
    name: 'memberId',
    description: 'Family Member Patient ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Family member unlinked successfully' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  unlinkFamily(
    @Param('id', ParseUUIDPipe) titularId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.patientService.unlinkFamilyMember(titularId, memberId, user);
  }
}
