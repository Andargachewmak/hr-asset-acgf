import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Table, Th, Td, Button, SearchInput, Modal, Input, Select, Skeleton, EmptyState } from '@/components/ui'
import {
  useCompanyResources, useCreateCompanyResource,
  useUpdateCompanyResource, useDeleteCompanyResource,
} from '@/hooks'
import { formatDate } from '@/lib/utils'
import { downloadCompanyResourceAttachment } from '@/lib/api'
import type { CompanyResource, CompanyResourceCategory } from '@/types'
import { CATEGORIES, CATEGORY_GROUPS, CATEGORY_MAP, type FieldDef } from './categoryConfig'
import toast from 'react-hot-toast'

const VALID_CATEGORIES = new Set(CATEGORIES.map(c => c.id))

export function CompanyResourcesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const catParam = searchParams.get('cat')
  const initialCategory: CompanyResourceCategory =
    catParam && VALID_CATEGORIES.has(catParam as CompanyResourceCategory) ? (catParam as CompanyResourceCategory) : 'building_info'
  const [category, setCategoryState] = useState<CompanyResourceCategory>(initialCategory)
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [editItem, setEditItem] = useState<CompanyResource | null>(null)
  const [viewItem, setViewItem] = useState<CompanyResource | null>(null)
  const [deleteItem, setDeleteItem] = useState<CompanyResource | null>(null)

  // Keep the active tab in sync with sidebar links like /company-resources?cat=vehicles.
  useEffect(() => {
    if (catParam && VALID_CATEGORIES.has(catParam as CompanyResourceCategory) && catParam !== category) {
      setCategoryState(catParam as CompanyResourceCategory)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catParam])

  const setCategory = (c: CompanyResourceCategory) => {
    setCategoryState(c)
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('cat', c)
      return next
    }, { replace: true })
  }

  const def = CATEGORY_MAP[category]
  const currentGroup = CATEGORY_GROUPS.find(g => g.group === def.group) ?? CATEGORY_GROUPS[0]
  const groupCategoryIds = useMemo(() => new Set(currentGroup.categories.map(c => c.id)), [currentGroup])

  const { data: items, isLoading } = useCompanyResources({ category, search: search || undefined })
  // Scoped to the sidebar section the user actually clicked into (e.g. just "Vehicles", or just
  // "Company Resources") — not every category in the system. Insights and the tab-switcher below
  // should only ever reflect the dashboard the user navigated to, not the whole registry.
  const { data: allItemsRaw } = useCompanyResources()
  const groupItems = useMemo(() => (allItemsRaw ?? []).filter(i => groupCategoryIds.has(i.category)), [allItemsRaw, groupCategoryIds])
  const insights = useMemo(() => computeInsights(groupItems), [groupItems])

  return (
    <div className="space-y-5">
      {/* Insight / alert card — only the one relevant to this sidebar section */}
      {def.group === 'Company Resources' && (
        <InsightCard
          label="Leases expiring within 60 days"
          value={insights.expiringLeases.length}
          tone={insights.expiringLeases.length > 0 ? 'warn' : 'ok'}
          detail={insights.expiringLeases.slice(0, 3).map(i => i.title).join(', ')}
        />
      )}
      {def.group === 'Vehicles' && (
        <InsightCard
          label="Vehicles due for service (14 days)"
          value={insights.dueVehicles.length}
          tone={insights.dueVehicles.length > 0 ? 'warn' : 'ok'}
          detail={insights.dueVehicles.slice(0, 3).map(i => i.title).join(', ')}
        />
      )}
      {def.group === 'Capital Goods / Fixed Assets' && (
        <InsightCard
          label="Capital goods at warehouse"
          value={insights.inWarehouse.length}
          tone="ok"
          detail={insights.inWarehouse.slice(0, 3).map(i => i.title).join(', ')}
        />
      )}

      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-white truncate">{def.label}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{def.description}</p>
        </div>
        <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-2 flex-wrap shrink-0">
          <SearchInput value={search} onChange={setSearch} placeholder="Search records..." className="w-full sm:w-52" />
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)} className="whitespace-nowrap">
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Record
          </Button>
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="p-5 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !items || items.length === 0 ? (
          <EmptyState title="No records yet" description={`Add the first ${def.label.toLowerCase()} entry to get started.`} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                {def.columns.map(col => (
                  <Th key={col}>{def.fields.find(f => f.key === col)?.label ?? col}</Th>
                ))}
                <Th>Updated</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.id} className="hover:bg-white/2 transition-colors group">
                  <Td className="text-white font-medium">
                    {item.title || '—'}{item.has_attachment && <span className="ml-1.5 text-slate-500" title="Has attachment">📎</span>}
                  </Td>
                  {def.columns.map(col => (
                    <Td key={col}>{formatValue(item.data?.[col])}</Td>
                  ))}
                  <Td className="text-xs text-slate-600">{formatDate(item.updated_at)}</Td>
                  <Td>
                    <div className="flex items-center gap-1 transition-opacity">
                      <Button size="sm" variant="ghost" className="text-xs py-1 px-2" onClick={() => setViewItem(item)}>View</Button>
                      <Button size="sm" variant="ghost" className="text-xs py-1 px-2 text-brand-400 hover:text-brand-300 border-brand-500/20 hover:border-brand-500/40" onClick={() => setEditItem(item)}>Edit</Button>
                      <Button size="sm" variant="danger" className="text-xs py-1 px-2" onClick={() => setDeleteItem(item)}>Delete</Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ResourceFormModal
        mode="add"
        open={addOpen}
        category={category}
        onClose={() => setAddOpen(false)}
      />

      {editItem && (
        <ResourceFormModal
          mode="edit"
          open={true}
          category={editItem.category}
          item={editItem}
          onClose={() => setEditItem(null)}
        />
      )}

      {viewItem && (
        <ViewResourceModal item={viewItem} onClose={() => setViewItem(null)} onEdit={() => { setEditItem(viewItem); setViewItem(null) }} />
      )}

      {deleteItem && (
        <DeleteResourceModal item={deleteItem} onClose={() => setDeleteItem(null)} />
      )}
    </div>
  )
}

