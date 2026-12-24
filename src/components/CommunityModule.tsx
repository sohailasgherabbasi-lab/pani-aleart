import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Check, ThumbsUp } from 'lucide-react';
import { formatRelativeTime } from '../data/karachiData';
import { createComplaint, toggleComplaintReaction } from '../services/civicService';
import {
  COMPLAINT_CATEGORIES,
  KARACHI_TOWNS,
  type ComplaintCategory,
  type ComplaintDoc,
  type ComplaintStatus,
  type KarachiTown,
} from '../types';

interface CommunityModuleProps {
  heading: string;
  subtitle: string;
  selectedTown: string;
  complaints: ComplaintDoc[];
  loading: boolean;
  user: User | null;
  onRequireSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const STATUS_TABS: ('All' | ComplaintStatus)[] = ['All', 'Pending', 'In Progress', 'Resolved'];

export const CommunityModule: React.FC<CommunityModuleProps> = ({
  heading,
  subtitle,
  selectedTown,
  complaints,
  loading,
  user,
  onRequireSignIn,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [category, setCategory] = useState<ComplaintCategory>('Water Shortage');
  const [town, setTown] = useState<KarachiTown>('Gulshan-e-Iqbal');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        const matchTown = selectedTown === 'All Karachi' || c.town === selectedTown;
        const matchStatus = statusFilter === 'All' || c.status === statusFilter;
        return matchTown && matchStatus;
      }),
    [complaints, selectedTown, statusFilter]
  );

  async function handleReaction(item: ComplaintDoc, action: 'upvote' | 'verify') {
    if (!user) {
      onRequireSignIn();
      return;
    }
    if (item.status === 'Resolved') return;
    setBusyId(`${item.id}-${action}`);
    try {
      const current = action === 'upvote' ? item.upvotes : item.verifications;
      const result = await toggleComplaintReaction(user, item.id, action, current);
      if (result === 'already') {
        onNotify(`You have already ${action === 'upvote' ? 'upvoted' : 'verified'} ${item.ticketId}.`);
      } else {
        onNotify(
          `${action === 'upvote' ? 'Upvoted' : 'Verified'} ${item.ticketId}.`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save reaction.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handlePostIssue(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireSignIn();
      return;
    }
    setSubmitting(true);
    try {
      const ticketId = await createComplaint(user, {
        category,
        town,
        location,
        description,
        severity: category === 'Flooded Street' || category === 'Pipe Leakage' ? 'High' : 'Medium',
      });
      setLocation('');
      setDescription('');
      onNotify(`Community report ${ticketId} published.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to publish report.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto no-scrollbar shrink-0">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Neighborhood feed</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {visibleComplaints.length} reports
            </span>
          </div>

          {loading ? (
            <div className="py-8 space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : visibleComplaints.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900">No community reports yet</p>
              <p className="text-xs text-slate-500">
                Use the form beside this feed to publish the first Karachi water or rain alert.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {visibleComplaints.map((item) => {
                const statusColor =
                  item.status === 'Resolved'
                    ? 'text-emerald-700'
                    : item.status === 'In Progress'
                    ? 'text-amber-700'
                    : 'text-red-700';
                return (
                  <article key={item.id} className="py-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-slate-700 font-medium">{item.ticketId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.town}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{formatRelativeTime(item.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.reporterLabel}</span>
                        {item.verifications >= 5 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0369a1] font-medium">Community verified</span>
                          </>
                        )}
                      </div>
                      <span className={`text-xs font-semibold shrink-0 ${statusColor}`}>
                        {item.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {item.category} — {item.location}
                      </h3>
                      <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={item.status === 'Resolved' || busyId === `${item.id}-upvote`}
                        onClick={() => handleReaction(item, 'upvote')}
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 tabular-nums disabled:opacity-50"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        Upvote ({item.upvotes})
                      </button>
                      <button
                        type="button"
                        disabled={item.status === 'Resolved' || busyId === `${item.id}-verify`}
                        onClick={() => handleReaction(item, 'verify')}
                        className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 tabular-nums disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Verify ({item.verifications})
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="pb-3 border-b border-slate-100 mb-4">
            <h2 className="text-base font-semibold text-slate-900">Post community issue</h2>
          </div>
          <form onSubmit={handlePostIssue} className="space-y-3.5">
            <div>
              <label htmlFor="comm-cat" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="comm-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="comm-town" className="block text-xs font-medium text-slate-700 mb-1">
                Karachi town
              </label>
              <select
                id="comm-town"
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
            <div>
              <label htmlFor="comm-loc" className="block text-xs font-medium text-slate-700 mb-1">
                Street or landmark
              </label>
              <input
                id="comm-loc"
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Near KDA Market"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="comm-desc" className="block text-xs font-medium text-slate-700 mb-1">
                Details
              </label>
              <textarea
                id="comm-desc"
                rows={4}
                required
                minLength={5}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize the issue so neighbors and dispatchers can verify quickly"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] cursor-pointer disabled:opacity-60"
            >
              {user ? (submitting ? 'Publishing...' : 'Publish report') : 'Sign in to publish report'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
