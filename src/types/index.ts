export interface Club {
  id: string;
  name: string;
  shortName: string;
  founded: number;
  city: string;
  country: string;
  reputation: number;
  colors: {
    primary: string;
    secondary: string;
  };
  finances: {
    balance: number;
    transferBudget: number;
    wageBudget: number;
    weeklyWageBill: number;
  };
  facilities: {
    stadium: {
      name: string;
      capacity: number;
    };
    training: number;
    youthAcademy: number;
  };
  squad: Player[];
  staff: Staff[];
  formation: string;
  tactics: Tactics;
}

export interface Player {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  nationality: string;
  position: Position;
  secondaryPositions: Position[];
  
  // Attributes (1-20 scale)
  attributes: {
    technical: TechnicalAttributes;
    mental: MentalAttributes;
    physical: PhysicalAttributes;
    goalkeeping?: GoalkeepingAttributes;
  };
  
  // Current stats
  condition: number;
  morale: number;
  form: number;
  
  // Injury system
  isInjured?: boolean;
  injuryType?: string;
  injuryDuration?: number; // days remaining
  
  // Contract
  contract: {
    wage: number;
    expiryDate: string;
    squadStatus: SquadStatus;
  };
  
  // Career
  reputation: number;
  stats: CareerStats;
}

export type Position = 
  | 'GK' | 'DR' | 'DL' | 'DC' | 'WBR' | 'WBL'
  | 'DM' | 'MC' | 'MR' | 'ML' | 'AMC' | 'AMR' | 'AML'
  | 'STC' | 'STR' | 'STL';

export type SquadStatus = 'key' | 'first_team' | 'rotation' | 'backup' | 'youth';

export interface TechnicalAttributes {
  finishing: number;
  passing: number;
  dribbling: number;
  tackling: number;
  heading: number;
  crossing: number;
  firstTouch: number;
  technique: number;
}

export interface MentalAttributes {
  determination: number;
  workRate: number;
  positioning: number;
  vision: number;
  leadership: number;
  teamwork: number;
  decisions: number;
  concentration: number;
}

export interface PhysicalAttributes {
  pace: number;
  acceleration: number;
  stamina: number;
  strength: number;
  agility: number;
  jumping: number;
}

export interface GoalkeepingAttributes {
  reflexes: number;
  handling: number;
  positioning: number;
  communication: number;
  kicking: number;
  oneOnOnes: number;
}

export interface CareerStats {
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  averageRating: number;
}

export interface Staff {
  id: string;
  name: string;
  role: StaffRole;
  age: number;
  nationality: string;
  reputation: number;
}

export type StaffRole = 
  | 'manager' 
  | 'assistant_manager' 
  | 'coach' 
  | 'goalkeeping_coach' 
  | 'fitness_coach' 
  | 'chief_scout' 
  | 'physio';

export interface Tactics {
  formation: string;
  mentality: 'very_defensive' | 'defensive' | 'cautious' | 'balanced' | 'positive' | 'attacking' | 'very_attacking';
  width: 'narrow' | 'normal' | 'wide';
  tempo: 'much_lower' | 'lower' | 'normal' | 'higher' | 'much_higher';
  pressing: 'less_urgent' | 'normal' | 'more_urgent' | 'extremely_urgent';
  marking: 'zonal' | 'man' | 'mixed';
  instructions: string[];
}

export interface Match {
  id: string;
  competitionId: string;
  gameWeek: number;
  date: string;
  status: 'scheduled' | 'in_progress' | 'finished';

  homeTeam: {
    id: string;
    name: string;
    lineUp?: LineUpPlayer[];
  };

  awayTeam: {
    id: string;
    name: string;
    lineUp?: LineUpPlayer[];
  };

  // For API compatibility
  homeClubId?: string;
  homeClubName?: string;
  awayClubId?: string;
  awayClubName?: string;
  homeGoals?: number;
  awayGoals?: number;

  result?: {
    homeGoals: number;
    awayGoals: number;
    winner: string | null;
  };

  events?: MatchEvent[];
  stats?: MatchStats;
  homePlayerRatings?: PlayerRating[];
  awayPlayerRatings?: PlayerRating[];
}

export interface PlayerRating {
  playerId: string;
  playerName: string;
  rating: number; // 1-10 scale
  goals: number;
  assists: number;
  minutesPlayed: number;
}

export interface LineUpPlayer {
  playerId: string;
  name: string;
  position: Position;
  role: string;
  rating?: number;
}

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'injury';
  team: 'home' | 'away';
  player: string;
  description: string;
}

export interface MatchStats {
  possession: { home: number; away: number };
  shots: { home: number; away: number };
  shotsOnTarget: { home: number; away: number };
  corners: { home: number; away: number };
  fouls: { home: number; away: number };
}

export interface Competition {
  id: string;
  name: string;
  shortName: string;
  type: 'league' | 'cup' | 'european';
  country: string;
  reputation: number;
  participants: string[];
  fixtures: Match[];
  standings?: Standing[];
}

export interface Standing {
  id?: string;
  clubId: string;
  clubName: string;
  position: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface Competition {
  id?: string;
  name: string;
  shortName: string;
  type: 'cup' | 'league' | 'european';
  season: string;
  status: 'active' | 'completed';
  currentRound?: string;
  winnerId?: string;
  participants: string[];
}

export interface GameState {
  isActive: boolean;
  season: string;
  gameDate: Date;
  gameWeek: number;
  competitions: Competition[];
  fixtures: Match[];
  transfers: Transfer[];
  news: NewsItem[];
}

export interface Transfer {
  id: string;
  playerId: string;
  playerName: string;
  fromClub: string;
  toClub: string;
  fee: number;
  date: string;
  status: 'offer' | 'accepted' | 'completed' | 'rejected';
}

export interface NewsItem {
  id: string;
  date: string;
  type: 'match' | 'transfer' | 'injury' | 'general';
  title: string;
  content: string;
  clubId?: string;
}
