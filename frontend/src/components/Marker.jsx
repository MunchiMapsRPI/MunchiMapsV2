import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "./Marker.css";

const POPUP_ANCHOR = [0, -50];

// Create custom markers
const drinkIcon = L.icon({
  iconUrl: "/icons/Map Icons/Drink.png",
  iconSize: [50, 50],
  iconAnchor: [25, 50],
  popupAnchor: POPUP_ANCHOR,
});

const foodIcon = L.icon({
  iconUrl: "/icons/Map Icons/Food.png",
  iconSize: [50, 50],
  iconAnchor: [25, 50],
  popupAnchor: POPUP_ANCHOR,
});

const foodAndDrinkIcon = L.icon({
  iconUrl: "/icons/Map Icons/Food&Drink.png",
  iconSize: [80, 50],
  iconAnchor: [40, 50],
  popupAnchor: POPUP_ANCHOR,
});


// Function for populating with images and the slider
function VendingMachineSlider({ machines, onImageLoad, mapUrl, directions, disabledDirections, name }) {
  const [index, setIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [showDirectionsModal, setShowDirectionsModal] = useState(false);

  // Runs everytime index changes
  useEffect(() => {
    setImageFailed(false);
  }, [index]);

  // If there is no array, empty, or doesnt exist
  if (!Array.isArray(machines) || machines.length === 0) {
    return <p>Vending machine info not available</p>;
  }

  const machine = machines[index]; // Machine that is selected
  const count = machines.length; // Total number of machines

  const Arrow = ({ direction }) => (
    <svg
      className="machine-arrow"
      viewBox="0 0 10 10"
      aria-hidden="true"
    >
      <polygon
        points={direction === "left" ? "8,0 8,10 1,5" : "2,0 2,10 9,5"}
        fill="currentColor"
      />
    </svg>
  );

  return (
    <div className="vending-machine-slider">
      {machine.image && !imageFailed ? ( // Shows the image
        <img
          className="machine-image"
          src={machine.image}
          alt={machine.category}
          onLoad={onImageLoad}
          onError={() => {
            setImageFailed(true);
            onImageLoad?.();
          }}
        />
      ) : (
        <p>Image not available</p> // If image failed
      )}
      <div className="machine-actions">
        <button
          className="machine-control-button"
          onClick={() => setShowDirectionsModal(true)}
          aria-label="Get directions"
        >
          <strong>Internal Directions</strong>
        </button>
        <button
          className="machine-control-button"
          onClick={() => {
            window.open("https://forms.gle/zfTDXKoTV737R7KR7", "_blank", "noopener,noreferrer");
          }}
          aria-label="Report an issue"
        >
          <img
            className="machine-report-icon"
            src="/icons/MenuIcons/alert-triangle-grey.svg"
            alt="Report Issue"
          />
          <strong>Report an Issue</strong>
        </button>
      </div>
      {count > 1 && ( // For more than one image
        <div className="machine-navigation">
          <button
            className="machine-control-button"
            onClick={() => setIndex((index - 1 + count) % count)}
            aria-label="Previous image"
          >
            <Arrow direction="left" />
          </button>
          <button
            className="machine-control-button"
            onClick={() => setIndex((index + 1) % count)}
            aria-label="Next image"
          >
            <Arrow direction="right" />
          </button>
        </div>
      )}

      {showDirectionsModal &&
        createPortal(
          <div
            className="directions-modal-overlay"
            onClick={(event) => {
              event.stopPropagation();
              setShowDirectionsModal(false);
            }}
          >
            <div
              className="directions-modal-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  setShowDirectionsModal(false);
                }}
                aria-label="Close directions"
                className="directions-modal-close"
              >
                ×
              </button>

              <h2 className="directions-modal-title">{name || "Directions"}</h2>

              {mapUrl ? (
                <img
                  className="directions-modal-map"
                  src={mapUrl}
                  alt={`${name || "Building"} map`}
                />
              ) : (
                <p>No map image available for this location.</p>
              )}

              <div className="directions-modal-section">
                <strong>Directions:</strong>
                <p>{directions || "No directions available."}</p>
              </div>

              <div className="directions-modal-section">
                <strong>Disabled directions:</strong>
                <p>{disabledDirections || "No disabled-access directions available."}</p>
              </div>
            </div>
          </div>,
          document.body
        )
      }
    </div>
  );
}

const drinkClosedIcon = L.icon({
  iconUrl: "/icons/Map Icons/DrinkClosed.png",
  iconSize: [50, 50],
  iconAnchor: [25, 50],
  popupAnchor: POPUP_ANCHOR,
});

const foodClosedIcon = L.icon({
  iconUrl: "/icons/Map Icons/FoodClosed.png",
  iconSize: [50, 50],
  iconAnchor: [25, 50],
  popupAnchor: POPUP_ANCHOR,
});

const foodAndDrinkClosedIcon = L.icon({
  iconUrl: "/icons/Map Icons/Food&DrinkClosed.png",
  iconSize: [80, 50],
  iconAnchor: [40, 50],
  popupAnchor: POPUP_ANCHOR,
});

function toMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function isBuildingOpen(openingTimes, now = new Date()) {
  // If the array for opening times doesn't exist in DB, just say building is open for now
  if (!openingTimes) return true;

  const dayIndex = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayRanges = [openingTimes[dayIndex], openingTimes[dayIndex + 7]];

  return todayRanges.some((range) => {
    if (!range?.[0] || !range?.[1]) return false;
    const openMinutes = toMinutes(range[0]);
    const closeMinutes = toMinutes(range[1]);
    if (!Number.isFinite(openMinutes) || !Number.isFinite(closeMinutes)) return false;
    return closeMinutes <= openMinutes
      ? currentMinutes >= openMinutes || currentMinutes < closeMinutes
      : currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  });
}

