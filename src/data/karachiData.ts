import type { ComplaintCategory, ComplaintSeverity, KarachiTown, WeatherState } from '../types';

export const ADMIN_EMAIL = 'shakeel5552005@gmail.com';

export const CONSTRAINTS = {
  ticketIdMin: 4,
  ticketIdMax: 24,
  locationMin: 3,
  locationMax: 160,
  descriptionMin: 5,
  descriptionMax: 600,
  providerMin: 3,
  providerMax: 120,
  phoneMin: 7,
  phoneMax: 20,
  addressMin: 6,
  addressMax: 240,
  alertMessageMax: 280,
  latMin: 24.4,
  latMax: 25.6,
  lngMin: 66.5,
  lngMax: 67.6,
} as const;

export const KARACHI_CENTER: [number, number] = [24.892, 67.056];

export const TOWN_COORDS: Record<KarachiTown, [number, number]> = {
  'Gulshan-e-Iqbal': [24.918, 67.097],
  'North Nazimabad': [24.938, 67.043],
  'Clifton / DHA / Saddar': [24.839, 67.032],
  Lyari: [24.872, 66.994],
  'Korangi / Landhi': [24.836, 67.152],
  'Orangi / Baldia': [24.948, 66.988],
  'Surjani / North KHI': [25.025, 67.064],
  'Malir / Shah Faisal': [24.892, 67.185],
};

export interface WaterScheduleEntry {
  id: string;
  area: string;
  town: KarachiTown;
  timing: string;
  pressure: 'Good' | 'Medium' | 'Low' | 'None';
  status: 'Available Now' | 'Scheduled' | 'Low Pressure' | 'No Supply';
}

export const WATER_SCHEDULES: WaterScheduleEntry[] = [
  {
    id: 'ws-1',
    area: 'Gulshan-e-Iqbal Block 13-D & 14',
    town: 'Gulshan-e-Iqbal',
    timing: 'Today, 6:00 PM – 10:00 PM',
    pressure: 'Good',
    status: 'Available Now',
  },
  {
    id: 'ws-2',
    area: 'North Nazimabad Block H & J',
    town: 'North Nazimabad',
    timing: 'Tomorrow, 5:00 AM – 9:00 AM',
    pressure: 'Medium',
    status: 'Scheduled',
  },
  {
    id: 'ws-3',
    area: 'Clifton Block 2 & DHA Phase 6',
    town: 'Clifton / DHA / Saddar',
    timing: 'Today, 4:00 PM – 8:00 PM',
    pressure: 'Good',
    status: 'Available Now',
  },
  {
    id: 'ws-4',
    area: 'Lyari — Baghdadi & Chakiwara',
    town: 'Lyari',
    timing: 'Pending valve repair',
    pressure: 'None',
    status: 'No Supply',
  },
  {
    id: 'ws-5',
    area: 'Korangi Sector 32 & 33',
    town: 'Korangi / Landhi',
    timing: 'Today, 8:00 PM – 11:30 PM',
    pressure: 'Low',
    status: 'Low Pressure',
  },
  {
    id: 'ws-6',
    area: 'Orangi Town Sector 11½',
    town: 'Orangi / Baldia',
    timing: 'Delayed rotation cycle',
    pressure: 'None',
    status: 'No Supply',
  },
  {
    id: 'ws-7',
    area: 'Surjani Town Sector 7-A',
    town: 'Surjani / North KHI',
    timing: 'Tomorrow, 7:00 AM – 10:00 AM',
    pressure: 'Low',
    status: 'Low Pressure',
  },
  {
    id: 'ws-8',
    area: 'Malir Model Colony',
    town: 'Malir / Shah Faisal',
    timing: 'Today, 5:30 PM – 9:00 PM',
    pressure: 'Good',
    status: 'Available Now',
  },
];

export interface RainIntensityItem {
  area: string;
  mm: string;
  level: 'Heavy' | 'Moderate' | 'Light';
}

