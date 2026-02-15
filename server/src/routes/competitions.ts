import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, competitions, matches, clubs } from '../db';
import { authMiddleware, AuthRequest } from '../auth';
import { eq, and, asc } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Cup round names in order
const cupRounds = [
  'First Round',
  'Second Round',
  'Third Round',
  'Fourth Round',
  'Fifth Round',
  'Quarter Final',
  'Semi Final',
  'Final'
];

// Get all competitions for a save
router.get('/competitions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const allCompetitions = await db.query.competitions.findMany({
      where: eq(competitions.saveId, saveId),
    });
    
    res.json({ competitions: allCompetitions });
  } catch (error) {
    console.error('Get competitions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific competition with matches
router.get('/competitions/:compId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    
    const competition = await db.query.competitions.findFirst({
      where: and(
        eq(competitions.id, compId),
        eq(competitions.saveId, saveId)
      ),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    const competitionMatches = await db.query.matches.findMany({
      where: and(
        eq(matches.saveId, saveId),
        eq(matches.competitionId, compId)
      ),
      orderBy: [asc(matches.date)],
    });
    
    res.json({ competition, matches: competitionMatches });
  } catch (error) {
    console.error('Get competition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a cup competition
router.post('/competitions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { name, shortName, type, season, participantIds } = req.body;
    
    const compId = uuidv4();
    
    await db.insert(competitions).values({
      id: compId,
      saveId,
      name,
      shortName,
      type: type || 'cup',
      season,
      status: 'active',
      currentRound: 'First Round',
      participants: JSON.stringify(participantIds || []),
      createdAt: new Date(),
    });
    
    res.status(201).json({
      message: 'Competition created',
      competitionId: compId,
    });
  } catch (error) {
    console.error('Create competition error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate cup fixtures for a round
router.post('/competitions/:compId/generate-round', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { round, date, clubIds } = req.body;
    
    const competition = await db.query.competitions.findFirst({
      where: and(
        eq(competitions.id, compId),
        eq(competitions.saveId, saveId)
      ),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    // Shuffle clubs for random draw
    const shuffled = [...clubIds].sort(() => Math.random() - 0.5);
    
    const generatedMatches = [];
    const matchDate = new Date(date);
    
    // Pair up clubs
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 >= shuffled.length) {
        // Odd club out gets a bye (only if not final)
        if (round !== 'Final') {
          continue;
        }
      }
      
      const homeClub = shuffled[i];
      const awayClub = shuffled[i + 1];
      
      const matchId = uuidv4();
      await db.insert(matches).values({
        id: matchId,
        saveId,
        competitionId: compId,
        competitionType: 'cup',
        round,
        isKnockout: true,
        gameWeek: 0, // Cups don't use game weeks
        date: new Date(matchDate),
        status: 'scheduled',
        homeClubId: homeClub.id,
        homeClubName: homeClub.name,
        awayClubId: awayClub.id,
        awayClubName: awayClub.name,
        events: '[]',
      });
      
      generatedMatches.push({
        id: matchId,
        homeClubName: homeClub.name,
        awayClubName: awayClub.name,
        round,
      });
      
      // Stagger match times
      matchDate.setHours(matchDate.getHours() + 2);
    }
    
    // Update competition current round
    await db.update(competitions)
      .set({ currentRound: round })
      .where(eq(competitions.id, compId));
    
    res.status(201).json({
      message: `${round} fixtures generated`,
      matches: generatedMatches,
    });
  } catch (error) {
    console.error('Generate cup round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Advance to next round after matches complete
router.post('/competitions/:compId/advance', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { nextRoundDate } = req.body;
    
    const competition = await db.query.competitions.findFirst({
      where: and(
        eq(competitions.id, compId),
        eq(competitions.saveId, saveId)
      ),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    // Get winners from current round
    const currentMatches = await db.query.matches.findMany({
      where: and(
        eq(matches.saveId, saveId),
        eq(matches.competitionId, compId),
        eq(matches.round, competition.currentRound),
        eq(matches.status, 'finished')
      ),
    });
    
    const winners = currentMatches
      .filter(m => m.winnerId)
      .map(m => ({
        id: m.winnerId,
        name: m.winnerId === m.homeClubId ? m.homeClubName : m.awayClubName,
      }));
    
    if (winners.length === 0) {
      res.status(400).json({ error: 'No completed matches to advance from' });
      return;
    }
    
    // Determine next round
    const currentRoundIndex = cupRounds.indexOf(competition.currentRound || 'First Round');
    const nextRound = cupRounds[currentRoundIndex + 1];
    
    if (!nextRound) {
      // Competition is complete
      await db.update(competitions)
        .set({
          status: 'completed',
          winnerId: winners[0]?.id,
        })
        .where(eq(competitions.id, compId));
      
      res.json({
        message: 'Competition completed!',
        winner: winners[0],
      });
      return;
    }
    
    // Generate next round fixtures
    const shuffled = [...winners].sort(() => Math.random() - 0.5);
    const generatedMatches = [];
    const matchDate = new Date(nextRoundDate);
    
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 >= shuffled.length) continue;
      
      const homeClub = shuffled[i];
      const awayClub = shuffled[i + 1];
      
      const matchId = uuidv4();
      await db.insert(matches).values({
        id: matchId,
        saveId,
        competitionId: compId,
        competitionType: 'cup',
        round: nextRound,
        isKnockout: true,
        gameWeek: 0,
        date: new Date(matchDate),
        status: 'scheduled',
        homeClubId: homeClub.id!,
        homeClubName: homeClub.name,
        awayClubId: awayClub.id!,
        awayClubName: awayClub.name,
        events: '[]',
      });
      
      generatedMatches.push({
        id: matchId,
        homeClubName: homeClub.name,
        awayClubName: awayClub.name,
        round: nextRound,
      });
      
      matchDate.setHours(matchDate.getHours() + 2);
    }
    
    // Update competition
    await db.update(competitions)
      .set({ currentRound: nextRound })
      .where(eq(competitions.id, compId));
    
    res.json({
      message: `Advanced to ${nextRound}`,
      round: nextRound,
      matches: generatedMatches,
    });
  } catch (error) {
    console.error('Advance cup round error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Auto-generate full cup structure
router.post('/competitions/:compId/auto-generate', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { startDate, season } = req.body;
    
    const competition = await db.query.competitions.findFirst({
      where: and(
        eq(competitions.id, compId),
        eq(competitions.saveId, saveId)
      ),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    const participants = JSON.parse(competition.participants || '[]');
    if (participants.length < 2) {
      res.status(400).json({ error: 'Need at least 2 participants' });
      return;
    }
    
    const clubsData = await db.query.clubs.findMany({
      where: eq(clubs.saveId, saveId),
    });
    
    const cupClubs = clubsData.filter(c => participants.includes(c.id));
    
    // Determine number of rounds needed
    const numTeams = cupClubs.length;
    const roundsNeeded = Math.ceil(Math.log2(numTeams));
    const firstRoundSize = Math.pow(2, roundsNeeded);
    const byesNeeded = firstRoundSize - numTeams;
    
    let currentDate = new Date(startDate);
    let remainingTeams = [...cupClubs];
    
    // Give byes to top teams (by reputation)
    const sortedByRep = [...cupClubs].sort((a, b) => b.reputation - a.reputation);
    const teamsWithByes = sortedByRep.slice(0, byesNeeded);
    const teamsPlaying = sortedByRep.slice(byesNeeded);
    
    const allRounds = [];
    
    // First round (if needed)
    if (teamsPlaying.length > 0) {
      const shuffled = teamsPlaying.sort(() => Math.random() - 0.5);
      const roundMatches = [];
      
      for (let i = 0; i < shuffled.length; i += 2) {
        if (i + 1 < shuffled.length) {
          const matchId = uuidv4();
          await db.insert(matches).values({
            id: matchId,
            saveId,
            competitionId: compId,
            competitionType: 'cup',
            round: 'First Round',
            isKnockout: true,
            gameWeek: 0,
            date: new Date(currentDate),
            status: 'scheduled',
            homeClubId: shuffled[i].id,
            homeClubName: shuffled[i].name,
            awayClubId: shuffled[i + 1].id,
            awayClubName: shuffled[i + 1].name,
            events: '[]',
          });
          
          roundMatches.push({
            home: shuffled[i].name,
            away: shuffled[i + 1].name,
          });
        }
      }
      
      allRounds.push({ round: 'First Round', matches: roundMatches });
      currentDate.setDate(currentDate.getDate() + 14); // 2 weeks later
      remainingTeams = [...teamsWithByes]; // Winners will be added after simulation
    }
    
    // Update competition
    await db.update(competitions)
      .set({
        currentRound: teamsPlaying.length > 0 ? 'First Round' : 'Second Round',
      })
      .where(eq(competitions.id, compId));
    
    res.status(201).json({
      message: 'Cup structure generated',
      byes: teamsWithByes.map(c => c.name),
      firstRound: allRounds,
      totalRounds: roundsNeeded,
    });
  } catch (error) {
    console.error('Auto-generate cup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get cup bracket/tree
router.get('/competitions/:compId/bracket', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    
    const competition = await db.query.competitions.findFirst({
      where: and(
        eq(competitions.id, compId),
        eq(competitions.saveId, saveId)
      ),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    const competitionMatches = await db.query.matches.findMany({
      where: and(
        eq(matches.saveId, saveId),
        eq(matches.competitionId, compId)
      ),
      orderBy: [asc(matches.round), asc(matches.date)],
    });
    
    // Group by round
    const bracket: Record<string, any[]> = {};
    competitionMatches.forEach(match => {
      const round = match.round || 'Unknown';
      if (!bracket[round]) {
        bracket[round] = [];
      }
      bracket[round].push(match);
    });
    
    res.json({
      competition,
      bracket,
      rounds: Object.keys(bracket),
    });
  } catch (error) {
    console.error('Get bracket error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
