import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { listenFeatureToggles, listenAds } from '../firebase/firestore';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [featureToggles, setFeatureToggles] = useState({
    loginEnabled: true,
    transferEnabled: true,
    baucuaEnabled: true
  });
  const [ads, setAds] = useState({ homeImageUrl: '', lobbyImageUrl: '' });

  useEffect(() => {
    const unsubToggles = listenFeatureToggles(setFeatureToggles);
    const unsubAds = listenAds(setAds);
    return () => { unsubToggles(); unsubAds(); };
  }, []);

  return (
    <AppContext.Provider value={{ currentUser, setCurrentUser, featureToggles, ads }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
