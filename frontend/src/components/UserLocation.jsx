import { useEffect, useMemo} from 'react';
import { Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  formatDistance,
  getNearestOpenMachines,
} from '../scripts.jsx';
import '../styles/UserLocation.css';

// Create a custom blue dot marker
const blueDotIcon = L.icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDMyIDMyIj48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxMiIgZmlsbD0iIzAwN0FGRiIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIi8+PC9zdmc+',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16]
});

function UserLocation({ mapRef }) {
  const getUserLocation = (callback) => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          callback([latitude, longitude]);
        },
        (error) => {
          console.error('Error getting location:', error);
          callback(null);
        }
      );
    } else {
      console.error('Geolocation is not supported');
      callback(null);
    }
  };

  const watchUserLocation = (callback) => {
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          callback([latitude, longitude]);
        },
        (error) => {
          console.error('Error watching location:', error);
        }
      );
    }
  };

  useEffect(() => {
    watchUserLocation((location) => {
    });
  }, []);

  return null;
}

// Export the marker component for use in Map
export function UserLocationMarker({ userLocation, machines, mapRef, markerRefs, userMarkerRef }) {
  const nearest = useMemo(
    () => getNearestOpenMachines(userLocation, machines, 3),
    [userLocation, machines]
  );
  const handleSelect = (m) => {
    const map = mapRef.current;
    if (!map) return;

    map.once('moveend', () => {
      markerRefs.current[m.id]?.openPopup();
    });
    map.flyTo(m.position, 18);
  };

  if (!userLocation) return null;

  return (
    <Marker ref={userMarkerRef} position={userLocation} icon={blueDotIcon}>
      <Popup className="user-location-popup" autoPan={false}>
        <div>
          <p><strong>Nearest Open Vending Machines</strong></p>
            {nearest.length === 0 ? (
            <p>No open vending machines found nearby.</p>
          ) : (
            <ol className="nearest-machines-list">
              {nearest.map((m, i) => (
                <li key={m.id ?? i} className="machine-item" onClick={() => handleSelect(m)}>
                  {m.name || "Vending Machine"} ({formatDistance(m.distance)})
                </li>
              ))}
            </ol>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

export default UserLocation;