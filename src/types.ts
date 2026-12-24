import type { Timestamp } from 'firebase/firestore';

export type ModuleId =
  | 'weather'
  | 'availability'
  | 'leakage'
  | 'flood'
  | 'tanker'
  | 'community'
  | 'conservation'
  | 'admin';

export type Language = 'en' | 'ur';

export const KARACHI_TOWNS = [
  'Gulshan-e-Iqbal',
  'North Nazimabad',
  'Clifton / DHA / Saddar',
  'Lyari',
  'Korangi / Landhi',
  'Orangi / Baldia',
  'Surjani / North KHI',
  'Malir / Shah Faisal',
] as const;

export type KarachiTown = (typeof KARACHI_TOWNS)[number];

export const COMPLAINT_CATEGORIES = [
  'Pipe Leakage',
  'Flooded Street',
  'Water Shortage',
  'Choked Sewer / Open Manhole',
  'Dirty / Contaminated Water',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export type ComplaintSeverity = 'Low' | 'Medium' | 'High';
export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved';

export type TankerCapacity =
  | '1,000 Gallons'
  | '2,000 Gallons'
  | '3,000 Gallons'
  | '5,000 Gallons';

export type TankerStatus = 'Requested' | 'Dispatched' | 'Delivered' | 'Cancelled';

export interface ComplaintDoc {
  id: string;
  ticketId: string;
  category: ComplaintCategory;
  town: KarachiTown;
  location: string;
  description: string;
  lat: number;
  lng: number;
  severity: ComplaintSeverity;
  status: ComplaintStatus;
  upvotes: number;
  verifications: number;
  hasPhoto: boolean;
  isPublic: boolean;
  reporterUid: string;
  reporterLabel: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TankerRequestDoc {
  id: string;
  tokenCode: string;
  provider: string;
  capacity: TankerCapacity;
  town: KarachiTown;
  phone: string;
  address: string;
  status: TankerStatus;
  requesterUid: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AppSettingDoc {
  heavyRainAlert: boolean;
  alertMessage: string;
  updatedBy: string;
  updatedAt: Timestamp | null;
}

export interface VoteDoc {
  uid: string;
  upvoted: boolean;
  verified: boolean;
  updatedAt: Timestamp | null;
}

export interface WeatherState {
  tempC: number;
  humidity: number;
  windKmh: number;
  rainMm: number;
  condition: string;
  source: 'live' | 'fallback';
  fetchedAt: string;
  hourly: {
    time: string;
    probability: number;
    rainMm: number;
  }[];
}
