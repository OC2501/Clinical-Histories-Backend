import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../common/config/base.entity';
import { DoctorEntity } from '../../doctor/entities/doctor.entity';
import { OrganizationEntity } from '../../organization/entities/organization.entity';

@Entity('specialty_templates')
export class SpecialtyTemplateEntity extends BaseEntity {
  @Column()
  name: string; // "Historia Clínica Neumonológica"

  @Column()
  specialty: string; // "NEUMONOLOGIA"

  @Column({ type: 'jsonb' })
  estructura: {
    secciones: Array<{
      titulo: string;
      campos: Array<{
        id: string;
        label: string;
        tipo:
          | 'text'
          | 'textarea'
          | 'number'
          | 'select'
          | 'radio'
          | 'checkbox'
          | 'date'
          | 'rich-text';
        opciones?: string[]; // para select/radio
        required: boolean;
        placeholder?: string;
        layout?: 'full' | 'half' | 'third'; // para el grid de shadcn
      }>;
    }>;
  };

  @ManyToOne(() => DoctorEntity, (doctor) => doctor.specialtyTemplates)
  @JoinColumn({ name: 'doctorId' })
  doctor: DoctorEntity;

  @ManyToOne(() => OrganizationEntity, (org) => org.specialties, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: OrganizationEntity;
}
