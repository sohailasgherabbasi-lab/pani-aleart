import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { LocateFixed, Search, Upload } from 'lucide-react';
import { TOWN_COORDS } from '../data/karachiData';
import {
  compressImageToDataUrl,
  createComplaint,
  getLocalPhotoPreview,
  reverseGeocodeKarachi,
} from '../services/civicService';
import {
  KARACHI_TOWNS,
  type ComplaintDoc,
  type ComplaintSeverity,
  type KarachiTown,
} from '../types';

interface LeakageModuleProps {
  heading: string;
  subtitle: string;
  complaints: ComplaintDoc[];
  user: User | null;
  prefilledCoords: { lat: number; lng: number } | null;
  initialTicketId: string | null;
  onRequireSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const LEAK_TYPES = [
  'Main Supply Line Burst',
  'Street Pipeline Leakage',
  'Broken Valve / Joint Leak',
  'Sewage Mixing in Water Line',
] as const;

export const LeakageModule: React.FC<LeakageModuleProps> = ({
  heading,
  subtitle,
  complaints,
  user,
  prefilledCoords,
  initialTicketId,
  onRequireSignIn,
  onNotify,
}) => {
  const [leakType, setLeakType] = useState<string>(LEAK_TYPES[0]);
  const [town, setTown] = useState<KarachiTown>('Gulshan-e-Iqbal');
  const [location, setLocation] = useState('');
  const [lat, setLat] = useState('24.9180');
  const [lng, setLng] = useState('67.0971');
  const [severity, setSeverity] = useState<ComplaintSeverity>('High');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [trackInput, setTrackInput] = useState(initialTicketId || '');
  const [activeTicketId, setActiveTicketId] = useState<string | null>(initialTicketId);

  useEffect(() => {
    if (prefilledCoords) {
      setLat(prefilledCoords.lat.toFixed(4));
      setLng(prefilledCoords.lng.toFixed(4));
    }
  }, [prefilledCoords]);

  useEffect(() => {
    if (initialTicketId) {
      setTrackInput(initialTicketId);
      setActiveTicketId(initialTicketId);
    }
  }, [initialTicketId]);

  const leakComplaints = useMemo(
    () =>
      complaints.filter(
        (c) => c.category === 'Pipe Leakage' || c.category === 'Dirty / Contaminated Water'
      ),
    [complaints]
  );

  const trackedComplaint = useMemo(() => {
    if (!activeTicketId) return leakComplaints[0] || complaints[0] || null;
    const normalized = activeTicketId.trim().toLowerCase();
    return complaints.find((c) => c.ticketId.toLowerCase() === normalized) || null;
  }, [activeTicketId, complaints, leakComplaints]);

  const trackedLocalPhoto = useMemo(
    () => (trackedComplaint ? getLocalPhotoPreview(trackedComplaint.ticketId) : null),
    [trackedComplaint]
  );

  function handleTownChange(nextTown: KarachiTown) {
    setTown(nextTown);
    const [tLat, tLng] = TOWN_COORDS[nextTown];
    setLat(tLat.toFixed(4));
    setLng(tLng.toFixed(4));
  }

  function handleDetectGps() {
    if (!navigator.geolocation) {
      onNotify('Geolocation is unavailable in this browser. Enter coordinates manually.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLat(nextLat.toFixed(4));
        setLng(nextLng.toFixed(4));
        const address = await reverseGeocodeKarachi(nextLat, nextLng);
        if (address) {
          setLocation(address.slice(0, 140));
          onNotify('GPS coordinates and street address filled.');
        } else {
          onNotify('GPS coordinates captured.');
        }
        setLocating(false);
      },
      () => {
        onNotify('Location permission declined. Select a Karachi town or click the map.', 'error');
        setLocating(false);
      },
      { timeout: 8000 }
    );
  }

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPhotoPreview(null);
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoPreview(compressed);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to process image.', 'error');
    }
  }

  async function handleSubmitLeak(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const category = leakType.includes('Sewage') ? 'Dirty / Contaminated Water' : 'Pipe Leakage';
      const ticketId = await createComplaint(user, {
        category,
        town,
        location: `${leakType} — ${location.trim()}`.slice(0, 160),
        description,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        severity,
        photoDataUrl: photoPreview,
      });
      setLocation('');
      setDescription('');
      setPhotoPreview(null);
      setActiveTicketId(ticketId);
      setTrackInput(ticketId);
      onNotify(`Leakage ticket ${ticketId} created and synced.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not submit leakage report.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  const currentStep = !trackedComplaint
    ? 0
    : trackedComplaint.status === 'Resolved'
    ? 3
    : trackedComplaint.status === 'In Progress'
    ? 2
    : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
        <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-4">
            <h2 className="text-base font-semibold text-slate-900">Report pipe leakage</h2>
            <button
              type="button"
              onClick={handleDetectGps}
              disabled={locating}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              {locating ? 'Locating...' : 'Detect GPS'}
            </button>
          </div>

          <form onSubmit={handleSubmitLeak} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="leak-type" className="block text-xs font-medium text-slate-700 mb-1">
                  Leakage type
                </label>
                <select
                  id="leak-type"
                  value={leakType}
                  onChange={(e) => setLeakType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
                >
                  {LEAK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="leak-town" className="block text-xs font-medium text-slate-700 mb-1">
                  Karachi town
                </label>
                <select
                  id="leak-town"
                  value={town}
                  onChange={(e) => handleTownChange(e.target.value as KarachiTown)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
                >
                  {KARACHI_TOWNS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="leak-location" className="block text-xs font-medium text-slate-700 mb-1">
                Street or landmark
              </label>
              <input
                id="leak-location"
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Opposite Bait-ul-Mukarram, University Road"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="leak-lat" className="block text-xs font-medium text-slate-700 mb-1">
                  Latitude
                </label>
                <input
                  id="leak-lat"
                  type="text"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
                />
              </div>
              <div>
                <label htmlFor="leak-lng" className="block text-xs font-medium text-slate-700 mb-1">
                  Longitude
                </label>
                <input
                  id="leak-lng"
                  type="text"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
                />
              </div>
              <div>
                <label htmlFor="leak-sev" className="block text-xs font-medium text-slate-700 mb-1">
                  Urgency
                </label>
                <select
                  id="leak-sev"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as ComplaintSeverity)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="leak-desc" className="block text-xs font-medium text-slate-700 mb-1">
                Description
              </label>
              <textarea
                id="leak-desc"
                rows={3}
                required
                minLength={5}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Note pipe diameter, flooding spread, or duration of leak"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>

            <div>
              <label
                htmlFor="leak-photo"
                className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Attach photo evidence (saved locally for preview)
              </label>
              <input
                id="leak-photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              {photoPreview && (
                <div className="mt-3 flex items-center gap-3">
                  <img
                    src={photoPreview}
                    alt="Leakage preview"
                    referrerPolicy="no-referrer"
                    className="w-28 h-20 object-cover rounded-lg border border-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    className="text-xs text-red-700 hover:underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] cursor-pointer disabled:opacity-60"
            >
              {user ? (submitting ? 'Submitting...' : 'Submit leakage complaint') : 'Sign in to submit complaint'}
            </button>
          </form>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Track complaint status</h2>
            <p className="text-xs text-slate-500 mt-0.5">Search any ticket ID such as PA-1041.</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setActiveTicketId(trackInput.trim() || null);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                placeholder="Enter ticket ID (e.g. PA-1041)"
                className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Track
            </button>
          </form>

          {trackedComplaint ? (
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200/80 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-slate-500 font-mono">
                    {trackedComplaint.ticketId} · {trackedComplaint.town}
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {trackedComplaint.category}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">{trackedComplaint.location}</div>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    trackedComplaint.status === 'Resolved'
                      ? 'text-emerald-700'
                      : trackedComplaint.status === 'In Progress'
                      ? 'text-amber-700'
                      : 'text-red-700'
                  }`}
                >
                  {trackedComplaint.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {['Submitted', 'Dispatched', 'Resolved'].map((label, idx) => {
                  const stepNum = idx + 1;
                  const done = currentStep >= stepNum;
                  return (
                    <div key={label} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          done ? 'bg-[#0369a1]' : 'bg-slate-200'
                        }`}
                      />
                      <div
                        className={`text-xs font-medium ${
                          done ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {label}
                      </div>
                    </div>
                  );
                })}
              </div>

              {trackedLocalPhoto && (
                <img
                  src={trackedLocalPhoto}
                  alt="Attached leakage evidence"
                  referrerPolicy="no-referrer"
                  className="w-40 h-28 object-cover rounded-lg border border-slate-200"
                />
              )}
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-lg text-sm text-slate-500">
              {activeTicketId
                ? `No ticket found matching "${activeTicketId}".`
                : 'No leakage tickets have been logged yet.'}
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-500 mb-2">Recent leakage reports</h3>
            <div className="divide-y divide-slate-100">
              {leakComplaints.length === 0 ? (
                <p className="py-3 text-sm text-slate-500">
                  Submitted pipe leakage reports will appear here for live tracking.
                </p>
              ) : (
                leakComplaints.slice(0, 5).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTrackInput(item.ticketId);
                      setActiveTicketId(item.ticketId);
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded px-1 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-slate-500">
                        {item.ticketId} · {item.town}
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {item.location}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                        item.status === 'Resolved'
                          ? 'text-emerald-700'
                          : item.status === 'In Progress'
                          ? 'text-amber-700'
                          : 'text-red-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
