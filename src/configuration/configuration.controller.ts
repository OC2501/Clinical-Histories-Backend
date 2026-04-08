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
import { CreateConfigurationDto } from './dto/create-configuration.dto';
import { UpdateConfigurationDto } from './dto/update-configuration.dto';
import { ConfigurationService } from './configuration.service';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Configuration')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor) // Aquí podrías agregar interceptores específicos para est a ruta si los necesitas
@Controller('configuration')
export class ConfigurationController {
  constructor(private readonly configurationService: ConfigurationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a configuration' })
  create(
    @Body() createConfigurationDto: CreateConfigurationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.configurationService.create(createConfigurationDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all configurations' })
  async findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return await this.configurationService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get configuration by id' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return await this.configurationService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update configuration' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateConfigurationDto: UpdateConfigurationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.configurationService.update(id, updateConfigurationDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete configuration' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.configurationService.remove(id, user);
  }
}
