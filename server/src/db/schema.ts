import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

// Users table for authentication
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
});

// Saved games
export const saves = sqliteTable('saves', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  clubId: text('club_id').notNull(),
  season: text('season').notNull(),
  gameDate: integer('game_date', { mode: 'timestamp' }).notNull(),
  gameWeek: integer('game_week').notNull().default(1),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  shortlist: text('shortlist').default('[]'),
});

// Clubs data
export const clubs = sqliteTable('clubs', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  founded: integer('founded'),
  city: text('city').notNull(),
  country: text('country').notNull(),
  reputation: integer('reputation').notNull(),
  primaryColor: text('primary_color').notNull(),
  secondaryColor: text('secondary_color').notNull(),
  
  // Finances
  balance: integer('balance').notNull(),
  transferBudget: integer('transfer_budget').notNull(),
  wageBudget: integer('wage_budget').notNull(),
  weeklyWageBill: integer('weekly_wage_bill').notNull(),
  
  // Facilities
  stadiumName: text('stadium_name').notNull(),
  stadiumCapacity: integer('stadium_capacity').notNull(),
  training: integer('training').notNull(),
  youthAcademy: integer('youth_academy').notNull(),
  
  // Tactics
  formation: text('formation').notNull().default('4-3-3'),
  mentality: text('mentality').notNull().default('balanced'),
  width: text('width').notNull().default('normal'),
  tempo: text('tempo').notNull().default('normal'),
  pressing: text('pressing').notNull().default('normal'),
  marking: text('marking').notNull().default('zonal'),
  instructions: text('instructions').notNull().default('[]'),
  
  // Training settings
  trainingIntensity: text('training_intensity').default('medium'),
  trainingFocus: text('training_focus').default('general'),
  youthDevelopment: integer('youth_development', { mode: 'boolean' }).default(false),
  individualTraining: text('individual_training').default('{}'),
  
  // Staff management
  staff: text('staff').default('[]'),
  
  // Financial tracking
  sponsors: text('sponsors').default('[]'),
  transactions: text('transactions').default('[]'),
  ticketPrices: text('ticket_prices').default('{"league":45,"cup":35,"european":75}'),
  avgAttendance: integer('avg_attendance').default(0),
  homeMatchesPlayed: integer('home_matches_played').default(0),
  
  // Media relations
  mediaRelations: integer('media_relations').default(50),
  
  // Set pieces
  setPieces: text('set_pieces').default('{}'),
  
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
});

// Players
export const players = sqliteTable('players', {
  id: text('id').primaryKey(),
  clubId: text('club_id').notNull().references(() => clubs.id, { onDelete: 'cascade' }),
  
  // Basic info
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  age: integer('age').notNull(),
  nationality: text('nationality').notNull(),
  position: text('position').notNull(),
  secondaryPositions: text('secondary_positions').notNull().default('[]'),
  
  // Technical attributes (1-20)
  finishing: integer('finishing').notNull(),
  passing: integer('passing').notNull(),
  dribbling: integer('dribbling').notNull(),
  tackling: integer('tackling').notNull(),
  heading: integer('heading').notNull(),
  crossing: integer('crossing').notNull(),
  firstTouch: integer('first_touch').notNull(),
  technique: integer('technique').notNull(),
  
  // Mental attributes
  determination: integer('determination').notNull(),
  workRate: integer('work_rate').notNull(),
  positioning: integer('positioning').notNull(),
  vision: integer('vision').notNull(),
  leadership: integer('leadership').notNull(),
  teamwork: integer('teamwork').notNull(),
  decisions: integer('decisions').notNull(),
  concentration: integer('concentration').notNull(),
  
  // Physical attributes
  pace: integer('pace').notNull(),
  acceleration: integer('acceleration').notNull(),
  stamina: integer('stamina').notNull(),
  strength: integer('strength').notNull(),
  agility: integer('agility').notNull(),
  jumping: integer('jumping').notNull(),
  
  // Goalkeeping (optional)
  gkReflexes: integer('gk_reflexes'),
  gkHandling: integer('gk_handling'),
  gkPositioning: integer('gk_positioning'),
  gkCommunication: integer('gk_communication'),
  gkKicking: integer('gk_kicking'),
  gkOneOnOnes: integer('gk_one_on_ones'),
  
  // Current state
  condition: integer('condition').notNull().default(100),
  morale: integer('morale').notNull().default(70),
  form: integer('form').notNull().default(50),
  
  // Contract
  wage: integer('wage').notNull(),
  contractExpiry: text('contract_expiry').notNull(),
  squadStatus: text('squad_status').notNull().default('rotation'),
  
  // Reputation & stats
  reputation: integer('reputation').notNull(),
  appearances: integer('appearances').notNull().default(0),
  goals: integer('goals').notNull().default(0),
  assists: integer('assists').notNull().default(0),
  cleanSheets: integer('clean_sheets').notNull().default(0),
  yellowCards: integer('yellow_cards').notNull().default(0),
  redCards: integer('red_cards').notNull().default(0),
  averageRating: real('average_rating').notNull().default(6.5),
  
  // Development tracking
  potentialChange: integer('potential_change').default(0),
  retiring: integer('retiring', { mode: 'boolean' }).default(false),
  
  // Injury system
  isInjured: integer('is_injured', { mode: 'boolean' }).default(false),
  injuryType: text('injury_type'),
  injuryDuration: integer('injury_duration').default(0), // days remaining
  
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
});

