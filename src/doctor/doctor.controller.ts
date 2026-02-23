import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseUUIDPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { UpdateDoctorDto } from './dto/update-doctor.dto';
import { DoctorService } from './doctor.service';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Doctor')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('doctor')
export class DoctorController {
  constructor(private readonly doctorService: DoctorService) {}

  @Post()
  @ApiOperation({ summary: 'Create a doctor' })
  create(@Body() createDoctorDto: CreateDoctorDto, @CurrentUser() user: Express.UserPayload) {
    return this.doctorService.create(createDoctorDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all doctors' })
  findAll(@Query() paginationDto: PaginationDto, @CurrentUser() user: Express.UserPayload) {
    return this.doctorService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get doctor by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.doctorService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update doctor' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateDoctorDto: UpdateDoctorDto, @CurrentUser() user: Express.UserPayload) {
    return this.doctorService.update(id, updateDoctorDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete doctor' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.doctorService.remove(id, user);
  }
}