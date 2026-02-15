import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useAuthStore } from '../../store/authStore';
import { useGameStore } from '../../store/gameStore';
import { api } from '../../api/client';

const Container = styled.div`
  min-height: 100vh;
  padding: 40px;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
  
  h1 {
    font-size: 32px;
    font-weight: 800;
    color: white;
  }
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  
  .username {
    color: var(--fm-text-secondary);
    font-size: 14px;
  }
  
  button {
    padding: 8px 16px;
    background: rgba(239, 68, 68, 0.2);
    border: 1px solid rgba(239, 68, 68, 0.3);
    border-radius: 8px;
    color: #f87171;
    cursor: pointer;
    font-size: 13px;
    
    &:hover {
      background: rgba(239, 68, 68, 0.3);
    }
  }
`;

const NewSaveCard = styled.div`
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2));
  border: 2px dashed rgba(59, 130, 246, 0.5);
  border-radius: 16px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 32px;
  
  &:hover {
    border-color: #3b82f6;
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(139, 92, 246, 0.3));
  }
  
  .icon {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  h3 {
    font-size: 20px;
    font-weight: 600;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
    font-size: 14px;
  }
`;

const SavesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 20px;
`;

const SaveCard = styled.div`
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 16px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
  
  &:hover {
    border-color: #3b82f6;
    transform: translateY(-2px);
  }
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 16px;
  }
  
  .save-name {
    font-size: 18px;
    font-weight: 600;
    color: white;
  }
  
  .club-name {
    font-size: 14px;
    color: var(--fm-text-secondary);
    margin-bottom: 16px;
  }
  
  .stats {
    display: flex;
    gap: 16px;
    font-size: 13px;
    color: var(--fm-text-muted);
  }
  
  .delete-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    padding: 6px 10px;
    background: rgba(239, 68, 68, 0.2);
    border: none;
    border-radius: 6px;
    color: #f87171;
    cursor: pointer;
    font-size: 12px;
    opacity: 0;
    transition: opacity 0.2s;
  }
  
  &:hover .delete-btn {
    opacity: 1;
  }
`;

const LoadingState = styled.div`
  text-align: center;
  padding: 60px;
  color: var(--fm-text-secondary);
  
  .spinner {
    width: 40px;
    height: 40px;
    border: 3px solid rgba(59, 130, 246, 0.3);
    border-top-color: #3b82f6;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto 16px;
  }
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

interface SaveManagerProps {
  onLoadSave: (saveId: string) => void;
  onNewGame: () => void;
}

const SaveManager: React.FC<SaveManagerProps> = ({ onLoadSave, onNewGame }) => {
  const [saves, setSaves] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const { user, logout } = useAuthStore();
  const { resetGame } = useGameStore();
  
  useEffect(() => {
    loadSaves();
  }, []);
  
  const loadSaves = async () => {
    setIsLoading(true);
    const response = await api.getSaves();
    if (response.data?.saves) {
      setSaves(response.data.saves);
    }
    setIsLoading(false);
  };
  
  const handleDeleteSave = async (e: React.MouseEvent, saveId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this save?')) return;
    
    const response = await api.deleteSave(saveId);
    if (!response.error) {
      setSaves(saves.filter(s => s.id !== saveId));
    }
  };
  
  const handleNewGame = () => {
    resetGame();
    onNewGame();
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };
  
  return (
    <Container>
      <Header>
        <h1>Your Saves</h1>
        <UserInfo>
          <span className="username">{user?.username}</span>
          <button onClick={logout}>Logout</button>
        </UserInfo>
      </Header>
      
      <NewSaveCard onClick={handleNewGame}>
        <div className="icon">➕</div>
        <h3>Start New Career</h3>
        <p>Begin a new journey as a football manager</p>
      </NewSaveCard>
      
      {isLoading ? (
        <LoadingState>
          <div className="spinner" />
          <p>Loading your saves...</p>
        </LoadingState>
      ) : saves.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--fm-text-muted)' }}>
          <p>No saves found. Start a new career above!</p>
        </div>
      ) : (
        <SavesGrid>
          {saves.map(save => (
            <SaveCard key={save.id} onClick={() => onLoadSave(save.id)}>
              <button 
                className="delete-btn"
                onClick={(e) => handleDeleteSave(e, save.id)}
              >
                🗑️ Delete
              </button>
              <div className="header">
                <span className="save-name">{save.name}</span>
              </div>
              <div className="club-name">{save.clubId}</div>
              <div className="stats">
                <span>📅 {formatDate(save.gameDate)}</span>
                <span>⚽ Week {save.gameWeek}</span>
              </div>
            </SaveCard>
          ))}
        </SavesGrid>
      )}
    </Container>
  );
};

export default SaveManager;
