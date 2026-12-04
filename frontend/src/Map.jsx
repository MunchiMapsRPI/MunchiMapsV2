import { useState, useEffect, useRef, useMemo } from 'react'
import './Map.css'
import "leaflet/dist/leaflet.css";

import { MapContainer, TileLayer } from "react-leaflet";
import BottomBar from './components/BottomBar'
import MapControls from './components/MapControls'
import { UserLocationMarker } from './components/UserLocation'
import VendingMachineMarker from './components/Marker';

const KONAMI_CODE = [
  'ArrowUp', 'ArrowUp',
  'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight',
  'ArrowLeft', 'ArrowRight',
  'b', 'a',
];

const MACHINE_CATEGORIES = new Set(['food', 'drink', 'food&drink']);

function normalizeMachine(machine) {
  const coordinates = machine.location?.geolocation?.coordinates;
  const category = machine.contents;

  if (
    !machine.location?.building ||
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((coordinate) => typeof coordinate === 'number') ||
    !MACHINE_CATEGORIES.has(category)
  ) {
    return null;
  }

  return {
    data: machine,
    id: machine._id,
    name: machine.location.building,
    position: coordinates,
    category,
    openingTimes: machine.location.opening_times,
  };
}


function Map() {
  const [vendingMachines, setVendingMachines] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const mapRef = useRef(null);
  const markerRefs = useRef({}); // Store references to markers
  const [rainbow, setRainbow] = useState(false);
  const [showNearby, setShowNearby] = useState(false);

  useEffect(() => {
    fetch('http://localhost:5000/') // This is your backend server address
      .then(res => res.text())
      .then(data => setApiStatus(data))
      .catch(err => setApiStatus('Connection failed: ' + err.message));
  }, []);
  const normalizedMachines = useMemo(
    () => vendingMachines.map(normalizeMachine).filter(Boolean),
    [vendingMachines],
  );
  const buildings = [...new Set(normalizedMachines.map((machine) => machine.name))];

  useEffect(() => {
    fetch('http://localhost:5000/getInfo') // This is your backend server address
      .then(res => res.json())
      .then(data => setVendingMachines(data))
      .catch(err => console.error('Failed to fetch info:', err));
  }, []);

  // Get user's location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );

      // Watch for location changes
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
        },
        (error) => {
          console.error('Error watching location:', error);
        }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  // Track keyboard input + Konami code easter egg
  const keyBufferRef = useRef([]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.repeat) return;

      console.log('Key pressed:', event.key);

      if (event.key === 'Enter') {
        const matched =
          keyBufferRef.current.length === KONAMI_CODE.length &&
          keyBufferRef.current.every((key, i) => key === KONAMI_CODE[i]);

        if (matched) {
          setRainbow((prev) => !prev); 
        }

        keyBufferRef.current = []; 
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keyBufferRef.current = [...keyBufferRef.current, key].slice(-KONAMI_CODE.length);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  const handleBuildingSelect = (building) => {
    const machine = normalizedMachines.find((item) => item.name === building);

    if (!machine || !mapRef.current) {
      console.error(`Unable to navigate to building "${building}": coordinates are unavailable.`);
      return;
    }

    const position = machine.position;
    const map = mapRef.current;
    const openPopup = () => markerRefs.current[machine.id]?.openPopup();

    map.once('moveend', openPopup);
    map.flyTo(position, 18);

    if (map.getZoom() === 18 && map.getCenter().equals(position)) {
      map.off('moveend', openPopup);
      openPopup();
    }
  };

  const handleRecenter = () => {
    if (userLocation && mapRef.current) {
      mapRef.current.flyTo(userLocation, 18);
      console.log('Recentering to:', userLocation);
    } else {
      console.log('User location not available');
    }
  };

  const handleFindNearby = () => {
    handleRecenter();
    setShowNearby(true);
  };

  const handleMapKeyClick = () => {
    console.log('Map key clicked');
  };

  const handleHelpClick = () => {
    console.log('Help clicked');
  };

  const nearbyCandidates = useMemo(
    () => normalizedMachines.map(({ id, name, position, category, openingTimes }) => ({
      id,
      name,
      position,
      category,
      openingTimes,
    })),
    [normalizedMachines],
  );

  return (
    <>
      <div className={'logo-title'}>
        <img src="https://github.com/mike-cautela/MunchiMaps/blob/main/Website/MunchiMaps%20Assets/MunchiMaps%20Logos/MunchiMapsCroppedLogo.png?raw=true" alt="MunchiMaps" />
      </div>
      <div id="map-container" className={rainbow ? 'rainbow' : ''}>
        <MapContainer ref={mapRef} center={[42.729014, -73.676728]} zoom={17} minZoom={15} maxZoom={22} scrollWheelZoom={true} zoomControl={false} style={{ height: "100vh", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxNativeZoom={19}
            maxZoom={22}
          />
          <UserLocationMarker
            userLocation={userLocation}
            machines={nearbyCandidates}
            mapRef={mapRef}
            markerRefs={markerRefs}
            showNearby={showNearby}
            onNearbyOpened={() => setShowNearby(false)}
          />
          {normalizedMachines.map((machine, index) => (
            <VendingMachineMarker
              key={machine.id ?? index}
              id={machine.id}
              machineTypes={machine.category}
              markerRefs={markerRefs}
              position={machine.position}
              name={machine.name}
              openingTimes={machine.openingTimes}
              machines={machine.data.machines}
            />
          ))}
        </MapContainer>
      </div>
      <BottomBar 
        onRecenter={handleRecenter}
        onFindNearby={handleFindNearby}
        onBuildingSelect={handleBuildingSelect}
        buildings={buildings}
      />
      <MapControls 
        onMapKeyClick={handleMapKeyClick}
        onHelpClick={handleHelpClick}
      />
    </>
  )
}

export default Map
