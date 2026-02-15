import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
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

const ActionButtons = styled.div`
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
`;

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' | 'danger' }>`
  padding: 12px 24px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  
  background: ${props => {
    switch (props.variant) {
      case 'primary': return 'linear-gradient(135deg, #10b981, #059669)';
      case 'danger': return 'linear-gradient(135deg, #ef4444, #dc2626)';
      default: return 'rgba(255,255,255,0.1)';
    }
  }};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    opacity: 0.9;
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const GameWeekSection = styled.div`
  margin-bottom: 32px;
`;

const WeekHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--fm-border);
  
  h3 {
    font-size: 18px;
    font-weight: 700;
    color: white;
  }
  
  .date {
    font-size: 14px;
    color: var(--fm-text-muted);
  }
  
  .status {
    padding: 4px 12px;
    border-radius: 12px;
    font-size: 12px;
    font-weight: 600;
    background: ${props => props.status === 'completed' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)'};
    color: ${props => props.status === 'completed' ? '#10b981' : '#f59e0b'};
  }
`;

const MatchCard = styled.div<{ isMyMatch: boolean }>`
  background: ${props => props.isMyMatch ? 'rgba(59, 130, 246, 0.15)' : 'rgba(30, 41, 59, 0.6)'};
  border: 1px solid ${props => props.isMyMatch ? 'rgba(59, 130, 246, 0.5)' : 'var(--fm-border)'};
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.2s;
  
  &:hover {
    border-color: ${props => props.isMyMatch ? '#3b82f6' : 'rgba(255,255,255,0.2)'};
  }
`;

const MatchTeams = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
`;

