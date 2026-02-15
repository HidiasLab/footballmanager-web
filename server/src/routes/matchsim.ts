import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, matches, clubs, players } from '../db';
import { eq, and } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Football match states
const MATCH_STATES = {
  KICKOFF: 'kickoff',
  OPEN_PLAY: 'open_play',
  ATTACKING: 'attacking',
  DEFENDING: 'defending',
  SET_PIECE: 'set_piece',
  GOAL: 'goal',
};

// Generate realistic match simulation with proper physics
router.get('/simulate/:matchId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, matchId } = req.params;
    
    const match = await db.query.matches.findFirst({
      where: and(eq(matches.id, matchId), eq(matches.saveId, saveId)),
    });
    
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    
    // Get players
    const homePlayers = await db.query.players.findMany({
      where: eq(players.clubId, match.homeClubId),
      limit: 11,
    });
    
    const awayPlayers = await db.query.players.findMany({
      where: eq(players.clubId, match.awayClubId),
      limit: 11,
    });
    
    const events = JSON.parse(match.events || '[]');
    
    // Generate realistic simulation
    const simulation = generateRealisticSimulation(
      match,
      homePlayers,
      awayPlayers,
      events
    );
    
    res.json({
      match: {
        id: match.id,
        homeTeam: { 
          id: match.homeClubId, 
          name: match.homeClubName, 
          color: '#ef4444'
        },
        awayTeam: { 
          id: match.awayClubId, 
          name: match.awayClubName, 
          color: '#3b82f6'
        },
        score: { home: match.homeGoals || 0, away: match.awayGoals || 0 },
      },
      frames: simulation.frames,
      events: simulation.events,
    });
  } catch (error) {
    console.error('Simulation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function generateRealisticSimulation(match: any, homePlayers: any[], awayPlayers: any[], matchEvents: any[]) {
  const frames = [];
  const fps = 5; // 5 frames per minute = 450 frames total
  const totalFrames = 90 * fps;
  
  // Initialize squads
  const homeSquad = homePlayers.map((p, i) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    number: i + 1,
    team: 'home',
    x: 0, y: 0,
    role: getPlayerRole(p.position),
  }));
  
  const awaySquad = awayPlayers.map((p, i) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    number: i + 1,
    team: 'away',
    x: 0, y: 0,
    role: getPlayerRole(p.position),
  }));
  
  // Ball state
  let ball = {
    x: 52.5,
    y: 34,
    vx: 0,
    vy: 0,
    carrier: null as any,
    lastCarrier: null as any,
  };
  
  // Game state
  let possession: 'home' | 'away' = Math.random() > 0.5 ? 'home' : 'away';
  let attackPhase: 'build_up' | 'progression' | 'final_third' | 'shot' = 'build_up';
  let frameEvents: any[] = [];
  
  // Formation positions
  const formations = {
    home: getFormationPositions('4-3-3', 'home'),
    away: getFormationPositions('4-3-3', 'away'),
  };
  
  for (let frame = 0; frame <= totalFrames; frame++) {
    const minute = Math.floor(frame / fps);
    const second = (frame % fps) * 12;
    
    // Check for match events
    const matchEvent = matchEvents.find((e: any) => 
      e.minute === minute && e.second >= second && e.second < second + 12
    );
    
    // Update ball physics
    updateBallPhysics(ball);
    
    // Determine ball carrier
    const carrier = findBallCarrier(ball, possession === 'home' ? homeSquad : awaySquad);
    if (carrier && carrier !== ball.carrier) {
      ball.lastCarrier = ball.carrier;
      ball.carrier = carrier;
      possession = carrier.team;
    }
    
    // AI Decision making
    if (ball.carrier) {
      // Carrier has ball - decide what to do
      const decision = makeCarrierDecision(ball.carrier, ball, possession, formations);
      
      if (decision.type === 'pass') {
        // Execute pass
        const target = decision.target;
        const passSpeed = 15 + Math.random() * 10;
        const dx = target.x - ball.x;
        const dy = target.y - ball.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        ball.vx = (dx / dist) * passSpeed;
        ball.vy = (dy / dist) * passSpeed;
        ball.carrier = null;
        
        frameEvents.push({
          frame,
          type: 'pass',
          from: ball.lastCarrier?.name,
          to: target.name,
          team: possession,
        });
      } else if (decision.type === 'dribble') {
        // Move with ball
        ball.vx = decision.vx * 0.5;
        ball.vy = decision.vy * 0.5;
        ball.x += ball.vx * 0.2;
        ball.y += ball.vy * 0.2;
      } else if (decision.type === 'shoot') {
        // Shoot at goal
        const goalX = possession === 'home' ? 105 : 0;
        const goalY = 34 + (Math.random() - 0.5) * 7;
        const dx = goalX - ball.x;
        const dy = goalY - ball.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const shotSpeed = 25 + Math.random() * 15;
        
        ball.vx = (dx / dist) * shotSpeed;
        ball.vy = (dy / dist) * shotSpeed;
        ball.carrier = null;
        
        frameEvents.push({
          frame,
          type: 'shot',
          player: ball.lastCarrier?.name,
          team: possession,
        });
      }
    }
    
    // Update player positions
    updatePlayerPositions(homeSquad, awaySquad, ball, possession, formations, frame);
    
    // Handle match events
    if (matchEvent) {
      if (matchEvent.type === 'goal') {
        // Ball in net
        ball.x = matchEvent.team === 'home' ? 100 : 5;
        ball.y = 34;
        ball.vx = 0;
        ball.vy = 0;
      }
      
      frameEvents.push({
        frame,
        type: matchEvent.type,
        player: matchEvent.player,
        team: matchEvent.team,
        description: matchEvent.description,
      });
    }
    
    // Create frame
    frames.push({
      frame,
      minute,
      second,
      ball: { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy },
      possession,
      players: [
        ...homeSquad.map(p => ({ ...p, hasBall: p.id === ball.carrier?.id })),
        ...awaySquad.map(p => ({ ...p, hasBall: p.id === ball.carrier?.id })),
      ],
      events: frameEvents.filter(e => e.frame === frame),
    });
    
    // Clear frame events for next frame
    frameEvents = [];
  }
  
  return { frames, events: matchEvents };
}

