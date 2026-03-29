import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer'; // NEW: Import nodemailer
import crypto from 'crypto'; // NEW: Import crypto for generating tokens

// --- App & DB Initialization ---
const app = express();
const prisma = new PrismaClient();

// This secret is used to sign and verify JWTs.
// In a real app, this should be in your .env file!
const JWT_SECRET = 'YOUR_SUPER_SECRET_KEY_REPLACE_ME';

// --- Nodemailer Setup (for testing) ---
let transporter;

async function setupEmailTransporter() {
  // Create a test account
  let testAccount = await nodemailer.createTestAccount();

  console.log('---');
  console.log('NODEMAILER TEST ACCOUNT:');
  console.log('User:', testAccount.user);
  console.log('Pass:', testAccount.pass);
  console.log('Emails will be logged to this console and viewable at:');
  console.log(nodemailer.getTestMessageUrl(null)); // Log base URL
  console.log('---');

  // Create a transporter object using the test account
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: testAccount.user, // generated ethereal user
      pass: testAccount.pass, // generated ethereal password
    },
  });
}

setupEmailTransporter().catch(console.error);

// --- Middleware ---
app.use(cors()); // Allow requests from your frontend
app.use(express.json()); // Allow app to read JSON from request bodies

// --- Helper Function: Get User from Token ---
// This is middleware to protect routes
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1]; // Bearer <token>
  if (!token) {
    return res.status(401).json({ error: 'Invalid token format' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId; // Add userId to the request object
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// --- API Endpoints ---

/*
 * @route   POST /api/register
 * @desc    Register a new user
 * @access  Public
 */
app.post('/api/register', async (req, res) => {
  const { name, email, password, age, height, weight, activityLevel, goal } = req.body;

  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already in use' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create the new user
    const user = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        age: parseInt(age),
        height: parseInt(height),
        weight: parseFloat(weight),
        activityLevel,
        goal,
      },
    });

    // Create a JWT token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        //... send back other non-sensitive data
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during registration' });
  }
});

/*
 * @route   POST /api/login
 * @desc    Login a user
 * @access  Public
 */
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find the user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Check the password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    // Create a JWT token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

/*
 * @route   POST /api/forgot-password
 * @desc    Send a password reset link (mock)
 * @access  Public
 */
app.post('/api/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      // 1. Generate a 6-digit code
      const resetToken = crypto.randomInt(100000, 999999).toString();
      
      // 2. Set an expiry time (e.g., 10 minutes from now)
      const expires = new Date(Date.now() + 10 * 60 * 1000);

      // 3. Save the token and expiry to the user
      await prisma.user.update({
        where: { email },
        data: {
          passwordResetToken: resetToken,
          passwordResetExpires: expires,
        },
      });

      // 4. Send the email using our test transporter
      let info = await transporter.sendMail({
        from: '"NutriPal AI" <support@nutripal.com>',
        to: email,
        subject: 'Your NutriPal AI Password Reset Code',
        text: `Your password reset code is: ${resetToken}\n\nThis code will expire in 10 minutes.`,
        html: `<p>Your password reset code is:</p>
               <h2 style="font-size: 24px; letter-spacing: 2px;"><b>${resetToken}</b></h2>
               <p>This code will expire in 10 minutes.</p>`,
      });

      console.log('Message sent: %s', info.messageId);
      // Log the preview URL for the test email
      console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));

    } else {
      console.log(`Password reset requested for non-existent email: ${email}`);
    }

    // ALWAYS send a generic success message to prevent "email enumeration"
    res.status(200).json({ message: 'If an account exists for this email, a reset link has been sent.' });

  } catch (error) {
    console.error(error);
    // Still send a generic message on error
    res.status(500).json({ error: 'An error occurred while trying to send the reset code.' });
  }
});

/*
 * @route   POST /api/reset-password
 * @desc    Reset password using the code
 * @access  Public
 */
app.post('/api/reset-password', async (req, res) => {
  const { email, token, newPassword } = req.body;

  try {
    // 1. Find the user by email, token, and expiry
    const user = await prisma.user.findFirst({
      where: {
        email: email,
        passwordResetToken: token,
        passwordResetExpires: {
          gt: new Date(), // Check that the token is not expired
        },
      },
    });

    // 2. If no user, token is invalid or expired
    if (!user) {
      return res.status(400).json({ error: 'Token is invalid or has expired.' });
    }

    // 3. Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // 4. Update the user's password and clear the reset token fields
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    // 5. Send success response
    res.status(200).json({ message: 'Password has been reset successfully.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error resetting password.' });
  }
});


