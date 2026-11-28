import { useId, useState } from "react";
import { api } from "../services/api";

const LocationPicker = ({ selectedLocation, onSelectLocation }) => {
  const inputId = useId();
  const [query, setQuery] = useState(selectedLocation?.label || "");
  const [results, setResults] = useState([]);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const searchLocation = async () => {
    if (query.trim().length < 2) {
      setError("Please enter at least 2 characters to search.");
      return;
    }

    setError("");
    setSearching(true);
    setSearched(false);

    try {
      const data = await api("/location/search", {
        method: "POST",
        body: JSON.stringify({ location: query.trim() }),
      });

      setResults(data.results || []);
      setSearched(true);
    } catch (err) {
      setError(err.message || "Location search failed");
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setError("");
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const data = await api("/location/reverse", {
            method: "POST",
            body: JSON.stringify({
              latitude: coords.latitude,
              longitude: coords.longitude,
            }),
          });

          const locationName = data.locationName;

          setQuery(locationName);
          onSelectLocation({
            latitude: coords.latitude,
            longitude: coords.longitude,
            label: locationName,
          });
          setResults([]);
          setSearched(false);
        } catch (err) {
          setError(err.message || "Could not determine your address.");
        } finally {
          setLocating(false);
        }
      },
      (geoError) => {
        setError(geoError.message || "Unable to access your current location.");
        setLocating(false);
      },
    );
  };

  const handleSelectResult = (result) => {
    onSelectLocation({
      latitude: result.lat,
      longitude: result.lon,
      label: result.formatted,
    });
    setQuery(result.formatted);
    setResults([]);
    setSearched(false);
    setError("");
  };

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        Location
      </label>

      <div className="flex gap-2">
        <input
          id={inputId}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            onSelectLocation(null);
            setSearched(false);
            setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              searchLocation();
            }
          }}
          placeholder="Search city, area or address"
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#b4232c] focus:ring-2 focus:ring-red-100"
        />

        <button
          type="button"
          onClick={searchLocation}
          disabled={searching}
          className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {searching ? "Searching..." : "Search"}
        </button>
      </div>

      <button
        type="button"
        onClick={useCurrentLocation}
        disabled={locating}
        className="mt-3 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {locating ? "Finding your location..." : "📍 Use my current location"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-[#b4232c]"
        >
          {error}
        </p>
      )}

      {results.length > 0 && (
        <div
          role="listbox"
          aria-label="Location suggestions"
          className="mt-3 overflow-hidden rounded-xl border border-slate-200"
        >
          {results.map((result, index) => (
            <button
              key={`${result.lat}-${result.lon}-${index}`}
              type="button"
              onClick={() => handleSelectResult(result)}
              className="block w-full border-b border-slate-100 px-4 py-3 text-left last:border-0 hover:bg-slate-50"
            >
              <p className="text-sm font-medium text-slate-900">
                {result.formatted}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {result.city || result.state || result.country}
              </p>
            </button>
          ))}
        </div>
      )}

      {searched && results.length === 0 && !error && (
        <p className="mt-3 text-sm text-slate-500">
          No matching locations found. Try a nearby city or landmark.
        </p>
      )}

      {selectedLocation && (
        <div className="mt-3 rounded-xl bg-emerald-50 p-4">
          <p className="text-sm font-medium text-emerald-700">
            ✓ Location selected
          </p>

          <p className="mt-1 text-sm text-slate-600">{selectedLocation.label}</p>
        </div>
      )}
    </div>
  );
};

export default LocationPicker;
