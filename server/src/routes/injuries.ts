import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, players } from '../db';
import { eq, and } from 'drizzle-orm';

const router = Router({ mergeParams: true });

// Injury types with their typical duration ranges
const injuryTypes = [
  { type: 'Minor Knock', minDays: 1, maxDays: 3, chance: 0.4 },
  { type: 'Muscle Strain', minDays: 2, maxDays: 7, chance: 0.25 },
  { type: 'Ankle Sprain', minDays: 5, maxDays: 14, chance: 0.15 },
  { type: 'Hamstring Injury', minDays: 7, maxDays: 21, chance: 0.1 },
  { type: 'Knee Injury', minDays: 14, maxDays: 42, chance: 0.05 },
  { type: 'Broken Bone', minDays: 30, maxDays: 90, chance: 0.03 },
  { type: 'Serious Injury', minDays: 60, maxDays: 180, chance: 0.02 },
];

// Generate random injury for a player
export function generateInjury(): { type: string; duration: number } | null {
  const rand = Math.random();
  let cumulativeChance = 0;
  
  for (const injury of injuryTypes) {
    cumulativeChance += injury.chance;
    if (rand < cumulativeChance) {
      const duration = Math.floor(injury.minDays + Math.random() * (injury.maxDays - injury.minDays + 1));
      return { type: injury.type, duration };
    }
  }
  
  return null;
}

// Check and generate match injuries
export async function processMatchInjuries(
  saveId: string,
  homeSquad: any[],
  awaySquad: any[]
): Promise<any[]> {
  const injuries: any[] = [];
  const allPlayers = [...homeSquad, ...awaySquad];
  
  // Chance of injury per match is low (around 5-10% per team)
  const injuryChance = 0.06; // 6% per team per match
  
  for (const player of allPlayers) {
    if (Math.random() < injuryChance) {
      const injury = generateInjury();
      if (injury) {
        // Update player with injury
        await db.update(players)
          .set({
            isInjured: true,
            injuryType: injury.type,
            injuryDuration: injury.duration,
            condition: Math.max(30, player.condition - 20),
          })
          .where(eq(players.id, player.id));
        
        injuries.push({
          playerId: player.id,
          playerName: `${player.firstName} ${player.lastName}`,
          injuryType: injury.type,
          duration: injury.duration,
          team: homeSquad.includes(player) ? 'home' : 'away',
        });
      }
    }
  }
  
  return injuries;
}

// Calculate match rating for a player
export function calculateMatchRating(
  player: any,
  minutesPlayed: number,
  goals: number,
  assists: number,
  isHome: boolean,
  teamGoals: number,
  opponentGoals: number
): number {
  let rating = 6.5; // Base rating
  
  // Goals bonus
  rating += goals * 1.5;
  
  // Assists bonus
  rating += assists * 0.8;
  
  // Minutes played factor
  const minutesFactor = minutesPlayed / 90;
  
  // Clean sheet bonus for defenders and goalkeepers
  if (opponentGoals === 0) {
    if (player.position === 'GK') rating += 1.0;
    if (['DC', 'DR', 'DL', 'WBR', 'WBL'].includes(player.position)) rating += 0.5;
  }
  
  // Win bonus
  if (teamGoals > opponentGoals) rating += 0.3;
  
  // Position-specific modifiers
  switch (player.position) {
    case 'GK':
      // Goalkeepers rated on saves (simulated)
      rating += Math.random() * 1.5;
      break;
    case 'DC':
    case 'DR':
    case 'DL':
    case 'WBR':
    case 'WBL':
      // Defenders rated on defensive work
      rating += Math.random() * 1.0;
      break;
    case 'DM':
    case 'MC':
    case 'MR':
    case 'ML':
      // Midfielders rated on work rate
      rating += Math.random() * 1.2;
      break;
    case 'AMC':
    case 'AMR':
    case 'AML':
      // Attacking midfielders
      rating += Math.random() * 1.0;
      break;
    case 'STC':
    case 'STR':
    case 'STL':
      // Strikers rated on conversion
      rating += Math.random() * 0.8;
      break;
  }
  
  // Random variance for realism
  rating += (Math.random() - 0.5) * 1.5;
  
  // Clamp between 1 and 10
  return Math.max(1, Math.min(10, rating));
}

// Get all injured players for a save
router.get('/injuries', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const injuredPlayers = await db.query.players.findMany({
      where: and(
        eq(players.saveId, saveId),
        eq(players.isInjured, true)
      ),
    });
    
    res.json({ injuries: injuredPlayers });
  } catch (error) {
    console.error('Get injuries error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Heal a player (recover from injury)
router.post('/heal/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    
    await db.update(players)
      .set({
        isInjured: false,
        injuryType: null,
        injuryDuration: 0,
        condition: 80,
      })
      .where(and(
        eq(players.id, playerId),
        eq(players.saveId, saveId)
      ));
    
    res.json({ message: 'Player healed' });
  } catch (error) {
    console.error('Heal player error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process daily injury recovery
router.post('/recovery', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const injuredPlayers = await db.query.players.findMany({
      where: and(
        eq(players.saveId, saveId),
        eq(players.isInjured, true)
      ),
    });
    
    const recovered: string[] = [];
    
    for (const player of injuredPlayers) {
      if (player.injuryDuration && player.injuryDuration > 0) {
        const newDuration = player.injuryDuration - 1;
        
        if (newDuration <= 0) {
          // Player recovered
          await db.update(players)
            .set({
              isInjured: false,
              injuryType: null,
              injuryDuration: 0,
              condition: 80,
            })
            .where(eq(players.id, player.id));
          
          recovered.push(`${player.firstName} ${player.lastName}`);
        } else {
          // Still injured, reduce duration
          await db.update(players)
            .set({ injuryDuration: newDuration })
            .where(eq(players.id, player.id));
        }
      }
    }
    
    res.json({
      message: 'Injury recovery processed',
      recovered,
      stillInjured: injuredPlayers.length - recovered.length,
    });
  } catch (error) {
    console.error('Injury recovery error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
