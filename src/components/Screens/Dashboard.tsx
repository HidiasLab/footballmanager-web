import React from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { mockClubs } from '../../data/mockData';

const Container = styled.div`
  padding: 24px;
`;

const WelcomeSection = styled.div`
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2));
  border-radius: 24px;
  padding: 32px;
  margin-bottom: 32px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  
  h1 {
    font-size: 32px;
    font-weight: 800;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    font-size: 16px;
    color: var(--fm-text-secondary);
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 24px;
  margin-bottom: 32px;
  
  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  
  .label {
    font-size: 14px;
    color: var(--fm-text-muted);
    margin-bottom: 8px;
  }
  
  .value {
    font-size: 28px;
    font-weight: 700;
    color: white;
  }
  
  .change {
    font-size: 12px;
    margin-top: 4px;
    
    &.positive { color: var(--fm-success); }
    &.negative { color: var(--fm-danger); }
  }
`;

const DashboardGrid = styled.div`
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  
  @media (max-width: 900px) {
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

const NextMatch = styled.div`
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2));
  border-radius: 16px;
  padding: 24px;
  margin-bottom: 24px;
  border: 1px solid rgba(16, 185, 129, 0.3);
  
  .header {
    font-size: 12px;
    color: var(--fm-success);
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 16px;
  }
  
  .teams {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }
  
  .team {
    text-align: center;
    
    .badge {
      width: 64px;
      height: 64px;
      border-radius: 16px;
      background: linear-gradient(135deg, #3b82f6, #8b5cf6);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: 800;
      color: white;
      margin: 0 auto 12px;
    }
    
    .name {
      font-weight: 600;
      color: white;
    }
  }
  
  .vs {
    font-size: 24px;
    font-weight: 800;
    color: var(--fm-text-muted);
  }
  
  .details {
    text-align: center;
    font-size: 14px;
    color: var(--fm-text-secondary);
    margin-bottom: 16px;
  }
`;

const PlayMatchButton = styled.button`
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(16, 185, 129, 0.4);
  }
`;

const NewsItem = styled.div`
  padding: 16px;
  border-bottom: 1px solid var(--fm-border);
  transition: all 0.2s;
  
  &:last-child {
    border-bottom: none;
  }
  
  &:hover {
    background: rgba(255, 255, 255, 0.05);
  }
  
  .date {
    font-size: 12px;
    color: var(--fm-text-muted);
    margin-bottom: 4px;
  }
  
  .title {
    font-weight: 600;
    color: white;
    margin-bottom: 4px;
  }
  
  .content {
    font-size: 14px;
    color: var(--fm-text-secondary);
  }
`;

const StandingsTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  
  th {
    text-align: left;
    padding: 12px;
    font-size: 12px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    border-bottom: 1px solid var(--fm-border);
  }
  
  td {
    padding: 12px;
    border-bottom: 1px solid var(--fm-border);
    font-size: 14px;
  }
  
  tr:last-child td {
    border-bottom: none;
  }
  
  .position {
    width: 30px;
    font-weight: 700;
    color: var(--fm-text-muted);
  }
  
  .team {
    font-weight: 600;
    color: white;
  }
  
  .points {
    font-weight: 700;
    color: var(--fm-primary);
  }
`;

const QuickActions = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 24px;
`;

const QuickActionButton = styled.button`
  padding: 16px;
  background: rgba(30, 41, 59, 0.6);
  border: 1px solid var(--fm-border);
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #3b82f6;
    background: rgba(59, 130, 246, 0.1);
  }
  
  .icon {
    font-size: 24px;
    margin-bottom: 8px;
  }
  
  .label {
    font-size: 13px;
    font-weight: 500;
  }
