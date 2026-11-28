import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../services/api";
import LoadingScreen from "../components/LoadingScreen";

const radiusOptions = [10, 25, 50];

const MatchingDonors = () => {
  const { requestId } = useParams();
  const [donors, setDonors] = useState([]);
  const [radiusKm, setRadiusKm] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestingId, setRequestingId] = useState(null);

  useEffect(() => {
    let active = true;

    api(`/blood-request/${requestId}/matches?radiusKm=${radiusKm}`)
      .then((data) => {
        if (!active) return;
        setDonors(data.donors || []);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Failed to load matching donors");
          setDonors([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [requestId, radiusKm]);

  const handleContactRequest = async (donorId) => {
    setError("");
    setRequestingId(donorId);

    try {
      await api("/contact-request", {
        method: "POST",
        body: JSON.stringify({
          donorId,
          bloodRequestId: requestId,
        }),
      });

      setDonors((prev) =>
        prev.map((donor) =>
          donor.donorId === donorId
            ? { ...donor, contactStatus: "PENDING" }
            : donor,
        ),
      );
    } catch (err) {
      setError(err.message || "Failed to send contact request");
    } finally {
      setRequestingId(null);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-6xl">
        <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-[#b4232c]">
              Donor matching
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Matching Donors
            </h1>

            <p className="mt-2 text-slate-500">
              Compatible donors are ranked using availability, distance and
              donation history.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="search-radius"
              className="text-sm font-medium text-slate-600"
            >
              Radius:
            </label>
            <select
              id="search-radius"
              value={radiusKm}
              onChange={(e) => {
                setLoading(true);
                setRadiusKm(Number(e.target.value));
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
            >
              {radiusOptions.map((km) => (
                <option key={km} value={km}>
                  Within {km} km
                </option>
              ))}
            </select>
          </div>
        </section>

        {error && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b4232c]"
          >
            {error}
          </p>
        )}

        {donors.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              No matching donors found
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              There are currently no available compatible donors within{" "}
              {radiusKm} km. Try expanding the search radius.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {donors.map((donor, index) => {
              const status = donor.contactStatus;
              const isDisabled = Boolean(status) || requestingId === donor.donorId;

              const buttonLabel =
                status === "ACCEPTED"
                  ? "Contact Request Accepted"
                  : status === "REJECTED"
                    ? "Request Declined"
                    : status === "PENDING"
                      ? "Contact Request Sent"
                      : requestingId === donor.donorId
                        ? "Sending..."
                        : "Request Contact";

              return (
                <article
                  key={donor.donorId}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-lg font-semibold text-[#b4232c]">
                        {donor.bloodGroup}
                      </div>

                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Donor #{index + 1}
                        </p>

                        <h2 className="mt-1 font-semibold text-slate-900">
                          Compatible donor
                        </h2>
                      </div>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                      Available
                    </span>
                  </div>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Approx. distance</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        ~{donor.distanceInKm} km
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs text-slate-400">Last donation</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {donor.latestDonationDate
                          ? new Date(
                              donor.latestDonationDate,
                            ).toLocaleDateString()
                          : "No history"}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleContactRequest(donor.donorId)}
                    className={`mt-5 w-full rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                      status === "ACCEPTED" || status === "PENDING"
                        ? "cursor-not-allowed bg-emerald-50 text-emerald-700"
                        : status === "REJECTED"
                          ? "cursor-not-allowed bg-slate-100 text-slate-500"
                          : "bg-[#b4232c] text-white hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
                    }`}
                  >
                    {buttonLabel}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default MatchingDonors;
