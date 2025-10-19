import { Router } from 'express';
import { supabase } from '../supabase';
import { db } from '../db';
import { users } from '@shared/schema';
import { insertUserSchema, loginSchema } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/register', async (req, res, next) => {
  try {
    const validatedData = insertUserSchema.parse(req.body);

    // Sign up with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (authError) {
      return res.status(400).json({ message: authError.message });
    }

    if (!authData.user) {
      return res.status(400).json({ message: 'Failed to create user' });
    }

    // Create user record in our database
    const [user] = await db
      .insert(users)
      .values({
        id: authData.user.id,
        email: validatedData.email,
        name: validatedData.name,
        password: '', // Not needed with Supabase auth
      })
      .returning();

    // Store session
    req.session.userId = user.id;
    req.session.supabaseAccessToken = authData.session?.access_token;

    const { password, ...userWithoutPassword } = user;
    res.status(201).json({ 
      user: userWithoutPassword,
      session: authData.session,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: validatedData.email,
      password: validatedData.password,
    });

    if (authError) {
      return res.status(401).json({ message: authError.message });
    }

    if (!authData.user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Get or create user in our database
    let user = await db.query.users.findFirst({
      where: eq(users.id, authData.user.id),
    });

    if (!user) {
      // Create user if doesn't exist (for existing Supabase auth users)
      const [newUser] = await db
        .insert(users)
        .values({
          id: authData.user.id,
          email: authData.user.email!,
          name: authData.user.email!.split('@')[0],
          password: '',
        })
        .returning();
      user = newUser;
    }

    // Store session
    req.session.userId = user.id;
    req.session.supabaseAccessToken = authData.session?.access_token;

    const { password, ...userWithoutPassword } = user;
    res.json({ 
      user: userWithoutPassword,
      session: authData.session,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    // Sign out from Supabase
    if (req.session.supabaseAccessToken) {
      await supabase.auth.signOut();
    }

    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: 'Logout failed' });
      }
      res.clearCookie('connect.sid');
      res.json({ message: 'Logged out successfully' });
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await db.query.users.findFirst({
      where: eq(users.id, req.session.userId!),
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { password, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    next(error);
  }
});

export default router;
