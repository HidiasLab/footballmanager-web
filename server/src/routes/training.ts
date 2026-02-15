import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, players, clubs } from '../db';
import { authMiddleware, AuthRequest } from '../auth';
import { eq, and, desc } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Training focus types
const trainingFocuses = [
  'general',
  'technical',
  'physical',
  'mental',
  'goalkeeping',
  'match_preparation',
  'rest',
] as const;

// Get training settings for a club
router.get('/training', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Training settings are stored in the club record
    const trainingSettings = {
      intensity: club.trainingIntensity || 'medium',
      focus: club.trainingFocus || 'general',
      youthDevelopment: club.youthDevelopment || false,
      individualTraining: JSON.parse(club.individualTraining || '{}'),
    };
    
    res.json({ training: trainingSettings });
  } catch (error) {
    console.error('Get training error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update training settings
router.put('/training', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { intensity, focus, youthDevelopment, individualTraining } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    await db.update(clubs)
      .set({
        trainingIntensity: intensity,
        trainingFocus: focus,
        youthDevelopment: youthDevelopment,
        individualTraining: JSON.stringify(individualTraining || {}),
      })
      .where(eq(clubs.id, club.id));
    
    res.json({ message: 'Training settings updated' });
  } catch (error) {
    console.error('Update training error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process weekly training for all players
router.post('/training/process', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
      with: { players: true },
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const intensity = club.trainingIntensity || 'medium';
    const focus = club.trainingFocus || 'general';
    const individualTraining = JSON.parse(club.individualTraining || '{}');
    
    const trainingResults = [];
    
    for (const player of club.players) {
      const result = await processPlayerTraining(player, intensity, focus, individualTraining[player.id]);
      trainingResults.push(result);
    }
    
    res.json({
      message: 'Training processed',
      results: trainingResults,
    });
  } catch (error) {
    console.error('Process training error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Set individual training focus for a player
router.put('/training/player/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    const { focus } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const individualTraining = JSON.parse(club.individualTraining || '{}');
    individualTraining[playerId] = focus;
    
    await db.update(clubs)
      .set({ individualTraining: JSON.stringify(individualTraining) })
      .where(eq(clubs.id, club.id));
    
    res.json({ message: 'Individual training set' });
  } catch (error) {
    console.error('Set individual training error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process player development (monthly aging and attribute changes)
router.post('/development/process', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const allPlayers = await db.query.players.findMany({
      where: eq(players.saveId, saveId),
    });
    
    const developmentResults = [];
    
    for (const player of allPlayers) {
      const result = await processPlayerDevelopment(player);
      if (result.changed) {
        developmentResults.push(result);
      }
    }
    
    res.json({
      message: 'Development processed',
      playersUpdated: developmentResults.length,
      results: developmentResults,
    });
  } catch (error) {
    console.error('Process development error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper: Process training for a single player
async function processPlayerTraining(player: any, intensity: string, focus: string, individualFocus?: string) {
  const intensityMultiplier = {
    low: 0.5,
    medium: 1.0,
    high: 1.5,
    very_high: 2.0,
  }[intensity] || 1.0;
  
  // Condition change based on intensity
  let conditionChange = -5 * intensityMultiplier;
  
  // Younger players recover faster
  if (player.age < 23) conditionChange += 2;
  if (player.age > 32) conditionChange -= 2;
  
  // Morale affects training effectiveness
  const moraleFactor = player.morale / 100;
  
  // Attribute improvements
  const improvements: any = {};
  const trainingFocus = individualFocus || focus;
  
  const baseImprovement = 0.05 * intensityMultiplier * moraleFactor;
  
  switch (trainingFocus) {
    case 'technical':
      if (Math.random() < 0.3) improvements.finishing = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.passing = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.dribbling = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.firstTouch = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.technique = Math.floor(baseImprovement * (Math.random() * 2));
      break;
      
    case 'physical':
      if (Math.random() < 0.3) improvements.pace = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.stamina = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.strength = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.acceleration = Math.floor(baseImprovement * (Math.random() * 2));
      break;
      
    case 'mental':
      if (Math.random() < 0.3) improvements.determination = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.workRate = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.positioning = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.decisions = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.3) improvements.concentration = Math.floor(baseImprovement * (Math.random() * 2));
      break;
      
    case 'goalkeeping':
      if (Math.random() < 0.4) improvements.gkReflexes = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.4) improvements.gkHandling = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.4) improvements.gkPositioning = Math.floor(baseImprovement * (Math.random() * 2));
      break;
      
    case 'rest':
      conditionChange = 15; // Recover condition
      break;
      
    default: // general
      if (Math.random() < 0.1) improvements.passing = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.1) improvements.stamina = Math.floor(baseImprovement * (Math.random() * 2));
      if (Math.random() < 0.1) improvements.workRate = Math.floor(baseImprovement * (Math.random() * 2));
      break;
  }
  
  // Apply condition change
  const newCondition = Math.max(50, Math.min(100, player.condition + conditionChange));
  improvements.condition = newCondition;
  
  // Update player in database
  await db.update(players)
    .set(improvements)
    .where(eq(players.id, player.id));
  
  return {
    playerId: player.id,
    playerName: `${player.firstName} ${player.lastName}`,
    conditionChange,
    improvements: Object.keys(improvements).filter(k => k !== 'condition'),
  };
}

// Helper: Process player development (aging)
async function processPlayerDevelopment(player: any) {
  const changes: any = {};
  let changed = false;
  
  // Age progression
  const newAge = player.age + 0.08; // Aging 1 month every advance
  if (Math.floor(newAge) > Math.floor(player.age)) {
    changes.age = Math.floor(newAge);
    changed = true;
  }
  
  // Peak age is 24-28
  const isPeakAge = player.age >= 24 && player.age <= 28;
  const isYoung = player.age < 24;
  const isOld = player.age > 28;
  
  // Natural development based on age
  if (isYoung) {
    // Young players develop naturally
    const developmentChance = 0.15;
    
    if (Math.random() < developmentChance) {
      // Improve random technical attribute
      const techAttrs = ['finishing', 'passing', 'dribbling', 'tackling', 'firstTouch'];
      const attr = techAttrs[Math.floor(Math.random() * techAttrs.length)];
      if (player[attr] < 20) {
        changes[attr] = Math.min(20, player[attr] + 1);
        changed = true;
      }
    }
    
    if (Math.random() < developmentChance * 0.8) {
      // Improve random physical attribute
      const physAttrs = ['pace', 'acceleration', 'stamina', 'strength'];
      const attr = physAttrs[Math.floor(Math.random() * physAttrs.length)];
      if (player[attr] < 20) {
        changes[attr] = Math.min(20, player[attr] + 1);
        changed = true;
      }
    }
  } else if (isOld) {
    // Old players decline
    const declineChance = (player.age - 28) * 0.05;
    
    if (Math.random() < declineChance) {
      // Decline physical attributes
      const physAttrs = ['pace', 'acceleration', 'stamina', 'strength', 'agility'];
      const attr = physAttrs[Math.floor(Math.random() * physAttrs.length)];
      if (player[attr] > 5) {
        changes[attr] = Math.max(5, player[attr] - 1);
        changed = true;
      }
    }
    
    if (player.age >= 35 && Math.random() < 0.3) {
      // Consider retirement - for now just mark as retiring
      changes.retiring = true;
      changed = true;
    }
  }
  
  if (changed) {
    await db.update(players)
      .set(changes)
      .where(eq(players.id, player.id));
  }
  
  return {
    playerId: player.id,
    playerName: `${player.firstName} ${player.lastName}`,
    changed,
    changes,
  };
}

// Get player development report
router.get('/development/report', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const allPlayers = await db.query.players.findMany({
      where: eq(players.saveId, saveId),
      orderBy: [desc(players.potentialChange || 0)],
    });
    
    const report = {
      totalPlayers: allPlayers.length,
      youngProspects: allPlayers.filter(p => p.age < 21).length,
      peakPlayers: allPlayers.filter(p => p.age >= 24 && p.age <= 28).length,
      agingPlayers: allPlayers.filter(p => p.age > 30).length,
      topImprovers: allPlayers
        .filter(p => (p.potentialChange || 0) > 0)
        .slice(0, 5)
        .map(p => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          age: p.age,
          improvement: p.potentialChange,
        })),
    };
    
    res.json({ report });
  } catch (error) {
    console.error('Get development report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
