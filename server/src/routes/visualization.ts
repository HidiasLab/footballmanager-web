import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, matches, clubs, players } from '../db';
import { eq, and } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Pitch dimensions (standard football pitch ratio)
const PITCH = {
  width: 105, // meters
  height: 68, // meters
  margin: 5,
};

// Generate match visualization data
router.get('/visualization/:matchId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, matchId } = req.params;
    
    const match = await db.query.matches.findFirst({
      where: and(eq(matches.id, matchId), eq(matches.saveId, saveId)),
    });
    
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    
    // Get team squads
    const homeClub = await db.query.clubs.findFirst({
      where: eq(clubs.id, match.homeClubId),
    });
    
    const awayClub = await db.query.clubs.findFirst({
      where: eq(clubs.id, match.awayClubId),
    });
    
    const homePlayers = await db.query.players.findMany({
      where: eq(players.clubId, match.homeClubId),
      limit: 11,
    });
    
    const awayPlayers = await db.query.players.findMany({
      where: eq(players.clubId, match.awayClubId),
      limit: 11,
    });
    
    // Parse match events
    const events = JSON.parse(match.events || '[]');
    
    // Generate visualization frames
    const frames = generateMatchFrames(match, homePlayers, awayPlayers, events);
    
    res.json({
      match: {
        id: match.id,
        homeTeam: { id: match.homeClubId, name: match.homeClubName, color: homeClub?.primaryColor || '#ef4444' },
        awayTeam: { id: match.awayClubId, name: match.awayClubName, color: awayClub?.primaryColor || '#3b82f6' },
        score: { home: match.homeGoals || 0, away: match.awayGoals || 0 },
        status: match.status,
      },
      pitch: PITCH,
      frames,
      totalFrames: frames.length,
      events: events.map((e: any) => ({
        minute: e.minute,
        type: e.type,
        team: e.team,
        player: e.player,
        description: e.description,
      })),
    });
  } catch (error) {
    console.error('Get visualization error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate live match data (for ongoing matches)
router.get('/live/:matchId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, matchId } = req.params;
    const { minute } = req.query;
    
    const match = await db.query.matches.findFirst({
      where: and(eq(matches.id, matchId), eq(matches.saveId, saveId)),
    });
    
    if (!match) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    
    // Generate current state based on minute
    const currentMinute = Number(minute) || 0;
    
    // Get ball position and player positions for this minute
    const state = generateMinuteState(match, currentMinute);
    
    res.json({
      minute: currentMinute,
      score: { home: match.homeGoals || 0, away: match.awayGoals || 0 },
      state,
      possession: match.homePossession || 50,
    });
  } catch (error) {
    console.error('Get live match error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to generate match frames
function generateMatchFrames(match: any, homePlayers: any[], awayPlayers: any[], events: any[]) {
  const frames = [];
  const totalMinutes = 90;
  
  // Initialize player positions based on formation
  const homePositions = getFormationPositions(match.homeFormation || '4-3-3', 'home');
  const awayPositions = getFormationPositions(match.awayFormation || '4-3-3', 'away');
  
  for (let minute = 0; minute <= totalMinutes; minute++) {
    const frame: any = {
      minute,
      ballPosition: getBallPosition(minute, events),
      players: [],
      event: null,
    };
    
    // Check if there's an event at this minute
    const event = events.find((e: any) => e.minute === minute);
    if (event) {
      frame.event = event;
    }
    
    // Position home players
    homePlayers.forEach((player, idx) => {
      const basePos = homePositions[idx] || { x: 30, y: 34 };
      frame.players.push({
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        number: idx + 1,
        team: 'home',
        position: player.position,
        x: basePos.x + (Math.random() * 10 - 5),
        y: basePos.y + (Math.random() * 10 - 5),
      });
    });
    
    // Position away players
    awayPlayers.forEach((player, idx) => {
      const basePos = awayPositions[idx] || { x: 75, y: 34 };
      frame.players.push({
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        number: idx + 1,
        team: 'away',
        position: player.position,
        x: basePos.x + (Math.random() * 10 - 5),
        y: basePos.y + (Math.random() * 10 - 5),
      });
    });
    
    frames.push(frame);
  }
  
  return frames;
}

// Get formation positions
function getFormationPositions(formation: string, team: 'home' | 'away') {
  const baseX = team === 'home' ? 20 : 85;
  const mirror = team === 'home' ? 1 : -1;
  
  const formations: Record<string, Array<{x: number, y: number}>> = {
    '4-3-3': [
      { x: baseX - (15 * mirror), y: 34 }, // GK
      { x: baseX - (5 * mirror), y: 10 }, // DL
      { x: baseX - (5 * mirror), y: 28 }, // DCL
      { x: baseX - (5 * mirror), y: 40 }, // DCR
      { x: baseX - (5 * mirror), y: 58 }, // DR
      { x: baseX + (5 * mirror), y: 20 }, // ML
      { x: baseX + (5 * mirror), y: 34 }, // MC
      { x: baseX + (5 * mirror), y: 48 }, // MR
      { x: baseX + (15 * mirror), y: 15 }, // AML
      { x: baseX + (15 * mirror), y: 34 }, // STC
      { x: baseX + (15 * mirror), y: 53 }, // AMR
    ],
    '4-4-2': [
      { x: baseX - (15 * mirror), y: 34 },
      { x: baseX - (5 * mirror), y: 10 },
      { x: baseX - (5 * mirror), y: 28 },
      { x: baseX - (5 * mirror), y: 40 },
      { x: baseX - (5 * mirror), y: 58 },
      { x: baseX + (5 * mirror), y: 12 },
      { x: baseX + (5 * mirror), y: 26 },
      { x: baseX + (5 * mirror), y: 42 },
      { x: baseX + (5 * mirror), y: 56 },
      { x: baseX + (15 * mirror), y: 28 },
      { x: baseX + (15 * mirror), y: 40 },
    ],
    '3-5-2': [
      { x: baseX - (15 * mirror), y: 34 },
      { x: baseX - (5 * mirror), y: 20 },
      { x: baseX - (5 * mirror), y: 34 },
      { x: baseX - (5 * mirror), y: 48 },
      { x: baseX + (5 * mirror), y: 10 },
      { x: baseX + (5 * mirror), y: 24 },
      { x: baseX + (5 * mirror), y: 44 },
      { x: baseX + (5 * mirror), y: 58 },
      { x: baseX + (5 * mirror), y: 34 },
      { x: baseX + (15 * mirror), y: 28 },
      { x: baseX + (15 * mirror), y: 40 },
    ],
    '5-3-2': [
      { x: baseX - (15 * mirror), y: 34 },
      { x: baseX - (5 * mirror), y: 8 },
      { x: baseX - (5 * mirror), y: 20 },
      { x: baseX - (5 * mirror), y: 34 },
      { x: baseX - (5 * mirror), y: 48 },
      { x: baseX - (5 * mirror), y: 60 },
      { x: baseX + (5 * mirror), y: 24 },
      { x: baseX + (5 * mirror), y: 44 },
      { x: baseX + (5 * mirror), y: 34 },
      { x: baseX + (15 * mirror), y: 28 },
      { x: baseX + (15 * mirror), y: 40 },
    ],
  };
  
  return formations[formation] || formations['4-3-3'];
}

// Get ball position based on minute and events
function getBallPosition(minute: number, events: any[]) {
  // Default: ball near center
  let x = 52.5;
  let y = 34;
  
  // Check for goal events
  const goalEvent = events.find((e: any) => e.minute === minute && e.type === 'goal');
  if (goalEvent) {
    if (goalEvent.team === 'home') {
      x = 95; // Near away goal
      y = 34;
    } else {
      x = 10; // Near home goal
      y = 34;
    }
  }
  
  // Random movement throughout match
  x += (Math.random() * 20 - 10);
  y += (Math.random() * 20 - 10);
  
  // Keep within pitch bounds
  x = Math.max(0, Math.min(105, x));
  y = Math.max(0, Math.min(68, y));
  
  return { x, y };
}

// Generate state for a specific minute
function generateMinuteState(match: any, minute: number) {
  const events = JSON.parse(match.events || '[]');
  const event = events.find((e: any) => e.minute === minute);
  
  return {
    ballPosition: getBallPosition(minute, events),
    hasEvent: !!event,
    event: event || null,
  };
}

export default router;
