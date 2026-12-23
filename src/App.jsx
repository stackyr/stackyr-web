import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/PublicLayout';
import { AdminLayout } from './components/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SplashLoader } from './components/SplashLoader';

import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { OrderStudioPage } from './pages/OrderStudioPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { EditorialPage } from './pages/EditorialPage';
import { LoginPage } from './pages/LoginPage';

import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminServices } from './pages/admin/AdminServices';
import { AdminPages } from './pages/admin/AdminPages';
import { AdminFormBuilder } from './pages/admin/AdminFormBuilder';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminMessages } from './pages/admin/AdminMessages';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
      <SiteConfigProvider>
        <AuthProvider>
          <SplashLoader />
          <BrowserRouter>
            <Routes>
              {/* Public Routes with Floating Navbar + Footer */}
              <Route
                path="/"
                element={
                  <PublicLayout>
                    <HomePage />
                  </PublicLayout>
                }
              />
              <Route
                path="/services"
                element={
                  <PublicLayout>
                    <ServicesPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/track"
                element={
                  <PublicLayout>
                    <TrackOrderPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/about"
                element={
                  <PublicLayout>
                    <AboutPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/contact"
                element={
                  <PublicLayout>
                    <ContactPage />
                  </PublicLayout>
                }
              />
              <Route
                path="/privacy-policy"
                element={
                  <PublicLayout>
                    <EditorialPage slugOverride="privacy-policy" />
                  </PublicLayout>
                }
              />
              <Route
                path="/terms"
                element={
                  <PublicLayout>
                    <EditorialPage slugOverride="terms" />
                  </PublicLayout>
                }
              />
              <Route
                path="/refund-policy"
                element={
                  <PublicLayout>
                    <EditorialPage slugOverride="refund-policy" />
                  </PublicLayout>
                }
              />
              <Route
                path="/cookies"
                element={
                  <PublicLayout>
                    <EditorialPage slugOverride="cookies" />
                  </PublicLayout>
                }
              />
              <Route
                path="/page/:slug"
                element={
                  <PublicLayout>
                    <EditorialPage />
                  </PublicLayout>
                }
              />

              {/* Client Protected Route */}
              <Route
                path="/my-orders"
                element={
                  <ProtectedRoute>
                    <PublicLayout>
                      <MyOrdersPage />
                    </PublicLayout>
                  </ProtectedRoute>
                }
              />

              {/* Protected Order Studio (Login Required) & Auth */}
              <Route
                path="/order"
                element={
                  <ProtectedRoute>
                    <OrderStudioPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />

              {/* Full Admin Customization Panel */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="settings" element={<AdminSettings />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="pages" element={<AdminPages />} />
                <Route path="form-builder" element={<AdminFormBuilder />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="messages" element={<AdminMessages />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </SiteConfigProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
