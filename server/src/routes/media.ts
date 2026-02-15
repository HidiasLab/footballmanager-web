import { Router } from 'express';
import { authMiddleware, AuthRequest } from '../auth';
import { db, news, clubs, players, matches, saves } from '../db';
import { eq, and, desc, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

const router = Router({ mergeParams: true });

// Press conference types
const PRESS_TYPES = {
  pre_match: 'Pre-Match Press Conference',
  post_match: 'Post-Match Press Conference',
  transfer: 'Transfer Announcement',
  general: 'General Press Conference',
  crisis: 'Crisis Meeting',
  victory: 'Victory Celebration',
};

// Media outlets
const MEDIA_OUTLETS = [
  { name: 'BBC Sport', reputation: 95, type: 'national', bias: 'neutral' },
  { name: 'Sky Sports', reputation: 90, type: 'national', bias: 'neutral' },
  { name: 'ESPN', reputation: 88, type: 'international', bias: 'neutral' },
  { name: 'Goal.com', reputation: 75, type: 'online', bias: 'sensationalist' },
  { name: 'Transfermarkt', reputation: 85, type: 'online', bias: 'analytical' },
  { name: 'The Guardian', reputation: 92, type: 'national', bias: 'critical' },
  { name: 'Daily Mail', reputation: 60, type: 'tabloid', bias: 'sensationalist' },
  { name: 'The Sun', reputation: 55, type: 'tabloid', bias: 'sensationalist' },
  { name: 'Local Gazette', reputation: 50, type: 'local', bias: 'favorable' },
  { name: 'Football Weekly', reputation: 70, type: 'magazine', bias: 'neutral' },
];

// Question templates
const QUESTION_TEMPLATES = {
  pre_match: [
    { text: 'How do you assess the opposition for tomorrow\'s match?', type: 'opposition', mood: 'neutral' },
    { text: 'Will you be making any changes to the starting lineup?', type: 'tactics', mood: 'neutral' },
    { text: 'How important is this match for your season objectives?', type: 'pressure', mood: 'serious' },
    { text: 'Any injury concerns ahead of the game?', type: 'injuries', mood: 'neutral' },
    { text: 'What do you expect from your key players tomorrow?', type: 'players', mood: 'neutral' },
    { text: 'The fans are expecting a win - do you feel the pressure?', type: 'pressure', mood: 'provocative' },
  ],
  post_match: [
    { text: 'Congratulations on the result! What did you make of the performance?', type: 'performance', mood: 'positive' },
    { text: 'A disappointing result today. What went wrong?', type: 'performance', mood: 'negative' },
    { text: 'Talk us through your tactical decisions in the second half.', type: 'tactics', mood: 'neutral' },
    { text: 'The fans seemed frustrated with the result. What\'s your message to them?', type: 'fans', mood: 'provocative' },
    { text: 'That player was outstanding today. How important is he to your plans?', type: 'players', mood: 'positive' },
    { text: 'Some questionable refereeing decisions today. Your thoughts?', type: 'referee', mood: 'provocative' },
  ],
  transfer: [
    { text: 'What attracted you to sign this player?', type: 'signing', mood: 'neutral' },
    { text: 'The fee was substantial. Is he worth that investment?', type: 'money', mood: 'provocative' },
    { text: 'How do you see him fitting into your tactical system?', type: 'tactics', mood: 'neutral' },
    { text: 'Will he go straight into the starting eleven?', type: 'team', mood: 'neutral' },
  ],
  crisis: [
    { text: 'Four defeats in a row. Is your job under pressure?', type: 'job', mood: 'aggressive' },
    { text: 'The fans are calling for change. What do you say to them?', type: 'fans', mood: 'aggressive' },
    { text: 'What specifically are you doing to turn things around?', type: 'tactics', mood: 'serious' },
    { text: 'Are the players still behind you?', type: 'dressing_room', mood: 'provocative' },
  ],
};

// Response options and their effects
const RESPONSE_OPTIONS = {
  confident: {
    text: 'We\'re confident and well-prepared. I expect a strong performance.',
    moraleEffect: 5,
    mediaEffect: 0,
    pressureChange: 0,
  },
  cautious: {
    text: 'It will be a tough game. We respect our opponents and need to be at our best.',
    moraleEffect: 0,
    mediaEffect: 5,
    pressureChange: -5,
  },
  defiant: {
    text: 'We\'re going there to win. Nothing else is acceptable.',
    moraleEffect: 10,
    mediaEffect: -5,
    pressureChange: 10,
  },
  humble: {
    text: 'The opposition are a great side. We\'ll need some luck on our side.',
    moraleEffect: -5,
    mediaEffect: 10,
    pressureChange: -10,
  },
  evasive: {
    text: 'I\'d rather not comment on that at this time.',
    moraleEffect: -2,
    mediaEffect: -5,
    pressureChange: 0,
  },
  critical: {
    text: 'The performance was unacceptable. Changes will be made.',
    moraleEffect: -10,
    mediaEffect: 0,
    pressureChange: 5,
  },
  supportive: {
    text: 'The boys gave everything. I can\'t fault their effort.',
    moraleEffect: 10,
    mediaEffect: 5,
    pressureChange: -5,
  },
  analytical: {
    text: 'We need to look at the data and see where we can improve.',
    moraleEffect: 0,
    mediaEffect: 5,
    pressureChange: 0,
  },
};

// Get press conference setup
router.get('/press-conference/setup', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { type = 'pre_match', matchId } = req.query;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get appropriate questions based on type
    const questions = QUESTION_TEMPLATES[type as keyof typeof QUESTION_TEMPLATES] || QUESTION_TEMPLATES.pre_match;
    
    // Shuffle and pick 3-5 questions
    const selectedQuestions = questions
      .sort(() => Math.random() - 0.5)
      .slice(0, 3 + Math.floor(Math.random() * 3));
    
    // Get media outlets attending
    const attendingMedia = MEDIA_OUTLETS
      .sort(() => Math.random() - 0.5)
      .slice(0, 5 + Math.floor(Math.random() * 5));
    
    // Get match context if applicable
    let matchContext = null;
    if (matchId) {
      matchContext = await db.query.matches.findFirst({
        where: eq(matches.id, matchId as string),
      });
    }
    
    res.json({
      conferenceType: type,
      title: PRESS_TYPES[type as keyof typeof PRESS_TYPES],
      questions: selectedQuestions,
      attendingMedia,
      matchContext,
      responseOptions: Object.entries(RESPONSE_OPTIONS).map(([key, value]) => ({
        key,
        ...value,
      })),
    });
  } catch (error) {
    console.error('Get press conference setup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit press conference responses
router.post('/press-conference/submit', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { responses, conferenceType, matchId } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Calculate effects
    let totalMoraleEffect = 0;
    let totalMediaEffect = 0;
    let totalPressureChange = 0;
    
    const processedResponses = responses.map((r: any) => {
      const option = RESPONSE_OPTIONS[r.responseKey as keyof typeof RESPONSE_OPTIONS];
      if (option) {
        totalMoraleEffect += option.moraleEffect;
        totalMediaEffect += option.mediaEffect;
        totalPressureChange += option.pressureChange;
      }
      
      return {
        question: r.question,
        response: option?.text || r.customResponse,
        responseType: r.responseKey,
      };
    });
    
    // Generate media headlines based on responses
    const headlines = generateHeadlines(conferenceType, totalMediaEffect, club.name);
    
    // Create news articles
    for (const headline of headlines) {
      await db.insert(news).values({
        id: uuidv4(),
        saveId,
        clubId: club.id,
        date: new Date(),
        type: 'general',
        title: headline.title,
        content: headline.content,
      });
    }
    
    // Update club media relations
    const currentMediaRelations = club.mediaRelations || 50;
    const newMediaRelations = Math.max(0, Math.min(100, currentMediaRelations + totalMediaEffect));
    
    await db.update(clubs)
      .set({ mediaRelations: newMediaRelations })
      .where(eq(clubs.id, club.id));
    
    // Update player morale if applicable
    if (totalMoraleEffect !== 0) {
      await db.update(players)
        .set({ morale: sql`min(100, max(0, morale + ${totalMoraleEffect}))` })
        .where(eq(players.clubId, club.id));
    }
    
    res.json({
      message: 'Press conference completed',
      effects: {
        moraleChange: totalMoraleEffect,
        mediaRelationsChange: totalMediaEffect,
        pressureChange: totalPressureChange,
        newMediaRelations,
      },
      headlines,
      responses: processedResponses,
    });
  } catch (error) {
    console.error('Submit press conference error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get media reactions to recent events
router.get('/reactions', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { days = 7 } = req.query;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get recent matches
    const recentMatches = await db.query.matches.findMany({
      where: and(
        eq(matches.saveId, saveId),
        sql`date >= datetime('now', '-${days} days')`,
        sql`(home_club_id = ${club.id} OR away_club_id = ${club.id})`
      ),
      orderBy: desc(matches.date),
    });
    
    // Get recent transfers
    const recentTransfers = await db.query.transfers.findMany({
      where: and(
        eq(matches.saveId, saveId),
        sql`date >= datetime('now', '-${days} days')`,
        sql`(from_club_id = ${club.id} OR to_club_id = ${club.id})`
      ),
      orderBy: desc(matches.date),
    });
    
    // Generate reactions
    const reactions = [];
    
    for (const match of recentMatches) {
      const isHome = match.homeClubId === club.id;
      const goalsFor = isHome ? match.homeGoals : match.awayGoals;
      const goalsAgainst = isHome ? match.awayGoals : match.homeGoals;
      const won = goalsFor > goalsAgainst;
      const lost = goalsFor < goalsAgainst;
      
      if (won && goalsFor - goalsAgainst >= 3) {
        reactions.push({
          type: 'match',
          sentiment: 'positive',
          headline: `${club.name} in Rampant Form`,
          summary: `Dominant display against ${isHome ? match.awayClubName : match.homeClubName} sees ${club.name} cruise to victory.`,
          source: MEDIA_OUTLETS[Math.floor(Math.random() * MEDIA_OUTLETS.length)].name,
        });
      } else if (lost) {
        reactions.push({
          type: 'match',
          sentiment: 'negative',
          headline: `${club.name} Slump to Defeat`,
          summary: `Disappointing performance raises questions about the team's direction.`,
          source: MEDIA_OUTLETS[Math.floor(Math.random() * MEDIA_OUTLETS.length)].name,
        });
      }
    }
    
    res.json({
      mediaRelations: club.mediaRelations || 50,
      reactions,
      recentMatches: recentMatches.length,
      recentTransfers: recentTransfers.length,
    });
  } catch (error) {
    console.error('Get media reactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get transfer rumors
router.get('/rumors', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get players who might be transfer targets
    const players = await db.query.players.findMany({
      where: eq(players.saveId, saveId),
      limit: 50,
    });
    
    // Generate rumors for some players
    const rumors = [];
    const numRumors = 3 + Math.floor(Math.random() * 4);
    
    for (let i = 0; i < numRumors; i++) {
      const player = players[Math.floor(Math.random() * players.length)];
      const isIncoming = Math.random() > 0.5;
      
      if (isIncoming) {
        rumors.push({
          id: uuidv4(),
          type: 'incoming',
          playerName: `${player.firstName} ${player.lastName}`,
          position: player.position,
          fromClub: 'Foreign Club', // Would be actual club in real implementation
          rumoredFee: Math.floor(Math.random() * 50000000) + 10000000,
          reliability: Math.floor(Math.random() * 5) + 1, // 1-5 stars
          source: MEDIA_OUTLETS[Math.floor(Math.random() * MEDIA_OUTLETS.length)].name,
          daysAgo: Math.floor(Math.random() * 7),
        });
      } else {
        const ourPlayers = players.filter(p => p.clubId === club.id);
        if (ourPlayers.length > 0) {
          const ourPlayer = ourPlayers[Math.floor(Math.random() * ourPlayers.length)];
          rumors.push({
            id: uuidv4(),
            type: 'outgoing',
            playerName: `${ourPlayer.firstName} ${ourPlayer.lastName}`,
            position: ourPlayer.position,
            toClub: 'Big Spending Club',
            rumoredFee: Math.floor(Math.random() * 80000000) + 20000000,
            reliability: Math.floor(Math.random() * 5) + 1,
            source: MEDIA_OUTLETS[Math.floor(Math.random() * MEDIA_OUTLETS.length)].name,
            daysAgo: Math.floor(Math.random() * 7),
          });
        }
      }
    }
    
    res.json({ rumors });
  } catch (error) {
    console.error('Get rumors error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create custom news article
router.post('/create-article', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    const { title, content, type = 'general' } = req.body;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    const newsId = uuidv4();
    
    await db.insert(news).values({
      id: newsId,
      saveId,
      clubId: club?.id,
      date: new Date(),
      type,
      title,
      content,
    });
    
    res.json({
      message: 'Article published',
      newsId,
    });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get media dashboard data
router.get('/dashboard', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId } = req.params;
    
    const club = await db.query.clubs.findFirst({
      where: eq(clubs.saveId, saveId),
    });
    
    if (!club) {
      res.status(404).json({ error: 'Club not found' });
      return;
    }
    
    // Get recent news
    const recentNews = await db.query.news.findMany({
      where: and(
        eq(news.saveId, saveId),
        sql`date >= datetime('now', '-30 days')`
      ),
      orderBy: desc(news.date),
      limit: 10,
    });
    
    // Get unread news count
    const unreadCount = recentNews.filter(n => !n.isRead).length;
    
    res.json({
      mediaRelations: club.mediaRelations || 50,
      recentNews,
      unreadCount,
      pressConferencesAvailable: {
        pre_match: true,
        post_match: false, // Would check for recent matches
        general: true,
      },
    });
  } catch (error) {
    console.error('Get media dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark news as read
router.post('/news/read/:newsId', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const { saveId, newsId } = req.params;
    
    await db.update(news)
      .set({ isRead: true })
      .where(and(eq(news.id, newsId), eq(news.saveId, saveId)));
    
    res.json({ message: 'Marked as read' });
  } catch (error) {
    console.error('Mark news read error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to generate headlines
function generateHeadlines(conferenceType: string, mediaEffect: number, clubName: string) {
  const headlines = [];
  
  if (mediaEffect > 10) {
    headlines.push({
      title: `${clubName} Boss in Confident Mood`,
      content: 'The manager expressed strong confidence ahead of the upcoming fixtures, backing his squad to deliver results.',
    });
  } else if (mediaEffect < -10) {
    headlines.push({
      title: `${clubName} Manager Under Fire`,
      content: 'Tense exchanges with the media have raised questions about the manager\'s handling of the team.',
    });
  } else {
    headlines.push({
      title: `${clubName} Press Conference: Key Takeaways`,
      content: 'The manager addressed various topics in today\'s media briefing, offering insights into team preparations.',
    });
  }
  
  return headlines;
}

export default router;
