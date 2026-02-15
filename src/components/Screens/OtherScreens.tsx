import React, { useState } from 'react';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../store/gameStore';
import { mockClubs } from '../../data/mockData';

const Container = styled.div`
  padding: 24px;
`;

const Title = styled.h1`
  font-size: 28px;
  font-weight: 700;
  color: white;
  margin-bottom: 24px;
`;

const ComingSoon = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 48px;
  text-align: center;
  border: 1px solid var(--fm-border);
  
  .icon {
    font-size: 64px;
    margin-bottom: 16px;
  }
  
  h2 {
    font-size: 24px;
    font-weight: 600;
    color: white;
    margin-bottom: 8px;
  }
  
  p {
    color: var(--fm-text-secondary);
    margin-bottom: 24px;
  }
`;

// Match Day Component
const MatchContainer = styled.div`
  max-width: 900px;
  margin: 0 auto;
`;

const Scoreboard = styled.div`
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border-radius: 24px;
  padding: 40px;
  text-align: center;
  border: 2px solid var(--fm-border);
  margin-bottom: 24px;
`;

const TeamsDisplay = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 40px;
  margin-bottom: 24px;
`;

const TeamDisplay = styled.div`
  text-align: center;
  
  .badge {
    width: 100px;
    height: 100px;
    border-radius: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40px;
    font-weight: 800;
    color: white;
    margin: 0 auto 16px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
  }
  
  .name {
    font-size: 20px;
    font-weight: 700;
    color: white;
  }
`;

const Score = styled.div`
  font-size: 72px;
  font-weight: 800;
  color: white;
  display: flex;
  align-items: center;
  gap: 24px;
`;

const ScoreDivider = styled.span`
  color: var(--fm-text-muted);
`;

const MatchStatus = styled.div<{ status: string }>`
  display: inline-block;
  padding: 8px 24px;
  background: ${props => props.status === 'live' 
    ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
    : 'linear-gradient(135deg, #10b981, #059669)'};
  color: white;
  border-radius: 20px;
  font-weight: 600;
  font-size: 14px;
  animation: ${props => props.status === 'live' ? 'pulse 2s infinite' : 'none'};
  
  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
`;

const EventsTimeline = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
  max-height: 400px;
  overflow-y: auto;
`;

const TimelineTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: white;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const EventItem = styled.div<{ team: 'home' | 'away' }>`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--fm-border);
  
  &:last-child {
    border-bottom: none;
  }
  
  .minute {
    width: 50px;
    font-weight: 700;
    color: ${props => props.team === 'home' ? '#3b82f6' : '#ef4444'};
  }
  
  .icon {
    font-size: 20px;
  }
  
  .description {
    flex: 1;
    color: var(--fm-text-primary);
  }
`;

const StatsPanel = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
`;

const StatsTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: white;
  margin-bottom: 20px;
`;

const StatRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 80px 1fr;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--fm-border);
  
  &:last-child {
    border-bottom: none;
  }
  
  .home-value, .away-value {
    font-weight: 600;
    color: white;
  }
  
  .home-value {
    text-align: right;
  }
  
  .stat-label {
    text-align: center;
    font-size: 13px;
    color: var(--fm-text-muted);
  }
`;

const ControlPanel = styled.div`
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 24px;
`;

const ActionButton = styled.button`
  padding: 16px 40px;
  font-size: 18px;
  font-weight: 700;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  
  &.play {
    background: linear-gradient(135deg, #10b981, #059669);
    color: white;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 30px rgba(16, 185, 129, 0.4);
    }
  }
  
  &.quick {
    background: linear-gradient(135deg, #3b82f6, #2563eb);
    color: white;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 30px rgba(59, 130, 246, 0.4);
    }
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const OppositionSelect = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
`;

const SelectLabel = styled.label`
  display: block;
  font-size: 14px;
  color: var(--fm-text-secondary);
  margin-bottom: 12px;
`;

const TeamSelect = styled.select`
  width: 100%;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 8px;
  color: white;
  font-size: 16px;
  cursor: pointer;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
`;

// Player Ratings Panel
const PlayerRatingsPanel = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
  margin-bottom: 24px;
`;

const PlayerRatingsTitle = styled.h3`
  font-size: 18px;
  font-weight: 600;
  color: white;
  margin-bottom: 20px;
`;

const PlayerRatingRow = styled.div`
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid var(--fm-border);
  
  &:last-child {
    border-bottom: none;
  }
  
  .player-name {
    font-weight: 500;
    color: white;
  }
  
  .rating {
    font-size: 18px;
    font-weight: 700;
    padding: 4px 12px;
    border-radius: 8px;
    min-width: 50px;
    text-align: center;
  }
  
  .stats {
    font-size: 12px;
    color: var(--fm-text-muted);
  }
