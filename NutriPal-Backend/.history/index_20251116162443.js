import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

// --- App & DB Initialization ---
const app = express();
const prisma = new PrismaClient();

// IMPORTANT: Use a strong JWT secret & store in .env
const JWT_SECRET = process.env.JWT_SECRET || 'SUPER_SECRET_KEY';

// --- Nodemailer Setup (Ethereal test email) ---
let transporter;

async function setupEmailTransporter() {
  const testAccount = await nodemailer.createTestAccount();

  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  console.log("Test email account created:", testAccount.user);
}

setupEmailTransporter().catch(console.error);

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- Middleware to authenticate JWT token ---
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader)
    return res.status(401).json({ error: 'No token provided' });

  const token = authHeader.split(' ')[1];
  if (!token)
    return res.status(401).json({ error: 'Invalid token format' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// --- REGISTER ---
app.post('/api/register', async (req, res) => {
  const { name, email, password, age, height, weight, activityLevel, goal } = req.body;

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser)
      return res.status(400).json({ error: 'Email already in use' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        age: parseInt(age),
        height: parseInt(height),
        weight: parseFloat(weight),
        activityLevel,
        goal,
      },
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// --- LOGIN ---
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return res.status(400).json({ error: 'Invalid credentials' });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email }
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Login failed' });
  }
});

// --- FORGOT PASSWORD ---
app.post('/api/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      const resetToken = crypto.randomInt(100000, 999999).toString();
      const expires = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.user.update({
        where: { email },
        data: {
          passwordResetToken: resetToken,
          passwordResetExpires: expires,
        },
      });

      const info = await transporter.sendMail({
        from: '"NutriPal AI" <support@nutripal.com>',
        to: email,
        subject: "Your Password Reset Code",
        html: `<h3>Your password reset code:</h3><h1>${resetToken}</h1>`
      });

      console.log("Password Reset Email:", nodemailer.getTestMessageUrl(info));
    }

    res.json({ message: "If this email exists, a reset code was sent." });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to send reset code' });
  }
});

// --- RESET PASSWORD ---
app.post('/api/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body;

  try {
    const user = await prisma.user.findFirst({
      where: {
        email,
        passwordResetToken: token,
        passwordResetExpires: { gt: new Date() }
      }
    });

    if (!user)
      return res.status(400).json({ error: 'Invalid or expired token' });

    const hashed = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashed,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    res.json({ message: 'Password reset successful' });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Reset failed' });
  }
});

// --- GET USER PROFILE ---
app.get('/api/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { customGoal: true, meals: true }
    });

    if (!user)
      return res.status(404).json({ error: 'User not found' });

    const { password, ...safeData } = user;

    res.json({
      user: safeData,
      goals: user.customGoal || {
        calories: 2200,
        protein: 140,
        carbs: 250,
        fat: 70,
      }
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// --- ADD MEAL ---
app.post('/api/meals', authenticate, async (req, res) => {
  const { name, calories, protein, carbs, fat, type, date } = req.body;

  try {
    const meal = await prisma.meal.create({
      data: {
        name,
        calories,
        protein,
        carbs,
        fat,
        type,
        date: new Date(date),
        userId: req.userId,
      }
    });

    res.status(201).json(meal);

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to add meal' });
  }
});

// --- DELETE MEAL ---
app.delete('/api/meals/:id', authenticate, async (req, res) => {
  const mealId = parseInt(req.params.id);

  try {
    const meal = await prisma.meal.findUnique({ where: { id: mealId } });

    if (!meal)
      return res.status(404).json({ error: 'Meal not found' });

    if (meal.userId !== req.userId)
      return res.status(403).json({ error: 'Unauthorized' });

    await prisma.meal.delete({ where: { id: mealId } });

    res.json({ message: 'Meal deleted' });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete meal' });
  }
});

// --- UPDATE PROFILE ---
app.put('/api/profile', authenticate, async (req, res) => {
  const { name, age, height, weight, activityLevel } = req.body;

  try {
    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: {
        name,
        age: parseInt(age),
        height: parseInt(height),
        weight: parseFloat(weight),
        activityLevel
      }
    });

    const { password, ...safeUser } = updated;

    res.json(safeUser);

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Profile update failed' });
  }
});

// --- UPDATE GOALS ---
app.put('/api/goals', authenticate, async (req, res) => {
  const { calories, protein, carbs, fat } = req.body;

  try {
    const goals = await prisma.goal.upsert({
      where: { userId: req.userId },
      update: { calories, protein, carbs, fat },
      create: { userId: req.userId, calories, protein, carbs, fat }
    });

    res.json(goals);

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Goal update failed' });
  }
});


// ---------------------------------------------------------
//               ⭐ ADD GEMINI AI ENDPOINT ⭐
// ---------------------------------------------------------
app.post("/api/gemini", async (req, res) => {
  try {
    const { chatHistory } = req.body;

    const contents = chatHistory.map(msg => ({
      role: msg.role === "bot" ? "model" : "user",
      parts: [{ text: msg.text }]
    }));

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      { contents }
    );

    res.json(response.data);

  } catch (error) {
    console.error("Gemini Error:", error.response?.data || error.message);
    res.status(500).json({
      error: error.response?.data || error.message
    });
  }
});

// --- Start Server ---
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
