import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import styled, { createGlobalStyle } from 'styled-components';
import Layout from './components/Layout/Layout';
import AuthScreen from './components/Auth/AuthScreen';
import SaveManager from './components/Auth/SaveManager';
import MainMenu from './components/Screens/MainMenu';
import ClubSelect from './components/Screens/ClubSelect';
import Dashboard from './components/Screens/Dashboard';
import Squad from './components/Screens/Squad';
import Tactics from './components/Screens/Tactics';
import Transfers from './components/Screens/Transfers';
import Competition from './components/Screens/Competition';
import CupCompetitions from './components/Screens/CupCompetitions';
import Fixtures from './components/Screens/Fixtures';
import Training from './components/Screens/Training';
import SeasonManagement from './components/Screens/SeasonManagement';
import EuropeanCompetitions from './components/Screens/EuropeanCompetitions';
import Finance from './components/Screens/Finance';
import Media from './components/Screens/Media';
import SetPieceDesigner from './components/Screens/SetPieceDesigner';
import Match2DView from './components/Screens/Match2DView';
import { MatchDay } from './components/Screens/OtherScreens';
import { useAuthStore } from './store/authStore';
import { useGameStore } from './store/gameStore';

const GlobalStyle = createGlobalStyle`
  :root {
    --fm-primary: #3b82f6;
    --fm-primary-dark: #2563eb;
    --fm-secondary: #10b981;
    --fm-accent: #f59e0b;
    --fm-danger: #ef4444;
    --fm-bg-primary: #0f172a;
    --fm-bg-secondary: #1e293b;
    --fm-bg-tertiary: #334155;
    --fm-text-primary: #f1f5f9;
    --fm-text-secondary: #94a3b8;
    --fm-text-muted: #64748b;
    --fm-border: #475569;
    --fm-success: #22c55e;
    --fm-warning: #eab308;
    
    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;
    --radius-xl: 16px;
    
    --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
    --shadow-md: 0 4px 6px rgba(0, 0, 0, 0.4);
    --shadow-lg: 0 10px 15px rgba(0, 0, 0, 0.5);
    --shadow-glow: 0 0 20px rgba(59, 130, 246, 0.3);
  }
  
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: var(--fm-bg-primary);
    color: var(--fm-text-primary);
    line-height: 1.5;
  }
  
  button {
    font-family: inherit;
  }
  
  a {
    color: inherit;
    text-decoration: none;
  }
`;

const AppContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
`;

const App: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const { currentSaveId, createSave, loadSave, currentClub } = useGameStore();
  const [appState, setAppState] = useState<'auth' | 'saves' | 'club-select' | 'game'>('auth');
  const [isInitializing, setIsInitializing] = useState(true);
  
  useEffect(() => {
    checkAuth().then(() => setIsInitializing(false));
  }, []);
  
  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        setAppState('auth');
      } else if (!currentSaveId) {
        setAppState('saves');
      } else if (!currentClub) {
        setAppState('club-select');
      } else {
        setAppState('game');
      }
    }
  }, [isAuthenticated, authLoading, currentSaveId, currentClub]);
  
  const handleAuthSuccess = () => {
    setAppState('saves');
  };
  
  const handleNewGame = () => {
    setAppState('club-select');
  };
  
  const handleLoadSave = async (saveId: string) => {
    const success = await loadSave(saveId);
    if (success) {
      setAppState('game');
      navigate('/dashboard');
    }
  };
  
  const handleClubSelected = async (club: any) => {
    const saveId = await createSave('Career Save', club);
    if (saveId) {
      setAppState('game');
      navigate('/dashboard');
    }
  };
  
  if (isInitializing || authLoading) {
    return (
      <AppContainer>
        <GlobalStyle />
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '100vh',
          color: 'var(--fm-text-secondary)'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ 
              width: 40, 
              height: 40, 
              border: '3px solid rgba(59, 130, 246, 0.3)',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }} />
            <p>Loading...</p>
          </div>
        </div>
      </AppContainer>
    );
  }
  
  // Auth screen
  if (appState === 'auth') {
    return (
      <AppContainer>
        <GlobalStyle />
        <AuthScreen onAuthSuccess={handleAuthSuccess} />
      </AppContainer>
    );
  }
  
  // Save manager
  if (appState === 'saves') {
    return (
      <AppContainer>
        <GlobalStyle />
        <SaveManager 
          onLoadSave={handleLoadSave} 
          onNewGame={handleNewGame} 
        />
      </AppContainer>
    );
  }
  
  // Club selection
  if (appState === 'club-select') {
    return (
      <AppContainer>
        <GlobalStyle />
        <ClubSelect />
      </AppContainer>
    );
  }
  
  // Main game
  return (
    <AppContainer>
      <GlobalStyle />
      <Routes>
        <Route path="/" element={<MainMenu />} />
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/squad" element={<Squad />} />
          <Route path="/tactics" element={<Tactics />} />
          <Route path="/fixtures" element={<Fixtures />} />
          <Route path="/training" element={<Training />} />
          <Route path="/transfers" element={<Transfers />} />
          <Route path="/cups" element={<CupCompetitions />} />
          <Route path="/season" element={<SeasonManagement />} />
          <Route path="/european" element={<EuropeanCompetitions />} />
          <Route path="/finance" element={<Finance />} />
          <Route path="/media" element={<Media />} />
          <Route path="/setpieces" element={<SetPieceDesigner />} />
          <Route path="/match-2d" element={<Match2DView />} />
          <Route path="/match/:matchId" element={<MatchDay />} />
          <Route path="/match/play" element={<MatchDay />} />
          <Route path="/competition/:compId" element={<Competition />} />
        </Route>
      </Routes>
    </AppContainer>
  );
};

export default App;
