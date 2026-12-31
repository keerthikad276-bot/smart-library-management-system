import React, { useState, useMemo } from 'react';
import type { Book } from '../../types';
import { Badge } from '../ui/Badge';
import { Search, Filter, Grid, List, MapPin, CheckCircle2, BookOpen } from 'lucide-react';

interface BookCatalogProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  initialSearch?: string;
}

export const BookCatalog: React.FC<BookCatalogProps> = ({ books, onSelectBook, initialSearch = '' }) => {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const categories = useMemo(() => {
    const cats = Array.from(new Set(books.map(b => b.category)));
    return ['All', ...cats];
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter(book => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        (book.edition || '').toLowerCase().includes(q) ||
        (book.rack_number || '').toLowerCase().includes(q) ||
        book.category.toLowerCase().includes(q);

      const matchesCategory = selectedCategory === 'All' || book.category === selectedCategory;
      const matchesAvailability = !availableOnly || book.available_copies > 0;

      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [books, searchQuery, selectedCategory, availableOnly]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">College Library Catalog</h1>
        <p className="text-xs text-slate-400 mt-1">
          Search textbooks by title, author, or ISBN. View editions, rack numbers, live availability, and request books online.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by title, author, ISBN, or rack..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
            />
          </div>

          <div className="relative w-full md:w-56">
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-library-500 appearance-none cursor-pointer"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>
                  Category: {cat}
                </option>
              ))}
            </select>
            <Filter className="absolute right-3.5 top-3 w-4 h-4 text-slate-500 pointer-events-none" />
          </div>

          <button
            onClick={() => setAvailableOnly(!availableOnly)}
            className={`w-full md:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              availableOnly
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Available Only</span>
          </button>

          <div className="hidden sm:flex rounded-xl bg-slate-950 p-1 border border-slate-800 shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === 'grid' ? 'bg-library-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                viewMode === 'list' ? 'bg-library-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 border-t border-slate-800/80 pt-3">
          <span>
            Showing <strong className="text-white">{filteredBooks.length}</strong> of {books.length} books
          </span>
          {(searchQuery || selectedCategory !== 'All' || availableOnly) && (
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setAvailableOnly(false);
              }}
              className="text-library-400 hover:underline font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No matching books found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try another title, author, ISBN, or clear your filters.
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredBooks.map(book => {
            const available = book.available_copies > 0;
            return (
              <div
                key={book.id}
                onClick={() => onSelectBook(book)}
                className="group relative flex flex-col rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden hover:border-library-500/50 hover:shadow-xl hover:shadow-library-500/10 transition-all cursor-pointer"
              >
                <div className="relative h-56 overflow-hidden bg-slate-950">
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                  <div className="absolute top-3 left-3">
                    <Badge status={book.category} size="sm" />
                  </div>
                  <div className="absolute bottom-3 right-3">
                    <Badge status={available ? 'Available' : 'Unavailable'} size="sm" />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-library-300 transition-colors line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-1">{book.author}</p>
                    <p className="text-[11px] text-library-300 font-medium mt-0.5">
                      {book.edition || '1st Edition'}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>ISBN:</span>
                      <span className="font-mono text-slate-200">{book.isbn}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-library-400" />
                        <span>Rack:</span>
                      </span>
                      <span className="font-mono font-semibold text-slate-200 truncate max-w-[130px]">
                        {book.rack_number || book.location}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-400">Copies:</span>
                      <span className={`font-bold ${available ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {book.available_copies} of {book.total_copies} avail.
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onSelectBook(book);
                    }}
                    className="w-full py-2.5 rounded-xl bg-slate-800 group-hover:bg-library-600 text-slate-200 group-hover:text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{available ? 'View & Request Book' : 'View Book Details'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBooks.map(book => {
            const available = book.available_copies > 0;
            return (
              <div
                key={book.id}
                onClick={() => onSelectBook(book)}
                className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-library-500/40 transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="w-16 h-20 object-cover rounded-xl bg-slate-950 shrink-0"
                  />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white group-hover:text-library-300 transition-colors">
                      {book.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      by {book.author} • {book.edition || '1st Edition'} • ISBN: {book.isbn}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Badge status={book.category} size="sm" />
                      <Badge status={available ? 'Available' : 'Unavailable'} size="sm" />
                      <span className="text-[11px] font-mono text-slate-300 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-library-400" />
                        {book.rack_number || book.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0">
                  <div className="text-right">
                    <p className={`text-xs font-bold ${available ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {book.available_copies} / {book.total_copies} available
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {book.publisher} ({book.publication_year})
                    </p>
                  </div>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      onSelectBook(book);
                    }}
                    className="px-4 py-2 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs shrink-0"
                  >
                    {available ? 'Request' : 'Details'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
