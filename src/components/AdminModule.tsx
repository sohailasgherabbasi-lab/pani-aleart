import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Download, Search, Trash2 } from 'lucide-react';
import {
  deleteComplaintDoc,
  seedSampleKarachiComplaints,
  updateComplaintStatus,
  updateTankerStatus,
} from '../services/civicService';
import type {
  ComplaintDoc,
  ComplaintStatus,
  TankerRequestDoc,
  TankerStatus,
} from '../types';

interface AdminModuleProps {
  heading: string;
  subtitle: string;
  complaints: ComplaintDoc[];
  tankerRequests: TankerRequestDoc[];
  user: User | null;
  isAdmin: boolean;
  onRequireSignIn: () => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export const AdminModule: React.FC<AdminModuleProps> = ({
  heading,
  subtitle,
  complaints,
  tankerRequests,
  user,
  isAdmin,
  onRequireSignIn,
  onNotify,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | ComplaintStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const stats = useMemo(() => {
    const total = complaints.length;
    const pending = complaints.filter((c) => c.status === 'Pending').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const resolvedPct = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, pending, inProgress, resolved, resolvedPct };
  }, [complaints]);

  const byTown = useMemo(() => {
    const counts = new Map<string, number>();
    complaints.forEach((c) => {
      counts.set(c.town, (counts.get(c.town) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [complaints]);

  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    complaints.forEach((c) => {
      counts.set(c.category, (counts.get(c.category) || 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchSearch =
        !q ||
        c.ticketId.toLowerCase().includes(q) ||
        c.town.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [complaints, statusFilter, searchQuery]);

  async function handleStatusChange(complaintId: string, nextStatus: ComplaintStatus) {
    setBusyId(complaintId);
    try {
      await updateComplaintStatus(complaintId, nextStatus);
      onNotify(`Complaint updated to ${nextStatus}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update status.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(complaintId: string, ticketId: string) {
    setBusyId(complaintId);
    try {
      await deleteComplaintDoc(complaintId);
      onNotify(`Removed ticket ${ticketId}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete ticket.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleTankerStatus(requestId: string, status: TankerStatus) {
    setBusyId(requestId);
    try {
      await updateTankerStatus(requestId, status);
      onNotify(`Tanker request marked ${status}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to update tanker request.', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleSeed() {
    if (!user) return;
    setSeeding(true);
    try {
      const count = await seedSampleKarachiComplaints(user);
      onNotify(`Loaded ${count} sample Karachi reports into Firestore.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load sample data.', 'error');
    } finally {
      setSeeding(false);
    }
  }

  function handleExportCsv() {
    const headers = [
      'Ticket ID',
      'Category',
      'Town',
      'Location',
      'Severity',
      'Status',
      'Upvotes',
      'Verifications',
    ];
    const rows = complaints.map((c) =>
      [c.ticketId, c.category, c.town, c.location, c.severity, c.status, c.upvotes, c.verifications]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'paani-alert-karachi-complaints.csv';
    link.click();
    URL.revokeObjectURL(url);
    onNotify('Exported complaints CSV.');
  }

  const maxTownCount = Math.max(1, ...byTown.map(([, count]) => count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{heading}</h1>
          <p className="text-sm text-slate-600 mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isAdmin && (
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {seeding ? 'Loading...' : 'Load sample reports'}
            </button>
          )}
          <button
            onClick={handleExportCsv}
            disabled={complaints.length === 0}
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Total complaints</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 mt-1">
            {stats.total}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">All Karachi districts</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Pending action</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-red-700 mt-1">
            {stats.pending}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Awaiting dispatch</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">In progress</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-amber-700 mt-1">
            {stats.inProgress}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Field crew assigned</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500 font-medium">Resolution rate</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
            {stats.resolvedPct}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {stats.resolved} resolved of {stats.total}
          </div>
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-slate-700">
            {user
              ? 'Signed in as citizen. Read-only analytics are visible below; dispatch and resolve actions require an authorized admin account.'
              : 'Sign in with an authorized administrator account to dispatch crews, update complaint statuses, and manage tanker deliveries.'}
          </div>
          {!user && (
            <button
              onClick={onRequireSignIn}
              className="px-4 py-2 text-xs font-medium bg-[#0369a1] text-white rounded-lg hover:bg-[#075985] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      )}

      {/* Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Area-wise distribution
          </h2>
          {byTown.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No complaints recorded yet.</p>
          ) : (
            <div className="space-y-3.5 mt-4">
              {byTown.map(([town, count]) => (
                <div key={town} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-800">{town}</span>
                    <span className="font-mono tabular-nums text-slate-600">{count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0369a1] rounded-full"
                      style={{ width: `${(count / maxTownCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Breakdown by category
          </h2>
          {byCategory.length === 0 ? (
            <p className="py-6 text-sm text-slate-500">No categories to display yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 mt-1">
              {byCategory.map(([cat, count]) => (
                <div key={cat} className="py-3 flex items-center justify-between text-sm">
                  <span className="text-slate-800 font-medium">{cat}</span>
                  <span className="font-mono tabular-nums text-xs text-slate-600">{count}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Master Complaints Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">All citizen complaints</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID or area"
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900 w-48"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | ComplaintStatus)}
              aria-label="Filter complaints by status"
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2.5 pr-4">Ticket</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Area and location</th>
                <th className="py-2.5 pr-4 text-right">Votes / Verify</th>
                <th className="py-2.5 pr-4">Status</th>
                {isAdmin && <th className="py-2.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredComplaints.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="py-8 text-center text-sm text-slate-500"
                  >
                    No complaints match your filter.
                  </td>
                </tr>
              ) : (
                filteredComplaints.map((c) => {
                  const statusTone =
                    c.status === 'Resolved'
                      ? 'text-emerald-700'
                      : c.status === 'In Progress'
                      ? 'text-amber-700'
                      : 'text-red-700';
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {c.ticketId}
                      </td>
                      <td className="py-3 pr-4 text-slate-800 whitespace-nowrap">{c.category}</td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{c.town}</div>
                        <div className="text-xs text-slate-500">{c.location}</div>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {c.upvotes} / {c.verifications}
                      </td>
                      <td className={`py-3 pr-4 text-xs font-semibold whitespace-nowrap ${statusTone}`}>
                        {c.status}
                      </td>
                      {isAdmin && (
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {c.status === 'Pending' && (
                              <button
                                disabled={busyId === c.id}
                                onClick={() => handleStatusChange(c.id, 'In Progress')}
                                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-700 cursor-pointer disabled:opacity-50"
                              >
                                Dispatch
                              </button>
                            )}
                            {c.status !== 'Resolved' ? (
                              <button
                                disabled={busyId === c.id}
                                onClick={() => handleStatusChange(c.id, 'Resolved')}
                                className="px-2.5 py-1 text-xs font-medium bg-emerald-700 text-white rounded hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                              >
                                Resolve
                              </button>
                            ) : (
                              <button
                                disabled={busyId === c.id}
                                onClick={() => handleStatusChange(c.id, 'Pending')}
                                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded hover:bg-slate-50 text-slate-700 cursor-pointer disabled:opacity-50"
                              >
                                Reopen
                              </button>
                            )}
                            <button
                              disabled={busyId === c.id}
                              onClick={() => handleDelete(c.id, c.ticketId)}
                              aria-label={`Delete ${c.ticketId}`}
                              className="p-1 text-slate-400 hover:text-red-700 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Admin Tanker Queue */}
      {isAdmin && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">Tanker dispatch queue</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {tankerRequests.length} requests
            </span>
          </div>
          {tankerRequests.length === 0 ? (
            <p className="text-sm text-slate-500">No citizen tanker requests are currently queued.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-4">Token</th>
                    <th className="py-2.5 pr-4">Capacity & town</th>
                    <th className="py-2.5 pr-4">Address & phone</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Dispatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tankerRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="py-3 pr-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {req.tokenCode}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{req.capacity}</div>
                        <div className="text-xs text-slate-500">{req.town}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="text-xs text-slate-800">{req.address}</div>
                        <div className="text-xs font-mono text-slate-500">{req.phone}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-800">
                        {req.status}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          {req.status === 'Requested' && (
                            <button
                              disabled={busyId === req.id}
                              onClick={() => handleTankerStatus(req.id, 'Dispatched')}
                              className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                            >
                              Dispatch
                            </button>
                          )}
                          {req.status !== 'Delivered' && req.status !== 'Cancelled' && (
                            <button
                              disabled={busyId === req.id}
                              onClick={() => handleTankerStatus(req.id, 'Delivered')}
                              className="px-2.5 py-1 text-xs font-medium bg-emerald-700 text-white rounded hover:bg-emerald-800 cursor-pointer"
                            >
                              Deliver
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
