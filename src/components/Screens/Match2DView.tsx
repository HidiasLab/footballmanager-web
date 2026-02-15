import React, { useState, useEffect, useRef } from 'react';
import styled from 'styled-components';
import { useGameStore } from '../../store/gameStore';
import { api } from '../../api/client';

const Container = styled.div`
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  min-height: 100vh;
`;

const Scoreboard = styled.div`
  display: flex;
  align-items: center;
  gap: 30px;
  background: linear-gradient(135deg, #1a1f2e, #252b3d);
  padding: 20px 40px;
  border-radius: 16px;
  margin-bottom: 20px;
  border: 1px solid rgba(255,255,255,0.1);
  
  .team {
    text-align: center;
    
    .name {
      color: white;
      font-size: 20px;
      font-weight: 700;
    }
    
    .color {
      width: 40px;
      height: 4px;
      border-radius: 2px;
      margin: 8px auto;
    }
  }
  
  .score {
    font-size: 56px;
    font-weight: 800;
    color: white;
  }
`;

const PitchContainer = styled.div`
  background: #1a3d1a;
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.6);
  border: 2px solid #2d5a27;
`;

const Controls = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 20px;
  padding: 16px 24px;
  background: rgba(30, 41, 59, 0.8);
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.1);
`;

const Button = styled.button`
  padding: 12px 28px;
  background: ${props => props.disabled ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #3b82f6, #2563eb)'};
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 16px;
  cursor: ${props => props.disabled ? 'not-allowed' : 'pointer'};
  transition: all 0.2s;
  
  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(59,130,246,0.4);
  }
