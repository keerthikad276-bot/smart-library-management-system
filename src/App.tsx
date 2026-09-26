import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { NotificationToast } from './components/ui/NotificationToast';
import { Modal } from './components/ui/Modal';
import { LoginForm } from './components/auth/LoginForm';
import { RegisterForm } from './components/auth/RegisterForm';
import { Hero } from './components/landing/Hero';
import { StatsSection } from './components/landing/StatsSection';
import { FeaturedBooks } from './components/landing/FeaturedBooks';

// Student views
import { StudentDashboard } from './components/student/StudentDashboard';
import { BookCatalog } from './components/student/BookCatalog';
import { BookDetailModal } from './components/student/BookDetailModal';
import { MyBorrowedBooks } from './components/student/MyBorrowedBooks';
import { BorrowingHistory } from './components/student/BorrowingHistory';
import { StudentFines } from './components/student/StudentFines';
import { StudentProfile } from './components/student/StudentProfile';

// Admin views
import { AdminDashboard } from './components/admin/AdminDashboard';
import { BookManagement } from './components/admin/BookManagement';
import { BorrowingRecords } from './components/admin/BorrowingRecords';
import { OverdueManagement } from './components/admin/OverdueManagement';
import { StudentRecords } from './components/admin/StudentRecords';
import { FineManagement } from './components/admin/FineManagement';

import type { Book } from './types';

const MainAppContent: React.FC = () => {
  const { user, role } = useAuth();
  const { books, toastMessage } = useLibrary();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [authModalView, setAuthModalView] = useState<'login' | 'register' | null>(null);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');

  // Auto switch tab when role changes
  React.useEffect(() => {
    if (role === 'admin' && !activeTab.startsWith('admin-') && activeTab !== 'manage-books' && activeTab !== 'borrow-records' && activeTab !== 'overdue' && activeTab !== 'students' && activeTab !== 'fines-admin') {
      setActiveTab('admin-dashboard');
    } else if (role === 'student' && (activeTab.startsWith('admin-') || activeTab === 'manage-books' || activeTab === 'borrow-records' || activeTab === 'overdue' || activeTab === 'students' || activeTab === 'fines-admin')) {
      setActiveTab('dashboard');
    }
  }, [role]);

  const handleHeroSearch = (query: string) => {
    setCatalogSearchQuery(query);
    setActiveTab('catalog');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-library-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={view => setAuthModalView(view)}
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {!user ? (
          /* Public Unauthenticated Landing View */
          <div className="space-y-8 animate-fade-in">
            <Hero
              onSearch={handleHeroSearch}
              onExplore={() => setActiveTab('catalog')}
              onOpenAuth={view => setAuthModalView(view)}
            />
            <StatsSection />
            <FeaturedBooks
              books={books}
              onSelectBook={book => setSelectedBook(book)}
              onViewAll={() => setAuthModalView('login')}
            />
          </div>
        ) : role === 'student' ? (
          /* Student Views */
          <>
            {activeTab === 'dashboard' && (
              <StudentDashboard
                onNavigateTab={setActiveTab}
                onSelectBook={book => setSelectedBook(book)}
              />
            )}

            {activeTab === 'catalog' && (
              <BookCatalog
                books={books}
                onSelectBook={book => setSelectedBook(book)}
                initialSearch={catalogSearchQuery}
              />
            )}

            {activeTab === 'my-books' && <MyBorrowedBooks />}

            {activeTab === 'history' && <BorrowingHistory />}

            {activeTab === 'fines' && <StudentFines />}

            {activeTab === 'profile' && <StudentProfile />}
          </>
        ) : (
          /* Admin / Librarian Views */
          <>
            {activeTab === 'admin-dashboard' && (
              <AdminDashboard onNavigateTab={setActiveTab} />
            )}

            {activeTab === 'manage-books' && <BookManagement />}

            {activeTab === 'borrow-records' && <BorrowingRecords />}

            {activeTab === 'overdue' && <OverdueManagement />}

            {activeTab === 'students' && <StudentRecords />}

            {activeTab === 'fines-admin' && <FineManagement />}
          </>
        )}
      </main>

      {/* Footer */}
      <Footer />

      {/* Auth Modal (Login / Register) */}
      {authModalView && (
        <Modal
          isOpen={Boolean(authModalView)}
          onClose={() => setAuthModalView(null)}
          title={authModalView === 'login' ? 'Sign In to Smart Library' : 'Create Student / Librarian Account'}
        >
          {authModalView === 'login' ? (
            <LoginForm
              onSuccess={() => setAuthModalView(null)}
              onSwitchToRegister={() => setAuthModalView('register')}
            />
          ) : (
            <RegisterForm
              onSuccess={() => setAuthModalView(null)}
              onSwitchToLogin={() => setAuthModalView('login')}
            />
          )}
        </Modal>
      )}

      {/* Book Detail Modal */}
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          isOpen={Boolean(selectedBook)}
          onClose={() => setSelectedBook(null)}
          onOpenAuth={view => setAuthModalView(view)}
        />
      )}

      {/* Global Notification Toast */}
      <NotificationToast toast={toastMessage} />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <MainAppContent />
      </LibraryProvider>
    </AuthProvider>
  );
}
