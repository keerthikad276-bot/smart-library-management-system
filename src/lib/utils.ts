import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Currency formatting helper in Indian Rupee (₹)
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

// Date formatting helper
export function formatDate(dateString?: string | null): string {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Detailed Date & Time formatting
export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return 'N/A';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Short message timestamp (e.g., "10:42 AM" for today, "28 Dec, 10:42 AM" otherwise)
export function formatMessageTime(dateString?: string | null): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (isToday) {
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toUtcDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86400000);
}

// Calendar-day remaining until due date (negative if overdue)
export function getRemainingDays(dueDateString: string, fromDate?: Date): number {
  const due = new Date(dueDateString);
  if (Number.isNaN(due.getTime())) return 0;
  const now = fromDate ?? new Date();
  return toUtcDayNumber(due) - toUtcDayNumber(now);
}

// Exact calendar-day overdue calculation matching Postgres compute_overdue_days()
export function calculateOverdueDays(
  dueDateString: string,
  returnDateString?: string | null,
  gracePeriodDays: number = 0
): number {
  const due = new Date(dueDateString);
  const end = returnDateString ? new Date(returnDateString) : new Date();
  if (Number.isNaN(due.getTime()) || Number.isNaN(end.getTime())) return 0;

  const diffDays = toUtcDayNumber(end) - toUtcDayNumber(due);
  if (diffDays <= 0) return 0;

  return Math.max(0, diffDays - Math.max(0, gracePeriodDays));
}

export function calculateFineAmount(
  overdueDays: number,
  finePerDay: number = 5,
  maxFineAmount: number = 500
): number {
  if (overdueDays <= 0 || finePerDay <= 0) return 0;
  return Math.min(overdueDays * finePerDay, maxFineAmount);
}

export const ALLOWED_COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateCoverImageFile(file: File): string | null {
  if (!ALLOWED_COVER_TYPES.includes(file.type)) {
    return 'Please upload a valid image file (JPG, PNG, WebP, or GIF).';
  }
  if (file.size > MAX_COVER_SIZE_BYTES) {
    return 'Cover image must be 5 MB or smaller.';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  return null;
}

// Helper to generate cover image placeholders if none provided
export function getBookCoverUrl(_title: string, category: string, customCover?: string): string {
  if (customCover && customCover.trim().length > 5) {
    return customCover.trim();
  }

  const categoryCovers: Record<string, string> = {
    'Computer Science': 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
    Physics: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
    'Artificial Intelligence': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    Mathematics: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
    Literature: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=600&q=80',
    Electronics: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80',
    Mechanical: 'https://images.unsplash.com/photo-1537462715879-360eeb61a0ad?auto=format&fit=crop&w=600&q=80',
  };

  return categoryCovers[category] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
