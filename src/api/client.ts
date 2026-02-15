const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export interface ApiError {
  error: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async fetch<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        return { error: error.error || `HTTP ${response.status}` };
      }

      const data = await response.json();
      return { data };
    } catch (err) {
      return { error: 'Network error' };
    }
  }

  // Auth
  async register(username: string, email: string, password: string) {
    return this.fetch<{ token: string; user: { id: string; username: string; email: string } }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      }
    );
  }

  async login(username: string, password: string) {
    return this.fetch<{ token: string; user: { id: string; username: string; email: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
  }

  async getCurrentUser() {
    return this.fetch<{ user: { id: string; username: string; email: string } }>('/auth/me');
  }

  // Saves
  async getSaves() {
    return this.fetch<{ saves: any[] }>('/saves');
  }

  async createSave(saveData: any) {
    return this.fetch<{ save: { id: string } }>('/saves', {
      method: 'POST',
      body: JSON.stringify(saveData),
    });
  }

  async loadSave(saveId: string) {
    return this.fetch<{ save: any }>(`/saves/${saveId}`);
  }

  async updateSave(saveId: string, updates: any) {
    return this.fetch<void>(`/saves/${saveId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteSave(saveId: string) {
    return this.fetch<void>(`/saves/${saveId}`, {
      method: 'DELETE',
    });
  }

  // Game Data
  async getClubs(saveId: string) {
    return this.fetch<{ clubs: any[] }>(`/saves/${saveId}/clubs`);
  }

  async updateClub(saveId: string, clubId: string, updates: any) {
    return this.fetch<void>(`/saves/${saveId}/clubs/${clubId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async updatePlayer(saveId: string, playerId: string, updates: any) {
    return this.fetch<void>(`/saves/${saveId}/players/${playerId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async getMatches(saveId: string) {
    return this.fetch<{ matches: any[] }>(`/saves/${saveId}/matches`);
  }

  async createMatch(saveId: string, matchData: any) {
    return this.fetch<{ matchId: string }>(`/saves/${saveId}/matches`, {
      method: 'POST',
      body: JSON.stringify(matchData),
    });
  }

  async updateMatch(saveId: string, matchId: string, matchData: any) {
    return this.fetch<void>(`/saves/${saveId}/matches/${matchId}`, {
      method: 'PUT',
      body: JSON.stringify(matchData),
    });
  }

  async getStandings(saveId: string) {
    return this.fetch<{ standings: any[] }>(`/saves/${saveId}/standings`);
  }

  async updateStanding(saveId: string, standingId: string, standingData: any) {
    return this.fetch<void>(`/saves/${saveId}/standings/${standingId}`, {
      method: 'PUT',
      body: JSON.stringify(standingData),
    });
  }

  async getTransfers(saveId: string) {
    return this.fetch<{ transfers: any[] }>(`/saves/${saveId}/transfers`);
  }

  async createTransfer(saveId: string, transferData: any) {
    return this.fetch<{ transferId: string }>(`/saves/${saveId}/transfers`, {
      method: 'POST',
      body: JSON.stringify(transferData),
    });
  }

  async updateTransfer(saveId: string, transferId: string, updates: any) {
    return this.fetch<void>(`/saves/${saveId}/transfers/${transferId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // Calendar
  async generateCalendar(saveId: string, startDate: string, season: string) {
    return this.fetch<{ matches: number; gameWeeks: number }>(`/saves/${saveId}/calendar/generate`, {
      method: 'POST',
      body: JSON.stringify({ startDate, season }),
    });
  }

  async getCalendar(saveId: string, from?: string, to?: string) {
    let url = `/saves/${saveId}/calendar`;
    if (from && to) {
      url += `?from=${from}&to=${to}`;
    }
    return this.fetch<{ matches: any[] }>(url);
  }

  async getUpcomingMatches(saveId: string, limit: number = 10) {
    return this.fetch<{ matches: any[] }>(`/saves/${saveId}/calendar/upcoming?limit=${limit}`);
  }

  async simulateWeek(saveId: string, gameWeek: number) {
    return this.fetch<{ matches: any[] }>(`/saves/${saveId}/simulate-week`, {
      method: 'POST',
      body: JSON.stringify({ gameWeek }),
    });
  }

  // Training
  async getTraining(saveId: string) {
    return this.fetch<{ training: any }>(`/saves/${saveId}/training`);
  }

  async updateTraining(saveId: string, trainingData: any) {
    return this.fetch<void>(`/saves/${saveId}/training`, {
      method: 'PUT',
      body: JSON.stringify(trainingData),
    });
  }

  async processTraining(saveId: string) {
    return this.fetch<{ results: any[] }>(`/saves/${saveId}/training/process`, {
      method: 'POST',
    });
  }

  async setIndividualTraining(saveId: string, playerId: string, focus: string) {
    return this.fetch<void>(`/saves/${saveId}/training/player/${playerId}`, {
      method: 'PUT',
      body: JSON.stringify({ focus }),
    });
  }

  async processDevelopment(saveId: string) {
    return this.fetch<{ results: any[] }>(`/saves/${saveId}/development/process`, {
      method: 'POST',
    });
  }

  async getDevelopmentReport(saveId: string) {
    return this.fetch<{ report: any }>(`/saves/${saveId}/development/report`);
  }

  // Injuries
  async getInjuries(saveId: string) {
    return this.fetch<{ injuries: any[] }>(`/saves/${saveId}/injuries`);
  }

  async healPlayer(saveId: string, playerId: string) {
    return this.fetch<void>(`/saves/${saveId}/heal/${playerId}`, {
      method: 'POST',
    });
  }

  async processInjuryRecovery(saveId: string) {
    return this.fetch<{ recovered: string[]; stillInjured: number }>(`/saves/${saveId}/recovery`, {
      method: 'POST',
    });
  }

  // Competitions (Cups)
  async getCompetitions(saveId: string) {
    return this.fetch<{ competitions: any[] }>(`/saves/${saveId}/competitions`);
  }

  async getCompetition(saveId: string, compId: string) {
    return this.fetch<{ competition: any; matches: any[] }>(`/saves/${saveId}/competitions/${compId}`);
  }

  async createCompetition(saveId: string, competitionData: any) {
    return this.fetch<{ competitionId: string }>(`/saves/${saveId}/competitions`, {
      method: 'POST',
      body: JSON.stringify(competitionData),
    });
  }

  async generateCupRound(saveId: string, compId: string, round: string, date: string, clubIds: any[]) {
    return this.fetch<{ matches: any[] }>(`/saves/${saveId}/competitions/${compId}/generate-round`, {
      method: 'POST',
      body: JSON.stringify({ round, date, clubIds }),
    });
  }

  async advanceCupRound(saveId: string, compId: string, nextRoundDate: string) {
    return this.fetch<{ round: string; matches: any[] }>(`/saves/${saveId}/competitions/${compId}/advance`, {
      method: 'POST',
      body: JSON.stringify({ nextRoundDate }),
    });
  }

  async autoGenerateCup(saveId: string, compId: string, startDate: string, season: string) {
    return this.fetch<any>(`/saves/${saveId}/competitions/${compId}/auto-generate`, {
      method: 'POST',
      body: JSON.stringify({ startDate, season }),
    });
  }

  async getCupBracket(saveId: string, compId: string) {
    return this.fetch<{ competition: any; bracket: any; rounds: string[] }>(`/saves/${saveId}/competitions/${compId}/bracket`);
  }

  // Database
  async getDatabasePlayers(filters?: any) {
    const queryParams = new URLSearchParams(filters).toString();
    return this.fetch<{ players: any[] }>(`/database${queryParams ? `?${queryParams}` : ''}`);
  }

  async assignRealPlayersToClub(saveId: string, clubId: string) {
    return this.fetch<{ players: any[] }>(`/database/assign-to-clubs`, {
      method: 'POST',
      body: JSON.stringify({ saveId, clubId }),
    });
  }

  // Season
  async advanceSeason(saveId: string, seasonStartDate: string) {
    return this.fetch<{ newSeason: string; expiringContracts: number }>(`/saves/${saveId}/season/advance-season`, {
      method: 'POST',
      body: JSON.stringify({ seasonStartDate }),
    });
  }

  async youthIntake(saveId: string, clubId: string) {
    return this.fetch<{ prospects: any[] }>(`/saves/${saveId}/season/youth-intake`, {
      method: 'POST',
      body: JSON.stringify({ clubId }),
    });
  }

  async getSeasonSummary(saveId: string) {
    return this.fetch<{ season: string; stats: any }>(`/saves/${saveId}/season/summary`);
  }

  // Contracts
  async getContractDemands(saveId: string, playerId: string) {
    return this.fetch<{ demands: any; player: any }>(`/saves/${saveId}/contracts/demands/${playerId}`);
  }

  async negotiateContract(saveId: string, playerId: string, offer: any) {
    return this.fetch<{ accepted: boolean; message: string; contract?: any }>(`/saves/${saveId}/contracts/negotiate/${playerId}`, {
      method: 'POST',
      body: JSON.stringify(offer),
    });
  }

  async releasePlayer(saveId: string, playerId: string) {
    return this.fetch<{ compensationPaid: number }>(`/saves/${saveId}/contracts/release/${playerId}`, {
      method: 'POST',
    });
  }

  // Staff
  async getStaff(saveId: string) {
    return this.fetch<{ staff: any[]; roles: any[] }>(`/saves/${saveId}/staff`);
  }

  async getAvailableStaff(role?: string, reputation?: number) {
    const queryParams = new URLSearchParams({ ...(role && { role }), ...(reputation && { reputation: reputation.toString() }) }).toString();
    return this.fetch<{ staff: any[] }>(`/saves/any/staff/available${queryParams ? `?${queryParams}` : ''}`);
  }

  async hireStaff(saveId: string, staffMember: any) {
    return this.fetch<{ staff: any; effect: string }>(`/saves/${saveId}/staff/hire`, {
      method: 'POST',
      body: JSON.stringify({ staffMember }),
    });
  }

  async fireStaff(saveId: string, staffId: string) {
    return this.fetch<{ compensationPaid: number }>(`/saves/${saveId}/staff/fire/${staffId}`, {
      method: 'POST',
    });
  }

  // European Competitions
  async createEuropeanCompetition(saveId: string, data: { type: string; season: string; startDate: string }) {
    return this.fetch<{ competitionId: string; prizePool: number }>(`/saves/${saveId}/european/create-european`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getEligibleClubs(saveId: string, competition?: string) {
    const queryParams = competition ? `?competition=${competition}` : '';
    return this.fetch<{ clubs: any[] }>(`/saves/${saveId}/european/eligible-clubs${queryParams}`);
  }

  async performGroupDraw(saveId: string, compId: string, clubIds: string[], startDate: string) {
    return this.fetch<{ groups: any[]; fixturesCreated: number }>(`/saves/${saveId}/european/${compId}/group-draw`, {
      method: 'POST',
      body: JSON.stringify({ clubIds, startDate }),
    });
  }

  async getEuropeanGroups(saveId: string, compId: string) {
    return this.fetch<{ groups: any[] }>(`/saves/${saveId}/european/${compId}/groups`);
  }

  async updateEuropeanStandings(saveId: string, compId: string, matchId: string) {
    return this.fetch<{ message: string; group: any }>(`/saves/${saveId}/european/${compId}/update-standings`, {
      method: 'POST',
      body: JSON.stringify({ matchId }),
    });
  }

  async advanceToKnockout(saveId: string, compId: string, roundDate: string) {
    return this.fetch<{ message: string; matches: number; advancingToUEL: number }>(`/saves/${saveId}/european/${compId}/advance-knockout`, {
      method: 'POST',
      body: JSON.stringify({ roundDate }),
    });
  }

  async autoGenerateEuropeanComp(saveId: string, season: string, startDate: string, type: string = 'champions_league') {
    return this.fetch<any>(`/saves/${saveId}/european/auto-generate-european`, {
      method: 'POST',
      body: JSON.stringify({ season, startDate, type }),
    });
  }

  // Finance
  async getFinancialOverview(saveId: string) {
    return this.fetch<any>(`/saves/${saveId}/finance/overview`);
  }

  async getAvailableSponsors(saveId: string) {
    return this.fetch<{ sponsors: any[] }>(`/saves/${saveId}/finance/sponsors/available`);
  }

  async signSponsor(saveId: string, sponsorData: any) {
    return this.fetch<any>(`/saves/${saveId}/finance/sponsors/sign`, {
      method: 'POST',
      body: JSON.stringify(sponsorData),
    });
  }

  async terminateSponsor(saveId: string, sponsorId: string) {
    return this.fetch<any>(`/saves/${saveId}/finance/sponsors/terminate/${sponsorId}`, {
      method: 'POST',
    });
  }

  async updateTicketPrices(saveId: string, prices: { league: number; cup: number; european: number }) {
    return this.fetch<any>(`/saves/${saveId}/finance/ticket-prices`, {
      method: 'POST',
      body: JSON.stringify(prices),
    });
  }

  async getTransactions(saveId: string, filters?: { month?: number; year?: number; type?: string }) {
    const queryParams = new URLSearchParams(filters as any).toString();
    return this.fetch<any>(`/saves/${saveId}/finance/transactions${queryParams ? `?${queryParams}` : ''}`);
  }

  async processWages(saveId: string) {
    return this.fetch<any>(`/saves/${saveId}/finance/process-wages`, {
      method: 'POST',
    });
  }

  async requestBudget(saveId: string, request: { type: string; amount: number; reason: string }) {
    return this.fetch<any>(`/saves/${saveId}/finance/request-budget`, {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async getBoardConfidence(saveId: string) {
    return this.fetch<any>(`/saves/${saveId}/finance/board-confidence`);
  }

  // Media/Press
  async getPressConferenceSetup(saveId: string, type: string, matchId?: string) {
    const queryParams = matchId ? `?type=${type}&matchId=${matchId}` : `?type=${type}`;
    return this.fetch<any>(`/saves/${saveId}/media/press-conference/setup${queryParams}`);
  }

  async submitPressConference(saveId: string, data: { responses: any[]; conferenceType: string; matchId?: string }) {
    return this.fetch<any>(`/saves/${saveId}/media/press-conference/submit`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getMediaReactions(saveId: string, days?: number) {
    const queryParams = days ? `?days=${days}` : '';
    return this.fetch<any>(`/saves/${saveId}/media/reactions${queryParams}`);
  }

  async getTransferRumors(saveId: string) {
    return this.fetch<{ rumors: any[] }>(`/saves/${saveId}/media/rumors`);
  }

  async createArticle(saveId: string, article: { title: string; content: string; type?: string }) {
    return this.fetch<{ newsId: string }>(`/saves/${saveId}/media/create-article`, {
      method: 'POST',
      body: JSON.stringify(article),
    });
  }

  async getMediaDashboard(saveId: string) {
    return this.fetch<any>(`/saves/${saveId}/media/dashboard`);
  }

  async markNewsAsRead(saveId: string, newsId: string) {
    return this.fetch<void>(`/saves/${saveId}/media/news/read/${newsId}`, {
      method: 'POST',
    });
  }

  // Set Pieces
  async getSetPieceStrategies(saveId: string, type: string) {
    return this.fetch<{ strategies: any[] }>(`/saves/${saveId}/setpieces/strategies/${type}`);
  }

  async getSetPieces(saveId: string) {
    return this.fetch<{ setPieces: any; players: any[] }>(`/saves/${saveId}/setpieces`);
  }

  async createSetPieceRoutine(saveId: string, routine: any) {
    return this.fetch<{ routine: any }>(`/saves/${saveId}/setpieces/routine`, {
      method: 'POST',
      body: JSON.stringify(routine),
    });
  }

  async updateSetPieceRoutine(saveId: string, routineId: string, updates: any) {
    return this.fetch<void>(`/saves/${saveId}/setpieces/routine/${routineId}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteSetPieceRoutine(saveId: string, routineId: string) {
    return this.fetch<void>(`/saves/${saveId}/setpieces/routine/${routineId}`, {
      method: 'DELETE',
    });
  }

  async recordSetPieceUsage(saveId: string, data: { routineId: string; successful: boolean; type: string }) {
    return this.fetch<void>(`/saves/${saveId}/setpieces/record-usage`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getSetPieceRecommendations(saveId: string, type: string) {
    return this.fetch<any>(`/saves/${saveId}/setpieces/recommendations/${type}`);
  }

  async getSetPieceStatistics(saveId: string) {
    return this.fetch<{ statistics: any }>(`/saves/${saveId}/setpieces/statistics`);
  }

  async simulateSetPiece(saveId: string, data: { routineId: string; matchContext?: any }) {
    return this.fetch<any>(`/saves/${saveId}/setpieces/simulate`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Match Visualization
  async getMatchVisualization(saveId: string, matchId: string) {
    return this.fetch<any>(`/saves/${saveId}/visualization/${matchId}`);
  }

  async getLiveMatchData(saveId: string, matchId: string, minute: number) {
    return this.fetch<any>(`/saves/${saveId}/visualization/live/${matchId}?minute=${minute}`);
  }

  async getMatchSimulation(saveId: string, matchId: string) {
    return this.fetch<any>(`/saves/${saveId}/matchsim/simulate/${matchId}`);
  }
}

export const api = new ApiClient();
