import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, clubs, players, matches, news, saves } from '../db';
import { eq, and, sql, between } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Financial transaction types
const TRANSACTION_TYPES = {
  matchday_revenue: 'Matchday Revenue',
  season_ticket: 'Season Ticket Sales',
  sponsorship: 'Sponsorship',
  tv_rights: 'TV Rights',
  prize_money: 'Prize Money',
  player_sale: 'Player Sale',
  player_purchase: 'Player Purchase',
  wages: 'Wages',
  staff_wages: 'Staff Wages',
  facility_upgrade: 'Facility Upgrade',
  loan_repayment: 'Loan Repayment',
  interest: 'Interest',
  merchandise: 'Merchandise Sales',
  other: 'Other',
};

// Sponsor tiers
const SPONSOR_TIERS = [
  { tier: 'global', name: 'Global Partner', minReputation: 180, baseAmount: 50000000, maxAmount: 150000000 },
  { tier: 'platinum', name: 'Platinum Sponsor', minReputation: 150, baseAmount: 20000000, maxAmount: 50000000 },
  { tier: 'gold', name: 'Gold Sponsor', minReputation: 120, baseAmount: 8000000, maxAmount: 20000000 },
  { tier: 'silver', name: 'Silver Sponsor', minReputation: 90, baseAmount: 3000000, maxAmount: 8000000 },
  { tier: 'regional', name: 'Regional Partner', minReputation: 60, baseAmount: 500000, maxAmount: 3000000 },
];

// Pre-defined sponsors
const AVAILABLE_SPONSORS = [
  { name: 'Nike', type: 'kit', tier: 'global', industry: 'Sportswear' },
  { name: 'Adidas', type: 'kit', tier: 'global', industry: 'Sportswear' },
  { name: 'Puma', type: 'kit', tier: 'platinum', industry: 'Sportswear' },
  { name: 'Fly Emirates', type: 'main', tier: 'global', industry: 'Airline' },
  { name: 'Etihad Airways', type: 'main', tier: 'global', industry: 'Airline' },
  { name: 'Qatar Airways', type: 'main', tier: 'global', industry: 'Airline' },
  { name: 'Standard Chartered', type: 'main', tier: 'platinum', industry: 'Banking' },
  { name: 'Chevrolet', type: 'main', tier: 'platinum', industry: 'Automotive' },
  { name: 'TeamViewer', type: 'main', tier: 'gold', industry: 'Technology' },
  { name: 'Cazoo', type: 'main', tier: 'gold', industry: 'Automotive' },
  { name: 'Betway', type: 'main', tier: 'silver', industry: 'Gambling' },
  { name: 'DraftKings', type: 'main', tier: 'silver', industry: 'Gambling' },
  { name: 'Local Business A', type: 'sleeve', tier: 'regional', industry: 'Local' },
  { name: 'Local Business B', type: 'sleeve', tier: 'regional', industry: 'Local' },
];

