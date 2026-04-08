import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Query,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { SpecialtyService } from './specialty.service';
import { CreateSpecialtyDto } from './dto/create-specialty.dto';
import { UpdateSpecialtyDto } from './dto/update-specialty.dto';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Specialty')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('specialty')
export class SpecialtyController {
  constructor(private readonly specialtyService: SpecialtyService) {}

  @Post()
  @ApiOperation({ summary: 'Create a specialty' })
  create(
    @Body() createSpecialtyDto: CreateSpecialtyDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.create(createSpecialtyDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all specialties' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get specialty by id' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.findOne(id, user);
  }

  @Get('specialty/:specialty')
  @ApiOperation({ summary: 'Get specialty by name' })
  findBySpecialty(
    @Param('specialty') specialty: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.findBySpecialty(specialty, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update specialty' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateSpecialtyDto: UpdateSpecialtyDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.update(id, updateSpecialtyDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete specialty' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.specialtyService.remove(id, user);
  }
}
