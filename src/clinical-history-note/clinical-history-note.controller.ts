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
import { ClinicalHistoryNoteService } from './clinical-history-note.service';
import { CreateClinicalHistoryNoteDto } from './dto/create-clinical-history-note.dto';
import { UpdateClinicalHistoryNoteDto } from './dto/update-clinical-history-note.dto';
import { PaginationDto } from 'src/common/dtos/pagination.dto';
import { Auth } from 'src/common/decorators/auth.decorators';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Clinical History Note')
@ApiBearerAuth()
@Auth()
@UseInterceptors(ClassSerializerInterceptor)
@Controller('clinical-history-note')
export class ClinicalHistoryNoteController {
  constructor(
    private readonly clinicalHistoryNoteService: ClinicalHistoryNoteService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a clinical history note' })
  create(
    @Body() createClinicalHistoryNoteDto: CreateClinicalHistoryNoteDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryNoteService.create(
      createClinicalHistoryNoteDto,
      user,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all clinical history notes' })
  findAll(
    @Query() paginationDto: PaginationDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryNoteService.findAll(paginationDto, user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get clinical history note by id' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryNoteService.findOne(id, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update clinical history note' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateClinicalHistoryNoteDto: UpdateClinicalHistoryNoteDto,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryNoteService.update(
      id,
      updateClinicalHistoryNoteDto,
      user,
    );
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete clinical history note' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: Express.UserPayload,
  ) {
    return this.clinicalHistoryNoteService.remove(id, user);
  }
}