export const RAIN_INTENSITY_DATA: RainIntensityItem[] = [
  { area: 'Surjani / North Karachi', mm: '34 mm', level: 'Heavy' },
  { area: 'Gulshan / Shahrah-e-Faisal', mm: '22 mm', level: 'Moderate' },
  { area: 'Korangi / Malir', mm: '18 mm', level: 'Moderate' },
  { area: 'Clifton / DHA / Saddar', mm: '14 mm', level: 'Moderate' },
  { area: 'Orangi / Baldia', mm: '11 mm', level: 'Light' },
  { area: 'Lyari / Keamari', mm: '7 mm', level: 'Light' },
];

export interface NullahGaugeItem {
  name: string;
  capacityPct: number;
  state: 'Alert' | 'Elevated' | 'Normal';
  note: string;
}

export const NULLAH_GAUGES: NullahGaugeItem[] = [
  {
    name: 'Lyari River (Teen Hatti)',
    capacityPct: 81,
    state: 'Alert',
    note: 'Keep clear of riverbanks and low embankments.',
  },
  {
    name: 'Gujjar Nullah Basin',
    capacityPct: 74,
    state: 'Elevated',
    note: 'Choked culverts monitored near Nazimabad.',
  },
  {
    name: 'Orangi Nullah',
    capacityPct: 62,
    state: 'Elevated',
    note: 'Active desilting pumps stationed near Sector 10.',
  },
  {
    name: 'Mehmoodabad Nullah',
    capacityPct: 48,
    state: 'Normal',
    note: 'Steady outflow toward Korangi Creek.',
  },
];

export interface RoadAlertItem {
  id: string;
  name: string;
  status: 'Blocked' | 'Waterlogged' | 'Safe';
  detail: string;
  lat: number;
  lng: number;
}

export const ROAD_ALERTS: RoadAlertItem[] = [
  {
    id: 'rd-1',
    name: 'Gharibabad Underpass',
    status: 'Blocked',
    detail: '2.5 ft standing water. Use Liaquatabad Flyover instead.',
    lat: 24.9045,
    lng: 67.0536,
  },
  {
    id: 'rd-2',
    name: 'Shahrah-e-Faisal (Nursery / Karsaz)',
    status: 'Waterlogged',
    detail: 'Slow movement in outer lanes; dewatering pumps active.',
    lat: 24.8685,
    lng: 67.0725,
  },
  {
    id: 'rd-3',
    name: '4K Chowrangi Surjani',
    status: 'Waterlogged',
    detail: '1.5 ft rainwater pooling; avoid two-wheelers.',
    lat: 25.025,
    lng: 67.064,
  },
  {
    id: 'rd-4',
    name: 'Korangi Causeway',
    status: 'Waterlogged',
    detail: 'Overflow caution from Malir River; Jam Sadiq Bridge open.',
    lat: 24.832,
    lng: 67.105,
  },
  {
    id: 'rd-5',
    name: 'Nazimabad Underpass',
    status: 'Safe',
    detail: 'Cleared by pumps and open for normal traffic.',
    lat: 24.913,
    lng: 67.032,
  },
  {
    id: 'rd-6',
    name: 'Shahrah-e-Quaideen Flyover',
    status: 'Safe',
    detail: 'Clear upper corridor moving normally.',
    lat: 24.875,
    lng: 67.055,
  },
];

export interface RoPlantItem {
  id: string;
  name: string;
  area: string;
  timing: string;
  access: string;
  lat: number;
  lng: number;
}

export const RO_PLANTS: RoPlantItem[] = [
  {
    id: 'ro-1',
    name: 'Saylani RO Water Plant — Bahadurabad',
    area: 'Bahadurabad / Jamshed Town',
    timing: '6:00 AM – 11:00 PM',
    access: 'Free 20L / family',
    lat: 24.8825,
    lng: 67.0694,
  },
  {
    id: 'ro-2',
    name: 'Saylani Sabeel & RO — Lyari Chakiwara',
    area: 'Lyari',
    timing: '24/7 emergency access',
    access: 'Free clean water',
    lat: 24.871,
    lng: 66.995,
  },
  {
    id: 'ro-3',
    name: 'Saylani RO Plant — Korangi No. 5',
    area: 'Korangi / Landhi',
    timing: '7:00 AM – 10:00 PM',
    access: 'Free 20L / family',
    lat: 24.828,
    lng: 67.163,
  },
  {
    id: 'ro-4',
    name: 'Community Filtration Plant — Orangi 10',
    area: 'Orangi / Baldia',
    timing: '6:00 AM – 9:00 PM',
    access: 'Free drinking water',
    lat: 24.948,
    lng: 66.988,
  },
];

