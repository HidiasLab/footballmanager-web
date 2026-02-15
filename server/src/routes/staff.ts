import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, clubs, players } from '../db';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Staff roles and their effects
const staffRoles = [
  { id: 'assistant_manager', name: 'Assistant Manager', effect: 'training', cost: 80000 },
  { id: 'head_coach', name: 'Head Coach', effect: 'tactics', cost: 60000 },
  { id: 'goalkeeper_coach', name: 'Goalkeeper Coach', effect: 'gk_training', cost: 40000 },
  { id: 'fitness_coach', name: 'Fitness Coach', effect: 'conditioning', cost: 35000 },
  { id: 'chief_scout', name: 'Chief Scout', effect: 'scouting', cost: 50000 },
  { id: 'head_physio', name: 'Head Physio', effect: 'injury_recovery', cost: 45000 },
  { id: 'sports_scientist', name: 'Sports Scientist', effect: 'fitness', cost: 55000 },
  { id: 'performance_analyst', name: 'Performance Analyst', effect: 'match_prep', cost: 40000 },
];

// Pre-defined staff members
const availableStaff = [
  { firstName: 'Steve', lastName: 'Holland', role: 'assistant_manager', reputation: 85 },
  { firstName: 'Juanma', lastName: 'Lillo', role: 'assistant_manager', reputation: 82 },
  { firstName: 'Hans', lastName: 'Leitert', role: 'goalkeeper_coach', reputation: 80 },
  { firstName: 'Xavi', lastName: 'Valero', role: 'goalkeeper_coach', reputation: 78 },
  { firstName: 'Antonio', lastName: 'Pintus', role: 'fitness_coach', reputation: 88 },
  { firstName: 'Simon', lastName: 'Bitcon', role: 'fitness_coach', reputation: 75 },
  { firstName: 'Andrea', lastName: 'Berta', role: 'chief_scout', reputation: 86 },
  { firstName: 'Monchi', lastName: '', role: 'chief_scout', reputation: 90 },
  { firstName: 'Dr.', lastName: 'Jim Moxon', role: 'head_physio', reputation: 80 },
  { firstName: 'Dr.', lastName: 'Roberto', role: 'head_physio', reputation: 78 },
  { firstName: 'Julen', lastName: 'Masach', role: 'head_coach', reputation: 76 },
  { firstName: 'Carlos', lastName: 'Vicens', role: 'head_coach', reputation: 74 },
  { firstName: 'John', lastName: 'Doran', role: 'sports_scientist', reputation: 77 },
  { firstName: 'Ben', lastName: 'Dawson', role: 'performance_analyst', reputation: 73 },
];