function formatValue(v?: string) {
  if (!v) return <span className="text-slate-600">—</span>
  return v
}

// ─── Cross-category insights ────────────────────────────────────────────────────
const LEASE_END_KEYS = ['lease_end_date', 'rental_end_date']
const DAYS = (n: number) => n * 24 * 60 * 60 * 1000

function computeInsights(items: CompanyResource[]) {
  const now = Date.now()
  const expiringLeases = items.filter(i => {
    if (!['building_info', 'parking_hall', 'housing_units'].includes(i.category)) return false
    return LEASE_END_KEYS.some(k => {
      const d = i.data?.[k]
      if (!d) return false
      const t = new Date(d).getTime()
      return t - now <= DAYS(60) && t - now >= -DAYS(3650)
    })
  })
  const dueVehicles = items.filter(i => {
    if (i.category !== 'vehicles') return false
    const d = i.data?.next_service_date
    if (!d) return false
    const t = new Date(d).getTime()
    return t - now <= DAYS(14)
  })
  const inWarehouse = items.filter(i => i.category === 'capital_goods_warehouse')
  return { expiringLeases, dueVehicles, inWarehouse }
}

function InsightCard({ label, value, tone, detail }: { label: string; value: number; tone: 'ok' | 'warn' | 'danger'; detail?: string }) {
  const toneClasses = {
    ok: 'border-white/7 text-slate-300',
    warn: 'border-amber-500/25 text-amber-400',
    danger: 'border-red-500/25 text-red-400',
  }[tone]
  return (
    <Card className={`p-4 border ${toneClasses}`}>
      <p className="text-xs font-medium text-slate-500 tracking-wide">{label}</p>
      <p className="text-2xl font-semibold mt-1">{value}</p>
      {detail && <p className="text-[11px] text-slate-600 mt-1 truncate">{detail}</p>}
    </Card>
  )
}

