import { useState, useEffect, useRef } from 'react';
import '../styles/BottomBar.css';
import { getBuildingMatches } from '../scripts.jsx';

function BottomBar({
  onSearchClick,
  onRecenter,
  onRecenterClick,
  onRecenterDoubleClick,
  onBuildingSelect,
  buildings = [],
}) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchAreaRef = useRef(null);
  const lastRecenterTapRef = useRef(0);
  const buildingMatches = getBuildingMatches(buildings, searchQuery);

  useEffect(() => {
    if (isSearchOpen) return undefined;

    const handleGlobalKeyDown = (event) => {
      if (
        event.key !== 'Enter' ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName))
      ) {
        return;
      }

      event.preventDefault();
      onSearchClick?.();
      setIsSearchOpen(true);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isSearchOpen, onSearchClick]);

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
    onSearchClick?.();

    if (!searchQuery.trim() || buildingMatches.length === 0) {
      setIsSearchOpen(false);
      setSearchQuery('');
      return;
    }

    handleSelectBuilding(buildingMatches[0]);
  };

  const handleRecenterClick = () => {
    onRecenterClick?.();
    const now = Date.now();
    if (now - lastRecenterTapRef.current < 350) {
      lastRecenterTapRef.current = 0;
      onRecenterDoubleClick?.();
      return;
    }
    lastRecenterTapRef.current = now;
    onRecenter?.();
  };

  return (
    <div className="bottom-bar" ref={searchAreaRef}>
      <button 
        className="bar-button search-button"
        onClick={() => {
          onSearchClick?.();
          setIsSearchOpen(!isSearchOpen);
        }}
        title="Search buildings"
      >
        <img src="/icons/MenuIcons/search.svg" alt="Search" className="button-icon" />
      </button>

      {isSearchOpen && (
        <input
          type="text"
          className="search-input"
          placeholder="Search buildings..."
          enterKeyHint="search"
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
        onClick={handleRecenterClick}
        title="Recenter to your location (double-click for nearest open machines)"
      >
        <img src="/icons/MenuIcons/crosshair.svg" alt="Recenter" className="button-icon" />
      </button>
    </div>
  );
}

export default BottomBar;