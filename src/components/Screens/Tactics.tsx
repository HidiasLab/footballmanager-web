import React, { useState } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { Player, Position, Tactics as TacticsType } from '../../types';

const Container = styled.div`
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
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

const TacticsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 400px;
  gap: 24px;
  
  @media (max-width: 1200px) {
    grid-template-columns: 1fr;
  }
`;

const PitchContainer = styled.div`
  background: linear-gradient(180deg, #166534 0%, #14532d 100%);
  border-radius: 16px;
  padding: 24px;
  position: relative;
  min-height: 600px;
  border: 4px solid rgba(255, 255, 255, 0.1);
`;

const Pitch = styled.div`
  width: 100%;
  height: 100%;
  min-height: 550px;
  position: relative;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  
  /* Center circle */
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 100px;
    height: 100px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
  }
  
  /* Center line */
  &::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    right: 0;
    height: 2px;
    background: rgba(255, 255, 255, 0.3);
  }
`;

const PenaltyArea = styled.div<{ side: 'top' | 'bottom' }>`
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 200px;
  height: 80px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-${props => props.side === 'top' ? 'top' : 'bottom'}: none;
  ${props => props.side === 'top' ? 'top: 0;' : 'bottom: 0;'}
`;

const PlayerPosition = styled.div<{ x: number; y: number; selected: boolean }>`
  position: absolute;
  left: ${props => props.x}%;
  top: ${props => props.y}%;
  transform: translate(-50%, -50%);
  width: 60px;
  height: 60px;
  background: ${props => props.selected 
    ? 'linear-gradient(135deg, #f59e0b, #d97706)' 
    : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  border: 3px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 10;
  
  &:hover {
    transform: translate(-50%, -50%) scale(1.1);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
  }
  
  .pos {
    font-size: 10px;
    font-weight: 700;
    color: white;
    opacity: 0.9;
  }
  
  .name {
    font-size: 8px;
    color: white;
    max-width: 50px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const SettingsPanel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Panel = styled.div`
  background: rgba(30, 41, 59, 0.6);
  border-radius: 16px;
  padding: 20px;
  border: 1px solid var(--fm-border);
`;

const PanelTitle = styled.h3`
  font-size: 16px;
  font-weight: 600;
  color: white;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const FormationSelect = styled.select`
  width: 100%;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid var(--fm-border);
  border-radius: 8px;
  color: white;
  font-size: 14px;
  cursor: pointer;
  
  &:focus {
    outline: none;
    border-color: #3b82f6;
  }
`;

const SettingRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid var(--fm-border);
  
  &:last-child {
    border-bottom: none;
  }
  
  .label {
    font-size: 14px;
    color: var(--fm-text-secondary);
  }
`;

const OptionButtons = styled.div`
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  justify-content: flex-end;
`;

const OptionButton = styled.button<{ active: boolean }>`
  padding: 6px 12px;
  border-radius: 6px;
  border: none;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.active 
    ? 'linear-gradient(135deg, #3b82f6, #2563eb)' 
    : 'rgba(255, 255, 255, 0.1)'};
  color: white;
  
  &:hover {
    background: ${props => props.active 
      ? 'linear-gradient(135deg, #2563eb, #1d4ed8)' 
      : 'rgba(255, 255, 255, 0.2)'};
  }
`;

const InstructionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
`;

const InstructionToggle = styled.button<{ active: boolean }>`
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid ${props => props.active ? '#3b82f6' : 'var(--fm-border)'};
  background: ${props => props.active ? 'rgba(59, 130, 246, 0.2)' : 'transparent'};
  color: ${props => props.active ? '#3b82f6' : 'var(--fm-text-secondary)'};
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: left;
  
  &:hover {
    border-color: #3b82f6;
    color: #3b82f6;
  }
`;

const SaveButton = styled.button`
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  margin-top: 8px;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 30px rgba(16, 185, 129, 0.3);
  }
`;

const FormationInfo = styled.div`
  background: rgba(59, 130, 246, 0.1);
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
  
  h4 {
    font-size: 14px;
    color: #3b82f6;
    margin-bottom: 8px;
  }
  
  p {
    font-size: 13px;
    color: var(--fm-text-secondary);
    line-height: 1.5;
  }
`;

