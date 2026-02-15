import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, clubs, players } from '../db';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Set piece types
const SET_PIECE_TYPES = {
  corner_attack: 'Attacking Corner',
  corner_defend: 'Defending Corner',
  free_kick_direct: 'Direct Free Kick',
  free_kick_indirect: 'Indirect Free Kick',
  throw_in: 'Long Throw',
  penalty: 'Penalty',
};

// Set piece strategies
const STRATEGIES = {
  corner_attack: [
    { id: 'near_post', name: 'Near Post Flick', description: 'Delivery to near post for flick-on', effectiveness: 75 },
    { id: 'far_post', name: 'Far Post Header', description: 'Deep delivery for back post header', effectiveness: 80 },
    { id: 'edge_box', name: 'Edge of Box Shot', description: 'Short corner to edge of box for shot', effectiveness: 65 },
    { id: 'training_ground', name: 'Training Ground Routine', description: 'Rehearsed routine with multiple options', effectiveness: 85 },
    { id: 'low_cross', name: 'Low Cross', description: 'Driven delivery along ground', effectiveness: 70 },
    { id: 'crowd_keeper', name: 'Crowd the Keeper', description: 'Multiple players attack near post', effectiveness: 72 },
  ],
  corner_defend: [
    { id: 'zonal', name: 'Zonal Marking', description: 'Players defend specific zones', effectiveness: 78 },
    { id: 'man_marking', name: 'Man Marking', description: 'Each player marks an opponent', effectiveness: 75 },
    { id: 'mixed', name: 'Mixed Zonal/Man', description: 'Best of both systems', effectiveness: 82 },
    { id: 'keeper_claim', name: 'Keeper Claims All', description: 'Goalkeeper comes for everything', effectiveness: 70 },
  ],
  free_kick_direct: [
    { id: 'power', name: 'Power Strike', description: 'Hit it with power through the wall', effectiveness: 68 },
    { id: 'placement', name: 'Placement', description: 'Precision over power', effectiveness: 75 },
    { id: 'knuckleball', name: 'Knuckleball', description: 'Unpredictable movement', effectiveness: 72 },
    { id: 'chip', name: 'Chip Over Wall', description: 'Lofted over the defensive wall', effectiveness: 65 },
  ],
  free_kick_indirect: [
    { id: 'short_pass', name: 'Short Pass Routine', description: 'Pass to teammate for shot', effectiveness: 70 },
    { id: 'cross', name: 'Cross to Box', description: 'Deliver into penalty area', effectiveness: 75 },
    { id: 'layoff', name: 'Lay-off Shot', description: 'Tap to side for first-time shot', effectiveness: 78 },
    { id: 'dummy', name: 'Dummy Run', description: 'Deceive defenders with movement', effectiveness: 72 },
  ],
  throw_in: [
    { id: 'long_throw', name: 'Long Throw', description: 'Launch into penalty area', effectiveness: 75 },
    { id: 'short', name: 'Short Routine', description: 'Quick combination play', effectiveness: 70 },
    { id: 'straight', name: 'Straight to Feet', description: 'Simple retention', effectiveness: 65 },
  ],
  penalty: [
    { id: 'power', name: 'Power Penalty', description: 'Strike with force', effectiveness: 85 },
    { id: 'placement', name: 'Placement Penalty', description: 'Precision into corner', effectiveness: 88 },
    { id: 'panenka', name: 'Panenka', description: 'Chip down middle', effectiveness: 70 },
    { id: 'stutter', name: 'Stutter Step', description: 'Wait for keeper to move', effectiveness: 75 },
  ],
};

