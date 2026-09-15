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
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { ScheduleService } from './schedule.service';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Schedule')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a schedule' })
  @Auth('OWNER', 'MEDICAL_DIRECTOR', 'ADMIN', 'SECRETARY')
  create(
    @Body() createScheduleDto: CreateScheduleDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.scheduleService.create(createScheduleDto, user);
  }

  @Get()
  @ApiOperation({ summary: 'Get all schedules' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.scheduleService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get schedule by id' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.scheduleService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update schedule' })
  @Auth('OWNER', 'MEDICAL_DIRECTOR', 'ADMIN', 'SECRETARY')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateScheduleDto: UpdateScheduleDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.scheduleService.update(id, updateScheduleDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete schedule' })
  @Auth('OWNER', 'MEDICAL_DIRECTOR', 'ADMIN', 'SECRETARY')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.scheduleService.remove(id, user);
  }
}
