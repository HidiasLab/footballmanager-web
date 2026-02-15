import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, players, clubs, saves } from '../db';
import { eq, and, sql, not } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Scouting assignments
router.post('/assign', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { region, duration, focusPosition, minPotential } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Calculate cost
    const costPerWeek = 5000 + (minPotential * 100);
    const totalCost = costPerWeek * duration;
    
    if (club.balance < totalCost) {
      res.status(400).json({ error: 'Insufficient funds for scouting assignment' });
      return;
    }
    
    // Deduct cost
    await db.update(clubs)
      .set({ balance: club.balance - totalCost })
      .where(eq(clubs.id, club.id));
    
    // Generate scouting report
    const numPlayers = Math.floor(duration / 2) + Math.floor(Math.random() * 3);
    const scoutedPlayers = await generateScoutedPlayers(saveId, numPlayers, region, focusPosition, minPotential);
    
    res.json({
      message: `Scouting mission complete! Found ${scoutedPlayers.length} potential targets.`,
      cost: totalCost,
      duration,
      players: scoutedPlayers,
    });
  } catch (error) {
    console.error('Scout assign error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get scouted players
router.get('/reports', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { knowledge = 50 } = req.query;
    
    // Get players from database that aren't in user's club
    const myClub = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    const scoutedPlayers = await db.query.players.findMany({
      where: and(
        eq(players.saveId, saveId),
        not(eq(players.clubId, myClub?.id || '')),
        eq(players.isInjured, false),
      ),
      limit: 20,
    });
    
    // Add scouting knowledge level to each player
    const withKnowledge = scoutedPlayers.map(p => ({
      ...p,
      knowledgeLevel: Math.floor(Math.random() * (100 - Number(knowledge)) + Number(knowledge)),
      attributes: maskAttributes(p, Number(knowledge)),
      estimatedCost: calculateEstimatedCost(p),
    }));
    
    res.json({ players: withKnowledge });
  } catch (error) {
    console.error('Get reports error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get player detailed scouting report
router.get('/report/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    
    const player = await db.query.players.findFirst({
      where: and(eq(players.id, playerId), eq(players.saveId, saveId)),
    });
    
    if (!player) {
      res.status(404).json({ error: 'Player not found' });
      return;
    }
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.id, player.clubId),
    });
    
    // Generate detailed report
    const report = {
      player: {
        id: player.id,
        name: `${player.firstName} ${player.lastName}`,
        age: player.age,
        position: player.position,
        nationality: player.nationality,
      },
      currentClub: club?.name || 'Unknown',
      attributes: {
        technical: player.attributes.technical,
        mental: player.attributes.mental,
        physical: player.attributes.physical,
      },
      pros: generatePros(player),
      cons: generateCons(player),
      recommendation: generateRecommendation(player),
      estimatedValue: calculateEstimatedCost(player),
      estimatedWage: player.contract.wage,
      interestLevel: Math.floor(Math.random() * 100),
    };
    
    res.json({ report });
  } catch (error) {
    console.error('Get detailed report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Shortlist a player
router.post('/shortlist/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    
    const save = await db.query.saves.findFirst({
      where: eq(saves.id, saveId),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    // Add to shortlist (stored in save metadata)
    const shortlist = JSON.parse(save.shortlist || '[]');
    
    if (shortlist.includes(playerId)) {
      res.status(400).json({ error: 'Player already shortlisted' });
      return;
    }
    
    shortlist.push(playerId);
    
    await db.update(saves)
      .set({ shortlist: JSON.stringify(shortlist) })
      .where(eq(saves.id, saveId));
    
    res.json({ message: 'Player added to shortlist' });
  } catch (error) {
    console.error('Shortlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get shortlisted players
router.get('/shortlist', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const save = await db.query.saves.findFirst({
      where: eq(saves.id, saveId),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    const shortlist = JSON.parse(save.shortlist || '[]');
    
    const shortlistedPlayers = await db.query.players.findMany({
      where: and(
        eq(players.saveId, saveId),
        sql`${players.id} IN (${shortlist.join(',')})`,
      ),
    });
    
    res.json({ players: shortlistedPlayers });
  } catch (error) {
    console.error('Get shortlist error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate scouted players
async function generateScoutedPlayers(saveId: string, count: number, region: string, position: string, minPotential: number) {
  const nationalities: Record<string, string[]> = {
    'Europe': ['English', 'Spanish', 'French', 'German', 'Italian', 'Dutch', 'Portuguese', 'Belgian'],
    'South America': ['Brazilian', 'Argentinian', 'Uruguayan', 'Colombian', 'Chilean'],
    'Africa': ['Nigerian', 'Ghanaian', 'Senegalese', 'Moroccan', 'Egyptian'],
    'Asia': ['Japanese', 'South Korean', 'Australian'],
    'North America': ['American', 'Mexican', 'Canadian'],
  };
  
  const firstNames = ['Lucas', 'Marco', 'David', 'Carlos', 'Antonio', 'Miguel', 'Javier', 'Daniel', 'Rafael', 'Diego'];
  const lastNames = ['Silva', 'Santos', 'Garcia', 'Rodriguez', 'Martinez', 'Lopez', 'Gonzalez', 'Hernandez'];
  const positions = position ? [position] : ['GK', 'DR', 'DC', 'DM', 'MC', 'AMC', 'AMR', 'AML', 'STC'];
  
  const scouted = [];
  
  for (let i = 0; i < count; i++) {
    const pos = positions[Math.floor(Math.random() * positions.length)];
    const age = 18 + Math.floor(Math.random() * 12);
    const potential = minPotential + Math.floor(Math.random() * (95 - minPotential));
    
    scouted.push({
      id: uuidv4(),
      firstName: firstNames[Math.floor(Math.random() * firstNames.length)],
      lastName: lastNames[Math.floor(Math.random() * lastNames.length)],
      age,
      position: pos,
      nationality: nationalities[region]?.[Math.floor(Math.random() * nationalities[region].length)] || 'Unknown',
      potential,
      estimatedValue: Math.floor(potential * 1000000 * (25 - age) / 10),
    });
  }
  
  return scouted;
}

// Mask attributes based on scouting knowledge
function maskAttributes(player: any, knowledge: number) {
  const maskStrength = (100 - knowledge) / 100;
  
  return {
    technical: maskAttributeGroup(player.attributes.technical, maskStrength),
    mental: maskAttributeGroup(player.attributes.mental, maskStrength),
    physical: maskAttributeGroup(player.attributes.physical, maskStrength),
  };
}

function maskAttributeGroup(attrs: any, maskStrength: number) {
  const masked: any = {};
  for (const [key, value] of Object.entries(attrs)) {
    const variation = Math.floor(Math.random() * 4 * maskStrength) - 2 * maskStrength;
    masked[key] = Math.max(1, Math.min(20, (value as number) + variation));
  }
  return masked;
}

function calculateEstimatedCost(player: any) {
  const avgAttr = [
    player.finishing, player.passing, player.dribbling, player.tackling,
    player.heading, player.crossing, player.firstTouch, player.technique,
  ].reduce((a, b) => a + b, 0) / 8;
  
  const ageModifier = (30 - player.age) / 10;
  return Math.floor(avgAttr * 1000000 * Math.max(0.5, ageModifier));
}

function generatePros(player: any) {
  const pros = [];
  if (player.pace > 15) pros.push('Lightning quick');
  if (player.finishing > 15) pros.push('Clinical finisher');
  if (player.passing > 15) pros.push('Excellent vision');
  if (player.tackling > 15) pros.push('Strong in the tackle');
  if (player.workRate > 15) pros.push('High work rate');
  if (player.technique > 15) pros.push('Technically gifted');
  if (player.leadership > 15) pros.push('Natural leader');
  if (player.determination > 15) pros.push('Very determined');
  
  return pros.slice(0, 3);
}

function generateCons(player: any) {
  const cons = [];
  if (player.pace < 8) cons.push('Lacks pace');
  if (player.strength < 8) cons.push('Physically weak');
  if (player.concentration < 8) cons.push('Poor concentration');
  if (player.decisions < 8) cons.push('Questionable decision making');
  if (player.heading < 8 && player.position !== 'GK') cons.push('Weak in the air');
  if (player.stamina < 10) cons.push('Low stamina');
  if (player.age > 30) cons.push('Getting older');
  
  return cons.slice(0, 2);
}

function generateRecommendation(player: any) {
  const avg = [
    player.finishing, player.passing, player.dribbling, player.tackling,
    player.heading, player.crossing, player.firstTouch, player.technique,
  ].reduce((a, b) => a + b, 0) / 8;
  
  if (avg > 16) return 'Sign at all costs - World class talent';
  if (avg > 14) return 'Highly recommended - Would improve the team';
  if (avg > 12) return 'Worth considering - Good squad option';
  if (avg > 10) return 'Backup option only';
  return 'Not recommended - Below required standard';
}

export default router;
