import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import SearchResults from './pages/SearchResults';
import SeatSelection from './pages/SeatSelection';
import Payment from './pages/Payment';
import BookingConfirmation from './pages/BookingConfirmation';
import MyBookings from './pages/MyBookings';
import TicketView from './pages/TicketView';
import Profile from './pages/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminSchedules from './pages/admin/AdminSchedules';
import AdminBookings from './pages/admin/AdminBookings';
import AdminRoutes from './pages/admin/AdminRoutes';
import AdminBuses from './pages/admin/AdminBuses';
import AdminPayments from './pages/admin/AdminPayments';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSeats from './pages/admin/AdminSeats';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import AdminReports from './pages/admin/AdminReports';

// Layout
import Navbar from './components/Navbar';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/search" element={<SearchResults />} />

        {/* User Protected */}
        <Route path="/schedule/:id/seats" element={
          <ProtectedRoute><SeatSelection /></ProtectedRoute>
        } />
        <Route path="/booking/:bookingId/payment" element={
          <ProtectedRoute><Payment /></ProtectedRoute>
        } />
        <Route path="/booking/:bookingId/confirmation" element={
          <ProtectedRoute><BookingConfirmation /></ProtectedRoute>
        } />
        <Route path="/my-bookings" element={
          <ProtectedRoute><MyBookings /></ProtectedRoute>
        } />
        <Route path="/ticket/:bookingId" element={
          <ProtectedRoute><TicketView /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><Profile /></ProtectedRoute>
        } />

        {/* Admin Protected */}
        <Route path="/admin" element={
          <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="/admin/schedules" element={
          <ProtectedRoute adminOnly><AdminSchedules /></ProtectedRoute>
        } />
        <Route path="/admin/bookings" element={
          <ProtectedRoute adminOnly><AdminBookings /></ProtectedRoute>
        } />
        <Route path="/admin/routes" element={
          <ProtectedRoute adminOnly><AdminRoutes /></ProtectedRoute>
        } />
        <Route path="/admin/buses" element={
          <ProtectedRoute adminOnly><AdminBuses /></ProtectedRoute>
        } />
        <Route path="/admin/payments" element={
          <ProtectedRoute adminOnly><AdminPayments /></ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>
        } />
        <Route path="/admin/seats" element={
          <ProtectedRoute adminOnly><AdminSeats /></ProtectedRoute>
        } />
        <Route path="/admin/analytics" element={
          <ProtectedRoute adminOnly><AdminAnalytics /></ProtectedRoute>
        } />
        <Route path="/admin/reports" element={
          <ProtectedRoute adminOnly><AdminReports /></ProtectedRoute>
        } />
      </Routes>
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;