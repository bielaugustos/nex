import React from 'react';
import { GlassGamesIcon } from '../components/BottomNav.jsx';

export default function Games() {
  const hasGame = false;

  if (!hasGame) {
    return (
      <div className="games-page games-placeholder">
        <button type="button" className="games-placeholder-button" aria-label="gems">
          <GlassGamesIcon />
        </button>
        <p>em breve</p>
        <small>gems · defold</small>
      </div>
    );
  }

  return (
    <div className="games-page">
      <iframe
        src="/games/gemstrike/index.html"
        title="nexgem"
        className="games-iframe"
        allow="autoplay"
      />
    </div>
  );
}