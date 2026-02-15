import React, { useState } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { mockClubs } from '../../data/mockData';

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

const CompetitionTabs = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
`;

const Tab = styled.button<{ active: boolean }>`
  padding: 12px 24px;
  border-radius: 8px;
  border: none;
  background: ${props => props.active ? '#3b82f6' : 'rgba(255,255,255,0.1)'};
  color: white;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
  
  &:hover {
    background: ${props => props.active ? '#2563eb' : 'rgba(255,255,255,0.2)'};
  }
`;

const StandingsContainer = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  border: 1px solid var(--fm-border);
  overflow: hidden;
`;

const StandingsHeader = styled.div`
  display: grid;
  grid-template-columns: 50px 1fr 60px 60px 60px 60px 80px 60px 100px;
  gap: 8px;
  padding: 16px 24px;
  background: rgba(15, 23, 42, 0.8);
  border-bottom: 1px solid var(--fm-border);
  font-size: 12px;
  font-weight: 600;
  color: var(--fm-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  
  @media (max-width: 800px) {
    grid-template-columns: 40px 1fr 50px 50px 50px 50px 60px 50px 80px;
    font-size: 10px;
    padding: 12px 16px;
  }
`;

const StandingRow = styled.div<{ isMyTeam: boolean; position: number }>`
  display: grid;
  grid-template-columns: 50px 1fr 60px 60px 60px 60px 80px 60px 100px;
  gap: 8px;
  padding: 16px 24px;
  border-bottom: 1px solid var(--fm-border);
  align-items: center;
  background: ${props => props.isMyTeam ? 'rgba(59, 130, 246, 0.15)' : 'transparent'};
  border-left: ${props => props.isMyTeam ? '3px solid #3b82f6' : '3px solid transparent'};
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background: ${props => props.isMyTeam ? 'rgba(59, 130, 246, 0.2)' : 'rgba(255,255,255,0.05)'};
  }
  
  @media (max-width: 800px) {
    grid-template-columns: 40px 1fr 50px 50px 50px 50px 60px 50px 80px;
    padding: 12px 16px;
  }
`;

const Position = styled.div<{ position: number }>`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 14px;
  background: ${props => {
    if (props.position === 1) return 'linear-gradient(135deg, #fbbf24, #f59e0b)';
    if (props.position <= 4) return 'rgba(59, 130, 246, 0.3)';
    if (props.position >= 18) return 'rgba(239, 68, 68, 0.3)';
    return 'rgba(255, 255, 255, 0.1)';
  }};
  color: ${props => {
    if (props.position === 1) return '#000';
    if (props.position <= 4) return '#60a5fa';
    if (props.position >= 18) return '#f87171';
    return 'white';
  }};
`;

const TeamCell = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  
  .badge {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 700;
    color: white;
  }
  
  .name {
    font-weight: 600;
    color: white;
    font-size: 14px;
  }
`;

const StatCell = styled.div`
  text-align: center;
  font-size: 14px;
  color: var(--fm-text-secondary);
`;

const PointsCell = styled.div`
  text-align: center;
  font-size: 18px;
  font-weight: 800;
  color: var(--fm-primary);
`;

const FormCell = styled.div`
  display: flex;
  gap: 4px;
  justify-content: center;
`;

const FormBadge = styled.span<{ result: 'W' | 'D' | 'L' }>`
  width: 22px;
  height: 22px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  background: ${props => {
    switch (props.result) {
      case 'W': return '#10b981';
      case 'D': return '#f59e0b';
      case 'L': return '#ef4444';
    }
  }};
  color: white;
`;

const Legend = styled.div`
  display: flex;
  gap: 24px;
  margin-top: 24px;
  padding: 16px 24px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 12px;
  border: 1px solid var(--fm-border);
  
  @media (max-width: 600px) {
    flex-direction: column;
    gap: 12px;
  }
`;

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--fm-text-secondary);
  
  .color {
    width: 16px;
    height: 16px;
    border-radius: 4px;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
  
  @media (max-width: 700px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 12px;
  padding: 20px;
  border: 1px solid var(--fm-border);
  text-align: center;
  
  .value {
    font-size: 32px;
    font-weight: 800;
    color: white;
    margin-bottom: 4px;
  }
  
  .label {
    font-size: 13px;
    color: var(--fm-text-muted);
  }
`;

