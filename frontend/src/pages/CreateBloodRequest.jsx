import { useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { FiArrowLeft } from "react-icons/fi";
import LocationPicker from "../components/LocationPicker";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const urgencyLevels = ["LOW", "MEDIUM", "HIGH", "EMERGENCY"];

const CreateBloodRequest = () => {
  const navigate = useNavigate();
  const bloodGroupId = useId();
  const unitsId = useId();
  const urgencyId = useId();
  const requiredById = useId();

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!selectedLocation) {
      setError("Please search or choose a location before submitting.");
      return;
    }

    const formData = new FormData(event.target);
    const rawRequiredBy = formData.get("requiredBy");

    let requiredBy;
    if (rawRequiredBy) {
      const parsedDate = new Date(rawRequiredBy);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate <= new Date()) {
        setError("Required date must be in the future.");
        return;
      }
      requiredBy = parsedDate.toISOString();
    }

    const data = {
      bloodGroup: formData.get("bloodGroup"),
      units: Number(formData.get("units")),
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      locationName: selectedLocation.label,
      urgency: formData.get("urgency"),
      requiredBy,
    };

    setSubmitting(true);

    try {
      await api("/blood-request", {
        method: "POST",
        body: JSON.stringify(data),
      });

      navigate("/blood-requests");
    } catch (err) {
      setError(err.message || "Failed to create blood request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-73px)] bg-slate-50 px-5 pt-8 pb-10">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-600 transition hover:text-[#b4232c]"
        >
          <FiArrowLeft size={18} />
        </button>
        <section className="mb-8">
          <p className="mb-2 text-sm font-medium text-[#b4232c]">
            Blood request
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Create Blood Request
          </h1>

          <p className="mt-2 text-slate-500">
            Tell us what blood is needed and where it is required.
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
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

            <div>
              <label
                htmlFor={unitsId}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Units needed
              </label>

              <input
                id={unitsId}
                name="units"
                type="number"
                min="1"
                required
                placeholder="e.g. 2"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
              />
            </div>

            <LocationPicker
              selectedLocation={selectedLocation}
              onSelectLocation={setSelectedLocation}
            />

            <div>
              <label
                htmlFor={urgencyId}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Urgency
              </label>

              <select
                id={urgencyId}
                name="urgency"
                defaultValue="MEDIUM"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
              >
                {urgencyLevels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={requiredById}
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Required by
              </label>

              <input
                id={requiredById}
                name="requiredBy"
                type="datetime-local"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
              />
            </div>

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
              {submitting ? "Creating..." : "Create Blood Request"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
};

export default CreateBloodRequest;