`;

const getRatingColor = (rating: number) => {
  if (rating >= 8) return '#10b981'; // Excellent - green
  if (rating >= 7) return '#3b82f6'; // Good - blue
  if (rating >= 6) return '#f59e0b'; // Average - yellow
  return '#ef4444'; // Poor - red
};

export const MatchDay: React.FC = () => {
  const navigate = useNavigate();
  const { currentClub, simulateFullMatch, lastMatchResult, clearLastMatch, currentDate, gameWeek } = useGameStore();
  const [selectedOpponent, setSelectedOpponent] = useState<string>('');
  const [isSimulating, setIsSimulating] = useState(false);
  const [matchProgress, setMatchProgress] = useState(0);
  
  if (!currentClub) {
    return (
      <Container>
        <Title>Match Day</Title>
        <ComingSoon>
          <div className="icon">⚽</div>
          <h2>No Club Selected</h2>
          <p>Please select a club first to play matches.</p>
        </ComingSoon>
      </Container>
    );
  }
  
  const availableOpponents = mockClubs.filter(c => c.id !== currentClub.id);
  
  const handlePlayMatch = () => {
    if (!selectedOpponent) return;
    
    setIsSimulating(true);
    setMatchProgress(0);
    
    const progressInterval = setInterval(() => {
      setMatchProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 2;
      });
    }, 50);
    
    const opponent = mockClubs.find(c => c.id === selectedOpponent);
    if (!opponent) return;
    
    setTimeout(() => {
      simulateFullMatch(
        currentClub.squad.slice(0, 11),
        opponent.squad.slice(0, 11),
        currentClub.tactics,
        opponent.tactics,
        { id: currentClub.id, name: currentClub.name },
        { id: opponent.id, name: opponent.name }
      );
      setIsSimulating(false);
      setMatchProgress(90);
    }, 2500);
  };
  
  const handleQuickMatch = () => {
    if (!selectedOpponent) return;
    
    const opponent = mockClubs.find(c => c.id === selectedOpponent);
    if (!opponent) return;
    
    simulateFullMatch(
      currentClub.squad.slice(0, 11),
      opponent.squad.slice(0, 11),
      currentClub.tactics,
      opponent.tactics,
      { id: currentClub.id, name: currentClub.name },
      { id: opponent.id, name: opponent.name }
    );
  };
  
  const handleNewMatch = () => {
    clearLastMatch();
    setSelectedOpponent('');
    setMatchProgress(0);
  };
  
  if (lastMatchResult) {
    const { match, events } = lastMatchResult;
    const isHome = match.homeTeam.id === currentClub.id;
    const myTeam = isHome ? match.homeTeam : match.awayTeam;
    const oppTeam = isHome ? match.awayTeam : match.homeTeam;
    const myGoals = isHome ? match.result?.homeGoals : match.result?.awayGoals;
    const oppGoals = isHome ? match.result?.awayGoals : match.result?.homeGoals;
    
    return (
      <Container>
        <Title>Match Result</Title>
        
        <MatchContainer>
          <Scoreboard>
            <TeamsDisplay>
              <TeamDisplay>
                <div className="badge" style={{ background: isHome ? currentClub.colors.primary : '#ef4444' }}>
                  {myTeam.name.charAt(0)}
                </div>
                <div className="name">{myTeam.name}</div>
              </TeamDisplay>
              
              <Score>
                {myGoals} <ScoreDivider>:</ScoreDivider> {oppGoals}
              </Score>
              
              <TeamDisplay>
                <div className="badge" style={{ background: isHome ? '#ef4444' : currentClub.colors.primary }}>
                  {oppTeam.name.charAt(0)}
                </div>
                <div className="name">{oppTeam.name}</div>
              </TeamDisplay>
            </TeamsDisplay>
            
            <MatchStatus status="finished">Full Time</MatchStatus>
          </Scoreboard>
          
          <EventsTimeline>
            <TimelineTitle>📋 Match Events</TimelineTitle>
            {events.length === 0 ? (
              <p style={{ color: 'var(--fm-text-muted)', textAlign: 'center' }}>No major events in this match</p>
            ) : (
              events.map((event, index) => (
                <EventItem key={index} team={event.team}>
                  <span className="minute">{event.minute}'</span>
                  <span className="icon">
                    {event.type === 'goal' ? '⚽' : 
                     event.type === 'yellow_card' ? '🟨' : 
                     event.type === 'red_card' ? '🟥' : '🔄'}
                  </span>
                  <span className="description">{event.description}</span>
                </EventItem>
              ))
            )}
          </EventsTimeline>
          
          {match.stats && (
            <StatsPanel>
              <StatsTitle>📊 Match Statistics</StatsTitle>
              <StatRow>
                <span className="home-value">{isHome ? match.stats.possession.home : match.stats.possession.away}%</span>
                <span className="stat-label">Possession</span>
                <span className="away-value">{isHome ? match.stats.possession.away : match.stats.possession.home}%</span>
              </StatRow>
              <StatRow>
                <span className="home-value">{isHome ? match.stats.shots.home : match.stats.shots.away}</span>
                <span className="stat-label">Shots</span>
                <span className="away-value">{isHome ? match.stats.shots.away : match.stats.shots.home}</span>
              </StatRow>
              <StatRow>
                <span className="home-value">{isHome ? match.stats.shotsOnTarget.home : match.stats.shotsOnTarget.away}</span>
                <span className="stat-label">On Target</span>
                <span className="away-value">{isHome ? match.stats.shotsOnTarget.away : match.stats.shotsOnTarget.home}</span>
              </StatRow>
              <StatRow>
                <span className="home-value">{isHome ? match.stats.corners.home : match.stats.corners.away}</span>
                <span className="stat-label">Corners</span>
                <span className="away-value">{isHome ? match.stats.corners.away : match.stats.corners.home}</span>
              </StatRow>
              <StatRow>
                <span className="home-value">{isHome ? match.stats.fouls.home : match.stats.fouls.away}</span>
                <span className="stat-label">Fouls</span>
                <span className="away-value">{isHome ? match.stats.fouls.away : match.stats.fouls.home}</span>
              </StatRow>
            </StatsPanel>
          )}
          
          {/* Player Ratings */}
          {(match.homePlayerRatings || match.awayPlayerRatings) && (
            <PlayerRatingsPanel>
              <PlayerRatingsTitle>⭐ Player Ratings</PlayerRatingsTitle>
              
              {(isHome ? match.homePlayerRatings : match.awayPlayerRatings)?.map((rating, idx) => (
                <PlayerRatingRow key={idx}>
                  <span className="player-name">{rating.playerName}</span>
                  <span className="stats">
                    {rating.goals > 0 && `⚽ ${rating.goals} `}
                    {rating.assists > 0 && `🅰️ ${rating.assists}`}
                  </span>
                  <span 
                    className="rating" 
                    style={{ 
                      backgroundColor: `${getRatingColor(rating.rating)}20`,
                      color: getRatingColor(rating.rating)
                    }}
                  >
                    {rating.rating.toFixed(1)}
                  </span>
                </PlayerRatingRow>
              ))}
            </PlayerRatingsPanel>
          )}
          
          <ControlPanel style={{ marginTop: 24, display: 'flex', gap: 12 }}>
            <ActionButton className="play" onClick={() => navigate('/match-2d')}>
              📺 View 2D Replay
            </ActionButton>
            <ActionButton className="secondary" onClick={handleNewMatch}>
              🔄 Play Another Match
            </ActionButton>
          </ControlPanel>
        </MatchContainer>
      </Container>
    );
  }
  
  return (
    <Container>
      <Title>Match Day - Game Week {gameWeek}</Title>
      
      <MatchContainer>
        <OppositionSelect>
          <SelectLabel>Select Your Opponent</SelectLabel>
          <TeamSelect 
            value={selectedOpponent}
            onChange={(e) => setSelectedOpponent(e.target.value)}
          >
            <option value="">Choose a team...</option>
            {availableOpponents.map(club => (
              <option key={club.id} value={club.id}>
                {club.name} ({club.country}) - Reputation: {club.reputation}
              </option>
            ))}
          </TeamSelect>
        </OppositionSelect>
        
        {selectedOpponent && (
          <>
            <Scoreboard>
              <TeamsDisplay>
                <TeamDisplay>
                  <div className="badge" style={{ background: currentClub.colors.primary }}>
                    {currentClub.shortName.charAt(0)}
                  </div>
                  <div className="name">{currentClub.name}</div>
                </TeamDisplay>
                
                <Score>
                  VS
                </Score>
                
                {(() => {
                  const opp = mockClubs.find(c => c.id === selectedOpponent);
                  return opp ? (
                    <TeamDisplay>
                      <div className="badge" style={{ background: opp.colors.primary }}>
                        {opp.shortName.charAt(0)}
                      </div>
                      <div className="name">{opp.name}</div>
                    </TeamDisplay>
                  ) : null;
                })()}
              </TeamsDisplay>
              
              {isSimulating ? (
                <MatchStatus status="live">
                  ⚽ Live - {matchProgress}'
                </MatchStatus>
              ) : (
                <div style={{ color: 'var(--fm-text-muted)' }}>
                  Ready to kick off at {currentClub.facilities.stadium.name}
                </div>
              )}
            </Scoreboard>
            
            <ControlPanel>
              <ActionButton 
                className="play" 
                onClick={handlePlayMatch}
                disabled={isSimulating}
              >
                {isSimulating ? '⏳ Simulating...' : '▶️ Play Match'}
              </ActionButton>
              <ActionButton 
                className="quick" 
                onClick={handleQuickMatch}
                disabled={isSimulating}
              >
                ⚡ Quick Result
              </ActionButton>
            </ControlPanel>
          </>
        )}
      </MatchContainer>
    </Container>
  );
};