const formations: Record<string, { positions: Position[]; description: string }> = {
  '4-3-3': {
    positions: ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MC', 'MC', 'AMR', 'AMC', 'AML'],
    description: 'Balanced formation with width from wingers and solid midfield control.'
  },
  '4-2-3-1': {
    positions: ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'DM', 'AMR', 'AMC', 'AML', 'STC'],
    description: 'Popular modern formation with a strong defensive base and attacking support.'
  },
  '4-4-2': {
    positions: ['GK', 'DR', 'DC', 'DC', 'DL', 'MR', 'MC', 'MC', 'ML', 'STC', 'STC'],
    description: 'Classic formation with two banks of four and strike partnership.'
  },
  '3-5-2': {
    positions: ['GK', 'DC', 'DC', 'DC', 'WBR', 'WBL', 'DM', 'MC', 'MC', 'STC', 'STC'],
    description: 'Wing-backs provide width while three central defenders offer stability.'
  },
  '3-4-2-1': {
    positions: ['GK', 'DC', 'DC', 'DC', 'WBR', 'WBL', 'DM', 'MC', 'AMC', 'AMC', 'STC'],
    description: 'Attacking variant with three at the back and two supporting strikers.'
  },
  '4-1-4-1': {
    positions: ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MR', 'MC', 'MC', 'ML', 'STC'],
    description: 'Defensive solidity with a single pivot and wide midfielders.'
  },
  '4-3-1-2': {
    positions: ['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'MC', 'MC', 'AMC', 'STC', 'STC'],
    description: 'Narrow attacking formation with a trequartista behind two strikers.'
  },
  '5-3-2': {
    positions: ['GK', 'WBR', 'DC', 'DC', 'DC', 'WBL', 'DM', 'MC', 'MC', 'STC', 'STC'],
    description: 'Ultra-defensive with five defenders and counter-attacking potential.'
  }
};

const getFormationPositions = (formation: string): Position[] => {
  return formations[formation]?.positions || formations['4-3-3'].positions;
};

const getPlayerPosition = (index: number, formation: string): { x: number; y: number } => {
  const positions: Record<string, { x: number; y: number }[]> = {
    '4-3-3': [
      { x: 50, y: 92 },  // GK
      { x: 80, y: 75 },  // DR
      { x: 60, y: 78 },  // DC
      { x: 40, y: 78 },  // DC
      { x: 20, y: 75 },  // DL
      { x: 50, y: 60 },  // DM
      { x: 65, y: 55 },  // MC
      { x: 35, y: 55 },  // MC
      { x: 75, y: 30 },  // AMR
      { x: 50, y: 25 },  // AMC
      { x: 25, y: 30 },  // AML
    ],
    '4-2-3-1': [
      { x: 50, y: 92 },
      { x: 80, y: 75 },
      { x: 60, y: 78 },
      { x: 40, y: 78 },
      { x: 20, y: 75 },
      { x: 60, y: 62 },
      { x: 40, y: 62 },
      { x: 75, y: 40 },
      { x: 50, y: 35 },
      { x: 25, y: 40 },
      { x: 50, y: 20 },
    ],
    '4-4-2': [
      { x: 50, y: 92 },
      { x: 80, y: 75 },
      { x: 60, y: 78 },
      { x: 40, y: 78 },
      { x: 20, y: 75 },
      { x: 80, y: 50 },
      { x: 60, y: 52 },
      { x: 40, y: 52 },
      { x: 20, y: 50 },
      { x: 60, y: 20 },
      { x: 40, y: 20 },
    ],
    '3-5-2': [
      { x: 50, y: 92 },
      { x: 70, y: 80 },
      { x: 50, y: 82 },
      { x: 30, y: 80 },
      { x: 85, y: 55 },
      { x: 15, y: 55 },
      { x: 50, y: 60 },
      { x: 65, y: 45 },
      { x: 35, y: 45 },
      { x: 60, y: 20 },
      { x: 40, y: 20 },
    ],
    '3-4-2-1': [
      { x: 50, y: 92 },
      { x: 70, y: 80 },
      { x: 50, y: 82 },
      { x: 30, y: 80 },
      { x: 85, y: 55 },
      { x: 15, y: 55 },
      { x: 50, y: 60 },
      { x: 65, y: 45 },
      { x: 35, y: 45 },
      { x: 60, y: 25 },
      { x: 40, y: 25 },
      { x: 50, y: 15 },
    ],
    '4-1-4-1': [
      { x: 50, y: 92 },
      { x: 80, y: 75 },
      { x: 60, y: 78 },
      { x: 40, y: 78 },
      { x: 20, y: 75 },
      { x: 50, y: 62 },
      { x: 80, y: 45 },
      { x: 60, y: 48 },
      { x: 40, y: 48 },
      { x: 20, y: 45 },
      { x: 50, y: 20 },
    ],
    '4-3-1-2': [
      { x: 50, y: 92 },
      { x: 80, y: 75 },
      { x: 60, y: 78 },
      { x: 40, y: 78 },
      { x: 20, y: 75 },
      { x: 50, y: 62 },
      { x: 65, y: 50 },
      { x: 35, y: 50 },
      { x: 50, y: 35 },
      { x: 60, y: 18 },
      { x: 40, y: 18 },
    ],
    '5-3-2': [
      { x: 50, y: 92 },
      { x: 85, y: 75 },
      { x: 67, y: 80 },
      { x: 50, y: 82 },
      { x: 33, y: 80 },
      { x: 15, y: 75 },
      { x: 50, y: 58 },
      { x: 65, y: 48 },
      { x: 35, y: 48 },
      { x: 60, y: 20 },
      { x: 40, y: 20 },
    ]
  };
  
  const pos = positions[formation]?.[index] || positions['4-3-3'][index];
  return pos || { x: 50, y: 50 };
};

