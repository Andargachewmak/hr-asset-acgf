import { useMemo, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { Card, Table, Th, Td, Badge, Button, Modal, Input, Select, Skeleton, EmptyState } from '@/components/ui'
import { AuthImage } from '@/components/ui/AuthImage'
import {
  useCarRequests, useCreateCarRequest, useUpdateCarRequest, useDeleteCarRequest, useAvailableVehicles,
  useDrivers, useCreateDriver, useUpdateDriver, useDeleteDriver,
  useVehicles, useCreateCompanyResource, useUpdateCompanyResource, useDeleteCompanyResource,
  useCarTripLogs, useCreateCarTripLog,
  useFuelPurchaseForms, useCreateFuelPurchaseForm, useUpdateFuelPurchaseForm, useDeleteFuelPurchaseForm,
  useEmployee,
} from '@/hooks'
import { formatDate, cn } from '@/lib/utils'
import { DEPARTMENTS } from '@/lib/org'
import { driverPhotoUrl, companyResourcePhotoUrl } from '@/lib/api'
import type {
  CarRequest, CarRequestStatus, Driver, DriverStatus, CompanyResource,
  CarTripLog, FuelPurchaseForm, FuelPurchaseFormStatus,
} from '@/types'
import toast from 'react-hot-toast'

function fmtDT(v?: string) {
  if (!v) return '—'
  const d = new Date(v)
  if (isNaN(d.getTime())) return v
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const TABS = [
  { id: 'requests', label: 'Car Requests' },
  { id: 'fleet', label: 'Car and Driver Registration' },
  { id: 'fuel-logs', label: 'Trip Fuel Logs' },
  { id: 'telebirr', label: 'Telebirr Fuel Purchase' },
] as const
type TabId = typeof TABS[number]['id']

export function CarRequestsPage() {
  const user = useAuth((s) => s.user)
  const role = user?.role
  const isHR = role === 'admin' || role === 'hr_director'
  // Telebirr fuel purchasing is a driver-facing form; only staff whose job title is
  // "Driver" (plus HR, who approve/deny it) should see that tab at all.
  const { data: myEmployee } = useEmployee(user?.employee_id ?? '')
  const isDriver = (myEmployee?.job_title || '').trim().toLowerCase() === 'driver'

  const visibleTabs = TABS.filter((t) => {
    if (t.id === 'fleet') return isHR // car & driver registration — HR director/admin only
    if (t.id === 'telebirr') return isHR || isDriver // filed by drivers, approved by HR
    return true
  })
  const [tab, setTab] = useState<TabId>('requests')
  const activeTab = visibleTabs.some((t) => t.id === tab) ? tab : visibleTabs[0]?.id ?? 'requests'

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-white">Vehicle & Fuel Management</h2>
        <p className="text-xs text-slate-500 mt-0.5">Book company vehicles, manage the car &amp; driver registry, and track fuel usage and purchases.</p>
      </div>

      <div className="flex gap-1 bg-surface-2 rounded-xl p-1 w-fit overflow-x-auto max-w-full">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn('px-3.5 py-2 rounded-lg text-xs sm:text-sm transition-all whitespace-nowrap',
              activeTab === t.id ? 'bg-surface-1 text-white font-medium shadow' : 'text-slate-500 hover:text-slate-300'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'requests' && <RequestsTab isHR={isHR} />}
      {activeTab === 'fleet' && isHR && <FleetTab isHR={isHR} />}
      {activeTab === 'fuel-logs' && <FuelLogsTab isHR={isHR} />}
      {activeTab === 'telebirr' && (isHR || isDriver) && <TelebirrTab isHR={isHR} />}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 1 — Car Requests (employee submits, HR director approves/denies)
// ════════════════════════════════════════════════════════════════════════════
function RequestsTab({ isHR }: { isHR: boolean }) {
  const user = useAuth((s) => s.user)
  const [addOpen, setAddOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<CarRequestStatus | 'all'>('all')
  const { data: requests, isLoading } = useCarRequests(statusFilter !== 'all' ? { status: statusFilter } : undefined)
  const { data: drivers } = useDrivers()
  const { data: vehicles } = useVehicles()
  const updateReq = useUpdateCarRequest()
  const deleteReq = useDeleteCarRequest()
  const driverByName = useMemo(() => new Map((drivers ?? []).map((d) => [d.name, d])), [drivers])
  const vehicleById = useMemo(() => new Map((vehicles ?? []).map((v) => [v.id, v])), [vehicles])

  async function setStatus(r: CarRequest, status: CarRequestStatus) {
    try {
      await updateReq.mutateAsync({ id: r.id, updates: { status } })
      toast.success(`Request ${status}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update request')
    }
  }

  async function cancel(r: CarRequest) {
    try {
      await deleteReq.mutateAsync(r.id)
      toast.success('Request removed')
    } catch {
      toast.error('Failed to remove request')
    }
  }

  const fmtDT2 = (v?: string) => {
    if (!v) return ''
    const d = new Date(v)
    return isNaN(d.getTime()) ? v : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }
  const myApproved = !isHR ? (requests ?? []).filter((r) => r.requested_by === user?.id && r.status === 'approved') : []

  return (
    <div className="space-y-5">
      {myApproved.map((r) => {
        const driver = r.driver_name ? driverByName.get(r.driver_name) : undefined
        const vehicle = r.vehicle_id ? vehicleById.get(r.vehicle_id) : undefined
        return (
          <div key={r.id} className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
              <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-emerald-300">Your car request is approved 🎉</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Car: <span className="text-slate-200">{r.vehicle_label || '—'}</span>
                {vehicle?.data?.plate_number && <> · Plate: <span className="text-slate-200">{vehicle.data.plate_number}</span></>}
                {r.driver_name && <> · Driver: <span className="text-slate-200">{r.driver_name}</span></>}
                {driver?.phone && <> · Driver Phone: <span className="text-slate-200">{driver.phone}</span></>}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Departure {fmtDT2(r.departure_at)} → Return {fmtDT2(r.return_at)} to {r.destination}.
              </p>
            </div>
          </div>
        )
      })}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-xs text-slate-500">Submitted by an employee; approved or denied by the HR director.</p>
        <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap shrink-0">
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as CarRequestStatus | 'all')}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
                { value: 'cancelled', label: 'Cancelled' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)} className="whitespace-nowrap">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Request a Car
          </Button>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !requests || requests.length === 0 ? (
          <EmptyState title="No car requests yet" description="Submit a request to book a company vehicle for travel." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Requester</Th>
                <Th>Department</Th>
                <Th>Boss</Th>
                <Th>Driver</Th>
                <Th>Destination</Th>
                <Th>Departure</Th>
                <Th>Return</Th>
                <Th>Car</Th>
                <Th>Photos</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const revealed = r.status === 'approved' || r.status === 'completed'
                const driver = r.driver_name ? driverByName.get(r.driver_name) : undefined
                return (
                <tr key={r.id} className="hover:bg-white/2 transition-colors group">
                  <Td className="text-white font-medium">{r.requester_name}</Td>
                  <Td>{r.requester_department}</Td>
                  <Td>{r.requester_boss_name}</Td>
                  <Td>{r.driver_name || <span className="text-slate-600">—</span>}</Td>
                  <Td>{r.destination}</Td>
                  <Td className="text-xs">{fmtDT(r.departure_at)}</Td>
                  <Td className="text-xs">{fmtDT(r.return_at)}</Td>
                  <Td className="text-xs text-brand-400">{r.vehicle_label || '—'}</Td>
                  <Td>
                    {revealed ? (
                      <div className="flex items-center gap-1.5">
                        {r.vehicle_id && (
                          <div className="w-9 h-7 rounded-md bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center" title="Car">
                            <AuthImage
                              src={companyResourcePhotoUrl(r.vehicle_id)} alt="Car"
                              className="w-full h-full object-cover"
                              fallback={<svg className="w-3.5 h-3.5 text-slate-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm14 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM3 17V11l2-5h10l4 5v6"/></svg>}
                            />
                          </div>
                        )}
                        {driver?.has_photo && (
                          <div className="w-7 h-7 rounded-full bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center" title="Driver">
                            <AuthImage src={driverPhotoUrl(driver.id)} alt="Driver" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-600">Visible after approval</span>
                    )}
                  </Td>
                  <Td><Badge status={r.status} /></Td>
                  <Td>
                    <div className="flex items-center gap-1 transition-opacity">
                      {isHR && r.status === 'pending' && (
                        <>
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-emerald-400" onClick={() => setStatus(r, 'approved')}>Approve</Button>
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-red-400" onClick={() => setStatus(r, 'rejected')}>Deny</Button>
                        </>
                      )}
                      <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => cancel(r)}>Remove</Button>
                    </div>
                  </Td>
                </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <CarRequestModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}

function CarRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const user = useAuth((s) => s.user)
  const createReq = useCreateCarRequest()
  const [form, setForm] = useState({
    requester_name: user?.name ?? '',
    requester_department: DEPARTMENTS[0],
    requester_boss_name: '',
    destination: '',
    departure_at: '',
    return_at: '',
    notes: '',
  })
  const [vehicleId, setVehicleId] = useState<string>('')
  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const rangeValid = !!form.departure_at && !!form.return_at && new Date(form.return_at) > new Date(form.departure_at)
  const { data: availableVehicles, isFetching: checkingAvailability } = useAvailableVehicles(
    rangeValid ? form.departure_at : undefined,
    rangeValid ? form.return_at : undefined
  )

  const noneAvailable = rangeValid && !checkingAvailability && (availableVehicles?.length ?? 0) === 0
  const selectedVehicle = availableVehicles?.find((v) => v.id === vehicleId)

  async function handleSubmit() {
    if (!form.requester_name || !form.requester_department || !form.requester_boss_name || !form.destination) {
      toast.error('Please fill all requester and destination fields')
      return
    }
    if (!rangeValid) {
      toast.error('Please choose a valid departure and return date/time (return must be after departure)')
      return
    }
    if (noneAvailable) {
      toast.error('No cars are available for the selected time range')
      return
    }
    try {
      await createReq.mutateAsync({ ...form, vehicle_id: vehicleId || undefined })
      toast.success('Car request submitted')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit request')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Request a Car for Travel" size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Requester Name *" value={form.requester_name} onChange={(e) => update('requester_name', e.target.value)} placeholder="Full name" />
          <Select
            label="Requester Department *"
            value={form.requester_department}
            onChange={(v) => update('requester_department', v)}
            options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
          />
          <Input label="Requester's Boss / Approver Name *" value={form.requester_boss_name} onChange={(e) => update('requester_boss_name', e.target.value)} placeholder="Manager full name" />
          <Input label="Destination *" value={form.destination} onChange={(e) => update('destination', e.target.value)} placeholder="Place to go" />
          <Input label="Departure Date & Time *" type="datetime-local" value={form.departure_at} onChange={(e) => update('departure_at', e.target.value)} />
          <Input label="Return Date & Time *" type="datetime-local" value={form.return_at} onChange={(e) => update('return_at', e.target.value)} />
        </div>

        {/* Availability panel — pick from registered cars, each showing its assigned driver */}
        <div className="rounded-xl border border-white/8 p-4 space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Available Cars &amp; Drivers</p>
          {!rangeValid && (
            <p className="text-xs text-slate-600">Choose a departure and return time to see available cars.</p>
          )}
          {rangeValid && checkingAvailability && (
            <p className="text-xs text-slate-500">Checking availability…</p>
          )}
          {rangeValid && !checkingAvailability && noneAvailable && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/25">
              <svg className="w-4 h-4 text-red-400 mt-0.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12" y2="16.01"/></svg>
              <p className="text-xs text-red-300">No cars are available for the selected time range. Please choose a different date or time.</p>
            </div>
          )}
          {rangeValid && !checkingAvailability && !noneAvailable && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableVehicles!.map((v) => (
                <label
                  key={v.id}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-xs transition-all ${
                    vehicleId === v.id ? 'border-brand-500/50 bg-brand-500/10 text-brand-300' : 'border-white/8 text-slate-300 hover:border-white/20'
                  }`}
                >
                  <input type="radio" name="vehicle" className="accent-brand-500" checked={vehicleId === v.id} onChange={() => setVehicleId(v.id)} />
                  <span className="truncate">
                    {v.title || v.data?.vehicle_type || 'Vehicle'}
                    {v.data?.car_code ? ` · ${v.data.car_code}` : ''}
                    {v.data?.plate_number ? ` · ${v.data.plate_number}` : ''}
                    {v.driver?.name ? ` · Driver: ${v.driver.name}` : ' · No driver assigned'}
                  </span>
                </label>
              ))}
            </div>
          )}
          {selectedVehicle && (
            <p className="text-xs text-slate-500 pt-1">
              Driver for this trip: <span className="text-slate-300">{selectedVehicle.driver?.name || 'Not yet assigned in the fleet registry'}</span>
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            placeholder="Purpose of travel, extra instructions..."
            rows={2}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={createReq.isPending} disabled={noneAvailable}>
          Submit Request
        </Button>
      </div>
    </Modal>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 2 — Fleet registry: cars, drivers, and car codes
// ════════════════════════════════════════════════════════════════════════════
function FleetTab({ isHR }: { isHR: boolean }) {
  const { data: vehicles, isLoading: loadingVehicles } = useVehicles()
  const { data: drivers, isLoading: loadingDrivers } = useDrivers()
  const [carModal, setCarModal] = useState<{ mode: 'add' | 'edit'; item?: CompanyResource } | null>(null)
  const [driverModal, setDriverModal] = useState<{ mode: 'add' | 'edit'; item?: Driver } | null>(null)
  const deleteVehicle = useDeleteCompanyResource()
  const deleteDriver = useDeleteDriver()

  async function removeVehicle(v: CompanyResource) {
    try {
      await deleteVehicle.mutateAsync(v.id)
      toast.success('Car removed from the registry')
    } catch {
      toast.error('Failed to remove car')
    }
  }
  async function removeDriver(d: Driver) {
    try {
      await deleteDriver.mutateAsync(d.id)
      toast.success('Driver removed from the registry')
    } catch {
      toast.error('Failed to remove driver')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-white">Car and Driver Registration</h2>
        <p className="text-xs text-slate-500 mt-0.5">Register company cars and drivers, each with a photo. Car/driver photos are only shown to the requester once their car request is approved.</p>
      </div>

      {/* Drivers */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Registered Drivers</h3>
            <p className="text-xs text-slate-500 mt-0.5">Driver roster used to staff registered cars.</p>
          </div>
          {isHR && (
            <Button variant="primary" size="sm" className="ml-auto" onClick={() => setDriverModal({ mode: 'add' })}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Register Driver
            </Button>
          )}
        </div>
        <Card>
          {loadingDrivers ? (
            <div className="p-5 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : !drivers || drivers.length === 0 ? (
            <EmptyState title="No drivers registered yet" description="Register the drivers who will be assigned to company cars." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th />
                  <Th>Driver Code</Th>
                  <Th>Name</Th>
                  <Th>Mobile Number</Th>
                  <Th>License No.</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-white/2 transition-colors group">
                    <Td>
                      <div className="w-8 h-8 rounded-full bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center">
                        {d.has_photo ? (
                          <AuthImage src={driverPhotoUrl(d.id)} alt={d.name} className="w-full h-full object-cover" />
                        ) : (
                          <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
                        )}
                      </div>
                    </Td>
                    <Td className="text-brand-400 text-xs">{d.driver_code || '—'}</Td>
                    <Td className="text-white font-medium">{d.name}</Td>
                    <Td>{d.phone || <span className="text-slate-600">—</span>}</Td>
                    <Td>{d.license_number || <span className="text-slate-600">—</span>}</Td>
                    <Td><Badge status={d.status} /></Td>
                    <Td>
                      {isHR && (
                        <div className="flex items-center gap-1 transition-opacity">
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-brand-400" onClick={() => setDriverModal({ mode: 'edit', item: d })}>Edit</Button>
                          <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => removeDriver(d)}>Remove</Button>
                        </div>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      {/* Cars, with their assigned driver */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">Registered Cars</h3>
            <p className="text-xs text-slate-500 mt-0.5">Company vehicles with their car code and assigned driver. Used to populate car requests.</p>
          </div>
          {isHR && (
            <Button variant="primary" size="sm" className="ml-auto" onClick={() => setCarModal({ mode: 'add' })}>
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Register Car
            </Button>
          )}
        </div>
        <Card>
          {loadingVehicles ? (
            <div className="p-5 space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : !vehicles || vehicles.length === 0 ? (
            <EmptyState title="No cars registered yet" description="Register a car and assign it a driver so it can be selected on car requests." />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th />
                  <Th>Car Code</Th>
                  <Th>Vehicle</Th>
                  <Th>Plate No.</Th>
                  <Th>Driver</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-white/2 transition-colors group">
                    <Td>
                      <div className="w-10 h-8 rounded-lg bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center">
                        {v.has_photo ? (
                          <AuthImage src={companyResourcePhotoUrl(v.id)} alt={v.title} className="w-full h-full object-cover" />
                        ) : (
                          <svg className="w-4 h-4 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm14 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM3 17V11l2-5h10l4 5v6"/></svg>
                        )}
                      </div>
                    </Td>
                    <Td className="text-brand-400 text-xs">{v.data?.car_code || '—'}</Td>
                    <Td className="text-white font-medium">{v.title || v.data?.vehicle_type || '—'}</Td>
                    <Td>{v.data?.plate_number || <span className="text-slate-600">—</span>}</Td>
                    <Td>{v.driver?.name || <span className="text-slate-600">Unassigned</span>}</Td>
                    <Td><Badge status={(v.data?.status || 'active').toLowerCase()}>{v.data?.status || 'Active'}</Badge></Td>
                    <Td>
                      {isHR && (
                        <div className="flex items-center gap-1 transition-opacity">
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-brand-400" onClick={() => setCarModal({ mode: 'edit', item: v })}>Edit</Button>
                          <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => removeVehicle(v)}>Remove</Button>
                        </div>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      {driverModal && (
        <DriverFormModal mode={driverModal.mode} item={driverModal.item} onClose={() => setDriverModal(null)} />
      )}
      {carModal && (
        <CarFormModal mode={carModal.mode} item={carModal.item} drivers={drivers ?? []} onClose={() => setCarModal(null)} />
      )}
    </div>
  )
}

function DriverFormModal({ mode, item, onClose }: { mode: 'add' | 'edit'; item?: Driver; onClose: () => void }) {
  const createDriver = useCreateDriver()
  const updateDriver = useUpdateDriver()
  const [form, setForm] = useState({
    driver_code: item?.driver_code ?? '',
    name: item?.name ?? '',
    phone: item?.phone ?? '',
    license_number: item?.license_number ?? '',
    status: (item?.status ?? 'active') as DriverStatus,
    notes: item?.notes ?? '',
  })
  const [photo, setPhoto] = useState<{ data: string; name: string; mime: string } | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const pending = mode === 'add' ? createDriver.isPending : updateDriver.isPending

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setPhoto({ data: dataUrl.split(',')[1], name: file.name, mime: file.type })
      setPhotoPreview(dataUrl)
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    if (!form.name.trim()) {
      toast.error('Driver name is required')
      return
    }
    try {
      const photoFields = photo ? { photo_data: photo.data, photo_name: photo.name, photo_mime: photo.mime } : {}
      if (mode === 'add') {
        await createDriver.mutateAsync({ ...form, ...photoFields })
        toast.success('Driver registered')
      } else if (item) {
        await updateDriver.mutateAsync({ id: item.id, updates: { ...form, ...photoFields } })
        toast.success('Driver updated')
      }
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save driver')
    }
  }

  return (
    <Modal open={true} onClose={onClose} title={mode === 'add' ? 'Register Driver' : 'Edit Driver'} size="md">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
            {photoPreview ? (
              <img src={photoPreview} alt="Driver" className="w-full h-full object-cover" />
            ) : item?.has_photo ? (
              <AuthImage src={driverPhotoUrl(item.id)} alt="Driver" className="w-full h-full object-cover" />
            ) : (
              <svg className="w-6 h-6 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/></svg>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-400 tracking-wide">Driver Photo</label>
            <input
              type="file" accept="image/*" onChange={handlePhoto}
              className="block text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-brand-500/10 file:text-brand-400 hover:file:bg-brand-500/20 cursor-pointer"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Driver Code" value={form.driver_code} onChange={(e) => update('driver_code', e.target.value)} placeholder="e.g. DRV-001" />
          <Input label="Full Name *" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Driver's full name" />
          <Input label="Mobile Number" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="e.g. 0911 234 567" />
          <Input label="License Number" value={form.license_number} onChange={(e) => update('license_number', e.target.value)} />
          <Select
            label="Status"
            value={form.status}
            onChange={(v) => update('status', v)}
            options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            rows={2}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending}>{mode === 'add' ? 'Register Driver' : 'Save Changes'}</Button>
      </div>
    </Modal>
  )
}

function CarFormModal({ mode, item, drivers, onClose }: { mode: 'add' | 'edit'; item?: CompanyResource; drivers: Driver[]; onClose: () => void }) {
  const createRes = useCreateCompanyResource()
  const updateRes = useUpdateCompanyResource()
  const [title, setTitle] = useState(item?.title ?? '')
  const [carCode, setCarCode] = useState(item?.data?.car_code ?? '')
  const [plate, setPlate] = useState(item?.data?.plate_number ?? '')
  const [driverId, setDriverId] = useState(item?.data?.driver_id ?? '')
  const [status, setStatus] = useState(item?.data?.status ?? 'Active')
  const [photo, setPhoto] = useState<{ data: string; name: string; mime: string } | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const pending = mode === 'add' ? createRes.isPending : updateRes.isPending

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setPhoto({ data: dataUrl.split(',')[1], name: file.name, mime: file.type })
      setPhotoPreview(dataUrl)
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    if (!title.trim()) {
      toast.error('Please give the car a title / model')
      return
    }
    if (!carCode.trim()) {
      toast.error('Please give the car a car code')
      return
    }
    const driver = drivers.find((d) => d.id === driverId)
    const data = {
      ...(item?.data ?? {}),
      vehicle_type: title,
      car_code: carCode,
      plate_number: plate,
      driver_id: driverId,
      assigned_driver: driver?.name ?? '',
      status,
    }
    try {
      const photoFields = photo ? { photo_data: photo.data, photo_name: photo.name, photo_mime: photo.mime } : {}
      if (mode === 'add') {
        await createRes.mutateAsync({ category: 'vehicles', title, data, ...photoFields })
        toast.success('Car registered')
      } else if (item) {
        await updateRes.mutateAsync({ id: item.id, updates: { title, data, ...photoFields } })
        toast.success('Car updated')
      }
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save car')
    }
  }

  return (
    <Modal open={true} onClose={onClose} title={mode === 'add' ? 'Register Car' : 'Edit Car'} size="md">
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-surface-2 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
            {photoPreview ? (
              <img src={photoPreview} alt="Car" className="w-full h-full object-cover" />
            ) : item?.has_photo ? (
              <AuthImage src={companyResourcePhotoUrl(item.id)} alt="Car" className="w-full h-full object-cover" />
            ) : (
              <svg className="w-6 h-6 text-slate-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm14 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM3 17V11l2-5h10l4 5v6"/></svg>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-400 tracking-wide">Car Photo</label>
            <input
              type="file" accept="image/*" onChange={handlePhoto}
              className="block text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-brand-500/10 file:text-brand-400 hover:file:bg-brand-500/20 cursor-pointer"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Vehicle Type / Model *" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Toyota Hilux" />
          <Input label="Car Code *" value={carCode} onChange={(e) => setCarCode(e.target.value)} placeholder="e.g. CAR-001" />
          <Input label="Plate Number" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="e.g. AA-12345" />
          <Select
            label="Assigned Driver"
            value={driverId}
            onChange={setDriverId}
            options={[{ value: '', label: 'Unassigned' }, ...drivers.map((d) => ({ value: d.id, label: `${d.name}${d.driver_code ? ` (${d.driver_code})` : ''}` }))]}
          />
          <Select
            label="Status"
            value={status}
            onChange={setStatus}
            options={[{ value: 'Active', label: 'Active' }, { value: 'In Service', label: 'In Service' }, { value: 'Retired', label: 'Retired' }]}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending}>{mode === 'add' ? 'Register Car' : 'Save Changes'}</Button>
      </div>
    </Modal>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 3 — Trip fuel logs: filed by the driver once a request is approved
// ════════════════════════════════════════════════════════════════════════════
function FuelLogsTab({ isHR }: { isHR: boolean }) {
  const user = useAuth((s) => s.user)
  const { data: requests, isLoading: loadingRequests } = useCarRequests()
  const { data: logs, isLoading: loadingLogs } = useCarTripLogs()
  const [fileFor, setFileFor] = useState<CarRequest | null>(null)

  const loggedRequestIds = useMemo(() => new Set((logs ?? []).map((l) => l.car_request_id)), [logs])
  const eligible = useMemo(
    () => (requests ?? []).filter((r) => (r.status === 'approved' || r.status === 'completed') && !loggedRequestIds.has(r.id)
      && (isHR || r.requested_by === user?.id)),
    [requests, loggedRequestIds, isHR, user?.id]
  )
  const requestById = useMemo(() => new Map((requests ?? []).map((r) => [r.id, r])), [requests])

  const isLoading = loadingRequests || loadingLogs

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-xs text-slate-500">Once a car request is approved, the driver (or requester) logs starting/destination km and total fuel used.</p>
        {eligible.length > 0 && (
          <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap shrink-0">
            <Select
              value=""
              onChange={(id) => { const r = eligible.find((e) => e.id === id); if (r) setFileFor(r) }}
              options={[{ value: '', label: 'File a fuel log for…' }, ...eligible.map((r) => ({ value: r.id, label: `${r.destination} · ${r.vehicle_label || 'Car'} · ${fmtDT(r.departure_at)}` }))]}
            />
          </div>
        )}
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !logs || logs.length === 0 ? (
          <EmptyState title="No fuel logs yet" description="Approved car requests will appear in the picker above so the driver can log the trip's fuel usage." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Destination</Th>
                <Th>Car</Th>
                <Th>Driver</Th>
                <Th>Starting KM</Th>
                <Th>Destination KM</Th>
                <Th>Distance (KM)</Th>
                <Th>Fuel Used (L)</Th>
                <Th>Logged</Th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => {
                const req = requestById.get(l.car_request_id)
                const distance = l.destination_km - l.starting_km
                return (
                  <tr key={l.id} className="hover:bg-white/2 transition-colors">
                    <Td className="text-white font-medium">{req?.destination || '—'}</Td>
                    <Td className="text-xs text-brand-400">{l.vehicle_label || req?.vehicle_label || '—'}</Td>
                    <Td>{l.driver_name || '—'}</Td>
                    <Td>{l.starting_km.toLocaleString()}</Td>
                    <Td>{l.destination_km.toLocaleString()}</Td>
                    <Td>{isNaN(distance) ? '—' : distance.toLocaleString()}</Td>
                    <Td>{l.fuel_liters_used.toLocaleString()} L</Td>
                    <Td className="text-xs text-slate-600">{formatDate(l.created_at)}</Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {fileFor && <FuelLogModal request={fileFor} onClose={() => setFileFor(null)} />}
    </div>
  )
}

function FuelLogModal({ request, onClose }: { request: CarRequest; onClose: () => void }) {
  const createLog = useCreateCarTripLog()
  const [form, setForm] = useState({
    driver_name: request.driver_name || '',
    starting_km: '',
    destination_km: '',
    fuel_liters_used: '',
    notes: '',
  })
  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function handleSubmit() {
    const startingKm = Number(form.starting_km)
    const destinationKm = Number(form.destination_km)
    const fuel = Number(form.fuel_liters_used)
    if (form.starting_km === '' || form.destination_km === '' || form.fuel_liters_used === '') {
      toast.error('Starting KM, destination KM and fuel liters used are all required')
      return
    }
    if (destinationKm < startingKm) {
      toast.error('Destination KM reading cannot be less than the starting KM reading')
      return
    }
    try {
      await createLog.mutateAsync({
        car_request_id: request.id,
        driver_name: form.driver_name,
        starting_km: startingKm,
        destination_km: destinationKm,
        fuel_liters_used: fuel,
        notes: form.notes,
      })
      toast.success('Fuel log saved')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save fuel log')
    }
  }

  return (
    <Modal open={true} onClose={onClose} title="File Trip Fuel Log" size="md">
      <div className="space-y-4">
        <div className="rounded-xl border border-white/8 p-3 text-xs text-slate-400 space-y-0.5">
          <p><span className="text-slate-500">Destination:</span> <span className="text-slate-200">{request.destination}</span></p>
          <p><span className="text-slate-500">Car:</span> <span className="text-slate-200">{request.vehicle_label || '—'}</span></p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Driver Name" value={form.driver_name} onChange={(e) => update('driver_name', e.target.value)} placeholder="Driver's full name" />
          <Input label="Fuel Used (Liters) *" type="number" min="0" step="0.1" value={form.fuel_liters_used} onChange={(e) => update('fuel_liters_used', e.target.value)} placeholder="0.0" />
          <Input label="Starting KM Reading *" type="number" min="0" value={form.starting_km} onChange={(e) => update('starting_km', e.target.value)} placeholder="0" />
          <Input label="Destination KM Reading *" type="number" min="0" value={form.destination_km} onChange={(e) => update('destination_km', e.target.value)} placeholder="0" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => update('notes', e.target.value)}
            rows={2}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={createLog.isPending}>Save Fuel Log</Button>
      </div>
    </Modal>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// TAB 4 — Telebirr Fuel Purchasing Form
// ════════════════════════════════════════════════════════════════════════════
const FUEL_TYPES = ['Petrol', 'Diesel']

function TelebirrTab({ isHR }: { isHR: boolean }) {
  const [addOpen, setAddOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<FuelPurchaseFormStatus | 'all'>('all')
  const { data: forms, isLoading } = useFuelPurchaseForms(statusFilter !== 'all' ? { status: statusFilter } : undefined)
  const updateForm = useUpdateFuelPurchaseForm()
  const deleteForm = useDeleteFuelPurchaseForm()

  const sumCost = useMemo(() => (forms ?? []).reduce((s, f) => s + (Number(f.total_cost) || 0), 0), [forms])

  async function setStatus(f: FuelPurchaseForm, status: FuelPurchaseFormStatus) {
    try {
      await updateForm.mutateAsync({ id: f.id, updates: { status } })
      toast.success(`Form ${status}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update form')
    }
  }
  async function remove(f: FuelPurchaseForm) {
    try {
      await deleteForm.mutateAsync(f.id)
      toast.success('Form removed')
    } catch {
      toast.error('Failed to remove form')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-xs text-slate-500">Telebirr fuel purchasing form, filed by the driver and approved by HR.</p>
        <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap shrink-0">
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as FuelPurchaseFormStatus | 'all')}
              options={[
                { value: 'all', label: 'All statuses' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
              ]}
            />
          </div>
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)} className="whitespace-nowrap">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Fuel Purchase Form
          </Button>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !forms || forms.length === 0 ? (
          <EmptyState title="No fuel purchase forms yet" description="Create a Telebirr fuel purchasing form when a driver needs fuel." />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Driver</Th>
                  <Th>Car Code</Th>
                  <Th>Reason</Th>
                  <Th>Fuel Type</Th>
                  <Th>Liters</Th>
                  <Th>Cost / L</Th>
                  <Th>Total Cost</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {forms.map((f) => (
                  <tr key={f.id} className="hover:bg-white/2 transition-colors group">
                    <Td className="text-xs">{formatDate(f.form_date)}</Td>
                    <Td className="text-white font-medium">{f.driver_name}</Td>
                    <Td className="text-brand-400 text-xs">{f.car_code}</Td>
                    <Td className="max-w-[180px] truncate">{f.reason}</Td>
                    <Td>{f.fuel_type}</Td>
                    <Td>{f.liters_needed.toLocaleString()} L</Td>
                    <Td>{f.cost_per_liter.toLocaleString()} ETB</Td>
                    <Td className="text-white">{f.total_cost.toLocaleString()} ETB</Td>
                    <Td><Badge status={f.status} /></Td>
                    <Td>
                      <div className="flex items-center gap-1 transition-opacity">
                        {isHR && f.status === 'pending' && (
                          <>
                            <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-emerald-400" onClick={() => setStatus(f, 'approved')}>Approve</Button>
                            <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-red-400" onClick={() => setStatus(f, 'rejected')}>Deny</Button>
                          </>
                        )}
                        <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => remove(f)}>Remove</Button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-white/7">
              <span className="text-xs text-slate-500 tracking-wide">Sum of Cost ({forms.length} form{forms.length === 1 ? '' : 's'})</span>
              <span className="text-sm font-semibold text-white">{sumCost.toLocaleString()} ETB</span>
            </div>
          </>
        )}
      </Card>

      <FuelPurchaseFormModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}

function FuelPurchaseFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: drivers } = useDrivers({ status: 'active' })
  const { data: vehicles } = useVehicles()
  const createForm = useCreateFuelPurchaseForm()
  const [form, setForm] = useState({
    form_date: new Date().toISOString().slice(0, 10),
    driver_id: '',
    driver_name: '',
    vehicle_id: '',
    car_code: '',
    reason: '',
    fuel_type: FUEL_TYPES[0],
    liters_needed: '',
    cost_per_liter: '',
    starting_km: '',
    difference_km: '',
    deployer_name: '',
    allower_name: '',
  })
  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const totalCost = (Number(form.liters_needed) || 0) * (Number(form.cost_per_liter) || 0)

  function onPickDriver(id: string) {
    const d = (drivers ?? []).find((x) => x.id === id)
    setForm((f) => ({ ...f, driver_id: id, driver_name: d?.name ?? f.driver_name }))
  }
  function onPickVehicle(id: string) {
    const v = (vehicles ?? []).find((x) => x.id === id)
    setForm((f) => ({ ...f, vehicle_id: id, car_code: v?.data?.car_code ?? f.car_code }))
  }

  async function handleSubmit() {
    if (!form.driver_name.trim() || !form.car_code.trim() || !form.reason.trim() || !form.fuel_type) {
      toast.error('Driver name, car code, reason and fuel type are required')
      return
    }
    if (!form.liters_needed || !form.cost_per_liter) {
      toast.error('Please enter how much fuel is needed and the cost per liter')
      return
    }
    try {
      await createForm.mutateAsync({
        form_date: form.form_date,
        driver_id: form.driver_id || undefined,
        driver_name: form.driver_name,
        vehicle_id: form.vehicle_id || undefined,
        car_code: form.car_code,
        reason: form.reason,
        fuel_type: form.fuel_type,
        liters_needed: Number(form.liters_needed),
        cost_per_liter: Number(form.cost_per_liter),
        total_cost: totalCost,
        starting_km: Number(form.starting_km) || 0,
        difference_km: Number(form.difference_km) || 0,
        deployer_name: form.deployer_name,
        allower_name: form.allower_name,
      })
      toast.success('Fuel purchase form submitted')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit fuel purchase form')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Telebirr Fuel Purchasing Form" size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Date *" type="date" value={form.form_date} onChange={(e) => update('form_date', e.target.value)} />
          <Select
            label="Driver"
            value={form.driver_id}
            onChange={onPickDriver}
            options={[{ value: '', label: 'Choose registered driver…' }, ...(drivers ?? []).map((d) => ({ value: d.id, label: d.name }))]}
          />
          <Input label="Driver Name *" value={form.driver_name} onChange={(e) => update('driver_name', e.target.value)} placeholder="Driver's full name" />
          <Select
            label="Car"
            value={form.vehicle_id}
            onChange={onPickVehicle}
            options={[{ value: '', label: 'Choose registered car…' }, ...(vehicles ?? []).map((v) => ({ value: v.id, label: `${v.title || v.data?.vehicle_type || 'Vehicle'}${v.data?.car_code ? ` (${v.data.car_code})` : ''}` }))]}
          />
          <Input label="Car Code *" value={form.car_code} onChange={(e) => update('car_code', e.target.value)} placeholder="e.g. CAR-001" />
          <Select label="Type of Fuel *" value={form.fuel_type} onChange={(v) => update('fuel_type', v)} options={FUEL_TYPES.map((t) => ({ value: t, label: t }))} />
          <Input label="Fuel Needed (Liters) *" type="number" min="0" step="0.1" value={form.liters_needed} onChange={(e) => update('liters_needed', e.target.value)} placeholder="0.0" />
          <Input label="Cost Per Liter (ETB) *" type="number" min="0" step="0.01" value={form.cost_per_liter} onChange={(e) => update('cost_per_liter', e.target.value)} placeholder="0.00" />
          <Input label="Starting KM Read" type="number" min="0" value={form.starting_km} onChange={(e) => update('starting_km', e.target.value)} placeholder="0" />
          <Input label="Difference (KM)" type="number" min="0" value={form.difference_km} onChange={(e) => update('difference_km', e.target.value)} placeholder="0" />
          <Input label="Deployer Name" value={form.deployer_name} onChange={(e) => update('deployer_name', e.target.value)} placeholder="Person dispatching the vehicle" />
          <Input label="Allower Name" value={form.allower_name} onChange={(e) => update('allower_name', e.target.value)} placeholder="Person authorizing the purchase" />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Reason *</label>
          <textarea
            value={form.reason}
            onChange={(e) => update('reason', e.target.value)}
            placeholder="Purpose of this fuel purchase..."
            rows={2}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>

        <div className="rounded-xl border border-white/8 p-4 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Cost</span>
          <span className="text-lg font-semibold text-white">{totalCost.toLocaleString()} ETB</span>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={createForm.isPending}>Submit Form</Button>
      </div>
    </Modal>
  )
}
