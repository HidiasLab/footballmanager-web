# ⚽ Football Manager Web Game

A comprehensive football management simulation game built with React, TypeScript, and Node.js.

## 🎮 Features

### Core Gameplay
- ✅ Match Engine with 90-minute simulation
- ✅ Tactics System (8 formations, 7 mentalities, 16 instructions)
- ✅ Squad Management with 200+ players
- ✅ Transfer Market with AI offers
- ✅ League Standings & Cup Competitions
- ✅ Player Development & Training
- ✅ Injury System
- ✅ Post-match Player Ratings

### Management Systems
- ✅ Multi-Season Progression
- ✅ Youth Intake & Academy
- ✅ Contract Negotiations
- ✅ Staff Management
- ✅ Scouting System
- ✅ Financial System (Sponsors, Tickets, Wages)
- ✅ Media/Press System
- ✅ Set Piece Designer

### Competitions
- ✅ Domestic League
- ✅ Cup Competitions (Knockout)
- ✅ European Competitions (UCL, UEL, UECL)

### Visual
- ✅ 2D Match View with Animated Playback
- ✅ Interactive Pitch Visualization
- ✅ Ball Physics & Player Movement

## 🚀 Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Styled Components, Zustand
- **Backend:** Node.js, Express, TypeScript, Drizzle ORM
- **Database:** SQLite
- **Authentication:** JWT

## 📊 Project Stats

- **Total Files:** 52
- **Code Lines:** ~19,000
- **Completion:** 92%

## 🛠️ Installation

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server && npm install
```

## 🏃 Running Locally

```bash
# Start backend (port 3001)
cd server && npm run dev

# Start frontend (port 3000)
npm run dev
```

Then open http://localhost:3000

## 🔑 Test Credentials

- **Username:** testuser
- **Password:** test123

## 📁 Project Structure

```
├── src/                    # Frontend source
│   ├── components/         # React components
│   ├── store/             # State management
│   ├── types/             # TypeScript types
│   └── api/               # API client
├── server/                # Backend source
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── db/            # Database schema
│   │   └── auth.ts        # Authentication
│   └── drizzle/           # Migrations
└── README.md
```

## 🎯 Roadmap

### Completed (92%)
- Core match engine
- All management systems
- Financial system
- Media/press
- European competitions
- 2D match view

### Remaining (8%)
- UI polish for some features
- International football
- Player face generation

## 📝 License

MIT

## 🤝 Contributing

This is a personal project built for learning and fun!

---

Built with ❤️ by Eranio
