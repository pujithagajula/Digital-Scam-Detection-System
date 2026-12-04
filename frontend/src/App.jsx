import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AwarenessPage from "./pages/AwarenessPage.jsx";
import CallScannerPage from "./pages/CallScannerPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import HelpPage from "./pages/HelpPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MessageScannerPage from "./pages/MessageScannerPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import UrlScannerPage from "./pages/UrlScannerPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/app" element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="scan/message" element={<MessageScannerPage />} />
        <Route path="scan/link" element={<UrlScannerPage />} />
        <Route path="scan/call" element={<CallScannerPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="safety" element={<AwarenessPage />} />
        <Route path="help" element={<HelpPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
