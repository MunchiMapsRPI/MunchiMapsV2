import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { isBuildingOpen } from "../scripts.jsx";
import "../styles/Marker.css";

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
function VendingMachineSlider({ machines, imageDimensions, imageReady, onImageLoad, mapUrl, directions, disabledDirections, name }) {
  const [index, setIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [showDirectionsModal, setShowDirectionsModal] = useState(false);
  const [closingDirectionsModal, setClosingDirectionsModal] = useState(false);
  const directionsCloseTimerRef = useRef(null);
  const [directionsMapLoaded, setDirectionsMapLoaded] = useState(false);

  const closeDirectionsModal = () => {
    if (directionsCloseTimerRef.current) window.clearTimeout(directionsCloseTimerRef.current);
    setClosingDirectionsModal(true);
    directionsCloseTimerRef.current = window.setTimeout(() => {
      setShowDirectionsModal(false);
      setClosingDirectionsModal(false);
      directionsCloseTimerRef.current = null;
    }, 300);
  };

  const openDirectionsModal = () => {
    if (directionsCloseTimerRef.current) window.clearTimeout(directionsCloseTimerRef.current);
    directionsCloseTimerRef.current = null;
    setClosingDirectionsModal(false);
    setDirectionsMapLoaded(!mapUrl);
    setShowDirectionsModal(true);
  };

  // Runs everytime index changes
  useEffect(() => {
    setImageFailed(false);
  }, [index]);

  useEffect(() => () => {
    if (directionsCloseTimerRef.current) window.clearTimeout(directionsCloseTimerRef.current);
  }, []);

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
        index === 0 && !imageReady ? (
          <div className="machine-image-loading" role="status">
            <div className="loading-indicator">
              <span className="loading-ring" aria-hidden="true" />
              <img
                className="marker-popup-loading-cookie"
                src="/icons/Map%20Icons/CookieFull.png"
                alt="Loading image"
              />
            </div>
          </div>
        ) : (
          <img
            className="machine-image"
            src={machine.image}
            alt={machine.category}
            width={index === 0 ? imageDimensions?.width : undefined}
            height={index === 0 ? imageDimensions?.height : undefined}
            onLoad={onImageLoad}
            onError={() => {
              setImageFailed(true);
              onImageLoad?.();
            }}
          />
        )
      ) : (
        <p>Image not available</p> // If image failed
      )}
      <div className="machine-actions">
        <button
          className="machine-control-button"
          onClick={openDirectionsModal}
          aria-label="Get directions"
        >
          <strong>Internal Directions</strong>
        </button>
        <button
          className="machine-control-button report-issue-button"
          onClick={() => {
            window.open("https://forms.gle/zfTDXKoTV737R7KR7", "_blank", "noopener,noreferrer");
          }}
          aria-label="Report an issue"
        >
          <img
            className="machine-report-icon"
            src="/icons/MenuIcons/alert-triangle-grey.svg"
            alt=""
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
            className={`directions-modal-overlay${closingDirectionsModal ? " is-closing" : ""}`}
            onClick={(event) => {
              event.stopPropagation();
              closeDirectionsModal();
            }}
          >
            <div
              className="directions-modal-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  closeDirectionsModal();
                }}
                aria-label="Close directions"
                className="directions-modal-close"
              >
                ×
              </button>

              <h2 className="directions-modal-title">{name || "Directions"}</h2>

              {mapUrl ? (
                <>
                  {!directionsMapLoaded && (
                    <div className="directions-map-loading" role="status">
                      <div className="loading-indicator">
                        <span className="loading-ring" aria-hidden="true" />
                        <img
                          className="marker-popup-loading-cookie"
                          src="/icons/Map%20Icons/CookieFull.png"
                          alt="Loading"
                        />
                      </div>
                    </div>
                  )}
                  <img
                    className="directions-modal-map"
                    src={mapUrl}
                    alt={`${name || "Building"} map`}
                    onLoad={async (event) => {
                      const loadedImage = event.currentTarget;
                      if (loadedImage.decode) {
                        await loadedImage.decode().catch(() => undefined);
                      }
                      setDirectionsMapLoaded(true);
                    }}
                    onError={() => setDirectionsMapLoaded(true)}
                    hidden={!directionsMapLoaded}
                  />
                </>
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

function setPopupPositionFromMap(map, latitude, longitude, setPosition) {
  if (latitude == null || longitude == null) return;
  const point = map.latLngToContainerPoint([latitude, longitude]);
  setPosition({ x: point.x, y: point.y });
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
  const centeredPopupRef = useRef({ onOpen: false, imageRevision: 0 });
  const popupPanInProgressRef = useRef(false);
  const popupCloseTimerRef = useRef(null);
  const map = useMap();
  const [popupOpen, setPopupOpen] = useState(false);
  const [popupClosing, setPopupClosing] = useState(false);
  const [popupPosition, setPopupPosition] = useState(null);
  const [popupImageLoaded, setPopupImageLoaded] = useState(false);
  const [popupImageDimensions, setPopupImageDimensions] = useState(null);
  const [popupImageRevision, setPopupImageRevision] = useState(0);
  const latitude = position?.[0];
  const longitude = position?.[1];
  const firstMachineImage = machines?.[0]?.image;

  useEffect(() => {
    if (!popupOpen) return undefined;
    if (!firstMachineImage) {
      setPopupImageDimensions(null);
      setPopupImageLoaded(true);
      return undefined;
    }

    let active = true;
    const preloadedImages = [];
    setPopupImageDimensions(null);
    setPopupImageLoaded(false);

    const preloadRemainingMachines = () => {
      if (!active) return;

      if (Array.isArray(machines) && machines.length > 1) {
        machines.slice(1).forEach((m) => {
          if (!m?.image) return;
          const bgImg = new window.Image();
          bgImg.decoding = "async";
          bgImg.src = m.image;
          preloadedImages.push(bgImg);
        });
      }

      if (mapUrl) {
        const bgMap = new window.Image();
        bgMap.decoding = "async";
        bgMap.src = mapUrl;
        preloadedImages.push(bgMap);
      }
    };

    const image = new window.Image();
    let resolving = false;
    const resolveImageSize = async () => {
      if (!active || resolving) return;
      resolving = true;
      if (image.naturalWidth && image.naturalHeight && image.decode) {
        await image.decode().catch(() => undefined);
      }
      if (!active) return;
      setPopupImageDimensions(
        image.naturalWidth && image.naturalHeight
          ? { width: image.naturalWidth, height: image.naturalHeight }
          : null
      );
      setPopupImageLoaded(true);

      preloadRemainingMachines();
    };

    image.onload = resolveImageSize;
    image.onerror = resolveImageSize;
    image.src = firstMachineImage;
    if (image.complete) resolveImageSize();

    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
      preloadedImages.forEach((bgImg) => {
        bgImg.src = "";
      });
    };
  }, [popupOpen, firstMachineImage, machines, mapUrl]);

  useEffect(() => {
    const handlePopupOpen = ({ popup }) => {
      if (popup !== popupRef.current) return;
      if (popupCloseTimerRef.current) window.clearTimeout(popupCloseTimerRef.current);
      popupCloseTimerRef.current = null;
      setPopupClosing(false);
      setPopupPositionFromMap(map, latitude, longitude, setPopupPosition);
      centeredPopupRef.current = { onOpen: false, imageRevision: 0 };
      popupPanInProgressRef.current = false;
      setPopupImageDimensions(null);
      setPopupImageLoaded(!firstMachineImage);
      setPopupOpen(true);
    };
    const handlePopupClose = ({ popup }) => {
      if (popup !== popupRef.current) return;
      if (popupCloseTimerRef.current) window.clearTimeout(popupCloseTimerRef.current);
      setPopupClosing(true);
      popupCloseTimerRef.current = window.setTimeout(() => {
        setPopupOpen(false);
        setPopupClosing(false);
        popupCloseTimerRef.current = null;
      }, 300);
    };

    map.on("popupopen", handlePopupOpen);
    map.on("popupclose", handlePopupClose);
    return () => {
      map.off("popupopen", handlePopupOpen);
      map.off("popupclose", handlePopupClose);
      if (popupCloseTimerRef.current) window.clearTimeout(popupCloseTimerRef.current);
    };
  }, [map, latitude, longitude, firstMachineImage]);

  useEffect(() => {
    if (!popupOpen) return undefined;

    const handleMapChange = () =>
      setPopupPositionFromMap(map, latitude, longitude, setPopupPosition);

    map.on("move zoom resize", handleMapChange);
    handleMapChange();
    return () => map.off("move zoom resize", handleMapChange);
  }, [map, popupOpen, latitude, longitude]);

  useLayoutEffect(() => {
    if (!popupOverlayRef.current || !popupPosition) return;
    popupOverlayRef.current.style.setProperty("--popup-x", `${popupPosition.x}px`);
    popupOverlayRef.current.style.setProperty("--popup-y", `${popupPosition.y}px`);
  }, [popupPosition]);

  useLayoutEffect(() => {
    if (!popupOpen || popupClosing || !popupPosition || !popupOverlayRef.current) return;

    const shouldCenterOnOpen = !centeredPopupRef.current.onOpen;
    const hasNewImage = popupImageRevision > centeredPopupRef.current.imageRevision;
    if (!shouldCenterOnOpen && !hasNewImage) return;
    if (!shouldCenterOnOpen && popupPanInProgressRef.current) return;

    centeredPopupRef.current.onOpen = true;
    centeredPopupRef.current.imageRevision = popupImageRevision;

    const mapBounds = map.getContainer().getBoundingClientRect();
    const logoBounds = document.querySelector(".logo-title")?.getBoundingClientRect();
    const bottomBarBounds = document.querySelector(".bottom-bar")?.getBoundingClientRect();
    const usableTop = logoBounds?.bottom ?? 0;
    const usableBottom = bottomBarBounds?.top ?? window.innerHeight;
    const naturalPopupHeight = popupOverlayRef.current.offsetHeight;
    const availableHeight = Math.max(0, usableBottom - usableTop - 32);
    const popupScale = naturalPopupHeight > availableHeight
      ? availableHeight / naturalPopupHeight
      : 1;
    popupOverlayRef.current.style.setProperty("--popup-scale", popupScale.toString());

    const popupBounds = popupOverlayRef.current.getBoundingClientRect();
    const offsetX = mapBounds.left + mapBounds.width / 2 - (popupBounds.left + popupBounds.width / 2);
    const usableCenterY = usableTop + (usableBottom - usableTop) / 2;
    const offsetY = usableCenterY - (popupBounds.top + popupBounds.height / 2);
    const panX = Math.round(-offsetX);
    const panY = Math.round(-offsetY);

    if (panX !== 0 || panY !== 0) {
      popupPanInProgressRef.current = true;
      map.once("moveend", () => {
        popupPanInProgressRef.current = false;
        setPopupPositionFromMap(map, latitude, longitude, setPopupPosition);
      });
      map.panBy([panX, panY], { animate: true, duration: 0.35 });
    } else {
      popupPanInProgressRef.current = false;
    }
  }, [map, popupOpen, popupClosing, popupImageLoaded, popupImageRevision, popupPosition]);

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
              className={`leaflet-popup vending-machine-floating-popup${popupClosing ? " is-closing" : ""}`}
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
                    imageDimensions={popupImageDimensions}
                    imageReady={popupImageLoaded}
                    onImageLoad={() => {
                      popupRef.current?.update();
                      setPopupImageLoaded(true);
                      setPopupImageRevision((revision) => revision + 1);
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