// Get set piece strategies
router.get('/strategies/:type', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { type } = req.params;
    
    const strategies = STRATEGIES[type as keyof typeof STRATEGIES];
    
    if (!strategies) {
      res.status(400).json({ error: 'Invalid set piece type' });
      return;
    }
    
    res.json({ strategies });
  } catch (error) {
    console.error('Get strategies error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get club set pieces
router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    // Get players for assignments
    const players = await db.query.players.findMany({
      where: eq(players.clubId, club.id),
    });
    
    res.json({
      setPieces,
      players: players.map(p => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attributes: {
          crossing: p.crossing,
          heading: p.heading,
          technique: p.technique,
          jumping: p.jumping,
          strength: p.strength,
        },
      })),
    });
  } catch (error) {
    console.error('Get set pieces error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create/update set piece routine
router.post('/routine', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { type, strategy, name, assignments, instructions } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    if (!setPieces[type]) {
      setPieces[type] = [];
    }
    
    const routine = {
      id: uuidv4(),
      name: name || `${strategy.name} Routine`,
      strategyId: strategy.id,
      strategyName: strategy.name,
      type,
      assignments,
      instructions,
      successRate: 0,
      timesUsed: 0,
      timesSuccessful: 0,
      createdAt: new Date().toISOString(),
    };
    
    setPieces[type].push(routine);
    
    await db.update(clubs)
      .set({ setPieces: JSON.stringify(setPieces) })
      .where(eq(clubs.id, club.id));
    
    res.status(201).json({
      message: 'Set piece routine created',
      routine,
    });
  } catch (error) {
    console.error('Create routine error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update set piece routine
router.put('/routine/:routineId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, routineId } = req.params;
    const updates = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    // Find routine in any category
    let found = false;
    for (const type of Object.keys(setPieces)) {
      const routineIndex = setPieces[type].findIndex((r: any) => r.id === routineId);
      if (routineIndex !== -1) {
        setPieces[type][routineIndex] = { ...setPieces[type][routineIndex], ...updates };
        found = true;
        break;
      }
    }
    
    if (!found) {
      res.status(404).json({ error: 'Routine not found' });
      return;
    }
    
    await db.update(clubs)
      .set({ setPieces: JSON.stringify(setPieces) })
      .where(eq(clubs.id, club.id));
    
    res.json({ message: 'Routine updated' });
  } catch (error) {
    console.error('Update routine error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete set piece routine
router.delete('/routine/:routineId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, routineId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    for (const type of Object.keys(setPieces)) {
      const routineIndex = setPieces[type].findIndex((r: any) => r.id === routineId);
      if (routineIndex !== -1) {
        setPieces[type].splice(routineIndex, 1);
        break;
      }
    }
    
    await db.update(clubs)
      .set({ setPieces: JSON.stringify(setPieces) })
      .where(eq(clubs.id, club.id));
    
    res.json({ message: 'Routine deleted' });
  } catch (error) {
    console.error('Delete routine error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Record set piece usage in match
router.post('/record-usage', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { routineId, successful, type } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    // Find and update routine
    for (const category of Object.keys(setPieces)) {
      const routine = setPieces[category].find((r: any) => r.id === routineId);
      if (routine) {
        routine.timesUsed = (routine.timesUsed || 0) + 1;
        if (successful) {
          routine.timesSuccessful = (routine.timesSuccessful || 0) + 1;
        }
        routine.successRate = Math.floor((routine.timesSuccessful / routine.timesUsed) * 100);
        break;
      }
    }
    
    await db.update(clubs)
      .set({ setPieces: JSON.stringify(setPieces) })
      .where(eq(clubs.id, club.id));
    
    res.json({ message: 'Usage recorded' });
  } catch (error) {
    console.error('Record usage error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get player recommendations for set pieces
router.get('/recommendations/:type', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, type } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const players = await db.query.players.findMany({
      where: eq(players.clubId, club.id),
    });
    
    const recommendations: Record<string, any> = {};
    
    // Corner takers (best crossing)
    recommendations.cornerTakers = players
      .filter(p => p.crossing > 12)
      .sort((a, b) => b.crossing - a.crossing)
      .slice(0, 3)
      .map(p => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attribute: p.crossing,
        attributeName: 'Crossing',
      }));
    
    // Free kick takers (best technique)
    recommendations.freeKickTakers = players
      .filter(p => p.technique > 13)
      .sort((a, b) => b.technique - a.technique)
      .slice(0, 3)
      .map(p => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attribute: p.technique,
        attributeName: 'Technique',
      }));
    
    // Aerial threats (heading + jumping)
    recommendations.aerialThreats = players
      .filter(p => p.position !== 'GK')
      .map(p => ({ ...p, aerialAbility: (p.heading + p.jumping) / 2 }))
      .sort((a: any, b: any) => b.aerialAbility - a.aerialAbility)
      .slice(0, 6)
      .map((p: any) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attribute: Math.floor(p.aerialAbility),
        attributeName: 'Aerial Ability',
      }));
    
    // Long throw specialists
    recommendations.longThrowers = players
      .filter(p => p.strength > 14)
      .sort((a, b) => b.strength - a.strength)
      .slice(0, 2)
      .map(p => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attribute: p.strength,
        attributeName: 'Strength',
      }));
    
    // Penalty takers (technique + composure)
    recommendations.penaltyTakers = players
      .filter(p => p.technique > 12 && p.determination > 12)
      .map(p => ({ ...p, penaltyAbility: (p.technique + p.determination) / 2 }))
      .sort((a: any, b: any) => b.penaltyAbility - a.penaltyAbility)
      .slice(0, 3)
      .map((p: any) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        position: p.position,
        attribute: Math.floor(p.penaltyAbility),
        attributeName: 'Penalty Ability',
      }));
    
    res.json({ recommendations });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get set piece statistics
