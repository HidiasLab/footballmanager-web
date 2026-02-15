import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, saves, clubs, players, matches, standings, transfers } from '../db';
import { authMiddleware, AuthRequest } from '../auth';
import { eq, and } from 'drizzle-orm';

const router = Router();

const createSaveSchema = z.object({
  name: z.string().min(1).max(100),
  clubId: z.string(),
  clubData: z.object({
    name: z.string(),
    shortName: z.string(),
    founded: z.number(),
    city: z.string(),
    country: z.string(),
    reputation: z.number(),
    colors: z.object({ primary: z.string(), secondary: z.string() }),
    finances: z.object({
      balance: z.number(),
      transferBudget: z.number(),
      wageBudget: z.number(),
      weeklyWageBill: z.number(),
    }),
    facilities: z.object({
      stadium: z.object({ name: z.string(), capacity: z.number() }),
      training: z.number(),
      youthAcademy: z.number(),
    }),
    squad: z.array(z.any()),
    tactics: z.object({
      formation: z.string(),
      mentality: z.string(),
      width: z.string(),
      tempo: z.string(),
      pressing: z.string(),
      marking: z.string(),
      instructions: z.array(z.string()),
    }),
  }),
  season: z.string().default('2025-26'),
  gameDate: z.string().or(z.date()),
  gameWeek: z.number().default(1),
});

