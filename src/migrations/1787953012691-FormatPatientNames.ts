import { MigrationInterface, QueryRunner } from "typeorm";

export class FormatPatientNames1787953012691 implements MigrationInterface {
    name = 'FormatPatientNames1787953012691'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const patients = await queryRunner.query(`SELECT id, first_name, last_name FROM patients`);
        
        const formatTitleCase = (str: string | null | undefined): string => {
            if (!str) return '';
            return str
                .toLowerCase()
                .trim()
                .split(/\s+/)
                .map((word, idx) => {
                    const prepositions = ['de', 'la', 'las', 'el', 'los', 'y', 'del', 'o', 'a', 'en'];
                    if (prepositions.includes(word) && idx !== 0) return word;
                    return word.charAt(0).toUpperCase() + word.slice(1);
                })
                .join(' ');
        };

        for (const patient of patients) {
            const formattedFirstName = formatTitleCase(patient.first_name);
            const formattedLastName = formatTitleCase(patient.last_name);
            
            await queryRunner.query(
                `UPDATE patients SET first_name = $1, last_name = $2 WHERE id = $3`,
                [formattedFirstName, formattedLastName, patient.id]
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Rollback is not strictly necessary or possible without losing formatting state.
    }
}
