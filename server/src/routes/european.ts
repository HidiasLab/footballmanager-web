import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, competitions, matches, clubs, standings, players, news } from '../db';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// European Competition Types
const EURO_COMPETITIONS = {
  champions_league: {
    name: 'UEFA Champions League',
    shortName: 'UCL',
    reputation: 200,
    prizeMoney: {
      participation: 15600000,
      groupWin: 2800000,
      groupDraw: 930000,
      roundOf16: 9600000,
      quarterFinal: 10600000,
      semiFinal: 12500000,
      runnerUp: 15500000,
      winner: 20000000,
    },
    stages: ['Qualifying', 'Play-off', 'Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  },
  europa_league: {
    name: 'UEFA Europa League',
    shortName: 'UEL',
    reputation: 150,
    prizeMoney: {
      participation: 3630000,
      groupWin: 630000,
      groupDraw: 210000,
      roundOf16: 1200000,
      quarterFinal: 1800000,
      semiFinal: 2800000,
      runnerUp: 4600000,
      winner: 8600000,
    },
    stages: ['Qualifying', 'Play-off', 'Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  },
  conference_league: {
    name: 'UEFA Conference League',
    shortName: 'UECL',
    reputation: 100,
    prizeMoney: {
      participation: 2940000,
      groupWin: 500000,
      groupDraw: 166000,
      roundOf16: 600000,
      quarterFinal: 1000000,
      semiFinal: 2000000,
      runnerUp: 3000000,
      winner: 5000000,
    },
    stages: ['Qualifying', 'Play-off', 'Group Stage', 'Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'],
  },
};

// Group stage configuration
const GROUP_STAGE_CONFIG = {
  numGroups: 8,
  teamsPerGroup: 4,
  matchesPerTeam: 6, // Home and away against each other team
  advanceToKO: 2, // Top 2 advance
  advanceToUEL: 3, // 3rd place drops to Europa League
};

// Create European competition
router.post('/create-european', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { type = 'champions_league', season, startDate } = req.body;
    
    const config = EURO_COMPETITIONS[type as keyof typeof EURO_COMPETITIONS];
    if (!config) {
      res.status(400).json({ error: 'Invalid competition type' });
      return;
    }
    
    const competitionId = uuidv4();
    
    await db.insert(competitions).values({
      id: competitionId,
      saveId,
      name: config.name,
      shortName: config.shortName,
      type: 'european',
      season,
      status: 'active',
      currentRound: 'Qualifying',
      participants: '[]',
      metadata: JSON.stringify({
        competitionType: type,
        prizeMoney: config.prizeMoney,
        currentStage: 0,
        groupStageDrawn: false,
        groups: [],
      }),
      createdAt: new Date(),
    });
    
    res.status(201).json({
      message: `${config.name} created`,
      competitionId,
      prizePool: Object.values(config.prizeMoney).reduce((a, b) => a + b, 0),
    });
  } catch (error) {
    console.error('Create European comp error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get clubs eligible for European competitions based on league position
router.get('/eligible-clubs', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { competition } = req.query;
    
    // Get all clubs sorted by reputation/performance
    const allClubs = await db.query.clubs.findMany({
      where: eq(clubs.saveId, saveId),
      orderBy: (clubs, { desc }) => [desc(clubs.reputation)],
    });
    
    // Get league standings to determine qualification
    const leagueStandings = await db.query.standings.findMany({
      where: eq(standings.saveId, saveId),
      orderBy: (standings, { asc }) => [asc(standings.position)],
    });
    
    // Assign European spots based on league position
    const spots: Record<string, number> = {
      champions_league: 4,
      europa_league: 3,
      conference_league: 3,
    };
    
    const eligibleClubs = allClubs.map((club, index) => {
      const leaguePos = leagueStandings.find(s => s.clubId === club.id)?.position || index + 1;
      let qualifiedFor: string | null = null;
      
      if (leaguePos <= 4) qualifiedFor = 'champions_league';
      else if (leaguePos <= 7) qualifiedFor = 'europa_league';
      else if (leaguePos <= 10) qualifiedFor = 'conference_league';
      
      return {
        ...club,
        leaguePosition: leaguePos,
        qualifiedFor,
        coefficient: calculateCoefficient(club),
      };
    }).filter(c => !competition || c.qualifiedFor === competition);
    
    res.json({ clubs: eligibleClubs });
  } catch (error) {
    console.error('Get eligible clubs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Perform group stage draw with seeding
router.post('/:compId/group-draw', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { clubIds } = req.body;
    
    const competition = await db.query.competitions.findFirst({
      where: and(eq(competitions.id, compId), eq(competitions.saveId, saveId)),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    if (clubIds.length !== 32) {
      res.status(400).json({ error: 'Need exactly 32 clubs for group stage' });
      return;
    }
    
    // Get club details for seeding
    const clubsData = await db.query.clubs.findMany({
      where: sql`${clubs.id} IN (${clubIds.join(',')})`,
    });
    
    // Sort by coefficient (UEFA ranking simulation)
    const sortedClubs = clubsData
      .map(c => ({ ...c, coefficient: calculateCoefficient(c) }))
      .sort((a, b) => b.coefficient - a.coefficient);
    
    // Create 4 pots of 8 teams each
    const pots: string[][] = [[], [], [], []];
    sortedClubs.forEach((club, index) => {
      const potIndex = Math.floor(index / 8);
      if (pots[potIndex]) {
        pots[potIndex].push(club.id);
      }
    });
    
    // Draw groups (8 groups of 4)
    const groups: string[][] = Array.from({ length: 8 }, () => []);
    
    for (let potIndex = 0; potIndex < 4; potIndex++) {
      const pot = [...pots[potIndex]].sort(() => Math.random() - 0.5); // Shuffle
      
      for (let groupIndex = 0; groupIndex < 8; groupIndex++) {
        if (pot[groupIndex]) {
          groups[groupIndex].push(pot[groupIndex]);
        }
      }
    }
    
    // Save groups to competition metadata
    const metadata = JSON.parse(competition.metadata || '{}');
    metadata.groups = groups.map((groupClubIds, index) => ({
      name: String.fromCharCode(65 + index), // A, B, C, etc.
      clubs: groupClubIds,
      standings: groupClubIds.map(clubId => ({
        clubId,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      })),
    }));
    metadata.groupStageDrawn = true;
    metadata.currentStage = 2; // Group Stage
    
    await db.update(competitions)
      .set({
        metadata: JSON.stringify(metadata),
        currentRound: 'Group Stage',
      })
      .where(eq(competitions.id, compId));
    
    // Create group stage fixtures
    const fixtures = generateGroupFixtures(groups, compId, saveId, req.body.startDate);
    
    for (const match of fixtures) {
      await db.insert(matches).values(match);
    }
    
    res.json({
      message: 'Group stage draw completed',
      groups: metadata.groups.map((g: any) => ({
        name: g.name,
        clubs: g.clubs.map((id: string) => clubsData.find(c => c.id === id)?.name),
      })),
      fixturesCreated: fixtures.length,
    });
  } catch (error) {
    console.error('Group draw error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get group standings
router.get('/:compId/groups', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    
    const competition = await db.query.competitions.findFirst({
      where: and(eq(competitions.id, compId), eq(competitions.saveId, saveId)),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    const metadata = JSON.parse(competition.metadata || '{}');
    const groups = metadata.groups || [];
    
    // Enrich with club data
    const enrichedGroups = await Promise.all(
      groups.map(async (group: any) => {
        const clubsData = await db.query.clubs.findMany({
          where: sql`${clubs.id} IN (${group.clubs.join(',')})`,
        });
        
        const standingsWithNames = group.standings
          .map((s: any) => ({
            ...s,
            clubName: clubsData.find(c => c.id === s.clubId)?.name || 'Unknown',
          }))
          .sort((a: any, b: any) => {
            if (b.points !== a.points) return b.points - a.points;
            const aGD = a.goalsFor - a.goalsAgainst;
            const bGD = b.goalsFor - b.goalsAgainst;
            if (bGD !== aGD) return bGD - aGD;
            return b.goalsFor - a.goalsFor;
          });
        
        return {
          name: group.name,
          standings: standingsWithNames,
        };
      })
    );
    
    res.json({ groups: enrichedGroups });
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update group standings after match
router.post('/:compId/update-standings', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { matchId } = req.body;
    
    const match = await db.query.matches.findFirst({
      where: eq(matches.id, matchId),
    });
    
    if (!match || match.competitionId !== compId) {
      res.status(404).json({ error: 'Match not found' });
      return;
    }
    
    const competition = await db.query.competitions.findFirst({
      where: eq(competitions.id, compId),
    });
    
    const metadata = JSON.parse(competition?.metadata || '{}');
    const groups = metadata.groups || [];
    
    // Find which group this match belongs to
    const groupIndex = groups.findIndex((g: any) => 
      g.clubs.includes(match.homeClubId) && g.clubs.includes(match.awayClubId)
    );
    
    if (groupIndex === -1) {
      res.status(400).json({ error: 'Match not part of any group' });
      return;
    }
    
    const group = groups[groupIndex];
    const homeGoals = match.homeGoals || 0;
    const awayGoals = match.awayGoals || 0;
    
    // Update home team
    const homeStanding = group.standings.find((s: any) => s.clubId === match.homeClubId);
    if (homeStanding) {
      homeStanding.played++;
      homeStanding.goalsFor += homeGoals;
      homeStanding.goalsAgainst += awayGoals;
      if (homeGoals > awayGoals) {
        homeStanding.won++;
        homeStanding.points += 3;
      } else if (homeGoals === awayGoals) {
        homeStanding.drawn++;
        homeStanding.points += 1;
      } else {
        homeStanding.lost++;
      }
    }
    
    // Update away team
    const awayStanding = group.standings.find((s: any) => s.clubId === match.awayClubId);
    if (awayStanding) {
      awayStanding.played++;
      awayStanding.goalsFor += awayGoals;
      awayStanding.goalsAgainst += homeGoals;
      if (awayGoals > homeGoals) {
        awayStanding.won++;
        awayStanding.points += 3;
      } else if (awayGoals === homeGoals) {
        awayStanding.drawn++;
        awayStanding.points += 1;
      } else {
        awayStanding.lost++;
      }
    }
    
    // Save updated groups
    metadata.groups[groupIndex] = group;
    
    await db.update(competitions)
      .set({ metadata: JSON.stringify(metadata) })
      .where(eq(competitions.id, compId));
    
    res.json({ message: 'Standings updated', group });
  } catch (error) {
    console.error('Update standings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Advance to knockout stage (Round of 16)
router.post('/:compId/advance-knockout', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, compId } = req.params;
    const { roundDate } = req.body;
    
    const competition = await db.query.competitions.findFirst({
      where: and(eq(competitions.id, compId), eq(competitions.saveId, saveId)),
    });
    
    if (!competition) {
      res.status(404).json({ error: 'Competition not found' });
      return;
    }
    
    const metadata = JSON.parse(competition.metadata || '{}');
    const groups = metadata.groups || [];
    
    // Get group winners and runners-up
    const groupWinners: string[] = [];
    const groupRunnersUp: string[] = [];
    const thirdPlaces: string[] = []; // For dropping to Europa League
    
    groups.forEach((group: any) => {
      const sorted = [...group.standings].sort((a: any, b: any) => {
        if (b.points !== a.points) return b.points - a.points;
        const aGD = a.goalsFor - a.goalsAgainst;
        const bGD = b.goalsFor - b.goalsAgainst;
        return bGD - aGD;
      });
      
      if (sorted[0]) groupWinners.push(sorted[0].clubId);
      if (sorted[1]) groupRunnersUp.push(sorted[1].clubId);
      if (sorted[2]) thirdPlaces.push(sorted[2].clubId);
    });
    
    // Draw Round of 16 (winners vs runners-up, different groups)
    const roundOf16Matches: any[] = [];
    const usedRunnersUp = new Set<string>();
    
    for (let i = 0; i < 8; i++) {
      const winner = groupWinners[i];
      // Find a runner-up from different group not yet used
      const availableRunnerUp = groupRunnersUp.find(r => !usedRunnersUp.has(r));
      
      if (availableRunnerUp) {
        usedRunnersUp.add(availableRunnerUp);
        
        const matchId = uuidv4();
        roundOf16Matches.push({
          id: matchId,
          saveId,
          competitionId: compId,
          competitionType: 'european',
          round: 'Round of 16',
          isKnockout: true,
          gameWeek: 10 + i,
          date: new Date(roundDate),
          status: 'scheduled',
          homeClubId: winner,
          homeClubName: (await db.query.clubs.findFirst({ where: eq(clubs.id, winner) }))?.name || '',
          awayClubId: availableRunnerUp,
          awayClubName: (await db.query.clubs.findFirst({ where: eq(clubs.id, availableRunnerUp) }))?.name || '',
          events: '[]',
        });
      }
    }
    
    // Save matches
    for (const match of roundOf16Matches) {
      await db.insert(matches).values(match);
    }
    
    // Update competition
    metadata.roundOf16Teams = {
      winners: groupWinners,
      runnersUp: Array.from(usedRunnersUp),
    };
    metadata.currentStage = 3;
    
    await db.update(competitions)
      .set({
        metadata: JSON.stringify(metadata),
        currentRound: 'Round of 16',
      })
      .where(eq(competitions.id, compId));
    
    // Award prize money to group stage participants
    const config = EURO_COMPETITIONS[metadata.competitionType as keyof typeof EURO_COMPETITIONS];
    if (config) {
      for (const clubId of [...groupWinners, ...groupRunnersUp]) {
        await awardPrizeMoney(saveId, clubId, config.prizeMoney.roundOf16);
      }
      
      // Award group performance bonuses
      for (const group of groups) {
        for (const standing of group.standings) {
          const club = await db.query.clubs.findFirst({ where: eq(clubs.id, standing.clubId) });
          if (club) {
            // Bonus for wins and draws
            const winBonus = standing.won * config.prizeMoney.groupWin;
            const drawBonus = standing.drawn * config.prizeMoney.groupDraw;
            await awardPrizeMoney(saveId, standing.clubId, winBonus + drawBonus);
          }
        }
      }
    }
    
    // Create news
    await db.insert(news).values({
      id: uuidv4(),
      saveId,
      date: new Date(),
      type: 'general',
      title: `${competition.shortName} Knockout Stage Begins`,
      content: `The Round of 16 has been drawn! ${roundOf16Matches.length} clubs remain in the competition.`,
    });
    
    res.json({
      message: 'Knockout stage generated',
      matches: roundOf16Matches.length,
      advancingToUEL: thirdPlaces.length,
    });
  } catch (error) {
    console.error('Advance knockout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Auto-generate full European competition
router.post('/auto-generate-european', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { season, startDate, type = 'champions_league' } = req.body;
    
    // Create competition
    const createResponse = await new Promise<any>((resolve) => {
      router.handle({ ...req, body: { type, season, startDate } } as any, {
        status: (code: number) => ({
          json: (data: any) => resolve({ code, data }),
        }),
      } as any, () => {});
    });
    
    if (createResponse.code !== 201) {
      res.status(createResponse.code).json(createResponse.data);
      return;
    }
    
    const compId = createResponse.data.competitionId;
    
    // Get eligible clubs
    const clubsResponse = await new Promise<any>((resolve) => {
      router.handle({ ...req, params: { ...req.params, saveId }, query: { competition: type } } as any, {
        status: (code: number) => ({
          json: (data: any) => resolve({ code, data }),
        }),
      } as any, () => {});
    });
    
    const eligibleClubs = clubsResponse.data.clubs;
    
    // Take top 32 clubs
    const selectedClubs = eligibleClubs.slice(0, 32).map((c: any) => c.id);
    
    if (selectedClubs.length < 32) {
      // Fill with random clubs if not enough qualified
      const allClubs = await db.query.clubs.findMany({ where: eq(clubs.saveId, saveId) });
      const additional = allClubs
        .filter((c: any) => !selectedClubs.includes(c.id))
        .slice(0, 32 - selectedClubs.length)
        .map((c: any) => c.id);
      selectedClubs.push(...additional);
    }
    
    // Award participation money
    const config = EURO_COMPETITIONS[type as keyof typeof EURO_COMPETITIONS];
    for (const clubId of selectedClubs) {
      await awardPrizeMoney(saveId, clubId, config.prizeMoney.participation);
    }
    
    // Perform group draw
    const drawResponse = await new Promise<any>((resolve) => {
      router.handle({
        ...req,
        params: { ...req.params, compId },
        body: { clubIds: selectedClubs, startDate },
      } as any, {
        status: (code: number) => ({
          json: (data: any) => resolve({ code, data }),
        }),
      } as any, () => {});
    });
    
    res.json({
      message: 'European competition fully generated',
      competitionId: compId,
      participants: selectedClubs.length,
      groups: drawResponse.data?.groups || [],
      prizeMoneyAwarded: config.prizeMoney.participation * selectedClubs.length,
    });
  } catch (error) {
    console.error('Auto-generate European error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions
function calculateCoefficient(club: any): number {
  // Simulate UEFA coefficient based on club reputation and past performance
  const baseCoefficient = club.reputation * 10;
  const randomVariation = Math.floor(Math.random() * 20) - 10;
  return Math.max(0, baseCoefficient + randomVariation);
}

function generateGroupFixtures(groups: string[][], compId: string, saveId: string, startDate: string): any[] {
  const fixtures: any[] = [];
  const baseDate = new Date(startDate);
  
  // Matchdays for group stage (6 matchdays, 2-3 weeks apart)
  const matchdays = [
    new Date(baseDate),
    new Date(baseDate.getTime() + 14 * 24 * 60 * 60 * 1000),
    new Date(baseDate.getTime() + 28 * 24 * 60 * 60 * 1000),
    new Date(baseDate.getTime() + 42 * 24 * 60 * 60 * 1000),
    new Date(baseDate.getTime() + 56 * 24 * 60 * 60 * 1000),
    new Date(baseDate.getTime() + 70 * 24 * 60 * 60 * 1000),
  ];
  
  groups.forEach((groupClubIds, groupIndex) => {
    const groupName = String.fromCharCode(65 + groupIndex);
    
    // Each team plays each other home and away
    // Matchday 1: 1v2, 3v4
    // Matchday 2: 2v3, 4v1
    // Matchday 3: 1v3, 2v4
    // Matchday 4: 3v1, 4v2
    // Matchday 5: 2v1, 4v3
    // Matchday 6: 3v2, 1v4
    
    const schedule = [
      [[0, 1], [2, 3]], // Matchday 1
      [[1, 2], [3, 0]], // Matchday 2
      [[0, 2], [1, 3]], // Matchday 3
      [[2, 0], [3, 1]], // Matchday 4 (reverse of 3)
      [[1, 0], [3, 2]], // Matchday 5 (reverse of 1)
      [[2, 1], [0, 3]], // Matchday 6 (reverse of 2)
    ];
    
    schedule.forEach((matchday, mdIndex) => {
      matchday.forEach(([homeIdx, awayIdx]) => {
        fixtures.push({
          id: uuidv4(),
          saveId,
          competitionId: compId,
          competitionType: 'european',
          round: `Group ${groupName} - Matchday ${mdIndex + 1}`,
          isKnockout: false,
          gameWeek: mdIndex + 1,
          date: matchdays[mdIndex],
          status: 'scheduled',
          homeClubId: groupClubIds[homeIdx],
          homeClubName: '', // Will be populated when fetched
          awayClubId: groupClubIds[awayIdx],
          awayClubName: '',
          events: '[]',
        });
      });
    });
  });
  
  return fixtures;
}

async function awardPrizeMoney(saveId: string, clubId: string, amount: number) {
  const club = await db.query.clubs.findFirst({
    where: and(eq(clubs.id, clubId), eq(clubs.saveId, saveId)),
  });
  
  if (club) {
    await db.update(clubs)
      .set({ balance: club.balance + amount })
      .where(eq(clubs.id, clubId));
  }
}

export default router;