const Competition: React.FC = () => {
  const { standings, currentClub, gameWeek } = useGameStore();
  const [activeTab, setActiveTab] = useState<'table' | 'stats'>('table');
  
  if (!currentClub) {
    return (
      <Container>
        <Header>
          <h1>Competition</h1>
          <p>Please select a club to view competition standings.</p>
        </Header>
      </Container>
    );
  }
  
  const myStanding = standings.find(s => s.clubId === currentClub.id);
  const gamesPlayed = standings.reduce((sum, s) => sum + s.played, 0) / 2; // Each match involves 2 teams
  
  // Calculate some league stats
  const totalGoals = standings.reduce((sum, s) => sum + s.goalsFor, 0);
  const avgGoalsPerGame = gamesPlayed > 0 ? (totalGoals / gamesPlayed).toFixed(2) : '0';
  const highestScorer = standings.reduce((max, s) => s.goalsFor > max.goalsFor ? s : max, standings[0]);
  const bestDefense = standings.reduce((min, s) => s.goalsAgainst < min.goalsAgainst ? s : min, standings[0]);
  
  const getClubColor = (clubId: string) => {
    const club = mockClubs.find(c => c.id === clubId);
    return club?.colors.primary || '#3b82f6';
  };
  
  return (
    <Container>
      <Header>
        <h1>Premier League</h1>
        <p>Season 2025-26 • Game Week {gameWeek}</p>
      </Header>
      
      <CompetitionTabs>
        <Tab active={activeTab === 'table'} onClick={() => setActiveTab('table')}>
          📊 Table
        </Tab>
        <Tab active={activeTab === 'stats'} onClick={() => setActiveTab('stats')}>
          📈 Statistics
        </Tab>
      </CompetitionTabs>
      
      {activeTab === 'table' ? (
        <>
          <StandingsContainer>
            <StandingsHeader>
              <div>Pos</div>
              <div>Team</div>
              <div style={{ textAlign: 'center' }}>P</div>
              <div style={{ textAlign: 'center' }}>W</div>
              <div style={{ textAlign: 'center' }}>D</div>
              <div style={{ textAlign: 'center' }}>L</div>
              <div style={{ textAlign: 'center' }}>GD</div>
              <div style={{ textAlign: 'center' }}>Pts</div>
              <div style={{ textAlign: 'center' }}>Form</div>
            </StandingsHeader>
            
            {standings.map(standing => (
              <StandingRow 
                key={standing.clubId}
                isMyTeam={standing.clubId === currentClub.id}
                position={standing.position}
              >
                <Position position={standing.position}>
                  {standing.position}
                </Position>
                <TeamCell>
                  <div 
                    className="badge" 
                    style={{ background: getClubColor(standing.clubId) }}
                  >
                    {standing.clubName.charAt(0)}
                  </div>
                  <span className="name">{standing.clubName}</span>
                </TeamCell>
                <StatCell>{standing.played}</StatCell>
                <StatCell>{standing.won}</StatCell>
                <StatCell>{standing.drawn}</StatCell>
                <StatCell>{standing.lost}</StatCell>
                <StatCell style={{ color: standing.goalDifference > 0 ? '#10b981' : standing.goalDifference < 0 ? '#ef4444' : 'var(--fm-text-secondary)' }}>
                  {standing.goalDifference > 0 ? '+' : ''}{standing.goalDifference}
                </StatCell>
                <PointsCell>{standing.points}</PointsCell>
                <FormCell>
                  {standing.form.slice(-5).map((result, i) => (
                    <FormBadge key={i} result={result}>
                      {result}
                    </FormBadge>
                  ))}
                </FormCell>
              </StandingRow>
            ))}
          </StandingsContainer>
          
          <Legend>
            <LegendItem>
              <div className="color" style={{ background: 'linear-gradient(135deg, #fbbf24, #f59e0b)' }} />
              <span>Champions</span>
            </LegendItem>
            <LegendItem>
              <div className="color" style={{ background: 'rgba(59, 130, 246, 0.5)' }} />
              <span>Champions League</span>
            </LegendItem>
            <LegendItem>
              <div className="color" style={{ background: 'rgba(255, 255, 255, 0.2)' }} />
              <span>Mid Table</span>
            </LegendItem>
            <LegendItem>
              <div className="color" style={{ background: 'rgba(239, 68, 68, 0.5)' }} />
              <span>Relegation Zone</span>
            </LegendItem>
          </Legend>
        </>
      ) : (
        <>
          <StatsGrid>
            <StatCard>
              <div className="value">{myStanding?.points || 0}</div>
              <div className="label">Your Points</div>
            </StatCard>
            <StatCard>
              <div className="value">{myStanding?.position || '-'}</div>
              <div className="label">Your Position</div>
            </StatCard>
            <StatCard>
              <div className="value">{totalGoals}</div>
              <div className="label">Total Goals</div>
            </StatCard>
            <StatCard>
              <div className="value">{avgGoalsPerGame}</div>
              <div className="label">Avg Goals/Game</div>
            </StatCard>
          </StatsGrid>
          
          <StandingsContainer style={{ padding: 24 }}>
            <h3 style={{ color: 'white', marginBottom: 16 }}>🏆 League Leaders</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: 16, 
                background: 'rgba(15, 23, 42, 0.5)',
                borderRadius: 8
              }}>
                <span style={{ color: 'var(--fm-text-secondary)' }}>Top Scorer</span>
                <span style={{ color: 'white', fontWeight: 600 }}>
                  {highestScorer?.clubName} ({highestScorer?.goalsFor} goals)
                </span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: 16, 
                background: 'rgba(15, 23, 42, 0.5)',
                borderRadius: 8
              }}>
                <span style={{ color: 'var(--fm-text-muted)' }}>Best Defense</span>
                <span style={{ color: 'white', fontWeight: 600 }}>
                  {bestDefense?.clubName} ({bestDefense?.goalsAgainst} conceded)
                </span>
              </div>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: 16, 
                background: 'rgba(15, 23, 42, 0.5)',
                borderRadius: 8
              }}>
                <span style={{ color: 'var(--fm-text-muted)' }}>Your Record</span>
                <span style={{ color: 'white', fontWeight: 600 }}>
                  {myStanding?.won}W - {myStanding?.drawn}D - {myStanding?.lost}L
                </span>
              </div>
            </div>
          </StandingsContainer>
        </>
      )}
    </Container>
  );
};

export default Competition;