function getPlayerRole(position: string): string {
  if (position === 'GK') return 'goalkeeper';
  if (['DC', 'DCL', 'DCR', 'DL', 'DR'].includes(position)) return 'defender';
  if (['DM', 'MC', 'MR', 'ML'].includes(position)) return 'midfielder';
  if (['AMC', 'AMR', 'AML', 'STC', 'STR', 'STL'].includes(position)) return 'attacker';
  return 'midfielder';
}

function getFormationPositions(formation: string, team: 'home' | 'away') {
  const baseX = team === 'home' ? 26 : 79;
  const dir = team === 'home' ? 1 : -1;
  
  return {
    goalkeeper: { x: team === 'home' ? 5 : 100, y: 34 },
    defenders: [
      { x: baseX, y: 10 },
      { x: baseX, y: 26 },
      { x: baseX, y: 42 },
      { x: baseX, y: 58 },
    ],
    midfielders: [
      { x: baseX + (15 * dir), y: 20 },
      { x: baseX + (15 * dir), y: 34 },
      { x: baseX + (15 * dir), y: 48 },
    ],
    attackers: [
      { x: baseX + (30 * dir), y: 20 },
      { x: baseX + (35 * dir), y: 34 },
      { x: baseX + (30 * dir), y: 48 },
    ],
  };
}

function updateBallPhysics(ball: any) {
  // Apply velocity
  ball.x += ball.vx * 0.1;
  ball.y += ball.vy * 0.1;
  
  // Friction
  ball.vx *= 0.95;
  ball.vy *= 0.95;
  
  // Stop if very slow
  if (Math.abs(ball.vx) < 0.5) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.5) ball.vy = 0;
  
  // Boundaries
  if (ball.x < 0) { ball.x = 0; ball.vx *= -0.5; }
  if (ball.x > 105) { ball.x = 105; ball.vx *= -0.5; }
  if (ball.y < 0) { ball.y = 0; ball.vy *= -0.5; }
  if (ball.y > 68) { ball.y = 68; ball.vy *= -0.5; }
}

