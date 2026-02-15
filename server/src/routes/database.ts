import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, players, clubs, saves } from '../db';
import { eq, and, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Real player database - top players from major leagues
export const realPlayersDatabase = [
  // Premier League
  { firstName: 'Erling', lastName: 'Haaland', nationality: 'Norwegian', position: 'STC', age: 23, potential: 95 },
  { firstName: 'Kevin', lastName: 'De Bruyne', nationality: 'Belgian', position: 'MC', age: 32, potential: 92 },
  { firstName: 'Mohamed', lastName: 'Salah', nationality: 'Egyptian', position: 'AMR', age: 31, potential: 91 },
  { firstName: 'Bruno', lastName: 'Fernandes', nationality: 'Portuguese', position: 'AMC', age: 29, potential: 90 },
  { firstName: 'Declan', lastName: 'Rice', nationality: 'English', position: 'DM', age: 25, potential: 91 },
  { firstName: 'Bukayo', lastName: 'Saka', nationality: 'English', position: 'AMR', age: 22, potential: 93 },
  { firstName: 'Martin', lastName: 'Odegaard', nationality: 'Norwegian', position: 'AMC', age: 25, potential: 92 },
  { firstName: 'William', lastName: 'Saliba', nationality: 'French', position: 'DC', age: 23, potential: 92 },
  { firstName: 'Rodri', lastName: '', nationality: 'Spanish', position: 'DM', age: 28, potential: 91 },
  { firstName: 'Phil', lastName: 'Foden', nationality: 'English', position: 'AMC', age: 24, potential: 93 },
  { firstName: 'Bernardo', lastName: 'Silva', nationality: 'Portuguese', position: 'MC', age: 29, potential: 90 },
  { firstName: 'Cole', lastName: 'Palmer', nationality: 'English', position: 'AMC', age: 22, potential: 91 },
  { firstName: 'Enzo', lastName: 'Fernandez', nationality: 'Argentinian', position: 'MC', age: 23, potential: 91 },
  { firstName: 'Virgil', lastName: 'van Dijk', nationality: 'Dutch', position: 'DC', age: 33, potential: 89 },
  { firstName: 'Trent', lastName: 'Alexander-Arnold', nationality: 'English', position: 'DR', age: 25, potential: 91 },
  { firstName: 'Alisson', lastName: '', nationality: 'Brazilian', position: 'GK', age: 31, potential: 90 },
  { firstName: 'Marcus', lastName: 'Rashford', nationality: 'English', position: 'AML', age: 26, potential: 89 },
  { firstName: 'Casemiro', lastName: '', nationality: 'Brazilian', position: 'DM', age: 32, potential: 88 },
  { firstName: 'Raphael', lastName: 'Varane', nationality: 'French', position: 'DC', age: 31, potential: 87 },
  { firstName: 'Lisandro', lastName: 'Martinez', nationality: 'Argentinian', position: 'DC', age: 26, potential: 89 },
  { firstName: 'Luke', lastName: 'Shaw', nationality: 'English', position: 'DL', age: 29, potential: 87 },
  { firstName: 'Mason', lastName: 'Mount', nationality: 'English', position: 'MC', age: 25, potential: 88 },
  { firstName: 'James', lastName: 'Maddison', nationality: 'English', position: 'AMC', age: 27, potential: 88 },
  { firstName: 'Heung-Min', lastName: 'Son', nationality: 'South Korean', position: 'AML', age: 32, potential: 89 },
  { firstName: 'Cristian', lastName: 'Romero', nationality: 'Argentinian', position: 'DC', age: 26, potential: 89 },
  { firstName: 'Micky', lastName: 'van de Ven', nationality: 'Dutch', position: 'DC', age: 23, potential: 90 },
  { firstName: 'Benoit', lastName: 'Badiashile', nationality: 'French', position: 'DC', age: 23, potential: 88 },
  { firstName: 'Reece', lastName: 'James', nationality: 'English', position: 'DR', age: 24, potential: 89 },
  { firstName: 'Nicolas', lastName: 'Jackson', nationality: 'Senegalese', position: 'STC', age: 23, potential: 88 },
  { firstName: 'Christopher', lastName: 'Nkunku', nationality: 'French', position: 'AMC', age: 27, potential: 89 },
  
  // La Liga
  { firstName: 'Jude', lastName: 'Bellingham', nationality: 'English', position: 'MC', age: 21, potential: 95 },
  { firstName: 'Vinicius', lastName: 'Junior', nationality: 'Brazilian', position: 'AML', age: 24, potential: 94 },
  { firstName: 'Rodrygo', lastName: '', nationality: 'Brazilian', position: 'AMR', age: 23, potential: 92 },
  { firstName: 'Federico', lastName: 'Valverde', nationality: 'Uruguayan', position: 'MC', age: 26, potential: 93 },
  { firstName: 'Eduardo', lastName: 'Camavinga', nationality: 'French', position: 'DM', age: 21, potential: 92 },
  { firstName: 'Aurelien', lastName: 'Tchouameni', nationality: 'French', position: 'DM', age: 24, potential: 92 },
  { firstName: 'Antonio', lastName: 'Rudiger', nationality: 'German', position: 'DC', age: 31, potential: 88 },
  { firstName: 'David', lastName: 'Alaba', nationality: 'Austrian', position: 'DC', age: 32, potential: 87 },
  { firstName: 'Andriy', lastName: 'Lunin', nationality: 'Ukrainian', position: 'GK', age: 25, potential: 88 },
  { firstName: 'Lamine', lastName: 'Yamal', nationality: 'Spanish', position: 'AMR', age: 17, potential: 96 },
  { firstName: 'Pedri', lastName: '', nationality: 'Spanish', position: 'MC', age: 21, potential: 94 },
  { firstName: 'Gavi', lastName: '', nationality: 'Spanish', position: 'MC', age: 20, potential: 93 },
  { firstName: 'Ronald', lastName: 'Araujo', nationality: 'Uruguayan', position: 'DC', age: 25, potential: 91 },
  { firstName: 'Jules', lastName: 'Kounde', nationality: 'French', position: 'DR', age: 25, potential: 90 },
  { firstName: 'Alejandro', lastName: 'Balde', nationality: 'Spanish', position: 'DL', age: 21, potential: 91 },
  { firstName: 'Frenkie', lastName: 'de Jong', nationality: 'Dutch', position: 'MC', age: 27, potential: 91 },
  { firstName: 'Robert', lastName: 'Lewandowski', nationality: 'Polish', position: 'STC', age: 36, potential: 87 },
  { firstName: 'Marc-Andre', lastName: 'ter Stegen', nationality: 'German', position: 'GK', age: 32, potential: 89 },
  { firstName: 'Jan', lastName: 'Oblak', nationality: 'Slovenian', position: 'GK', age: 31, potential: 89 },
  { firstName: 'Antoine', lastName: 'Griezmann', nationality: 'French', position: 'AMC', age: 33, potential: 88 },
  { firstName: 'Marcos', lastName: 'Llorente', nationality: 'Spanish', position: 'MR', age: 29, potential: 87 },
  { firstName: 'Pau', lastName: 'Cubarsi', nationality: 'Spanish', position: 'DC', age: 17, potential: 92 },
  { firstName: 'Nico', lastName: 'Williams', nationality: 'Spanish', position: 'AML', age: 22, potential: 90 },
  { firstName: 'Takefusa', lastName: 'Kubo', nationality: 'Japanese', position: 'AMR', age: 23, potential: 89 },
  { firstName: 'Alexander', lastName: 'Sorloth', nationality: 'Norwegian', position: 'STC', age: 28, potential: 87 },
  
  // Bundesliga
  { firstName: 'Florian', lastName: 'Wirtz', nationality: 'German', position: 'AMC', age: 21, potential: 94 },
  { firstName: 'Jamal', lastName: 'Musiala', nationality: 'German', position: 'AMC', age: 21, potential: 95 },
  { firstName: 'Harry', lastName: 'Kane', nationality: 'English', position: 'STC', age: 31, potential: 91 },
  { firstName: 'Leroy', lastName: 'Sane', nationality: 'German', position: 'AML', age: 28, potential: 89 },
  { firstName: 'Serge', lastName: 'Gnabry', nationality: 'German', position: 'AMR', age: 29, potential: 88 },
  { firstName: 'Kingsley', lastName: 'Coman', nationality: 'French', position: 'AML', age: 28, potential: 89 },
  { firstName: 'Joshua', lastName: 'Kimmich', nationality: 'German', position: 'DM', age: 29, potential: 91 },
  { firstName: 'Leon', lastName: 'Goretzka', nationality: 'German', position: 'MC', age: 29, potential: 89 },
  { firstName: 'Dayot', lastName: 'Upamecano', nationality: 'French', position: 'DC', age: 26, potential: 90 },
  { firstName: 'Min-Jae', lastName: 'Kim', nationality: 'South Korean', position: 'DC', age: 28, potential: 89 },
  { firstName: 'Alphonso', lastName: 'Davies', nationality: 'Canadian', position: 'DL', age: 24, potential: 91 },
  { firstName: 'Manuel', lastName: 'Neuer', nationality: 'German', position: 'GK', age: 38, potential: 86 },
  { firstName: 'Aleksandar', lastName: 'Pavlovic', nationality: 'German', position: 'DM', age: 20, potential: 90 },
  { firstName: 'Xavi', lastName: 'Simons', nationality: 'Dutch', position: 'AMC', age: 21, potential: 92 },
  { firstName: 'Lois', lastName: 'Openda', nationality: 'Belgian', position: 'STC', age: 24, potential: 89 },
  { firstName: 'Jeremie', lastName: 'Frimpong', nationality: 'Dutch', position: 'DR', age: 23, potential: 89 },
  { firstName: 'Victor', lastName: 'Boniface', nationality: 'Nigerian', position: 'STC', age: 23, potential: 90 },
  { firstName: 'Granit', lastName: 'Xhaka', nationality: 'Swiss', position: 'DM', age: 32, potential: 87 },
  { firstName: 'Jonas', lastName: 'Hofmann', nationality: 'German', position: 'AMR', age: 32, potential: 86 },
  { firstName: 'Edmond', lastName: 'Tapsoba', nationality: 'Burkinabe', position: 'DC', age: 25, potential: 88 },
  { firstName: 'Mats', lastName: 'Hummels', nationality: 'German', position: 'DC', age: 35, potential: 85 },
  { firstName: 'Emre', lastName: 'Can', nationality: 'German', position: 'DM', age: 30, potential: 87 },
  { firstName: 'Serhou', lastName: 'Guirassy', nationality: 'Guinean', position: 'STC', age: 28, potential: 88 },
  { firstName: 'Angelo', lastName: 'Stiller', nationality: 'German', position: 'DM', age: 23, potential: 89 },
  { firstName: 'Deniz', lastName: 'Undav', nationality: 'German', position: 'STC', age: 28, potential: 87 },
  
  // Serie A
  { firstName: 'Lautaro', lastName: 'Martinez', nationality: 'Argentinian', position: 'STC', age: 27, potential: 92 },
  { firstName: 'Nicolo', lastName: 'Barella', nationality: 'Italian', position: 'MC', age: 27, potential: 91 },
  { firstName: 'Hakan', lastName: 'Calhanoglu', nationality: 'Turkish', position: 'DM', age: 30, potential: 89 },
  { firstName: 'Federico', lastName: 'Dimarco', nationality: 'Italian', position: 'DL', age: 27, potential: 89 },
  { firstName: 'Alessandro', lastName: 'Bastoni', nationality: 'Italian', position: 'DC', age: 25, potential: 91 },
  { firstName: 'Benjamin', lastName: 'Pavard', nationality: 'French', position: 'DC', age: 28, potential: 89 },
  { firstName: 'Yann', lastName: 'Sommer', nationality: 'Swiss', position: 'GK', age: 35, potential: 86 },
  { firstName: 'Dusan', lastName: 'Vlahovic', nationality: 'Serbian', position: 'STC', age: 24, potential: 91 },
  { firstName: 'Federico', lastName: 'Chiesa', nationality: 'Italian', position: 'AML', age: 27, potential: 89 },
  { firstName: 'Bremer', lastName: '', nationality: 'Brazilian', position: 'DC', age: 27, potential: 90 },
  { firstName: 'Danilo', lastName: '', nationality: 'Brazilian', position: 'DC', age: 33, potential: 85 },
  { firstName: 'Wojciech', lastName: 'Szczesny', nationality: 'Polish', position: 'GK', age: 34, potential: 85 },
  { firstName: 'Rafael', lastName: 'Leao', nationality: 'Portuguese', position: 'AML', age: 25, potential: 92 },
  { firstName: 'Theo', lastName: 'Hernandez', nationality: 'French', position: 'DL', age: 27, potential: 90 },
  { firstName: 'Fikayo', lastName: 'Tomori', nationality: 'English', position: 'DC', age: 26, potential: 89 },
  { firstName: 'Mike', lastName: 'Maignan', nationality: 'French', position: 'GK', age: 29, potential: 90 },
  { firstName: 'Christian', lastName: 'Pulisic', nationality: 'American', position: 'AMR', age: 26, potential: 89 },
  { firstName: 'Ruben', lastName: 'Loftus-Cheek', nationality: 'English', position: 'MC', age: 28, potential: 87 },
  { firstName: 'Romelu', lastName: 'Lukaku', nationality: 'Belgian', position: 'STC', age: 31, potential: 87 },
  { firstName: 'Paulo', lastName: 'Dybala', nationality: 'Argentinian', position: 'AMC', age: 30, potential: 89 },
  { firstName: 'Gianluca', lastName: 'Scamacca', nationality: 'Italian', position: 'STC', age: 26, potential: 88 },
  { firstName: 'Charles', lastName: 'De Ketelaere', nationality: 'Belgian', position: 'AMC', age: 23, potential: 90 },
  { firstName: 'Samuel', lastName: 'Chukwueze', nationality: 'Nigerian', position: 'AMR', age: 25, potential: 88 },
  { firstName: 'Yunus', lastName: 'Musah', nationality: 'American', position: 'MC', age: 22, potential: 89 },
  { firstName: 'Matteo', lastName: 'Gabbia', nationality: 'Italian', position: 'DC', age: 24, potential: 88 },
];

// Function to generate realistic attributes based on potential
function generateAttributesForRealPlayer(potential: number, age: number, position: string) {
  const baseRating = Math.min(20, Math.floor(potential / 5) + (age < 25 ? 2 : age > 30 ? -2 : 0));
  const variance = () => Math.floor(Math.random() * 4) - 2;
  
  const isGoalkeeper = position === 'GK';
  
  return {
    technical: {
      finishing: isGoalkeeper ? Math.max(1, baseRating - 10 + variance()) : Math.min(20, baseRating + variance()),
      passing: Math.min(20, baseRating + variance()),
      dribbling: isGoalkeeper ? Math.max(1, baseRating - 10 + variance()) : Math.min(20, baseRating + variance()),
      tackling: Math.min(20, baseRating + variance()),
      heading: Math.min(20, baseRating + variance()),
      crossing: Math.min(20, baseRating + variance()),
      firstTouch: Math.min(20, baseRating + variance()),
      technique: Math.min(20, baseRating + variance()),
    },
    mental: {
      determination: Math.min(20, baseRating + variance()),
      workRate: Math.min(20, baseRating + variance()),
      positioning: Math.min(20, baseRating + variance()),
      vision: Math.min(20, baseRating + variance()),
      leadership: Math.min(20, baseRating + variance()),
      teamwork: Math.min(20, baseRating + variance()),
      decisions: Math.min(20, baseRating + variance()),
      concentration: Math.min(20, baseRating + variance()),
    },
    physical: {
      pace: Math.min(20, baseRating + variance()),
      acceleration: Math.min(20, baseRating + variance()),
      stamina: Math.min(20, baseRating + variance()),
      strength: Math.min(20, baseRating + variance()),
      agility: Math.min(20, baseRating + variance()),
      jumping: Math.min(20, baseRating + variance()),
    },
    goalkeeping: isGoalkeeper ? {
      reflexes: Math.min(20, baseRating + variance()),
      handling: Math.min(20, baseRating + variance()),
      positioning: Math.min(20, baseRating + variance()),
      communication: Math.min(20, baseRating + variance()),
      kicking: Math.min(20, baseRating + variance()),
      oneOnOnes: Math.min(20, baseRating + variance()),
    } : undefined,
  };
}

// Get real players database
router.get('/database', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { position, nationality, minPotential, maxAge } = req.query;
    
    let filtered = [...realPlayersDatabase];
    
    if (position) {
      filtered = filtered.filter(p => p.position === position);
    }
    if (nationality) {
      filtered = filtered.filter(p => p.nationality.toLowerCase().includes((nationality as string).toLowerCase()));
    }
    if (minPotential) {
      filtered = filtered.filter(p => p.potential >= Number(minPotential));
    }
    if (maxAge) {
      filtered = filtered.filter(p => p.age <= Number(maxAge));
    }
    
    res.json({ 
      players: filtered,
      total: realPlayersDatabase.length,
      filtered: filtered.length,
    });
  } catch (error) {
    console.error('Get database error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Assign real players to clubs
router.post('/assign-to-clubs', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { clubId } = req.body;
    
    const save = await db.query.saves.findFirst({
      where: eq(saves.id, saveId),
    });
    
    if (!save) {
      res.status(404).json({ error: 'Save not found' });
      return;
    }
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.id, clubId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get real players based on club reputation
    const numPlayers = 25;
    const shuffled = [...realPlayersDatabase].sort(() => Math.random() - 0.5);
    const selectedPlayers = shuffled.slice(0, numPlayers);
    
    const createdPlayers = [];
    
    for (const template of selectedPlayers) {
      const playerId = uuidv4();
      const attributes = generateAttributesForRealPlayer(template.potential, template.age, template.position);
      
      await db.insert(players).values({
        id: playerId,
        clubId,
        saveId,
        firstName: template.firstName,
        lastName: template.lastName,
        age: template.age,
        nationality: template.nationality,
        position: template.position as any,
        secondaryPositions: '[]',
        finishing: attributes.technical.finishing,
        passing: attributes.technical.passing,
        dribbling: attributes.technical.dribbling,
        tackling: attributes.technical.tackling,
        heading: attributes.technical.heading,
        crossing: attributes.technical.crossing,
        firstTouch: attributes.technical.firstTouch,
        technique: attributes.technical.technique,
        determination: attributes.mental.determination,
        workRate: attributes.mental.workRate,
        positioning: attributes.mental.positioning,
        vision: attributes.mental.vision,
        leadership: attributes.mental.leadership,
        teamwork: attributes.mental.teamwork,
        decisions: attributes.mental.decisions,
        concentration: attributes.mental.concentration,
        pace: attributes.physical.pace,
        acceleration: attributes.physical.acceleration,
        stamina: attributes.physical.stamina,
        strength: attributes.physical.strength,
        agility: attributes.physical.agility,
        jumping: attributes.physical.jumping,
        gkReflexes: attributes.goalkeeping?.reflexes,
        gkHandling: attributes.goalkeeping?.handling,
        gkPositioning: attributes.goalkeeping?.positioning,
        gkCommunication: attributes.goalkeeping?.communication,
        gkKicking: attributes.goalkeeping?.kicking,
        gkOneOnOnes: attributes.goalkeeping?.oneOnOnes,
        condition: 90 + Math.floor(Math.random() * 10),
        morale: 70 + Math.floor(Math.random() * 30),
        form: 50 + Math.floor(Math.random() * 50),
        wage: 50000 + Math.floor(Math.random() * 200000),
        contractExpiry: '2027-06-30',
        squadStatus: 'first_team',
        reputation: template.potential,
        appearances: Math.floor(Math.random() * 50),
        goals: Math.floor(Math.random() * 20),
        assists: Math.floor(Math.random() * 15),
        cleanSheets: template.position === 'GK' ? Math.floor(Math.random() * 15) : 0,
        yellowCards: Math.floor(Math.random() * 8),
        redCards: Math.floor(Math.random() * 2),
        averageRating: 6.5 + Math.random() * 2,
      });
      
      createdPlayers.push({
        id: playerId,
        name: `${template.firstName} ${template.lastName}`,
        position: template.position,
      });
    }
    
    res.json({
      message: `Assigned ${createdPlayers.length} real players to ${club.name}`,
      players: createdPlayers,
    });
  } catch (error) {
    console.error('Assign players error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