`;

const Timeline = styled.div`
  width: 500px;
  height: 10px;
  background: rgba(255,255,255,0.1);
  border-radius: 5px;
  position: relative;
  cursor: pointer;
  overflow: hidden;
  
  .fill {
    height: 100%;
    background: linear-gradient(90deg, #3b82f6, #10b981);
    border-radius: 5px;
    transition: width 0.1s linear;
  }
  
  .event {
    position: absolute;
    top: 0;
    width: 3px;
    height: 100%;
    transform: translateX(-50%);
  }
`;

const Commentary = styled.div`
  margin-top: 16px;
  padding: 16px 24px;
  background: rgba(0,0,0,0.3);
  border-radius: 8px;
  border-left: 4px solid #3b82f6;
  max-width: 916px;
  
  .label {
    font-size: 12px;
    color: rgba(255,255,255,0.5);
    text-transform: uppercase;
    margin-bottom: 4px;
  }
  
  .text {
    color: white;
    font-size: 16px;
    font-style: italic;
  }
`;

const Match2DView: React.FC = () => {
  const { lastMatchResult, currentSaveId } = useGameStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [simulation, setSimulation] = useState<any>(null);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>({});
  const animationRef = useRef<number>();
  const [commentary, setCommentary] = useState('Match loading...');
  
  const width = 900;
  const height = 600;
  
  // Load simulation data
  useEffect(() => {
    console.log('2D View mounted');
    console.log('lastMatchResult:', lastMatchResult);
    console.log('currentSaveId:', currentSaveId);
    
    setDebugInfo({
      hasLastMatch: !!lastMatchResult,
      matchId: lastMatchResult?.match?.id,
      saveId: currentSaveId,
    });
    
    if (!lastMatchResult?.match?.id) {
      setLoading(false);
      setError('No match result found. Play a match first!');
      return;
    }
    
    if (!currentSaveId) {
      setLoading(false);
      setError('No save ID found.');
      return;
    }
    
    const loadSim = async () => {
      try {
        console.log('Loading simulation for match:', lastMatchResult.match.id);
        const response = await api.getMatchSimulation(currentSaveId, lastMatchResult.match.id);
        console.log('Simulation response:', response);
        
        if (response.data) {
          setSimulation(response.data);
          setLoading(false);
          setCommentary('Kickoff! The match begins...');
        } else {
          setError('No simulation data returned');
          setLoading(false);
        }
      } catch (err: any) {
        console.error('Error loading simulation:', err);
        setError(err.message || 'Error loading match simulation');
        setLoading(false);
      }
    };
    
    loadSim();
  }, [lastMatchResult, currentSaveId]);
  
  // Draw frame
  useEffect(() => {
    if (!simulation) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const frame = simulation.frames[currentFrame];
    if (!frame) return;
    
    drawPitch(ctx);
    drawFrame(ctx, frame, simulation.match);
    
    // Update commentary
    if (frame.events && frame.events.length > 0) {
      const event = frame.events[0];
      if (event.type === 'goal') setCommentary(`⚽ GOAL! ${event.description}`);
      else if (event.type === 'shot') setCommentary(`🎯 Shot by ${event.player}!`);
      else if (event.type === 'pass') setCommentary(`↔️ Pass from ${event.from} to ${event.to}`);
    } else {
      const team = frame.possession === 'home' ? simulation.match.homeTeam.name : simulation.match.awayTeam.name;
      if (frame.ball.vx > 2) setCommentary(`${team} pushing forward with a quick attack...`);
      else if (frame.ball.vx > 0.5) setCommentary(`${team} building play from the back...`);
      else setCommentary(`Players battling for possession in midfield...`);
    }
  }, [simulation, currentFrame]);
  
  // Animation loop
  useEffect(() => {
    if (!isPlaying || !simulation) return;
    
    const animate = () => {
      setCurrentFrame(prev => {
        if (prev >= simulation.frames.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
      animationRef.current = requestAnimationFrame(animate);
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, simulation]);
  
  const drawPitch = (ctx: CanvasRenderingContext2D) => {
    // Background
    ctx.fillStyle = '#2d5a27';
    ctx.fillRect(0, 0, width, height);
    
    // Grass stripes
    ctx.fillStyle = '#367c30';
    for (let i = 0; i < width; i += 60) {
      ctx.fillRect(i, 0, 30, height);
    }
    
    const scaleX = width / 105;
    const scaleY = height / 68;
    
    // Lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    
    // Border
    ctx.strokeRect(0, 0, width, height);
    
    // Center line
    ctx.beginPath();
    ctx.moveTo(width/2, 0);
    ctx.lineTo(width/2, height);
    ctx.stroke();
    
    // Center circle
    ctx.beginPath();
    ctx.arc(width/2, height/2, 9.15 * scaleX, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width/2, height/2, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    
    // Penalty areas
    ctx.strokeRect(0, (height - 40.32 * scaleY) / 2, 16.5 * scaleX, 40.32 * scaleY);
    ctx.strokeRect(width - 16.5 * scaleX, (height - 40.32 * scaleY) / 2, 16.5 * scaleX, 40.32 * scaleY);
    
    // Goals
    ctx.strokeRect(-4, (height - 7.32 * scaleY) / 2, 4, 7.32 * scaleY);
    ctx.strokeRect(width, (height - 7.32 * scaleY) / 2, 4, 7.32 * scaleY);
    
    // Penalty spots
    ctx.beginPath();
    ctx.arc(11 * scaleX, height/2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width - 11 * scaleX, height/2, 5, 0, Math.PI * 2);
    ctx.fill();
  };
  
  const drawFrame = (ctx: CanvasRenderingContext2D, frame: any, match: any) => {
    const scaleX = width / 105;
    const scaleY = height / 68;
    
    // Draw ball trail
    if (frame.ball.vx !== 0 || frame.ball.vy !== 0) {
      const gradient = ctx.createLinearGradient(
        frame.ball.x * scaleX, frame.ball.y * scaleY,
        (frame.ball.x - frame.ball.vx) * scaleX, (frame.ball.y - frame.ball.vy) * scaleY
      );
      gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      
      ctx.beginPath();
      ctx.moveTo(frame.ball.x * scaleX, frame.ball.y * scaleY);
      ctx.lineTo((frame.ball.x - frame.ball.vx * 2) * scaleX, (frame.ball.y - frame.ball.vy * 2) * scaleY);
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    // Draw players
    frame.players.forEach((player: any) => {
      const x = player.x * scaleX;
      const y = player.y * scaleY;
      const isHome = player.team === 'home';
      const color = isHome ? match.homeTeam.color : match.awayTeam.color;
      
      // Shadow
      ctx.beginPath();
      ctx.ellipse(x, y + 10, 10, 4, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill();
      
      // Player body
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = player.hasBall ? 3 : 2;
      ctx.stroke();
      
      // Number
      ctx.fillStyle = 'white';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(player.number.toString(), x, y);
      
      // Highlight ball carrier
      if (player.hasBall) {
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    
    // Draw ball
    const ballX = frame.ball.x * scaleX;
    const ballY = frame.ball.y * scaleY;
    
    // Ball shadow
    ctx.beginPath();
    ctx.ellipse(ballX, ballY + 6, 6, 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fill();
    
    // Ball
    ctx.beginPath();
    ctx.arc(ballX, ballY, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // Ball pattern
    ctx.beginPath();
    ctx.arc(ballX, ballY, 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#666';
    ctx.stroke();
    
    // Possession indicator
    ctx.beginPath();
    ctx.arc(frame.possession === 'home' ? 30 : width - 30, 30, 10, 0, Math.PI * 2);
    ctx.fillStyle = frame.possession === 'home' ? match.homeTeam.color : match.awayTeam.color;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  
  if (loading) {
    return (
      <Container>
        <h1 style={{ color: 'white' }}>⚽ Loading Match...</h1>
        <pre style={{ color: 'rgba(255,255,255,0.6)', marginTop: '20px', fontSize: '12px' }}>
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <h1 style={{ color: 'white', marginBottom: '20px' }}>⚽ 2D Match View</h1>
        <p style={{ color: '#ef4444', marginBottom: '10px' }}>Error: {error}</p>
        <pre style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', background: 'rgba(0,0,0,0.3)', padding: '10px', borderRadius: '8px' }}>
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </Container>
    );
  }

  if (!simulation) {
    return (
      <Container>
        <h1 style={{ color: 'white', marginBottom: '20px' }}>⚽ 2D Match View</h1>
        <p style={{ color: 'rgba(255,255,255,0.6)' }}>No match data available.</p>
        <p style={{ color: 'rgba(255,255,255,0.4)', marginTop: '10px' }}>
          Play a match first to see the 2D replay.
        </p>
        <pre style={{ color: 'rgba(255,255,255,0.4)', marginTop: '20px', fontSize: '12px' }}>
          {JSON.stringify(debugInfo, null, 2)}
        </pre>
      </Container>
    );
  }
  
  const { match } = simulation;
  const progress = simulation ? (currentFrame / simulation.frames.length) * 100 : 0;
  const minute = Math.floor(currentFrame / 5);
  
  return (
    <Container>
      <Scoreboard>
        <div className="team">
          <div className="name">{match.homeTeam.name}</div>
          <div className="color" style={{ background: match.homeTeam.color }} />
        </div>
        <div className="score">{match.score.home} - {match.score.away}</div>
        <div className="team">
          <div className="name">{match.awayTeam.name}</div>
          <div className="color" style={{ background: match.awayTeam.color }} />
        </div>
      </Scoreboard>
      
      <PitchContainer>
        <canvas ref={canvasRef} width={width} height={height} />
      </PitchContainer>
      
      <Controls>
        <Button onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? '⏸️ Pause' : '▶️ Play'}
        </Button>
        
        <Timeline onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          setCurrentFrame(Math.floor(pct * simulation.frames.length));
          setIsPlaying(false);
        }}>
          <div className="fill" style={{ width: `${progress}%` }} />
          {simulation.events?.map((event: any, idx: number) => (
            <div
              key={idx}
              className="event"
              style={{
                left: `${(event.minute / 90) * 100}%`,
                background: event.type === 'goal' ? '#10b981' : '#f59e0b'
              }}
            />
          ))}
        </Timeline>
        
        <span style={{ color: 'white', fontWeight: 'bold', fontSize: '20px' }}>
          {minute}'
        </span>
      </Controls>
      
      <Commentary>
        <div className="label">Live Commentary</div>
        <div className="text">{commentary}</div>
      </Commentary>
    </Container>
  );
};

export default Match2DView;
