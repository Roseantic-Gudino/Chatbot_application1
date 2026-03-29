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
  console.log("View test emails at:", nodemailer.getTestMessageUrl(null));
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
  // ADDED 'gender'
  const { name, email, password, age, height, weight, activityLevel, goal, gender } = req.body;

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
        gender, // <-- ADDED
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
      include: { 
        customGoal: true, 
        meals: {
          orderBy: {
            date: 'desc' // Sort meals, newest first
          }
        } 
      }
    });

    if (!user)
      return res.status(404).json({ error: 'User not found' });

    // Exclude password from the returned user object
    const { password, passwordResetToken, passwordResetExpires, ...safeData } = user;

    // TODO: Calculate default goals if user.customGoal is null
    const goals = user.customGoal || {
      calories: 2200,
      protein: 140,
      carbs: 250,
      fat: 70,
    };
    
    // Return all data in one payload
    res.json({
      user: safeData,
      goals: goals,
      meals: user.meals 
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

// --- NEW: DELETE USER ACCOUNT ---
app.delete('/api/me', authenticate, async (req, res) => {
  const userId = req.userId;

  try {
    // Use a transaction to ensure all data is deleted or none is
    await prisma.$transaction([
      // Delete associated data first
      prisma.meal.deleteMany({ where: { userId: userId } }),
      prisma.goal.deleteMany({ where: { userId: userId } }),
      // Finally, delete the user
      prisma.user.delete({ where: { id: userId } })
    ]);

    res.status(200).json({ message: 'Account deleted successfully' });

  } catch (e) {
    console.error("Failed to delete account:", e);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});


// --- ADD MEAL ---
app.post('/api/meals', authenticate, async (req, res) => {
  const { name, calories, protein, carbs, fat, type, date } = req.body;

  try {
    // The date string (e.g., "2025-11-16") will be saved as UTC midnight
    const meal = await prisma.meal.create({
      data: {
        name,
        calories: parseInt(calories),
        protein: parseInt(protein),
        carbs: parseInt(carbs),
        fat: parseInt(fat),
        type,
        date: new Date(date), // Use the date string directly
        userId: req.userId,
      }
    });

    res.status(201).json(meal);

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to add meal' });
  }
});

// --- NEW: UPDATE MEAL ---
app.put('/api/meals/:id', authenticate, async (req, res) => {
  const mealId = parseInt(req.params.id);
  const userId = req.userId;
  const { name, calories, protein, carbs, fat, type, date } = req.body;

  try {
    // First, verify the meal belongs to the user
    const meal = await prisma.meal.findFirst({
      where: {
        id: mealId,
        userId: userId
      }
    });

    if (!meal) {
      return res.status(404).json({ error: 'Meal not found or you are not authorized' });
    }

    // Update the meal
    const updatedMeal = await prisma.meal.update({
      where: { id: mealId },
      data: {
        name,
        calories: parseInt(calories),
        protein: parseInt(protein),
        carbs: parseInt(carbs),
        fat: parseInt(fat),
        type,
        date: new Date(date), // Use the date string directly
      }
    });

    res.status(200).json(updatedMeal);

  } catch (e) {
    console.error("Failed to update meal:", e);
    res.status(500).json({ error: 'Failed to update meal' });
  }
});


// --- DELETE MEAL ---
app.delete('/api/meals/:id', authenticate, async (req, res) => {
  const mealId = parseInt(req.params.id);

  try {
    const meal = await prisma.meal.findUnique({ where: { id: mealId } });

    if (!meal)
      return res.status(404).json({ error: 'Meal not found' }); // Corrected 44 to 404

    if (meal.userId !== req.userId)
      return res.status(403).json({ error: 'Unauthorized' });

    await prisma.meal.delete({ where: { id: mealId } });

    res.status(204).send(); // Send 204 No Content for successful delete

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete meal' });
  }
});

// --- UPDATE PROFILE ---
app.put('/api/profile', authenticate, async (req, res) => {
  // ADDED 'gender'
  const { name, age, height, weight, activityLevel, gender } = req.body;

  try {
    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: {
        name,
        age: parseInt(age),
        height: parseInt(height),
        weight: parseFloat(weight),
        activityLevel,
        gender, // <-- ADDED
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
      update: { 
        calories: parseInt(calories), 
        protein: parseInt(protein), 
        carbs: parseInt(carbs), 
        fat: parseInt(fat) 
      },
      create: { 
        userId: req.userId, 
        calories: parseInt(calories), 
        protein: parseInt(protein), 
        carbs: parseInt(carbs), 
        fat: parseInt(fat) 
      }
    });

    res.json(goals);

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Goal update failed' });
  }
});


// ---------------------------------------------------------
//         ⭐ ADD GEMINI AI ENDPOINT ⭐
// ---------------------------------------------------------
app.post("/api/gemini", async (req, res) => {
  try {
    // 1. Get chatHistory AND systemPrompt from the frontend
    const { chatHistory, systemPrompt } = req.body;

    // Ensure systemPrompt is correctly formatted
    let systemInstruction = {};
    if (systemPrompt && systemPrompt.parts && systemPrompt.parts.length > 0) {
      systemInstruction = {
        parts: systemPrompt.parts
      };
    } else if (systemPrompt) {
      // Fallback if frontend sends a simple string (which it shouldn't, but good to check)
      systemInstruction = {
        parts: [{ text: systemPrompt }]
      };
    }

    const contents = chatHistory.map(msg => ({
      role: msg.role === "bot" ? "model" : "user",
      parts: [{ text: msg.text }]
    }));
    
    // 2. Construct the full payload for Google
    const payload = {
      contents: contents,
      systemInstruction: systemInstruction,
    };

    // Ensure GEMINI_API_KEY is loaded
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set in .env file");
    }

    const response = await axios.post(
      // Using gemini-2.5-flash as it matches the frontend's original model
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${process.env.GEMINI_API_KEY}`,
      payload // 3. Send the full payload
    );

    res.json(response.data);

  } catch (error) {
    // This is the block that was missing
    console.error("Gemini Error:", error.response?.data || error.message);
    res.status(500).json({
      error: "Failed to get response from AI",
      details: error.response?.data || error.message
    });
  }
});

// --- Start Server ---
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});