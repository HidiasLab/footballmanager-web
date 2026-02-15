import React, { useState, useEffect } from 'react';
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

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 24px;
  
  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
  }
`;

const Panel = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  
  h2 {
    font-size: 18px;
    font-weight: 600;
    color: white;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

const SettingRow = styled.div`
  margin-bottom: 24px;
  
  label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: var(--fm-text-secondary);
    margin-bottom: 10px;
  }
`;

const OptionButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const OptionButton = styled.button<{ active: boolean }>`
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid ${props => props.active ? '#3b82f6' : 'var(--fm-border)'};
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.2)' : 'transparent'};
  color: ${props => props.active ? '#3b82f6' : 'var(--fm-text-secondary)'};
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
    color: #3b82f6;
  }
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  width: 100%;
  padding: 14px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
  
  background: ${props => props.variant === 'primary' 
    ? 'linear-gradient(135deg, #10b981, #059669)' 
    : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const PlayerList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PlayerCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  
  .info {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    
    .avatar {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 16px;
      font-weight: 700;
      color: white;
    }
    
    .details {
      h4 {
        font-size: 15px;
        font-weight: 600;
        color: white;
        margin-bottom: 4px;
      }
      
      .meta {
        font-size: 13px;
        color: var(--fm-text-muted);
      }
    }
  }
`;

const Select = styled.select`
  padding: 8px 12px;
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 6px;
  color: white;
  font-size: 13px;
  cursor: pointer;
  min-width: 150px;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 24px;
`;

const StatCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 10px;
  padding: 16px;
  text-align: center;
  
  .value {
    font-size: 24px;
    font-weight: 800;
    color: white;
    margin-bottom: 4px;
  }
  
  .label {
    font-size: 12px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
`;

const ProgressBar = styled.div`
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 8px;
  
  .fill {
    height: 100%;
    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
    border-radius: 4px;
    transition: width 0.3s;
  }
`;

const RecentChanges = styled.div`
  margin-top: 24px;
  
  h3 {
    font-size: 16px;
    font-weight: 600;
    color: white;
    margin-bottom: 16px;
  }
`;

const ChangeItem = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
  margin-bottom: 8px;
  
  .player {
    flex: 1;
    font-weight: 500;
    color: white;
  }
  
  .change {
    font-size: 13px;
    color: #10b981;
    
    &.negative {
      color: #ef4444;
    }
  }
`;

interface Player {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  position: string;
  condition: number;
  individualTraining?: string;
}

const trainingFocuses = [
  { id: 'general', label: 'General', icon: '⚽' },
  { id: 'technical', label: 'Technical', icon: '🎯' },
  { id: 'physical', label: 'Physical', icon: '💪' },
  { id: 'mental', label: 'Mental', icon: '🧠' },
  { id: 'goalkeeping', label: 'Goalkeeping', icon: '🧤' },
  { id: 'rest', label: 'Rest/Recovery', icon: '💤' },
];

const intensityOptions = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'very_high', label: 'Very High' },
];

const Training: React.FC = () => {
  const { currentSaveId, currentClub } = useGameStore();
  const [training, setTraining] = useState({
    intensity: 'medium',
    focus: 'general',
    youthDevelopment: false,
  });
  const [players, setPlayers] = useState<Player[]>([]);
  const [individualTraining, setIndividualTraining] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentChanges, setRecentChanges] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  
  useEffect(() => {
    if (currentSaveId) {
      loadTraining();
      loadPlayers();
      loadReport();
    }
  }, [currentSaveId]);
  
  const loadTraining = async () => {
    if (!currentSaveId) return;
    const response = await api.getTraining(currentSaveId);
    if (response.data?.training) {
      setTraining(response.data.training);
    }
  };
  
  const loadPlayers = async () => {
    if (!currentSaveId || !currentClub) return;
    // Get players from current club
    const response = await api.getClubs(currentSaveId);
    if (response.data?.clubs) {
      const myClub = response.data.clubs.find((c: any) => c.id === currentClub.id);
      if (myClub?.players) {
        setPlayers(myClub.players);
      }
    }
  };
  
  const loadReport = async () => {
    if (!currentSaveId) return;
    const response = await api.getDevelopmentReport(currentSaveId);
    if (response.data?.report) {
      setReport(response.data.report);
    }
  };
  
  const updateTraining = async (updates: Partial<typeof training>) => {
    if (!currentSaveId) return;
    
    const newTraining = { ...training, ...updates };
    setTraining(newTraining);
    
    await api.updateTraining(currentSaveId, newTraining);
  };
  
  const setPlayerTraining = async (playerId: string, focus: string) => {
    if (!currentSaveId) return;
    
    setIndividualTraining(prev => ({ ...prev, [playerId]: focus }));
    await api.setIndividualTraining(currentSaveId, playerId, focus);
  };
  
  const processTraining = async () => {
    if (!currentSaveId) return;
    
    setIsProcessing(true);
    const response = await api.processTraining(currentSaveId);
    
    if (response.data?.results) {
      setRecentChanges(response.data.results);
    }
    
    // Also process development (aging)
    await api.processDevelopment(currentSaveId);
    
    // Reload players and report
    await loadPlayers();
    await loadReport();
    
    setIsProcessing(false);
  };
  
  const averageCondition = players.length > 0
    ? Math.round(players.reduce((sum, p) => sum + p.condition, 0) / players.length)
    : 0;
  
  return (
    <Container>
      <Header>
        <h1>Training & Development</h1>
        <p>Manage team training schedule and individual player development</p>
      </Header>
      
      <StatsGrid>
        <StatCard>
          <div className="value">{players.length}</div>
          <div className="label">Players</div>
        </StatCard>
        <StatCard>
          <div className="value">{averageCondition}%</div>
          <div className="label">Avg Condition</div>
        </StatCard>
        <StatCard>
          <div className="value">{report?.youngProspects || 0}</div>
          <div className="label">Young Prospects</div>
        </StatCard>
      </StatsGrid>
      
      <Grid>
        <Panel>
          <h2>⚙️ Team Training</h2>
          
          <SettingRow>
            <label>Training Intensity</label>
            <OptionButtons>
              {intensityOptions.map(opt => (
                <OptionButton
                  key={opt.id}
                  active={training.intensity === opt.id}
                  onClick={() => updateTraining({ intensity: opt.id })}
                >
                  {opt.label}
                </OptionButton>
              ))}
            </OptionButtons>
          </SettingRow>
          
          <SettingRow>
            <label>Training Focus</label>
            <OptionButtons>
              {trainingFocuses.map(focus => (
                <OptionButton
                  key={focus.id}
                  active={training.focus === focus.id}
                  onClick={() => updateTraining({ focus: focus.id })}
                >
                  {focus.icon} {focus.label}
                </OptionButton>
              ))}
            </OptionButtons>
          </SettingRow>
          
          <ActionButton variant="primary" onClick={processTraining} disabled={isProcessing}>
            {isProcessing ? 'Processing...' : '🏃 Process Weekly Training'}
          </ActionButton>
        </Panel>
        
        <Panel>
          <h2>👤 Individual Training</h2>
          
          <PlayerList>
            {players.slice(0, 8).map(player => (
              <PlayerCard key={player.id}>
                <div className="info">
                  <div className="avatar">
                    {player.firstName[0]}{player.lastName[0]}
                  </div>
                  <div className="details">
                    <h4>{player.firstName} {player.lastName}</h4>
                    <div className="meta">
                      {player.position} • Age {player.age} • Condition: {player.condition}%
                    </div>
                    <ProgressBar>
                      <div className="fill" style={{ width: `${player.condition}%` }} />
                    </ProgressBar>
                  </div>
                </div>
                
                <Select
                  value={individualTraining[player.id] || 'general'}
                  onChange={(e) => setPlayerTraining(player.id, e.target.value)}
                >
                  {trainingFocuses.map(focus => (
                    <option key={focus.id} value={focus.id}>
                      {focus.icon} {focus.label}
                    </option>
                  ))}
                </Select>
              </PlayerCard>
            ))}
          </PlayerList>
        </Panel>
      </Grid>
      
      {recentChanges.length > 0 && (
        <RecentChanges>
          <h3>📈 Recent Training Results</h3>
          {recentChanges.map((change, idx) => (
            <ChangeItem key={idx}>
              <span className="player">{change.playerName}</span>
              <span className="change">
                {change.conditionChange > 0 ? '+' : ''}{change.conditionChange}% condition
                {change.improvements?.length > 0 && ` • +${change.improvements.join(', ')}`}
              </span>
            </ChangeItem>
          ))}
        </RecentChanges>
      )}
    </Container>
  );
};

export default Training;
