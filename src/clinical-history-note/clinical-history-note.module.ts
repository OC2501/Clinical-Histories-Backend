import { forwardRef, Module } from '@nestjs/common';
import { ClinicalHistoryNoteService } from './clinical-history-note.service';
import { ClinicalHistoryNoteController } from './clinical-history-note.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClinicalHistoryNoteEntity } from './entities/clinical-history-note.entity';
import { ClinicalHistoryModule } from 'src/clinical-history/clinical-history.module';
import { UsersModule } from 'src/users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ClinicalHistoryNoteEntity,
    ]),
    forwardRef(() => ClinicalHistoryModule),
    forwardRef(() => UsersModule),
  ],
  controllers: [ClinicalHistoryNoteController],
  providers: [ClinicalHistoryNoteService],
  exports: [ClinicalHistoryNoteService],
})
export class ClinicalHistoryNoteModule {}
