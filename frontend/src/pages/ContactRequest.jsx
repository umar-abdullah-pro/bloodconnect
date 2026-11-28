import { useEffect, useState } from "react";
import { api } from "../services/api";
import LoadingScreen from "../components/LoadingScreen";

const ContactRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;

    api("/contact-request/me")
      .then((data) => {
        if (!active) return;
        setRequests(data.requests || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load contact requests");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleStatus = async (requestId, status) => {
    setError("");
    setUpdatingId(requestId);

    try {
      await api(`/contact-request/${requestId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setRequests((prev) =>
        prev.map((request) =>
          request._id === requestId ? { ...request, status } : request,
        ),
      );
    } catch (err) {
      setError(err.message || "Failed to update contact request");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-5xl">
        <section className="mb-8">
          <p className="mb-2 text-sm font-medium text-[#b4232c]">
            Donor connections
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Contact Requests
          </h1>

          <p className="mt-2 text-slate-500">
            Review requests from people who need your help.
          </p>
        </section>

        {error && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b4232c]"
          >
            {error}
          </p>
        )}

        {requests.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              No contact requests
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              When someone requests your contact for a blood donation, it will
              appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <article
                key={request._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-lg font-semibold text-[#b4232c]">
                      {request.bloodRequestId?.bloodGroup || "?"}
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Contact request
                      </p>

                      <h2 className="mt-1 font-semibold text-slate-900">
                        {request.requesterId?.name || "Requester"}
                      </h2>
                    </div>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1.5 text-xs font-medium ${
                      request.status === "PENDING"
                        ? "bg-amber-50 text-amber-700"
                        : request.status === "ACCEPTED"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-red-50 text-[#b4232c]"
                    }`}
                  >
                    {request.status}
                  </span>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">Blood group</p>

                    <p className="mt-1 font-semibold text-slate-900">
                      {request.bloodRequestId?.bloodGroup || "—"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">Units needed</p>

                    <p className="mt-1 font-semibold text-slate-900">
                      {request.bloodRequestId?.units ?? "—"}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-400">Urgency</p>

                    <p className="mt-1 font-semibold text-slate-900">
                      {request.bloodRequestId?.urgency || "—"}
                    </p>
                  </div>

                  {request.bloodRequestId?.locationName && (
                    <div className="rounded-xl bg-slate-50 p-4 sm:col-span-3">
                      <p className="text-xs text-slate-400">Location</p>

                      <p className="mt-1 text-sm font-medium text-slate-900">
                        {request.bloodRequestId.locationName}
                      </p>
                    </div>
                  )}
                </div>

                {request.status === "PENDING" && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      disabled={updatingId === request._id}
                      onClick={() => handleStatus(request._id, "ACCEPTED")}
                      className="rounded-xl bg-[#b4232c] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Accept Request
                    </button>

                    <button
                      type="button"
                      disabled={updatingId === request._id}
                      onClick={() => handleStatus(request._id, "REJECTED")}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-[#b4232c] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default ContactRequests;