/*
 * @route   GET /api/me
 * @desc    Get all data for the logged-in user
 * @access  Private
 */
app.get('/api/me', authenticate, async (req, res) => {
  try {
    // req.userId is added by the `authenticate` middleware
    const userId = req.userId;

    // Fetch user, their goals, and their meals all at once
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        customGoal: true, // Include the related Goal
        meals: true,      // Include all related Meals
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Don't send the password back!
    const { password, ...userData } = user;
    
    // Here you would also add logic to calculate BMR/TDEE goals
    // if no custom goals are set. For now, we'll just return what we have.
    const goals = user.customGoal || {
      // TODO: Calculate BMR/TDEE goals based on user profile
      calories: 2200,
      protein: 140,
      carbs: 250,
      fat: 70,
    };

    res.status(200).json({
      user: userData,
      goals: goals,
      meals: user.meals,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error fetching user data' });
  }
});

/*
 * @route   POST /api/meals
 * @desc    Add a new meal
 * @access  Private
 */
app.post('/api/meals', authenticate, async (req, res) => {
  const { name, calories, protein, carbs, fat, type, date } = req.body;
  const userId = req.userId;

  try {
    const newMeal = await prisma.meal.create({
      data: {
        name,
        calories,
        protein,
        carbs,
        fat,
        type,
        date: new Date(date), // Make sure date is in ISO format
        userId,
      },
    });
    res.status(201).json(newMeal);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error adding meal' });
  }
});

/*
 * @route   DELETE /api/meals/:id
 * @desc    Delete a meal
 * @access  Private
 */
app.delete('/api/meals/:id', authenticate, async (req, res) => {
  const mealId = parseInt(req.params.id);
  const userId = req.userId;

  try {
    // First, check if the meal exists and belongs to the user
    const meal = await prisma.meal.findUnique({ where: { id: mealId } });
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }
    if (meal.userId !== userId) {
      return res.status(403).json({ error: 'User not authorized to delete this meal' });
    }

    // Delete the meal
    await prisma.meal.delete({ where: { id: mealId } });
    res.status(200).json({ message: 'Meal deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error deleting meal' });
  }
});

/*
 * @route   PUT /api/profile
 * @desc    Update user's profile
 * @access  Private
 */
app.put('/api/profile', authenticate, async (req, res) => {
  const { name, age, height, weight, activityLevel } = req.body;
  const userId = req.userId;

  try {
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        age: parseInt(age),
        height: parseInt(height),
        weight: parseFloat(weight),
        activityLevel,
      },
    });
    const { password, ...userData } = updatedUser;
    res.status(200).json(userData);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error updating profile' });
  }
});

/*
 * @route   PUT /api/goals
 * @desc    Update user's custom goals
 * @access  Private
 */
app.put('/api/goals', authenticate, async (req, res) => {
  const { calories, protein, carbs, fat } = req.body;
  const userId = req.userId;

  try {
    // Use 'upsert' - it will create goals if they don't exist,
    // or update them if they do.
    const updatedGoals = await prisma.goal.upsert({
      where: { userId: userId },
      update: {
        calories: parseInt(calories),
        protein: parseInt(protein),
        carbs: parseInt(carbs),
        fat: parseInt(fat),
      },
      create: {
        userId: userId,
        calories: parseInt(calories),
        protein: parseInt(protein),
        carbs: parseInt(carbs),
        fat: parseInt(fat),
      },
    });
    res.status(200).json(updatedGoals);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error updating goals' });
  }
});


// ---------------------------------------------------------
//         ⭐ ADD GEMINI AI ENDPOINT ⭐
// ---------------------------------------------------------
app.post("/api/gemini", async (req, res) => {
  try {
    // 1. Get chatHistory AND systemPrompt from the frontend
    const { chatHistory, systemPrompt } = req.body;

    const contents = chatHistory.map(msg => ({
      role: msg.role === "bot" ? "model" : "user",
      parts: [{ text: msg.text }]
    }));
    
    // 2. Construct the full payload for Google
    const payload = {
      contents: contents,
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
    };

    const response = await axios.post(
      // Using gemini-2.5-flash as it matches the frontend's original model
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${process.env.GEMINI_API_KEY}`,
      payload // 3. Send the full payload
    );

    res.json(response.data);

  } catch (error) {