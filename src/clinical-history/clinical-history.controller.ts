import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseUUIDPipe, UseInterceptors, ClassSerializerInterceptor } from '@nestjs/common';
import { ClinicalHistoryService } from './clinical-history.service';
import { CreateClinicalHistoryDto } from './dto/create-clinical-history.dto';
import { UpdateClinicalHistoryDto } from './dto/update-clinical-history.dto';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Clinical History')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('clinical-history')
export class ClinicalHistoryController {
  constructor(private readonly clinicalHistoryService: ClinicalHistoryService) {}

  @Post()
  @ApiOperation({ summary: 'Create a clinical history' })
  create(@Body() createClinicalHistoryDto: CreateClinicalHistoryDto, @CurrentUser() user: Express.UserPayload) {
    return this.clinicalHistoryService.create(createClinicalHistoryDto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get all clinical histories' })
  findAll( @Query() paginationDto: PaginationDto, @CurrentUser() user: Express.UserPayload) {
    return this.clinicalHistoryService.findAll(paginationDto, user);
  } 

  @Get(':id')
  @ApiOperation({ summary: 'Get clinical history by id' })
  findOne(@Param('id') id: string, @CurrentUser() user: Express.UserPayload) {
    return this.clinicalHistoryService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update clinical history' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateClinicalHistoryDto: UpdateClinicalHistoryDto, @CurrentUser() user: Express.UserPayload) {
    return this.clinicalHistoryService.update(id, updateClinicalHistoryDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete clinical history' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: Express.UserPayload) {
    return this.clinicalHistoryService.remove(id, user);
  }
}
