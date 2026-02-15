import React from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { format } from 'date-fns';

const TopBarContainer = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: rgba(30, 41, 59, 0.8);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--fm-border);
`;

const DateInfo = styled.div`
  display: flex;
  flex-direction: column;
  
  .date {
    font-size: 18px;
    font-weight: 600;
    color: var(--fm-text-primary);
  }
  
  .season {
    font-size: 12px;
    color: var(--fm-text-muted);
  }
`;

const GameWeek = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  border-radius: var(--radius-md);
  font-weight: 600;
  font-size: 14px;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Button = styled.button`
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-md);
  background: var(--fm-bg-tertiary);
  color: var(--fm-text-primary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: var(--fm-primary);
  }
  
  &.primary {
    background: linear-gradient(135deg, #10b981, #059669);
    
    &:hover {
      box-shadow: 0 0 20px rgba(16, 185, 129, 0.3);
    }
  }
`;

const TopBar: React.FC = () => {
  const { currentDate, gameWeek, season, advanceDate } = useGameStore();
  
  return (
    <TopBarContainer>
      <DateInfo>
        <div className="date">{format(currentDate, 'EEEE, MMMM do, yyyy')}</div>
        <div className="season">Season {season}</div>
      </DateInfo>
      
      <GameWeek>
        <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
        </svg>
        Game Week {gameWeek}
      </GameWeek>
      
      <Actions>
        <Button onClick={() => advanceDate(1)}>
          Next Day
        </Button>
        <Button className="primary" onClick={() => advanceDate(7)}>
          Continue
        </Button>
      </Actions>
    </TopBarContainer>
  );
};

export default TopBar;