export function VendingMachineMarker({
  id,
  machineTypes,
  position,
  name,
  machines,
  openingTimes,
  markerRefs,
  mapUrl,
  directions,
  disabledDirections,
}) {
  const popupRef = useRef(null);
  const markerLayerRef = useRef(null);
  const popupOverlayRef = useRef(null);
  const centeredPopupRef = useRef(false);
  const map = useMap();
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState(null);
  const [popupImageLoaded, setPopupImageLoaded] = useState(false);
  const latitude = position?.[0];
  const longitude = position?.[1];
  const hasPopupImage = Boolean(machines?.[0]?.image);

  useEffect(() => {
    const updatePopupPosition = () => {
      if (latitude == null || longitude == null) return;
      const point = map.latLngToContainerPoint([latitude, longitude]);
      setPopupPosition({ x: point.x, y: point.y });
    };
    const handlePopupOpen = ({ popup }) => {
      if (popup !== popupRef.current) return;
      updatePopupPosition();
      centeredPopupRef.current = false;
      setPopupImageLoaded(!hasPopupImage);
      setPopupOpen(true);
    };
    const handlePopupClose = ({ popup }) => {
      if (popup === popupRef.current) setPopupOpen(false);
    };

    map.on("popupopen", handlePopupOpen);
    map.on("popupclose", handlePopupClose);
    return () => {
      map.off("popupopen", handlePopupOpen);
      map.off("popupclose", handlePopupClose);
    };
  }, [map, latitude, longitude, hasPopupImage]);

  useEffect(() => {
    if (!popupOpen) return undefined;

    const updatePopupPosition = () => {
      if (latitude == null || longitude == null) return;
      const point = map.latLngToContainerPoint([latitude, longitude]);
      setPopupPosition({ x: point.x, y: point.y });
    };

    map.on("move zoom resize", updatePopupPosition);
    updatePopupPosition();
    return () => map.off("move zoom resize", updatePopupPosition);
  }, [map, popupOpen, latitude, longitude]);

  useLayoutEffect(() => {
    if (!popupOverlayRef.current || !popupPosition) return;
    popupOverlayRef.current.style.setProperty("--popup-x", `${popupPosition.x}px`);
    popupOverlayRef.current.style.setProperty("--popup-y", `${popupPosition.y}px`);
  }, [popupPosition]);

  useLayoutEffect(() => {
    if (!popupOpen || !popupImageLoaded || !popupPosition || !popupOverlayRef.current || centeredPopupRef.current) {
      return;
    }

    const popupBounds = popupOverlayRef.current.getBoundingClientRect();
    const mapBounds = map.getContainer().getBoundingClientRect();
    const offsetX = mapBounds.left + mapBounds.width / 2 - (popupBounds.left + popupBounds.width / 2);
    const offsetY = mapBounds.top + mapBounds.height / 2 - (popupBounds.top + popupBounds.height / 2);

    centeredPopupRef.current = true;
    if (Math.abs(offsetX) > 1 || Math.abs(offsetY) > 1) {
      map.panBy([-offsetX, -offsetY], { animate: true, duration: 0.35 });
    }
  }, [map, popupOpen, popupImageLoaded, popupPosition]);

  if (!position) return null;

  const open = isBuildingOpen(openingTimes);
  const icon =
    machineTypes === "drink"
      ? open
        ? drinkIcon
        : drinkClosedIcon
      : machineTypes === "food"
        ? open
          ? foodIcon
          : foodClosedIcon
        : machineTypes === "food&drink"
          ? open
            ? foodAndDrinkIcon
            : foodAndDrinkClosedIcon
          : null;

  return (
    <>
      <Marker
        position={position}
        icon={icon}
        ref={(el) => {
          markerLayerRef.current = el;
          if (!markerRefs || id == null) return;
          if (el) markerRefs.current[id] = el;
          else delete markerRefs.current[id];
        }}
      >
        <Popup
          ref={popupRef}
          className="native-marker-popup"
          closeButton={false}
          autoPan={false}
        >
          <span />
        </Popup>
      </Marker>
      {popupOpen && popupPosition
        ? createPortal(
            <div
              ref={popupOverlayRef}
              className="leaflet-popup vending-machine-floating-popup"
            >
              <button
                className="marker-popup-close"
                type="button"
                aria-label="Close popup"
                onClick={() => markerLayerRef.current?.closePopup()}
              >
                ×
              </button>
              <div className="leaflet-popup-content-wrapper">
                <div className="leaflet-popup-content marker-popup-content">
                  <h3>
                    {name ||
                      (machineTypes === "drink"
                        ? "Drink Vending Machine"
                        : machineTypes === "food"
                          ? "Food Vending Machine"
                          : "Food & Drink Vending Machine")}
                  </h3>
                  <VendingMachineSlider
                    machines={machines}
                    onImageLoad={() => {
                      popupRef.current?.update();
                      setPopupImageLoaded(true);
                    }}
                    mapUrl={mapUrl}
                    directions={directions}
                    disabledDirections={disabledDirections}
                    name={name}
                  />
                </div>
              </div>
              <div className="leaflet-popup-tip-container">
                <div className="leaflet-popup-tip" />
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

export default VendingMachineMarker;
