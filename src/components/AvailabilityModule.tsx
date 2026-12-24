import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Search } from 'lucide-react';
import { WATER_SCHEDULES } from '../data/karachiData';
import { createComplaint } from '../services/civicService';
import { KARACHI_TOWNS, type ComplaintDoc, type KarachiTown } from '../types';

interface AvailabilityModuleProps {
  heading: string;
  subtitle: string;
  selectedTown: string;
  complaints: ComplaintDoc[];
  user: User | null;
  onRequireSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const STATUS_FILTERS = ['All', 'Available Now', 'Scheduled', 'Low Pressure', 'No Supply'] as const;

export const AvailabilityModule: React.FC<AvailabilityModuleProps> = ({
  heading,
  subtitle,
  selectedTown,
  complaints,
  user,
  onRequireSignIn,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('All');

  const [town, setTown] = useState<KarachiTown>('Lyari');
  const [location, setLocation] = useState('');
  const [duration, setDuration] = useState('4 Days');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WATER_SCHEDULES.filter((item) => {
      const matchTown = selectedTown === 'All Karachi' || item.town === selectedTown;
      const matchStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchSearch =
        !q || item.area.toLowerCase().includes(q) || item.town.toLowerCase().includes(q);
      return matchTown && matchStatus && matchSearch;
    });
  }, [selectedTown, statusFilter, searchQuery]);

  const activeShortages = useMemo(
    () => complaints.filter((c) => c.category === 'Water Shortage' && c.status !== 'Resolved').length,
    [complaints]
  );

  const availableNowCount = WATER_SCHEDULES.filter((s) => s.status === 'Available Now').length;
  const scheduledCount = WATER_SCHEDULES.filter((s) => s.status === 'Scheduled').length;
  const lowPressureCount = WATER_SCHEDULES.filter((s) => s.status === 'Low Pressure').length;

  async function handleSubmitShortage(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const ticketId = await createComplaint(user, {
        category: 'Water Shortage',
        town,
        location,
        description: `No supply for ${duration}. ${description}`.trim(),
        severity: duration.includes('7+') ? 'High' : 'Medium',
      });
      setLocation('');
      setDescription('');
      onNotify(`Shortage report ${ticketId} published to the live Karachi tracker.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to submit shortage report.', 'error');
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

      {/* Flat KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Available now</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {availableNowCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Active KW&SC zones</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Scheduled next</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-[#0369a1] mt-1">
            {scheduledCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Upcoming rotation</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Low pressure</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {lowPressureCount}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Tail-end blocks</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Open shortage tickets</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-red-700 mt-1">
            {activeShortages}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Live citizen reports</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Area-wise line supply schedule</h2>
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search block or town"
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4">Area / Block</th>
                  <th className="py-2.5 pr-4">Next Supply Window</th>
                  <th className="py-2.5 pr-4">Pressure</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchedules.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                      No supply schedules match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredSchedules.map((row) => {
                    const statusTone =
                      row.status === 'Available Now'
                        ? 'text-emerald-700'
                        : row.status === 'Scheduled'
                        ? 'text-[#0369a1]'
                        : row.status === 'Low Pressure'
                        ? 'text-amber-700'
                        : 'text-red-700';
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <div className="font-medium text-slate-900">{row.area}</div>
                          <div className="text-xs text-slate-500">{row.town}</div>
                        </td>
                        <td className="py-3 pr-4 text-slate-700 font-mono text-xs tabular-nums whitespace-nowrap">
                          {row.timing}
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{row.pressure}</td>
                        <td className={`py-3 text-right font-semibold text-xs whitespace-nowrap ${statusTone}`}>
                          {row.status}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="pb-3 border-b border-slate-100 mb-4">
            <h2 className="text-base font-semibold text-slate-900">Report water shortage</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Publishes directly to the community tracker and authority console.
            </p>
          </div>
          <form onSubmit={handleSubmitShortage} className="space-y-3.5">
            <div>
              <label htmlFor="shortage-town" className="block text-xs font-medium text-slate-700 mb-1">
                Karachi town
              </label>
              <select
                id="shortage-town"
                value={town}
                onChange={(e) => setTown(e.target.value as KarachiTown)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              >
                {KARACHI_TOWNS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="shortage-loc" className="block text-xs font-medium text-slate-700 mb-1">
                Block or landmark
              </label>
              <input
                id="shortage-loc"
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Chakiwara main bazaar"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>
            <div>
              <label htmlFor="shortage-dur" className="block text-xs font-medium text-slate-700 mb-1">
                Duration without supply
              </label>
              <select
                id="shortage-dur"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              >
                <option value="2 Days">2 Days</option>
                <option value="4 Days">4 Days</option>
                <option value="7+ Days (Critical)">7+ Days (Critical)</option>
              </select>
            </div>
            <div>
              <label htmlFor="shortage-desc" className="block text-xs font-medium text-slate-700 mb-1">
                Details
              </label>
              <textarea
                id="shortage-desc"
                rows={3}
                required
                minLength={5}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe valve timing or line pressure issue"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-[#0369a1]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] cursor-pointer disabled:opacity-60"
            >
              {user ? (submitting ? 'Submitting...' : 'Submit shortage report') : 'Sign in to report shortage'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
