import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, saves, players, clubs, matches, standings, transfers, news } from '../db';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Advance to next season
router.post('/advance-season', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { seasonStartDate } = req.body;
    
    const save = await db.query.saves.findFirst({
      where: eq(saves.id, saveId),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    // Parse current season
    const currentSeasonParts = save.season.split('-');
    const nextSeasonStart = Number(currentSeasonParts[0]) + 1;
    const nextSeasonEnd = Number(currentSeasonParts[1]) + 1;
    const nextSeason = `${nextSeasonStart}-${nextSeasonEnd.toString().slice(-2)}`;
    
    // Update save
    await db.update(saves)
      .set({
        season: nextSeason,
        gameDate: new Date(seasonStartDate),
        gameWeek: 1,
        updatedAt: new Date(),
      })
      .where(eq(saves.id, saveId));
    
    // Reset all matches and standings
    await db.delete(matches).where(eq(matches.saveId, saveId));
    await db.delete(standings).where(eq(standings.saveId, saveId));
    await db.delete(transfers).where(eq(transfers.saveId, saveId));
    
    // Process player contract expiries
    const allPlayers = await db.query.players.findMany({
      where: eq(players.saveId, saveId),
    });
    
    const expiringPlayers = [];
    const releasedPlayers = [];
    
    for (const player of allPlayers) {
      if (player.contractExpiry && new Date(player.contractExpiry) <= new Date(seasonStartDate)) {
        // Contract expired - player becomes free agent or retires if old
        if (player.age >= 35) {
          // Retire
          releasedPlayers.push(player);
          await db.delete(players).where(eq(players.id, player.id));
        } else {
          // Mark as contract expired
          expiringPlayers.push(player);
          await db.update(players)
            .set({ contractExpiry: 'EXPIRED' })
            .where(eq(players.id, player.id));
        }
      }
    }
    
    // Reset player stats for new season
    await db.update(players)
      .set({
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        averageRating: 6.5,
        condition: 90,
        morale: 70,
      })
      .where(eq(players.saveId, saveId));
    
    // Create season advancement news
    await db.insert(news).values({
      id: uuidv4(),
      saveId,
      date: new Date(seasonStartDate),
      type: 'general',
      title: `Welcome to Season ${nextSeason}!`,
      content: `A new season begins! ${expiringPlayers.length} players have contracts expiring. Time to prepare your squad.`,
    });
    
    res.json({
      message: 'Season advanced successfully',
      newSeason: nextSeason,
      expiringContracts: expiringPlayers.length,
      retiredPlayers: releasedPlayers.length,
    });
  } catch (error) {
    console.error('Advance season error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Youth intake - generate new young players
router.post('/youth-intake', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { clubId } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: and(eq(clubs.id, clubId), eq(clubs.saveId, saveId)),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Determine number of prospects based on youth academy rating
    const academyLevel = club.youthAcademy || 70;
    const numProspects = Math.floor(academyLevel / 25) + 1; // 3-4 prospects
    
    const nationalities = ['English', 'Spanish', 'French', 'German', 'Italian', 'Brazilian', 'Argentinian', 'Dutch', 'Portuguese'];
    const firstNames = ['James', 'William', 'Thomas', 'Daniel', 'Oliver', 'Jack', 'Harry', 'Charlie', 'Leo', 'Lucas', 'Mason', 'Ethan'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Davis', 'Miller', 'Wilson', 'Moore', 'Taylor', 'Anderson'];
    const positions = ['GK', 'DR', 'DC', 'DL', 'DM', 'MC', 'MR', 'ML', 'AMC', 'AMR', 'AML', 'STC'];
    
    const generatedYouth = [];
    
    for (let i = 0; i < numProspects; i++) {
      const playerId = uuidv4();
      const position = positions[Math.floor(Math.random() * positions.length)];
      const isGoalkeeper = position === 'GK';
      const age = 16 + Math.floor(Math.random() * 3); // 16-18 years old
      const potential = 70 + Math.floor(Math.random() * 25) + (academyLevel - 70) / 5; // Based on academy
      
      // Youth players start with lower attributes but high potential
      const baseAttr = Math.floor(potential / 6);
      
      await db.insert(players).values({
        id: playerId,
        clubId,
        saveId,
        firstName: firstNames[Math.floor(Math.random() * firstNames.length)],
        lastName: lastNames[Math.floor(Math.random() * lastNames.length)],
        age,
        nationality: nationalities[Math.floor(Math.random() * nationalities.length)],
        position: position as any,
        secondaryPositions: '[]',
        finishing: isGoalkeeper ? Math.floor(Math.random() * 5) + 1 : Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        passing: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        dribbling: isGoalkeeper ? Math.floor(Math.random() * 5) + 1 : Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        tackling: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        heading: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        crossing: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        firstTouch: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        technique: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        determination: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        workRate: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        positioning: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        vision: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        leadership: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        teamwork: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        decisions: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        concentration: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        pace: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        acceleration: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        stamina: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        strength: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        agility: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        jumping: Math.min(20, baseAttr + Math.floor(Math.random() * 6)),
        gkReflexes: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        gkHandling: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        gkPositioning: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        gkCommunication: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        gkKicking: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        gkOneOnOnes: isGoalkeeper ? Math.min(20, baseAttr + Math.floor(Math.random() * 6)) : undefined,
        condition: 100,
        morale: 80,
        form: 50,
        wage: 500 + Math.floor(Math.random() * 2000), // Low youth wages
        contractExpiry: '2027-06-30',
        squadStatus: 'youth',
        reputation: Math.floor(potential * 0.6),
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        yellowCards: 0,
        redCards: 0,
        averageRating: 6.5,
        potentialChange: 0,
      });
      
      generatedYouth.push({
        id: playerId,
        position,
        age,
        potential: Math.floor(potential),
      });
    }
    
    // Create youth intake news
    await db.insert(news).values({
      id: uuidv4(),
      saveId,
      clubId,
      date: new Date(),
      type: 'general',
      title: 'Youth Intake Complete',
      content: `${numProspects} new prospects have joined the academy from this year's youth intake.`,
    });
    
    res.json({
      message: 'Youth intake completed',
      prospects: generatedYouth,
      academyRating: club.youthAcademy,
    });
  } catch (error) {
    console.error('Youth intake error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get season summary
router.get('/summary', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const save = await db.query.saves.findFirst({
      where: eq(saves.id, saveId),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    const [playerCount, matchCount, averageAge] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(players).where(eq(players.saveId, saveId)),
      db.select({ count: sql<number>`count(*)` }).from(matches).where(eq(matches.saveId, saveId)),
      db.select({ avg: sql<number>`avg(age)` }).from(players).where(eq(players.saveId, saveId)),
    ]);
    
    const expiringContracts = await db.select({ count: sql<number>`count(*)` }).from(players).where(
      and(eq(players.saveId, saveId), eq(players.contractExpiry, 'EXPIRED'))
    );
    
    res.json({
      season: save.season,
      gameDate: save.gameDate,
      stats: {
        totalPlayers: playerCount[0]?.count || 0,
        totalMatches: matchCount[0]?.count || 0,
        averageAge: Math.round(averageAge[0]?.avg || 0),
        expiringContracts: expiringContracts[0]?.count || 0,
      },
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
