import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

// Pages
import Login            from './pages/Login';
import Dashboard        from './pages/Dashboard';
import PublicDashboard  from './pages/PublicDashboard';
import Beneficiaries    from './pages/Beneficiaries';
import RegisterBeneficiary from './pages/RegisterBeneficiary';
import BeneficiaryDetail from './pages/BeneficiaryDetail';
import Distributions    from './pages/Distributions';
import ScanQR           from './pages/ScanQR';
import DistributeAid    from './pages/DistributeAid';
import Register         from './pages/Register';
import NotFound         from './pages/NotFound';

// Protected route wrapper
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <div className="spinner-lg" />
        <p className="text-gray-500 text-sm">Loading ReliefChain...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login"    element={user ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
      <Route path="/public"   element={<PublicDashboard />} />
      <Route path="/scan/:uniqueId" element={<BeneficiaryDetail public />} />

      {/* Protected routes inside layout */}
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />

        <Route path="beneficiaries" element={<Beneficiaries />} />
        <Route path="beneficiaries/new" element={
          <ProtectedRoute roles={['admin', 'volunteer']}>
            <RegisterBeneficiary />
          </ProtectedRoute>
        } />
        <Route path="beneficiaries/:id" element={<BeneficiaryDetail />} />

        <Route path="distributions" element={<Distributions />} />
        <Route path="distributions/new" element={
          <ProtectedRoute roles={['admin', 'volunteer']}>
            <DistributeAid />
          </ProtectedRoute>
        } />

        <Route path="scan" element={
          <ProtectedRoute roles={['admin', 'volunteer']}>
            <ScanQR />
          </ProtectedRoute>
        } />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
        toastClassName="rounded-xl shadow-lg text-sm"
      />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
