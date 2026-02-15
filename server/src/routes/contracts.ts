import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, players, clubs } from '../db';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Contract types
const contractTypes = {
  full_time: { minWage: 10000, maxWage: 500000 },
  part_time: { minWage: 5000, maxWage: 25000 },
  youth: { minWage: 500, maxWage: 5000 },
};

// Get contract demands for a player
router.get('/demands/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    
    const player = await db.query.players.findFirst({
      where: and(eq(players.id, playerId), eq(players.saveId, saveId)),
    });
    
    if (!player) {
      res.status(404).json({ error: 'Player not found' });
      return;
    }
    
    // Calculate demands based on player quality
    const avgAttr = [
      player.finishing, player.passing, player.dribbling, player.tackling,
      player.heading, player.crossing, player.firstTouch, player.technique,
      player.determination, player.workRate, player.positioning, player.vision,
      player.pace, player.acceleration, player.stamina, player.strength,
    ].reduce((a, b) => a + b, 0) / 16;
    
    const baseWage = Math.floor(avgAttr * 5000);
    const demandedWage = baseWage + Math.floor(Math.random() * baseWage * 0.2);
    
    // Contract length demand
    const age = player.age;
    let preferredLength = 3; // years
    if (age < 21) preferredLength = 4; // Young want longer
    if (age > 30) preferredLength = 2; // Old want shorter
    
    // Squad status demand
    let demandedStatus = player.contract.squadStatus;
    if (avgAttr > 15) demandedStatus = 'key';
    else if (avgAttr > 13) demandedStatus = 'first_team';
    
    // Release clause demand (if key player)
    const releaseClause = avgAttr > 14 ? Math.floor(demandedWage * 52 * 2) : null;
    
    res.json({
      demands: {
        wage: demandedWage,
        contractLength: preferredLength,
        squadStatus: demandedStatus,
        releaseClause,
        signingOnFee: Math.floor(demandedWage * 2),
      },
      player: {
        name: `${player.firstName} ${player.lastName}`,
        age: player.age,
        currentWage: player.contract.wage,
        currentExpiry: player.contractExpiry,
        morale: player.morale,
      },
    });
  } catch (error) {
    console.error('Get demands error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Negotiate contract
router.post('/negotiate/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    const { wage, contractLength, squadStatus, releaseClause } = req.body;
    
    const player = await db.query.players.findFirst({
      where: and(eq(players.id, playerId), eq(players.saveId, saveId)),
    });
    
    const club = await db.query.clubs.findFirst({
      where: and(eq(clubs.saveId, saveId)),
    });
    
    if (!player || !club) {
      res.status(404).json({ error: 'Player or club not found' });
      return;
    }
    
    // Check if club can afford
    if (wage > club.wageBudget * 0.15) {
      res.status(400).json({ error: 'Wage exceeds club budget limits' });
      return;
    }
    
    // Calculate acceptance chance
    let acceptanceChance = 0.5;
    
    // Wage factor
    const currentWage = player.contract.wage;
    if (wage > currentWage * 1.3) acceptanceChance += 0.3;
    else if (wage > currentWage * 1.1) acceptanceChance += 0.15;
    else if (wage < currentWage) acceptanceChance -= 0.2;
    
    // Morale factor
    acceptanceChance += (player.morale - 50) / 200;
    
    // Squad status factor
    const statusRank = { youth: 0, backup: 1, rotation: 2, first_team: 3, key: 4 };
    const currentRank = statusRank[player.contract.squadStatus as keyof typeof statusRank] || 0;
    const newRank = statusRank[squadStatus as keyof typeof statusRank] || 0;
    if (newRank > currentRank) acceptanceChance += 0.1;
    
    // Random variance
    acceptanceChance += (Math.random() - 0.5) * 0.2;
    
    // Clamp
    acceptanceChance = Math.max(0.1, Math.min(0.95, acceptanceChance));
    
    const accepted = Math.random() < acceptanceChance;
    
    if (accepted) {
      // Calculate new contract expiry
      const now = new Date();
      const newExpiry = new Date(now.getFullYear() + contractLength, 5, 30); // June 30
      
      await db.update(players)
        .set({
          contract: {
            wage,
            squadStatus,
          },
          contractExpiry: newExpiry.toISOString().split('T')[0],
          morale: Math.min(100, player.morale + 10),
        })
        .where(eq(players.id, playerId));
      
      res.json({
        accepted: true,
        message: 'Contract agreed!',
        contract: {
          wage,
          length: contractLength,
          squadStatus,
          expiry: newExpiry.toISOString().split('T')[0],
        },
      });
    } else {
      // Counter offer
      const counterWage = Math.floor(wage * 1.15);
      const counterLength = contractLength + 1;
      
      res.json({
        accepted: false,
        message: 'Contract rejected. Player has made a counter-offer.',
        counterOffer: {
          wage: counterWage,
          length: counterLength,
          squadStatus: demandedStatus(player),
        },
      });
    }
  } catch (error) {
    console.error('Negotiate error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Release a player from contract
router.post('/release/:playerId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, playerId } = req.params;
    
    const player = await db.query.players.findFirst({
      where: and(eq(players.id, playerId), eq(players.saveId, saveId)),
    });
    
    if (!player) {
      res.status(404).json({ error: 'Player not found' });
      return;
    }
    
    // Calculate release fee (remaining contract value)
    const remainingYears = Math.max(0, new Date(player.contractExpiry).getFullYear() - new Date().getFullYear());
    const releaseFee = player.contract.wage * 52 * remainingYears * 0.5; // 50% of remaining wages
    
    // Remove player or set as free agent
    await db.delete(players).where(eq(players.id, playerId));
    
    res.json({
      message: 'Player released',
      compensationPaid: Math.floor(releaseFee),
      playerName: `${player.firstName} ${player.lastName}`,
    });
  } catch (error) {
    console.error('Release error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List expiring contracts
router.get('/expiring', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { days = 180 } = req.query;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() + Number(days));
    
    const expiringPlayers = await db.query.players.findMany({
      where: and(
        eq(players.saveId, saveId),
        sql`${players.contractExpiry} <= ${cutoffDate.toISOString()}`,
      ),
    });
    
    res.json({
      players: expiringPlayers,
      count: expiringPlayers.length,
      withinDays: days,
    });
  } catch (error) {
    console.error('Get expiring error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function demandedStatus(player: any): string {
  const avgAttr = [
    player.finishing, player.passing, player.dribbling, player.tackling,
    player.heading, player.crossing, player.firstTouch, player.technique,
  ].reduce((a, b) => a + b, 0) / 8;
  
  if (avgAttr > 15) return 'key';
  if (avgAttr > 13) return 'first_team';
  if (avgAttr > 11) return 'rotation';
  return 'backup';
}

export default router;
