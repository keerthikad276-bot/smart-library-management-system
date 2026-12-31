import ExcelJS from 'exceljs';
import type {
  Book,
  BookCopy,
  BorrowRecord,
  Fine,
  ImportRowResult,
  StudentRosterEntry,
  UserProfile,
} from '../types';
import { formatDate, getBookCoverUrl, isValidEmail } from './utils';

export interface BookImportPayload {
  title: string;
  author: string;
  isbn: string;
  category: string;
  edition: string;
  publisher: string;
  publication_year: number;
  rack_number: string;
  location: string;
  total_copies: number;
  description: string;
  cover_url: string;
}

export interface StudentImportPayload {
  roll_number: string;
  email: string;
  full_name: string;
  department: string;
  year_of_study: string;
  phone: string;
  is_active: boolean;
}

function downloadBuffer(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
  row.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0358A1' },
  };
  row.alignment = { vertical: 'middle', horizontal: 'left' };
  row.height = 24;
}

function cellText(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if ('text' in val && typeof val.text === 'string') return val.text.trim();
    if ('result' in val && val.result !== undefined) return String(val.result).trim();
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map(r => r.text).join('').trim();
    }
    return '';
  }
  return String(val).trim();
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

async function readWorksheetRows(file: File): Promise<{ headers: string[]; rows: Array<{ rowNumber: number; map: Record<string, string> }> }> {
  const buffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error('The uploaded Excel file contains no worksheets.');
  }

  const headerRow = sheet.getRow(1);
  const headers: string[] = [];
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = normalizeHeader(cellText(cell.value));
  });

  if (headers.filter(Boolean).length === 0) {
    throw new Error('Row 1 must contain column headers.');
  }

  const rows: Array<{ rowNumber: number; map: Record<string, string> }> = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const map: Record<string, string> = {};
    let hasValue = false;
    headers.forEach((key, colNumber) => {
      if (!key) return;
      const val = cellText(row.getCell(colNumber).value);
      if (val) hasValue = true;
      map[key] = val;
    });
    if (hasValue) {
      rows.push({ rowNumber, map });
    }
  });

  return { headers: headers.filter(Boolean), rows };
}

export async function parseStudentsExcel(
  file: File,
  existingRoster: StudentRosterEntry[]
): Promise<ImportRowResult<StudentImportPayload>[]> {
  const { rows } = await readWorksheetRows(file);
  const seenRolls = new Set<string>();
  const seenEmails = new Set<string>();
  const existingRolls = new Set(existingRoster.map(s => s.roll_number.toUpperCase()));
  const existingEmails = new Set(existingRoster.map(s => s.email.toLowerCase()));

  return rows.map(({ rowNumber, map }) => {
    const roll_number = (map.rollnumber || map.rollno || map.regno || map.studentid || '').toUpperCase();
    const email = (map.email || map.collegeemail || map.emailid || map.collegeemailid || '').toLowerCase();
    const full_name = map.fullname || map.name || map.studentname || '';
    const department = map.department || map.dept || 'General';
    const year_of_study = map.yearofstudy || map.year || map.semester || '1st Year';
    const phone = map.phone || map.mobile || map.contact || '';
    const activeRaw = (map.isactive || map.active || map.status || 'true').toLowerCase();
    const is_active = !['false', '0', 'no', 'inactive'].includes(activeRaw);

    const errors: string[] = [];
    if (!roll_number) errors.push('Missing Roll Number');
    if (!email) errors.push('Missing Email');
    else if (!isValidEmail(email)) errors.push('Invalid Email format');
    if (!full_name) errors.push('Missing Full Name');

    if (roll_number && seenRolls.has(roll_number)) errors.push('Duplicate Roll Number in file');
    if (email && seenEmails.has(email)) errors.push('Duplicate Email in file');
    if (roll_number) seenRolls.add(roll_number);
    if (email) seenEmails.add(email);

    // Note: updating existing records is allowed; we only warn via metadata if needed
    const _updatesExisting = existingRolls.has(roll_number) || existingEmails.has(email);
    void _updatesExisting;

    return {
      rowNumber,
      data: { roll_number, email, full_name, department, year_of_study, phone, is_active },
      errors,
      valid: errors.length === 0,
    };
  });
}

