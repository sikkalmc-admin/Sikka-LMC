export interface Invoice {
  invoiceNumber: string;
  ewaybill?: string;
  material: string;
  package: number;
  uom: string;
  weight?: number;
  weightUom?: string;
}

export interface CNDetails {
  cnNumber: string;
  cnDate: string;
  paymentTerm: string;
  carrierName: string;
  carrierAddress?: string;
  consignorName: string;
  consignorAddress?: string;
  consigneeName: string;
  consigneeAddress?: string;
  fromCity: string;
  toCity: string;
  material: string;
  uom: string;
  weight: number;
  freightAmount: number;
  gstPaidBy: string;
}

export interface Order {
  id: string;
  plant: string;
  saleOrder: string;
  date: string;
  consignor: string;
  from: string;
  consignee: string;
  shipToParty: string;
  destination: string;
  material: string;
  quantity: number;
  uom: string;
  status: 'Open Order' | 'Indent' | 'Loading' | 'In-Transit' | 'Unloading' | 'POD Pending' | 'Closed' | 'Rejection' | 'Cancelled' | 'SRN Posted';
  indentQty?: number;
  remainingQty: number;
  vehicleNumber?: string;
  driverMobile?: string;
  vehicleOwnerMobile?: string;
  invoices?: Invoice[];
  cnDetails?: CNDetails;
  transporterName?: string;
  dispatchedQty?: number;
  fleetType?: 'Own' | 'Contract' | 'Market Hired';
  tripId?: string;
  freightAmount?: number;
  rate?: number;
  gpsLink?: string;
  timestamp?: string;
  trackingLink?: string;
  carrier?: string;
  route?: string;
  cancelledBy?: string;
  arrivalDate?: string;
  unloadDate?: string;
  rejectReason?: string;
  otherCharges?: { amount: number; type: string; timestamp: string }[];
  debitDetails?: { amount: number; type: string; product?: string; shortQty?: number; remark?: string; timestamp: string }[];
  tdsDetails?: { amount: number; timestamp: string }[];
  payments?: { amount: number; date: string; receiver: string; type: string; timestamp: string }[];
  podUploaded?: boolean;
  podUrl?: string;
  podFileName?: string;
  srnNumber?: string;
  srnDate?: string;
  srnPosted?: boolean;
}

export interface GateEntry {
  id: string;
  plant: string;
  vehicleNumber: string;
  driverName: string;
  driverMobile: string;
  dlNumber: string;
  purpose: 'Loading' | 'Unloading';
  entryTime?: string;
  exitTime?: string;
  status: 'UPCOMING' | 'INSIDE' | 'OUT';
  material?: string;
  quantity?: number;
  uom?: string;
  consignor?: string;
  fromLocation?: string;
  consignee?: string;
  shipToParty?: string;
  cnNumber?: string;
  invoice?: string;
  outType?: 'Loaded' | 'Empty' | 'Unloaded' | 'Not Unload';
  stayHours?: string;
  route?: string;
  assignedQty?: number;
  tripId?: string;
}

export interface Trip {
  id: string;
  vehicle: string;
  driver: string;
  status: string;
  route: string;
  revenue: number;
}

export interface VehicleGPS {
  vehicleNumber: string;
  lat: number;
  lng: number;
  speed: number;
  lastUpdate: string;
  status: string;
  address?: string;
  ignition?: boolean;
}

export interface VehicleIconSetting {
  id: string;
  vehicleNumber: string;
  iconUrl: string;
}
