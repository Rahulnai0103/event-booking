import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  return isAuthenticated ? <Navigate to={isAdmin ? '/admin' : '/'} replace /> : children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  useEffect(() => {
    if (isAuthenticated && !isAdmin) toast.error('Admins only');
  }, [isAuthenticated, isAdmin]);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return isAdmin ? children : <Navigate to="/" replace />;
}