export async function parseBooksExcel(file: File): Promise<ImportRowResult<BookImportPayload>[]> {
  const { rows } = await readWorksheetRows(file);
  const seenIsbns = new Set<string>();

  return rows.map(({ rowNumber, map }) => {
    const title = map.title || map.booktitle || '';
    const author = map.author || map.authors || '';
    const isbn = map.isbn || map.isbn13 || map.isbn10 || '';
    const category = map.category || map.department || map.subject || 'General';
    const edition = map.edition || '1st Edition';
    const publisher = map.publisher || '';
    const yearNum = parseInt(map.publicationyear || map.year || '', 10);
    const publication_year = Number.isFinite(yearNum) && yearNum >= 1400 && yearNum <= new Date().getFullYear() + 1
      ? yearNum
      : new Date().getFullYear();
    const rack_number = map.racknumber || map.rack || map.shelf || map.location || 'RACK-A101';
    const location = map.location || rack_number;
    const copiesRaw = map.totalcopies || map.copies || map.quantity || '1';
    const total_copies = parseInt(copiesRaw, 10);
    const description = map.description || map.summary || '';
    const cover_url = getBookCoverUrl(title, category, map.coverurl || map.cover || '');

    const errors: string[] = [];
    if (!title) errors.push('Missing Title');
    if (!author) errors.push('Missing Author');
    if (!isbn) errors.push('Missing ISBN');
    if (!Number.isFinite(total_copies) || total_copies < 1 || total_copies > 500) {
      errors.push('Copies must be between 1 and 500');
    }

    if (isbn && seenIsbns.has(isbn.toLowerCase())) errors.push('Duplicate ISBN in file');
    if (isbn) seenIsbns.add(isbn.toLowerCase());

    return {
      rowNumber,
      data: {
        title,
        author,
        isbn,
        category,
        edition,
        publisher,
        publication_year,
        rack_number,
        location,
        total_copies: Number.isFinite(total_copies) && total_copies > 0 ? total_copies : 1,
        description,
        cover_url,
      },
      errors,
      valid: errors.length === 0,
    };
  });
}

export async function downloadStudentTemplate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Students Template');
  ws.columns = [
    { header: 'roll_number', key: 'roll_number', width: 16 },
    { header: 'email', key: 'email', width: 28 },
    { header: 'full_name', key: 'full_name', width: 24 },
    { header: 'department', key: 'department', width: 28 },
    { header: 'year_of_study', key: 'year_of_study', width: 14 },
    { header: 'phone', key: 'phone', width: 18 },
    { header: 'is_active', key: 'is_active', width: 12 },
  ];
  styleHeaderRow(ws.getRow(1));
  ws.addRow({
    roll_number: '24CSE101',
    email: 'student.name@college.edu',
    full_name: 'Student Full Name',
    department: 'Computer Science & Engineering',
    year_of_study: '2nd Year',
    phone: '+91 98400 00001',
    is_active: 'true',
  });
  const buf = await wb.xlsx.writeBuffer();
  downloadBuffer(buf, 'students_import_template.xlsx');
}

export async function downloadBookTemplate() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Books Template');
  ws.columns = [
    { header: 'title', key: 'title', width: 32 },
    { header: 'author', key: 'author', width: 24 },
    { header: 'isbn', key: 'isbn', width: 18 },
    { header: 'category', key: 'category', width: 20 },
    { header: 'edition', key: 'edition', width: 14 },
    { header: 'publisher', key: 'publisher', width: 18 },
    { header: 'publication_year', key: 'publication_year', width: 16 },
    { header: 'rack_number', key: 'rack_number', width: 14 },
    { header: 'location', key: 'location', width: 24 },
    { header: 'total_copies', key: 'total_copies', width: 14 },
    { header: 'description', key: 'description', width: 36 },
  ];
  styleHeaderRow(ws.getRow(1));
  ws.addRow({
    title: 'Operating System Concepts',
    author: 'Abraham Silberschatz',
    isbn: '978-1119800361',
    category: 'Computer Science',
    edition: '10th Edition',
    publisher: 'Wiley',
    publication_year: 2021,
    rack_number: 'RACK-A105',
    location: 'Shelf A-105 (CS & IT)',
    total_copies: 4,
    description: 'Core operating systems textbook covering processes, memory, and storage.',
  });
  const buf = await wb.xlsx.writeBuffer();
  downloadBuffer(buf, 'books_import_template.xlsx');
}

