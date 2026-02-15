import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { Player } from '../../types';
import { api } from '../../api/client';

const Container = styled.div`
  padding: 24px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 16px;
  
  h1 {
    font-size: 28px;
    font-weight: 700;
    color: white;
  }
`;

const Tabs = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  background: rgba(15, 23, 42, 0.5);
  padding: 4px;
  border-radius: 12px;
  width: fit-content;
`;

const Tab = styled.button<{ active: boolean }>`
  padding: 10px 20px;
  border-radius: 8px;
  border: none;
  background: ${props => props.active ? '#3b82f6' : 'transparent'};
  color: white;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.1)'};
  }
`;

const LineupPanel = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 20px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
`;

const LineupHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  
  h3 {
    font-size: 16px;
    font-weight: 600;
    color: white;
  }
  
  .count {
    font-size: 14px;
    color: var(--fm-text-muted);
  }
`;

const SelectedPlayers = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 40px;
  padding: 12px;
  background: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
`;

const SelectedPlayer = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(59, 130, 246, 0.2);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 20px;
  font-size: 13px;
  color: white;
  
  button {
    background: none;
    border: none;
    color: #ef4444;
    cursor: pointer;
    font-size: 14px;
    padding: 0;
    margin-left: 4px;
    
    &:hover {
      color: #f87171;
    }
  }
`;

const EmptySlot = styled.div`
  padding: 6px 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px dashed var(--fm-border);
  border-radius: 20px;
  font-size: 13px;
  color: var(--fm-text-muted);
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 12px;
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  background: ${props => {
    switch (props.variant) {
      case 'primary': return 'linear-gradient(135deg, #10b981, #059669)';
      case 'danger': return 'rgba(239, 68, 68, 0.2)';
      default: return 'rgba(255,255,255,0.1)';
    }
  }};
  color: ${props => props.variant === 'danger' ? '#ef4444' : 'white'};
  border: ${props => props.variant === 'danger' ? '1px solid rgba(239, 68, 68, 0.3)' : 'none'};
`;

const Filters = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
`;

const FilterButton = styled.button<{ active: boolean }>`
  padding: 10px 20px;
  border-radius: 8px;
  border: 1px solid ${props => props.active ? '#3b82f6' : 'var(--fm-border)'};
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.2)' : 'transparent'};
  color: ${props => props.active ? '#3b82f6' : 'var(--fm-text-secondary)'};
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
    color: #3b82f6;
  }
`;

const SquadGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
`;

const PlayerCard = styled.div<{ 
  status: string; 
  isSelected: boolean; 
  isInjured: boolean;
  isInLineup: boolean;
}>`
  background: ${props => {
    if (props.isInLineup) return 'rgba(16, 185, 129, 0.15)';
    if (props.isInjured) return 'rgba(239, 68, 68, 0.1)';
    return 'rgba(30, 41, 59, 0.6)';
  }};
  border-radius: 16px;
  padding: 20px;
  border: 2px solid ${props => {
    if (props.isInLineup) return '#10b981';
    if (props.isSelected) return '#3b82f6';
    if (props.isInjured) return '#ef4444';
    return 'var(--fm-border)';
  }};
  transition: all 0.2s;
  cursor: ${props => props.isInjured ? 'not-allowed' : 'pointer'};
  opacity: ${props => props.isInjured ? 0.7 : 1};
  
  &:hover {
    border-color: ${props => {
      if (props.isInjured) return '#ef4444';
      if (props.isInLineup) return '#10b981';
      return '#3b82f6';
    }};
    transform: ${props => props.isInjured ? 'none' : 'translateY(-2px)'};
  }
`;

const PlayerHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
`;

const PlayerAvatar = styled.div<{ isInjured: boolean }>`
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: ${props => props.isInjured 
    ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
    : 'linear-gradient(135deg, #3b82f6, #8b5cf6)'};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  color: white;
  position: relative;
`;

const InjuryBadge = styled.div`
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 20px;
  height: 20px;
  background: #ef4444;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
`;

