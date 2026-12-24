import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/PublicLayout';
import { SiteModeGate } from './components/SiteModeGate';
import { AdminLayout } from './components/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SplashLoader } from './components/SplashLoader';
import { ScrollToTop } from './components/ScrollToTop';
import { CompleteProfileModal } from './components/CompleteProfileModal';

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
import { AdminCoupons } from './pages/admin/AdminCoupons';
import { AdminUsers } from './pages/admin/AdminUsers';
import { AdminMessages } from './pages/admin/AdminMessages';

export function App() {
  return (
    <ThemeProvider>
      <CurrencyProvider>
      <ToastProvider>
      <SiteConfigProvider>
        <AuthProvider>
          <SplashLoader />
          <BrowserRouter>
            <ScrollToTop />
            <CompleteProfileModal />
            <Routes>
              {/* Public Routes with Floating Navbar + Footer (gated by SiteModeGate) */}
              <Route
                path="/"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <HomePage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/services"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <ServicesPage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/track"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <TrackOrderPage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/about"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <AboutPage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/contact"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <ContactPage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/privacy-policy"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <EditorialPage slugOverride="privacy-policy" />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/terms"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <EditorialPage slugOverride="terms" />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/refund-policy"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <EditorialPage slugOverride="refund-policy" />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/cookies"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <EditorialPage slugOverride="cookies" />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />
              <Route
                path="/page/:slug"
                element={
                  <SiteModeGate>
                    <PublicLayout>
                      <EditorialPage />
                    </PublicLayout>
                  </SiteModeGate>
                }
              />

              {/* Client Protected Route */}
              <Route
                path="/my-orders"
                element={
                  <SiteModeGate>
                    <ProtectedRoute>
                      <PublicLayout>
                        <MyOrdersPage />
                      </PublicLayout>
                    </ProtectedRoute>
                  </SiteModeGate>
                }
              />

              {/* Protected Order Studio (Login Required) & Auth */}
              <Route
                path="/order"
                element={
                  <SiteModeGate>
                    <ProtectedRoute>
                      <OrderStudioPage />
                    </ProtectedRoute>
                  </SiteModeGate>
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
                <Route path="coupons" element={<AdminCoupons />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="messages" element={<AdminMessages />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </SiteConfigProvider>
      </ToastProvider>
      </CurrencyProvider>
    </ThemeProvider>
  );
}

export default App;
