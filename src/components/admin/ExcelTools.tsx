import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  Users,
  BookOpen,
  CreditCard,
  History,
} from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import {
  downloadBookTemplate,
  downloadStudentTemplate,
  exportBorrowingHistoryExcel,
  exportFineReportExcel,
  exportInventoryExcel,
  parseBooksExcel,
  parseStudentsExcel,
  type BookImportPayload,
  type StudentImportPayload,
} from '../../lib/excel';
import type { ImportRowResult } from '../../types';

export const ExcelTools: React.FC = () => {
  const {
    books,
    bookCopies,
    borrowRecords,
    fines,
    students,
    studentRoster,
    bulkImportStudents,
    bulkImportBooks,
  } = useLibrary();

  const [mode, setMode] = useState<'students' | 'books'>('students');
  const [studentRows, setStudentRows] = useState<ImportRowResult<StudentImportPayload>[]>([]);
  const [bookRows, setBookRows] = useState<ImportRowResult<BookImportPayload>[]>([]);
  const [parseError, setParseError] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError('');
    setStudentRows([]);
    setBookRows([]);

    try {
      if (mode === 'students') {
        const parsed = await parseStudentsExcel(file, studentRoster);
        setStudentRows(parsed);
      } else {
        const parsed = await parseBooksExcel(file);
        setBookRows(parsed);
      }
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse Excel file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const validStudents = studentRows.filter(r => r.valid).map(r => r.data);
  const validBooks = bookRows.filter(r => r.valid).map(r => r.data);

  const handleConfirmImport = async () => {
    setImporting(true);
    if (mode === 'students') {
      const res = await bulkImportStudents(validStudents);
      if (res.success) setStudentRows([]);
    } else {
      const res = await bulkImportBooks(validBooks);
      if (res.success) setBookRows([]);
    }
    setImporting(false);
  };

  const activePreview = mode === 'students' ? studentRows : bookRows;
  const validCount = mode === 'students' ? validStudents.length : validBooks.length;
  const invalidCount = activePreview.length - validCount;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Excel Import & Reports Center</h1>
        <p className="text-xs text-slate-400 mt-1">
          Import real college student rosters and book inventories from `.xlsx` files, or export live Supabase reports anytime.
        </p>
      </div>

      {/* Exports Section */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">Export Live Reports (.xlsx)</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => exportInventoryExcel(books, bookCopies)}
            className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 transition-all text-left space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white group-hover:text-emerald-300">Book Inventory Report</h3>
            <p className="text-xs text-slate-400">
              {books.length} title(s), {bookCopies.length} individual copies across two sheets.
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 pt-1">
              <Download className="w-3.5 h-3.5" /> Download .xlsx
            </span>
          </button>

          <button
            onClick={() => exportBorrowingHistoryExcel(borrowRecords, books, students, bookCopies)}
            className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-sky-500/40 transition-all text-left space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center">
              <History className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white group-hover:text-sky-300">Borrowing History Report</h3>
            <p className="text-xs text-slate-400">
              {borrowRecords.length} loan record(s) with roll numbers, copies, issue/due/return dates.
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-400 pt-1">
              <Download className="w-3.5 h-3.5" /> Download .xlsx
            </span>
          </button>

          <button
            onClick={() => exportFineReportExcel(fines)}
            className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition-all text-left space-y-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-white group-hover:text-amber-300">Fine & Payments Report</h3>
            <p className="text-xs text-slate-400">
              {fines.length} fine entry/entries with overdue days, waivers, paid, and net dues in INR.
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 pt-1">
              <Download className="w-3.5 h-3.5" /> Download .xlsx
            </span>
          </button>
        </div>
      </div>

      {/* Import Section */}
      <div className="p-6 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-library-500/15 text-library-400">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Bulk Excel Import to Supabase</h2>
              <p className="text-xs text-slate-400">
                Download a template, fill your college data, preview validation results, and upsert safely.
              </p>
            </div>
          </div>

          <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              onClick={() => {
                setMode('students');
                setStudentRows([]);
                setBookRows([]);
                setParseError('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                mode === 'students' ? 'bg-library-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Students
            </button>
            <button
              onClick={() => {
                setMode('books');
                setStudentRows([]);
                setBookRows([]);
                setParseError('');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                mode === 'books' ? 'bg-library-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Books
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => (mode === 'students' ? downloadStudentTemplate() : downloadBookTemplate())}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-sky-400" />
            Download {mode === 'students' ? 'Student' : 'Book'} Template
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg"
          >
            <Upload className="w-4 h-4" />
            Choose .xlsx File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx"
            onChange={handleFileSelected}
            className="hidden"
          />
        </div>

        {parseError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}

        {activePreview.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <div className="flex items-center gap-4">
                <span className="text-emerald-400 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> {validCount} Valid
                </span>
                {invalidCount > 0 && (
                  <span className="text-rose-400 font-semibold inline-flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {invalidCount} Invalid (skipped)
                  </span>
                )}
              </div>

              <button
                onClick={handleConfirmImport}
                disabled={validCount === 0 || importing}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold"
              >
                {importing ? 'Importing to Supabase...' : `Import ${validCount} Valid Row(s)`}
              </button>
            </div>

            <div className="overflow-x-auto max-h-80 rounded-2xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3">Row</th>
                    {mode === 'students' ? (
                      <>
                        <th className="py-2.5 px-3">Roll No</th>
                        <th className="py-2.5 px-3">Name</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">Dept</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2.5 px-3">Title</th>
                        <th className="py-2.5 px-3">ISBN</th>
                        <th className="py-2.5 px-3">Edition</th>
                        <th className="py-2.5 px-3">Copies</th>
                      </>
                    )}
                    <th className="py-2.5 px-3">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {mode === 'students'
                    ? studentRows.map(r => (
                        <tr key={r.rowNumber} className={r.valid ? '' : 'bg-rose-950/20'}>
                          <td className="py-2 px-3 font-mono">{r.rowNumber}</td>
                          <td className="py-2 px-3 font-mono text-white">{r.data.roll_number || '—'}</td>
                          <td className="py-2 px-3">{r.data.full_name || '—'}</td>
                          <td className="py-2 px-3">{r.data.email || '—'}</td>
                          <td className="py-2 px-3">{r.data.department}</td>
                          <td className="py-2 px-3">
                            {r.valid ? (
                              <span className="text-emerald-400 font-semibold">OK</span>
                            ) : (
                              <span className="text-rose-400">{r.errors.join(', ')}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    : bookRows.map(r => (
                        <tr key={r.rowNumber} className={r.valid ? '' : 'bg-rose-950/20'}>
                          <td className="py-2 px-3 font-mono">{r.rowNumber}</td>
                          <td className="py-2 px-3 text-white max-w-xs truncate">{r.data.title || '—'}</td>
                          <td className="py-2 px-3 font-mono">{r.data.isbn || '—'}</td>
                          <td className="py-2 px-3">{r.data.edition}</td>
                          <td className="py-2 px-3">{r.data.total_copies}</td>
                          <td className="py-2 px-3">
                            {r.valid ? (
                              <span className="text-emerald-400 font-semibold">OK</span>
                            ) : (
                              <span className="text-rose-400">{r.errors.join(', ')}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
