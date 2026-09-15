import { Controller, Get, Query } from '@nestjs/common';
import { GeneralReportsService } from './general-reports.service';
import { Auth } from './../common/decorators/auth.decorators';
import { CurrentUser } from './../common/decorators/current-user.decorator';

@Auth()
@Controller('general-reports')
export class GeneralReportsController {
  constructor(private readonly generalReportsService: GeneralReportsService) {}

  @Get('summary')
  getDashboardSummary(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getDashboardSummary(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('specialty-distribution')
  getSpecialtyDistribution(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getSpecialtyDistribution(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('demographics')
  getPatientDemographics(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getPatientDemographics(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('trends')
  getConsultationTrends(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getConsultationTrends(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('top-diagnoses')
  getTopDiagnoses(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getTopDiagnoses(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('gerencias-distribution')
  getGerenciasDistribution(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getGerenciasDistribution(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }

  @Get('appointments-stats')
  getAppointmentsStats(
    @Query('timeframe') timeframe?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @CurrentUser() user?: any,
  ) {
    return this.generalReportsService.getAppointmentsStats(
      timeframe,
      startDate,
      endDate,
      user,
    );
  }
}
