import { PartialType } from '@nestjs/swagger';
import { CreateClinicalHistoryDto } from './create-clinical-history.dto';

export class UpdateClinicalHistoryDto extends PartialType(
  CreateClinicalHistoryDto,
) {}
