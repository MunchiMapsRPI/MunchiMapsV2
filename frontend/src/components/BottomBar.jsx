import { useState, useEffect, useRef } from 'react';
import '../styles/BottomBar.css';
import { getBuildingMatches } from '../scripts.jsx';

function BottomBar({
  onRecenter,
  onBuildingSelect,
  buildings = [],
}) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchAreaRef = useRef(null);
  const buildingMatches = getBuildingMatches(buildings, searchQuery);

  useEffect(() => {
    if (!isSearchOpen) return undefined;

    const handleClickOutside = (event) => {
      if (searchAreaRef.current && !searchAreaRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isSearchOpen]);

  const handleSelectBuilding = (building) => {
    setIsSearchOpen(false);
    onBuildingSelect(building);
    setSearchQuery('');
  };

  const handleSearchKeyDown = (event) => {
    if (event.key !== 'Enter') return;

    event.preventDefault();

    if (!searchQuery.trim() || buildingMatches.length === 0) {
      setIsSearchOpen(false);
      setSearchQuery('');
      return;
    }

    handleSelectBuilding(buildingMatches[0]);
  };

  return (
    <div className="bottom-bar" ref={searchAreaRef}>
      <button 
        className="bar-button search-button"
        onClick={() => setIsSearchOpen(!isSearchOpen)}
        title="Search buildings"
      >
        <img src="/icons/MenuIcons/search.svg" alt="Search" className="button-icon" />
      </button>

      {isSearchOpen && (
        <input
          type="text"
          className="search-input"
          placeholder="Search buildings..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={handleSearchKeyDown}
          autoFocus
        />
      )}

      {isSearchOpen && buildingMatches.length > 0 && (
        <div className="building-results" role="listbox" aria-label="Building search results">
          {buildingMatches.map((building) => (
            <button
              className="building-result"
              key={building}
              type="button"
              role="option"
              onClick={() => handleSelectBuilding(building)}
            >
              {building}
            </button>
          ))}
        </div>
      )}

      <button 
        className="bar-button recenter-button"
        onClick={onRecenter}
        title="Recenter to your location"
      >
        <img src="/icons/MenuIcons/crosshair.svg" alt="Recenter" className="button-icon" />
      </button>
    </div>
  );
}

export default BottomBar;