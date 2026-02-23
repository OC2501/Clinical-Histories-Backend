

export class DoctorDashboardDto {
  totalPatients: number;
  todayAppointments: number;
  pendingAppointments: number;
  appointmentsByStatus: Record<string, number>;
  
  constructor(partial: Partial<DoctorDashboardDto>) {
    Object.assign(this, partial);
  }
}