export interface HydrantItem {
  id: string;
  name: string;
  zone: string;
  lat: number;
  lng: number;
}

export const HYDRANTS: HydrantItem[] = [
  { id: 'hy-1', name: 'Safoora KW&SC Hydrant', zone: 'Gulshan / Scheme 33', lat: 24.9462, lng: 67.1456 },
  { id: 'hy-2', name: 'Sakhi Hassan Hydrant', zone: 'North Nazimabad', lat: 24.956, lng: 67.058 },
  { id: 'hy-3', name: 'NIPA Official Hydrant', zone: 'Gulshan / PECHS', lat: 24.9185, lng: 67.094 },
  { id: 'hy-4', name: 'Landhi Sherpao Hydrant', zone: 'Korangi / Landhi', lat: 24.843, lng: 67.198 },
];

export interface TankerProviderItem {
  name: string;
  type: 'Government Official' | 'NGO Relief' | 'Verified Private';
  rates: string;
  availability: string;
  eta: string;
}

export const TANKER_PROVIDERS: TankerProviderItem[] = [
  {
    name: 'KW&SC Official Hydrants (Safoora / Sakhi Hassan / NIPA)',
    type: 'Government Official',
    rates: 'Rs. 1,600 (1k) · Rs. 2,800 (2k) · Rs. 3,900 (3k)',
    availability: 'Available',
    eta: '2–4 hrs queue',
  },
  {
    name: 'Saylani Emergency Water Relief Unit',
    type: 'NGO Relief',
    rates: 'Free for verified shortage and flood zones',
    availability: 'Priority',
    eta: '1–2 hrs dispatch',
  },
  {
    name: 'Al-Karim Verified Tankers (Gulshan / Clifton)',
    type: 'Verified Private',
    rates: 'Rs. 3,500 (1k) · Rs. 5,500 (2k)',
    availability: 'Available',
    eta: '45 mins',
  },
  {
    name: 'Korangi / Landhi Union Tanker Service',
    type: 'Verified Private',
    rates: 'Rs. 3,200 (1k) · Rs. 4,800 (2k)',
    availability: 'Limited',
    eta: '90 mins',
  },
];

export const EMERGENCY_CONTACTS = [
  { name: 'KW&SC Helpline', phone: '1339', role: 'Leaks, tankers & sewerage' },
  { name: 'PDMA Sindh', phone: '1129', role: 'Flood & monsoon rescue' },
  { name: 'Rescue 1122', phone: '1122', role: 'Emergency evacuation' },
  { name: 'K-Electric', phone: '118', role: 'Fallen wires & rain faults' },
  { name: 'Edhi Foundation', phone: '115', role: 'Ambulance & relief' },
  { name: 'Saylani Relief', phone: '021111729526', role: 'Clean water & flood aid' },
];

export const CONSERVATION_TIPS = [
  {
    title: 'Install an auto float valve on overhead tanks',
    detail: 'Stops silent overflow every time the suction motor runs on scheduled line days.',
    saving: 'Up to 200 L / day',
  },
  {
    title: 'Reuse home RO reject water',
    detail: 'Reverse-osmosis units discharge up to 3 L per purified liter. Collect it for mopping and plants.',
    saving: 'Up to 60 L / day',
  },
  {
    title: 'Run the toilet cistern food-color leak test',
    detail: 'Add 3 drops of food coloring to the flush tank. If color enters the bowl within 15 minutes, replace the flapper seal.',
    saving: 'Leak prevention',
  },
  {
    title: 'Switch from hose pipe to bucket washing',
    detail: 'Use a bucket for cars and courtyards, and keep taps at half flow during wuzu and dishwashing.',
    saving: 'Up to 150 L / wash',
  },
];

