import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { RO_PLANTS, TANKER_PROVIDERS, formatRelativeTime } from '../data/karachiData';
import { createTankerRequest } from '../services/civicService';
import {
  KARACHI_TOWNS,
  type KarachiTown,
  type TankerCapacity,
  type TankerRequestDoc,
} from '../types';

interface TankerModuleProps {
  heading: string;
  subtitle: string;
  tankerRequests: TankerRequestDoc[];
  user: User | null;
  onRequireSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const CAPACITIES: TankerCapacity[] = [
  '1,000 Gallons',
  '2,000 Gallons',
  '3,000 Gallons',
  '5,000 Gallons',
];

export const TankerModule: React.FC<TankerModuleProps> = ({
  heading,
  subtitle,
  tankerRequests,
  user,
  onRequireSignIn,
  onNotify,
}) => {
  const [provider, setProvider] = useState(TANKER_PROVIDERS[0].name);
  const [capacity, setCapacity] = useState<TankerCapacity>('2,000 Gallons');
  const [town, setTown] = useState<KarachiTown>('Gulshan-e-Iqbal');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const tokenCode = await createTankerRequest(user, {
        provider,
        capacity,
        town,
        phone,
        address,
      });
      setPhone('');
      setAddress('');
      onNotify(`Tanker delivery token ${tokenCode} submitted.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to submit tanker request.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
        <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">Tanker providers and rates</h2>
              <span className="text-xs text-slate-500">Karachi tariffs</span>
            </div>
            <div className="divide-y divide-slate-100">
              {TANKER_PROVIDERS.map((p) => (
                <div key={p.name} className="py-3.5 space-y-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-900">{p.name}</h3>
                    <span className="text-xs font-medium text-emerald-700 shrink-0">
                      {p.availability}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    <span>{p.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono">{p.eta}</span>
                  </div>
                  <div className="text-xs text-slate-700 font-mono tabular-nums">{p.rates}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Free RO plants and community sabeels
              </h2>
              <span className="text-xs text-slate-500">No cost access</span>
            </div>
            <div className="divide-y divide-slate-100">
              {RO_PLANTS.map((plant) => (
                <div key={plant.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900">{plant.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {plant.area} · {plant.timing}
                    </div>
                  </div>
                  <span className="text-xs font-medium text-teal-700 shrink-0">{plant.access}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Request water delivery</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your phone number and street address stay private and visible only to you and authorized dispatchers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="tanker-provider" className="block text-xs font-medium text-slate-700 mb-1">
                Provider
              </label>
              <select
                id="tanker-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              >
                {TANKER_PROVIDERS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="tanker-capacity" className="block text-xs font-medium text-slate-700 mb-1">
                  Capacity
                </label>
                <select
                  id="tanker-capacity"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value as TankerCapacity)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  {CAPACITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tanker-town" className="block text-xs font-medium text-slate-700 mb-1">
                  Karachi town
                </label>
                <select
                  id="tanker-town"
                  value={town}
                  onChange={(e) => setTown(e.target.value as KarachiTown)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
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
              <label htmlFor="tanker-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone number
              </label>
              <input
                id="tanker-phone"
                type="tel"
                required
                minLength={7}
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-1234567"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg bg-white text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="tanker-address" className="block text-xs font-medium text-slate-700 mb-1">
                Delivery street address
              </label>
              <input
                id="tanker-address"
                type="text"
                required
                minLength={6}
                maxLength={240}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House number, street, sector or block"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] cursor-pointer disabled:opacity-60"
            >
              {user ? (submitting ? 'Submitting...' : 'Request tanker delivery') : 'Sign in to request tanker'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500 mb-2">
              {user ? 'Your tanker requests' : 'Sign in to view your delivery queue'}
            </h3>
            {!user ? (
              <p className="text-sm text-slate-500">
                Delivery requests are isolated per citizen account to protect phone and address privacy.
              </p>
            ) : tankerRequests.length === 0 ? (
              <p className="text-sm text-slate-500">No tanker requests submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {tankerRequests.map((req) => (
                  <div key={req.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-mono text-slate-500">
                        {req.tokenCode} · {req.capacity} · {formatRelativeTime(req.createdAt)}
                      </div>
                      <div className="text-sm font-medium text-slate-900 mt-0.5">{req.town}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{req.address}</div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        req.status === 'Delivered'
                          ? 'text-emerald-700'
                          : req.status === 'Dispatched'
                          ? 'text-amber-700'
                          : req.status === 'Cancelled'
                          ? 'text-slate-500'
                          : 'text-[#0369a1]'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
