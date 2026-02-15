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

const ActionButton = styled.button<{ variant?: 'primary' | 'secondary' }>`
  padding: 12px 24px;
  border-radius: 10px;
  border: none;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
  
  background: ${props => props.variant === 'primary' 
    ? 'linear-gradient(135deg, #f59e0b, #d97706)' 
    : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  }
`;

const CompetitionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
`;

const CompetitionCard = styled.div<{ status: string }>`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid ${props => props.status === 'completed' ? 'rgba(16, 185, 129, 0.5)' : 'var(--fm-border)'};
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    border-color: #f59e0b;
    transform: translateY(-2px);
  }
  
  .trophy {
    font-size: 48px;
    margin-bottom: 16px;
  }
  
  h3 {
    font-size: 20px;
    font-weight: 700;
    color: white;
    margin-bottom: 8px;
  }
  
  .meta {
    font-size: 14px;
    color: var(--fm-text-muted);
    margin-bottom: 16px;
  }
  
  .status {
    display: inline-block;
    padding: 6px 12px;
    border-radius: 20px;
    font-size: 12px;
    font-weight: 600;
    background: ${props => props.status === 'completed' 
      ? 'rgba(16, 185, 129, 0.2)' 
      : 'rgba(245, 158, 11, 0.2)'};
    color: ${props => props.status === 'completed' ? '#10b981' : '#f59e0b'};
  }
`;

const BracketContainer = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 24px;
  border: 1px solid var(--fm-border);
`;

const BracketTitle = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  
  h2 {
    font-size: 20px;
    font-weight: 700;
    color: white;
  }
`;

const RoundSection = styled.div`
  margin-bottom: 32px;
`;

const RoundHeader = styled.h3`
  font-size: 16px;
  font-weight: 600;
  color: white;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--fm-border);
  display: flex;
  align-items: center;
  gap: 8px;
  
  .icon {
    font-size: 20px;
  }
`;

const MatchCard = styled.div<{ isMyMatch: boolean }>`
  background: ${props => props.isMyMatch ? 'rgba(245, 158, 11, 0.1)' : 'rgba(15, 23, 42, 0.5)'};
  border: 1px solid ${props => props.isMyMatch ? 'rgba(245, 158, 11, 0.3)' : 'transparent'};
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const MatchTeams = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  flex: 1;
`;

const TeamDisplay = styled.div<{ isHome: boolean; isWinner?: boolean }>`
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
    color: ${props => props.isWinner ? '#f59e0b' : 'white'};
    font-size: 14px;
  }
`;

const MatchResult = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  
  .score {
    font-size: 18px;
    font-weight: 800;
    color: white;
    background: rgba(15, 23, 42, 0.8);
    padding: 6px 12px;
    border-radius: 8px;
    min-width: 60px;
    text-align: center;
  }
  
  .vs {
    font-size: 12px;
    color: var(--fm-text-muted);
    font-weight: 600;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 60px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  border: 1px solid var(--fm-border);
  
  .icon {
    font-size: 64px;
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

const Modal = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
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

const ModalTitle = styled.h3`
  font-size: 20px;
  font-weight: 700;
  color: white;
  margin-bottom: 20px;
`;

const InputGroup = styled.div`
  margin-bottom: 20px;
  
  label {
    display: block;
    font-size: 14px;
    color: var(--fm-text-secondary);
    margin-bottom: 8px;
  }
  
  input, select {
    width: 100%;
    padding: 12px;
    background: rgba(15, 23, 42, 0.8);
    border: 1px solid var(--fm-border);
    border-radius: 8px;
    color: white;
    font-size: 15px;
    
    &:focus {
      outline: none;
      border-color: #f59e0b;
    }
  }
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 12px;
  margin-top: 24px;
