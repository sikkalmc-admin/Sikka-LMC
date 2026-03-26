/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrderProvider } from './context/OrderContext';
import { GateEntryProvider } from './context/GateEntryContext';
import { MasterDataProvider } from './context/MasterDataContext';
import { GPSProvider } from './context/GPSContext';
import { UserProvider } from './context/UserContext';
import PublicLayout from './components/PublicLayout';
import AppLayout from './components/AppLayout';

// Public Pages
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import TrackPage from './pages/TrackPage';
import LoginPage from './pages/LoginPage';

// App Pages
import Dashboard from './pages/Dashboard';
import GateEntry from './pages/GateEntry';
import CreateOrder from './pages/CreateOrder';
import TripBoard from './pages/TripBoard';
import AdminPanel from './pages/AdminPanel';
import UserManagement from './pages/UserManagement';
import ReportAnalysis from './pages/ReportAnalysis';
import GPSMap from './pages/GPSMap';
import GPSSettings from './pages/GPSSettings';
import Freight from './pages/Freight';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <UserProvider>
        <AuthProvider>
          <MasterDataProvider>
            <GPSProvider>
              <GateEntryProvider>
                <OrderProvider>
                  <Router>
                    <Routes>
                      {/* Public Routes */}
                      <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
                      <Route path="/services" element={<PublicLayout><ServicesPage /></PublicLayout>} />
                      <Route path="/track" element={<PublicLayout><TrackPage /></PublicLayout>} />
                      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />

                      {/* App Routes */}
                      <Route path="/app" element={
                        <ProtectedRoute>
                          <AppLayout><Dashboard /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/gate-entry" element={
                        <ProtectedRoute>
                          <AppLayout><GateEntry /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/create-order" element={
                        <ProtectedRoute>
                          <AppLayout><CreateOrder /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/trip-board" element={
                        <ProtectedRoute>
                          <AppLayout><TripBoard /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/gps-map" element={
                        <ProtectedRoute>
                          <AppLayout><GPSMap /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/gps-settings" element={
                        <ProtectedRoute>
                          <AppLayout><GPSSettings /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/track" element={
                        <ProtectedRoute>
                          <AppLayout><TrackPage /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/freight" element={
                        <ProtectedRoute>
                          <AppLayout><Freight /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/users" element={
                        <ProtectedRoute>
                          <AppLayout><UserManagement /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/reports" element={
                        <ProtectedRoute>
                          <AppLayout><ReportAnalysis /></AppLayout>
                        </ProtectedRoute>
                      } />
                      <Route path="/app/admin" element={
                        <ProtectedRoute>
                          <AppLayout><AdminPanel /></AppLayout>
                        </ProtectedRoute>
                      } />

                      {/* Redirects */}
                      <Route path="*" element={<Navigate to="/" />} />
                    </Routes>
                  </Router>
                </OrderProvider>
              </GateEntryProvider>
            </GPSProvider>
          </MasterDataProvider>
        </AuthProvider>
      </UserProvider>
    </ErrorBoundary>
  );
}
