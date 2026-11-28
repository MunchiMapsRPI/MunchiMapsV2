import { useEffect, useRef, useState } from 'react';
import '../styles/MapControls.css';

function MapControls({ onMapKeyClick, onHelpClick, onShowGit }) {
  const [showMapKey, setShowMapKey] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [closingModal, setClosingModal] = useState(null);
  const closeTimerRef = useRef(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  };

  const closeModal = (modal) => {
    if ((modal === 'mapKey' && !showMapKey) || (modal === 'help' && !showHelp)) return;
    clearCloseTimer();
    setClosingModal(modal);
    closeTimerRef.current = window.setTimeout(() => {
      if (modal === 'mapKey') setShowMapKey(false);
      else setShowHelp(false);
      setClosingModal(null);
      closeTimerRef.current = null;
    }, 300);
  };

  const openModal = (modal) => {
    clearCloseTimer();
    setClosingModal(null);
    setShowMapKey(modal === 'mapKey');
    setShowHelp(modal === 'help');
  };

  useEffect(() => () => clearCloseTimer(), []);

  useEffect(() => {
    if (!showMapKey && !showHelp) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (showMapKey) closeModal('mapKey');
        if (showHelp) closeModal('help');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showMapKey, showHelp]);

  const handleBackdropClick = (event, modal) => {
    if (event.target !== event.currentTarget) return;
    closeModal(modal);
  };

  const handleMapKeyClick = () => {
    if (showMapKey && closingModal !== 'mapKey') closeModal('mapKey');
    else openModal('mapKey');
    if (onMapKeyClick) onMapKeyClick();
  };

  const handleHelpClick = () => {
    if (showHelp && closingModal !== 'help') closeModal('help');
    else openModal('help');
    if (onHelpClick) onHelpClick();
  };

  const handleGitClick = () => {
    window.open(
      "https://github.com/MunchiMapsRPI/MunchiMapsV2.git",
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="map-controls">
      <button 
        className="control-button map-key-button"
        onClick={handleMapKeyClick}
        title="Map Legend"
      >
        <img src="/icons/Map Icons/CookieFull.png" alt="Map Key" className="control-icon" />
      </button>

      <button 
        className="control-button help-button"
        onClick={handleHelpClick}
        title="How-To Use MunchiMaps"
      >
        <img src="/icons/MenuIcons/help-circle.svg" alt="Help" className="control-icon" />
      </button>

      <button
        className="control-button github-button"
        onClick={handleGitClick}
        title="View GitHub Repository"
      >
        <img src="/icons/MenuIcons/Github.png" alt="GitHub" className="control-icon" />
      </button>

      {showMapKey && (
        <div className={`modal map-key-modal${closingModal === 'mapKey' ? ' is-closing' : ''}`} onClick={(event) => handleBackdropClick(event, 'mapKey')}>
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="map-key-title">
            <h2 id="map-key-title">Map Legend</h2>
            <button className="close-button" onClick={() => closeModal('mapKey')}>×</button>
            <div className="legend-items">
              <div className="legend-item">
                <img src="/icons/Map Icons/Drink.png" alt="Drink Vending Machines" className="legend-marker marker-vending" />
                <span>Drink Vending Machine(s)</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/Food.png" alt="Food Vending Machines" className="legend-marker marker-vending" />
                <span>Food Vending Machine(s)</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/Food&Drink.png" alt="Food and Drink Vending Machines" className="legend-marker marker-vending" />
                <span>Food and Drink Vending Machine(s)</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/Food&DrinkWarning.png" alt="Problem with vending machine" className="legend-marker marker-warning" />
                <span>Problem with Vending Machine(s)</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/Food&DrinkClosed.png" alt="Building Closed" className="legend-marker marker-warning" />
                <span>Building Closed</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/SelfLocation.png" alt="User Location" className="legend-marker marker-user" />
                <span>Your Location</span>
              </div>
              <div className="legend-item">
                <img src="/icons/MenuIcons/search.svg" alt="Search Icon" className="legend-marker" />
                <span>Search</span>
              </div>
              <div className="legend-item">
                <img src="/icons/MenuIcons/crosshair.svg" alt="Recenter Icon" className="legend-marker" />
                <span>Recenter Map</span>
              </div>
              <div className="legend-item">
                <img src="/icons/Map Icons/CookieFull.png" alt="Legend Icon" className="legend-marker" />
                <span>Map Legend</span>
              </div>
              <div className="legend-item">
                <img src="/icons/MenuIcons/help-circle.svg" alt="Help Icon" className="legend-marker" />
                <span>How to Use MunchiMaps</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHelp && (
        <div className={`modal help-modal${closingModal === 'help' ? ' is-closing' : ''}`} onClick={(event) => handleBackdropClick(event, 'help')}>
          <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="help-title">
            <h2 id="help-title">How to Use MunchiMaps</h2>
            <button className="close-button" onClick={() => closeModal('help')}>×</button>
            <div className="help-content">
              <h3>Getting Started</h3>
              <ul>
                <li><strong>Search:</strong> Click the search button to search for vending machines</li>
                <li><strong>Recenter:</strong> Click the crosshair button to center the map on your location</li>
                <li><strong>Proximity:</strong> Click the blue dot to find the three nearest open vending machines to your location</li>
              </ul>
              <h3>Navigation (PC)</h3>
              <ul>
                <li><strong>Pan:</strong> Click and drag the map to move around</li>
                <li><strong>Zoom:</strong> Scroll to zoom in or out</li>
                <li><strong>Click Markers:</strong> Click on vending machine markers to view details</li>
              </ul>
              <h3>Navigation (Mobile)</h3>
              <ul>
                <li><strong>Pan:</strong> Drag the map with your finger to move around</li>
                <li><strong>Zoom:</strong> Pinch to zoom in or out</li>
                <li><strong>Click Markers:</strong> Tap on vending machine markers to view details</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MapControls;
