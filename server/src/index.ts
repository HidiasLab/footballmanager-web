import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runMigrations } from './db';
import authRoutes from './routes/auth';
import savesRoutes from './routes/saves';
import gameRoutes from './routes/game';
import calendarRoutes from './routes/calendar';
import trainingRoutes from './routes/training';
import injuryRoutes from './routes/injuries';
import competitionRoutes from './routes/competitions';
import databaseRoutes from './routes/database';
import seasonRoutes from './routes/season';
import contractRoutes from './routes/contracts';
import staffRoutes from './routes/staff';
import scoutingRoutes from './routes/scouting';
import europeanRoutes from './routes/european';
import financeRoutes from './routes/finance';
import mediaRoutes from './routes/media';
import setPieceRoutes from './routes/setpieces';
import visualizationRoutes from './routes/visualization';
import matchSimRoutes from './routes/matchsim';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
}));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/saves', savesRoutes);
app.use('/api/saves/:saveId', gameRoutes);
app.use('/api/saves/:saveId', calendarRoutes);
app.use('/api/saves/:saveId', trainingRoutes);
app.use('/api/saves/:saveId', injuryRoutes);
app.use('/api/saves/:saveId', competitionRoutes);
app.use('/api/database', databaseRoutes);
app.use('/api/saves/:saveId/season', seasonRoutes);
app.use('/api/saves/:saveId/contracts', contractRoutes);
app.use('/api/saves/:saveId/staff', staffRoutes);
app.use('/api/saves/:saveId/scouting', scoutingRoutes);
app.use('/api/saves/:saveId/european', europeanRoutes);
app.use('/api/saves/:saveId/finance', financeRoutes);
app.use('/api/saves/:saveId/media', mediaRoutes);
app.use('/api/saves/:saveId/setpieces', setPieceRoutes);
app.use('/api/saves/:saveId/visualization', visualizationRoutes);
app.use('/api/saves/:saveId/matchsim', matchSimRoutes);

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
async function start() {
  try {
    // Run database migrations
    runMigrations();
    
    app.listen(PORT, () => {
      console.log(`🚀 Football Manager API running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