`;

interface CupMatch {
  id: string;
  round: string;
  homeClubId: string;
  homeClubName: string;
  awayClubId: string;
  awayClubName: string;
  homeGoals?: number;
  awayGoals?: number;
  winnerId?: string;
  status: 'scheduled' | 'finished';
}

const CupCompetitions: React.FC = () => {
  const { currentSaveId, currentClub, competitions, loadCompetitions, createCompetition } = useGameStore();
  const [selectedComp, setSelectedComp] = useState<any>(null);
  const [bracket, setBracket] = useState<any>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newCupName, setNewCupName] = useState('');
  const [newCupShortName, setNewCupShortName] = useState('');
  
  useEffect(() => {
    if (currentSaveId) {
      loadCompetitions();
    }
  }, [currentSaveId]);
  
  const loadBracket = async (compId: string) => {
    if (!currentSaveId) return;
    const response = await api.getCupBracket(currentSaveId, compId);
    if (response.data) {
      setBracket(response.data);
      setSelectedComp(response.data.competition);
    }
  };
  
  const handleCreateCup = async () => {
    if (!newCupName || !newCupShortName) return;
    
    const competitionData = {
      name: newCupName,
      shortName: newCupShortName,
      type: 'cup',
      season: '2025-26',
      participantIds: [], // All clubs
    };
    
    await createCompetition(competitionData);
    setIsCreating(false);
    setNewCupName('');
    setNewCupShortName('');
  };
  
  const handleAutoGenerate = async () => {
    if (!currentSaveId || !selectedComp) return;
    
    await api.autoGenerateCup(
      currentSaveId,
      selectedComp.id,
      new Date().toISOString(),
      '2025-26'
    );
    
    await loadBracket(selectedComp.id);
  };
  
  const getRoundIcon = (round: string) => {
    switch (round) {
      case 'Final': return '🏆';
      case 'Semi Final': return '⚔️';
      case 'Quarter Final': return '🎯';
      default: return '📋';
    }
  };
  
  if (!currentClub) {
    return (
      <Container>
        <h1 style={{ color: 'white' }}>Cup Competitions</h1>
        <EmptyState>
          <div className="icon">🏆</div>
          <h3>No Club Selected</h3>
          <p>Please select a club to view cup competitions.</p>
        </EmptyState>
      </Container>
    );
  }
  
  return (
    <Container>
      <Header>
        <h1>🏆 Cup Competitions</h1>
        <ActionButton variant="primary" onClick={() => setIsCreating(true)}>
          + Create New Cup
        </ActionButton>
      </Header>
      
      {competitions.length === 0 ? (
        <EmptyState>
          <div className="icon">🏆</div>
          <h3>No Cup Competitions</h3>
          <p>Create a cup competition to add knockout tournament variety.</p>
          <ActionButton variant="primary" onClick={() => setIsCreating(true)}>
            Create Your First Cup
          </ActionButton>
        </EmptyState>
      ) : (
        <>
          <CompetitionsGrid>
            {competitions.map(comp => (
              <CompetitionCard 
                key={comp.id} 
                status={comp.status}
                onClick={() => loadBracket(comp.id!)}
              >
                <div className="trophy">🏆</div>
                <h3>{comp.name}</h3>
                <div className="meta">
                  {comp.season} • {JSON.parse(comp.participants || '[]').length || 8} teams
                </div>
                <span className="status">
                  {comp.status === 'completed' ? '✓ Completed' : `▶ ${comp.currentRound || 'First Round'}`}
                </span>
              </CompetitionCard>
            ))}
          </CompetitionsGrid>
          
          {selectedComp && bracket && (
            <BracketContainer>
              <BracketTitle>
                <h2>{selectedComp.name} - Bracket</h2>
                {selectedComp.status !== 'completed' && (
                  <ActionButton onClick={handleAutoGenerate}>
                    ⚡ Auto-Generate
                  </ActionButton>
                )}
              </BracketTitle>
              
              {bracket.rounds.map((round: string) => (
                <RoundSection key={round}>
                  <RoundHeader>
                    <span className="icon">{getRoundIcon(round)}</span>
                    {round}
                  </RoundHeader>
                  
                  {bracket.bracket[round]?.map((match: CupMatch) => {
                    const isMyMatch = currentClub && 
                      (match.homeClubId === currentClub.id || match.awayClubId === currentClub.id);
                    const isFinished = match.status === 'finished';
                    
                    return (
                      <MatchCard key={match.id} isMyMatch={!!isMyMatch}>
                        <MatchTeams>
                          <TeamDisplay 
                            isHome={true}
                            isWinner={isFinished && match.winnerId === match.homeClubId}
                          >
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
                          
                          <TeamDisplay 
                            isHome={false}
                            isWinner={isFinished && match.winnerId === match.awayClubId}
                          >
                            <div className="badge">{match.awayClubName.charAt(0)}</div>
                            <span className="name">{match.awayClubName}</span>
                          </TeamDisplay>
                        </MatchTeams>
                        
                        {isMyMatch && !isFinished && (
                          <ActionButton 
                            style={{ padding: '8px 16px', fontSize: '13px' }}
                            onClick={() => window.location.href = '/match/play'}
                          >
                            Play
                          </ActionButton>
                        )}
                      </MatchCard>
                    );
                  })}
                  
                  {!bracket.bracket[round] || bracket.bracket[round].length === 0 ? (
                    <div style={{ color: 'var(--fm-text-muted)', padding: 16, textAlign: 'center' }}>
                      Matches for this round will be generated when the previous round completes.
                    </div>
                  ) : null}
                </RoundSection>
              ))}
            </BracketContainer>
          )}
        </>
      )}
      
      {isCreating && (
        <Modal onClick={() => setIsCreating(false)}>
          <ModalContent onClick={e => e.stopPropagation()}>
            <ModalTitle>Create New Cup Competition</ModalTitle>
            
            <InputGroup>
              <label>Cup Name</label>
              <input
                type="text"
                value={newCupName}
                onChange={(e) => setNewCupName(e.target.value)}
                placeholder="e.g., National Cup"
              />
            </InputGroup>
            
            <InputGroup>
              <label>Short Name</label>
              <input
                type="text"
                value={newCupShortName}
                onChange={(e) => setNewCupShortName(e.target.value)}
                placeholder="e.g., NC"
                maxLength={5}
              />
            </InputGroup>
            
            <ButtonGroup>
              <ActionButton variant="secondary" onClick={() => setIsCreating(false)}>
                Cancel
              </ActionButton>
              <ActionButton variant="primary" onClick={handleCreateCup}>
                Create Cup
              </ActionButton>
            </ButtonGroup>
          </ModalContent>
        </Modal>
      )}
    </Container>
  );
};

export default CupCompetitions;
