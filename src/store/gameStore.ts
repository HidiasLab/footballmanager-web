import { create } from 'zustand';
import { Club, Player, Match, Tactics, MatchEvent, Standing, Transfer, Competition } from '../types';
import { api } from '../api/client';

interface GameStore {
  // Game State
  currentSaveId: string | null;
  currentClub: Club | null;
  currentDate: Date;
  gameWeek: number;
  season: string;
  lastMatchResult: { match: Match; events: MatchEvent[] } | null;
  standings: Standing[];
  transfers: Transfer[];
  injuredPlayers: Player[];
  selectedLineup: string[]; // Array of player IDs for starting 11
  competitions: Competition[];
  isLoading: boolean;
  error: string | null;
  
  // Actions
  loadSave: (saveId: string) => Promise<boolean>;
  createSave: (name: string, club: Club) => Promise<string | null>;
  setCurrentClub: (club: Club) => void;
  advanceDate: (days: number) => Promise<void>;
  updateTactics: (tactics: Tactics, formation: string) => Promise<void>;
  simulateFullMatch: (
    homeSquad: Player[],
    awaySquad: Player[],
    homeTactics: Tactics,
    awayTactics: Tactics,
    homeTeam: { id: string; name: string },
    awayTeam: { id: string; name: string }
  ) => Promise<{ match: Match; events: MatchEvent[] }>;
  generateTransferOffers: () => Transfer[];
  acceptTransfer: (transferId: string) => Promise<void>;
  rejectTransfer: (transferId: string) => Promise<void>;
  loadInjuries: () => Promise<void>;
  healPlayer: (playerId: string) => Promise<void>;
  selectPlayerForLineup: (playerId: string) => void;
  removePlayerFromLineup: (playerId: string) => void;
  clearLineup: () => void;
  loadCompetitions: () => Promise<void>;
  createCompetition: (competitionData: any) => Promise<string | null>;
  clearLastMatch: () => void;
  resetGame: () => void;
}

// Match Engine Helpers (same as before)
const calculateTeamStrength = (squad: Player[], tactics: Tactics): number => {
  if (squad.length === 0) return 50;
  
  const top11 = squad.slice(0, 11);
  let totalStrength = 0;
  
  top11.forEach(player => {
    const tech = Object.values(player.attributes.technical);
    const ment = Object.values(player.attributes.mental);
    const phys = Object.values(player.attributes.physical);
    const allAttrs = [...tech, ...ment, ...phys];
    const avgAttr = allAttrs.reduce((a, b) => a + b, 0) / allAttrs.length;
    
    const conditionFactor = player.condition / 100;
    const moraleFactor = player.morale / 100;
    
    totalStrength += avgAttr * conditionFactor * (0.5 + moraleFactor * 0.5);
  });
  
  let strength = totalStrength / top11.length;
  
  const mentalityModifiers: Record<string, number> = {
    'very_defensive': 0.9,
    'defensive': 0.95,
    'cautious': 0.98,
    'balanced': 1.0,
    'positive': 1.02,
    'attacking': 1.05,
    'very_attacking': 1.1
  };
  
  strength *= mentalityModifiers[tactics.mentality] || 1.0;
  
  return Math.min(100, Math.max(20, strength));
};

const calculateMatchStats = (homeStrength: number, awayStrength: number, homeGoals: number, awayGoals: number) => {
  const totalStrength = homeStrength + awayStrength;
  const homeRatio = homeStrength / totalStrength;
  
  const baseShots = 12;
  const homeShots = Math.floor(baseShots * (0.7 + homeRatio * 0.6) + Math.random() * 6);
  const awayShots = Math.floor(baseShots * (0.7 + (1 - homeRatio) * 0.6) + Math.random() * 6);
  
  return {
    possession: {
      home: Math.floor(35 + homeRatio * 30),
      away: Math.floor(35 + (1 - homeRatio) * 30)
    },
    shots: { home: homeShots, away: awayShots },
    shotsOnTarget: {
      home: Math.floor(homeShots * (0.3 + Math.random() * 0.2)),
      away: Math.floor(awayShots * (0.3 + Math.random() * 0.2))
    },
    corners: {
      home: Math.floor(Math.random() * 8),
      away: Math.floor(Math.random() * 8)
    },
    fouls: {
      home: Math.floor(Math.random() * 15),
      away: Math.floor(Math.random() * 15)
    }
  };
};

