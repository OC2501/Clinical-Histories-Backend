import { PartialType } from '@nestjs/swagger';
import { CreateClinicalHistoryNoteDto } from './create-clinical-history-note.dto';

export class UpdateClinicalHistoryNoteDto extends PartialType(
  CreateClinicalHistoryNoteDto,
) {}
