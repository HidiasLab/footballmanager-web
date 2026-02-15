# Football Manager Web - Backend

This is the Node.js/Express backend API for Football Manager Web, providing persistent data storage with SQLite database.

## Features

- **User Authentication**: JWT-based auth with register/login
- **Save System**: Multiple save slots per user
- **SQLite Database**: Persistent storage with Drizzle ORM
- **REST API**: Full CRUD operations for game data
- **Game State Sync**: Real-time sync between frontend and backend

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (better-sqlite3)
- **ORM**: Drizzle ORM
- **Auth**: JWT + bcrypt
- **Validation**: Zod

## Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
```env
JWT_SECRET=your-super-secret-key-here
PORT=3001
FRONTEND_URL=http://localhost:5173
```

### 3. Database Setup

The database will be created automatically on first run. To run migrations:

```bash
npm run db:push
```

### 4. Start Server

Development (with hot reload):
```bash
npm run dev
```

Production:
```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Saves
- `GET /api/saves` - List user's saves
- `POST /api/saves` - Create new save
- `GET /api/saves/:id` - Load save data
- `PUT /api/saves/:id` - Update save metadata
- `DELETE /api/saves/:id` - Delete save

### Game Data (per save)
- `GET /api/saves/:id/clubs` - Get all clubs
- `PUT /api/saves/:id/clubs/:clubId` - Update club
- `PUT /api/saves/:id/players/:playerId` - Update player
- `GET /api/saves/:id/matches` - Get matches
- `POST /api/saves/:id/matches` - Create match
- `PUT /api/saves/:id/matches/:matchId` - Update match
- `GET /api/saves/:id/standings` - Get standings
- `PUT /api/saves/:id/standings/:standingId` - Update standing
- `GET /api/saves/:id/transfers` - Get transfers
- `POST /api/saves/:id/transfers` - Create transfer
- `PUT /api/saves/:id/transfers/:transferId` - Update transfer

## Database Schema

### Tables

- **users**: User accounts
- **saves**: Save game metadata
- **clubs**: Club data including finances and tactics
- **players**: Player data with all attributes
- **matches**: Match results and events
- **standings**: League table data
- **transfers**: Transfer offers and history
- **news**: In-game news/events

## Frontend Integration

The frontend uses the `api` client in `src/api/client.ts` to communicate with the backend. All game state is persisted to the server instead of localStorage.

## Development

### Run Full Stack

From project root:
```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd .. && npm run dev
```

Or use the convenience script:
```bash
npm run fullstack
```

## Deployment

### Docker (Optional)

Create a `Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

### Environment for Production

```env
NODE_ENV=production
JWT_SECRET=your-production-secret-key
PORT=3001
FRONTEND_URL=https://your-domain.com
```