const getBestPlayerForPosition = (players: Player[], position: Position): Player | null => {
  // Filter players who can play this position
  const eligible = players.filter(p => 
    p.position === position || p.secondaryPositions.includes(position)
  );
  
  if (eligible.length === 0) return null;
  
  // Sort by condition, then by relevant attributes
  return eligible.sort((a, b) => {
    if (Math.abs(a.condition - b.condition) > 20) {
      return b.condition - a.condition;
    }
    // Calculate average attribute rating
    const getAvg = (p: Player) => {
      const tech = Object.values(p.attributes.technical);
      const ment = Object.values(p.attributes.mental);
      const phys = Object.values(p.attributes.physical);
      return [...tech, ...ment, ...phys].reduce((s, v) => s + v, 0) / (tech.length + ment.length + phys.length);
    };
    return getAvg(b) - getAvg(a);
  })[0];
};

const instructions = [
  { id: 'play_out_defence', label: 'Play out of defence', icon: '⚽' },
  { id: 'counter_press', label: 'Counter-press', icon: '⚡' },
  { id: 'counter_attack', label: 'Counter-attack', icon: '🏃' },
  { id: 'hold_shape', label: 'Hold shape', icon: '🛡️' },
  { id: 'high_press', label: 'High press', icon: '🔥' },
  { id: 'drop_deeper', label: 'Drop deeper', icon: '📉' },
  { id: 'overlap_left', label: 'Overlap left', icon: '⬅️' },
  { id: 'overlap_right', label: 'Overlap right', icon: '➡️' },
  { id: 'underlap_left', label: 'Underlap left', icon: '↙️' },
  { id: 'underlap_right', label: 'Underlap right', icon: '↘️' },
  { id: 'short_passing', label: 'Short passing', icon: '🔀' },
  { id: 'direct_passing', label: 'Direct passing', icon: '⬆️' },
  { id: 'work_ball_box', label: 'Work ball into box', icon: '🎯' },
  { id: 'cross_early', label: 'Cross early', icon: '✈️' },
  { id: 'run_at_defence', label: 'Run at defence', icon: '💨' },
  { id: 'shoot_on_sight', label: 'Shoot on sight', icon: '🔫' },
];

