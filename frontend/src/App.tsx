import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './config/firebase';
import { setUser, clearUser } from './store/slices/authSlice';
import { AppDispatch } from './store';
import { ProtectedRoute } from './components/shared/ProtectedRoute';
import { Sidebar } from './components/shared/Sidebar';
import { ToastContainer } from './components/shared/ToastNotification';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { NeedsPage } from './pages/NeedsPage';
import { VolunteersPage } from './pages/VolunteersPage';
import { MatchingPage } from './pages/MatchingPage';
import { ChatPage } from './pages/ChatPage';
import { ImpactPage } from './pages/ImpactPage';
import { VolunteerProfilePage } from './pages/VolunteerProfilePage';

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}

function App() {
  const dispatch = useDispatch<AppDispatch>();

  // Listen for Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const tokenResult = await user.getIdTokenResult();
        const role = (tokenResult.claims['role'] as 'coordinator' | 'volunteer') || 'volunteer';
        dispatch(setUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          role,
        }));
      } else {
        dispatch(clearUser());
      }
    });
    return unsubscribe;
  }, [dispatch]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/dashboard" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><DashboardPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/needs" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><NeedsPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/volunteers" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><VolunteersPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/matching/:needId" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><MatchingPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/chat" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><ChatPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/impact" element={
          <ProtectedRoute requiredRole="coordinator">
            <AppLayout><ImpactPage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/profile" element={
          <ProtectedRoute>
            <AppLayout><VolunteerProfilePage /></AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>

      <ToastContainer />
    </>
  );
}

export default App;
