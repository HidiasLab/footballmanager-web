import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db, users } from '../db';
import { hashPassword, verifyPassword, generateToken, authMiddleware, AuthRequest } from '../auth';
import { eq } from 'drizzle-orm';

const router = Router();

const registerSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

// Register
router.post('/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    
    // Check if user exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.username, data.username),
    });
    
    if (existingUser) {
      res.status(400).json({ error: 'Username already exists' });
      return;
    }
    
    const existingEmail = await db.query.users.findFirst({
      where: eq(users.email, data.email),
    });
    
    if (existingEmail) {
      res.status(400).json({ error: 'Email already exists' });
      return;
    }
    
    // Create user
    const userId = uuidv4();
    await db.insert(users).values({
      id: userId,
      username: data.username,
      email: data.email,
      passwordHash: hashPassword(data.password),
      createdAt: new Date(),
    });
    
    const token = generateToken(userId);
    
    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: userId,
        username: data.username,
        email: data.email,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error('Register error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    
    const user = await db.query.users.findFirst({
      where: eq(users.username, data.username),
    });
    
    if (!user || !verifyPassword(data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
    
    // Update last login
    await db.update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.id, user.id));
    
    const token = generateToken(user.id);
    
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// Get current user
router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, req.userId!),
      columns: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