const PlayerInfo = styled.div`
  flex: 1;
  
  .name {
    font-size: 16px;
    font-weight: 700;
    color: white;
    margin-bottom: 4px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .details {
    font-size: 13px;
    color: var(--fm-text-muted);
  }
`;

const PositionBadge = styled.span`
  display: inline-block;
  padding: 4px 10px;
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
`;

const StatsRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-top: 16px;
`;

const Stat = styled.div`
  text-align: center;
  
  .value {
    font-size: 18px;
    font-weight: 700;
    color: white;
    margin-bottom: 4px;
  }
  
  .label {
    font-size: 11px;
    color: var(--fm-text-muted);
  }
`;

const ConditionBar = styled.div`
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  margin-top: 12px;
  overflow: hidden;
  
  .fill {
    height: 100%;
    border-radius: 3px;
    transition: width 0.3s;
  }
`;

const StatusBadge = styled.span<{ status: string }>`
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  margin-left: 8px;
  
  ${props => props.status === 'key' && `
    background: rgba(251, 191, 36, 0.2);
    color: #fbbf24;
  `}
  
  ${props => props.status === 'first_team' && `
    background: rgba(16, 185, 129, 0.2);
    color: #10b981;
  `}
  
  ${props => props.status === 'rotation' && `
    background: rgba(59, 130, 246, 0.2);
    color: #3b82f6;
  `}
  
  ${props => props.status === 'backup' && `
    background: rgba(107, 114, 128, 0.2);
    color: #9ca3af;
  `}
`;

const InjuryInfo = styled.div`
  margin-top: 12px;
  padding: 8px 12px;
  background: rgba(239, 68, 68, 0.15);
  border-radius: 8px;
  border-left: 3px solid #ef4444;
  
  .type {
    font-size: 12px;
    font-weight: 600;
    color: #ef4444;
  }
  
  .duration {
    font-size: 11px;
    color: var(--fm-text-muted);
    margin-top: 2px;
  }
