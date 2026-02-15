import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { mockClubs } from '../../data/mockData';
import { useGameStore } from '../../store/gameStore';

const Container = styled.div`
  min-height: 100vh;
  padding: 40px;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 48px;
  
  h1 {
    font-size: 48px;
    font-weight: 800;
    background: linear-gradient(135deg, #60a5fa, #a78bfa);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    margin-bottom: 16px;
  }
  
  p {
    font-size: 18px;
    color: var(--fm-text-secondary);
  }
`;

const ClubGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
  max-width: 1400px;
  margin: 0 auto;
`;

const ClubCard = styled.div<{ selected: boolean }>`
  background: ${props => props.selected 
    ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(139, 92, 246, 0.2))' 
    : 'rgba(30, 41, 59, 0.6)'};
  border: 2px solid ${props => props.selected ? '#3b82f6' : 'transparent'};
  border-radius: 20px;
  padding: 24px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
    border-color: ${props => props.selected ? '#3b82f6' : 'rgba(59, 130, 246, 0.3)'};
  }
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 4px;
    background: ${props => props.selected 
      ? 'linear-gradient(90deg, #3b82f6, #8b5cf6)' 
      : 'transparent'};
  }
`;

const ClubHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
`;

const ClubBadge = styled.div<{ color: string }>`
  width: 64px;
  height: 64px;
  border-radius: 16px;
  background: ${props => props.color};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 800;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.2);
`;

const ClubInfo = styled.div`
  flex: 1;
  
  h3 {
    font-size: 20px;
    font-weight: 700;
    color: white;
    margin-bottom: 4px;
  }
  
  .location {
    font-size: 14px;
    color: var(--fm-text-muted);
  }
`;

const ClubStats = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 20px;
`;

const Stat = styled.div`
  background: rgba(15, 23, 42, 0.5);
  padding: 12px;
  border-radius: 12px;
  
  .label {
    font-size: 11px;
    color: var(--fm-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  
  .value {
    font-size: 16px;
    font-weight: 600;
    color: white;
  }
`;

const Reputation = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  
  .stars {
    color: #fbbf24;
    font-size: 14px;
  }
  
  .text {
    font-size: 14px;
    color: var(--fm-text-secondary);
  }
`;

const BudgetBadge = styled.div`
  position: absolute;
  top: 16px;
  right: 16px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
`;

const SelectButton = styled.button`
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 16px;
  
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(59, 130, 246, 0.4);
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const ClubSelect: React.FC = () => {
  const navigate = useNavigate();
  const { setCurrentClub, createSave } = useGameStore();
  const [selectedClub, setSelectedClub] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const handleSelectClub = async (club: typeof mockClubs[0]) => {
    setIsLoading(true);
    setCurrentClub(club);
    
    // Create a new save for this club
    const saveId = await createSave('Career Save', club);
    
    if (saveId) {
      navigate('/dashboard');
    } else {
      alert('Failed to create save. Please try again.');
    }
    
    setIsLoading(false);
  };
  
  return (
    <Container>
      <Header>
        <h1>Choose Your Club</h1>
        <p>Select a team to manage in your career</p>
      </Header>
      
      <ClubGrid>
        {mockClubs.map(club => (
          <ClubCard 
            key={club.id}
            selected={selectedClub === club.id}
            onClick={() => setSelectedClub(club.id)}
          >
            <BudgetBadge>
              £{(club.finances.transferBudget / 1000000).toFixed(0)}M Budget
            </BudgetBadge>
            
            <ClubHeader>
              <ClubBadge color={club.colors.primary}>
                {club.shortName.charAt(0)}
              </ClubBadge>
              <ClubInfo>
                <h3>{club.name}</h3>
                <div className="location">{club.city}, {club.country}</div>
              </ClubInfo>
            </ClubHeader>
            
            <ClubStats>
              <Stat>
                <div className="label">Reputation</div>
                <div className="value">{club.reputation}/100</div>
              </Stat>
              <Stat>
                <div className="label">Stadium</div>
                <div className="value">{club.facilities.stadium.capacity.toLocaleString()}</div>
              </Stat>
              <Stat>
                <div className="label">Squad Size</div>
                <div className="value">{club.squad.length} players</div>
              </Stat>
              <Stat>
                <div className="label">Training</div>
                <div className="value">{club.facilities.training}/100</div>
              </Stat>
            </ClubStats>
            
            <Reputation>
              <span className="stars">{'★'.repeat(Math.floor(club.reputation / 20))}</span>
              <span className="text">World Reputation</span>
            </Reputation>
            
            {selectedClub === club.id && (
              <SelectButton 
                onClick={() => handleSelectClub(club)}
                disabled={isLoading}
              >
                {isLoading ? 'Creating Save...' : `Manage ${club.shortName}`}
              </SelectButton>
            )}
          </ClubCard>
        ))}
      </ClubGrid>
    </Container>
  );
};

export default ClubSelect;
