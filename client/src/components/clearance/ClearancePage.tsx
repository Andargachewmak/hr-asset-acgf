import { useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '@/lib/auth'
import { Card, Table, Th, Td, Badge, Button, Modal, Input, Skeleton, EmptyState } from '@/components/ui'
import { EmployeePicker } from '@/components/ui/EmployeePicker'
import {
  useClearanceRequests, useCreateClearanceRequest,
  useUpdateClearanceApproval, useRejectClearanceRequest,
} from '@/hooks'
import { downloadClearanceDoc, downloadClearanceCertificate, CLEARANCE_DEPARTMENTS } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { ClearanceRequest, ClearanceApproval } from '@/lib/api'

export default function ClearancePage() {
  const user = useAuth((s) => s.user)
  const isHR = user?.role === 'admin' || user?.role === 'hr_director'
  const { data: items, isLoading } = useClearanceRequests()
  const [addOpen, setAddOpen] = useState(false)
  const [selected, setSelected] = useState<ClearanceRequest | null>(null)

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Clearance Requests</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Fill in your full name, application date and last working date. All 7 directorates below must sign off before a clearance certificate is issued.
          </p>
        </div>
        <div className="w-full sm:w-auto sm:ml-auto shrink-0">
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)} className="whitespace-nowrap w-full sm:w-auto justify-center">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Request Clearance
          </Button>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !items || items.length === 0 ? (
          <EmptyState title="No clearance requests yet" description="Submit a request when an employee is leaving the organization." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Employee</Th>
                <Th>Application Date</Th>
                <Th>Last Working Date</Th>
                <Th>Directorate Sign-off</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const approvedCount = item.approvals?.filter(a => a.status === 'approved').length ?? 0
                const total = CLEARANCE_DEPARTMENTS.length
                return (
                  <tr key={item.id} className="hover:bg-white/2 transition-colors group">
                    <Td className="text-white font-medium">{item.employee?.full_name || `${item.employee?.first_name ?? ''} ${item.employee?.last_name ?? ''}`.trim() || item.employee_id}</Td>
                    <Td className="text-xs">{item.application_date ? formatDate(item.application_date) : '—'}</Td>
                    <Td className="text-xs">{item.last_working_date ? formatDate(item.last_working_date) : '—'}</Td>
                    <Td>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                        approvedCount === total ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                        : item.status === 'rejected' ? 'bg-red-500/15 text-red-400 border-red-500/25'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/25'
                      }`}>
                        {approvedCount}/{total} approved
                      </span>
                    </Td>
                    <Td><Badge status={item.status} /></Td>
                    <Td>
                      <div className="flex items-center gap-1 transition-opacity">
                        <Button size="sm" variant="ghost" className="text-xs py-1 px-2" onClick={() => setSelected(item)}>
                          {isHR && item.status === 'pending' ? 'Review' : 'View'}
                        </Button>
                        {item.status === 'approved' && (
                          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-emerald-400" onClick={() => downloadClearanceCertificate(item.id)}>
                            Certificate
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <NewClearanceModal open={addOpen} onClose={() => setAddOpen(false)} isHR={isHR} />
      {selected && (
        <ClearanceDetailModal item={selected} isHR={isHR} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}

// ─── New Clearance Request ──────────────────────────────────────────────────────
function NewClearanceModal({ open, onClose, isHR }: { open: boolean; onClose: () => void; isHR: boolean }) {
  const createReq = useCreateClearanceRequest()
  const user = useAuth((s) => s.user)
  const [employeeId, setEmployeeId] = useState('')
  const [applicationDate, setApplicationDate] = useState('')
  const [lastWorkingDate, setLastWorkingDate] = useState('')
  const [reason, setReason] = useState('')
  const [docFile, setDocFile] = useState<{ data: string; name: string; mime: string } | null>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setDocFile({ data: (reader.result as string).split(',')[1], name: file.name, mime: file.type })
    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    if (isHR && !employeeId) { toast.error('Please select an employee'); return }
    if (!applicationDate || !lastWorkingDate) {
      toast.error('Please fill in the application date and last working date')
      return
    }
    try {
      await createReq.mutateAsync({
        employee_id: isHR ? employeeId : undefined,
        application_date: applicationDate,
        last_working_date: lastWorkingDate,
        reason: reason || undefined,
        doc_data: docFile?.data, doc_name: docFile?.name, doc_mime: docFile?.mime,
      })
      toast.success('Clearance request submitted — routed to all 7 directorates for sign-off')
      setEmployeeId(''); setApplicationDate(''); setLastWorkingDate(''); setReason(''); setDocFile(null)
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit clearance request')
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Request Clearance" size="lg">
      <div className="space-y-4">
        {isHR ? (
          <EmployeePicker label="Employee *" value={employeeId} onChange={(id) => setEmployeeId(id)} required />
        ) : (
          <Input label="Full Name" value={user?.name ?? ''} disabled />
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Application Date *"
            type="date"
            value={applicationDate}
            onChange={(e) => setApplicationDate(e.target.value)}
          />
          <Input
            label="Last Working Date *"
            type="date"
            value={lastWorkingDate}
            onChange={(e) => setLastWorkingDate(e.target.value)}
          />
        </div>
        <Input label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Resignation, termination, retirement…" />
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Attach Document (resignation letter, termination letter…)</label>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            onChange={handleFile}
            className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-brand-500/10 file:text-brand-400 hover:file:bg-brand-500/20 cursor-pointer"
          />
          {docFile && <p className="text-[11px] text-emerald-400">✓ {docFile.name}</p>}
        </div>
        <div className="rounded-xl border border-white/8 p-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">This request will be routed to</p>
          <div className="flex flex-wrap gap-1.5">
            {CLEARANCE_DEPARTMENTS.map(dep => (
              <span key={dep} className="text-[11px] px-2 py-0.5 rounded-full bg-surface-2 border border-white/10 text-slate-400">{dep}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={createReq.isPending}>Submit Request</Button>
      </div>
    </Modal>
  )
}

// ─── Detail / Directorate Sign-off Modal ────────────────────────────────────────
function ClearanceDetailModal({ item, isHR, onClose }: { item: ClearanceRequest; isHR: boolean; onClose: () => void }) {
  const rejectReq = useRejectClearanceRequest()
  const finalized = item.status !== 'pending'

  return (
    <Modal open={true} onClose={onClose} title="Clearance Request" size="lg">
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 pb-4 border-b border-white/7">
          <div>
            <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">Full Name</p>
            <p className="text-sm text-slate-200">{item.employee?.full_name || `${item.employee?.first_name ?? ''} ${item.employee?.last_name ?? ''}`.trim() || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">Status</p>
            <Badge status={item.status} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">According to Your Application, Date</p>
            <p className="text-sm text-slate-200">{item.application_date ? formatDate(item.application_date) : '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">Starting From — Date for Leaving the Job</p>
            <p className="text-sm text-slate-200">{item.last_working_date ? formatDate(item.last_working_date) : '—'}</p>
          </div>
          {item.reason && (
            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">Reason</p>
              <p className="text-sm text-slate-200">{item.reason}</p>
            </div>
          )}
          {item.doc_name && (
            <div>
              <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">Attached Document</p>
              <button onClick={() => downloadClearanceDoc(item.id, item.doc_name!)} className="text-xs text-brand-400 hover:text-brand-300">
                📎 {item.doc_name}
              </button>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Directorate Sign-off (all 7 required)</p>
          <div className="space-y-2">
            {CLEARANCE_DEPARTMENTS.map(dep => {
              const approval = item.approvals?.find(a => a.department === dep)
              if (!approval) return null
              return <ApprovalRow key={dep} clearanceId={item.id} approval={approval} isHR={isHR} finalized={finalized} />
            })}
          </div>
        </div>

        {item.status === 'rejected' && item.rejection_reason && (
          <div className="rounded-xl border border-red-500/25 bg-red-500/5 p-3">
            <p className="text-xs font-medium text-red-400 mb-1">Rejection Reason</p>
            <p className="text-sm text-slate-300">{item.rejection_reason}</p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Close</Button>
        {isHR && !finalized && (
          <Button
            variant="danger"
            onClick={async () => {
              const reason = window.prompt('Reason for rejecting this clearance request:') ?? ''
              try {
                await rejectReq.mutateAsync({ id: item.id, reason })
                toast.success('Clearance request rejected')
                onClose()
              } catch (e) {
                toast.error(e instanceof Error ? e.message : 'Failed to reject request')
              }
            }}
            loading={rejectReq.isPending}
          >
            Reject Entire Request
          </Button>
        )}
        {item.status === 'approved' && (
          <Button variant="primary" onClick={() => downloadClearanceCertificate(item.id)}>Download Certificate</Button>
        )}
      </div>
    </Modal>
  )
}

// ─── One directorate's row: boss name / position / suggestion + approve/reject ──
function ApprovalRow({
  clearanceId, approval, isHR, finalized,
}: { clearanceId: string; approval: ClearanceApproval; isHR: boolean; finalized: boolean }) {
  const updateApproval = useUpdateClearanceApproval()
  const [bossName, setBossName] = useState(approval.boss_name ?? '')
  const [position, setPosition] = useState(approval.position ?? '')
  const [suggestion, setSuggestion] = useState(approval.suggestion ?? '')
  const editable = isHR && !finalized && approval.status === 'pending'

  async function save(status?: 'approved' | 'rejected') {
    try {
      await updateApproval.mutateAsync({
        clearanceId, approvalId: approval.id,
        updates: { boss_name: bossName, position, suggestion, status },
      })
      if (status) toast.success(`${approval.department}: ${status}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to update sign-off')
    }
  }

  return (
    <div className="rounded-xl border border-white/8 p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-white">{approval.department}</p>
        <Badge status={approval.status} />
      </div>
      {editable ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <Input label="Boss Name" value={bossName} onChange={(e) => setBossName(e.target.value)} placeholder="Full name" />
          <Input label="Position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Title" />
          <Input label="Suggestion" value={suggestion} onChange={(e) => setSuggestion(e.target.value)} placeholder="Remarks / suggestion" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-400">
          <p><span className="text-slate-600">Boss Name:</span> {approval.boss_name || '—'}</p>
          <p><span className="text-slate-600">Position:</span> {approval.position || '—'}</p>
          <p><span className="text-slate-600">Suggestion:</span> {approval.suggestion || '—'}</p>
        </div>
      )}
      {editable && (
        <div className="flex justify-end gap-2 mt-2.5">
          <Button size="sm" variant="ghost" className="text-xs py-1 px-2" onClick={() => save()} loading={updateApproval.isPending}>Save</Button>
          <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-red-400" onClick={() => save('rejected')} loading={updateApproval.isPending}>Reject</Button>
          <Button size="sm" variant="primary" className="text-xs py-1 px-2" onClick={() => save('approved')} loading={updateApproval.isPending}>Approve</Button>
        </div>
      )}
    </div>
  )
}
