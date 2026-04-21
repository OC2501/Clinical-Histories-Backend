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
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { DoctorService } from './doctor.service';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { DoctorEntity } from './entities/doctor.entity';

import { UserPayload } from 'src/common/types/users';
import type { UserPayload as IUserPayload } from 'src/common/types/users';

@ApiTags('Doctor')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('doctor')
export class DoctorController {
  constructor(private readonly doctorService: DoctorService) {}

  @Post()
  @ApiOperation({ summary: 'Create a doctor' })
  @ApiResponse({
    status: 201,
    description: 'Doctor created successfully',
    type: DoctorEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  create(
    @Body() createDoctorDto: CreateDoctorDto,
    @CurrentUser() user: IUserPayload,
  ) {
    return this.doctorService.create(createDoctorDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all doctors' })
  @ApiResponse({
    status: 200,
    description: 'Get all doctors',
    type: [DoctorEntity],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.doctorService.findAll(paginationDto, user);
  }

  @Get('dashboard')
  @ApiOperation({ summary: 'Get doctor dashboard data' })
  @ApiResponse({ status: 200, description: 'Doctor dashboard data found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  getDashboard(@CurrentUser() user: any) {
    return this.doctorService.getDashboard(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get doctor by id' })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Doctor found', type: DoctorEntity })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Doctor not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.doctorService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update doctor' })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Doctor updated successfully',
    type: DoctorEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Doctor not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDoctorDto: UpdateDoctorDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.doctorService.update(id, updateDoctorDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete doctor' })
  @ApiParam({
    name: 'id',
    description: 'Doctor ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, description: 'Doctor deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  @ApiResponse({ status: 404, description: 'Doctor not found' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.doctorService.remove(id, user);
  }
}
