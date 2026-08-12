import type { CompanyResourceCategory } from '@/types'

export type FieldType = 'text' | 'number' | 'date' | 'select' | 'textarea'

export interface FieldDef {
  key: string
  label: string
  type: FieldType
  options?: string[]
  placeholder?: string
  span?: 1 | 2 // grid column span on larger screens
  section?: string // groups fields under a sub-heading in the form/view (e.g. "Purchase Invoice")
  showWhen?: string // only rendered once the field with this key has a value (e.g. show room count once a floor is picked)
}

export interface CategoryDef {
  id: CompanyResourceCategory
  group: string
  label: string
  shortLabel: string
  description: string
  // Which data keys show up as extra table columns (title is always the first column)
  columns: string[]
  fields: FieldDef[]
}

export const CATEGORIES: CategoryDef[] = [
  // 1.1 ────────────────────────────────────────────────────────────────────
  {
    id: 'building_info',
    group: 'Company Resources',
    label: 'General Building Information',
    shortLabel: 'Buildings',
    description: 'First record the building itself (11 floors total), then pick a floor to bring up that floor\'s detail form — rooms, rent, lease and tenant info.',
    columns: ['branch_location', 'floor', 'number_of_rooms', 'monthly_rent_etb', 'lease_end_date', 'tenant_name'],
    fields: [
      // ── Building-level info (always shown) ──────────────────────────────
      { key: 'branch_location', label: 'Building / Branch Location', type: 'text', placeholder: 'e.g. Bole HQ Building' },
      { key: 'number_of_floors', label: 'Total Number of Floors', type: 'number', placeholder: '11' },
      { key: 'total_area_sqm', label: 'Total Building Square Footage (m²)', type: 'number' },
      {
        key: 'floor', label: 'Select Floor', type: 'select',
        options: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', '6th Floor', '7th Floor', '8th Floor', '9th Floor', '10th Floor', '11th Floor'],
      },
      // ── Floor-level detail (only appears once a floor above is picked) ──
      { key: 'number_of_rooms', label: 'Number of Rooms on This Floor', type: 'number', showWhen: 'floor' },
      { key: 'rented_area_sqm', label: 'Rented Space on This Floor (m²)', type: 'number', showWhen: 'floor' },
      { key: 'vacant_area_sqm', label: 'Vacant Space on This Floor (m²)', type: 'number', showWhen: 'floor' },
      { key: 'monthly_rent_etb', label: 'Monthly Rent Amount (ETB)', type: 'number', showWhen: 'floor' },
      { key: 'rent_option', label: 'Rent Option', type: 'select', options: ['Rented Out', 'Company Own Use (Not Rented)', 'Vacant'], showWhen: 'floor' },
      { key: 'lease_start_date', label: 'Lease Agreement Start', type: 'date', showWhen: 'floor' },
      { key: 'lease_end_date', label: 'Lease Agreement Expiration', type: 'date', showWhen: 'floor' },
      { key: 'tenant_name', label: 'Tenant Name', type: 'text', showWhen: 'floor' },
      { key: 'tenant_contact', label: 'Tenant Contact', type: 'text', showWhen: 'floor' },
      { key: 'caretaker_name', label: 'Caretaker Name', type: 'text', showWhen: 'floor' },
      { key: 'caretaker_contact', label: 'Caretaker Contact', type: 'text', showWhen: 'floor' },
      { key: 'condition', label: 'Condition / Care Status', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'], showWhen: 'floor' },
      { key: 'other_info', label: 'Other Current Information', type: 'textarea', showWhen: 'floor' },
    ],
  },
  // 1.2 ────────────────────────────────────────────────────────────────────
  {
    id: 'parking_hall',
    group: 'Company Resources',
    label: 'Parking and Hall Rentals',
    shortLabel: 'Parking & Halls',
    description: 'Parking space and hall rental information across branches, tracked per floor with rent amount and caretaker details.',
    columns: ['resource_type', 'branch_location', 'floor', 'status', 'monthly_rate'],
    fields: [
      { key: 'resource_type', label: 'Resource Type', type: 'select', options: ['Parking', 'Hall'] },
      { key: 'branch_location', label: 'Branch / Location', type: 'text' },
      { key: 'floor', label: 'Floor', type: 'text', placeholder: 'e.g. Basement -1, Ground Floor, 2nd Floor' },
      { key: 'capacity', label: 'Capacity (spots / seats)', type: 'number' },
      { key: 'status', label: 'Status', type: 'select', options: ['Rented', 'Vacant'] },
      { key: 'monthly_rate', label: 'Monthly Rent Amount (ETB)', type: 'number' },
      { key: 'renter_name', label: 'Renter Name', type: 'text' },
      { key: 'renter_contact', label: 'Renter Contact', type: 'text' },
      { key: 'rental_start_date', label: 'Rental Start Date', type: 'date' },
      { key: 'rental_end_date', label: 'Rental End Date', type: 'date' },
      { key: 'caretaker_name', label: 'Caretaker Name', type: 'text' },
      { key: 'caretaker_contact', label: 'Caretaker Contact', type: 'text' },
      { key: 'condition', label: 'Condition / Care Status', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'] },
      { key: 'other_info', label: 'Other Information', type: 'textarea' },
    ],
  },
  // 1.3 ────────────────────────────────────────────────────────────────────
  {
    id: 'housing_units',
    group: 'Company Resources',
    label: '40/60 Housing Units',
    shortLabel: 'Housing Units',
    description: '40/60 housing units tracked per floor — rent amount, occupancy status, caretaker and lease/tenant details.',
    columns: ['unit_code', 'floor', 'branch_location', 'monthly_rent_etb', 'status', 'lease_end_date'],
    fields: [
      { key: 'unit_code', label: 'Unit Code / Number', type: 'text', placeholder: 'e.g. 40/60-Block A-12' },
      { key: 'branch_location', label: 'Site Location / Branch', type: 'text' },
      { key: 'floor', label: 'Floor', type: 'text', placeholder: 'e.g. Ground Floor, 3rd Floor' },
      { key: 'status', label: 'Status', type: 'select', options: ['Rented', 'Vacant', 'Company Use'] },
      { key: 'area_sqm', label: 'Square Footage (m²)', type: 'number' },
      { key: 'monthly_rent_etb', label: 'Monthly Rent Amount (ETB)', type: 'number' },
      { key: 'lease_start_date', label: 'Lease Agreement Start', type: 'date' },
      { key: 'lease_end_date', label: 'Lease Agreement Expiration', type: 'date' },
      { key: 'tenant_name', label: 'Tenant Name', type: 'text' },
      { key: 'tenant_contact', label: 'Tenant Contact', type: 'text' },
      { key: 'caretaker_name', label: 'Caretaker Name', type: 'text' },
      { key: 'caretaker_contact', label: 'Caretaker Contact', type: 'text' },
      { key: 'condition', label: 'Condition / Care Status', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'] },
      { key: 'other_info', label: 'Other Information', type: 'textarea' },
    ],
  },
  // 2.1 ────────────────────────────────────────────────────────────────────
  {
    id: 'vehicles',
    group: 'Vehicles',
    label: 'Vehicle Details',
    shortLabel: 'Vehicles',
    description: 'Fleet inventory, purchase dates, service schedule, lifespan and weekly fuel allocation.',
    columns: ['car_code', 'vehicle_type', 'plate_number', 'status', 'next_service_date'],
    fields: [
      { key: 'car_code', label: 'Car Code', type: 'text', placeholder: 'e.g. CAR-001' },
      { key: 'vehicle_type', label: 'Vehicle Type / Model', type: 'text', placeholder: 'e.g. Toyota Hilux' },
      { key: 'plate_number', label: 'Plate Number', type: 'text' },
      { key: 'purchase_date', label: 'Purchase Date', type: 'date' },
      { key: 'service_lifespan_years', label: 'Service Lifespan (years)', type: 'number' },
      { key: 'assigned_driver', label: 'Assigned Driver', type: 'text' },
      { key: 'last_service_date', label: 'Last Service Entry Date', type: 'date' },
      { key: 'next_service_date', label: 'Next Service / Exit Date', type: 'date' },
      { key: 'weekly_fuel_liters', label: 'Weekly Fuel Allocation (liters)', type: 'number' },
      { key: 'fuel_frequency', label: 'Fuel Frequency', type: 'text', placeholder: 'e.g. 2x per week' },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'In Service', 'Retired'] },
    ],
  },
  // 3.1 ────────────────────────────────────────────────────────────────────
  {
    id: 'capital_goods_inventory',
    group: 'Capital Goods / Fixed Assets',
    label: 'Regular & Bulk Inventory Movements',
    shortLabel: 'Inventory Movements',
    description: 'Capital goods entering/leaving the warehouse via bulk and standard purchases.',
    columns: ['item_type', 'serial_number', 'movement_type', 'movement_date'],
    fields: [
      { key: 'item_type', label: 'Item Type', type: 'text', placeholder: 'e.g. Excavator, Generator' },
      { key: 'serial_number', label: 'Serial Number', type: 'text' },
      { key: 'country_of_origin', label: 'Country of Origin / Purchase', type: 'text' },
      { key: 'purchase_type', label: 'Purchase Type', type: 'select', options: ['Bulk', 'Standard'] },
      { key: 'movement_type', label: 'Movement Type', type: 'select', options: ['In (Received)', 'Out (Dispatched)'] },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'movement_date', label: 'Movement Date', type: 'date' },
      { key: 'warehouse_location', label: 'Warehouse Location', type: 'text' },
    ],
  },
  // 3.2 ────────────────────────────────────────────────────────────────────
  {
    id: 'capital_goods_repossessed',
    group: 'Capital Goods / Fixed Assets',
    label: 'Repossessed Assets',
    shortLabel: 'Repossessed Assets',
    description: 'Capital goods/assets entering and exiting the warehouse through repossession.',
    columns: ['item_type', 'serial_number', 'status', 'repossession_date'],
    fields: [
      { key: 'item_type', label: 'Item Type', type: 'text' },
      { key: 'serial_number', label: 'Serial Number', type: 'text' },
      { key: 'country_of_origin', label: 'Country of Origin / Purchase', type: 'text' },
      { key: 'repossession_date', label: 'Repossession Date', type: 'date' },
      { key: 'exit_date', label: 'Warehouse Exit Date', type: 'date' },
      { key: 'condition', label: 'Condition', type: 'select', options: ['New', 'Good', 'Fair', 'Poor'] },
      { key: 'warehouse_location', label: 'Warehouse Location', type: 'text' },
      { key: 'status', label: 'Status', type: 'select', options: ['In Warehouse', 'Resold', 'Disposed'] },
    ],
  },
  // 4 ─────────────────────────────────────────────────────────────────────
  {
    id: 'fixed_assets_consumables',
    group: 'Capital Goods / Fixed Assets',
    label: 'Fixed Asset Registration',
    shortLabel: 'Fixed Assets',
    description: 'Register each fixed asset with its purchase invoice details and track transfers between locations.',
    columns: ['asset_id', 'description', 'purchase_price', 'current_location'],
    fields: [
      { key: 'asset_id', label: 'Asset ID', type: 'text', placeholder: 'e.g. FA-2026-014' },
      { key: 'description', label: 'Description', type: 'textarea' },

      // Purchase Invoice section
      { key: 'invoice_date', label: 'Date', type: 'date', section: 'Purchase Invoice' },
      { key: 'invoice_number', label: 'Number', type: 'text', section: 'Purchase Invoice' },
      { key: 'invoice_quantity', label: 'Quantity', type: 'number', section: 'Purchase Invoice' },
      { key: 'purchase_price', label: 'Purchase Price (ETB)', type: 'number', section: 'Purchase Invoice' },

      // Fixed Asset Transfer Form section
      { key: 'transfer_date', label: 'Date', type: 'date', section: 'Fixed Asset Transfer Form' },
      { key: 'transfer_number', label: 'Number', type: 'text', section: 'Fixed Asset Transfer Form' },
      { key: 'transfer_quantity', label: 'Quantity', type: 'number', section: 'Fixed Asset Transfer Form' },
      { key: 'current_location', label: 'Fixed Asset Current Location', type: 'text', section: 'Fixed Asset Transfer Form' },
      { key: 'feedback', label: 'Feedback', type: 'textarea', section: 'Fixed Asset Transfer Form' },
    ],
  },
  // 5 ─────────────────────────────────────────────────────────────────────
  {
    id: 'capital_goods_received',
    group: 'Capital Goods / Fixed Assets',
    label: 'Capital Goods Received',
    shortLabel: 'Capital Goods Received',
    description: 'Goods received note — capital goods received into the company, with supplier, contract and receipt details.',
    columns: ['type_of_capital_goods', 'supplier_name', 'quantity', 'total_price'],
    fields: [
      { key: 'type_of_capital_goods', label: 'Type of Capital Goods', type: 'text', placeholder: 'e.g. Excavator, Generator' },
      { key: 'description', label: 'Description of Capital Goods', type: 'textarea' },
      { key: 'model_number', label: 'Capital Goods Model No', type: 'text' },
      { key: 'quantity', label: 'Quantity of Capital Goods', type: 'number' },
      { key: 'unit_price', label: 'Unit Price (ETB)', type: 'number' },
      { key: 'total_price', label: 'Total Price (ETB)', type: 'number' },
      { key: 'supplier_name', label: 'Supplier Name', type: 'text' },
      { key: 'lessor_identification_number', label: 'Lessor Identification Number', type: 'text' },
      { key: 'received_receipt_number', label: 'Received Receipt No', type: 'text' },
      { key: 'purchase_contract_number', label: 'Capital Goods Purchase Contract Number', type: 'text' },
      { key: 'date_received', label: 'Date Received', type: 'date' },
      { key: 'date_delivered', label: 'Date Delivered', type: 'date' },
    ],
  },
  // 6 ─────────────────────────────────────────────────────────────────────
  {
    id: 'capital_goods_delivered',
    group: 'Capital Goods / Fixed Assets',
    label: 'Capital Goods Delivered',
    shortLabel: 'Capital Goods Delivered',
    description: 'Capital goods delivered out from the company, with supplier, contract and receipt details.',
    columns: ['type_of_capital_goods', 'supplier_name', 'quantity', 'total_price'],
    fields: [
      { key: 'type_of_capital_goods', label: 'Type of Capital Goods', type: 'text', placeholder: 'e.g. Excavator, Generator' },
      { key: 'description', label: 'Description of Capital Goods', type: 'textarea' },
      { key: 'model_number', label: 'Capital Goods Model No', type: 'text' },
      { key: 'quantity', label: 'Quantity of Capital Goods', type: 'number' },
      { key: 'unit_price', label: 'Unit Price (ETB)', type: 'number' },
      { key: 'total_price', label: 'Total Price (ETB)', type: 'number' },
      { key: 'supplier_name', label: 'Supplier Name', type: 'text' },
      { key: 'lessor_identification_number', label: 'Lessor Identification Number', type: 'text' },
      { key: 'received_receipt_number', label: 'Received Receipt No', type: 'text' },
      { key: 'purchase_contract_number', label: 'Capital Goods Purchase Contract Number', type: 'text' },
      { key: 'date_received', label: 'Date Received', type: 'date' },
      { key: 'date_delivered', label: 'Date Delivered', type: 'date' },
    ],
  },
  // 7 ─────────────────────────────────────────────────────────────────────
  {
    id: 'capital_goods_warehouse',
    group: 'Capital Goods / Fixed Assets',
    label: 'Capital Goods at Warehouse',
    shortLabel: 'Capital Goods at Warehouse',
    description: 'Capital goods currently held at the warehouse, acquired either in bulk or directly from a supplier.',
    columns: ['enterprise_name', 'acquisition_type', 'quantity', 'total_price'],
    fields: [
      { key: 'enterprise_name', label: 'Enterprise Name', type: 'text' },
      { key: 'acquisition_type', label: 'Acquisition Type', type: 'select', options: ['Bulk', 'Direct from Supplier'] },
      { key: 'description', label: 'Description of Capital Goods', type: 'textarea' },
      { key: 'model_number', label: 'Model Number', type: 'text' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'unit_price', label: 'Unit Price (ETB)', type: 'number' },
      { key: 'total_price', label: 'Total Price (ETB)', type: 'number' },
      { key: 'company_capital_goods_id', label: "Company's Capital Goods Identification Number", type: 'text' },
      { key: 'supplier_name', label: 'Supplier Name', type: 'text' },
      { key: 'machinery_delivered_date', label: 'Machinery Delivered Date', type: 'date' },
      { key: 'date_received', label: 'Date Received', type: 'date' },
      { key: 'subcity', label: 'Subcity', type: 'text' },
      { key: 'delivered_mediator_name', label: 'Delivered Mediator Name', type: 'text' },
      { key: 'lease_officer_name', label: 'Lease Officer Name', type: 'text' },
      { key: 'delivered_pad_number', label: 'Delivered Pad Number', type: 'text' },
    ],
  },
]

export const CATEGORY_MAP: Record<string, CategoryDef> = Object.fromEntries(CATEGORIES.map(c => [c.id, c]))

export const CATEGORY_GROUPS: { group: string; categories: CategoryDef[] }[] = Array.from(
  CATEGORIES.reduce((m, c) => {
    if (!m.has(c.group)) m.set(c.group, [])
    m.get(c.group)!.push(c)
    return m
  }, new Map<string, CategoryDef[]>())
).map(([group, categories]) => ({ group, categories }))