// Get all saves for user
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const userSaves = await db.query.saves.findMany({
      where: eq(saves.userId, req.userId!),
      orderBy: (saves, { desc }) => [desc(saves.updatedAt)],
    });
    
    res.json({ saves: userSaves });
  } catch (error) {
    console.error('Get saves error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new save
router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const data = createSaveSchema.parse(req.body);
    const saveId = uuidv4();
    const now = new Date();
    
    await db.insert(saves).values({
      id: saveId,
      userId: req.userId!,
      name: data.name,
      clubId: data.clubId,
      season: data.season,
      gameDate: new Date(data.gameDate),
      gameWeek: data.gameWeek,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    
    // Create all clubs for this save
    const clubData = data.clubData;
    const clubId = uuidv4();
    
    await db.insert(clubs).values({
      id: clubId,
      saveId,
      name: clubData.name,
      shortName: clubData.shortName,
      founded: clubData.founded,
      city: clubData.city,
      country: clubData.country,
      reputation: clubData.reputation,
      primaryColor: clubData.colors.primary,
      secondaryColor: clubData.colors.secondary,
      balance: clubData.finances.balance,
      transferBudget: clubData.finances.transferBudget,
      wageBudget: clubData.finances.wageBudget,
      weeklyWageBill: clubData.finances.weeklyWageBill,
      stadiumName: clubData.facilities.stadium.name,
      stadiumCapacity: clubData.facilities.stadium.capacity,
      training: clubData.facilities.training,
      youthAcademy: clubData.facilities.youthAcademy,
      formation: clubData.tactics.formation,
      mentality: clubData.tactics.mentality,
      width: clubData.tactics.width,
      tempo: clubData.tactics.tempo,
      pressing: clubData.tactics.pressing,
      marking: clubData.tactics.marking,
      instructions: JSON.stringify(clubData.tactics.instructions),
    });
    
    // Create players for the club
    for (const player of clubData.squad) {
      await db.insert(players).values({
        id: player.id,
        clubId,
        saveId,
        firstName: player.firstName,
        lastName: player.lastName,
        age: player.age,
        nationality: player.nationality,
        position: player.position,
        secondaryPositions: JSON.stringify(player.secondaryPositions || []),
        finishing: player.attributes.technical.finishing,
        passing: player.attributes.technical.passing,
        dribbling: player.attributes.technical.dribbling,
        tackling: player.attributes.technical.tackling,
        heading: player.attributes.technical.heading,
        crossing: player.attributes.technical.crossing,
        firstTouch: player.attributes.technical.firstTouch,
        technique: player.attributes.technical.technique,
        determination: player.attributes.mental.determination,
        workRate: player.attributes.mental.workRate,
        positioning: player.attributes.mental.positioning,
        vision: player.attributes.mental.vision,
        leadership: player.attributes.mental.leadership,
        teamwork: player.attributes.mental.teamwork,
        decisions: player.attributes.mental.decisions,
        concentration: player.attributes.mental.concentration,
        pace: player.attributes.physical.pace,
        acceleration: player.attributes.physical.acceleration,
        stamina: player.attributes.physical.stamina,
        strength: player.attributes.physical.strength,
        agility: player.attributes.physical.agility,
        jumping: player.attributes.physical.jumping,
        gkReflexes: player.attributes.goalkeeping?.reflexes,
        gkHandling: player.attributes.goalkeeping?.handling,
        gkPositioning: player.attributes.goalkeeping?.positioning,
        gkCommunication: player.attributes.goalkeeping?.communication,
        gkKicking: player.attributes.goalkeeping?.kicking,
        gkOneOnOnes: player.attributes.goalkeeping?.oneOnOnes,
        condition: player.condition,
        morale: player.morale,
        form: player.form,
        wage: player.contract.wage,
        contractExpiry: player.contract.expiryDate,
        squadStatus: player.contract.squadStatus,
        reputation: player.reputation,
        appearances: player.stats.appearances,
        goals: player.stats.goals,
        assists: player.stats.assists,
        cleanSheets: player.stats.cleanSheets,
        yellowCards: player.stats.yellowCards,
        redCards: player.stats.redCards,
        averageRating: player.stats.averageRating,
      });
    }
    
    res.status(201).json({
      message: 'Save created successfully',
      save: {
        id: saveId,
        name: data.name,
        clubId: data.clubId,
        season: data.season,
        gameDate: data.gameDate,
        gameWeek: data.gameWeek,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error('Create save error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Load save
router.get('/:saveId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const save = await db.query.saves.findFirst({
      where: and(
        eq(saves.id, saveId),
        eq(saves.userId, req.userId!)
      ),
    });
    
    // Load related data separately
    let saveClubs: any[] = [];
    let saveMatches: any[] = [];
    let saveStandings: any[] = [];
    let saveTransfers: any[] = [];
    
    if (save) {
      saveClubs = await db.query.clubs.findMany({
        where: eq(clubs.saveId, saveId),
      });
      
      saveMatches = await db.query.matches.findMany({
        where: eq(matches.saveId, saveId),
      });
      
      saveStandings = await db.query.standings.findMany({
        where: eq(standings.saveId, saveId),
      });
      
      saveTransfers = await db.query.transfers.findMany({
        where: eq(transfers.saveId, saveId),
      });
    }
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    res.json({ 
      save: {
        ...save,
        clubs: saveClubs,
        matches: saveMatches,
        standings: saveStandings,
        transfers: saveTransfers,
      }
    });
  } catch (error) {
    console.error('Load save error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update save
router.put('/:saveId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { gameDate, gameWeek, isActive } = req.body;
    
    const save = await db.query.saves.findFirst({
      where: and(
        eq(saves.id, saveId),
        eq(saves.userId, req.userId!)
      ),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    await db.update(saves)
      .set({
        gameDate: gameDate ? new Date(gameDate) : save.gameDate,
        gameWeek: gameWeek ?? save.gameWeek,
        isActive: isActive ?? save.isActive,
        updatedAt: new Date(),
      })
      .where(eq(saves.id, saveId));
    
    res.json({ message: 'Save updated successfully' });
  } catch (error) {
    console.error('Update save error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete save
router.delete('/:saveId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const save = await db.query.saves.findFirst({
      where: and(
        eq(saves.id, saveId),
        eq(saves.userId, req.userId!)
      ),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    await db.delete(saves).where(eq(saves.id, saveId));
    
    res.json({ message: 'Save deleted successfully' });
  } catch (error) {
    console.error('Delete save error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
