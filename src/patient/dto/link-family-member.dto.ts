import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { RelationshipType } from '../../common/enums/patient-type';

export class LinkFamilyMemberDto {
  @ApiProperty({
    description: 'ID of the patient to link as family member',
    format: 'uuid',
    example: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  })
  @IsUUID()
  @IsNotEmpty()
  memberId: string;

  @ApiProperty({
    enum: RelationshipType,
    description: 'Relationship with the titular',
    example: RelationshipType.CONYUGE,
  })
  @IsEnum(RelationshipType)
  @IsNotEmpty()
  relationship: RelationshipType;
}
