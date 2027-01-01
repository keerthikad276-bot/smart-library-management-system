import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Inbox, BookPlus } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { formatDateTime } from '../../lib/utils';
import type { BorrowRequest } from '../../types';
import { DirectIssueModal } from './DirectIssueModal';

export const BookRequests: React.FC = () => {
  const { borrowRequests, books, bookCopies, students, approveAndIssueRequest, rejectBookRequest } =
    useLibrary();

  const [filter, setFilter] = useState<string>('pending');
  const [issuingReq, setIssuingReq] = useState<BorrowRequest | null>(null);
  const [selectedCopyId, setSelectedCopyId] = useState<string>('');
  const [dueDays, setDueDays] = useState<number>(14);
  const [rejectingReq, setRejectingReq] = useState<BorrowRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('No available copies right now');
  const [directIssueOpen, setDirectIssueOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'all') return borrowRequests;
    return borrowRequests.filter(r => r.status === filter);
  }, [borrowRequests, filter]);

  const availableCopiesForIssuing = useMemo(() => {
    if (!issuingReq) return [];
    return bookCopies.filter(c => c.book_id === issuingReq.book_id && c.status === 'available');
  }, [issuingReq, bookCopies]);

  const openIssueModal = (req: BorrowRequest) => {
    setIssuingReq(req);
    const firstAvail = bookCopies.find(c => c.book_id === req.book_id && c.status === 'available');
    setSelectedCopyId(firstAvail?.id || '');
    setDueDays(14);
  };

  const handleConfirmIssue = async () => {
    if (!issuingReq) return;
    setSubmitting(true);
    const res = await approveAndIssueRequest(issuingReq.id, selectedCopyId || undefined, dueDays);
    setSubmitting(false);
    if (res.success) setIssuingReq(null);
  };

  const handleConfirmReject = async () => {
    if (!rejectingReq) return;
    setSubmitting(true);
    const res = await rejectBookRequest(rejectingReq.id, rejectReason);
    setSubmitting(false);
    if (res.success) setRejectingReq(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Book Requests & Issue Queue</h1>
          <p className="text-xs text-slate-400 mt-1">
            Approve student requests, assign specific physical copies, reject unavailable items, or issue directly at the counter.
          </p>
        </div>

        <button
          onClick={() => setDirectIssueOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shrink-0"
        >
          <BookPlus className="w-4 h-4" />
          <span>Issue Book Directly</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
        {['pending', 'issued', 'rejected', 'cancelled', 'all'].map(status => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize border transition-colors whitespace-nowrap ${
              filter === status
                ? 'bg-library-600 text-white border-library-500'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            {status}
            {status === 'pending' && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-slate-950/70 text-[10px]">
                {borrowRequests.filter(r => r.status === 'pending').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <Inbox className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No {filter === 'all' ? '' : filter} requests</h3>
          <p className="text-xs text-slate-400">New online student requests will appear here in real time.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Student (Roll No)</th>
                <th className="py-3.5 px-4">Book Requested</th>
                <th className="py-3.5 px-4">Requested At</th>
                <th className="py-3.5 px-4">Available</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.map(req => {
                const student = students.find(s => s.id === req.student_id);
                const book = books.find(b => b.id === req.book_id);
                const copy = req.assigned_copy_id
                  ? bookCopies.find(c => c.id === req.assigned_copy_id)
                  : undefined;

                return (
                  <tr key={req.id} className="hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white">{student?.full_name || 'Student'}</div>
                      <div className="text-[11px] font-mono text-library-300">
                        {student?.roll_number || 'N/A'}
                      </div>
                      <div className="text-[10px] text-slate-500">{student?.email}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-white">{book?.title || 'Book'}</div>
                      <div className="text-[11px] text-slate-400">
                        {book?.edition || '1st Ed'} • Rack: {book?.rack_number || book?.location}
                      </div>
                      {copy && (
                        <div className="text-[10px] font-mono text-emerald-400">
                          Copy: {copy.accession_number}
                        </div>
                      )}
                      {req.notes && (
                        <div className="text-[10px] text-slate-400 italic mt-0.5">
                          Note: {req.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{formatDateTime(req.requested_at)}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`font-bold ${
                          (book?.available_copies ?? 0) > 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {book?.available_copies ?? 0} / {book?.total_copies ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={req.status} size="sm" />
                      {req.rejection_reason && (
                        <p className="text-[10px] text-rose-300 mt-1 max-w-[160px]">
                          {req.rejection_reason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {req.status === 'pending' && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openIssueModal(req)}
                            disabled={(book?.available_copies ?? 0) <= 0}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 text-emerald-300 border border-emerald-500/30 font-semibold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve & Issue</span>
                          </button>
                          <button
                            onClick={() => {
                              setRejectingReq(req);
                              setRejectReason('All copies are currently issued.');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Approve & Issue Modal */}
      {issuingReq && (
        <Modal
          isOpen={Boolean(issuingReq)}
          onClose={() => setIssuingReq(null)}
          title="Approve & Issue Physical Copy"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Select Available Copy *</label>
              {availableCopiesForIssuing.length === 0 ? (
                <p className="text-rose-300">No copies are currently available for this title.</p>
              ) : (
                <select
                  value={selectedCopyId}
                  onChange={e => setSelectedCopyId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                >
                  {availableCopiesForIssuing.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.accession_number} — {c.condition.toUpperCase()} ({c.rack_number || 'Main Shelf'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Loan Duration (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={dueDays}
                onChange={e => setDueDays(Math.max(1, Math.min(90, parseInt(e.target.value, 10) || 14)))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setIssuingReq(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmIssue}
                disabled={submitting || !selectedCopyId}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold"
              >
                {submitting ? 'Issuing...' : 'Confirm & Issue Book'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reject Modal */}
      {rejectingReq && (
        <Modal
          isOpen={Boolean(rejectingReq)}
          onClose={() => setRejectingReq(null)}
          title="Reject Book Request"
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Reason for Rejection</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white resize-none"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setRejectingReq(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold"
              >
                {submitting ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {directIssueOpen && (
        <DirectIssueModal isOpen={directIssueOpen} onClose={() => setDirectIssueOpen(false)} />
      )}
    </div>
  );
};
