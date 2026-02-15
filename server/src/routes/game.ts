import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, clubs, players, matches, standings, transfers } from '../db';
import { authMiddleware, AuthRequest } from '../auth';
import { eq, and } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Get all clubs for a save
router.get('/clubs', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const saveClubs = await db.query.clubs.findMany({
      where: eq(clubs.saveId, saveId),
      with: {
        players: true,
      },
    });
    
    res.json({ clubs: saveClubs });
  } catch (error) {
    console.error('Get clubs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update club
router.put('/clubs/:clubId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, clubId } = req.params;
    const { tactics, finances, formation } = req.body;
    
    const updateData: any = {};
    
    if (tactics) {
      updateData.formation = tactics.formation;
      updateData.mentality = tactics.mentality;
      updateData.width = tactics.width;
      updateData.tempo = tactics.tempo;
      updateData.pressing = tactics.pressing;
      updateData.marking = tactics.marking;
      updateData.instructions = JSON.stringify(tactics.instructions);
    }
    
    if (finances) {
      updateData.balance = finances.balance;
      updateData.transferBudget = finances.transferBudget;
      updateData.wageBudget = finances.wageBudget;
      updateData.weeklyWageBill = finances.weeklyWageBill;
    }
    
    if (formation) {
      updateData.formation = formation;
    }
    
    await db.update(clubs)
      .set(updateData)
      .where(and(eq(clubs.id, clubId), eq(clubs.saveId, saveId)));
    
    res.json({ message: 'Club updated successfully' });
  } catch (error) {
    console.error('Update club error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update player
router.put('/players/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    const updates = req.body;
    
    const updateData: any = {};
    
    if (updates.condition !== undefined) updateData.condition = updates.condition;
    if (updates.morale !== undefined) updateData.morale = updates.morale;
    if (updates.form !== undefined) updateData.form = updates.form;
    if (updates.squadStatus !== undefined) updateData.squadStatus = updates.squadStatus;
    if (updates.appearances !== undefined) updateData.appearances = updates.appearances;
    if (updates.goals !== undefined) updateData.goals = updates.goals;
    if (updates.assists !== undefined) updateData.assists = updates.assists;
    if (updates.averageRating !== undefined) updateData.averageRating = updates.averageRating;
    if (updates.clubId !== undefined) updateData.clubId = updates.clubId;
    
    await db.update(players)
      .set(updateData)
      .where(and(eq(players.id, playerId), eq(players.saveId, saveId)));
    
    res.json({ message: 'Player updated successfully' });
  } catch (error) {
    console.error('Update player error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create match
router.post('/matches', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const matchData = req.body;
    
    const matchId = uuidv4();
    
    await db.insert(matches).values({
      id: matchId,
      saveId,
      competitionId: matchData.competitionId,
      gameWeek: matchData.gameWeek,
      date: new Date(matchData.date),
      status: matchData.status || 'scheduled',
      homeClubId: matchData.homeClubId,
      homeClubName: matchData.homeClubName,
      awayClubId: matchData.awayClubId,
      awayClubName: matchData.awayClubName,
      homeGoals: matchData.homeGoals,
      awayGoals: matchData.awayGoals,
      winnerId: matchData.winnerId,
      homePossession: matchData.stats?.possession?.home,
      awayPossession: matchData.stats?.possession?.away,
      homeShots: matchData.stats?.shots?.home,
      awayShots: matchData.stats?.shots?.away,
      homeShotsOnTarget: matchData.stats?.shotsOnTarget?.home,
      awayShotsOnTarget: matchData.stats?.shotsOnTarget?.away,
      homeCorners: matchData.stats?.corners?.home,
      awayCorners: matchData.stats?.corners?.away,
      homeFouls: matchData.stats?.fouls?.home,
      awayFouls: matchData.stats?.fouls?.away,
      events: JSON.stringify(matchData.events || []),
    });
    
    res.status(201).json({ message: 'Match created', matchId });
  } catch (error) {
    console.error('Create match error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get matches
router.get('/matches', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const saveMatches = await db.query.matches.findMany({
      where: eq(matches.saveId, saveId),
      orderBy: (matches, { desc }) => [desc(matches.date)],
    });
    
    res.json({ matches: saveMatches });
  } catch (error) {
    console.error('Get matches error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update match
router.put('/matches/:matchId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, matchId } = req.params;
    const matchData = req.body;
    
    await db.update(matches)
      .set({
        status: matchData.status,
        homeGoals: matchData.homeGoals,
        awayGoals: matchData.awayGoals,
        winnerId: matchData.winnerId,
        homePossession: matchData.stats?.possession?.home,
        awayPossession: matchData.stats?.possession?.away,
        homeShots: matchData.stats?.shots?.home,
        awayShots: matchData.stats?.shots?.away,
        homeShotsOnTarget: matchData.stats?.shotsOnTarget?.home,
        awayShotsOnTarget: matchData.stats?.shotsOnTarget?.away,
        homeCorners: matchData.stats?.corners?.home,
        awayCorners: matchData.stats?.corners?.away,
        homeFouls: matchData.stats?.fouls?.home,
        awayFouls: matchData.stats?.fouls?.away,
        events: JSON.stringify(matchData.events || []),
      })
      .where(and(eq(matches.id, matchId), eq(matches.saveId, saveId)));
    
    res.json({ message: 'Match updated successfully' });
  } catch (error) {
    console.error('Update match error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get standings
router.get('/standings', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const saveStandings = await db.query.standings.findMany({
      where: eq(standings.saveId, saveId),
      orderBy: (standings, { asc }) => [asc(standings.position)],
    });
    
    res.json({ standings: saveStandings });
  } catch (error) {
    console.error('Get standings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update standings
router.put('/standings/:standingId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, standingId } = req.params;
    const standingData = req.body;
    
    await db.update(standings)
      .set({
        position: standingData.position,
        played: standingData.played,
        won: standingData.won,
        drawn: standingData.drawn,
        lost: standingData.lost,
        goalsFor: standingData.goalsFor,
        goalsAgainst: standingData.goalsAgainst,
        goalDifference: standingData.goalDifference,
        points: standingData.points,
        form: JSON.stringify(standingData.form || []),
      })
      .where(and(eq(standings.id, standingId), eq(standings.saveId, saveId)));
    
    res.json({ message: 'Standing updated successfully' });
  } catch (error) {
    console.error('Update standing error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create transfer
router.post('/transfers', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const transferData = req.body;
    
    const transferId = uuidv4();
    
    await db.insert(transfers).values({
      id: transferId,
      saveId,
      playerId: transferData.playerId,
      playerName: transferData.playerName,
      fromClubId: transferData.fromClubId,
      fromClubName: transferData.fromClubName,
      toClubId: transferData.toClubId,
      toClubName: transferData.toClubName,
      fee: transferData.fee,
      date: new Date(transferData.date),
      status: transferData.status || 'offer',
    });
    
    res.status(201).json({ message: 'Transfer created', transferId });
  } catch (error) {
    console.error('Create transfer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get transfers
router.get('/transfers', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const saveTransfers = await db.query.transfers.findMany({
      where: eq(transfers.saveId, saveId),
      orderBy: (transfers, { desc }) => [desc(transfers.date)],
    });
    
    res.json({ transfers: saveTransfers });
  } catch (error) {
    console.error('Get transfers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update transfer
router.put('/transfers/:transferId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, transferId } = req.params;
    const { status } = req.body;
    
    await db.update(transfers)
      .set({ status })
      .where(and(eq(transfers.id, transferId), eq(transfers.saveId, saveId)));
    
    res.json({ message: 'Transfer updated successfully' });
  } catch (error) {
    console.error('Update transfer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
