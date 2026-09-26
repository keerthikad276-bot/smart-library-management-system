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
    minimumFractionDigits: 0
  }).format(amount);
}

// Date formatting helper
export function formatDate(dateString?: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// Detailed Date & Time formatting
export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Calculate remaining days until due date (negative if overdue)
export function getRemainingDays(dueDateString: string): number {
  const due = new Date(dueDateString).getTime();
  const now = new Date().getTime();
  const diffTime = due - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Calculate overdue days given a due date and optional return date
export function calculateOverdueDays(dueDateString: string, returnDateString?: string | null, gracePeriodDays: number = 0): number {
  const due = new Date(dueDateString).getTime();
  const targetEnd = returnDateString ? new Date(returnDateString).getTime() : new Date().getTime();
  
  if (targetEnd <= due) return 0;
  
  const diffDays = Math.ceil((targetEnd - due) / (1000 * 60 * 60 * 24));
  const effectiveOverdue = diffDays - gracePeriodDays;
  return Math.max(0, effectiveOverdue);
}

// Helper to generate cover image placeholders if none provided
export function getBookCoverUrl(_title: string, category: string, customCover?: string): string {
  if (customCover && customCover.trim().length > 5) {
    return customCover;
  }
  
  // Categorized high quality unsplash covers
  const categoryCovers: Record<string, string> = {
    'Computer Science': 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
    'Physics': 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
    'Artificial Intelligence': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    'Mathematics': 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
    'Literature': 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?auto=format&fit=crop&w=600&q=80',
    'Electronics': 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80',
  };

  return categoryCovers[category] || 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80';
}
