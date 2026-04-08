import { PartialType } from '@nestjs/swagger';
import { CreateConsultingRoomDto } from './create-consulting-room.dto';

export class UpdateConsultingRoomDto extends PartialType(
  CreateConsultingRoomDto,
) {}