// Competitions (Cups)
export const competitions = sqliteTable('competitions', {
  id: text('id').primaryKey(),
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
  
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  type: text('type').notNull(), // 'cup', 'league', 'european'
  season: text('season').notNull(),
  status: text('status').notNull().default('active'), // active, completed
  currentRound: text('current_round').default('First Round'),
  winnerId: text('winner_id'),
  participants: text('participants').notNull().default('[]'), // JSON array of club IDs
  createdAt: integer('created_at', { mode: 'timestamp' }),
});

// Matches
export const matches = sqliteTable('matches', {
  id: text('id').primaryKey(),
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
  
  competitionId: text('competition_id').notNull(),
  competitionType: text('competition_type').notNull().default('league'), // 'league', 'cup', 'european'
  round: text('round'), // For cups: 'First Round', 'Quarter Final', etc.
  isKnockout: integer('is_knockout', { mode: 'boolean' }).default(false),
  gameWeek: integer('game_week').notNull(),
  date: integer('date', { mode: 'timestamp' }).notNull(),
  status: text('status').notNull().default('scheduled'),
  
  homeClubId: text('home_club_id').notNull(),
  homeClubName: text('home_club_name').notNull(),
  awayClubId: text('away_club_id').notNull(),
  awayClubName: text('away_club_name').notNull(),
  
  // Result
  homeGoals: integer('home_goals'),
  awayGoals: integer('away_goals'),
  winnerId: text('winner_id'),
  
  // For cup replays/penalties
  requiresReplay: integer('requires_replay', { mode: 'boolean' }).default(false),
  homePenalties: integer('home_penalties'),
  awayPenalties: integer('away_penalties'),
  
  // Stats
  homePossession: integer('home_possession'),
  awayPossession: integer('away_possession'),
  homeShots: integer('home_shots'),
  awayShots: integer('away_shots'),
  homeShotsOnTarget: integer('home_shots_on_target'),
  awayShotsOnTarget: integer('away_shots_on_target'),
  homeCorners: integer('home_corners'),
  awayCorners: integer('away_corners'),
  homeFouls: integer('home_fouls'),
  awayFouls: integer('away_fouls'),
  
  events: text('events').notNull().default('[]'),
  
  // Player ratings for this match (stored as JSON)
  homePlayerRatings: text('home_player_ratings').default('[]'),
  awayPlayerRatings: text('away_player_ratings').default('[]'),
});

// League Standings
export const standings = sqliteTable('standings', {
  id: text('id').primaryKey(),
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
  clubId: text('club_id').notNull(),
  clubName: text('club_name').notNull(),
  position: integer('position').notNull(),
  played: integer('played').notNull().default(0),
  won: integer('won').notNull().default(0),
  drawn: integer('drawn').notNull().default(0),
  lost: integer('lost').notNull().default(0),
  goalsFor: integer('goals_for').notNull().default(0),
  goalsAgainst: integer('goals_against').notNull().default(0),
  goalDifference: integer('goal_difference').notNull().default(0),
  points: integer('points').notNull().default(0),
  form: text('form').notNull().default('[]'),
});

// Transfers
export const transfers = sqliteTable('transfers', {
  id: text('id').primaryKey(),
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
  
  playerId: text('player_id').notNull(),
  playerName: text('player_name').notNull(),
  fromClubId: text('from_club_id').notNull(),
  fromClubName: text('from_club_name').notNull(),
  toClubId: text('to_club_id').notNull(),
  toClubName: text('to_club_name').notNull(),
  fee: integer('fee').notNull(),
  date: integer('date', { mode: 'timestamp' }).notNull(),
  status: text('status').notNull().default('offer'), // offer, accepted, completed, rejected
});

// News/Events
export const news = sqliteTable('news', {
  id: text('id').primaryKey(),
  saveId: text('save_id').notNull().references(() => saves.id, { onDelete: 'cascade' }),
  
  date: integer('date', { mode: 'timestamp' }).notNull(),
  type: text('type').notNull(), // match, transfer, injury, general
  title: text('title').notNull(),
  content: text('content').notNull(),
  clubId: text('club_id'),
  playerId: text('player_id'),
  isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  saves: many(saves),
}));

export const savesRelations = relations(saves, ({ one, many }) => ({
  user: one(users, { fields: [saves.userId], references: [users.id] }),
  clubs: many(clubs),
  players: many(players),
  matches: many(matches),
  standings: many(standings),
  transfers: many(transfers),
  news: many(news),
  competitions: many(competitions),
}));

export const clubsRelations = relations(clubs, ({ one, many }) => ({
  save: one(saves, { fields: [clubs.saveId], references: [saves.id] }),
  players: many(players),
}));

export const playersRelations = relations(players, ({ one }) => ({
  club: one(clubs, { fields: [players.clubId], references: [clubs.id] }),
  save: one(saves, { fields: [players.saveId], references: [saves.id] }),
}));

export const matchesRelations = relations(matches, ({ one }) => ({
  save: one(saves, { fields: [matches.saveId], references: [saves.id] }),
}));

export const standingsRelations = relations(standings, ({ one }) => ({
  save: one(saves, { fields: [standings.saveId], references: [saves.id] }),
}));

export const transfersRelations = relations(transfers, ({ one }) => ({
  save: one(saves, { fields: [transfers.saveId], references: [saves.id] }),
}));

export const newsRelations = relations(news, ({ one }) => ({
  save: one(saves, { fields: [news.saveId], references: [saves.id] }),
}));

export const competitionsRelations = relations(competitions, ({ one }) => ({
  save: one(saves, { fields: [competitions.saveId], references: [saves.id] }),
}));

export type User = typeof users.$inferSelect;
export type Save = typeof saves.$inferSelect;
export type Club = typeof clubs.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type Standing = typeof standings.$inferSelect;
export type Transfer = typeof transfers.$inferSelect;
export type News = typeof news.$inferSelect;
export type Competition = typeof competitions.$inferSelect;
