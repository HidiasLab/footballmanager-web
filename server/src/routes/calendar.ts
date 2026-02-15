import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, clubs, players, matches, standings } from '../db';
import { authMiddleware, AuthRequest } from '../auth';
import { eq, and, gte, lte, asc } from 'drizzle-orm';
import { processMatchInjuries, calculateMatchRating } from './injuries';

const router = Router({ mergeParams: true });

// Generate full season calendar
router.post('/calendar/generate', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { startDate, season } = req.body;
    
    // Get all clubs for this save
    const saveClubs = await db.query.clubs.findMany({
      where: eq(clubs.saveId, saveId),
    });
    
    if (saveClubs.length < 2) {
      res.status(400).json({ error: 'Need at least 2 clubs to generate fixtures' });
      return;
    }
    
    const clubIds = saveClubs.map(c => ({ id: c.id, name: c.name }));
    const generatedMatches = [];
    
    // Generate round-robin fixtures (each team plays each other twice - home and away)
    let matchDate = new Date(startDate);
    let gameWeek = 1;
    
    // First half of season (each club plays every other club once)
    for (let i = 0; i < clubIds.length; i++) {
      for (let j = i + 1; j < clubIds.length; j++) {
        // Alternate home/away based on week
        const isHomeFirst = gameWeek % 2 === 1;
        
        const homeTeam = isHomeFirst ? clubIds[i] : clubIds[j];
        const awayTeam = isHomeFirst ? clubIds[j] : clubIds[i];
        
        const matchId = uuidv4();
        await db.insert(matches).values({
          id: matchId,
          saveId,
          competitionId: 'premier-league',
          gameWeek,
          date: new Date(matchDate),
          status: 'scheduled',
          homeClubId: homeTeam.id,
          homeClubName: homeTeam.name,
          awayClubId: awayTeam.id,
          awayClubName: awayTeam.name,
          events: '[]',
        });
        
        generatedMatches.push({
          id: matchId,
          gameWeek,
          date: matchDate.toISOString(),
          homeClubId: homeTeam.id,
          homeClubName: homeTeam.name,
          awayClubId: awayTeam.id,
          awayClubName: awayTeam.name,
        });
        
        // Advance date by 3-7 days for next match
        matchDate.setDate(matchDate.getDate() + 3 + Math.floor(Math.random() * 4));
        
        // New game week every 7 days roughly
        if (gameWeek < Math.floor((generatedMatches.length * 7) / clubIds.length) + 1) {
          gameWeek++;
        }
      }
    }
    
    // Second half of season (reverse fixtures)
    const firstHalfMatches = [...generatedMatches];
    for (const match of firstHalfMatches) {
      const matchId = uuidv4();
      matchDate.setDate(matchDate.getDate() + 3 + Math.floor(Math.random() * 4));
      
      await db.insert(matches).values({
        id: matchId,
        saveId,
        competitionId: 'premier-league',
        gameWeek,
        date: new Date(matchDate),
        status: 'scheduled',
        homeClubId: match.awayClubId,
        homeClubName: match.awayClubName,
        awayClubId: match.homeClubId,
        awayClubName: match.homeClubName,
        events: '[]',
      });
      
      generatedMatches.push({
        id: matchId,
        gameWeek,
        date: matchDate.toISOString(),
        homeClubId: match.awayClubId,
        homeClubName: match.awayClubName,
        awayClubId: match.homeClubId,
        awayClubName: match.homeClubName,
      });
      
      if (generatedMatches.length % Math.floor(clubIds.length / 2) === 0) {
        gameWeek++;
      }
    }
    
    // Initialize standings for all clubs
    for (const club of saveClubs) {
      const standingId = uuidv4();
      await db.insert(standings).values({
        id: standingId,
        saveId,
        clubId: club.id,
        clubName: club.shortName || club.name,
        position: 1,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        goalDifference: 0,
        points: 0,
        form: '[]',
      });
    }
    
    res.status(201).json({
      message: 'Calendar generated successfully',
      matches: generatedMatches.length,
      gameWeeks: gameWeek,
    });
  } catch (error) {
    console.error('Generate calendar error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get calendar for a date range
router.get('/calendar', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { from, to } = req.query;
    
    let query = db.query.matches.findMany({
      where: eq(matches.saveId, saveId),
      orderBy: [asc(matches.date)],
    });
    
    if (from && to) {
      const fromDate = new Date(from as string);
      const toDate = new Date(to as string);
      
      const allMatches = await query;
      const filteredMatches = allMatches.filter(m => {
        const matchDate = new Date(m.date);
        return matchDate >= fromDate && matchDate <= toDate;
      });
      
      res.json({ matches: filteredMatches });
      return;
    }
    
    const calendarMatches = await query;
    res.json({ matches: calendarMatches });
  } catch (error) {
    console.error('Get calendar error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get upcoming matches
router.get('/calendar/upcoming', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { limit = 10 } = req.query;
    
    const allMatches = await db.query.matches.findMany({
      where: eq(matches.saveId, saveId),
      orderBy: [asc(matches.date)],
    });
    
    const now = new Date();
    const upcoming = allMatches
      .filter(m => m.status === 'scheduled' && new Date(m.date) >= now)
      .slice(0, Number(limit));
    
    res.json({ matches: upcoming });
  } catch (error) {
    console.error('Get upcoming matches error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Simulate AI vs AI matches for a game week
router.post('/simulate-week', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { gameWeek } = req.body;
    
    // Get all scheduled matches for this game week
    const weekMatches = await db.query.matches.findMany({
      where: and(
        eq(matches.saveId, saveId),
        eq(matches.gameWeek, gameWeek),
        eq(matches.status, 'scheduled')
      ),
    });
    
    if (weekMatches.length === 0) {
      res.status(404).json({ error: 'No matches found for this game week' });
      return;
    }
    
    const simulatedMatches = [];
    
    for (const match of weekMatches) {
      // Get both clubs' squads
      const homeClub = await db.query.clubs.findFirst({
        where: eq(clubs.id, match.homeClubId),
        with: { players: true },
      });
      
      const awayClub = await db.query.clubs.findFirst({
        where: eq(clubs.id, match.awayClubId),
        with: { players: true },
      });
      
      if (!homeClub || !awayClub) continue;
      
      // Simulate the match
      const homeStrength = calculateTeamStrength(homeClub.players.slice(0, 11), {
        formation: homeClub.formation,
        mentality: homeClub.mentality as any,
        width: homeClub.width as any,
        tempo: homeClub.tempo as any,
        pressing: homeClub.pressing as any,
        marking: homeClub.marking as any,
        instructions: JSON.parse(homeClub.instructions || '[]'),
      });
      
      const awayStrength = calculateTeamStrength(awayClub.players.slice(0, 11), {
        formation: awayClub.formation,
        mentality: awayClub.mentality as any,
        width: awayClub.width as any,
        tempo: awayClub.tempo as any,
        pressing: awayClub.pressing as any,
        marking: awayClub.marking as any,
        instructions: JSON.parse(awayClub.instructions || '[]'),
      });
      
      // Calculate goals
      const totalStrength = homeStrength + awayStrength;
      const homeAdvantage = 1.1;
      const homeGoalProb = (homeStrength * homeAdvantage) / (homeStrength * homeAdvantage + awayStrength) * 0.12;
      const awayGoalProb = awayStrength / (homeStrength * homeAdvantage + awayStrength) * 0.1;
      
      let homeGoals = 0;
      let awayGoals = 0;
      
      for (let i = 0; i < 90; i++) {
        if (Math.random() < homeGoalProb / 90) homeGoals++;
        if (Math.random() < awayGoalProb / 90) awayGoals++;
      }
      
      // Process injuries
      const matchInjuries = await processMatchInjuries(saveId, homeClub.players.slice(0, 11), awayClub.players.slice(0, 11));
      
      // Calculate player ratings
      const homePlayerRatings = homeClub.players.slice(0, 11).map(p => ({
        playerId: p.id,
        playerName: `${p.firstName} ${p.lastName}`,
        rating: calculateMatchRating(p, 90, 0, 0, true, homeGoals, awayGoals),
        goals: 0,
        assists: 0,
        minutesPlayed: 90,
      }));
      
      const awayPlayerRatings = awayClub.players.slice(0, 11).map(p => ({
        playerId: p.id,
        playerName: `${p.firstName} ${p.lastName}`,
        rating: calculateMatchRating(p, 90, 0, 0, false, awayGoals, homeGoals),
        goals: 0,
        assists: 0,
        minutesPlayed: 90,
      }));
      
      // Update match
      await db.update(matches)
        .set({
          status: 'finished',
          homeGoals,
          awayGoals,
          winnerId: homeGoals > awayGoals ? match.homeClubId : awayGoals > homeGoals ? match.awayClubId : null,
          homePlayerRatings: JSON.stringify(homePlayerRatings),
          awayPlayerRatings: JSON.stringify(awayPlayerRatings),
        })
        .where(eq(matches.id, match.id));
      
      // Update standings
      await updateStandings(saveId, match.homeClubId, match.awayClubId, homeGoals, awayGoals);
      
      simulatedMatches.push({
        id: match.id,
        homeClubName: match.homeClubName,
        awayClubName: match.awayClubName,
        homeGoals,
        awayGoals,
        injuries: matchInjuries,
      });
    }
    
    // Reorder standings after all matches
    await reorderStandings(saveId);
    
    res.json({
      message: 'Game week simulated',
      matches: simulatedMatches,
    });
  } catch (error) {
    console.error('Simulate week error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions
function calculateTeamStrength(squad: any[], tactics: any): number {
  if (squad.length === 0) return 50;
  
  const top11 = squad.slice(0, 11);
  let totalStrength = 0;
  
  top11.forEach(player => {
    const tech = [player.finishing, player.passing, player.dribbling, player.tackling, 
                  player.heading, player.crossing, player.firstTouch, player.technique];
    const ment = [player.determination, player.workRate, player.positioning, player.vision,
                  player.leadership, player.teamwork, player.decisions, player.concentration];
    const phys = [player.pace, player.acceleration, player.stamina, player.strength,
                  player.agility, player.jumping];
    
    const allAttrs = [...tech, ...ment, ...phys].filter(a => a !== null);
    const avgAttr = allAttrs.reduce((a, b) => a + b, 0) / allAttrs.length;
    
    const conditionFactor = player.condition / 100;
    const moraleFactor = player.morale / 100;
    
    totalStrength += avgAttr * conditionFactor * (0.5 + moraleFactor * 0.5);
  });
  
  let strength = totalStrength / top11.length;
  
  const mentalityModifiers: Record<string, number> = {
    'very_defensive': 0.9,
    'defensive': 0.95,
    'cautious': 0.98,
    'balanced': 1.0,
    'positive': 1.02,
    'attacking': 1.05,
    'very_attacking': 1.1
  };
  
  strength *= mentalityModifiers[tactics.mentality] || 1.0;
  
  return Math.min(100, Math.max(20, strength));
}

async function updateStandings(saveId: string, homeClubId: string, awayClubId: string, homeGoals: number, awayGoals: number) {
  // Get current standings
  const homeStanding = await db.query.standings.findFirst({
    where: and(eq(standings.saveId, saveId), eq(standings.clubId, homeClubId)),
  });
  
  const awayStanding = await db.query.standings.findFirst({
    where: and(eq(standings.saveId, saveId), eq(standings.clubId, awayClubId)),
  });
  
  if (homeStanding) {
    const form = JSON.parse(homeStanding.form || '[]');
    form.push(homeGoals > awayGoals ? 'W' : homeGoals === awayGoals ? 'D' : 'L');
    
    await db.update(standings)
      .set({
        played: homeStanding.played + 1,
        won: homeGoals > awayGoals ? homeStanding.won + 1 : homeStanding.won,
        drawn: homeGoals === awayGoals ? homeStanding.drawn + 1 : homeStanding.drawn,
        lost: homeGoals < awayGoals ? homeStanding.lost + 1 : homeStanding.lost,
        goalsFor: homeStanding.goalsFor + homeGoals,
        goalsAgainst: homeStanding.goalsAgainst + awayGoals,
        goalDifference: homeStanding.goalDifference + homeGoals - awayGoals,
        points: homeStanding.points + (homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0),
        form: JSON.stringify(form.slice(-5)),
      })
      .where(eq(standings.id, homeStanding.id));
  }
  
  if (awayStanding) {
    const form = JSON.parse(awayStanding.form || '[]');
    form.push(awayGoals > homeGoals ? 'W' : awayGoals === homeGoals ? 'D' : 'L');
    
    await db.update(standings)
      .set({
        played: awayStanding.played + 1,
        won: awayGoals > homeGoals ? awayStanding.won + 1 : awayStanding.won,
        drawn: awayGoals === homeGoals ? awayStanding.drawn + 1 : awayStanding.drawn,
        lost: awayGoals < homeGoals ? awayStanding.lost + 1 : awayStanding.lost,
        goalsFor: awayStanding.goalsFor + awayGoals,
        goalsAgainst: awayStanding.goalsAgainst + homeGoals,
        goalDifference: awayStanding.goalDifference + awayGoals - homeGoals,
        points: awayStanding.points + (awayGoals > homeGoals ? 3 : awayGoals === homeGoals ? 1 : 0),
        form: JSON.stringify(form.slice(-5)),
      })
      .where(eq(standings.id, awayStanding.id));
  }
}

async function reorderStandings(saveId: string) {
  const allStandings = await db.query.standings.findMany({
    where: eq(standings.saveId, saveId),
  });
  
  allStandings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    return b.goalsFor - a.goalsFor;
  });
  
  for (let i = 0; i < allStandings.length; i++) {
    await db.update(standings)
      .set({ position: i + 1 })
      .where(eq(standings.id, allStandings[i].id));
  }
}

export default router;
