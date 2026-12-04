import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import './styles/Map.css'
import "leaflet/dist/leaflet.css";

import { MapContainer, TileLayer, useMap } from "react-leaflet";
import BottomBar from './components/BottomBar'
import MapControls from './components/MapControls'
import { UserLocationMarker } from './components/UserLocation'
import VendingMachineMarker from './components/Marker';

const API_BASE_URL = '/api';
const DEFAULT_MAP_CENTER = [42.729014, -73.676728];
const DEFAULT_MAP_ZOOM = 17;

const getUserLocationZoom = (map) => {
  const width = map?.getSize().x ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
  const targetZoom = width <= 480 ? 17 : width <= 768 ? 17.5 : 18;
  return map ? Math.min(targetZoom, map.getMaxZoom()) : targetZoom;
};

const KONAMI_CODE = [
  'ArrowUp', 'ArrowUp',
  'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight',
  'ArrowLeft', 'ArrowRight',
  'b', 'a',
];

const RAINBOW_STORAGE_KEY = 'munchimaps-rainbow-mode';
const getSavedRainbowMode = () =>
  typeof window !== 'undefined' && window.localStorage.getItem(RAINBOW_STORAGE_KEY) === 'true';

function TilePixelSnapper() {
  const map = useMap();

  useEffect(() => {
    const pane = map.getPane('mapPane');
    if (!pane) return undefined;

    let frame = 0;
    let moving = false;
    let dprQuery;

    const snap = () => {
      frame = 0;
      if (moving) return;
      const devicePixelRatio = window.devicePixelRatio || 1;
      const containers = [...pane.querySelectorAll('.leaflet-tile-container')];
      const activeContainer = containers.find((container) =>
        container.style.transform.endsWith('scale(1)')
      ) ?? containers[containers.length - 1];
      const tile = activeContainer?.querySelector('.leaflet-tile');

      if (Number.isInteger(devicePixelRatio) || !tile) {
        pane.style.translate = '';
        return;
      }

      const [previousX = 0, previousY = 0] = pane.style.translate
        .split(' ')
        .map((value) => Number.parseFloat(value) || 0);
      const { left, top } = tile.getBoundingClientRect();
      const snapOffset = (value) =>
        (Math.round(value * devicePixelRatio) - value * devicePixelRatio) / devicePixelRatio;

      pane.style.translate = `${snapOffset(left - previousX)}px ${snapOffset(top - previousY)}px`;
    };

    const scheduleSnap = () => {
      if (!frame) frame = requestAnimationFrame(snap);
    };

    const handleMoveStart = () => {
      moving = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    const handleMoveEnd = () => {
      moving = false;
      scheduleSnap();
    };

    const watchDevicePixelRatio = () => {
      dprQuery?.removeEventListener('change', handleDevicePixelRatioChange);
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener('change', handleDevicePixelRatioChange);
    };

    const handleDevicePixelRatioChange = () => {
      watchDevicePixelRatio();
      scheduleSnap();
    };

    watchDevicePixelRatio();
    map.on('movestart zoomstart', handleMoveStart);
    map.on('moveend zoomend viewreset resize', handleMoveEnd);
    map.on('layeradd', scheduleSnap);
    scheduleSnap();

    return () => {
      map.off('movestart zoomstart', handleMoveStart);
      map.off('moveend zoomend viewreset resize', handleMoveEnd);
      map.off('layeradd', scheduleSnap);
      dprQuery?.removeEventListener('change', handleDevicePixelRatioChange);
      if (frame) cancelAnimationFrame(frame);
      pane.style.translate = '';
    };
  }, [map]);

  return null;
}

function useCookieRainExit(cookieRefs, active, onComplete) {
  const activeRef = useRef(active);
  const onCompleteRef = useRef(onComplete);
  const finishedRef = useRef(new Set());
  activeRef.current = active;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!active) return;
    finishedRef.current.clear();
    cookieRefs.current.forEach((cookie) => cookie?.style.removeProperty('visibility'));
  }, [active, cookieRefs]);

  return (event) => {
    if (activeRef.current || finishedRef.current.has(event.currentTarget)) return;
    event.currentTarget.style.visibility = 'hidden';
    finishedRef.current.add(event.currentTarget);
    if (finishedRef.current.size === cookieRefs.current.length) onCompleteRef.current?.();
  };
}