export async function exportInventoryExcel(books: Book[], copies: BookCopy[]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Book Inventory');
  ws.columns = [
    { header: 'Title', key: 'title', width: 34 },
    { header: 'Author', key: 'author', width: 26 },
    { header: 'Edition', key: 'edition', width: 14 },
    { header: 'ISBN', key: 'isbn', width: 18 },
    { header: 'Category', key: 'category', width: 20 },
    { header: 'Publisher', key: 'publisher', width: 18 },
    { header: 'Year', key: 'year', width: 10 },
    { header: 'Rack Number', key: 'rack', width: 14 },
    { header: 'Location', key: 'location', width: 24 },
    { header: 'Available Copies', key: 'avail', width: 16 },
    { header: 'Total Copies', key: 'total', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
  ];
  styleHeaderRow(ws.getRow(1));
  books.forEach(b => {
    ws.addRow({
      title: b.title,
      author: b.author,
      edition: b.edition || 'N/A',
      isbn: b.isbn,
      category: b.category,
      publisher: b.publisher,
      year: b.publication_year,
      rack: b.rack_number || b.location,
      location: b.location,
      avail: b.available_copies,
      total: b.total_copies,
      status: b.available_copies > 0 ? 'Available' : 'Unavailable',
    });
  });

  if (copies.length > 0) {
    const cws = wb.addWorksheet('Individual Copies');
    cws.columns = [
      { header: 'Accession No', key: 'acc', width: 20 },
      { header: 'Barcode', key: 'barcode', width: 20 },
      { header: 'Book Title', key: 'title', width: 32 },
      { header: 'ISBN', key: 'isbn', width: 18 },
      { header: 'Rack Number', key: 'rack', width: 14 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Condition', key: 'condition', width: 12 },
    ];
    styleHeaderRow(cws.getRow(1));
    copies.forEach(c => {
      const book = books.find(b => b.id === c.book_id);
      cws.addRow({
        acc: c.accession_number,
        barcode: c.barcode || c.accession_number,
        title: book?.title || '',
        isbn: book?.isbn || '',
        rack: c.rack_number || book?.rack_number || '',
        status: c.status,
        condition: c.condition,
      });
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  downloadBuffer(buf, `library_inventory_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportBorrowingHistoryExcel(
  records: BorrowRecord[],
  books: Book[],
  students: UserProfile[],
  copies: BookCopy[]
) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Borrowing History');
  ws.columns = [
    { header: 'Roll Number', key: 'roll', width: 15 },
    { header: 'Student Name', key: 'student', width: 24 },
    { header: 'Email', key: 'email', width: 26 },
    { header: 'Book Title', key: 'title', width: 32 },
    { header: 'ISBN', key: 'isbn', width: 18 },
    { header: 'Copy Accession', key: 'copy', width: 18 },
    { header: 'Issue Date', key: 'issue', width: 15 },
    { header: 'Due Date', key: 'due', width: 15 },
    { header: 'Return Date', key: 'ret', width: 15 },
    { header: 'Status', key: 'status', width: 12 },
  ];
  styleHeaderRow(ws.getRow(1));
  records.forEach(r => {
    const book = books.find(b => b.id === r.book_id) || r.book;
    const student = students.find(s => s.id === r.student_id) || r.student;
    const copy = copies.find(c => c.id === r.copy_id) || r.copy;
    ws.addRow({
      roll: student?.roll_number || 'N/A',
      student: student?.full_name || 'N/A',
      email: student?.email || 'N/A',
      title: book?.title || 'N/A',
      isbn: book?.isbn || 'N/A',
      copy: copy?.accession_number || 'Legacy',
      issue: formatDate(r.borrow_date),
      due: formatDate(r.due_date),
      ret: r.return_date ? formatDate(r.return_date) : 'Active',
      status: r.status.toUpperCase(),
    });
  });

  const buf = await wb.xlsx.writeBuffer();
  downloadBuffer(buf, `borrowing_history_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export async function exportFineReportExcel(fines: Fine[]) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Fine Report');
  ws.columns = [
    { header: 'Roll Number', key: 'roll', width: 15 },
    { header: 'Student Name', key: 'student', width: 24 },
    { header: 'Email', key: 'email', width: 26 },
    { header: 'Book Title', key: 'title', width: 32 },
    { header: 'Overdue Days', key: 'days', width: 14 },
    { header: 'Rate (INR/day)', key: 'rate', width: 14 },
    { header: 'Total Fine (INR)', key: 'total', width: 16 },
    { header: 'Waived (INR)', key: 'waived', width: 14 },
    { header: 'Final Amount (INR)', key: 'final', width: 18 },
    { header: 'Paid (INR)', key: 'paid', width: 14 },
    { header: 'Pending Balance (INR)', key: 'pending', width: 20 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Payment Method', key: 'method', width: 16 },
    { header: 'Payment Date', key: 'payDate', width: 16 },
    { header: 'Remarks', key: 'remarks', width: 32 },
  ];
  styleHeaderRow(ws.getRow(1));
  fines.forEach(f => {
    const pending = Math.max(0, f.final_amount - f.paid_amount);
    ws.addRow({
      roll: f.student_roll_number || 'N/A',
      student: f.student_name || 'N/A',
      email: f.student_email || 'N/A',
      title: f.book_title || 'N/A',
      days: f.overdue_days,
      rate: f.fine_per_day,
      total: f.total_fine,
      waived: f.waived_amount,
      final: f.final_amount,
      paid: f.paid_amount,
      pending,
      status: f.fine_status,
      method: f.payment_method || '',
      payDate: f.payment_date ? formatDate(f.payment_date) : '',
      remarks: f.remarks || '',
    });
  });

  const buf = await wb.xlsx.writeBuffer();
  downloadBuffer(buf, `fine_report_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