export const FALLBACK_WEATHER: WeatherState = {
  tempC: 29,
  humidity: 68,
  windKmh: 18,
  rainMm: 0.4,
  condition: 'Coastal Breeze / Monsoon Watch',
  source: 'fallback',
  fetchedAt: 'Cached forecast',
  hourly: [
    { time: 'Now', probability: 30, rainMm: 0.4 },
    { time: '+1h', probability: 40, rainMm: 1.1 },
    { time: '+2h', probability: 60, rainMm: 3.4 },
    { time: '+3h', probability: 55, rainMm: 2.2 },
    { time: '+4h', probability: 35, rainMm: 0.8 },
    { time: '+5h', probability: 20, rainMm: 0.1 },
  ],
};

export interface SeedComplaintTemplate {
  id: string;
  ticketId: string;
  category: ComplaintCategory;
  town: KarachiTown;
  location: string;
  description: string;
  lat: number;
  lng: number;
  severity: ComplaintSeverity;
}

export const SAMPLE_SEED_COMPLAINTS: SeedComplaintTemplate[] = [
  {
    id: 'pa-1041',
    ticketId: 'PA-1041',
    category: 'Pipe Leakage',
    town: 'Gulshan-e-Iqbal',
    location: 'Main University Road near NIPA Flyover',
    description: '24-inch main line leaking heavily since morning, causing clean water wastage and slow road traffic.',
    lat: 24.918,
    lng: 67.0971,
    severity: 'High',
  },
  {
    id: 'pa-1040',
    ticketId: 'PA-1040',
    category: 'Flooded Street',
    town: 'Surjani / North KHI',
    location: '4K Chowrangi & Sector 7-A',
    description: '1.5 ft rainwater standing after blocked stormwater culvert. Two-wheelers cannot pass safely.',
    lat: 25.025,
    lng: 67.064,
    severity: 'High',
  },
  {
    id: 'pa-1039',
    ticketId: 'PA-1039',
    category: 'Water Shortage',
    town: 'Lyari',
    location: 'Baghdadi & Chakiwara main line',
    description: 'No scheduled line water supply for 6 days; residents requesting free RO tanker allocation.',
    lat: 24.8722,
    lng: 66.9936,
    severity: 'High',
  },
  {
    id: 'pa-1035',
    ticketId: 'PA-1035',
    category: 'Choked Sewer / Open Manhole',
    town: 'Korangi / Landhi',
    location: 'Korangi No. 4 Market junction',
    description: 'Overflowing sewer line sitting next to an exposed drinking-water valve chamber.',
    lat: 24.8358,
    lng: 67.152,
    severity: 'Medium',
  },
  {
    id: 'pa-1032',
    ticketId: 'PA-1032',
    category: 'Dirty / Contaminated Water',
    town: 'North Nazimabad',
    location: 'Block H near Five Star Chowrangi',
    description: 'Discolored tap water with odor reported during morning supply hours.',
    lat: 24.938,
    lng: 67.043,
    severity: 'Medium',
  },
];

export function formatRelativeTime(timestamp: { toDate?: () => Date } | null | undefined): string {
  if (!timestamp || typeof timestamp.toDate !== 'function') return 'Just now';
  const date = timestamp.toDate();
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
}

export function getSafeRouteRecommendation(from: string, to: string): string {
  if (from.includes('North Karachi')) {
    return `Avoid Nagan Chowrangi ground lane and Gharibabad Underpass. Take Sakhi Hassan Flyover, continue across Liaquatabad Flyover, and use Teen Hatti upper bridge toward ${to}.`;
  }
  if (from.includes('Korangi')) {
    return `Avoid Korangi Causeway overflow. Route via Jam Sadiq Bridge and Qayyumabad Flyover to connect cleanly toward ${to}.`;
  }
  if (from.includes('Gulshan')) {
    return `Use Rashid Minhas upper ramps and Shahrah-e-Quaideen Flyover. Avoid Nursery outer service lanes when heading to ${to}.`;
  }
  return `Favor elevated bridges via Clifton Bridge or Shahrah-e-Quaideen Flyover and avoid underpass dips while traveling toward ${to}.`;
}
