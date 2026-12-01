import { GoogleMap, Marker, useJsApiLoader } from "@react-google-maps/api";

const defaultCenter = {
  lat: 10.9617,
  lng: 79.3881,
};

const mapStyle = {
  width: "100%",
  height: "280px",
  borderRadius: "12px",
};

// The Google script is only loaded when a real key exists (see MapPicker).
function MapPicker({ apiKey, value, onChange }) {
  const { isLoaded, loadError } = useJsApiLoader({ googleMapsApiKey: apiKey });

  function handleMapClick(event) {
    if (!event.latLng) return;

    onChange({
      latitude: event.latLng.lat(),
      longitude: event.latLng.lng(),
    });
  }

  if (loadError) {
    return (
      <p className="map-message">
        Google Maps could not load. Check your API key and Maps settings.
      </p>
    );
  }

  if (!isLoaded) {
    return <p className="map-message">Loading Google Maps...</p>;
  }

  const markerPosition = value
    ? { lat: value.latitude, lng: value.longitude }
    : null;

  return (
    <div>
      <p className="field-hint">
        Click the map to choose where the item was lost or found.
      </p>

      <GoogleMap
        mapContainerStyle={mapStyle}
        center={markerPosition || defaultCenter}
        zoom={markerPosition ? 15 : 11}
        onClick={handleMapClick}
        options={{
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: false,
        }}
      >
        {markerPosition && <Marker position={markerPosition} />}
      </GoogleMap>

      {markerPosition && (
        <p className="coordinates">
          Selected coordinates: {markerPosition.lat.toFixed(5)},{" "}
          {markerPosition.lng.toFixed(5)}
        </p>
      )}
    </div>
  );
}

export default function LocationPicker({ value, onChange }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  const configured = apiKey && apiKey !== "YOUR_GOOGLE_MAPS_BROWSER_KEY";

  if (!configured) {
    return (
      <p className="map-message">
        The map is optional. Add a Google Maps browser key to the .env file to
        pick a spot on the map, or use the location button above.
      </p>
    );
  }

  return <MapPicker apiKey={apiKey} value={value} onChange={onChange} />;
}