// Get club staff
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
    
    // Get staff from club's staff field (stored as JSON)
    const staffList = JSON.parse(club.staff || '[]');
    
    res.json({
      staff: staffList,
      count: staffList.length,
      roles: staffRoles,
    });
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available staff to hire
router.get('/available', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { role, reputation } = req.query;
    
    let filtered = [...availableStaff];
    
    if (role) {
      filtered = filtered.filter(s => s.role === role);
    }
    if (reputation) {
      filtered = filtered.filter(s => s.reputation >= Number(reputation));
    }
    
    // Add some randomization and salary calculation
    const withSalary = filtered.map(s => ({
      ...s,
      salary: Math.floor(staffRoles.find(r => r.id === s.role)?.cost || 40000) * (s.reputation / 80),
    }));
    
    res.json({ staff: withSalary });
  } catch (error) {
    console.error('Get available staff error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Hire staff member
router.post('/hire', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { staffMember } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Check if already have this role
    const currentStaff = JSON.parse(club.staff || '[]');
    if (currentStaff.some((s: any) => s.role === staffMember.role)) {
      res.status(400).json({ error: 'You already have someone in this role. Fire them first.' });
      return;
    }
    
    // Check finances
    const roleInfo = staffRoles.find(r => r.id === staffMember.role);
    if (!roleInfo) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }
    
    const salary = Math.floor(roleInfo.cost * (staffMember.reputation / 80));
    
    if (club.balance < salary) {
      res.status(400).json({ error: 'Insufficient funds to hire this staff member' });
      return;
    }
    
    // Deduct hiring cost
    await db.update(clubs)
      .set({
        balance: club.balance - salary,
        weeklyWageBill: club.weeklyWageBill + Math.floor(salary / 52),
      })
      .where(eq(clubs.id, club.id));
    
    // Add to staff
    const newStaffMember = {
      id: uuidv4(),
      ...staffMember,
      salary,
      hiredDate: new Date().toISOString(),
    };
    
    currentStaff.push(newStaffMember);
    
    await db.update(clubs)
      .set({ staff: JSON.stringify(currentStaff) })
      .where(eq(clubs.id, club.id));
    
    // Apply staff effect
    await applyStaffEffect(saveId, staffMember.role, staffMember.reputation);
    
    res.json({
      message: `${staffMember.firstName} ${staffMember.lastName} hired as ${roleInfo.name}`,
      staff: newStaffMember,
      effect: roleInfo.effect,
    });
  } catch (error) {
    console.error('Hire staff error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fire staff member
router.post('/fire/:staffId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, staffId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const currentStaff = JSON.parse(club.staff || '[]');
    const staffIndex = currentStaff.findIndex((s: any) => s.id === staffId);
    
    if (staffIndex === -1) {
      res.status(404).json({ error: 'Staff member not found' });
      return;
    }
    
    const firedStaff = currentStaff[staffIndex];
    const compensation = Math.floor(firedStaff.salary * 0.25); // 25% severance
    
    // Remove from staff
    currentStaff.splice(staffIndex, 1);
    
    await db.update(clubs)
      .set({
        balance: club.balance - compensation,
        weeklyWageBill: club.weeklyWageBill - Math.floor(firedStaff.salary / 52),
        staff: JSON.stringify(currentStaff),
      })
      .where(eq(clubs.id, club.id));
    
    res.json({
      message: `${firedStaff.firstName} ${firedStaff.lastName} has been fired`,
      compensationPaid: compensation,
    });
  } catch (error) {
    console.error('Fire staff error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get staff effects summary
router.get('/effects', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const staffList = JSON.parse(club.staff || '[]');
    
    // Calculate cumulative effects
    const effects = {
      training: 0,
      tactics: 0,
      gk_training: 0,
      conditioning: 0,
      scouting: 0,
      injury_recovery: 0,
      fitness: 0,
      match_prep: 0,
    };
    
    staffList.forEach((staff: any) => {
      const role = staffRoles.find(r => r.id === staff.role);
      if (role && role.effect) {
        effects[role.effect as keyof typeof effects] += (staff.reputation - 70) / 5;
      }
    });
    
    res.json({
      effects,
      totalStaff: staffList.length,
      monthlyWages: staffList.reduce((sum: number, s: any) => sum + (s.salary / 12), 0),
    });
  } catch (error) {
    console.error('Get effects error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Apply staff effect to club
async function applyStaffEffect(saveId: string, role: string, reputation: number) {
  const effectStrength = (reputation - 70) / 5;
  
  switch (role) {
    case 'fitness_coach':
      // Improve player conditioning
      await db.update(players)
        .set({ condition: sql`min(100, ${players.condition} + ${effectStrength})` })
        .where(eq(players.saveId, saveId));
      break;
    case 'head_physio':
      // Heal injured players faster
      await db.update(players)
        .set({ injuryDuration: sql`max(0, ${players.injuryDuration} - ${Math.floor(effectStrength)})` })
        .where(and(eq(players.saveId, saveId), eq(players.isInjured, true)));
      break;
    // Other effects applied during relevant gameplay phases
  }
}

export default router;
