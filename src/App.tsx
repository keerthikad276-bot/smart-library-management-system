import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider, useLibrary } from './context/LibraryContext';
import { MessagingProvider } from './context/MessagingContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { StudentLoginPage } from './components/auth/StudentLoginPage';
import { AdminLoginPage } from './components/auth/AdminLoginPage';
import { ResetPasswordPage } from './components/auth/ResetPasswordPage';
import { PortalLayout } from './components/layout/PortalLayout';

// Student views
import { StudentDashboard } from './components/student/StudentDashboard';
import { BookCatalog } from './components/student/BookCatalog';
import { BookDetailModal } from './components/student/BookDetailModal';
import { MyBorrowedBooks } from './components/student/MyBorrowedBooks';
import { BorrowingHistory } from './components/student/BorrowingHistory';
import { StudentFines } from './components/student/StudentFines';
import { StudentMessages } from './components/student/StudentMessages';
import { StudentProfile } from './components/student/StudentProfile';

// Admin views
import { AdminDashboard } from './components/admin/AdminDashboard';
import { BookManagement } from './components/admin/BookManagement';
import { BookRequests } from './components/admin/BookRequests';
import { BorrowingRecords } from './components/admin/BorrowingRecords';
import { OverdueManagement } from './components/admin/OverdueManagement';
import { StudentRecords } from './components/admin/StudentRecords';
import { FineManagement } from './components/admin/FineManagement';
import { AdminMessages } from './components/admin/AdminMessages';
import { ExcelTools } from './components/admin/ExcelTools';
import { AdminSettings } from './components/admin/AdminSettings';

import type { Book } from './types';

const StudentDashboardRoute: React.FC = () => {
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  return (
    <>
      <StudentDashboard onSelectBook={setSelectedBook} />
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          isOpen={Boolean(selectedBook)}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </>
  );
};

const StudentCatalogRoute: React.FC = () => {
  const { books } = useLibrary();
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  return (
    <>
      <BookCatalog books={books} onSelectBook={setSelectedBook} />
      {selectedBook && (
        <BookDetailModal
          book={selectedBook}
          isOpen={Boolean(selectedBook)}
          onClose={() => setSelectedBook(null)}
        />
      )}
    </>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LibraryProvider>
          <MessagingProvider>
            <Routes>
              {/* Default landing page: Student Login ONLY (no Admin link displayed) */}
              <Route path="/" element={<StudentLoginPage />} />

              {/* Separate Admin Login & Password Recovery */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Protected Student Portal */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute requiredRole="student">
                    <PortalLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/student/dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboardRoute />} />
                <Route path="catalog" element={<StudentCatalogRoute />} />
                <Route path="my-books" element={<MyBorrowedBooks />} />
                <Route path="history" element={<BorrowingHistory />} />
                <Route path="fines" element={<StudentFines />} />
                <Route path="messages" element={<StudentMessages />} />
                <Route path="profile" element={<StudentProfile />} />
              </Route>

              {/* Protected Admin / Librarian Portal */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <PortalLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="books" element={<BookManagement />} />
                <Route path="requests" element={<BookRequests />} />
                <Route path="borrows" element={<BorrowingRecords />} />
                <Route path="overdue" element={<OverdueManagement />} />
                <Route path="students" element={<StudentRecords />} />
                <Route path="fines" element={<FineManagement />} />
                <Route path="messages" element={<AdminMessages />} />
                <Route path="excel" element={<ExcelTools />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              {/* Catch-all: redirect unauthenticated/unknown routes to Student Login */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MessagingProvider>
        </LibraryProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
