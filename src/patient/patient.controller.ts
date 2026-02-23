import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseUUIDPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Auth } from 'src/common/decorators/auth.decorators';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { PatientService } from './patient.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Patient')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('patient')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a patient' })
  create(@Body() createPatientDto: CreatePatientDto, @CurrentUser() user: Express.UserPayload) {
    return this.patientService.create(createPatientDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all patients' })
  findAll(@Query() paginationDto: PaginationDto, @CurrentUser() user: Express.UserPayload) {
    return this.patientService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.patientService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update patient' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updatePatientDto: UpdatePatientDto, @CurrentUser() user: Express.UserPayload) {
    return this.patientService.update(id, updatePatientDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete patient' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.patientService.remove(id, user);
  }
}