router.get('/statistics', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    // Calculate statistics
    const stats = {
      totalRoutines: 0,
      totalUses: 0,
      totalSuccesses: 0,
      overallSuccessRate: 0,
      byType: {} as Record<string, any>,
    };
    
    for (const [type, routines] of Object.entries(setPieces)) {
      const typeRoutines = routines as any[];
      const typeUses = typeRoutines.reduce((sum, r) => sum + (r.timesUsed || 0), 0);
      const typeSuccesses = typeRoutines.reduce((sum, r) => sum + (r.timesSuccessful || 0), 0);
      
      stats.totalRoutines += typeRoutines.length;
      stats.totalUses += typeUses;
      stats.totalSuccesses += typeSuccesses;
      
      stats.byType[type] = {
        routines: typeRoutines.length,
        uses: typeUses,
        successes: typeSuccesses,
        successRate: typeUses > 0 ? Math.floor((typeSuccesses / typeUses) * 100) : 0,
      };
    }
    
    stats.overallSuccessRate = stats.totalUses > 0 
      ? Math.floor((stats.totalSuccesses / stats.totalUses) * 100)
      : 0;
    
    res.json({ statistics: stats });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Simulate set piece outcome (for testing)
router.post('/simulate', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { routineId, matchContext } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const setPieces = JSON.parse(club.setPieces || '{}');
    
    // Find routine
    let routine = null;
    for (const category of Object.keys(setPieces)) {
      routine = setPieces[category].find((r: any) => r.id === routineId);
      if (routine) break;
    }
    
    if (!routine) {
      res.status(404).json({ error: 'Routine not found' });
      return;
    }
    
    // Get strategy effectiveness
    const strategy = Object.values(STRATEGIES)
      .flat()
      .find((s: any) => s.id === routine.strategyId);
    
    const baseEffectiveness = strategy?.effectiveness || 70;
    
    // Modify by practice (times used)
    const practiceBonus = Math.min(10, (routine.timesUsed || 0) * 0.5);
    
    // Modify by match context
    let contextModifier = 0;
    if (matchContext?.pressure === 'high') contextModifier = -5;
    if (matchContext?.pressure === 'low') contextModifier = 5;
    
    const finalEffectiveness = baseEffectiveness + practiceBonus + contextModifier;
    
    // Roll for success
    const roll = Math.random() * 100;
    const successful = roll < finalEffectiveness;
    
    // Generate outcome description
    const outcomes = successful 
      ? ['Goal!', 'Great chance saved', 'Header just wide', 'Hit the post']
      : ['Cleared by defense', 'Overhit delivery', 'Caught by keeper', 'Offside given'];
    
    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    
    res.json({
      successful,
      outcome,
      effectiveness: finalEffectiveness,
      roll: Math.floor(roll),
    });
  } catch (error) {
    console.error('Simulate error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
