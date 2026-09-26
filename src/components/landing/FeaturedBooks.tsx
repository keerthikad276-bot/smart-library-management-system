import type { Book } from '../../types';
import { Badge } from '../ui/Badge';
import { ArrowRight, MapPin } from 'lucide-react';

interface FeaturedBooksProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onViewAll: () => void;
}

export const FeaturedBooks: React.FC<FeaturedBooksProps> = ({ books, onSelectBook, onViewAll }) => {
  const featuredList = books.slice(0, 4);

  return (
    <div className="space-y-6 my-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Popular & Featured Textbooks</h2>
          <p className="text-xs text-slate-400 mt-1">Frequently requested academic books and reference manuals</p>
        </div>
        <button
          onClick={onViewAll}
          className="text-xs font-semibold text-library-400 hover:text-library-300 flex items-center gap-1 transition-colors"
        >
          <span>View All Catalog ({books.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {featuredList.map(book => (
          <div
            key={book.id}
            onClick={() => onSelectBook(book)}
            className="group relative flex flex-col rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden hover:border-library-500/40 hover:shadow-xl hover:shadow-library-500/10 transition-all cursor-pointer"
          >
            {/* Image Preview */}
            <div className="relative h-52 overflow-hidden bg-slate-950">
              <img
                src={book.cover_url}
                alt={book.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-80" />
              <div className="absolute top-3 left-3">
                <Badge status={book.category} size="sm" />
              </div>
              <div className="absolute bottom-3 right-3">
                <Badge
                  status={book.available_copies > 0 ? 'Available' : 'borrowed'}
                  size="sm"
                />
              </div>
            </div>

            {/* Content */}
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <h3 className="text-sm font-bold text-white group-hover:text-library-300 transition-colors line-clamp-2">
                  {book.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1">by {book.author}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-library-400" />
                  <span className="truncate max-w-[120px]">{book.location}</span>
                </span>
                <span className="font-semibold text-slate-200">
                  {book.available_copies} / {book.total_copies} copies
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
