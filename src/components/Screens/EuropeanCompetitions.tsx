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

const CompetitionSelector = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  flex-wrap: wrap;
`;

const CompButton = styled.button<{ active: boolean; type: string }>`
  padding: 16px 24px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 12px;
  
  background: ${props => {
    if (props.active) {
      if (props.type === 'ucl') return 'linear-gradient(135deg, #0ea5e9, #2563eb)';
      if (props.type === 'uel') return 'linear-gradient(135deg, #f59e0b, #d97706)';
      return 'linear-gradient(135deg, #10b981, #059669)';
    }
    return 'rgba(255,255,255,0.1)';
  }};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
  }
  
  .logo {
    font-size: 24px;
  }
  
  .info {
    text-align: left;
    
    .name {
      font-size: 16px;
      font-weight: 700;
    }
    
    .prize {
      font-size: 12px;
      opacity: 0.8;
    }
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

const GroupsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 16px;
`;

const GroupCard = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 12px;
  padding: 16px;
  border: 1px solid rgba(255,255,255,0.1);
`;

const GroupHeader = styled.div`
  font-size: 18px;
  font-weight: 700;
  color: white;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255,255,255,0.1);
`;

const StandingRow = styled.div<{ position: number }>`
  display: grid;
  grid-template-columns: 30px 1fr 40px 40px 40px 40px 50px;
  gap: 8px;
  align-items: center;
  padding: 8px;
  border-radius: 6px;
  background: ${props => {
    if (props.position === 1) return 'rgba(16, 185, 129, 0.1)';
    if (props.position === 2) return 'rgba(16, 185, 129, 0.05)';
    if (props.position === 3) return 'rgba(245, 158, 11, 0.05)';
    return 'transparent';
  }};
  
  .pos {
    font-weight: 700;
    color: ${props => {
      if (props.position === 1) return '#10b981';
      if (props.position === 2) return '#10b981';
      if (props.position === 3) return '#f59e0b';
      return 'var(--fm-text-muted)';
    }};
  }
  
  .team {
    font-weight: 500;
    color: white;
  }
  
  .stat {
    text-align: center;
    color: var(--fm-text-secondary);
    font-size: 13px;
  }
  
  .points {
    text-align: center;
    font-weight: 700;
    color: white;
  }
`;

const Legend = styled.div`
  display: flex;
  gap: 24px;
  margin-bottom: 16px;
  flex-wrap: wrap;
  
  .item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--fm-text-secondary);
    
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      
      &.advance { background: #10b981; }
      &.uel { background: #f59e0b; }
      &.out { background: #ef4444; }
    }
  }
`;

const BracketContainer = styled.div`
  display: flex;
  gap: 48px;
  overflow-x: auto;
  padding: 24px 0;
`;

const BracketRound = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 200px;
  
  .round-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--fm-text-secondary);
    text-transform: uppercase;
    text-align: center;
    margin-bottom: 8px;
  }
`;

const BracketMatch = styled.div`
  background: rgba(15, 23, 42, 0.5);
  border-radius: 8px;
  padding: 12px;
  border: 1px solid rgba(255,255,255,0.1);
  
  .team {
    display: flex;
    justify-content: space-between;
    padding: 4px 0;
    
    &.winner {
      color: #10b981;
      font-weight: 600;
    }
    
    &.loser {
      color: var(--fm-text-secondary);
    }
  }
  
  .vs {
    text-align: center;
    font-size: 11px;
    color: var(--fm-text-muted);
    margin: 4px 0;
  }
`;

const PrizeCard = styled.div`
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1));
  border: 1px solid rgba(245, 158, 11, 0.3);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
  
  .title {
    font-size: 14px;
    color: var(--fm-text-secondary);
    margin-bottom: 4px;
  }
  
  .amount {
    font-size: 32px;
    font-weight: 700;
    color: #f59e0b;
  }
