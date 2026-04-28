import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: 'coordinator' | 'volunteer';
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, role } = useSelector((state: RootState) => state.auth);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    // Redirect volunteers to their profile page
    return <Navigate to={role === 'volunteer' ? '/profile' : '/dashboard'} replace />;
  }

  return <>{children}</>;
}
