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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ConsultasService } from './consultas.service';
import { CreateConsultaDto } from './dto/create-consulta.dto';
import { UpdateConsultaDto } from './dto/update-consulta.dto';
import { PaginationDto } from '../common/dtos/pagination.dto';
import { Auth } from '../common/decorators/auth.decorators';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ConsultaEntity } from './entities/consulta.entity';

@ApiTags('Consultas y Chequeos Diarios')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('consultas')
export class ConsultasController {
  constructor(private readonly consultasService: ConsultasService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar una nueva consulta o chequeo diario' })
  @ApiResponse({
    status: 201,
    description: 'Consulta creada exitosamente',
    type: ConsultaEntity,
  })
  create(
    @Body() createConsultaDto: CreateConsultaDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultasService.create(createConsultaDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Obtener todas las consultas paginadas con filtros' })
  @ApiResponse({
    status: 200,
    description: 'Lista paginada de consultas',
    type: [ConsultaEntity],
  })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultasService.findAll(paginationDto, user);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas y KPIs de consultas' })
  @ApiResponse({
    status: 200,
    description: 'Estadísticas globales de consultas y atenciones',
  })
  getStats(@CurrentUser() user: Express.UserPayload) {
    return this.consultasService.getStats(user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener el detalle de una consulta por ID' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la consulta',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Consulta encontrada',
    type: ConsultaEntity,
  })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultasService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar datos de una consulta' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la consulta',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Consulta actualizada con éxito',
    type: ConsultaEntity,
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateConsultaDto: UpdateConsultaDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultasService.update(id, updateConsultaDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (desactivar) una consulta' })
  @ApiParam({
    name: 'id',
    description: 'UUID de la consulta',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Consulta eliminada exitosamente',
  })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.consultasService.remove(id, user);
  }
}