`;

const EuropeanCompetitions: React.FC = () => {
  const { currentSaveId, season } = useGameStore();
  const [selectedComp, setSelectedComp] = useState<'ucl' | 'uel' | 'uecl'>('ucl');
  const [groups, setGroups] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [competitionCreated, setCompetitionCreated] = useState(false);
  
  const competitions = {
    ucl: { name: 'Champions League', prize: '€2.03B', type: 'champions_league', icon: '🏆' },
    uel: { name: 'Europa League', prize: '€465M', type: 'europa_league', icon: '🥈' },
    uecl: { name: 'Conference League', prize: '€235M', type: 'conference_league', icon: '🥉' },
  };
  
  const handleCreateCompetition = async () => {
    if (!currentSaveId) return;
    
    setIsLoading(true);
    const comp = competitions[selectedComp];
    
    const response = await api.autoGenerateEuropeanComp(
      currentSaveId,
      season,
      new Date().toISOString(),
      comp.type
    );
    
    if (response.data) {
      setCompetitionCreated(true);
      // Fetch groups if created
      // fetchGroups(response.data.competitionId);
    }
    
    setIsLoading(false);
  };
  
  // Mock data for UI demonstration
  const mockGroups = [
    {
      name: 'A',
      standings: [
        { position: 1, clubName: 'Manchester City', played: 6, won: 4, drawn: 2, lost: 0, goalsFor: 18, goalsAgainst: 7, points: 14 },
        { position: 2, clubName: 'Paris Saint-Germain', played: 6, won: 3, drawn: 2, lost: 1, goalsFor: 14, goalsAgainst: 8, points: 11 },
        { position: 3, clubName: 'RB Leipzig', played: 6, won: 2, drawn: 1, lost: 3, goalsFor: 9, goalsAgainst: 12, points: 7 },
        { position: 4, clubName: 'Young Boys', played: 6, won: 0, drawn: 1, lost: 5, goalsFor: 4, goalsAgainst: 18, points: 1 },
      ]
    },
    {
      name: 'B',
      standings: [
        { position: 1, clubName: 'Real Madrid', played: 6, won: 5, drawn: 1, lost: 0, goalsFor: 16, goalsAgainst: 5, points: 16 },
        { position: 2, clubName: 'Arsenal', played: 6, won: 4, drawn: 1, lost: 1, goalsFor: 15, goalsAgainst: 6, points: 13 },
        { position: 3, clubName: 'Sevilla', played: 6, won: 1, drawn: 2, lost: 3, goalsFor: 8, goalsAgainst: 12, points: 5 },
        { position: 4, clubName: 'PSV Eindhoven', played: 6, won: 0, drawn: 2, lost: 4, goalsFor: 5, goalsAgainst: 21, points: 2 },
      ]
    },
    {
      name: 'C',
      standings: [
        { position: 1, clubName: 'Bayern Munich', played: 6, won: 5, drawn: 1, lost: 0, goalsFor: 12, goalsAgainst: 6, points: 16 },
        { position: 2, clubName: 'Copenhagen', played: 6, won: 2, drawn: 2, lost: 2, goalsFor: 8, goalsAgainst: 8, points: 8 },
        { position: 3, clubName: 'Galatasaray', played: 6, won: 1, drawn: 2, lost: 3, goalsFor: 10, goalsAgainst: 13, points: 5 },
        { position: 4, clubName: 'Manchester United', played: 6, won: 1, drawn: 1, lost: 4, goalsFor: 12, goalsAgainst: 15, points: 4 },
      ]
    },
    {
      name: 'D',
      standings: [
        { position: 1, clubName: 'Inter Milan', played: 6, won: 3, drawn: 3, lost: 0, goalsFor: 8, goalsAgainst: 5, points: 12 },
        { position: 2, clubName: 'Real Sociedad', played: 6, won: 3, drawn: 3, lost: 0, goalsFor: 7, goalsAgainst: 2, points: 12 },
        { position: 3, clubName: 'Benfica', played: 6, won: 1, drawn: 1, lost: 4, goalsFor: 7, goalsAgainst: 11, points: 4 },
        { position: 4, clubName: 'RB Salzburg', played: 6, won: 1, drawn: 1, lost: 4, goalsFor: 4, goalsAgainst: 8, points: 4 },
      ]
    },
  ];
  
  return (
    <Container>
      <Header>
        <h1>🌍 European Competitions</h1>
        <p>Manage your club's European campaign</p>
      </Header>
      
      <CompetitionSelector>
        {(Object.keys(competitions) as Array<keyof typeof competitions>).map((key) => (
          <CompButton
            key={key}
            active={selectedComp === key}
            type={key}
            onClick={() => setSelectedComp(key)}
          >
            <span className="logo">{competitions[key].icon}</span>
            <div className="info">
              <div className="name">{competitions[key].name}</div>
              <div className="prize">Prize Pool: {competitions[key].prize}</div>
            </div>
          </CompButton>
        ))}
      </CompetitionSelector>
      
      <PrizeCard>
        <div className="title">Champions League Prize Money</div>
        <div className="amount">€20M - €85M</div>
        <div style={{ color: 'var(--fm-text-secondary)', fontSize: 14, marginTop: 8 }}>
          Winner receives €20M + group stage performance bonuses
        </div>
      </PrizeCard>
      
      {!competitionCreated ? (
        <Card>
          <CardTitle>🏁 Start New Competition</CardTitle>
          <p style={{ color: 'var(--fm-text-secondary)', marginBottom: 16 }}>
            Generate the {competitions[selectedComp].name} for season {season}. 
            This will automatically qualify clubs based on league position and perform the group stage draw.
          </p>
          <ActionButton onClick={handleCreateCompetition} disabled={isLoading}>
            {isLoading ? 'Creating...' : `Generate ${competitions[selectedComp].name}`}
          </ActionButton>
        </Card>
      ) : (
        <>
          <Card>
            <CardTitle>📊 Group Stage Standings</CardTitle>
            <Legend>
              <div className="item">
                <div className="dot advance"></div>
                <span>Advance to Round of 16</span>
              </div>
              <div className="item">
                <div className="dot uel"></div>
                <span>Drop to Europa League</span>
              </div>
              <div className="item">
                <div className="dot out"></div>
                <span>Eliminated</span>
              </div>
            </Legend>
            
            <GroupsGrid>
              {mockGroups.map((group) => (
                <GroupCard key={group.name}>
                  <GroupHeader>Group {group.name}</GroupHeader>
                  {group.standings.map((team: any) => (
                    <StandingRow key={team.clubName} position={team.position}>
                      <span className="pos">{team.position}</span>
                      <span className="team">{team.clubName}</span>
                      <span className="stat">{team.played}</span>
                      <span className="stat">{team.goalsFor}:{team.goalsAgainst}</span>
                      <span className="stat">{team.goalsFor - team.goalsAgainst > 0 ? '+' : ''}{team.goalsFor - team.goalsAgainst}</span>
                      <span className="stat">{team.points}</span>
                      <span className="points">{team.points}</span>
                    </StandingRow>
                  ))}
                </GroupCard>
              ))}
            </GroupsGrid>
          </Card>
          
          <Card>
            <CardTitle>🏆 Knockout Stage</CardTitle>
            <BracketContainer>
              <BracketRound>
                <div className="round-title">Round of 16</div>
                <BracketMatch>
                  <div className="team winner">Man City 3-1</div>
                  <div className="vs">vs</div>
                  <div className="team loser">Copenhagen</div>
                </BracketMatch>
                <BracketMatch>
                  <div className="team">Real Madrid vs</div>
                  <div className="team">RB Leipzig</div>
                </BracketMatch>
                <BracketMatch>
                  <div className="team">Bayern Munich vs</div>
                  <div className="team">Lazio</div>
                </BracketMatch>
                <BracketMatch>
                  <div className="team">Arsenal vs</div>
                  <div className="team">Porto</div>
                </BracketMatch>
              </BracketRound>
              
              <BracketRound>
                <div className="round-title">Quarter-finals</div>
                <BracketMatch>
                  <div className="team">Man City vs</div>
                  <div className="team">Real Madrid</div>
                </BracketMatch>
                <BracketMatch>
                  <div className="team">Bayern Munich vs</div>
                  <div className="team">Arsenal</div>
                </BracketMatch>
              </BracketRound>
              
              <BracketRound>
                <div className="round-title">Semi-finals</div>
                <BracketMatch>
                  <div className="team">TBD vs</div>
                  <div className="team">TBD</div>
                </BracketMatch>
              </BracketRound>
              
              <BracketRound>
                <div className="round-title">Final</div>
                <BracketMatch>
                  <div className="team">TBD vs</div>
                  <div className="team">TBD</div>
                </BracketMatch>
              </BracketRound>
            </BracketContainer>
          </Card>
        </>
      )}
    </Container>
  );
};

export default EuropeanCompetitions;
