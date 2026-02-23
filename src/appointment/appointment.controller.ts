import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseUUIDPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { AppointmentService } from './appointment.service';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Appointment')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('appointment')
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  @Post()
  @ApiOperation({ summary: 'Create an appointment' })
  create(@Body() createAppointmentDto: CreateAppointmentDto, @CurrentUser() user: Express.UserPayload) {
    return this.appointmentService.create(createAppointmentDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all appointments' })
  findAll(@Query() paginationDto: PaginationDto, @CurrentUser() user: Express.UserPayload) {
    return this.appointmentService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get appointment by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.appointmentService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update appointment' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateAppointmentDto: UpdateAppointmentDto, @CurrentUser() user: Express.UserPayload) {
    return this.appointmentService.update(id, updateAppointmentDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete appointment' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.appointmentService.remove(id, user);
  }
}