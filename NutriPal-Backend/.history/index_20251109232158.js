import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

// --- App & DB Initialization ---
const app = express();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'YOUR_SUPER_SECRET_KEY_REPLACE_ME';

// --- Gemini Setup ---
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const geminiModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// --- Nodemailer Setup ---
let transporter;
async function setupEmailTransporter() {
  let testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });

  console.log('Nodemailer test account created:', testAccount.user);
}
setupEmailTransporter().catch(console.error);

// --- Middleware ---
app.use(cors());
app.use(express.json());

// --- JWT Auth Middleware ---
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });

  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Invalid token format' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// --- Register ---
app.post('/api/register', async (req, res) => {
  const { name, email, password, age, height, weight, activityLevel, goal } = req.body;
  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(400).json({ error: 'Email already in use' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, age: +age, height: +height, weight: +weight, activityLevel, goal },
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// --- Login ---
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(200).json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// --- Forgot Password ---
app.post('/api/forgot-password', async (req, res) => {
  const { email } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const resetToken = crypto.randomInt(100000, 999999).toString();
      const expires = new Date(Date.now() + 10 * 60 * 1000);
      await prisma.user.update({ where: { email }, data: { passwordResetToken: resetToken, passwordResetExpires: expires } });

      let info = await transporter.sendMail({
        from: '"NutriPal AI" <support@nutripal.com>',
        to: email,
        subject: 'Password Reset Code',
        html: `<h2>${resetToken}</h2><p>Expires in 10 minutes.</p>`,
      });
      console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    }
    res.status(200).json({ message: 'If the account exists, reset link sent.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error sending reset code' });
  }
});

// --- Reset Password ---
app.post('/api/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body;
  try {
    const user = await prisma.user.findFirst({
      where: { email, passwordResetToken: token, passwordResetExpires: { gt: new Date() } },
    });
    if (!user) return res.status(400).json({ error: 'Invalid or expired token' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashed, passwordResetToken: null, passwordResetExpires: null },
    });

    res.status(200).json({ message: 'Password reset successful' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error resetting password' });
  }
});

// --- Get User Data ---
app.get('/api/me', authenticate, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { customGoal: true, meals: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { password, ...userData } = user;
    res.status(200).json({ user: userData });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error fetching user data' });
  }
});

// --- Add Meal ---
app.post('/api/meals', authenticate, async (req, res) => {
  const { name, calories, protein, carbs, fat, type, date } = req.body;
  try {
    const newMeal = await prisma.meal.create({
      data: { name, calories, protein, carbs, fat, type, date: new Date(date), userId: req.userId },
    });
    res.status(201).json(newMeal);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error adding meal' });
  }
});

// --- Delete Meal ---
app.delete('/api/meals/:id', authenticate, async (req, res) => {
  try {
    const meal = await prisma.meal.findUnique({ where: { id: +req.params.id } });
    if (!meal) return res.status(404).json({ error: 'Meal not found' });
    if (meal.userId !== req.userId) return res.status(403).json({ error: 'Unauthorized' });

    await prisma.meal.delete({ where: { id: +req.params.id } });
    res.status(200).json({ message: 'Meal deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error deleting meal' });
  }
});

// --- Update Profile ---
app.put('/api/profile', authenticate, async (req, res) => {
  const { name, age, height, weight, activityLevel } = req.body;
  try {
    const updatedUser = await prisma.user.update({
      where: { id: req.userId },
      data: { name, age: +age, height: +height, weight: +weight, activityLevel },
    });
    const { password, ...userData } = updatedUser;
    res.status(200).json(userData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error updating profile' });
  }
});

// --- Update Goals ---
app.put('/api/goals', authenticate, async (req, res) => {
  const { calories, protein, carbs, fat } = req.body;
  try {
    const updatedGoals = await prisma.goal.upsert({
      where: { userId: req.userId },
      update: { calories: +calories, protein: +protein, carbs: +carbs, fat: +fat },
      create: { userId: req.userId, calories: +calories, protein: +protein, carbs: +carbs, fat: +fat },
    });
    res.status(200).json(updatedGoals);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error updating goals' });
  }
});


// --- 💬 Gemini Chat Endpoint ---
app.post('/api/chat', authenticate, async (req, res) => {
  const { message } = req.body;
  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message cannot be empty' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    const prompt = `
You are NutriPal AI — an intelligent nutrition assistant.
User details:
- Name: ${user.name}
- Age: ${user.age}
- Height: ${user.height}
- Weight: ${user.weight}
- Goal: ${user.goal}
- Activity level: ${user.activityLevel}

User message: "${message}"

Respond with a friendly, informative answer focused on nutrition, fitness, and health guidance.
    `;

    const result = await geminiModel.generateContent(prompt);
    const reply = result.response.text();
    res.status(200).json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error generating Gemini response' });
  }
});

// --- Start Server ---
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
