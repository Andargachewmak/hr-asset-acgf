import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/api'
import type { EmployeeStatus, LeaveStatus, CandidateStage, CompanyResourceCategory, CarRequestStatus, DriverStatus, FuelPurchaseFormStatus, HallRentalStatus } from '@/types'

// ─── Query Keys ──────────────────────────────────────────────────────────────
export const QK = {
  dashboard: ['dashboard'] as const,
  employees: (filters?: object) => ['employees', filters] as const,
  employee: (id: string) => ['employee', id] as const,
  leaveRequests: (filters?: object) => ['leave-requests', filters] as const,
  attendance: (date?: string) => ['attendance', date] as const,
  jobPostings: (filters?: object) => ['job-postings', filters] as const,
  candidates: (jobId?: string) => ['candidates', jobId] as const,
  payroll: (period?: string) => ['payroll', period] as const,
  performanceReviews: (filters?: object) => ['performance-reviews', filters] as const,
  goals: (employeeId?: string) => ['goals', employeeId] as const,
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
export function useDashboard(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QK.dashboard,
    queryFn: api.fetchDashboardStats,
    staleTime: 60_000,
    enabled: options?.enabled ?? true,
  })
}

// ─── Employees ───────────────────────────────────────────────────────────────
export function useEmployees(filters?: { department?: string; status?: EmployeeStatus; search?: string }) {
  return useQuery({
    queryKey: QK.employees(filters),
    queryFn: () => api.fetchEmployees(filters),
    staleTime: 30_000,
  })
}

export function useEmployee(id: string) {
  return useQuery({
    queryKey: QK.employee(id),
    queryFn: () => api.fetchEmployee(id),
    enabled: !!id,
  })
}

export function useCreateEmployee() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  })
}

export function useUpdateEmployee() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateEmployee>[1] }) =>
      api.updateEmployee(id, updates),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['employees'] })
      qc.invalidateQueries({ queryKey: QK.employee(id) })
    },
  })
}

export function useDeleteEmployee() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  })
}

// ─── Company Resources ─────────────────────────────────────────────────────────
export function useCompanyResources(filters?: { category?: CompanyResourceCategory; search?: string }) {
  return useQuery({
    queryKey: ['company-resources', filters],
    queryFn: () => api.fetchCompanyResources(filters),
    staleTime: 15_000,
  })
}
export function useCreateCompanyResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createCompanyResource,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company-resources'] }),
  })
}
export function useUpdateCompanyResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateCompanyResource>[1] }) =>
      api.updateCompanyResource(id, updates),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company-resources'] }),
  })
}
export function useDeleteCompanyResource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCompanyResource,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['company-resources'] }),
  })
}

// ─── Car Requests ──────────────────────────────────────────────────────────────
export function useCarRequests(filters?: { status?: CarRequestStatus }) {
  return useQuery({
    queryKey: ['car-requests', filters],
    queryFn: () => api.fetchCarRequests(filters),
    staleTime: 10_000,
  })
}
export function useAvailableVehicles(departure_at?: string, return_at?: string) {
  return useQuery({
    queryKey: ['available-vehicles', departure_at, return_at],
    queryFn: () => api.fetchAvailableVehicles(departure_at!, return_at!),
    enabled: !!departure_at && !!return_at,
    staleTime: 5_000,
  })
}
export function useCreateCarRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createCarRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['car-requests'] })
      qc.invalidateQueries({ queryKey: ['available-vehicles'] })
    },
  })
}
export function useUpdateCarRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateCarRequest>[1] }) =>
      api.updateCarRequest(id, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['car-requests'] })
      qc.invalidateQueries({ queryKey: ['available-vehicles'] })
    },
  })
}
export function useDeleteCarRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCarRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['car-requests'] }),
  })
}

// ─── Drivers ────────────────────────────────────────────────────────────────
export function useDrivers(filters?: { status?: DriverStatus; search?: string }) {
  return useQuery({
    queryKey: ['drivers', filters],
    queryFn: () => api.fetchDrivers(filters),
    staleTime: 15_000,
  })
}
export function useCreateDriver() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createDriver,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['drivers'] }),
  })
}
export function useUpdateDriver() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateDriver>[1] }) =>
      api.updateDriver(id, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
    },
  })
}
export function useDeleteDriver() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteDriver,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['drivers'] })
      qc.invalidateQueries({ queryKey: ['vehicles'] })
    },
  })
}

// ─── Vehicles (fleet registry, read-only view with resolved driver) ─────────
export function useVehicles() {
  return useQuery({
    queryKey: ['vehicles'],
    queryFn: api.fetchVehicles,
    staleTime: 15_000,
  })
}

// ─── Car Trip / Fuel Logs ────────────────────────────────────────────────────
export function useCarTripLogs(filters?: { car_request_id?: string }) {
  return useQuery({
    queryKey: ['car-trip-logs', filters],
    queryFn: () => api.fetchCarTripLogs(filters),
    staleTime: 10_000,
  })
}
export function useCreateCarTripLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createCarTripLog,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['car-trip-logs'] }),
  })
}
export function useUpdateCarTripLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateCarTripLog>[1] }) =>
      api.updateCarTripLog(id, updates),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['car-trip-logs'] }),
  })
}
export function useDeleteCarTripLog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCarTripLog,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['car-trip-logs'] }),
  })
}

