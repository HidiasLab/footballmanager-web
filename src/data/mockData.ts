import { Club, Player, Competition, Match } from '../types';

export const generateMockPlayers = (clubId: string, count: number = 25): Player[] => {
  const positions = ['GK', 'DR', 'DL', 'DC', 'WBR', 'WBL', 'DM', 'MC', 'MR', 'ML', 'AMC', 'AMR', 'AML', 'STC'] as const;
  const firstNames = ['James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul', 'Andrew', 'Kenneth', 'Joshua', 'Kevin', 'Brian', 'George', 'Timothy', 'Ronald'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris'];
  
  const players: Player[] = [];
  
  for (let i = 0; i < count; i++) {
    const position = positions[Math.floor(Math.random() * positions.length)];
    const isGoalkeeper = position === 'GK';
    
    players.push({
      id: `${clubId}-player-${i}`,
      firstName: firstNames[Math.floor(Math.random() * firstNames.length)],
      lastName: lastNames[Math.floor(Math.random() * lastNames.length)],
      age: 18 + Math.floor(Math.random() * 17),
      nationality: ['English', 'Spanish', 'French', 'German', 'Italian', 'Brazilian', 'Argentinian'][Math.floor(Math.random() * 7)],
      position,
      secondaryPositions: [],
      attributes: {
        technical: {
          finishing: isGoalkeeper ? Math.floor(Math.random() * 5) + 1 : Math.floor(Math.random() * 15) + 5,
          passing: Math.floor(Math.random() * 15) + 5,
          dribbling: isGoalkeeper ? Math.floor(Math.random() * 5) + 1 : Math.floor(Math.random() * 15) + 5,
          tackling: Math.floor(Math.random() * 15) + 5,
          heading: Math.floor(Math.random() * 15) + 5,
          crossing: Math.floor(Math.random() * 15) + 5,
          firstTouch: Math.floor(Math.random() * 15) + 5,
          technique: Math.floor(Math.random() * 15) + 5,
        },
        mental: {
          determination: Math.floor(Math.random() * 15) + 5,
          workRate: Math.floor(Math.random() * 15) + 5,
          positioning: Math.floor(Math.random() * 15) + 5,
          vision: Math.floor(Math.random() * 15) + 5,
          leadership: Math.floor(Math.random() * 15) + 5,
          teamwork: Math.floor(Math.random() * 15) + 5,
          decisions: Math.floor(Math.random() * 15) + 5,
          concentration: Math.floor(Math.random() * 15) + 5,
        },
        physical: {
          pace: Math.floor(Math.random() * 15) + 5,
          acceleration: Math.floor(Math.random() * 15) + 5,
          stamina: Math.floor(Math.random() * 15) + 5,
          strength: Math.floor(Math.random() * 15) + 5,
          agility: Math.floor(Math.random() * 15) + 5,
          jumping: Math.floor(Math.random() * 15) + 5,
        },
        goalkeeping: isGoalkeeper ? {
          reflexes: Math.floor(Math.random() * 15) + 5,
          handling: Math.floor(Math.random() * 15) + 5,
          positioning: Math.floor(Math.random() * 15) + 5,
          communication: Math.floor(Math.random() * 15) + 5,
          kicking: Math.floor(Math.random() * 15) + 5,
          oneOnOnes: Math.floor(Math.random() * 15) + 5,
        } : undefined,
      },
      condition: 80 + Math.floor(Math.random() * 20),
      morale: 50 + Math.floor(Math.random() * 50),
      form: 50 + Math.floor(Math.random() * 50),
      contract: {
        wage: 5000 + Math.floor(Math.random() * 95000),
        expiryDate: '2027-06-30',
        squadStatus: i < 11 ? 'first_team' : i < 18 ? 'rotation' : 'backup',
      },
      reputation: Math.floor(Math.random() * 100),
      stats: {
        appearances: Math.floor(Math.random() * 50),
        goals: Math.floor(Math.random() * 20),
        assists: Math.floor(Math.random() * 15),
        cleanSheets: isGoalkeeper ? Math.floor(Math.random() * 15) : 0,
        yellowCards: Math.floor(Math.random() * 8),
        redCards: Math.floor(Math.random() * 2),
        averageRating: 6.0 + Math.random() * 2.0,
      },
    });
  }
  
  return players;
};

export const mockClubs: Club[] = [
  {
    id: 'manchester-united',
    name: 'Manchester United',
    shortName: 'Man Utd',
    founded: 1878,
    city: 'Manchester',
    country: 'England',
    reputation: 95,
    colors: { primary: '#DA291C', secondary: '#FBE122' },
    finances: {
      balance: 150000000,
      transferBudget: 80000000,
      wageBudget: 2500000,
      weeklyWageBill: 2200000,
    },
    facilities: {
      stadium: { name: 'Old Trafford', capacity: 74310 },
      training: 90,
      youthAcademy: 88,
    },
    squad: generateMockPlayers('manchester-united'),
    staff: [],
    formation: '4-2-3-1',
    tactics: {
      formation: '4-2-3-1',
      mentality: 'positive',
      width: 'normal',
      tempo: 'normal',
      pressing: 'more_urgent',
      marking: 'zonal',
      instructions: ['Play out of defence', 'Counter-press', 'Counter-attack'],
    },
  },
  {
    id: 'liverpool',
    name: 'Liverpool FC',
    shortName: 'Liverpool',
    founded: 1892,
    city: 'Liverpool',
    country: 'England',
    reputation: 94,
    colors: { primary: '#C8102E', secondary: '#00B2A9' },
    finances: {
      balance: 120000000,
      transferBudget: 60000000,
      wageBudget: 2200000,
      weeklyWageBill: 1900000,
    },
    facilities: {
      stadium: { name: 'Anfield', capacity: 53394 },
      training: 92,
      youthAcademy: 85,
    },
    squad: generateMockPlayers('liverpool'),
    staff: [],
    formation: '4-3-3',
    tactics: {
      formation: '4-3-3',
      mentality: 'attacking',
      width: 'wide',
      tempo: 'higher',
      pressing: 'extremely_urgent',
      marking: 'zonal',
      instructions: ['High press', 'Overlap left', 'Overlap right'],
    },
  },
  {
    id: 'manchester-city',
    name: 'Manchester City',
    shortName: 'Man City',
    founded: 1880,
    city: 'Manchester',
    country: 'England',
    reputation: 96,
    colors: { primary: '#6CABDD', secondary: '#FFFFFF' },
    finances: {
      balance: 300000000,
      transferBudget: 150000000,
      wageBudget: 3500000,
      weeklyWageBill: 3100000,
    },
    facilities: {
      stadium: { name: 'Etihad Stadium', capacity: 53400 },
      training: 95,
      youthAcademy: 90,
    },
    squad: generateMockPlayers('manchester-city'),
    staff: [],
    formation: '4-3-3',
    tactics: {
      formation: '4-3-3',
      mentality: 'very_attacking',
      width: 'wide',
      tempo: 'much_higher',
      pressing: 'extremely_urgent',
      marking: 'zonal',
      instructions: ['Short passing', 'Play out of defence', 'High press'],
    },
  },
  {
    id: 'arsenal',
    name: 'Arsenal FC',
    shortName: 'Arsenal',
    founded: 1886,
    city: 'London',
    country: 'England',
    reputation: 92,
    colors: { primary: '#EF0107', secondary: '#FFFFFF' },
    finances: {
      balance: 100000000,
      transferBudget: 50000000,
      wageBudget: 2000000,
      weeklyWageBill: 1750000,
    },
    facilities: {
      stadium: { name: 'Emirates Stadium', capacity: 60704 },
      training: 88,
      youthAcademy: 92,
    },
    squad: generateMockPlayers('arsenal'),
    staff: [],
    formation: '4-3-3',
    tactics: {
      formation: '4-3-3',
      mentality: 'positive',
      width: 'normal',
      tempo: 'higher',
      pressing: 'more_urgent',
      marking: 'zonal',
      instructions: ['Play out of defence', 'Work ball into box'],
    },
  },
  {
    id: 'chelsea',
    name: 'Chelsea FC',
    shortName: 'Chelsea',
    founded: 1905,
    city: 'London',
    country: 'England',
    reputation: 93,
    colors: { primary: '#034694', secondary: '#FFFFFF' },
    finances: {
      balance: 200000000,
      transferBudget: 100000000,
      wageBudget: 2800000,
      weeklyWageBill: 2400000,
    },
    facilities: {
      stadium: { name: 'Stamford Bridge', capacity: 40343 },
      training: 89,
      youthAcademy: 87,
    },
    squad: generateMockPlayers('chelsea'),
    staff: [],
    formation: '3-4-2-1',
    tactics: {
      formation: '3-4-2-1',
      mentality: 'positive',
      width: 'wide',
      tempo: 'normal',
      pressing: 'more_urgent',
      marking: 'mixed',
      instructions: ['Play out of defence', 'Counter-press'],
    },
  },
  {
    id: 'barcelona',
    name: 'FC Barcelona',
    shortName: 'Barcelona',
    founded: 1899,
    city: 'Barcelona',
    country: 'Spain',
    reputation: 95,
    colors: { primary: '#004D98', secondary: '#A50044' },
    finances: {
      balance: 80000000,
      transferBudget: 40000000,
      wageBudget: 2800000,
      weeklyWageBill: 2600000,
    },
    facilities: {
      stadium: { name: 'Camp Nou', capacity: 99354 },
      training: 91,
      youthAcademy: 95,
    },
    squad: generateMockPlayers('barcelona'),
    staff: [],
    formation: '4-3-3',
    tactics: {
      formation: '4-3-3',
      mentality: 'very_attacking',
      width: 'wide',
      tempo: 'higher',
      pressing: 'more_urgent',
      marking: 'zonal',
      instructions: ['Short passing', 'Play out of defence', 'Retain possession'],
    },
  },
  {
    id: 'real-madrid',
    name: 'Real Madrid',
    shortName: 'Real Madrid',
    founded: 1902,
    city: 'Madrid',
    country: 'Spain',
    reputation: 96,
    colors: { primary: '#FFFFFF', secondary: '#FEBE10' },
    finances: {
      balance: 180000000,
      transferBudget: 120000000,
      wageBudget: 3200000,
      weeklyWageBill: 2900000,
    },
    facilities: {
      stadium: { name: 'Santiago Bernabéu', capacity: 81044 },
      training: 93,
      youthAcademy: 89,
    },
    squad: generateMockPlayers('real-madrid'),
    staff: [],
    formation: '4-3-3',
    tactics: {
      formation: '4-3-3',
      mentality: 'attacking',
      width: 'wide',
      tempo: 'higher',
      pressing: 'more_urgent',
      marking: 'zonal',
      instructions: ['Counter-attack', 'Distribute to flanks'],
    },
  },
  {
    id: 'bayern-munich',
    name: 'Bayern Munich',
    shortName: 'Bayern',
    founded: 1900,
    city: 'Munich',
    country: 'Germany',
    reputation: 95,
    colors: { primary: '#DC052D', secondary: '#FFFFFF' },
    finances: {
      balance: 140000000,
      transferBudget: 70000000,
      wageBudget: 2600000,
      weeklyWageBill: 2300000,
    },
    facilities: {
      stadium: { name: 'Allianz Arena', capacity: 75000 },
      training: 94,
      youthAcademy: 91,
    },
    squad: generateMockPlayers('bayern-munich'),
    staff: [],
    formation: '4-2-3-1',
    tactics: {
      formation: '4-2-3-1',
      mentality: 'attacking',
      width: 'wide',
      tempo: 'higher',
      pressing: 'extremely_urgent',
      marking: 'zonal',
      instructions: ['High press', 'Overlap left', 'Overlap right'],
    },
  },
];

export const generateMockFixtures = (): Match[] => {
  const matches: Match[] = [];
  const clubs = mockClubs;
  
  // Generate round-robin fixtures
  for (let i = 0; i < clubs.length; i++) {
    for (let j = i + 1; j < clubs.length; j++) {
      // First leg
      matches.push({
        id: `match-${i}-${j}-1`,
        competitionId: 'premier-league',
        gameWeek: matches.length + 1,
        date: new Date(Date.now() + matches.length * 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'scheduled',
        homeTeam: {
          id: clubs[i].id,
          name: clubs[i].name,
        },
        awayTeam: {
          id: clubs[j].id,
          name: clubs[j].name,
        },
      });
      
      // Second leg
      matches.push({
        id: `match-${j}-${i}-2`,
        competitionId: 'premier-league',
        gameWeek: matches.length + 1,
        date: new Date(Date.now() + matches.length * 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'scheduled',
        homeTeam: {
          id: clubs[j].id,
          name: clubs[j].name,
        },
        awayTeam: {
          id: clubs[i].id,
          name: clubs[i].name,
        },
      });
    }
  }
  
  return matches;
};

export const mockCompetitions: Competition[] = [
  {
    id: 'premier-league',
    name: 'Premier League',
    shortName: 'EPL',
    type: 'league',
    country: 'England',
    reputation: 95,
    participants: mockClubs.filter(c => c.country === 'England').map(c => c.id),
    fixtures: generateMockFixtures().filter(m => 
      mockClubs.find(c => c.id === m.homeTeam.id)?.country === 'England' &&
      mockClubs.find(c => c.id === m.awayTeam.id)?.country === 'England'
    ),
  },
  {
    id: 'la-liga',
    name: 'La Liga',
    shortName: 'LL',
    type: 'league',
    country: 'Spain',
    reputation: 93,
    participants: mockClubs.filter(c => c.country === 'Spain').map(c => c.id),
    fixtures: [],
  },
  {
    id: 'bundesliga',
    name: 'Bundesliga',
    shortName: 'BL',
    type: 'league',
    country: 'Germany',
    reputation: 90,
    participants: mockClubs.filter(c => c.country === 'Germany').map(c => c.id),
    fixtures: [],
  },
];
