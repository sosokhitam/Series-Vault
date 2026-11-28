import { Suspense, lazy } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { UserLayout } from './layouts/UserLayout';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const UserDashboardPage = lazy(() =>
  import('./pages/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage }))
);
const PlaylistsPage = lazy(() =>
  import('./pages/PlaylistsPage').then((m) => ({ default: m.PlaylistsPage }))
);
const UserCommentsPage = lazy(() =>
  import('./pages/UserCommentsPage').then((m) => ({ default: m.UserCommentsPage }))
);
const PlaylistDetailPage = lazy(() =>
  import('./pages/PlaylistDetailPage').then((m) => ({ default: m.PlaylistDetailPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminFilmsPage = lazy(() =>
  import('./pages/AdminFilmsPage').then((m) => ({ default: m.AdminFilmsPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminCommentsPage = lazy(() =>
  import('./pages/AdminCommentsPage').then((m) => ({ default: m.AdminCommentsPage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function LoadingScreen({ label = 'Memuat sesi...' }: { label?: string }) {
  return (
    <div className="loading-screen">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}

function PublicOnly() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (user) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} replace />;
  }

  return <Outlet />;
}

function RequireUser() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}

function RequireAdmin() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen label="Memuat halaman..." />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route element={<PublicOnly />}>
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
          </Route>
        </Route>

        <Route element={<RequireUser />}>
          <Route element={<UserLayout />}>
            <Route path="dashboard" element={<UserDashboardPage />} />
            <Route path="watchlist" element={<PlaylistsPage />} />
            <Route path="comments" element={<UserCommentsPage />} />
            <Route path="watchlist/:id" element={<PlaylistDetailPage />} />
            <Route path="playlists" element={<Navigate to="/watchlist" replace />} />
          </Route>
        </Route>

        <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route path="admin" element={<AdminDashboardPage />} />
            <Route path="admin/films" element={<AdminFilmsPage />} />
            <Route path="admin/comments" element={<AdminCommentsPage />} />
            <Route path="admin/users" element={<AdminUsersPage />} />
            <Route path="admin/audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