function CookieRain({ active, onComplete }) {
  const cookieRefs = useRef([]);
  const onFallEnd = useCookieRainExit(cookieRefs, active, onComplete);
  return <div className="cookie-rain" aria-hidden="true">{Array.from({ length: 20 }, (_, index) => <img key={index} ref={(node) => { cookieRefs.current[index] = node; }} className="cookie-rain-item" src="/icons/Map%20Icons/CookieFull.png" alt="" onAnimationIteration={onFallEnd} style={{ '--cookie-left': `${(index * 47) % 100}%`, '--cookie-duration': `${6 + (index % 5)}s`, '--cookie-delay': `${-((index * 3) % 10)}s` }} />)}</div>;
}

function Map() {
  const [vendingMachines, setVendingMachines] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const mapRef = useRef(null);
  const logoRef = useRef(null);
  const markerRefs = useRef({}); // Store references to markers
  const userMarkerRef = useRef(null);
  const logoClickRef = useRef({ count: 0, lastClickAt: 0 });
  const [rainbow, setRainbow] = useState(getSavedRainbowMode);
  const [cookieRainVisible, setCookieRainVisible] = useState(getSavedRainbowMode);

  useEffect(() => {
    document.body.classList.toggle('rainbow-mode', rainbow);
    window.localStorage.setItem(RAINBOW_STORAGE_KEY, String(rainbow));
    return () => document.body.classList.remove('rainbow-mode');
  }, [rainbow]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/getInfo`)
      .then(res => res.json())
      .then(data => setVendingMachines(data))
      .catch(err => console.error('Failed to fetch info:', err));
  }, []);

  const markerLocations = useMemo(
    () =>
      vendingMachines
        .map((machine) => machine.location?.geolocation?.coordinates)
        .filter((coordinates) =>
          Array.isArray(coordinates) &&
          coordinates.length >= 2 &&
          Number.isFinite(coordinates[0]) &&
          Number.isFinite(coordinates[1])
        )
        .map(([latitude, longitude]) => [latitude, longitude]),
    [vendingMachines]
  );

  const fitMapToMarkers = useCallback(
    (animate = false) => {
      const map = mapRef.current;
      if (!map || markerLocations.length === 0) return false;

      const horizontalPadding = Math.min(48, Math.max(16, Math.round(map.getSize().x * 0.04)));
      map.fitBounds(markerLocations, {
        paddingTopLeft: [horizontalPadding, 80],
        paddingBottomRight: [horizontalPadding, 100],
        maxZoom: 18,
        animate,
      });
      return true;
    },
    [markerLocations]
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || markerLocations.length === 0) return undefined;

    const handleResize = () => fitMapToMarkers(false);
    handleResize();
    map.on('resize', handleResize);
    return () => map.off('resize', handleResize);
  }, [markerLocations, fitMapToMarkers]);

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
  const activateKonami = useCallback(() => {
    setRainbow((prev) => !prev);
    setCookieRainVisible(true);
  }, []);

  useEffect(() => {
    const handleLogoClick = (event) => {
      const bounds = logoRef.current?.getBoundingClientRect();
      if (
        !bounds ||
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      ) {
        logoClickRef.current = { count: 0, lastClickAt: 0 };
        return;
      }

      const now = Date.now();
      const clickCount = now - logoClickRef.current.lastClickAt <= 500
        ? logoClickRef.current.count + 1
        : 1;
      logoClickRef.current = { count: clickCount, lastClickAt: now };

      if (clickCount === 3) {
        logoClickRef.current = { count: 0, lastClickAt: 0 };
        activateKonami();
      }
    };

    const handleKeyDown = (event) => {
      if (event.repeat) return;

      console.log('Key pressed:', event.key);

      if (event.key === 'Enter') {
        const matched =
          keyBufferRef.current.length === KONAMI_CODE.length &&
          keyBufferRef.current.every((key, i) => key === KONAMI_CODE[i]);

        if (matched) {
          activateKonami();
        }

        keyBufferRef.current = [];
        return;
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keyBufferRef.current = [...keyBufferRef.current, key].slice(-KONAMI_CODE.length);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('click', handleLogoClick, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('click', handleLogoClick, true);
    };
  }, [activateKonami]);

  const handleBuildingSelect = (building) => {
    const machine = vendingMachines.find(
      (item) => item.location?.building === building,
    );
    const coordinates = machine?.location?.geolocation?.coordinates;

    if (!machine || !mapRef.current || !Array.isArray(coordinates) || coordinates.length < 2) {
      console.error(`Unable to navigate to building "${building}": coordinates are unavailable.`);
      return;
    }

    const position = [coordinates[0], coordinates[1]];
    const map = mapRef.current;
    const openPopup = () => markerRefs.current[machine._id]?.openPopup();

    map.once('moveend', openPopup);
    map.flyTo(position, 18);

    if (map.getZoom() === 18 && map.getCenter().equals(position)) {
      map.off('moveend', openPopup);
      openPopup();
    }
  };

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;

    if (userLocation) {
      const targetZoom = getUserLocationZoom(map);
      map.flyTo(userLocation, targetZoom);
      console.log('Recentering to:', userLocation, 'at zoom:', targetZoom);
    } else if (!fitMapToMarkers(true)) {
      map.flyTo(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
      console.log('User location not available, recentering to default:', DEFAULT_MAP_CENTER);
    }
  };

  const handleRecenterDoubleClick = () => {
    const map = mapRef.current;
    if (!map || !userLocation) return;

    const targetZoom = getUserLocationZoom(map);
    const openUserPopup = () => userMarkerRef.current?.openPopup();

    map.once('moveend', openUserPopup);
    map.flyTo(userLocation, targetZoom);

    if (map.getZoom() === targetZoom && map.getCenter().equals(userLocation)) {
      map.off('moveend', openUserPopup);
      openUserPopup();
    }
  };

  const closeMarkerPopups = () => {
    Object.values(markerRefs.current).forEach((marker) => marker?.closePopup());
    userMarkerRef.current?.closePopup();
  };

  const handleMapKeyClick = () => {
    closeMarkerPopups();
    console.log('Map key clicked');
  };

  const handleHelpClick = () => {
    closeMarkerPopups();
    console.log('Help clicked');
  };

  const buildings = useMemo(
    () =>
      [...new Set(
        vendingMachines
          .map((machine) => machine.location?.building)
          .filter(Boolean),
      )],
    [vendingMachines]
  );

  const nearbyCandidates = useMemo(
    () =>
      vendingMachines
        .filter((m) => m.location?.geolocation?.coordinates)
        .map((m) => ({
          id: m._id,
          name: m.location.building,
          position: [
            m.location.geolocation.coordinates[0],
            m.location.geolocation.coordinates[1],
          ],
          openingTimes: m.location.opening_times,
        })),
    [vendingMachines]
  );

  return (
    <>
      <div className={'logo-title'} ref={logoRef}>
        <img src="/icons/MunchiMaps%20Logos/MunchiMapsCroppedLogo.png" alt="MunchiMaps" />
      </div>
      <div id="map-container">
        <MapContainer ref={mapRef} center={DEFAULT_MAP_CENTER} zoom={DEFAULT_MAP_ZOOM} minZoom={12} maxZoom={22} scrollWheelZoom={true} zoomControl={false} fadeAnimation={true} style={{ height: "100vh", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxNativeZoom={19}
            maxZoom={22}
            updateWhenZooming={false}
          />
          <TilePixelSnapper />
          <UserLocationMarker
            userLocation={userLocation}
            machines={nearbyCandidates}
            mapRef={mapRef}
            markerRefs={markerRefs}
            userMarkerRef={userMarkerRef}
          />
          {vendingMachines.map((machine, index) => (
            <VendingMachineMarker
              key={machine._id ?? index}
              id={machine._id}
              machineTypes={machine.contents}
              markerRefs={markerRefs}
              position={[machine.location.geolocation.coordinates[0], machine.location.geolocation.coordinates[1]]}
              name={machine.location.building}
              openingTimes={machine.location.opening_times}
              machines={machine.machines}
              mapUrl={machine.map}
              directions={machine.location?.directions}
              disabledDirections={machine.location?.disabled_directions}
            />
          ))}
        </MapContainer>
      </div>
      <BottomBar
        onSearchClick={closeMarkerPopups}
        onRecenter={handleRecenter}
        onRecenterClick={closeMarkerPopups}
        onRecenterDoubleClick={handleRecenterDoubleClick}
        onBuildingSelect={handleBuildingSelect}
        buildings={buildings}
      />
      <MapControls
        onMapKeyClick={handleMapKeyClick}
        onHelpClick={handleHelpClick}
      />
      {cookieRainVisible && (
        <CookieRain
          active={rainbow}
          onComplete={() => setCookieRainVisible(false)}
        />
      )}
    </>
  )
}

export default Map