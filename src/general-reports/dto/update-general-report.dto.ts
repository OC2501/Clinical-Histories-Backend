import { PartialType } from '@nestjs/swagger';
import { CreateGeneralReportDto } from './create-general-report.dto';

export class UpdateGeneralReportDto extends PartialType(
  CreateGeneralReportDto,
) {}
