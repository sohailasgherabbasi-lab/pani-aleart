import type { Language, ModuleId } from './types';

export interface NavItemConfig {
  id: ModuleId;
  labelEn: string;
  labelUr: string;
  shortEn: string;
  shortUr: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'weather', labelEn: 'Rain & Weather', labelUr: 'بارش اور موسم', shortEn: 'Weather', shortUr: 'موسم' },
  { id: 'availability', labelEn: 'Water Availability', labelUr: 'پانی کی دستیابی', shortEn: 'Water', shortUr: 'پانی' },
  { id: 'leakage', labelEn: 'Leakage Reporting', labelUr: 'لیکیج رپورٹ', shortEn: 'Leaks', shortUr: 'لیکیج' },
  { id: 'flood', labelEn: 'Flood & Road Map', labelUr: 'سیلاب اور نقشہ', shortEn: 'Map', shortUr: 'نقشہ' },
  { id: 'tanker', labelEn: 'Tanker Assistance', labelUr: 'ٹینکر سروس', shortEn: 'Tankers', shortUr: 'ٹینکر' },
  { id: 'community', labelEn: 'Community Reports', labelUr: 'عوامی شکایات', shortEn: 'Community', shortUr: 'شکایات' },
  { id: 'conservation', labelEn: 'Water Conservation', labelUr: 'پانی کی بچت', shortEn: 'Conserve', shortUr: 'بچت' },
  { id: 'admin', labelEn: 'Admin Dashboard', labelUr: 'ایڈمن ڈیش بورڈ', shortEn: 'Admin', shortUr: 'ایڈمن' },
];

export const COPY: Record<
  Language,
  {
    appTitle: string;
    allKarachi: string;
    signIn: string;
    signOut: string;
    adminBadge: string;
    heavyRainTitle: string;
    heavyRainDefault: string;
    weatherHeading: string;
    weatherSub: string;
    availabilityHeading: string;
    availabilitySub: string;
    leakageHeading: string;
    leakageSub: string;
    floodHeading: string;
    floodSub: string;
    tankerHeading: string;
    tankerSub: string;
    communityHeading: string;
    communitySub: string;
    conservationHeading: string;
    conservationSub: string;
    adminHeading: string;
    adminSub: string;
  }
> = {
  en: {
    appTitle: 'Paani Alert',
    allKarachi: 'All Karachi',
    signIn: 'Sign in with Google',
    signOut: 'Sign out',
    adminBadge: 'Authority',
    heavyRainTitle: 'Heavy rain warning for Karachi',
    heavyRainDefault:
      'Elevated pooling risk along Shahrah-e-Faisal, Surjani 4K Chowrangi, and Gharibabad Underpass. Avoid low-lying nullah embankments.',
    weatherHeading: 'Rain & Weather Alert',
    weatherSub: 'Live Karachi weather telemetry, hourly rainfall forecast, town intensity, and nullah flood watch.',
    availabilityHeading: 'Water Availability Tracker',
    availabilitySub: 'Check where line water is running across Karachi, review supply timings, and file shortage reports.',
    leakageHeading: 'Leakage Reporting & Tracking',
    leakageSub: 'Submit pipeline bursts with GPS address lookup, optional photo evidence, and live ticket tracking.',
    floodHeading: 'Flood & Road Monitoring',
    floodSub: 'Interactive Karachi map with CartoDB & Esri satellite layers, safe route corridors, and emergency helplines.',
    tankerHeading: 'Water Tanker Assistance',
    tankerSub: 'Compare official KW&SC hydrant tariffs, free Saylani relief water, and verified private tankers.',
    communityHeading: 'Community Reports & Verification',
    communitySub: 'Browse citizen complaints across Karachi, upvote urgent cases, and verify active neighborhood issues.',
    conservationHeading: 'Water Conservation',
    conservationSub: 'Estimate household daily consumption in liters, gallons, and monthly tankers with saving guidance.',
    adminHeading: 'Admin & Authority Dashboard',
    adminSub: 'Live city-wide complaint analytics, status dispatch controls, tanker queue management, and CSV export.',
  },
  ur: {
    appTitle: 'پانی الرٹ',
    allKarachi: 'پورا کراچی',
    signIn: 'گوگل سے سائن ان کریں',
    signOut: 'سائن آؤٹ',
    adminBadge: 'انتظامیہ',
    heavyRainTitle: 'کراچی میں شدید بارش کی وارننگ',
    heavyRainDefault:
      'شاہراہ فیصل، سرجانی فور کے چورنگی اور غریب آباد انڈرپاس پر پانی جمع ہونے کا خدشہ ہے۔ نالوں کے کناروں سے دور رہیں۔',
    weatherHeading: 'بارش اور موسم کا الرٹ',
    weatherSub: 'کراچی کا براہِ راست موسم، گھنٹہ وار بارش کی پیشگوئی، علاقائی شدت اور نالوں کی صورتحال۔',
    availabilityHeading: 'پانی کی دستیابی ٹریکر',
    availabilitySub: 'دیکھیں کس علاقے میں پانی آ رہا ہے، سپلائی کا وقت معلوم کریں اور قلت کی شکایت درج کریں۔',
    leakageHeading: 'لیکیج رپورٹنگ اور ٹریکنگ',
    leakageSub: 'جی پی ایس ایڈریس، تصویر کے پیش نظارے اور لائیو ٹکٹ ٹریکنگ کے ساتھ پائپ لیکیج رپورٹ کریں۔',
    floodHeading: 'سیلاب اور سڑکوں کی نگرانی',
    floodSub: 'کارٹو ڈی بی اور سیٹلائٹ کراچی نقشہ، محفوظ راستوں کے مشورے اور ہنگامی رابطہ نمبر۔',
    tankerHeading: 'واٹر ٹینکر سہولت',
    tankerSub: 'سرکاری ہائیڈرنٹ ریٹس، سیلانی مفت پانی اور منظور شدہ ٹینکرز کا موازنہ اور بکنگ کریں۔',
    communityHeading: 'عوامی شکایات اور تصدیق',
    communitySub: 'علاقائی مسائل دیکھیں، ووٹ دیں اور پڑوسیوں کی شکایات کی تصدیق کریں۔',
    conservationHeading: 'پانی کی بچت',
    conservationSub: 'گھریلو پانی کے روزانہ استعمال کا حساب لگائیں اور بچت کے عملی طریقے جانیں۔',
    adminHeading: 'ایڈمن اور اتھارٹی ڈیش بورڈ',
    adminSub: 'علاقائی اعدادوشمار، شکایات کے اسٹیٹس کی اپڈیٹ، ٹینکر کیو اور سی ایس وی ایکسپورٹ۔',
  },
};
