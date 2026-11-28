import { Navigate } from "react-router-dom";
import LoadingScreen from "../components/LoadingScreen";
import { useAuth } from "../hooks/useAuth";

const ProtectedRoute = ({ children }) => {
  const { user, loading, authError, refreshUser } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (authError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">
            Connection error
          </h1>
          <p className="mt-2 text-sm text-slate-500">{authError}</p>
          <button
            type="button"
            onClick={refreshUser}
            className="mt-5 rounded-xl bg-[#b4232c] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#991b1b]"
          >
            Retry
          </button>
        </div>
      </main>
    );
  }

  return user ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