`;

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { currentClub, currentDate, gameWeek, lastMatchResult, standings, transfers } = useGameStore();
  
  if (!currentClub) {
    return <div style={{ color: 'white', padding: 24 }}>No club selected</div>;
  }
  
  const totalValue = currentClub.squad.reduce((sum, p) => sum + (p.reputation * 100000), 0);
  const avgAge = Math.round(currentClub.squad.reduce((sum, p) => sum + p.age, 0) / currentClub.squad.length);
  
  // Pick a random opponent for the next match preview
  const opponents = mockClubs.filter(c => c.id !== currentClub.id);
  const nextOpponent = opponents[Math.floor(Math.random() * opponents.length)];
  
  // Get my standing
  const myStanding = standings.find(s => s.clubId === currentClub.id);
  const incomingOffers = transfers.filter(t => t.toClub === currentClub.name && t.status === 'offer');
  
  // Get top 5 from standings
  const topStandings = standings.slice(0, 5);
  
  return (
    <Container>
      <WelcomeSection>
        <h1>Welcome back, Manager!</h1>
        <p>You're in charge of {currentClub.name}. The fans are expecting great things this season.</p>
      </WelcomeSection>
      
      <QuickActions>
        <QuickActionButton onClick={() => navigate('/squad')}>
          <div className="icon">👥</div>
          <div className="label">Manage Squad</div>
        </QuickActionButton>
        <QuickActionButton onClick={() => navigate('/tactics')}>
          <div className="icon">📋</div>
          <div className="label">Set Tactics</div>
        </QuickActionButton>
        <QuickActionButton onClick={() => navigate('/match/play')}>
          <div className="icon">⚽</div>
          <div className="label">Play Match</div>
        </QuickActionButton>
      </QuickActions>
      
      <StatsGrid>
        <StatCard>
          <div className="label">Squad Value</div>
          <div className="value">£{(totalValue / 1000000).toFixed(1)}M</div>
          <div className="change positive">↑ 5% this month</div>
        </StatCard>
        <StatCard>
          <div className="label">Transfer Budget</div>
          <div className="value">£{(currentClub.finances.transferBudget / 1000000).toFixed(1)}M</div>
          <div className="change positive">Available</div>
        </StatCard>
        <StatCard>
          <div className="label">Wage Bill</div>
          <div className="value">£{(currentClub.finances.weeklyWageBill / 1000).toFixed(0)}K</div>
          <div className="change">per week</div>
        </StatCard>
        <StatCard>
          <div className="label">Avg Squad Age</div>
          <div className="value">{avgAge} years</div>
          <div className="change">{currentClub.squad.length} players</div>
        </StatCard>
      </StatsGrid>
      
      <NextMatch>
        <div className="header">Next Match - Game Week {gameWeek}</div>
        <div className="teams">
          <div className="team">
            <div className="badge" style={{ background: currentClub.colors.primary }}>
              {currentClub.shortName.charAt(0)}
            </div>
            <div className="name">{currentClub.shortName}</div>
          </div>
          <div className="vs">VS</div>
          <div className="team">
            <div className="badge" style={{ background: nextOpponent?.colors.primary || '#ef4444' }}>
              {nextOpponent?.shortName.charAt(0) || '?'}
            </div>
            <div className="name">{nextOpponent?.shortName || 'TBD'}</div>
          </div>
        </div>
        <div className="details">
          {currentClub.facilities.stadium.name} • {currentDate.toLocaleDateString()} • Premier League
        </div>
        <PlayMatchButton onClick={() => navigate('/match/play')}>
          ⚽ Play Match
        </PlayMatchButton>
      </NextMatch>
      
      {lastMatchResult && (
        <Panel style={{ marginBottom: 24, borderColor: 'rgba(59, 130, 246, 0.5)' }}>
          <h2>🎯 Last Result</h2>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            padding: '16px',
            background: 'rgba(30, 41, 59, 0.8)',
            borderRadius: 12
          }}>
            <span style={{ fontWeight: 600, color: 'white' }}>
              {lastMatchResult.match.homeTeam.name}
            </span>
            <span style={{ 
              fontSize: 24, 
              fontWeight: 800, 
              color: 'var(--fm-primary)',
              padding: '8px 24px',
              background: 'rgba(59, 130, 246, 0.2)',
              borderRadius: 8
            }}>
              {lastMatchResult.match.result?.homeGoals} - {lastMatchResult.match.result?.awayGoals}
            </span>
            <span style={{ fontWeight: 600, color: 'white' }}>
              {lastMatchResult.match.awayTeam.name}
            </span>
          </div>
          <button 
            onClick={() => navigate('/match/play')}
            style={{
              width: '100%',
              marginTop: 12,
              padding: 12,
              background: 'transparent',
              border: '1px solid var(--fm-border)',
              borderRadius: 8,
              color: 'var(--fm-text-secondary)',
              cursor: 'pointer'
            }}
          >
            View Match Details
          </button>
        </Panel>
      )}
      
      <DashboardGrid>
        <Panel>
          <h2>🏆 League Table {myStanding && `(Pos: ${myStanding.position})`}</h2>
          <StandingsTable>
            <thead>
              <tr>
                <th>Pos</th>
                <th>Team</th>
                <th>P</th>
                <th>W</th>
                <th>D</th>
                <th>L</th>
                <th>Pts</th>
              </tr>
            </thead>
            <tbody>
              {topStandings.map(standing => (
                <tr 
                  key={standing.clubId} 
                  style={{ background: standing.clubId === currentClub.id ? 'rgba(59, 130, 246, 0.15)' : 'transparent' }}
                >
                  <td className="position">{standing.position}</td>
                  <td className="team">{standing.clubName}</td>
                  <td>{standing.played}</td>
                  <td>{standing.won}</td>
                  <td>{standing.drawn}</td>
                  <td>{standing.lost}</td>
                  <td className="points">{standing.points}</td>
                </tr>
              ))}
            </tbody>
          </StandingsTable>
          <button 
            onClick={() => navigate('/competition/premier-league')}
            style={{
              width: '100%',
              marginTop: 12,
              padding: 10,
              background: 'transparent',
              border: '1px solid var(--fm-border)',
              borderRadius: 8,
              color: 'var(--fm-text-secondary)',
              cursor: 'pointer',
              fontSize: 13
            }}
          >
            View Full Table →
          </button>
        </Panel>
        
        <Panel>
          <h2>📰 Latest News</h2>
          {incomingOffers.length > 0 && (
            <NewsItem 
              style={{ cursor: 'pointer', background: 'rgba(245, 158, 11, 0.1)' }}
              onClick={() => navigate('/transfers')}
            >
              <div className="date">Now</div>
              <div className="title" style={{ color: '#f59e0b' }}>
                🔔 {incomingOffers.length} Transfer Offer{incomingOffers.length > 1 ? 's' : ''}!
              </div>
              <div className="content">
                You have {incomingOffers.length} pending transfer offer{incomingOffers.length > 1 ? 's' : ''} to review.
              </div>
            </NewsItem>
          )}
          <NewsItem>
            <div className="date">Today</div>
            <div className="title">New season begins!</div>
            <div className="content">The Premier League season kicks off this weekend.</div>
          </NewsItem>
          <NewsItem>
            <div className="date">Yesterday</div>
            <div className="title">Transfer window open</div>
            <div className="content">Clubs can now buy and sell players until August 31.</div>
          </NewsItem>
          <NewsItem>
            <div className="date">2 days ago</div>
            <div className="title">Pre-season complete</div>
            <div className="content">Your team finished pre-season training camp.</div>
          </NewsItem>
        </Panel>
      </DashboardGrid>
    </Container>
  );
};

export default Dashboard;
