import { Navigate, Route, Routes } from "react-router-dom";
import { DashboardLayout } from "./layouts/dashboard-layout";
import { DashboardPage } from "./pages/dashboard-page";
import { ExplorePage } from "./pages/explore-page";
import { ResourceDetailsPage } from "./pages/resource-details-page";
import { MyListingsPage } from "./pages/my-listings-page";
import { ReservationsPage } from "./pages/reservations-page";
import { PaymentsPage } from "./pages/payments-page";
import { NotificationsPage } from "./pages/notifications-page";
import { ProfilePage } from "./pages/profile-page";
import { SettingsPage } from "./pages/settings-page";
import { PaymentCallbackPage } from "./pages/payment-callback-page";
import { ProtectedRoute } from "./components/shared/protected-route";
import { LoginPage } from "./pages/auth/login-page";
import { RegisterPage } from "./pages/auth/register-page";
import { VerifyEmailPage } from "./pages/auth/verify-email-page";
import { ForgotPasswordPage } from "./pages/auth/forgot-password-page";
import { ResetPasswordPage } from "./pages/auth/reset-password-page";

export default function App() {
  return (
    <Routes>
      {/* Public authentication routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Protected application routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="payment/callback" element={<PaymentCallbackPage />} />
        <Route element={<DashboardLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="resources/:id" element={<ResourceDetailsPage />} />

          <Route path="listings" element={<MyListingsPage />} />

          <Route
            path="reservations"
            element={<ReservationsPage />}
          />

          <Route path="payments" element={<PaymentsPage />} />

          <Route
            path="notifications"
            element={<NotificationsPage />}
          />

          <Route path="profile" element={<ProfilePage />} />

          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}