const Tactics: React.FC = () => {
  const { currentClub, updateTactics } = useGameStore();
  const [selectedFormation, setSelectedFormation] = useState(currentClub?.formation || '4-3-3');
  const [tactics, setTactics] = useState<TacticsType>(currentClub?.tactics || {
    formation: '4-3-3',
    mentality: 'balanced',
    width: 'normal',
    tempo: 'normal',
    pressing: 'normal',
    marking: 'zonal',
    instructions: []
  });
  const [lineUp, setLineUp] = useState<Record<number, Player | null>>({});
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  
  if (!currentClub) {
    return <Container><h1 style={{ color: 'white' }}>No club selected</h1></Container>;
  }
  
  const formationPositions = getFormationPositions(selectedFormation);
  
  // Auto-fill lineup based on best players for positions
  React.useEffect(() => {
    const newLineUp: Record<number, Player | null> = {};
    formationPositions.forEach((pos, index) => {
      // Check if we already have a player in this slot
      if (lineUp[index] && formationPositions[index] === pos) {
        newLineUp[index] = lineUp[index];
      } else {
        // Find best player for this position
        const usedPlayers = Object.values(newLineUp).filter(Boolean).map(p => p!.id);
        const availablePlayers = currentClub.squad.filter(p => !usedPlayers.includes(p.id));
        newLineUp[index] = getBestPlayerForPosition(availablePlayers, pos);
      }
    });
    setLineUp(newLineUp);
  }, [selectedFormation, currentClub.squad]);
  
  const handleFormationChange = (formation: string) => {
    setSelectedFormation(formation);
    setTactics(prev => ({ ...prev, formation }));
  };
  
  const handleTacticChange = (key: keyof TacticsType, value: string) => {
    setTactics(prev => ({ ...prev, [key]: value }));
  };
  
  const toggleInstruction = (instructionId: string) => {
    setTactics(prev => {
      const newInstructions = prev.instructions.includes(instructionId)
        ? prev.instructions.filter(i => i !== instructionId)
        : [...prev.instructions, instructionId];
      return { ...prev, instructions: newInstructions };
    });
  };
  
  const handleSave = () => {
    updateTactics({
      ...tactics,
      formation: selectedFormation
    }, selectedFormation);
    alert('Tactics saved successfully!');
  };
  
  return (
    <Container>
      <Header>
        <h1>Tactics Setup</h1>
        <p>Configure your team's formation, playing style, and match instructions</p>
      </Header>
      
      <TacticsGrid>
        <PitchContainer>
          <Pitch>
            <PenaltyArea side="top" />
            <PenaltyArea side="bottom" />
            {formationPositions.map((pos, index) => {
              const player = lineUp[index];
              const posCoords = getPlayerPosition(index, selectedFormation);
              return (
                <PlayerPosition
                  key={index}
                  x={posCoords.x}
                  y={posCoords.y}
                  selected={selectedSlot === index}
                  onClick={() => setSelectedSlot(selectedSlot === index ? null : index)}
                >
                  <span className="pos">{pos}</span>
                  <span className="name">
                    {player ? `${player.firstName.charAt(0)}. ${player.lastName}` : 'Empty'}
                  </span>
                </PlayerPosition>
              );
            })}
          </Pitch>
        </PitchContainer>
        
        <SettingsPanel>
          <Panel>
            <PanelTitle>📋 Formation</PanelTitle>
            <FormationSelect 
              value={selectedFormation}
              onChange={(e) => handleFormationChange(e.target.value)}
            >
              {Object.keys(formations).map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </FormationSelect>
            <FormationInfo>
              <h4>{formations[selectedFormation]?.description?.split('.')[0]}</h4>
              <p>{formations[selectedFormation]?.description}</p>
            </FormationInfo>
          </Panel>
          
          <Panel>
            <PanelTitle>⚙️ Playing Style</PanelTitle>
            
            <SettingRow>
              <span className="label">Mentality</span>
              <OptionButtons>
                {['very_defensive', 'defensive', 'cautious', 'balanced', 'positive', 'attacking', 'very_attacking'].map(m => (
                  <OptionButton
                    key={m}
                    active={tactics.mentality === m}
                    onClick={() => handleTacticChange('mentality', m)}
                  >
                    {m.replace('_', ' ')}
                  </OptionButton>
                ))}
              </OptionButtons>
            </SettingRow>
            
            <SettingRow>
              <span className="label">Width</span>
              <OptionButtons>
                {['narrow', 'normal', 'wide'].map(w => (
                  <OptionButton
                    key={w}
                    active={tactics.width === w}
                    onClick={() => handleTacticChange('width', w)}
                  >
                    {w}
                  </OptionButton>
                ))}
              </OptionButtons>
            </SettingRow>
            
            <SettingRow>
              <span className="label">Tempo</span>
              <OptionButtons>
                {['much_lower', 'lower', 'normal', 'higher', 'much_higher'].map(t => (
                  <OptionButton
                    key={t}
                    active={tactics.tempo === t}
                    onClick={() => handleTacticChange('tempo', t)}
                  >
                    {t.replace('_', ' ')}
                  </OptionButton>
                ))}
              </OptionButtons>
            </SettingRow>
            
            <SettingRow>
              <span className="label">Pressing</span>
              <OptionButtons>
                {['less_urgent', 'normal', 'more_urgent', 'extremely_urgent'].map(p => (
                  <OptionButton
                    key={p}
                    active={tactics.pressing === p}
                    onClick={() => handleTacticChange('pressing', p)}
                  >
                    {p.replace('_', ' ')}
                  </OptionButton>
                ))}
              </OptionButtons>
            </SettingRow>
            
            <SettingRow>
              <span className="label">Marking</span>
              <OptionButtons>
                {['zonal', 'man', 'mixed'].map(m => (
                  <OptionButton
                    key={m}
                    active={tactics.marking === m}
                    onClick={() => handleTacticChange('marking', m)}
                  >
                    {m}
                  </OptionButton>
                ))}
              </OptionButtons>
            </SettingRow>
          </Panel>
          
          <Panel>
            <PanelTitle>📝 Team Instructions</PanelTitle>
            <InstructionsGrid>
              {instructions.map(inst => (
                <InstructionToggle
                  key={inst.id}
                  active={tactics.instructions.includes(inst.id)}
                  onClick={() => toggleInstruction(inst.id)}
                >
                  {inst.icon} {inst.label}
                </InstructionToggle>
              ))}
            </InstructionsGrid>
          </Panel>
          
          <SaveButton onClick={handleSave}>
            💾 Save Tactics
          </SaveButton>
        </SettingsPanel>
      </TacticsGrid>
    </Container>
  );
};

export default Tactics;
