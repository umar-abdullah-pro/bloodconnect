import { BrowserRouter, Link, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./context/AuthProvider";
import ErrorBoundary from "./components/ErrorBoundary";
import HomePage from "./pages/HomePage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoutes";
import Layout from "./components/Layout";

import DonorProfile from "./pages/DonorProfile";
import CreateBloodRequest from "./pages/CreateBloodRequest";
import MyRequests from "./pages/MyRequests";
import MatchingDonors from "./pages/MatchingDonors";
import ContactRequests from "./pages/ContactRequest";
import ContactDetails from "./pages/ContactDetails";
import MyContacts from "./pages/MyContact";
import SentContactRequests from "./pages/SentContactRequest";

const NotFound = () => (
  <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
    <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-medium text-[#b4232c]">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-xl bg-[#b4232c] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#991b1b]"
      >
        Go Home
      </Link>
    </div>
  </main>
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/" element={<HomePage />} />

            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/donor-profile" element={<DonorProfile />} />
              <Route
                path="/sent-contact-requests"
                element={<SentContactRequests />}
              />
              <Route
                path="/blood-request/create"
                element={<CreateBloodRequest />}
              />
              <Route path="/blood-requests" element={<MyRequests />} />
              <Route
                path="/blood-requests/:requestId/matches"
                element={<MatchingDonors />}
              />
              <Route path="/contact-requests" element={<ContactRequests />} />
              <Route
                path="/contact-requests/:requestId/contact"
                element={<ContactDetails />}
              />
              <Route path="/my-contacts" element={<MyContacts />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