`;

const InLineupBadge = styled.div`
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  background: rgba(16, 185, 129, 0.2);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  color: #10b981;
`;

const Squad: React.FC = () => {
  const { 
    currentClub, 
    selectedLineup, 
    selectPlayerForLineup, 
    removePlayerFromLineup,
    clearLineup,
    injuredPlayers,
    loadInjuries,
    healPlayer,
  } = useGameStore();
  
  const [filter, setFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'squad' | 'lineup' | 'injuries'>('squad');
  const [localInjuredPlayers, setLocalInjuredPlayers] = useState<Player[]>([]);
  
  useEffect(() => {
    loadInjuries();
  }, []);
  
  useEffect(() => {
    setLocalInjuredPlayers(injuredPlayers);
  }, [injuredPlayers]);
  
  if (!currentClub) return <div style={{ color: 'white', padding: 24 }}>No club selected</div>;
  
  const filteredPlayers = currentClub.squad.filter(player => {
    if (filter === 'all') return true;
    if (filter === 'gk') return player.position === 'GK';
    if (filter === 'def') return ['DR', 'DL', 'DC', 'WBR', 'WBL'].includes(player.position);
    if (filter === 'mid') return ['DM', 'MC', 'MR', 'ML', 'AMC', 'AMR', 'AML'].includes(player.position);
    if (filter === 'att') return ['STC', 'STR', 'STL'].includes(player.position);
    if (filter === 'available') return !player.isInjured;
    return true;
  });
  
  const getConditionColor = (condition: number) => {
    if (condition >= 80) return '#10b981';
    if (condition >= 60) return '#f59e0b';
    return '#ef4444';
  };
  
  const getAverageAttribute = (player: Player) => {
    const tech = Object.values(player.attributes.technical);
    const ment = Object.values(player.attributes.mental);
    const phys = Object.values(player.attributes.physical);
    const all = [...tech, ...ment, ...phys];
    return Math.round(all.reduce((a, b) => a + b, 0) / all.length);
  };
  
  const handlePlayerClick = (player: Player) => {
    if (player.isInjured) return;
    
    if (selectedLineup.includes(player.id)) {
      removePlayerFromLineup(player.id);
    } else {
      selectPlayerForLineup(player.id);
    }
  };
  
  const selectedPlayers = currentClub.squad.filter(p => selectedLineup.includes(p.id));
  
  const handleHeal = async (playerId: string) => {
    await healPlayer(playerId);
  };
  
  return (
    <Container>
      <Header>
        <h1>Squad Management</h1>
        <div style={{ color: 'var(--fm-text-muted)' }}>
          {currentClub.squad.length} players • {localInjuredPlayers.length} injured
        </div>
      </Header>
      
      <Tabs>
        <Tab active={activeTab === 'squad'} onClick={() => setActiveTab('squad')}>
          👥 Squad
        </Tab>
        <Tab active={activeTab === 'lineup'} onClick={() => setActiveTab('lineup')}>
          ⚽ Lineup ({selectedLineup.length}/11)
        </Tab>
        <Tab active={activeTab === 'injuries'} onClick={() => setActiveTab('injuries')}>
          🏥 Injuries ({localInjuredPlayers.length})
        </Tab>
      </Tabs>
      
      {activeTab === 'lineup' && (
        <LineupPanel>
          <LineupHeader>
            <h3>Selected Starting 11</h3>
            <span className="count">{selectedLineup.length}/11 players</span>
          </LineupHeader>
          
          <SelectedPlayers>
            {selectedLineup.length === 0 && (
              <EmptySlot>Click players to add to lineup</EmptySlot>
            )}
            {selectedPlayers.map(player => (
              <SelectedPlayer key={player.id}>
                {player.firstName} {player.lastName}
                <button onClick={() => removePlayerFromLineup(player.id)}>×</button>
              </SelectedPlayer>
            ))}
            {Array.from({ length: Math.max(0, 11 - selectedLineup.length) }).map((_, i) => (
              <EmptySlot key={i}>Empty</EmptySlot>
            ))}
          </SelectedPlayers>
          
          <ActionButtons>
            <ActionButton variant="secondary" onClick={clearLineup}>
              Clear All
            </ActionButton>
            <ActionButton 
              variant="primary" 
              disabled={selectedLineup.length !== 11}
              onClick={() => alert('Lineup saved! Ready for next match.')}
            >
              {selectedLineup.length === 11 ? '✓ Save Lineup' : `Select ${11 - selectedLineup.length} more`}
            </ActionButton>
          </ActionButtons>
        </LineupPanel>
      )}
      
      {activeTab === 'squad' && (
        <>
          <Filters>
            <FilterButton active={filter === 'all'} onClick={() => setFilter('all')}>
              All Players
            </FilterButton>
            <FilterButton active={filter === 'gk'} onClick={() => setFilter('gk')}>
              Goalkeepers
            </FilterButton>
            <FilterButton active={filter === 'def'} onClick={() => setFilter('def')}>
              Defenders
            </FilterButton>
            <FilterButton active={filter === 'mid'} onClick={() => setFilter('mid')}>
              Midfielders
            </FilterButton>
            <FilterButton active={filter === 'att'} onClick={() => setFilter('att')}>
              Attackers
            </FilterButton>
            <FilterButton active={filter === 'available'} onClick={() => setFilter('available')}>
              Available Only
            </FilterButton>
          </Filters>
          
          <SquadGrid>
            {filteredPlayers.map(player => {
              const isInLineup = selectedLineup.includes(player.id);
              const isInjured = player.isInjured || false;
              
              return (
                <PlayerCard 
                  key={player.id} 
                  status={player.condition < 50 ? 'injured' : 'fit'}
                  isSelected={false}
                  isInjured={isInjured}
                  isInLineup={isInLineup}
                  onClick={() => handlePlayerClick(player)}
                  style={{ position: 'relative' }}
                >
                  {isInLineup && <InLineupBadge>STARTING 11</InLineupBadge>}
                  
                  <PlayerHeader>
                    <PlayerAvatar isInjured={isInjured}>
                      {player.firstName.charAt(0)}{player.lastName.charAt(0)}
                      {isInjured && <InjuryBadge>⚠</InjuryBadge>}
                    </PlayerAvatar>
                    <PlayerInfo>
                      <div className="name">
                        {player.firstName} {player.lastName}
                        <StatusBadge status={player.contract.squadStatus}>
                          {player.contract.squadStatus.replace('_', ' ')}
                        </StatusBadge>
                      </div>
                      <div className="details">
                        <PositionBadge>{player.position}</PositionBadge>
                        {' • '}
                        Age {player.age}
                        {' • '}
                        {player.nationality}
                      </div>
                    </PlayerInfo>
                  </PlayerHeader>
                  
                  <StatsRow>
                    <Stat>
                      <div className="value" style={{ color: getAverageAttribute(player) >= 15 ? '#10b981' : 'white' }}>
                        {getAverageAttribute(player)}
                      </div>
                      <div className="label">Avg Rating</div>
                    </Stat>
                    <Stat>
                      <div className="value">{player.stats.goals}</div>
                      <div className="label">Goals</div>
                    </Stat>
                    <Stat>
                      <div className="value">{player.stats.appearances}</div>
                      <div className="label">Apps</div>
                    </Stat>
                  </StatsRow>
                  
                  <div style={{ marginTop: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--fm-text-muted)', marginBottom: 4 }}>
                      <span>Condition</span>
                      <span>{player.condition}%</span>
                    </div>
                    <ConditionBar>
                      <div 
                        className="fill" 
                        style={{ 
                          width: `${player.condition}%`, 
                          background: getConditionColor(player.condition)
                        }}
                      />
                    </ConditionBar>
                  </div>
                  
                  {isInjured && player.injuryType && (
                    <InjuryInfo>
                      <div className="type">🚑 {player.injuryType}</div>
                      <div className="duration">{player.injuryDuration} days remaining</div>
                    </InjuryInfo>
                  )}
                </PlayerCard>
              );
            })}
          </SquadGrid>
        </>
      )}
      
      {activeTab === 'injuries' && (
        <>
          {localInjuredPlayers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--fm-text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>💪</div>
              <h3 style={{ color: 'white', marginBottom: 8 }}>No Injuries</h3>
              <p>Your squad is fully fit!</p>
            </div>
          ) : (
            <SquadGrid>
              {localInjuredPlayers.map(player => (
                <PlayerCard 
                  key={player.id} 
                  status="injured"
                  isSelected={false}
                  isInjured={true}
                  isInLineup={false}
                >
                  <PlayerHeader>
                    <PlayerAvatar isInjured={true}>
                      {player.firstName.charAt(0)}{player.lastName.charAt(0)}
                      <InjuryBadge>⚠</InjuryBadge>
                    </PlayerAvatar>
                    <PlayerInfo>
                      <div className="name">
                        {player.firstName} {player.lastName}
                      </div>
                      <div className="details">
                        <PositionBadge>{player.position}</PositionBadge>
                        {' • '}
                        Age {player.age}
                      </div>
                    </PlayerInfo>
                  </PlayerHeader>
                  
                  <InjuryInfo style={{ marginTop: 16 }}>
                    <div className="type">🚑 {player.injuryType || 'Unknown Injury'}</div>
                    <div className="duration">
                      {player.injuryDuration} days until recovery
                    </div>
                  </InjuryInfo>
                  
                  <ActionButton 
                    variant="primary" 
                    style={{ marginTop: 12 }}
                    onClick={() => handleHeal(player.id)}
                  >
                    💉 Use Medical Staff
                  </ActionButton>
                </PlayerCard>
              ))}
            </SquadGrid>
          )}
        </>
      )}
    </Container>
  );
};

export default Squad;