// Get club financial overview
router.get('/overview', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Calculate financial metrics
    const playersList = await db.query.players.findMany({
      where: eq(players.clubId, club.id),
    });
    
    const weeklyWages = playersList.reduce((sum, p) => sum + (p.wage || 0), 0);
    const annualWages = weeklyWages * 52;
    const monthlyWages = weeklyWages * 4.33;
    
    // Parse sponsors
    const sponsors = JSON.parse(club.sponsors || '[]');
    const sponsorIncome = sponsors.reduce((sum: number, s: any) => sum + (s.annualValue / 52), 0);
    
    // Calculate stadium capacity utilization
    const avgAttendance = club.avgAttendance || Math.floor(club.stadiumCapacity * 0.85);
    const attendanceRate = (avgAttendance / club.stadiumCapacity) * 100;
    
    // Ticket prices (vary by competition)
    const ticketPrices = {
      league: 45,
      cup: 35,
      european: 75,
    };
    
    // Estimate matchday revenue
    const homeMatches = 19; // League only
    const avgTicketPrice = ticketPrices.league;
    const matchdayRevenue = avgAttendance * avgTicketPrice * homeMatches;
    
    // Get monthly breakdown
    const currentMonth = new Date().getMonth();
    const transactions = await getMonthlyTransactions(saveId, club.id, currentMonth);
    
    res.json({
      overview: {
        balance: club.balance,
        transferBudget: club.transferBudget,
        wageBudget: club.wageBudget,
        weeklyWageBill: weeklyWages,
        monthlyWageBill: monthlyWages,
        annualWageBill: annualWages,
        wageBudgetUsed: (weeklyWages / club.wageBudget) * 100,
      },
      revenue: {
        matchday: matchdayRevenue,
        seasonTickets: Math.floor(matchdayRevenue * 0.4),
        sponsorship: sponsorIncome * 52,
        tvRights: calculateTvRights(club),
        prizeMoney: 0, // Calculate based on performance
        merchandise: Math.floor(avgAttendance * 10 * homeMatches),
      },
      expenses: {
        wages: annualWages,
        staffWages: Math.floor(annualWages * 0.15),
        facilityMaintenance: Math.floor(club.stadiumCapacity * 100),
        youthInvestment: JSON.parse(club.individualTraining || '{}').youthBudget || 0,
      },
      stadium: {
        name: club.stadiumName,
        capacity: club.stadiumCapacity,
        avgAttendance,
        attendanceRate: Math.floor(attendanceRate),
        ticketPrices,
      },
      sponsors,
      transactions,
      projections: generateFinancialProjections(club, weeklyWages),
    });
  } catch (error) {
    console.error('Get financial overview error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available sponsors
router.get('/sponsors/available', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Filter sponsors by club reputation
    const eligibleSponsors = AVAILABLE_SPONSORS.filter(sponsor => {
      const tier = SPONSOR_TIERS.find(t => t.tier === sponsor.tier);
      return tier && club.reputation >= tier.minReputation;
    }).map(sponsor => {
      const tier = SPONSOR_TIERS.find(t => t.tier === sponsor.tier)!;
      const reputationModifier = club.reputation / 100;
      const value = Math.floor(
        tier.baseAmount + (tier.maxAmount - tier.baseAmount) * (reputationModifier - 1) * 0.5
      );
      
      return {
        ...sponsor,
        annualValue: Math.min(value, tier.maxAmount),
        contractLength: 3 + Math.floor(Math.random() * 3), // 3-5 years
      };
    });
    
    res.json({ sponsors: eligibleSponsors });
  } catch (error) {
    console.error('Get available sponsors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Sign sponsor deal
router.post('/sponsors/sign', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { sponsorId, sponsorData } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const currentSponsors = JSON.parse(club.sponsors || '[]');
    
    // Check if slot is available
    const slotTaken = currentSponsors.some((s: any) => s.type === sponsorData.type);
    if (slotTaken) {
      res.status(400).json({ error: `You already have a ${sponsorData.type} sponsor. Terminate existing deal first.` });
      return;
    }
    
    const newSponsor = {
      id: uuidv4(),
      ...sponsorData,
      signedDate: new Date().toISOString(),
      expiryDate: new Date(Date.now() + sponsorData.contractLength * 365 * 24 * 60 * 60 * 1000).toISOString(),
    };
    
    currentSponsors.push(newSponsor);
    
    await db.update(clubs)
      .set({ sponsors: JSON.stringify(currentSponsors) })
      .where(eq(clubs.id, club.id));
    
    // Award initial payment
    await addTransaction(saveId, club.id, {
      type: 'sponsorship',
      amount: Math.floor(newSponsor.annualValue * 0.3), // 30% upfront
      description: `Sponsorship deal signed with ${newSponsor.name}`,
      date: new Date(),
    });
    
    // Create news
    await db.insert(news).values({
      id: uuidv4(),
      saveId,
      clubId: club.id,
      date: new Date(),
      type: 'general',
      title: 'New Sponsorship Deal',
      content: `${club.name} has announced a new ${sponsorData.contractLength}-year partnership with ${sponsorData.name} worth €${(sponsorData.annualValue / 1000000).toFixed(1)}M annually.`,
    });
    
    res.json({
      message: 'Sponsor deal signed',
      sponsor: newSponsor,
      upfrontPayment: Math.floor(newSponsor.annualValue * 0.3),
    });
  } catch (error) {
    console.error('Sign sponsor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Terminate sponsor deal
router.post('/sponsors/terminate/:sponsorId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, sponsorId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const sponsors = JSON.parse(club.sponsors || '[]');
    const sponsorIndex = sponsors.findIndex((s: any) => s.id === sponsorId);
    
    if (sponsorIndex === -1) {
      res.status(404).json({ error: 'Sponsor not found' });
      return;
    }
    
    const sponsor = sponsors[sponsorIndex];
    const terminationFee = Math.floor(sponsor.annualValue * 0.5); // 50% termination fee
    
    sponsors.splice(sponsorIndex, 1);
    
    await db.update(clubs)
      .set({ 
        sponsors: JSON.stringify(sponsors),
        balance: club.balance - terminationFee,
      })
      .where(eq(clubs.id, club.id));
    
    await addTransaction(saveId, club.id, {
      type: 'other',
      amount: -terminationFee,
      description: `Termination fee for ${sponsor.name} deal`,
      date: new Date(),
    });
    
    res.json({
      message: 'Sponsor deal terminated',
      terminationFee,
    });
  } catch (error) {
    console.error('Terminate sponsor error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Adjust ticket prices
router.post('/ticket-prices', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { league, cup, european } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    const prices = { league, cup, european };
    
    // Validate prices
    if (league < 10 || league > 200 || cup < 10 || cup > 200 || european < 10 || european > 300) {
      res.status(400).json({ error: 'Invalid price range' });
      return;
    }
    
    await db.update(clubs)
      .set({ ticketPrices: JSON.stringify(prices) })
      .where(eq(clubs.id, club.id));
    
    res.json({
      message: 'Ticket prices updated',
      prices,
    });
  } catch (error) {
    console.error('Update ticket prices error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process matchday revenue
router.post('/matchday-revenue', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { matchId, attendance, competition } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    const match = await db.query.matches.findFirst({
      where: eq(matches.id, matchId),
    });
    
    if (!club || !match) {
      res.status(404).json({ error: 'Club or match not found' });
      return;
    }
    
    // Get ticket prices
    const prices = JSON.parse(club.ticketPrices || '{"league":45,"cup":35,"european":75}');
    const price = prices[competition] || prices.league;
    
    // Calculate revenue
    const ticketRevenue = attendance * price;
    const concessionRevenue = Math.floor(attendance * 8); // £8 per person on avg for food/drinks/merch
    const totalRevenue = ticketRevenue + concessionRevenue;
    
    // Update club balance
    await db.update(clubs)
      .set({ balance: club.balance + totalRevenue })
      .where(eq(clubs.id, club.id));
    
    // Record transaction
    await addTransaction(saveId, club.id, {
      type: 'matchday_revenue',
      amount: totalRevenue,
      description: `Matchday revenue vs ${match.awayClubName} (${attendance.toLocaleString()} attendance)`,
      date: new Date(),
    });
    
    // Update average attendance
    const currentAvg = club.avgAttendance || 0;
    const matchesPlayed = (club.homeMatchesPlayed || 0) + 1;
    const newAvg = Math.floor((currentAvg * (matchesPlayed - 1) + attendance) / matchesPlayed);
    
    await db.update(clubs)
      .set({ 
        avgAttendance: newAvg,
        homeMatchesPlayed: matchesPlayed,
      })
      .where(eq(clubs.id, club.id));
    
    res.json({
      message: 'Matchday revenue processed',
      revenue: {
        tickets: ticketRevenue,
        concessions: concessionRevenue,
        total: totalRevenue,
      },
      attendance,
    });
  } catch (error) {
    console.error('Process matchday revenue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get financial transactions
router.get('/transactions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { month, year, type } = req.query;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get transactions from club's transaction log
    const transactions = JSON.parse(club.transactions || '[]');
    
    // Filter by month/year if provided
    let filtered = transactions;
    if (month !== undefined) {
      filtered = filtered.filter((t: any) => new Date(t.date).getMonth() === Number(month));
    }
    if (year !== undefined) {
      filtered = filtered.filter((t: any) => new Date(t.date).getFullYear() === Number(year));
    }
    if (type) {
      filtered = filtered.filter((t: any) => t.type === type);
    }
    
    // Sort by date (newest first)
    filtered.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    // Calculate totals
    const income = filtered.filter((t: any) => t.amount > 0).reduce((sum: number, t: any) => sum + t.amount, 0);
    const expenses = filtered.filter((t: any) => t.amount < 0).reduce((sum: number, t: any) => sum + Math.abs(t.amount), 0);
    
    res.json({
      transactions: filtered.slice(0, 100), // Limit to last 100
      summary: {
        income,
        expenses,
        net: income - expenses,
        count: filtered.length,
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process weekly wages
router.post('/process-wages', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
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
    
    const playerWages = players.reduce((sum, p) => sum + (p.wage || 0), 0);
    const staffWages = Math.floor(playerWages * 0.15); // Staff wages ~15% of player wages
    const totalWages = playerWages + staffWages;
    
    // Deduct wages
    await db.update(clubs)
      .set({ balance: club.balance - totalWages })
      .where(eq(clubs.id, club.id));
    
    // Record transactions
    await addTransaction(saveId, club.id, {
      type: 'wages',
      amount: -playerWages,
      description: 'Weekly player wages',
      date: new Date(),
    });
    
    await addTransaction(saveId, club.id, {
      type: 'staff_wages',
      amount: -staffWages,
      description: 'Weekly staff wages',
      date: new Date(),
    });
    
    res.json({
      message: 'Weekly wages processed',
      wages: {
        players: playerWages,
        staff: staffWages,
        total: totalWages,
      },
    });
  } catch (error) {
    console.error('Process wages error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Request budget increase from board
router.post('/request-budget', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { type, amount, reason } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Board approval logic based on club finances and reputation
    const financialHealth = club.balance / (club.weeklyWageBill * 52);
    const reputationFactor = club.reputation / 200;
    
    let approvalChance = 0.3; // Base 30%
    approvalChance += Math.min(0.4, financialHealth * 0.1); // Up to +40% for good finances
    approvalChance += reputationFactor * 0.3; // Up to +30% for reputation
    
    // Adjust for request size
    const currentBudget = type === 'transfer' ? club.transferBudget : club.wageBudget;
    const increaseRatio = amount / currentBudget;
    approvalChance -= increaseRatio * 0.3; // Penalty for large requests
    
    const approved = Math.random() < approvalChance;
    
    if (approved) {
      if (type === 'transfer') {
        await db.update(clubs)
          .set({ transferBudget: club.transferBudget + amount })
          .where(eq(clubs.id, club.id));
      } else {
        await db.update(clubs)
          .set({ wageBudget: club.wageBudget + amount })
          .where(eq(clubs.id, club.id));
      }
      
      await db.insert(news).values({
        id: uuidv4(),
        saveId,
        clubId: club.id,
        date: new Date(),
        type: 'general',
        title: 'Budget Increase Approved',
        content: `The board has approved a €${(amount / 1000000).toFixed(1)}M increase to the ${type} budget.`,
      });
      
      res.json({
        approved: true,
        message: 'Budget increase approved!',
        newBudget: type === 'transfer' ? club.transferBudget + amount : club.wageBudget + amount,
      });
    } else {
      res.json({
        approved: false,
        message: 'The board has rejected your budget request. Improve club finances or performance and try again.',
      });
    }
  } catch (error) {
    console.error('Request budget error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get board confidence
router.get('/board-confidence', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Calculate confidence factors
    const financialHealth = Math.min(100, (club.balance / 100000000) * 100);
    const wageCompliance = Math.min(100, (club.wageBudget / (club.weeklyWageBill * 52)) * 100);
    
    // These would be calculated from actual performance data
    const leaguePerformance = 70; // Placeholder
    const cupPerformance = 60; // Placeholder
    const europeanPerformance = 50; // Placeholder
    
    const overallConfidence = Math.floor(
      (financialHealth * 0.3) +
      (wageCompliance * 0.2) +
      (leaguePerformance * 0.3) +
      (cupPerformance * 0.1) +
      (europeanPerformance * 0.1)
    );
    
    res.json({
      confidence: overallConfidence,
      factors: {
        financialHealth,
        wageCompliance,
        leaguePerformance,
        cupPerformance,
        europeanPerformance,
      },
      status: overallConfidence > 80 ? 'Excellent' : overallConfidence > 60 ? 'Good' : overallConfidence > 40 ? 'Fair' : 'Poor',
    });
  } catch (error) {
    console.error('Get board confidence error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions
async function getMonthlyTransactions(saveId: string, clubId: string, month: number) {
  // Simplified - would fetch from DB in real implementation
  return [];
}

function calculateTvRights(club: any): number {
  // TV rights based on league position and reputation
  const baseAmount = 100000000; // £100M base for Premier League
  const reputationModifier = club.reputation / 100;
  return Math.floor(baseAmount * reputationModifier);
}

function generateFinancialProjections(club: any, weeklyWages: number) {
  const annualWages = weeklyWages * 52;
  const projectedIncome = club.balance * 0.3; // Simplified projection
  const projectedExpenses = annualWages * 1.2; // Wages + 20% for other expenses
  
  return {
    projectedEndOfSeasonBalance: club.balance + projectedIncome - projectedExpenses,
    projectedIncome,
    projectedExpenses,
    riskLevel: projectedIncome < projectedExpenses ? 'High' : 'Low',
  };
}

async function addTransaction(saveId: string, clubId: string, transaction: any) {
  const club = await db.query.clubs.findFirst({
    where: eq(clubs.id, clubId),
  });
  
  if (club) {
    const transactions = JSON.parse(club.transactions || '[]');
    transactions.push({
      id: uuidv4(),
      ...transaction,
      date: transaction.date.toISOString(),
    });
    
    // Keep only last 500 transactions
    if (transactions.length > 500) {
      transactions.shift();
    }
    
    await db.update(clubs)
      .set({ transactions: JSON.stringify(transactions) })
      .where(eq(clubs.id, clubId));
  }
}

export default router;
