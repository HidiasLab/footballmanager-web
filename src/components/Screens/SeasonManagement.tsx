import React, { useState } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { api } from '../../api/client';

const Container = styled.div`
  padding: 24px;
`;

const Header = styled.div`
  margin-bottom: 24px;
  
  h1 {
    font-size: 28px;
    font-weight: 700;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
  }
`;

const Card = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
`;

const CardTitle = styled.h2`
  font-size: 20px;
  font-weight: 700;
  color: white;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  padding: 14px 28px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s;
  
  background: ${props => {
    switch (props.variant) {
      case 'primary': return 'linear-gradient(135deg, #10b981, #059669)';
      case 'danger': return 'linear-gradient(135deg, #ef4444, #dc2626)';
      default: return 'linear-gradient(135deg, #3b82f6, #2563eb)';
    }
  }};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const Warning = styled.div`
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 24px;
  
  .title {
    font-weight: 600;
    color: #f59e0b;
    margin-bottom: 8px;
  }
  
  .text {
    color: var(--fm-text-secondary);
    font-size: 14px;
  }
`;

const PlayerList = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
`;

const PlayerCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Avatar = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: white;
`;

const PlayerInfo = styled.div`
  flex: 1;
  
  .name {
    font-weight: 600;
    color: white;
    margin-bottom: 4px;
  }
  
  .meta {
    font-size: 13px;
    color: var(--fm-text-muted);
  }
`;

const ContractBadge = styled.span`
  padding: 4px 10px;
  background: ${props => props.status === 'expiring' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)'};
  color: ${props => props.status === 'expiring' ? '#f59e0b' : '#10b981'};
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
`;

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background: #1e293b;
  border-radius: 16px;
  padding: 32px;
  max-width: 500px;
  width: 90%;
  border: 1px solid var(--fm-border);
`;

const ProgressBar = styled.div`
  height: 8px;
  background: rgba(255,255,255,0.1);
  border-radius: 4px;
  overflow: hidden;
  margin: 16px 0;
  
  .fill {
    height: 100%;
    background: linear-gradient(90deg, #10b981, #059669);
    border-radius: 4px;
    transition: width 0.3s;
  }
`;

const SeasonManagement: React.FC = () => {
  const { currentSaveId, currentClub, season, currentDate } = useGameStore();
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [expiringContracts, setExpiringContracts] = useState<any[]>([]);
  
  const handleCheckContracts = async () => {
    if (!currentSaveId) return;
    
    // Get players with expiring contracts
    const response = await api.getContractDemands(currentSaveId, 'all');
    // This is a simplified check - in real implementation you'd have a dedicated endpoint
  };
  
  const handleAdvanceSeason = async () => {
    if (!currentSaveId) return;
    
    setIsAdvancing(true);
    setProgress(0);
    
    // Simulate progress
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 90) {
          clearInterval(interval);
          return 90;
        }
        return p + 10;
      });
    }, 200);
    
    const nextSeasonStart = new Date(currentDate);
    nextSeasonStart.setMonth(6); // July
    nextSeasonStart.setDate(1);
    
    const response = await api.advanceSeason(currentSaveId, nextSeasonStart.toISOString());
    
    clearInterval(interval);
    setProgress(100);
    
    if (response.data) {
      setTimeout(() => {
        alert(`Season advanced to ${response.data?.newSeason}!\n${response.data?.expiringContracts} players have expiring contracts.`);
        setIsAdvancing(false);
        setShowConfirm(false);
        window.location.reload();
      }, 500);
    }
  };
  
  const handleYouthIntake = async () => {
    if (!currentSaveId || !currentClub) return;
    
    const response = await api.youthIntake(currentSaveId, currentClub.id);
    
    if (response.data) {
      alert(`Youth intake complete! ${response.data.prospects.length} new prospects have joined your academy.`);
    }
  };
  
  return (
    <Container>
      <Header>
        <h1>📅 Season Management</h1>
        <p>Current Season: {season}</p>
      </Header>
      
      <Card>
        <CardTitle>🔄 Advance to Next Season</CardTitle>
        <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
          When you advance to the next season:
        </p>
        <ul style={{ color: 'var(--fm-text-secondary)', marginBottom: 24, marginLeft: 20 }}>
          <li>Player contracts will age (some may expire)</li>
          <li>Player statistics reset for the new season</li>
          <li>Transfer budgets may be renewed</li>
          <li>Calendar and fixtures will be cleared</li>
        </ul>
        
        <ActionButton onClick={() => setShowConfirm(true)}>
          Advance Season
        </ActionButton>
      </Card>
      
      <Card>
        <CardTitle>👶 Youth Intake</CardTitle>
        <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
          Generate new youth prospects for your academy. The quality depends on your youth academy rating.
        </p>
        
        <ActionButton variant="secondary" onClick={handleYouthIntake}>
          Run Youth Intake
        </ActionButton>
      </Card>
      
      {showConfirm && (
        <Modal onClick={() => setShowConfirm(false)}>
          <ModalContent onClick={e => e.stopPropagation()}>
            <h3 style={{ color: 'white', marginBottom: 16 }}>Advance to Next Season?</h3>
            <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 24 }}>
              This will advance the game from {season} to the next season. 
              This action cannot be undone.
            </p>
            
            {isAdvancing ? (
              <>
                <p style={{ color: 'var(--fm-text-muted)' }}>Processing season advance...</p>
                <ProgressBar>
                  <div className="fill" style={{ width: `${progress}%` }} />
                </ProgressBar>
              </>
            ) : (
              <div style={{ display: 'flex', gap: 12 }}>
                <ActionButton variant="secondary" onClick={() => setShowConfirm(false)}>
                  Cancel
                </ActionButton>
                <ActionButton onClick={handleAdvanceSeason}>
                  Confirm Advance
                </ActionButton>
              </div>
            )}
          </ModalContent>
        </Modal>
      )}
    </Container>
  );
};

export default SeasonManagement;