// ─── Generic field renderer ────────────────────────────────────────────────────
function ResourceFields({ fields, data, update }: { fields: FieldDef[]; data: Record<string, string>; update: (k: string, v: string) => void }) {
  const renderField = (f: FieldDef) => {
    if (f.type === 'select') {
      return (
        <Select
          key={f.key}
          label={f.label}
          value={data[f.key] || ''}
          onChange={v => update(f.key, v)}
          options={[{ value: '', label: 'Select…' }, ...(f.options ?? []).map(o => ({ value: o, label: o }))]}
        />
      )
    }
    if (f.type === 'textarea') {
      return (
        <div key={f.key} className="sm:col-span-2 flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">{f.label}</label>
          <textarea
            value={data[f.key] || ''}
            onChange={e => update(f.key, e.target.value)}
            rows={3}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
      )
    }
    return (
      <Input
        key={f.key}
        label={f.label}
        type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
        value={data[f.key] || ''}
        onChange={e => update(f.key, e.target.value)}
        placeholder={f.placeholder}
      />
    )
  }

  // Fields without a `section` render directly in the top grid; fields sharing a
  // `section` (e.g. "Purchase Invoice") are grouped under their own sub-heading.
  // `showWhen` fields (e.g. room count) only appear once the referenced field has a value.
  const visible = (f: FieldDef) => !f.showWhen || !!data[f.showWhen]
  const plain = fields.filter(f => !f.section && visible(f))
  const sections = Array.from(new Set(fields.filter(f => f.section && visible(f)).map(f => f.section!)))

  return (
    <div className="space-y-5">
      {plain.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{plain.map(renderField)}</div>
      )}
      {sections.map(section => (
        <div key={section} className="rounded-xl border border-white/8 p-4 space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{section}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.filter(f => f.section === section && visible(f)).map(renderField)}
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Add / Edit Modal ───────────────────────────────────────────────────────────
function ResourceFormModal({
  mode, open, category, item, onClose,
}: { mode: 'add' | 'edit'; open: boolean; category: CompanyResourceCategory; item?: CompanyResource; onClose: () => void }) {
  const def = CATEGORY_MAP[category]
  const createRes = useCreateCompanyResource()
  const updateRes = useUpdateCompanyResource()
  const [title, setTitle] = useState(item?.title ?? '')
  const [notes, setNotes] = useState(item?.notes ?? '')
  const [data, setData] = useState<Record<string, string>>(() => item?.data ?? {})
  const [attachment, setAttachment] = useState<{ data: string; name: string; mime: string } | null>(null)
  const update = (k: string, v: string) => setData(d => ({ ...d, [k]: v }))

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      setAttachment({ data: dataUrl.split(',')[1], name: file.name, mime: file.type })
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit() {
    if (!title.trim()) {
      toast.error('Please give this record a title / name')
      return
    }
    try {
      const attachmentFields = attachment
        ? { attachment_data: attachment.data, attachment_name: attachment.name, attachment_mime: attachment.mime }
        : {}
      if (mode === 'add') {
        await createRes.mutateAsync({ category, title, data, notes, ...attachmentFields })
        toast.success('Record added successfully')
      } else if (item) {
        await updateRes.mutateAsync({ id: item.id, updates: { title, data, notes, ...attachmentFields } })
        toast.success('Record updated successfully')
      }
      onClose()
    } catch {
      toast.error(`Failed to ${mode === 'add' ? 'add' : 'update'} record`)
    }
  }

  const pending = mode === 'add' ? createRes.isPending : updateRes.isPending

  return (
    <Modal open={open} onClose={onClose} title={`${mode === 'add' ? 'Add' : 'Edit'} ${def.label}`} size="lg">
      <div className="space-y-4">
        <Input label="Title / Name *" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Bole HQ Building" />
        <ResourceFields fields={def.fields} data={data} update={update} />
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Additional notes..."
            rows={3}
            className="w-full bg-surface-2 border border-white/8 rounded-xl px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none focus:border-brand-500/60 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-slate-400 tracking-wide">Attach File</label>
          <input
            type="file" onChange={handleAttachment}
            className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-brand-500/10 file:text-brand-400 hover:file:bg-brand-500/20 cursor-pointer"
          />
          {attachment ? (
            <p className="text-[11px] text-emerald-400">✓ {attachment.name}</p>
          ) : item?.has_attachment ? (
            <button
              type="button"
              onClick={() => downloadCompanyResourceAttachment(item.id, item.title || 'attachment')}
              className="text-[11px] text-brand-400 hover:text-brand-300 text-left"
            >
              📎 Current attachment on file — click to download, or choose a new file above to replace it
            </button>
          ) : null}
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="primary" onClick={handleSubmit} loading={pending}>
          {mode === 'add' ? 'Add Record' : 'Save Changes'}
        </Button>
      </div>
    </Modal>
  )
}

// ─── View Modal ─────────────────────────────────────────────────────────────────
function ViewResourceModal({ item, onClose, onEdit }: { item: CompanyResource; onClose: () => void; onEdit: () => void }) {
  const def = CATEGORY_MAP[item.category]
  const visible = (f: FieldDef) => !f.showWhen || !!item.data?.[f.showWhen]
  const plain = def.fields.filter(f => !f.section && visible(f))
  const sections = Array.from(new Set(def.fields.filter(f => f.section && visible(f)).map(f => f.section!)))
  const fieldValue = (f: FieldDef) => (
    <div key={f.key}>
      <p className="text-xs font-medium text-slate-500 tracking-wide mb-0.5">{f.label}</p>
      <p className="text-sm text-slate-200">{item.data?.[f.key] || <span className="text-slate-600">—</span>}</p>
    </div>
  )
  return (
    <Modal open={true} onClose={onClose} title={item.title || def.label} size="lg">
      <div className="space-y-5">
        <div className="pb-3 border-b border-white/7">
          <p className="text-xs font-medium text-slate-500 tracking-wide">{def.label}</p>
        </div>
        {plain.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">{plain.map(fieldValue)}</div>
        )}
        {sections.map(section => (
          <div key={section} className="rounded-xl border border-white/8 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{section}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              {def.fields.filter(f => f.section === section && visible(f)).map(fieldValue)}
            </div>
          </div>
        ))}
        {item.notes && (
          <div className="pt-3 border-t border-white/7">
            <p className="text-xs font-medium text-slate-400 tracking-wide mb-1.5">Notes</p>
            <p className="text-sm text-slate-300 leading-relaxed">{item.notes}</p>
          </div>
        )}
        {item.has_attachment && (
          <div className="pt-3 border-t border-white/7">
            <p className="text-xs font-medium text-slate-400 tracking-wide mb-1.5">Attachment</p>
            <button
              onClick={() => downloadCompanyResourceAttachment(item.id, item.title || 'attachment')}
              className="text-sm text-brand-400 hover:text-brand-300"
            >
              📎 Download attached file
            </button>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={onEdit}>Edit Record</Button>
      </div>
    </Modal>
  )
}

// ─── Delete Confirm Modal ───────────────────────────────────────────────────────
function DeleteResourceModal({ item, onClose }: { item: CompanyResource; onClose: () => void }) {
  const deleteRes = useDeleteCompanyResource()
  async function handleDelete() {
    try {
      await deleteRes.mutateAsync(item.id)
      toast.success('Record removed')
      onClose()
    } catch {
      toast.error('Failed to delete record')
    }
  }
  return (
    <Modal open={true} onClose={onClose} title="Delete Record" size="sm">
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-red-500/5 border border-red-500/15">
          <div className="w-8 h-8 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">{item.title || 'Untitled record'}</p>
            <p className="text-xs text-slate-400">{CATEGORY_MAP[item.category].label}</p>
          </div>
        </div>
        <p className="text-sm text-slate-400">This will permanently remove this record. This action cannot be undone.</p>
      </div>
      <div className="flex justify-end gap-2 mt-6 pt-5 border-t border-white/7">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="danger" onClick={handleDelete} loading={deleteRes.isPending}>Delete Record</Button>
      </div>
    </Modal>
  )
}
