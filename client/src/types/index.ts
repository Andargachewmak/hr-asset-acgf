// ─── Database types (mirror Supabase schema) ───────────────────────────────

// Department is a free-form string driven by the org model in lib/org.ts.
export type Department = string

export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern'

export type EmployeeStatus = 'active' | 'on_leave' | 'wfh' | 'terminated' | 'onboarding'

export type LeaveType = 'annual' | 'sick' | 'personal' | 'maternity' | 'paternity' | 'unpaid' | 'bereavement' | 'wedding'

export type LeaveStatus = 'pending' | 'approved' | 'denied' | 'cancelled'

export type JobStatus = 'open' | 'paused' | 'closed' | 'draft'

export type CandidateStage =
  | 'applied'
  | 'screening'
  | 'interview'
  | 'assessment'
  | 'offer'
  | 'hired'
  | 'rejected'

export type PayrollStatus = 'pending' | 'processed' | 'failed'

export interface Employee {
  id: string
  created_at: string
  updated_at: string
  first_name: string
  last_name: string
  email: string
  phone?: string | null
  avatar_url?: string | null
  department: Department
  job_title: string
  employment_type: EmploymentType
  status: EmployeeStatus
  location: string
  start_date: string
  salary: number
  manager_id?: string | null
  bio?: string | null
  skills?: string[] | null
  employee_code?: string | null
  date_of_birth?: string | null
  // Uploaded document metadata (file names only — binary data is fetched on demand
  // via the dedicated download endpoints, which are restricted to admin/HR Director)
  photo_name?: string | null
  edu_file_name?: string | null
  cv_file_name?: string | null
  exp_file_name?: string | null
  other_file_name?: string | null
  // Computed
  full_name?: string
  manager?: Employee
}

export interface Department_Row {
  id: string
  name: Department
  head_id?: string
  headcount: number
  budget: number
  created_at: string
}

export interface LeaveRequest {
  id: string
  employee_id: string
  leave_type: LeaveType
  start_date: string
  end_date: string
  days: number
  reason?: string
  status: LeaveStatus
  approved_by?: string
  created_at: string
  attachment_name?: string | null
  attachment_mime?: string | null
  is_half_day?: boolean | number
  half_day_period?: 'morning' | 'afternoon' | null
  team_leader_decision?: 'approved' | 'denied' | null
  team_leader_suggestion?: string | null
  team_leader_by?: string | null
  team_leader_at?: string | null
  employee?: Employee
  approver?: Employee
  team_leader?: Employee
}

export interface AnnualLeaveBudgetYear {
  year_number: number
  period_start: string
  period_end: string
  days: number
}

export interface AnnualLeaveBalance {
  id: string
  employee_id: string
  allocated: number
  used: number
  remaining: number
  year_cycle: number
  calculated_at: string
  updated_at: string
  expired: boolean
  schedule: AnnualLeaveBudgetYear[]
}

export interface Attendance {
  id: string
  employee_id: string
  date: string
  check_in?: string
  check_out?: string
  type: 'office' | 'wfh' | 'absent' | 'leave' | 'holiday'
  notes?: string
  employee?: Employee
}

export interface JobPosting {
  id: string
  title: string
  department: Department
  location: string
  employment_type: EmploymentType
  description: string
  requirements: string[]
  salary_min: number
  salary_max: number
  status: JobStatus
  applicant_count: number
  created_at: string
  updated_at: string
  recruiter_id?: string
  recruiter?: Employee
}

export interface Candidate {
  id: string
  job_id: string
  first_name: string
  last_name: string
  email: string
  phone?: string | null
  resume_url?: string
  linkedin_url?: string
  stage: CandidateStage
  score?: number
  notes?: string
  created_at: string
  updated_at: string
  job?: JobPosting
  application_status?: string
  hr_message?: string
  cv_name?: string
  cover_letter_name?: string
  edu_cert_name?: string
  exp_doc_name?: string
  other_doc_name?: string
  photo_name?: string
}

export interface PayrollRecord {
  id: string
  employee_id: string
  period_start: string
  period_end: string
  base_salary: number
  bonus: number
  benefits: number
  gross_pay: number
  deductions: number
  net_pay: number
  status: PayrollStatus
  processed_at?: string
  created_at: string
  employee?: Employee
}

export interface PerformanceReview {
  id: string
  employee_id: string
  reviewer_id: string
  period: string
  score: number
  goals_score: number
  skills_score: number
  culture_score: number
  comments?: string
  status: 'draft' | 'submitted' | 'acknowledged'
  created_at: string
  employee?: Employee
  reviewer?: Employee
}

export interface Goal {
  id: string
  employee_id: string
  title: string
  description?: string
  target_date: string
  progress: number
  status: 'on_track' | 'at_risk' | 'completed' | 'overdue'
  created_at: string
  employee?: Employee
}