// ─── Telebirr Fuel Purchase Forms ─────────────────────────────────────────────
export function useFuelPurchaseForms(filters?: { status?: FuelPurchaseFormStatus }) {
  return useQuery({
    queryKey: ['fuel-purchase-forms', filters],
    queryFn: () => api.fetchFuelPurchaseForms(filters),
    staleTime: 10_000,
  })
}
export function useCreateFuelPurchaseForm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createFuelPurchaseForm,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel-purchase-forms'] }),
  })
}
export function useUpdateFuelPurchaseForm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateFuelPurchaseForm>[1] }) =>
      api.updateFuelPurchaseForm(id, updates),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel-purchase-forms'] }),
  })
}
export function useDeleteFuelPurchaseForm() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteFuelPurchaseForm,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel-purchase-forms'] }),
  })
}

// ─── Leave ────────────────────────────────────────────────────────────────────
export function useLeaveRequests(filters?: { status?: LeaveStatus; employee_id?: string }) {
  return useQuery({
    queryKey: QK.leaveRequests(filters),
    queryFn: () => api.fetchLeaveRequests(filters),
    staleTime: 15_000,
  })
}

export function useUpdateLeaveStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status, approved_by }: { id: string; status: LeaveStatus; approved_by?: string }) =>
      api.updateLeaveStatus(id, status, approved_by),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave-requests'] }),
  })
}

export function useTeamLeaderReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, decision, suggestion }: { id: string; decision: 'approved' | 'denied'; suggestion?: string }) =>
      api.submitTeamLeaderReview(id, decision, suggestion),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave-requests'] }),
  })
}

export function useCreateLeaveRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createLeaveRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave-requests'] }),
  })
}

// ─── Attendance ──────────────────────────────────────────────────────────────
export function useAttendance(date?: string) {
  return useQuery({
    queryKey: QK.attendance(date),
    queryFn: () => api.fetchAttendance(date),
    staleTime: 60_000,
  })
}

// ─── Recruitment ─────────────────────────────────────────────────────────────
export function useJobPostings(filters?: { status?: string; department?: string }) {
  return useQuery({
    queryKey: QK.jobPostings(filters),
    queryFn: () => api.fetchJobPostings(filters),
    staleTime: 60_000,
  })
}

export function useCandidates(jobId?: string) {
  return useQuery({
    queryKey: QK.candidates(jobId),
    queryFn: () => api.fetchCandidates(jobId),
    staleTime: 30_000,
  })
}

export function useCreateJobPosting() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createJobPosting,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['job-postings'] }),
  })
}

export function useUpdateCandidateStage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: CandidateStage }) =>
      api.updateCandidateStage(id, stage),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['candidates'] }),
  })
}

// ─── Payroll ──────────────────────────────────────────────────────────────────
export function usePayroll(period?: string) {
  return useQuery({
    queryKey: QK.payroll(period),
    queryFn: () => api.fetchPayrollRecords(period),
    staleTime: 300_000,
  })
}

// ─── Performance ─────────────────────────────────────────────────────────────
export function usePerformanceReviews(filters?: { period?: string; employee_id?: string }) {
  return useQuery({
    queryKey: QK.performanceReviews(filters),
    queryFn: () => api.fetchPerformanceReviews(filters),
    staleTime: 60_000,
  })
}

export function useGoals(employeeId?: string) {
  return useQuery({
    queryKey: QK.goals(employeeId),
    queryFn: () => api.fetchGoals(employeeId),
    staleTime: 30_000,
  })
}

export function useUpdateGoalProgress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, progress }: { id: string; progress: number }) =>
      api.updateGoalProgress(id, progress),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  })
}

export function useCreatePerformanceReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createPerformanceReview,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['performance-reviews'] }),
  })
}

export function useCreateGoal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createGoal,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['goals'] }),
  })
}

// ─── Clearance Requests ────────────────────────────────────────────────────────
export function useClearanceRequests() {
  return useQuery({ queryKey: ['clearance'], queryFn: api.fetchClearanceRequests, staleTime: 10_000 })
}
export function useCreateClearanceRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createClearanceRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clearance'] }),
  })
}
export function useUpdateClearanceApproval() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ clearanceId, approvalId, updates }: {
      clearanceId: string; approvalId: string
      updates: Parameters<typeof api.updateClearanceApproval>[2]
    }) => api.updateClearanceApproval(clearanceId, approvalId, updates),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clearance'] }),
  })
}
export function useRejectClearanceRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => api.rejectClearanceRequest(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clearance'] }),
  })
}

// ─── Hall Rental Requests ──────────────────────────────────────────────────────
export function useHallRentalRequests(filters?: { status?: HallRentalStatus }) {
  return useQuery({ queryKey: ['hall-rental-requests', filters], queryFn: () => api.fetchHallRentalRequests(filters), staleTime: 10_000 })
}
export function useCreateHallRentalRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.createHallRentalRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hall-rental-requests'] }),
  })
}
export function useUpdateHallRentalRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Parameters<typeof api.updateHallRentalRequest>[1] }) =>
      api.updateHallRentalRequest(id, updates),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hall-rental-requests'] }),
  })
}
export function useDeleteHallRentalRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.deleteHallRentalRequest,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['hall-rental-requests'] }),
  })
}
