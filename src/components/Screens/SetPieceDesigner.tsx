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

const TabButtons = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  flex-wrap: wrap;
`;

const TabButton = styled.button<{ active: boolean }>`
  padding: 12px 20px;
  border-radius: 8px;
  border: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  color: white;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.2)'};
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

const StrategyCard = styled.div<{ selected?: boolean }>`
  background: ${props => props.selected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(15, 23, 42, 0.5)'};
  border: 2px solid ${props => props.selected ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
  }
  
  .name {
    font-weight: 600;
    color: white;
    margin-bottom: 4px;
  }
  
  .description {
    font-size: 14px;
    color: var(--fm-text-secondary);
    margin-bottom: 8px;
  }
  
  .effectiveness {
    display: flex;
    align-items: center;
    gap: 8px;
    
    .label {
      font-size: 12px;
      color: var(--fm-text-muted);
    }
    
    .bar {
      flex: 1;
      height: 6px;
      background: rgba(255,255,255,0.1);
      border-radius: 3px;
      overflow: hidden;
      
      .fill {
        height: 100%;
        background: linear-gradient(90deg, #10b981, #059669);
        border-radius: 3px;
      }
    }
    
    .value {
      font-size: 13px;
      color: #10b981;
      font-weight: 600;
    }
  }
`;

const PlayerCard = styled.div<{ selected?: boolean }>`
  background: ${props => props.selected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(15, 23, 42, 0.5)'};
  border: 2px solid ${props => props.selected ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  border-radius: 10px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 12px;
  
  &:hover {
    border-color: #3b82f6;
  }
  
  .avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, #3b82f6, #8b5cf6);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    color: white;
    font-size: 14px;
  }
  
  .info {
    flex: 1;
    
    .name {
      font-weight: 600;
      color: white;
      font-size: 14px;
    }
    
    .position {
      font-size: 12px;
      color: var(--fm-text-muted);
    }
  }
  
  .attribute {
    text-align: right;
    
    .value {
      font-size: 18px;
      font-weight: 700;
      color: #10b981;
    }
    
    .label {
      font-size: 10px;
      color: var(--fm-text-muted);
      text-transform: uppercase;
    }
  }
`;

const RoutineCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid rgba(255,255,255,0.1);
  margin-bottom: 12px;
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    
    .name {
      font-weight: 600;
      color: white;
    }
    
    .delete {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
      border: none;
      padding: 6px 12px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
      
      &:hover {
        background: rgba(239, 68, 68, 0.3);
      }
    }
  }
  
  .stats {
    display: flex;
    gap: 24px;
    margin-bottom: 12px;
    
    .stat {
      .label {
        font-size: 11px;
        color: var(--fm-text-muted);
        text-transform: uppercase;
      }
      .value {
        font-size: 18px;
        font-weight: 700;
        color: white;
      }
      .sub {
        font-size: 12px;
        color: var(--fm-text-secondary);
      }
    }
  }
`;

const ActionButton = styled.button`
  padding: 14px 28px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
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

const StatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
`;

const StatCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  
  .value {
    font-size: 36px;
    font-weight: 700;
    color: white;
    margin-bottom: 4px;
  }
  
  .label {
    font-size: 13px;
    color: var(--fm-text-secondary);
  }
`;

const Input = styled.input`
  width: 100%;
  padding: 12px 16px;
  border-radius: 8px;
  border: 1px solid var(--fm-border);
  background: rgba(15, 23, 42, 0.5);
  color: white;
  font-size: 15px;
  margin-bottom: 16px;
  
  &::placeholder {
    color: var(--fm-text-muted);
  }
`;

