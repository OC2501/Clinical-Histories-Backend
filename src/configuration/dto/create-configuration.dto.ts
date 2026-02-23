import { IsNotEmpty, IsObject, IsOptional, IsString } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateConfigurationDto {

    @ApiProperty({ example: 'theme_settings', description: 'Clave única de la configuración' })
    @IsString()
    @IsNotEmpty()
    clave: string;

    @ApiProperty({ example: { mode: 'dark', fontSize: 14 }, description: 'Valor de la configuración (Objeto JSON)' })
    @IsObject() 
    @IsNotEmpty()
    valor: any; 

    @ApiPropertyOptional({ example: 'Configuración del tema de usuario', description: 'Descripción opcional' })
    @IsString()    
    @IsOptional()
    descripcion?: string;

    @ApiProperty({ example: 'uuid-del-usuario', description: 'ID del usuario dueño de la configuración' })
    @IsString()    
    @IsNotEmpty()
    userId: string;
    
}

