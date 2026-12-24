import React, { createContext, useContext, useState } from 'react';

const LocationContext = createContext();

export const AVAILABLE_TOWNS = ['Guledgudda', 'Bagalkot', 'Vijayapura', 'Hubli-Dharwad', 'All'];

export function LocationProvider({ children }) {
  const [town, setTownState] = useState(() => localStorage.getItem('sl_town') || 'All');

  const setTown = (nextTown) => {
    setTownState(nextTown);
    localStorage.setItem('sl_town', nextTown);
  };

  return (
    <LocationContext.Provider value={{ town, setTown, availableTowns: AVAILABLE_TOWNS }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationTown() {
  return useContext(LocationContext);
}
