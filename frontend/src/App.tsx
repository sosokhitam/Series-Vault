import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { UserLayout } from './layouts/UserLayout';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminPlaceholderPage } from './pages/AdminPlaceholderPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { UserDashboardPage } from './pages/UserDashboardPage';

function LoadingScreen() {
  return (
    <div className="loading-screen">
      <span className="spinner" />
      <span>Memuat sesi...</span>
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
        </Route>
      </Route>

      <Route element={<RequireAdmin />}>
        <Route element={<AdminLayout />}>
          <Route path="admin" element={<AdminDashboardPage />} />
          <Route
            path="admin/films"
            element={
              <AdminPlaceholderPage
                title="Film & Serial"
                description="Kelola katalog film dan serial dari panel admin."
              />
            }
          />
          <Route
            path="admin/users"
            element={
              <AdminPlaceholderPage
                title="Pengguna"
                description="Lihat akun pengguna dan atur status aktif/nonaktif."
              />
            }
          />
          <Route
            path="admin/audit-logs"
            element={
              <AdminPlaceholderPage
                title="Audit Log"
                description="Tinjau jejak login, logout, dan aktivitas administratif."
              />
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