const calculatePlayerValue = (player: Player): number => {
  const tech = Object.values(player.attributes.technical);
  const ment = Object.values(player.attributes.mental);
  const phys = Object.values(player.attributes.physical);
  const allAttrs = [...tech, ...ment, ...phys];
  const avgAttr = allAttrs.reduce((a, b) => a + b, 0) / allAttrs.length;
  
  const baseValue = avgAttr * 1000000;
  const ageModifier = player.age < 25 ? 1.5 : player.age < 30 ? 1.2 : 0.8;
  const reputationModifier = 1 + (player.reputation / 100);
  
  return Math.floor(baseValue * ageModifier * reputationModifier);
};

export const useGameStore = create<GameStore>((set, get) => ({
  currentSaveId: null,
  currentClub: null,
  currentDate: new Date('2025-07-01'),
  gameWeek: 1,
  season: '2025-26',
  lastMatchResult: null,
  standings: [],
  transfers: [],
  injuredPlayers: [],
  selectedLineup: [],
  competitions: [],
  isLoading: false,
  error: null,
  
  loadSave: async (saveId: string) => {
    set({ isLoading: true, error: null });
    
    const response = await api.loadSave(saveId);
    
    if (response.error) {
      set({ isLoading: false, error: response.error });
      return false;
    }
    
    if (response.data?.save) {
      const save = response.data.save;
      
      // Find the user's club (first club for now - should match user's selection)
      const userClub = save.clubs?.[0];
      
      set({
        currentSaveId: saveId,
        currentClub: userClub || null,
        currentDate: new Date(save.gameDate),
        gameWeek: save.gameWeek,
        season: save.season,
        standings: save.standings || [],
        transfers: save.transfers || [],
        isLoading: false,
      });
      
      return true;
    }
    
    return false;
  },
  
  createSave: async (name: string, club: Club) => {
    set({ isLoading: true, error: null });
    
    const saveData = {
      name,
      clubId: club.id,
      season: '2025-26',
      gameDate: new Date('2025-07-01').toISOString(),
      gameWeek: 1,
      clubData: {
        name: club.name,
        shortName: club.shortName,
        founded: club.founded,
        city: club.city,
        country: club.country,
        reputation: club.reputation,
        colors: club.colors,
        finances: club.finances,
        facilities: club.facilities,
        squad: club.squad,
        tactics: club.tactics,
      },
    };
    
    const response = await api.createSave(saveData);
    
    if (response.error) {
      set({ isLoading: false, error: response.error });
      return null;
    }
    
    if (response.data?.save?.id) {
      set({
        currentSaveId: response.data.save.id,
        currentClub: club,
        currentDate: new Date('2025-07-01'),
        gameWeek: 1,
        season: '2025-26',
        standings: [],
        transfers: [],
        isLoading: false,
      });
      
      return response.data.save.id;
    }
    
    return null;
  },
  
  setCurrentClub: (club: Club) => {
    set({ currentClub: club });
  },
  
  advanceDate: async (days: number) => {
    const { currentSaveId, currentDate } = get();
    if (!currentSaveId) return;
    
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + days);
    
    await api.updateSave(currentSaveId, { gameDate: newDate.toISOString() });
    
    set({ currentDate: newDate });
  },
  
  updateTactics: async (tactics: Tactics, formation: string) => {
    const { currentSaveId, currentClub } = get();
    if (!currentSaveId || !currentClub) return;
    
    const response = await api.updateClub(currentSaveId, currentClub.id, {
      tactics,
      formation,
    });
    
    if (!response.error) {
      set({
        currentClub: {
          ...currentClub,
          tactics,
          formation,
        },
      });
    }
  },
  
  simulateFullMatch: async (homeSquad, awaySquad, homeTactics, awayTactics, homeTeam, awayTeam) => {
    const { currentSaveId, gameWeek, currentDate } = get();
    
    const homeStrength = calculateTeamStrength(homeSquad, homeTactics);
    const awayStrength = calculateTeamStrength(awaySquad, awayTactics);
    
    const totalStrength = homeStrength + awayStrength;
    const homeAdvantage = 1.1;
    const homeGoalProb = (homeStrength * homeAdvantage) / (homeStrength * homeAdvantage + awayStrength) * 0.15;
    const awayGoalProb = awayStrength / (homeStrength * homeAdvantage + awayStrength) * 0.12;
    
    let homeGoals = 0;
    let awayGoals = 0;
    const events: MatchEvent[] = [];
    
    for (let minute = 1; minute <= 90; minute++) {
      if (Math.random() < homeGoalProb / 90) {
        homeGoals++;
        const scorers = homeSquad.filter(p => ['STC', 'STR', 'STL', 'AMC', 'AMR', 'AML', 'MC', 'MR', 'ML'].includes(p.position));
        const scorer = scorers.length > 0 ? scorers[Math.floor(Math.random() * scorers.length)] : homeSquad[0];
        events.push({
          minute,
          type: 'goal',
          team: 'home',
          player: `${scorer.firstName} ${scorer.lastName}`,
          description: `⚽ GOAL! ${scorer.firstName} ${scorer.lastName} scores for ${homeTeam.name}!`
        });
      }
      
      if (Math.random() < awayGoalProb / 90) {
        awayGoals++;
        const scorers = awaySquad.filter(p => ['STC', 'STR', 'STL', 'AMC', 'AMR', 'AML', 'MC', 'MR', 'ML'].includes(p.position));
        const scorer = scorers.length > 0 ? scorers[Math.floor(Math.random() * scorers.length)] : awaySquad[0];
        events.push({
          minute,
          type: 'goal',
          team: 'away',
          player: `${scorer.firstName} ${scorer.lastName}`,
          description: `⚽ GOAL! ${scorer.firstName} ${scorer.lastName} scores for ${awayTeam.name}!`
        });
      }
      
      if (Math.random() < 0.005) {
        const isHome = Math.random() < 0.5;
        const squad = isHome ? homeSquad : awaySquad;
        const team = isHome ? homeTeam : awayTeam;
        const isRed = Math.random() < 0.15;
        const player = squad[Math.floor(Math.random() * Math.min(11, squad.length))];
        
        events.push({
          minute,
          type: isRed ? 'red_card' : 'yellow_card',
          team: isHome ? 'home' : 'away',
          player: `${player.firstName} ${player.lastName}`,
          description: `${isRed ? '🔴 RED' : '🟨 YELLOW'} card for ${player.firstName} ${player.lastName} (${team.name})`
        });
      }
      
      if (minute >= 60 && Math.random() < 0.02) {
        const isHome = Math.random() < 0.5;
        const team = isHome ? homeTeam : awayTeam;
        events.push({
          minute,
          type: 'substitution',
          team: isHome ? 'home' : 'away',
          player: team.name,
          description: `🔄 Substitution for ${team.name}`
        });
      }
    }
    
    events.sort((a, b) => a.minute - b.minute);
    
    const match: Match = {
      id: `match-${Date.now()}`,
      competitionId: 'premier-league',
      gameWeek,
      date: currentDate.toISOString(),
      status: 'finished',
      homeTeam,
      awayTeam,
      homeClubId: homeTeam.id,
      homeClubName: homeTeam.name,
      awayClubId: awayTeam.id,
      awayClubName: awayTeam.name,
      homeGoals,
      awayGoals,
      result: {
        homeGoals,
        awayGoals,
        winner: homeGoals > awayGoals ? homeTeam.id : awayGoals > homeGoals ? awayTeam.id : null
      },
      events,
      stats: calculateMatchStats(homeStrength, awayStrength, homeGoals, awayGoals)
    };
    
    // Save match to backend
    if (currentSaveId) {
      await api.createMatch(currentSaveId, match);
      
      // Update standings
      const { standings } = get();
      const updatedStandings = standings.map(standing => {
        if (standing.clubId === homeTeam.id) {
          return {
            ...standing,
            played: standing.played + 1,
            won: homeGoals > awayGoals ? standing.won + 1 : standing.won,
            drawn: homeGoals === awayGoals ? standing.drawn + 1 : standing.drawn,
            lost: homeGoals < awayGoals ? standing.lost + 1 : standing.lost,
            goalsFor: standing.goalsFor + homeGoals,
            goalsAgainst: standing.goalsAgainst + awayGoals,
            goalDifference: standing.goalDifference + homeGoals - awayGoals,
            points: standing.points + (homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0),
            form: [...standing.form.slice(-4), homeGoals > awayGoals ? 'W' : homeGoals === awayGoals ? 'D' : 'L']
          };
        }
        if (standing.clubId === awayTeam.id) {
          return {
            ...standing,
            played: standing.played + 1,
            won: awayGoals > homeGoals ? standing.won + 1 : standing.won,
            drawn: awayGoals === homeGoals ? standing.drawn + 1 : standing.drawn,
            lost: awayGoals < homeGoals ? standing.lost + 1 : standing.lost,
            goalsFor: standing.goalsFor + awayGoals,
            goalsAgainst: standing.goalsAgainst + homeGoals,
            goalDifference: standing.goalDifference + awayGoals - homeGoals,
            points: standing.points + (awayGoals > homeGoals ? 3 : awayGoals === homeGoals ? 1 : 0),
            form: [...standing.form.slice(-4), awayGoals > homeGoals ? 'W' : awayGoals === homeGoals ? 'D' : 'L']
          };
        }
        return standing;
      });
      
      updatedStandings.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        return b.goalsFor - a.goalsFor;
      });
      
      const finalStandings = updatedStandings.map((s, i) => ({ ...s, position: i + 1 }));
      
      // Save standings to backend
      for (const standing of finalStandings) {
        const existing = standings.find(s => s.clubId === standing.clubId);
        if (existing?.id) {
          await api.updateStanding(currentSaveId, existing.id, standing);
        }
      }
      
      set({ standings: finalStandings });
    }
    
    set({ lastMatchResult: { match, events } });
    
    return { match, events };
  },
  
  generateTransferOffers: () => {
    const { currentClub, transfers } = get();
    if (!currentClub) return [];
    
    const newOffers: Transfer[] = [];
    // This would be implemented with backend API call
    return newOffers;
  },
  
  acceptTransfer: async (transferId: string) => {
    const { currentSaveId, transfers, currentClub } = get();
    if (!currentSaveId || !currentClub) return;
    
    const transfer = transfers.find(t => t.id === transferId);
    if (!transfer) return;
    
    await api.updateTransfer(currentSaveId, transferId, { status: 'completed' });
    
    // Update local state
    set({
      transfers: transfers.map(t => 
        t.id === transferId ? { ...t, status: 'completed' } : t
      ),
    });
  },
  
  rejectTransfer: async (transferId: string) => {
    const { currentSaveId, transfers } = get();
    if (!currentSaveId) return;
    
    await api.updateTransfer(currentSaveId, transferId, { status: 'rejected' });
    
    set({
      transfers: transfers.map(t => 
        t.id === transferId ? { ...t, status: 'rejected' } : t
      ),
    });
  },
  
  loadInjuries: async () => {
    const { currentSaveId } = get();
    if (!currentSaveId) return;
    
    const response = await api.getInjuries(currentSaveId);
    if (response.data?.injuries) {
      set({ injuredPlayers: response.data.injuries });
    }
  },
  
  healPlayer: async (playerId: string) => {
    const { currentSaveId, injuredPlayers } = get();
    if (!currentSaveId) return;
    
    await api.healPlayer(currentSaveId, playerId);
    
    set({
      injuredPlayers: injuredPlayers.filter(p => p.id !== playerId),
    });
  },
  
  selectPlayerForLineup: (playerId: string) => {
    const { selectedLineup } = get();
    if (selectedLineup.includes(playerId)) return;
    if (selectedLineup.length >= 11) return; // Max 11 players
    
    set({ selectedLineup: [...selectedLineup, playerId] });
  },
  
  removePlayerFromLineup: (playerId: string) => {
    const { selectedLineup } = get();
    set({ selectedLineup: selectedLineup.filter(id => id !== playerId) });
  },
  
  clearLineup: () => {
    set({ selectedLineup: [] });
  },

  loadCompetitions: async () => {
    const { currentSaveId } = get();
    if (!currentSaveId) return;

    const response = await api.getCompetitions(currentSaveId);
    if (response.data?.competitions) {
      set({ competitions: response.data.competitions });
    }
  },

  createCompetition: async (competitionData: any) => {
    const { currentSaveId, competitions } = get();
    if (!currentSaveId) return null;

    const response = await api.createCompetition(currentSaveId, competitionData);

    if (response.data?.competitionId) {
      const newComp: Competition = {
        id: response.data.competitionId,
        name: competitionData.name,
        shortName: competitionData.shortName,
        type: competitionData.type,
        season: competitionData.season,
        status: 'active',
        currentRound: 'First Round',
        participants: competitionData.participantIds,
      };
      set({ competitions: [...competitions, newComp] });
      return response.data.competitionId;
    }

    return null;
  },

  clearLastMatch: () => {
    set({ lastMatchResult: null });
  },

  resetGame: () => {
    set({
      currentSaveId: null,
      currentClub: null,
      currentDate: new Date('2025-07-01'),
      gameWeek: 1,
      season: '2025-26',
      injuredPlayers: [],
      selectedLineup: [],
      competitions: [],
      lastMatchResult: null,
      standings: [],
      transfers: [],
    });
  },
}));