const TeamDisplay = styled.div<{ isHome: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-direction: ${props => props.isHome ? 'row' : 'row-reverse'};
  
  .badge {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: linear-gradient(135deg, #3b82f6, #2563eb);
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

const MatchResult = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  
  .score {
    font-size: 20px;
    font-weight: 800;
    color: white;
    background: rgba(15, 23, 42, 0.8);
    padding: 8px 16px;
    border-radius: 8px;
    min-width: 70px;
    text-align: center;
  }
  
  .vs {
    font-size: 14px;
    color: var(--fm-text-muted);
    font-weight: 600;
  }
`;

const MatchDate = styled.div`
  text-align: right;
  min-width: 100px;
  
  .day {
    font-size: 13px;
    color: var(--fm-text-secondary);
    font-weight: 500;
  }
  
  .time {
    font-size: 12px;
    color: var(--fm-text-muted);
  }
`;

const PlayButton = styled.button`
  padding: 8px 16px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  border: 1px solid var(--fm-border);
  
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
    margin-bottom: 24px;
  }
`;

const LoadingState = styled.div`
  text-align: center;
  padding: 60px;
  color: var(--fm-text-secondary);
`;

interface Match {
  id: string;
  gameWeek: number;
  date: string;
  status: 'scheduled' | 'finished';
  homeClubId: string;
  homeClubName: string;
  awayClubId: string;
  awayClubName: string;
  homeGoals?: number;
  awayGoals?: number;
}

const Fixtures: React.FC = () => {
  const { currentSaveId, currentClub, currentDate, gameWeek } = useGameStore();
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [hasCalendar, setHasCalendar] = useState(false);
  
  useEffect(() => {
    if (currentSaveId) {
      loadCalendar();
    }
  }, [currentSaveId]);
  
  const loadCalendar = async () => {
    if (!currentSaveId) return;
    
    setIsLoading(true);
    const response = await api.getCalendar(currentSaveId);
    
    if (response.data?.matches && response.data.matches.length > 0) {
      setMatches(response.data.matches);
      setHasCalendar(true);
    } else {
      setHasCalendar(false);
    }
    
    setIsLoading(false);
  };
  
  const generateCalendar = async () => {
    if (!currentSaveId) return;
    
    setIsGenerating(true);
    const response = await api.generateCalendar(
      currentSaveId,
      currentDate.toISOString(),
      '2025-26'
    );
    
    if (!response.error) {
      await loadCalendar();
    }
    
    setIsGenerating(false);
  };
  
  const simulateWeek = async () => {
    if (!currentSaveId) return;
    
    setIsSimulating(true);
    const response = await api.simulateWeek(currentSaveId, gameWeek);
    
    if (!response.error) {
      await loadCalendar();
    }
    
    setIsSimulating(false);
  };
  
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };
  };
  
  // Group matches by game week
  const matchesByWeek = matches.reduce((acc, match) => {
    if (!acc[match.gameWeek]) {
      acc[match.gameWeek] = [];
    }
    acc[match.gameWeek].push(match);
    return acc;
  }, {} as Record<number, Match[]>);
  
  const sortedWeeks = Object.keys(matchesByWeek)
    .map(Number)
    .sort((a, b) => a - b);
  
  if (isLoading) {
    return (
      <Container>
        <Header>
          <h1>Season Calendar</h1>
        </Header>
        <LoadingState>Loading calendar...</LoadingState>
      </Container>
    );
  }
  
  if (!hasCalendar) {
    return (
      <Container>
        <Header>
          <h1>Season Calendar</h1>
        </Header>
        <EmptyState>
          <div className="icon">📅</div>
          <h3>No Calendar Generated</h3>
          <p>Generate a full season fixture list to start your campaign.</p>
          <ActionButton variant="primary" onClick={generateCalendar} disabled={isGenerating}>
            {isGenerating ? 'Generating...' : 'Generate Season Calendar'}
          </ActionButton>
        </EmptyState>
      </Container>
    );
  }
  
  return (
    <Container>
      <Header>
        <h1>Season Calendar</h1>
        <ActionButtons>
          <ActionButton onClick={simulateWeek} disabled={isSimulating}>
            {isSimulating ? 'Simulating...' : '⚡ Simulate Week'}
          </ActionButton>
        </ActionButtons>
      </Header>
      
      {sortedWeeks.map(week => {
        const weekMatches = matchesByWeek[week];
        const isCompleted = weekMatches.every(m => m.status === 'finished');
        const weekDate = formatDate(weekMatches[0]?.date);
        
        return (
          <GameWeekSection key={week}>
            <WeekHeader status={isCompleted ? 'completed' : 'upcoming'}>
              <h3>Game Week {week}</h3>
              <span className="date">{weekDate.day}</span>
              <span className="status">{isCompleted ? 'Completed' : 'Upcoming'}</span>
            </WeekHeader>
            
            {weekMatches.map(match => {
              const isMyMatch = currentClub && 
                (match.homeClubId === currentClub.id || match.awayClubId === currentClub.id);
              const date = formatDate(match.date);
              const isFinished = match.status === 'finished';
              
              return (
                <MatchCard key={match.id} isMyMatch={!!isMyMatch}>
                  <MatchTeams>
                    <TeamDisplay isHome={true}>
                      <div className="badge">{match.homeClubName.charAt(0)}</div>
                      <span className="name">{match.homeClubName}</span>
                    </TeamDisplay>
                    
                    <MatchResult>
                      {isFinished ? (
                        <span className="score">
                          {match.homeGoals} - {match.awayGoals}
                        </span>
                      ) : (
                        <span className="vs">VS</span>
                      )}
                    </MatchResult>
                    
                    <TeamDisplay isHome={false}>
                      <div className="badge">{match.awayClubName.charAt(0)}</div>
                      <span className="name">{match.awayClubName}</span>
                    </TeamDisplay>
                  </MatchTeams>
                  
                  {isMyMatch && !isFinished && (
                    <PlayButton onClick={() => window.location.href = '/match/play'}>
                      Play
                    </PlayButton>
                  )}
                  
                  <MatchDate>
                    <div className="day">{date.day}</div>
                    <div className="time">{date.time}</div>
                  </MatchDate>
                </MatchCard>
              );
            })}
          </GameWeekSection>
        );
      })}
    </Container>
  );
};

export default Fixtures;
