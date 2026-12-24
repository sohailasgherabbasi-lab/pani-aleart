import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  deleteDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CONSTRAINTS,
  FALLBACK_WEATHER,
  SAMPLE_SEED_COMPLAINTS,
  TOWN_COORDS,
} from '../data/karachiData';
import type {
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintStatus,
  KarachiTown,
  TankerCapacity,
  TankerStatus,
  WeatherState,
} from '../types';

const PHOTO_CACHE_KEY = 'paani_alert_local_photos_v1';

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clampCoord(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Number(value.toFixed(4))));
}

function getSafeReporterLabel(user: User): string {
  const base = (user.displayName || user.email?.split('@')[0] || 'Karachi Citizen').trim();
  const first = base.split(/\s+/)[0] || 'Citizen';
  return first.slice(0, 60).length >= 2 ? first.slice(0, 60) : 'Citizen';
}

export function saveLocalPhotoPreview(ticketId: string, dataUrl: string): void {
  try {
    const raw = localStorage.getItem(PHOTO_CACHE_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[ticketId] = dataUrl;
    const keys = Object.keys(map);
    if (keys.length > 20) {
      delete map[keys[0]];
    }
    localStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota limits for local photo cache
  }
}

export function getLocalPhotoPreview(ticketId: string): string | null {
  try {
    const raw = localStorage.getItem(PHOTO_CACHE_KEY);
    if (!raw) return null;
    const map: Record<string, string> = JSON.parse(raw);
    return map[ticketId] || null;
  } catch {
    return null;
  }
}

export async function createComplaint(
  user: User,
  input: {
    category: ComplaintCategory;
    town: KarachiTown;
    location: string;
    description: string;
    lat?: number;
    lng?: number;
    severity: ComplaintSeverity;
    photoDataUrl?: string | null;
  }
): Promise<string> {
  const randomDigits = Math.floor(1100 + Math.random() * 8800);
  const ticketId = `PA-${randomDigits}`;
  const docId = `pa-${randomDigits}-${Date.now().toString(36)}`;
  const [fallbackLat, fallbackLng] = TOWN_COORDS[input.town];
  const location = input.location.trim().slice(0, CONSTRAINTS.locationMax);
  const description = input.description.trim().slice(0, CONSTRAINTS.descriptionMax);

  if (location.length < CONSTRAINTS.locationMin) {
    throw new Error('Please enter a street, block, or landmark (at least 3 characters).');
  }
  if (description.length < CONSTRAINTS.descriptionMin) {
    throw new Error('Please describe the issue briefly (at least 5 characters).');
  }

  const hasPhoto = Boolean(input.photoDataUrl);
  const ref = doc(db, 'complaints', sanitizeId(docId));

  try {
    await setDoc(ref, {
      ticketId,
      category: input.category,
      town: input.town,
      location,
      description,
      lat: clampCoord(input.lat ?? fallbackLat, CONSTRAINTS.latMin, CONSTRAINTS.latMax, fallbackLat),
      lng: clampCoord(input.lng ?? fallbackLng, CONSTRAINTS.lngMin, CONSTRAINTS.lngMax, fallbackLng),
      severity: input.severity,
      status: 'Pending',
      upvotes: 1,
      verifications: 1,
      hasPhoto,
      isPublic: true,
      reporterUid: user.uid,
      reporterLabel: getSafeReporterLabel(user),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (input.photoDataUrl) {
      saveLocalPhotoPreview(ticketId, input.photoDataUrl);
    }
    return ticketId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `complaints/${docId}`);
  }
}

export async function toggleComplaintReaction(
  user: User,
  complaintId: string,
  action: 'upvote' | 'verify',
  currentCount: number
): Promise<'applied' | 'already'> {
  const safeComplaintId = sanitizeId(complaintId);
  const voteRef = doc(db, 'complaints', safeComplaintId, 'votes', user.uid);
  const complaintRef = doc(db, 'complaints', safeComplaintId);

  try {
    const existingVoteSnap = await getDoc(voteRef);
    const batch = writeBatch(db);

    if (existingVoteSnap.exists()) {
      const data = existingVoteSnap.data();
      if (action === 'upvote' && data.upvoted === true) return 'already';
      if (action === 'verify' && data.verified === true) return 'already';

      batch.update(voteRef, {
        [action === 'upvote' ? 'upvoted' : 'verified']: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(voteRef, {
        uid: user.uid,
        upvoted: action === 'upvote',
        verified: action === 'verify',
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(complaintRef, {
      [action === 'upvote' ? 'upvotes' : 'verifications']: currentCount + 1,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return 'applied';
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `complaints/${safeComplaintId}`);
  }
}

export async function updateComplaintStatus(
  complaintId: string,
  status: ComplaintStatus,
  severity?: ComplaintSeverity
): Promise<void> {
  const safeId = sanitizeId(complaintId);
  const ref = doc(db, 'complaints', safeId);
  try {
    const patch: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (severity) {
      patch.severity = severity;
    }
    await updateDoc(ref, patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `complaints/${safeId}`);
  }
}

export async function deleteComplaintDoc(complaintId: string): Promise<void> {
  const safeId = sanitizeId(complaintId);
  try {
    await deleteDoc(doc(db, 'complaints', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `complaints/${safeId}`);
  }
}

export async function createTankerRequest(
  user: User,
  input: {
    provider: string;
    capacity: TankerCapacity;
    town: KarachiTown;
    phone: string;
    address: string;
  }
): Promise<string> {
  const phone = input.phone.trim().slice(0, CONSTRAINTS.phoneMax);
  const address = input.address.trim().slice(0, CONSTRAINTS.addressMax);
  const provider = input.provider.trim().slice(0, CONSTRAINTS.providerMax);

  if (!/^[0-9+\-\s]{7,20}$/.test(phone)) {
    throw new Error('Please enter a valid phone number (7–20 digits).');
  }
  if (address.length < CONSTRAINTS.addressMin) {
    throw new Error('Please enter a complete street address in Karachi.');
  }

  const randomDigits = Math.floor(1000 + Math.random() * 8999);
  const tokenCode = `TK-${randomDigits}`;
  const docId = `tk-${randomDigits}-${Date.now().toString(36)}`;
  const ref = doc(db, 'tankerRequests', sanitizeId(docId));

  try {
    await setDoc(ref, {
      tokenCode,
      provider,
      capacity: input.capacity,
      town: input.town,
      phone,
      address,
      status: 'Requested',
      requesterUid: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return tokenCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tankerRequests/${docId}`);
  }
}

export async function updateTankerStatus(
  requestId: string,
  status: TankerStatus
): Promise<void> {
  const safeId = sanitizeId(requestId);
  try {
    await updateDoc(doc(db, 'tankerRequests', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tankerRequests/${safeId}`);
  }
}

export async function updateGlobalRainAlert(
  user: User,
  heavyRainAlert: boolean,
  alertMessage: string
): Promise<void> {
  const safeMessage = alertMessage.trim().slice(0, CONSTRAINTS.alertMessageMax);
  try {
    await setDoc(doc(db, 'appSettings', 'global'), {
      heavyRainAlert,
      alertMessage: safeMessage,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'appSettings/global');
  }
}

export async function seedSampleKarachiComplaints(user: User): Promise<number> {
  const batch = writeBatch(db);
  const reporterLabel = getSafeReporterLabel(user);

  for (const tpl of SAMPLE_SEED_COMPLAINTS) {
    const ref = doc(db, 'complaints', tpl.id);
    batch.set(
      ref,
      {
        ticketId: tpl.ticketId,
        category: tpl.category,
        town: tpl.town,
        location: tpl.location,
        description: tpl.description,
        lat: tpl.lat,
        lng: tpl.lng,
        severity: tpl.severity,
        status: 'Pending',
        upvotes: 1,
        verifications: 1,
        hasPhoto: false,
        isPublic: true,
        reporterUid: user.uid,
        reporterLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  try {
    await batch.commit();
    return SAMPLE_SEED_COMPLAINTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'complaints');
  }
}

export async function fetchKarachiWeather(): Promise<WeatherState> {
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=24.8607&longitude=67.0011&current=temperature_2m,relative_humidity_2m,rain,wind_speed_10m&hourly=precipitation_probability,rain&forecast_days=1&timezone=Asia%2FKarachi';
    const response = await fetch(url);
    if (!response.ok) throw new Error('Weather API unavailable');
    const data = await response.json();

    const nowHour = new Date().getHours();
    const hourlyTimes: string[] = data?.hourly?.time ?? [];
    const hourlyProb: number[] = data?.hourly?.precipitation_probability ?? [];
    const hourlyRain: number[] = data?.hourly?.rain ?? [];

    const hourly = Array.from({ length: 6 }, (_, i) => {
      const idx = Math.min(nowHour + i, Math.max(0, hourlyTimes.length - 1));
      const hourStr = `${(idx % 24).toString().padStart(2, '0')}:00`;
      return {
        time: i === 0 ? 'Now' : hourStr,
        probability: Number(hourlyProb[idx] ?? 0),
        rainMm: Number(hourlyRain[idx] ?? 0),
      };
    });

    const rainMm = Number(data?.current?.rain ?? 0);
    return {
      tempC: Math.round(Number(data?.current?.temperature_2m ?? 29)),
      humidity: Math.round(Number(data?.current?.relative_humidity_2m ?? 65)),
      windKmh: Math.round(Number(data?.current?.wind_speed_10m ?? 16)),
      rainMm,
      condition: rainMm > 0 ? 'Active Rainfall in Karachi' : 'Coastal Breeze / Monsoon Watch',
      source: 'live',
      fetchedAt: new Date().toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' }),
      hourly,
    };
  } catch {
    return FALLBACK_WEATHER;
  }
}

export async function reverseGeocodeKarachi(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lng)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (typeof data?.display_name === 'string') {
      return data.display_name.split(',').slice(0, 3).join(', ').trim();
    }
    return null;
  } catch {
    return null;
  }
}

export function compressImageToDataUrl(file: File, maxWidth = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected photo.'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  });
}
