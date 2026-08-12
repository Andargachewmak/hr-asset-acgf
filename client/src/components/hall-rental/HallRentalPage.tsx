import { useMemo, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { Card, Table, Th, Td, Badge, Button, Modal, Input, Select, Skeleton, EmptyState } from '@/components/ui'
import {
  useHallRentalRequests, useCreateHallRentalRequest, useUpdateHallRentalRequest, useDeleteHallRentalRequest,
} from '@/hooks'
import { formatDate } from '@/lib/utils'
import type { HallRentalRequest, HallRentalStatus, HallProgramType, HallDurationType } from '@/types'
import toast from 'react-hot-toast'

const PROGRAM_TYPES: HallProgramType[] = ['Wedding', 'Training', 'Meeting', 'Other']
const DURATION_TYPES: HallDurationType[] = ['Half Day', 'Full Day', 'More than 2 Days']
const SERVICES: { key: 'service_projector' | 'service_screen' | 'service_sound_system' | 'service_table_chair' | 'service_catering_space'; label: string }[] = [
  { key: 'service_projector', label: 'Projector' },
  { key: 'service_screen', label: 'Screen' },
  { key: 'service_sound_system', label: 'Sound System' },
  { key: 'service_table_chair', label: 'Table and Chair' },
  { key: 'service_catering_space', label: 'Catering Space' },
]

function fmtMoney(v?: string | number) {
  const n = Number(v)
  if (!v || isNaN(n)) return '—'
  return `ETB ${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
}

export function HallRentalPage() {
  const user = useAuth((s) => s.user)
  const role = user?.role
  const isHR = role === 'admin' || role === 'hr_director'
  const [addOpen, setAddOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<HallRentalStatus | 'all'>('all')
  const { data: requests, isLoading } = useHallRentalRequests(statusFilter !== 'all' ? { status: statusFilter } : undefined)
  const updateReq = useUpdateHallRentalRequest()
  const deleteReq = useDeleteHallRentalRequest()

  async function setStatus(r: HallRentalRequest, status: HallRentalStatus) {
    try {
      await updateReq.mutateAsync({ id: r.id, updates: { status } })
      toast.success(`Request ${status}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update request')
    }
  }
  async function remove(r: HallRentalRequest) {
    try {
      await deleteReq.mutateAsync(r.id)
      toast.success('Request removed')
    } catch {
      toast.error('Failed to remove request')
    }
  }

  const activeServices = (r: HallRentalRequest) => SERVICES.filter((s) => r[s.key] === '1').map((s) => s.label)
  const fmtDay = (d?: string | null) => d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : ''
  const myApproved = !isHR ? (requests ?? []).filter((r) => r.requested_by === user?.id && r.status === 'approved') : []
  const myRejected = !isHR ? (requests ?? []).filter((r) => r.requested_by === user?.id && r.status === 'rejected') : []

  return (
    <div className="space-y-5">
      {myApproved.map((r) => (
        <div key={r.id} className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-emerald-300">Your hall reservation is confirmed! 🎉</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Your hall is reserved {r.end_date && r.end_date !== r.start_date ? `from ${fmtDay(r.start_date)} to ${fmtDay(r.end_date)}` : `on ${fmtDay(r.start_date)}`} for your {r.program_type} program.
              Thank you for choosing us — we look forward to hosting you!
            </p>
          </div>
        </div>
      ))}
      {myRejected.map((r) => (
        <div key={r.id} className="rounded-xl border border-red-500/25 bg-red-500/5 p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12" y2="16.01"/></svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-red-300">Your hall rental request could not be approved</p>
            <p className="text-xs text-slate-400 mt-0.5">
              Your request {r.end_date && r.end_date !== r.start_date ? `from ${fmtDay(r.start_date)} to ${fmtDay(r.end_date)}` : `on ${fmtDay(r.start_date)}`} for your {r.program_type} program was not approved{r.rejection_reason ? `: ${r.rejection_reason}` : '.'} Feel free to submit a new request for a different date.
            </p>
          </div>
        </div>
      ))}

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Hall Rental Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Open to employees and non-employees alike — submit a request and HR / building management reviews and approves or denies it.
          </p>
        </div>
        <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap shrink-0">
          <div className="w-full sm:w-44">
            <Select
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as HallRentalStatus | 'all')}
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
            Request Hall Rental
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-300">
        ⚠ Payment notice: 50% of the total payment is due to reserve the hall; the remaining 50% is due after the rental. Total Payment = Price per Day × Total Days.
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !requests || requests.length === 0 ? (
          <EmptyState title="No hall rental requests yet" description="Submit a request to book the hall for a program." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Customer</Th>
                <Th>Program</Th>
                <Th>Guests</Th>
                <Th>Duration</Th>
                <Th>Dates</Th>
                <Th>Services</Th>
                <Th>Total Payment</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="hover:bg-white/2 transition-colors">
                  <Td>
                    <p className="text-white font-medium">{r.customer_company_name}</p>
                    <p className="text-xs text-slate-500">{r.customer_phone} · {r.customer_email}</p>
                  </Td>
                  <Td className="text-xs">{r.program_type === 'Other' ? r.program_type_other_reason || 'Other' : r.program_type}</Td>
                  <Td className="text-xs">{r.total_guests || '—'}</Td>
                  <Td className="text-xs">{r.duration_type}{r.half_day_period ? ` · ${r.half_day_period}` : ''}</Td>
                  <Td className="text-xs whitespace-nowrap">{formatDate(r.start_date)}{r.end_date ? ` – ${formatDate(r.end_date)}` : ''}</Td>
                  <Td className="text-xs text-slate-400">{activeServices(r).join(', ') || '—'}</Td>
                  <Td className="text-xs font-mono text-brand-400">{fmtMoney(r.total_payment)}</Td>
                  <Td><Badge status={r.status} /></Td>
                  <Td>
                    <div className="flex items-center gap-1">
                      {isHR && r.status === 'pending' && (
                        <>
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-emerald-400" onClick={() => setStatus(r, 'approved')}>Approve</Button>
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-red-400" onClick={() => setStatus(r, 'rejected')}>Deny</Button>
                        </>
                      )}
                      <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => remove(r)}>Remove</Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <HallRentalModal open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}

function HallRentalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const createReq = useCreateHallRentalRequest()
  const [companyFullName, setCompanyFullName] = useState('')
  const [requestDate, setRequestDate] = useState('')
  const [customerCompanyName, setCustomerCompanyName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [programType, setProgramType] = useState<HallProgramType>('Meeting')
  const [programOtherReason, setProgramOtherReason] = useState('')
  const [totalGuests, setTotalGuests] = useState('')
  const [durationType, setDurationType] = useState<HallDurationType>('Full Day')
  const [halfDayPeriod, setHalfDayPeriod] = useState<'morning' | 'afternoon'>('morning')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [services, setServices] = useState<Record<string, boolean>>({})
  const [pricePerDay, setPricePerDay] = useState('')
  const [notes, setNotes] = useState('')

  const totalDays = useMemo(() => {
    if (durationType === 'Half Day') return 0.5
    if (durationType === 'Full Day') return 1
    if (durationType === 'More than 2 Days' && startDate && endDate) {
      const days = Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1
      return days > 0 ? days : 1
    }
    return 1
  }, [durationType, startDate, endDate])
  const totalPayment = (Number(pricePerDay) || 0) * totalDays
  const depositDue = totalPayment * 0.5

  function toggleService(key: string) {
    setServices((s) => ({ ...s, [key]: !s[key] }))
  }

  async function handleSubmit() {
    if (!companyFullName.trim() || !requestDate) { toast.error('Please fill in company full name and date'); return }
    if (!customerCompanyName.trim() || !customerPhone.trim() || !customerEmail.trim()) { toast.error('Please complete the customer info section'); return }
    if (programType === 'Other' && !programOtherReason.trim()) { toast.error('Please describe the program'); return }
    if (!startDate) { toast.error('Please choose a rental date'); return }
    if (durationType === 'More than 2 Days' && !endDate) { toast.error('Please choose an end date for the multi-day range'); return }
    if (!pricePerDay || Number(pricePerDay) <= 0) { toast.error('Please enter the price per day'); return }

    try {
      await createReq.mutateAsync({
        company_full_name: companyFullName,
        request_date: requestDate,
        customer_company_name: customerCompanyName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        program_type: programType,
        program_type_other_reason: programType === 'Other' ? programOtherReason : undefined,
        total_guests: totalGuests || undefined,
        duration_type: durationType,
        half_day_period: durationType === 'Half Day' ? halfDayPeriod : undefined,
        start_date: startDate,
        end_date: durationType === 'More than 2 Days' ? endDate : undefined,
        service_projector: !!services.service_projector,
        service_screen: !!services.service_screen,
        service_sound_system: !!services.service_sound_system,
        service_table_chair: !!services.service_table_chair,
        service_catering_space: !!services.service_catering_space,
        price_per_day: pricePerDay,
        notes: notes || undefined,
      })
      toast.success('Hall rental request submitted for approval')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit request')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Hall Rental Request Form" size="lg">
      <div className="space-y-5">
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-300">
          ⚠ First you must pay 50% to reserve the hall; the other 50% is due after the rental. Total Payment = Price per Day × Total Days.
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Company Full Name *" value={companyFullName} onChange={(e) => setCompanyFullName(e.target.value)} placeholder="Requesting company" />
          <Input label="Date *" type="date" value={requestDate} onChange={(e) => setRequestDate(e.target.value)} />
        </div>

        <div className="rounded-xl border border-white/8 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Customer Info</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Company Full Name *" value={customerCompanyName} onChange={(e) => setCustomerCompanyName(e.target.value)} placeholder="Customer's company" />
            <Input label="Phone Number *" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="e.g. 0911 234 567" />
            <Input label="Email *" type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="customer@company.com" />
            <Select
              label="Type of Program *"
              value={programType}
              onChange={(v) => setProgramType(v as HallProgramType)}
              options={PROGRAM_TYPES.map((p) => ({ value: p, label: p }))}
            />
            {programType === 'Other' && (
              <Input label="Reason (describe the program) *" value={programOtherReason} onChange={(e) => setProgramOtherReason(e.target.value)} placeholder="Describe the type of program" />
            )}
            <Input label="Total Quantity of Gathering / Coming People" type="number" value={totalGuests} onChange={(e) => setTotalGuests(e.target.value)} placeholder="e.g. 150" />
          </div>
        </div>

        <div className="rounded-xl border border-white/8 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Time of Rent</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Duration *"
              value={durationType}
              onChange={(v) => setDurationType(v as HallDurationType)}
              options={DURATION_TYPES.map((d) => ({ value: d, label: d }))}
            />
            {durationType === 'Half Day' && (
              <Select
                label="Half Day Period"
                value={halfDayPeriod}
                onChange={(v) => setHalfDayPeriod(v as 'morning' | 'afternoon')}
                options={[{ value: 'morning', label: 'Morning' }, { value: 'afternoon', label: 'Afternoon' }]}
              />
            )}
            <Input
              label={durationType === 'More than 2 Days' ? 'Start Date *' : 'Rental Date *'}
              type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
            />
            {durationType === 'More than 2 Days' && (
              <Input label="End Date *" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/8 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Additional Services</p>
          <div className="flex flex-wrap gap-2">
            {SERVICES.map((s) => (
              <label
                key={s.key}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer text-xs transition-all ${
                  services[s.key] ? 'border-brand-500/50 bg-brand-500/10 text-brand-300' : 'border-white/8 text-slate-300 hover:border-white/20'
                }`}
              >
                <input type="checkbox" className="accent-brand-500" checked={!!services[s.key]} onChange={() => toggleService(s.key)} />
                {s.label}
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/8 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Payment</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Price per Day (ETB) *" type="number" value={pricePerDay} onChange={(e) => setPricePerDay(e.target.value)} placeholder="e.g. 25000" />
            <div className="flex flex-col justify-center gap-0.5 text-xs text-slate-400">
              <p>Total Days: <span className="text-slate-200 font-mono">{totalDays}</span></p>
              <p>Total Payment: <span className="text-brand-400 font-mono">{fmtMoney(totalPayment)}</span></p>
              <p>50% Deposit Due Now: <span className="text-amber-400 font-mono">{fmtMoney(depositDue)}</span></p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Notes</label>
          <textarea
            value={notes} onChange={(e) => setNotes(e.target.value)}
            rows={2} placeholder="Additional notes..."
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={createReq.isPending}>Submit Request</Button>
      </div>
    </Modal>
  )
}