const SetPieceDesigner: React.FC = () => {
  const { currentSaveId } = useGameStore();
  const [activeTab, setActiveTab] = useState<'design' | 'routines' | 'stats'>('design');
  const [setPieceType, setSetPieceType] = useState('corner_attack');
  const [strategies, setStrategies] = useState<any[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<any>(null);
  const [players, setPlayers] = useState<any[]>([]);
  const [routines, setRoutines] = useState<Record<string, any[]>>({});
  const [recommendations, setRecommendations] = useState<any>(null);
  const [statistics, setStatistics] = useState<any>(null);
  const [routineName, setRoutineName] = useState('');
  const [selectedPlayers, setSelectedPlayers] = useState<Record<string, string>>({});
  const [simulationResult, setSimulationResult] = useState<any>(null);
  
  const setPieceTypes = [
    { id: 'corner_attack', name: 'Attacking Corners', icon: '🚩' },
    { id: 'corner_defend', name: 'Defending Corners', icon: '🛡️' },
    { id: 'free_kick_direct', name: 'Direct Free Kicks', icon: '🎯' },
    { id: 'free_kick_indirect', name: 'Indirect Free Kicks', icon: '🔄' },
    { id: 'throw_in', name: 'Throw-ins', icon: '📏' },
    { id: 'penalty', name: 'Penalties', icon: '⚽' },
  ];
  
  useEffect(() => {
    if (currentSaveId) {
      loadData();
    }
  }, [currentSaveId]);
  
  useEffect(() => {
    if (setPieceType) {
      loadStrategies();
    }
  }, [setPieceType]);
  
  const loadData = async () => {
    const response = await api.getSetPieces(currentSaveId!);
    if (response.data) {
      setRoutines(response.data.setPieces || {});
      setPlayers(response.data.players || []);
    }
    
    const recResponse = await api.getSetPieceRecommendations(currentSaveId!, 'all');
    if (recResponse.data) {
      setRecommendations(recResponse.data.recommendations);
    }
    
    const statsResponse = await api.getSetPieceStatistics(currentSaveId!);
    if (statsResponse.data) {
      setStatistics(statsResponse.data.statistics);
    }
  };
  
  const loadStrategies = async () => {
    const response = await api.getSetPieceStrategies(currentSaveId!, setPieceType);
    if (response.data) {
      setStrategies(response.data.strategies);
      setSelectedStrategy(null);
    }
  };
  
  const handleCreateRoutine = async () => {
    if (!selectedStrategy || !routineName) return;
    
    const response = await api.createSetPieceRoutine(currentSaveId!, {
      type: setPieceType,
      strategy: selectedStrategy,
      name: routineName,
      assignments: selectedPlayers,
    });
    
    if (response.data) {
      alert('Routine created!');
      loadData();
      setRoutineName('');
      setSelectedPlayers({});
      setSelectedStrategy(null);
    }
  };
  
  const handleDeleteRoutine = async (routineId: string) => {
    if (!confirm('Delete this routine?')) return;
    
    await api.deleteSetPieceRoutine(currentSaveId!, routineId);
    loadData();
  };
  
  const handleSimulate = async (routineId: string) => {
    const response = await api.simulateSetPiece(currentSaveId!, { routineId });
    if (response.data) {
      setSimulationResult(response.data);
    }
  };
  
  const getPlayerAssignmentLabel = (type: string) => {
    switch (type) {
      case 'corner_attack':
        return { taker: 'Corner Taker', targets: ['Near Post', 'Far Post', 'Edge of Box', 'Flick On'] };
      case 'corner_defend':
        return { taker: 'N/A', targets: ['Post Defender', 'Zone Marker', 'Rebound Defender'] };
      case 'free_kick_direct':
        return { taker: 'Free Kick Taker', targets: ['Decoy Runner', 'Follow Up'] };
      case 'free_kick_indirect':
        return { taker: 'Free Kick Taker', targets: ['Receiver', 'Target Man'] };
      case 'throw_in':
        return { taker: 'Thrower', targets: ['Target Man', 'Short Option'] };
      case 'penalty':
        return { taker: 'Penalty Taker', targets: ['Follow Up'] };
      default:
        return { taker: 'Taker', targets: ['Target 1', 'Target 2'] };
    }
  };
  
  const labels = getPlayerAssignmentLabel(setPieceType);
  
  return (
    <Container>
      <Header>
        <h1>🎯 Set Piece Designer</h1>
        <p>Create custom routines for corners, free kicks, and penalties</p>
      </Header>
      
      <TabButtons>
        <TabButton active={activeTab === 'design'} onClick={() => setActiveTab('design')}>
          🎨 Design Routine
        </TabButton>
        <TabButton active={activeTab === 'routines'} onClick={() => setActiveTab('routines')}>
          📋 Your Routines
        </TabButton>
        <TabButton active={activeTab === 'stats'} onClick={() => setActiveTab('stats')}>
          📊 Statistics
        </TabButton>
      </TabButtons>
      
      {activeTab === 'design' && (
        <>
          <Card>
            <CardTitle>1. Select Set Piece Type</CardTitle>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {setPieceTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => setSetPieceType(type.id)}
                  style={{
                    padding: '16px 24px',
                    borderRadius: 12,
                    border: 'none',
                    background: setPieceType === type.id ? '#3b82f6' : 'rgba(255,255,255,0.1)',
                    color: 'white',
                    cursor: 'pointer',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span>{type.icon}</span>
                  {type.name}
                </button>
              ))}
            </div>
          </Card>
          
          <Card>
            <CardTitle>2. Choose Strategy</CardTitle>
            {strategies.map((strategy) => (
              <StrategyCard
                key={strategy.id}
                selected={selectedStrategy?.id === strategy.id}
                onClick={() => setSelectedStrategy(strategy)}
              >
                <div className="name">{strategy.name}</div>
                <div className="description">{strategy.description}</div>
                <div className="effectiveness">
                  <span className="label">Base Effectiveness</span>
                  <div className="bar">
                    <div className="fill" style={{ width: `${strategy.effectiveness}%` }} />
                  </div>
                  <span className="value">{strategy.effectiveness}%</span>
                </div>
              </StrategyCard>
            ))}
          </Card>
          
          {selectedStrategy && (
            <Card>
              <CardTitle>3. Assign Players</CardTitle>
              <Input
                placeholder="Routine Name (e.g., 'Main Corner Routine')"
                value={routineName}
                onChange={(e) => setRoutineName(e.target.value)}
              />
              
              {labels.taker !== 'N/A' && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ color: 'white', marginBottom: 12 }}>{labels.taker}</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                    {players.map((player) => (
                      <PlayerCard
                        key={player.id}
                        selected={selectedPlayers.taker === player.id}
                        onClick={() => setSelectedPlayers({ ...selectedPlayers, taker: player.id })}
                      >
                        <div className="avatar">{player.name.split(' ').map((n: string) => n[0]).join('')}</div>
                        <div className="info">
                          <div className="name">{player.name}</div>
                          <div className="position">{player.position}</div>
                        </div>
                        <div className="attribute">
                          <div className="value">{player.attributes.technique || player.attributes.crossing}</div>
                          <div className="label">{setPieceType.includes('corner') ? 'Crossing' : 'Technique'}</div>
                        </div>
                      </PlayerCard>
                    ))}
                  </div>
                </div>
              )}
              
              {labels.targets.map((target, idx) => (
                <div key={target} style={{ marginBottom: 16 }}>
                  <h4 style={{ color: 'white', marginBottom: 12 }}>{target}</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
                    {players.filter(p => p.position !== 'GK').map((player) => (
                      <PlayerCard
                        key={player.id}
                        selected={selectedPlayers[`target${idx}`] === player.id}
                        onClick={() => setSelectedPlayers({ ...selectedPlayers, [`target${idx}`]: player.id })}
                      >
                        <div className="avatar">{player.name.split(' ').map((n: string) => n[0]).join('')}</div>
                        <div className="info">
                          <div className="name">{player.name}</div>
                          <div className="position">{player.position}</div>
                        </div>
                        <div className="attribute">
                          <div className="value">{Math.floor((player.attributes.heading + player.attributes.jumping) / 2)}</div>
                          <div className="label">Aerial</div>
                        </div>
                      </PlayerCard>
                    ))}
                  </div>
                </div>
              ))}
              
              <ActionButton 
                onClick={handleCreateRoutine}
                disabled={!routineName || (labels.taker !== 'N/A' && !selectedPlayers.taker)}
              >
                Create Routine
              </ActionButton>
            </Card>
          )}
        </>
      )}
      
      {activeTab === 'routines' && (
        <Card>
          <CardTitle>Your Set Piece Routines</CardTitle>
          {Object.keys(routines).length === 0 ? (
            <p style={{ color: 'var(--fm-text-secondary)' }}>No routines created yet. Design your first routine above!</p>
          ) : (
            Object.entries(routines).map(([type, typeRoutines]) => (
              <div key={type} style={{ marginBottom: 24 }}>
                <h3 style={{ color: 'white', marginBottom: 12, textTransform: 'capitalize' }}>
                  {type.replace('_', ' ')}
                </h3>
                {typeRoutines.map((routine: any) => (
                  <RoutineCard key={routine.id}>
                    <div className="header">
                      <span className="name">{routine.name}</span>
                      <button className="delete" onClick={() => handleDeleteRoutine(routine.id)}>
                        Delete
                      </button>
                    </div>
                    <div className="stats">
                      <div className="stat">
                        <div className="label">Strategy</div>
                        <div className="value" style={{ fontSize: 14 }}>{routine.strategyName}</div>
                      </div>
                      <div className="stat">
                        <div className="label">Used</div>
                        <div className="value">{routine.timesUsed || 0}</div>
                      </div>
                      <div className="stat">
                        <div className="label">Success Rate</div>
                        <div className="value" style={{ color: (routine.successRate || 0) > 50 ? '#10b981' : '#ef4444' }}>
                          {routine.successRate || 0}%
                        </div>
                        <div className="sub">{routine.timesSuccessful || 0} goals</div>
                      </div>
                    </div>
                    <ActionButton onClick={() => handleSimulate(routine.id)} style={{ padding: '8px 16px', fontSize: 13 }}>
                      Test in Training
                    </ActionButton>
                  </RoutineCard>
                ))}
              </div>
            ))
          )}
          
          {simulationResult && (
            <div style={{ 
              marginTop: 16, 
              padding: 16, 
              background: simulationResult.successful ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              borderRadius: 8,
              border: `1px solid ${simulationResult.successful ? '#10b981' : '#ef4444'}`
            }}>
              <div style={{ color: simulationResult.successful ? '#10b981' : '#ef4444', fontWeight: 700, fontSize: 18 }}>
                {simulationResult.outcome}
              </div>
              <div style={{ color: 'var(--fm-text-secondary)', fontSize: 13, marginTop: 4 }}>
                Effectiveness: {simulationResult.effectiveness}% | Roll: {simulationResult.roll}
              </div>
            </div>
          )}
        </Card>
      )}
      
      {activeTab === 'stats' && statistics && (
        <>
          <StatGrid>
            <StatCard>
              <div className="value">{statistics.totalRoutines}</div>
              <div className="label">Total Routines</div>
            </StatCard>
            <StatCard>
              <div className="value">{statistics.totalUses}</div>
              <div className="label">Times Used</div>
            </StatCard>
            <StatCard>
              <div className="value">{statistics.totalSuccesses}</div>
              <div className="label">Goals Scored</div>
            </StatCard>
            <StatCard>
              <div className="value" style={{ color: statistics.overallSuccessRate > 50 ? '#10b981' : '#ef4444' }}>
                {statistics.overallSuccessRate}%
              </div>
              <div className="label">Overall Success Rate</div>
            </StatCard>
          </StatGrid>
          
          <Card>
            <CardTitle>Success Rate by Type</CardTitle>
            {Object.entries(statistics.byType).map(([type, stats]: [string, any]) => (
              <div key={type} style={{ marginBottom: 16, padding: 16, background: 'rgba(15, 23, 42, 0.5)', borderRadius: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: 'white', fontWeight: 600, textTransform: 'capitalize' }}>
                    {type.replace('_', ' ')}
                  </span>
                  <span style={{ color: stats.successRate > 50 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                    {stats.successRate}%
                  </span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--fm-text-secondary)' }}>
                  {stats.routines} routines • {stats.uses} uses • {stats.successes} goals
                </div>
              </div>
            ))}
          </Card>
        </>
      )}
    </Container>
  );
};

export default SetPieceDesigner;
