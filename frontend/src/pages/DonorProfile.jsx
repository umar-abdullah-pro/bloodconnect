import { useCallback, useEffect, useId, useState } from "react";
import { api } from "../services/api";
import LoadingScreen from "../components/LoadingScreen";
import LocationPicker from "../components/LocationPicker";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const DonorProfile = () => {
  const bloodGroupId = useId();
  const donationDateId = useId();
  const bloodBankId = useId();

  const [profile, setProfile] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editBloodGroup, setEditBloodGroup] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(null);

  const [donationDate, setDonationDate] = useState("");
  const [bloodBank, setBloodBank] = useState("");
  const [recordingDonation, setRecordingDonation] = useState(false);

  const fetchProfileAndDonations = useCallback(async () => {
    setError("");
    const [profileResult, donationsResult] = await Promise.allSettled([
      api("/donor/me"),
      api("/donation/me"),
    ]);

    if (profileResult.status === "fulfilled") {
      setProfile(profileResult.value.donorProfile);
    } else if (profileResult.reason?.status === 404) {
      setProfile(null);
    } else if (profileResult.reason) {
      setError(profileResult.reason.message || "Failed to load donor profile");
    }

    if (donationsResult.status === "fulfilled") {
      setDonations(donationsResult.value.donations || []);
    }
  }, []);

  useEffect(() => {
    let active = true;

    Promise.allSettled([api("/donor/me"), api("/donation/me")])
      .then(([profileResult, donationsResult]) => {
        if (!active) return;

        if (profileResult.status === "fulfilled") {
          setProfile(profileResult.value.donorProfile);
        } else if (profileResult.reason?.status !== 404) {
          setError(
            profileResult.reason?.message || "Failed to load donor profile",
          );
        }

        if (donationsResult.status === "fulfilled") {
          setDonations(donationsResult.value.donations || []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const createProfile = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!selectedLocation) {
      setError("Please search or choose a location before submitting.");
      return;
    }

    const formData = new FormData(event.target);
    setSubmitting(true);

    try {
      await api("/donor", {
        method: "POST",
        body: JSON.stringify({
          bloodGroup: formData.get("bloodGroup"),
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          locationName: selectedLocation.label,
        }),
      });

      event.target.reset();
      setSelectedLocation(null);
      setSuccessMessage("Donor profile created successfully.");
      await fetchProfileAndDonations();
    } catch (err) {
      setError(err.message || "Failed to create donor profile");
    } finally {
      setSubmitting(false);
    }
  };

  const startEditing = () => {
    setError("");
    setSuccessMessage("");
    setEditBloodGroup(profile.bloodGroup);
    setSelectedLocation({
      latitude: profile.location?.coordinates?.[1],
      longitude: profile.location?.coordinates?.[0],
      label: profile.locationName,
    });
    setEditing(true);
  };

  const handleUpdateProfile = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!selectedLocation) {
      setError("Please select a valid location.");
      return;
    }

    setSubmitting(true);
    try {
      await api("/donor", {
        method: "PATCH",
        body: JSON.stringify({
          bloodGroup: editBloodGroup,
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          locationName: selectedLocation.label,
        }),
      });

      setEditing(false);
      setSuccessMessage("Donor profile updated successfully.");
      await fetchProfileAndDonations();
    } catch (err) {
      setError(err.message || "Failed to update donor profile");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAvailability = async () => {
    setError("");
    setSuccessMessage("");

    try {
      await api("/donor/availability", {
        method: "PATCH",
        body: JSON.stringify({
          isAvailable: !profile.isAvailable,
        }),
      });

      await fetchProfileAndDonations();
    } catch (err) {
      setError(err.message || "Failed to update availability");
    }
  };

  const handleAddDonation = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!donationDate) {
      setError("Please select a donation date.");
      return;
    }

    setRecordingDonation(true);
    try {
      await api("/donation", {
        method: "POST",
        body: JSON.stringify({
          donationDate,
          bloodBank: bloodBank.trim() || undefined,
        }),
      });

      setDonationDate("");
      setBloodBank("");
      setSuccessMessage("Donation record added.");
      await fetchProfileAndDonations();
    } catch (err) {
      setError(err.message || "Failed to record donation");
    } finally {
      setRecordingDonation(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 py-10">
        <div className="mx-auto max-w-4xl text-sm text-slate-500">
          <LoadingScreen />
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 py-10">
        <div className="mx-auto max-w-3xl">
          <section className="mb-8">
            <p className="mb-2 text-sm font-medium text-[#b4232c]">
              Donor account
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Create Donor Profile
            </h1>

            <p className="mt-2 text-slate-500">
              Add your blood group and location so you can be matched with
              nearby blood requests.
            </p>
          </section>

          <form
            onSubmit={createProfile}
            className="rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="space-y-6 p-6 sm:p-8">
              <div>
                <label
                  htmlFor={bloodGroupId}
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Blood group
                </label>

                <select
                  id={bloodGroupId}
                  name="bloodGroup"
                  defaultValue=""
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
                >
                  <option value="" disabled>
                    Select blood group
                  </option>

                  {bloodGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <LocationPicker
                selectedLocation={selectedLocation}
                onSelectLocation={setSelectedLocation}
              />

              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[#b4232c]"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 bg-slate-50/60 p-6">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#b4232c] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create Donor Profile"}
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 py-10">
      <div className="mx-auto max-w-4xl">
        <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm font-medium text-[#b4232c]">
              Donor account
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              My Donor Profile
            </h1>

            <p className="mt-2 text-slate-500">
              Manage your blood group, location and donor availability.
            </p>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={startEditing}
              className="w-fit rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Edit Profile
            </button>
          )}
        </section>

        {error && (
          <p
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b4232c]"
          >
            {error}
          </p>
        )}

        {successMessage && (
          <p className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMessage}
          </p>
        )}

        {editing ? (
          <form
            onSubmit={handleUpdateProfile}
            className="mb-8 rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="space-y-6 p-6 sm:p-8">
              <div>
                <label
                  htmlFor={bloodGroupId}
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Blood group
                </label>

                <select
                  id={bloodGroupId}
                  value={editBloodGroup}
                  onChange={(e) => setEditBloodGroup(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
                >
                  {bloodGroups.map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <LocationPicker
                selectedLocation={selectedLocation}
                onSelectLocation={setSelectedLocation}
              />
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/60 p-6">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#b4232c] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        ) : (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-6 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-xl font-semibold text-[#b4232c]">
                  {profile.bloodGroup}
                </div>

                <h2 className="mt-4 text-lg font-semibold text-slate-900">
                  Blood Donor
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Your donor information
                </p>
              </div>

              <span
                className={`w-fit rounded-full px-3 py-1.5 text-sm font-medium ${
                  profile.isAvailable
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {profile.isAvailable
                  ? "Available to donate"
                  : "Currently unavailable"}
              </span>
            </div>

            <div className="grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Blood Group
                </p>

                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {profile.bloodGroup}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Availability
                </p>

                <p className="mt-2 text-lg font-semibold text-slate-900">
                  {profile.isAvailable ? "Available" : "Unavailable"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  Registered Location
                </p>

                <p className="mt-2 text-sm text-slate-700">
                  {profile.locationName}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 bg-slate-50/60 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-medium text-slate-900">
                    Donation availability
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Update this whenever you are or aren't available to help.
                  </p>
                </div>

                <button
                  onClick={toggleAvailability}
                  className={`rounded-xl px-4 py-2.5 text-sm font-medium ${
                    profile.isAvailable
                      ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      : "bg-[#b4232c] text-white hover:bg-[#991b1b]"
                  }`}
                >
                  {profile.isAvailable ? "Go Unavailable" : "Become Available"}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Donation History */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Donation History
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Log past blood donations to keep your eligibility and matching
            priority accurate.
          </p>

          <form
            onSubmit={handleAddDonation}
            className="mt-5 grid gap-4 border-b border-slate-100 pb-6 sm:grid-cols-3 sm:items-end"
          >
            <div>
              <label
                htmlFor={donationDateId}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Donation date
              </label>
              <input
                id={donationDateId}
                type="date"
                max={new Date().toISOString().split("T")[0]}
                value={donationDate}
                onChange={(e) => setDonationDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div>
              <label
                htmlFor={bloodBankId}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Blood bank (optional)
              </label>
              <input
                id={bloodBankId}
                type="text"
                maxLength={120}
                value={bloodBank}
                onChange={(e) => setBloodBank(e.target.value)}
                placeholder="e.g. City Blood Bank"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
              />
            </div>

            <button
              type="submit"
              disabled={recordingDonation}
              className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {recordingDonation ? "Saving..." : "Log Donation"}
            </button>
          </form>

          {donations.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              No donation records logged yet.
            </p>
          ) : (
            <ul className="mt-5 divide-y divide-slate-100">
              {donations.map((donation) => (
                <li
                  key={donation._id}
                  className="flex items-center justify-between py-3 text-sm"
                >
                  <span className="font-medium text-slate-900">
                    {new Date(donation.donationDate).toLocaleDateString()}
                  </span>
                  <span className="text-slate-500">
                    {donation.bloodBank || "Blood bank not specified"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
};

export default DonorProfile;