function findBallCarrier(ball: any, teamPlayers: any[]) {
  let closest = null;
  let minDist = 3; // Reach distance
  
  for (const player of teamPlayers) {
    const dist = Math.sqrt(
      Math.pow(player.x - ball.x, 2) + 
      Math.pow(player.y - ball.y, 2)
    );
    
    if (dist < minDist) {
      minDist = dist;
      closest = player;
    }
  }
  
  return closest;
}

function makeCarrierDecision(carrier: any, ball: any, possession: string, formations: any) {
  const myFormation = possession === 'home' ? formations.home : formations.away;
  const goalX = possession === 'home' ? 105 : 0;
  const distToGoal = Math.abs(goalX - ball.x);
  
  // Check for shot opportunity
  if (distToGoal < 25 && Math.random() < 0.3) {
    return { type: 'shoot' };
  }
  
  // Find passing options
  const teammates = carrier.team === 'home' ? formations.home : formations.away;
  const targets = [];
  
  // Look for attackers making runs
  teammates.attackers.forEach((pos: any) => {
    if (Math.abs(pos.x - ball.x) < 30 && Math.abs(pos.y - ball.y) < 20) {
      targets.push({ x: pos.x, y: pos.y, name: 'Attacker' });
    }
  });
  
  // Look for midfielders
  teammates.midfielders.forEach((pos: any) => {
    if (Math.abs(pos.x - ball.x) < 20 && pos.x !== carrier.x) {
      targets.push({ x: pos.x, y: pos.y, name: 'Midfielder' });
    }
  });
  
  // Decide: pass or dribble
  if (targets.length > 0 && Math.random() < 0.6) {
    const target = targets[Math.floor(Math.random() * targets.length)];
    return { type: 'pass', target };
  }
  
  // Dribble toward goal
  const dx = goalX - ball.x;
  const dy = (34 - ball.y) * 0.5;
  return { type: 'dribble', vx: dx * 0.1, vy: dy * 0.1 };
}

function updatePlayerPositions(homeSquad: any[], awaySquad: any[], ball: any, possession: string, formations: any, frame: number) {
  const allPlayers = [...homeSquad, ...awaySquad];
  
  allPlayers.forEach(player => {
    const myFormation = player.team === 'home' ? formations.home : formations.away;
    const isMyPossession = player.team === possession;
    const goalDirection = player.team === 'home' ? 1 : -1;
    
    // Get base position based on role
    let basePos;
    if (player.role === 'goalkeeper') {
      basePos = myFormation.goalkeeper;
    } else if (player.role === 'defender') {
      const idx = player.number % 4;
      basePos = myFormation.defenders[idx] || myFormation.defenders[0];
    } else if (player.role === 'midfielder') {
      const idx = player.number % 3;
      basePos = myFormation.midfielders[idx] || myFormation.midfielders[0];
    } else {
      const idx = player.number % 3;
      basePos = myFormation.attackers[idx] || myFormation.attackers[0];
    }
    
    // Adjust based on ball position
    let targetX = basePos.x;
    let targetY = basePos.y;
    
    if (isMyPossession) {
      // Attack - move forward
      if (player.role === 'attacker') {
        targetX = ball.x + (15 * goalDirection);
        targetY = ball.y + (Math.random() - 0.5) * 20;
      } else if (player.role === 'midfielder') {
        targetX = ball.x + (5 * goalDirection);
        targetY = ball.y + (Math.random() - 0.5) * 15;
      }
    } else {
      // Defend - track back
      if (player.role === 'defender') {
        targetX = ball.x - (10 * goalDirection);
      } else if (player.role === 'midfielder') {
        targetX = ball.x - (5 * goalDirection);
      }
    }
    
    // If player has ball, stay with it
    if (player.id === ball.carrier?.id) {
      targetX = ball.x;
      targetY = ball.y;
    }
    
    // Move toward target
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const speed = player.role === 'goalkeeper' ? 0.3 : 0.5;
    
    player.x += dx * 0.1 * speed;
    player.y += dy * 0.1 * speed;
    
    // Keep in bounds
    player.x = Math.max(0, Math.min(105, player.x));
    player.y = Math.max(0, Math.min(68, player.y));
  });
}

export default router;