// ─── UI / App types ─────────────────────────────────────────────────────────

export interface NavItem {
  id: string
  label: string
  icon: string
  badge?: number
  path: string
}

export interface DashboardStats {
  total_employees: number
  attendance_rate: number
  open_positions: number
  turnover_rate: number
  headcount_change: number
  attendance_change: number
  new_positions: number
  turnover_change: number
}

export interface HeadcountByDept {
  department: Department
  count: number
  color: string
}

export type ColorVariant =
  | 'purple'
  | 'teal'
  | 'amber'
  | 'red'
  | 'green'
  | 'blue'
  | 'pink'
  | 'gray'

export interface ChartDataPoint {
  label: string
  value: number
  color?: string
}

export interface PipelineStage {
  name: string
  count: number
  color: string
}

// Supabase Auth
export interface AuthUser {
  id: string
  email: string
  role: 'admin' | 'hr_director' | 'department_director' | 'hr_team_leader' | 'employee' | 'guest'
  employee_id?: string
}

export type CompanyResourceCategory =
  | 'building_info'
  | 'parking_hall'
  | 'housing_units'
  | 'vehicles'
  | 'capital_goods_inventory'
  | 'capital_goods_repossessed'
  | 'fixed_assets_consumables'
  | 'capital_goods_received'
  | 'capital_goods_delivered'
  | 'capital_goods_warehouse'

export interface CompanyResource {
  id: string
  category: CompanyResourceCategory
  title: string
  data: Record<string, string>
  notes?: string | null
  created_by?: string | null
  has_photo?: boolean
  has_attachment?: boolean
  created_at: string
  updated_at: string
  driver?: Driver | null // resolved server-side from data.driver_id, for vehicles
}

export type DriverStatus = 'active' | 'inactive'

export interface Driver {
  id: string
  driver_code?: string | null
  name: string
  phone?: string | null
  license_number?: string | null
  status: DriverStatus
  notes?: string | null
  has_photo?: boolean
  created_at: string
  updated_at: string
}

export interface CarTripLog {
  id: string
  car_request_id: string
  vehicle_id: string | null
  vehicle_label: string | null
  car_code?: string | null
  driver_id?: string | null
  driver_name?: string | null
  starting_km: number
  destination_km: number
  fuel_liters_used: number
  notes?: string | null
  filed_by: string
  created_at: string
  updated_at: string
}

export type FuelPurchaseFormStatus = 'pending' | 'approved' | 'rejected'

export interface FuelPurchaseForm {
  id: string
  form_date: string
  driver_id?: string | null
  driver_name: string
  vehicle_id?: string | null
  car_code: string
  reason: string
  fuel_type: string
  liters_needed: number
  cost_per_liter: number
  total_cost: number
  starting_km: number
  difference_km: number
  deployer_name?: string | null
  allower_name?: string | null
  status: FuelPurchaseFormStatus
  requested_by: string
  approved_by?: string | null
  approved_at?: string | null
  rejection_reason?: string | null
  created_at: string
  updated_at: string
}

export type CarRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'completed'

export interface CarRequest {
  id: string
  requested_by: string
  requester_name: string
  requester_department: string
  requester_boss_name: string
  driver_name?: string | null
  destination: string
  departure_at: string
  return_at: string
  vehicle_id: string | null
  vehicle_label: string | null
  status: CarRequestStatus
  notes?: string | null
  created_at: string
  updated_at: string
}

export type HallRentalStatus = 'pending' | 'approved' | 'rejected'
export type HallProgramType = 'Wedding' | 'Training' | 'Meeting' | 'Other'
export type HallDurationType = 'Half Day' | 'Full Day' | 'More than 2 Days'

export interface HallRentalRequest {
  id: string
  requested_by: string
  company_full_name: string
  request_date: string
  customer_company_name: string
  customer_phone: string
  customer_email: string
  program_type: HallProgramType
  program_type_other_reason?: string | null
  total_guests?: string | null
  duration_type: HallDurationType
  half_day_period?: 'morning' | 'afternoon' | null
  start_date: string
  end_date?: string | null
  total_days: string
  service_projector: string
  service_screen: string
  service_sound_system: string
  service_table_chair: string
  service_catering_space: string
  price_per_day: string
  total_payment: string
  status: HallRentalStatus
  approved_by?: string | null
  approved_at?: string | null
  rejection_reason?: string | null
  notes?: string | null
  created_at: string
  updated_at: string
}

export type ExperienceLetterStatus = 'pending' | 'approved' | 'rejected'

export interface ExperienceLetter {
  id: string
  employee_id: string
  requested_by: string
  requested_at: string
  status: ExperienceLetterStatus
  purpose?: string | null
  start_date: string
  end_date: string
  approved_by?: string | null
  approved_at?: string | null
  rejection_reason?: string | null
  letter_content?: string | null
  created_at: string
  updated_at: string
  employee?: Employee
}
