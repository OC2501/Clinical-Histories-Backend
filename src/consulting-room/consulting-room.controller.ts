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
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { Auth } from 'src/common/decorators/auth.decorators';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { CreateConsultingRoomDto } from './dto/create-consulting-room.dto';
import { UpdateConsultingRoomDto } from './dto/update-consulting-room.dto';
import { ConsultingRoomService } from './consulting-room.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Consulting Room')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('consulting-room')
export class ConsultingRoomController {
  constructor(private readonly consultingRoomService: ConsultingRoomService) {}

  @Post()
  @ApiOperation({ summary: 'Create a consulting room' })
  create(
    @Body() createConsultingRoomDto: CreateConsultingRoomDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultingRoomService.create(createConsultingRoomDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all consulting rooms' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultingRoomService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get consulting room by id' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultingRoomService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update consulting room' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateConsultingRoomDto: UpdateConsultingRoomDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultingRoomService.update(id, updateConsultingRoomDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete consulting room' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultingRoomService.remove(id, user);
  }
}
