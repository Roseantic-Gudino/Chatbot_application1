import React, { useState, useEffect, createContext, useContext, useMemo, useRef } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Home, BarChart2, MessageSquare, Utensils, User, LogOut, Settings, Bell, Mic, Volume2, Send, Droplet, Zap, Fish, Leaf, Drumstick, Brain, Sun, Moon, Calendar, Download, Target, Plus, Trash2, X, ChevronDown, CheckCircle } from 'lucide-react';

// --- Global Context for State Management ---
// This simulates your backend database and user state.
const AppContext = createContext();

// --- Mock Initial Data ---
const initialUser = {
  name: 'Alex Johnson',
  email: 'alex@example.com',
  age: 28,
  height: 175, // in cm
  weight: 70, // in kg
  activityLevel: 'moderate', // 'sedentary', 'light', 'moderate', 'active', 'very_active'
  goal: 'maintain', // 'lose', 'maintain', 'gain'
};

const initialGoals = {
  calories: 2200,
  protein: 140,
  carbs: 250,
  fat: 70,
};

const initialMeals = [
  { id: 1, date: new Date().toISOString().split('T')[0], name: 'Oatmeal with Berries', calories: 350, protein: 10, carbs: 60, fat: 8, type: 'breakfast' },
  { id: 2, date: new Date().toISOString().split('T')[0], name: 'Grilled Chicken Salad', calories: 450, protein: 40, carbs: 20, fat: 25, type: 'lunch' },
  { id: 3, date: new Date().toISOString().split('T')[0], name: 'Apple', calories: 95, protein: 1, carbs: 25, fat: 0, type: 'snack' },
  { id: 4, date: new Date(Date.now() - 86400000).toISOString().split('T')[0], name: 'Salmon with Quinoa', calories: 550, protein: 45, carbs: 40, fat: 25, type: 'dinner' },
  { id: 5, date: new Date(Date.now() - 86400000).toISOString().split('T')[0], name: 'Greek Yogurt', calories: 150, protein: 15, carbs: 10, fat: 5, type: 'snack' },
];

// --- Main App Component ---
export default function App() {
  const [auth, setAuth] = useState({ isLoggedIn: false });
  const [user, setUser] = useState(initialUser);
  const [goals, setGoals] = useState(initialGoals);
  const [meals, setMeals] = useState(initialMeals);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [theme, setTheme] = useState('light');
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // --- Utility Functions (Simulating Backend Logic) ---
  
  const getTodayString = () => new Date().toISOString().split('T')[0];

  const todayTotals = useMemo(() => {
    const today = getTodayString();
    return meals
      .filter(meal => meal.date === today)
      .reduce((acc, meal) => {
        acc.calories += meal.calories;
        acc.protein += meal.protein;
        acc.carbs += meal.carbs;
        acc.fat += meal.fat;
        return acc;
      }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [meals]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  // --- API-like Functions ---
  
  const handleLogin = (email, password) => {
    // {* TODO: Implement JWT auth call to backend *}
    // Simulating a successful login
    console.log('Logging in with:', email, password);
    setAuth({ isLoggedIn: true });
    setUser(initialUser);
    setGoals(initialGoals);
    setMeals(initialMeals);
    setCurrentPage('dashboard');
    showNotification('Welcome back, Alex!');
  };

  const handleRegister = (regData) => {
    // {* TODO: Implement registration call to backend *}
    // The backend would calculate BMR/TDEE and save the user.
    console.log('Registering with:', regData);
    setAuth({ isLoggedIn: true });
    setUser({
      name: regData.name,
      email: regData.email,
      age: regData.age,
      height: regData.height,
      weight: regData.weight,
      activityLevel: regData.activityLevel,
      goal: regData.goal,
    });
    // {* TODO: Fetch calculated goals from backend *}
    setGoals({ calories: 2300, protein: 150, carbs: 260, fat: 75 });
    setMeals([]);
    setCurrentPage('dashboard');
    showNotification('Account created successfully!');
  };

  const handleLogout = () => {
    setAuth({ isLoggedIn: false });
    setUser(null);
    showNotification('Logged out successfully.', 'info');
  };

  const addMeal = (meal) => {
    // {* TODO: Implement POST /api/meals call *}
    const newMeal = { ...meal, id: Date.now(), date: getTodayString() };
    setMeals(prevMeals => [...prevMeals, newMeal]);
    showNotification('Meal added!');
  };

  const deleteMeal = (id) => {
    // {* TODO: Implement DELETE /api/meals/:id call *}
    setMeals(prevMeals => prevMeals.filter(meal => meal.id !== id));
    showNotification('Meal removed.', 'info');
  };

  const updateProfile = (updatedUser) => {
    // {* TODO: Implement PUT /api/profile call *}
    // Backend would recalculate goals if weight/activity/goal changes
    setUser(updatedUser);
    showNotification('Profile updated!');
  };

  const updateGoals = (updatedGoals) => {
    // {* TODO: Implement PUT /api/goals call *}
    setGoals(updatedGoals);
    showNotification('Goals updated!');
  };

  const contextValue = {
    auth,
    user,
    goals,
    meals,
    todayTotals,
    theme,
    currentPage,
    handleLogin,
    handleRegister,
    handleLogout,
    addMeal,
    deleteMeal,
    updateProfile,
    updateGoals,
    setCurrentPage,
    setTheme,
    showNotification,
  };

  return (
    <AppContext.Provider value={contextValue}>
      <div className={`min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900 text-white'} font-inter`}>
        {notification && <NotificationBanner message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
        
        {!auth.isLoggedIn ? (
          <LoginRegister />
        ) : (
          <div className="flex flex-col lg:flex-row">
            <Navbar />
            <main className="flex-1 p-4 sm:p-6 lg:p-8 lg:ml-64 xl:ml-72">
              {currentPage === 'dashboard' && <Dashboard />}
              {currentPage === 'tracker' && <MealTracker />}
              {currentPage === 'chatbot' && <Chatbot />}
              {currentPage === 'profile' && <ProfileSettings />}
            </main>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}

// --- 1. Navbar Component ---
function Navbar() {
  const { user, goals, todayTotals, handleLogout, currentPage, setCurrentPage } = useContext(AppContext);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState(false);

  const calorieProgress = (todayTotals.calories / goals.calories) * 100;
  const userInitials = user.name.split(' ').map(n => n[0]).join('');

  const navItems = [
    { name: 'Dashboard', icon: Home, page: 'dashboard' },
    { name: 'Meal Tracker', icon: Utensils, page: 'tracker' },
    { name: 'AI Coach', icon: MessageSquare, page: 'chatbot' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full bg-white dark:bg-gray-800 border-t dark:border-gray-700 lg:border-t-0 lg:border-r lg:w-64 xl:w-72 lg:h-screen z-20">
      <div className="flex flex-col h-full">
        {/* Logo / Header (Mobile Hidden) */}
        <div className="hidden lg:flex items-center h-16 px-6 border-b dark:border-gray-700">
          <Brain className="text-blue-500 w-8 h-8 mr-2" />
          <span className="text-xl font-bold text-gray-900 dark:text-white">NutriPal AI</span>
        </div>

        {/* Mobile Nav */}
        <div className="flex lg:hidden justify-around items-center h-16">
          {navItems.map(item => (
            <button
              key={item.page}
              onClick={() => setCurrentPage(item.page)}
              className={`flex flex-col items-center justify-center p-2 rounded-lg ${currentPage === item.page ? 'text-blue-500' : 'text-gray-500 dark:text-gray-400 hover:text-blue-500 dark:hover:text-blue-400'}`}
            >
              <item.icon className="w-6 h-6" />
              <span className="text-xs font-medium">{item.name}</span>
            </button>
          ))}
          <button
            onClick={() => setCurrentPage('profile')}
            className={`flex flex-col items-center justify-center p-2 rounded-lg ${currentPage === 'profile' ? 'text-blue-500' : 'text-gray-500 dark:text-gray-400 hover:text-blue-500 dark:hover:text-blue-400'}`}
          >
             <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs font-bold">
              {userInitials}
            </div>
            <span className="text-xs font-medium">Profile</span>
          </button>
        </div>

        {/* Desktop Nav */}
        <div className="hidden lg:flex flex-col flex-1 p-4">
          <span className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Menu</span>
          {navItems.map(item => (
            <button
              key={item.page}
              onClick={() => setCurrentPage(item.page)}
              className={`flex items-center px-3 py-3 rounded-lg text-sm font-medium ${currentPage === item.page ? 'bg-blue-100 text-blue-600 dark:bg-gray-700 dark:text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
            >
              <item.icon className="w-5 h-5 mr-3" />
              {item.name}
            </button>
          ))}
          
          <div className="mt-auto p-4 bg-blue-50 dark:bg-gray-700 rounded-lg">
            <div className="flex justify-between items-center mb-1">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Today's Calories</span>
              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{Math.round(todayTotals.calories)}</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mb-2">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{ width: `${Math.min(calorieProgress, 100)}%` }}
              ></div>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">{Math.round(todayTotals.calories)} / {goals.calories} kcal</span>
          </div>
        </div>
      </div>

      {/* Desktop Header (replaces mobile nav at top) */}
      <div className="fixed top-0 left-0 lg:left-64 xl:left-72 right-0 h-16 bg-white dark:bg-gray-800 border-b dark:border-gray-700 z-10 hidden lg:flex items-center justify-between px-8">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white capitalize">{currentPage}</h1>
        <div className="flex items-center gap-4">
          {/* Notification Bell */}
          <div className="relative">
            <button onClick={() => setNotifyOpen(!notifyOpen)} className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white">
              <Bell className="w-6 h-6" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            {notifyOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-700 rounded-lg shadow-xl border dark:border-gray-600 overflow-hidden">
                <div className="p-3 font-semibold border-b dark:border-gray-600">Notifications</div>
                <div className="p-4 text-sm text-gray-600 dark:text-gray-300">
                  <p className="flex items-center"><CheckCircle className="w-4 h-4 text-green-500 mr-2"/> Goal reached for yesterday!</p>
                  <p className="mt-2 flex items-center"><Calendar className="w-4 h-4 text-blue-500 mr-2"/> Meal reminder: Lunch time.</p>
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold">
                {userInitials}
              </div>
              <span className="hidden md:inline text-sm font-medium text-gray-700 dark:text-gray-200">{user.name}</span>
              <ChevronDown className="w-4 h-4 text-gray-500" />
            </button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-lg shadow-xl border dark:border-gray-600 overflow-hidden">
                <button
                  onClick={() => { setCurrentPage('profile'); setProfileOpen(false); }}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  <User className="w-4 h-4" /> Profile
                </button>
                <button
                  onClick={() => { setCurrentPage('profile'); setProfileOpen(false); }}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600"
                >
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-gray-100 dark:hover:bg-gray-600 border-t dark:border-gray-600"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

// --- 2. Chatbot Component ---
function Chatbot() {
  const { user, goals, todayTotals, addMeal, showNotification } = useContext(AppContext);
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hi Alex! I'm NutriPal, your AI nutrition coach. How can I help you today? You can ask me to log meals, give you suggestions, or create a plan." }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const chatEndRef = useRef(null);

  // Web Speech API references
  const recognitionRef = useRef(null);
  
  // System prompt for the Gemini API
  const systemPrompt = `You are 'NutriPal', a friendly, expert nutrition chatbot.
You are talking to ${user.name}, who is ${user.age} years old, ${user.height}cm tall, and weighs ${user.weight}kg.
Their goal is to ${user.goal} weight.
Their daily targets are: ${goals.calories} kcal, ${goals.protein}g protein, ${goals.carbs}g carbs, and ${goals.fat}g fat.
Today, they have consumed: ${todayTotals.calories} kcal, ${todayTotals.protein}g protein, ${todayTotals.carbs}g carbs, and ${todayTotals.fat}g fat.

Your tasks:
1.  **Be Conversational & Encouraging:** Use their name. Keep replies concise.
2.  **Analyze User Goals:** If they ask for a plan (e.g., "lose 5kg in 2 months"), create a high-level, sample plan.
3.  **Give Meal Suggestions:** Base suggestions on their remaining calories and macros.
4.  **Log Meals:** If a user says "Log 2 eggs and a banana for breakfast", you MUST respond with a JSON object in this *exact* format:
    {"action": "log_meal", "meal": {"name": "2 eggs and a banana", "calories": 230, "protein": 13, "carbs": 28, "fat": 10, "type": "breakfast"}}
    (Estimate macros if not provided). For any other request, just respond with natural text.
5.  **Answer Questions:** Provide nutritional tips and answer questions based on science.
6.  **Contextual Memory:** Remember the last few messages (they will be provided in the chat history).
7.  **DO NOT:** Give medical advice. Defer to a doctor.`;

  // Scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // --- Gemini API Call Function ---
  const callGeminiAPI = async (chatHistory) => {
    setIsLoading(true);
    
    const apiKey = ""; // API key is handled by the environment
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

    // Map chat history to Gemini's format
    const contents = chatHistory.map(msg => ({
      role: msg.role === 'bot' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    }));

    const payload = {
      contents: contents,
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
    };
    
    // API Call with Exponential Backoff
    let response;
    let delay = 1000;
    for (let i = 0; i < 5; i++) {
      try {
        response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (response.ok) {
          break; // Success
        } else if (response.status === 429 || response.status >= 500) {
          // Retry on rate limiting or server errors
          console.warn(`API call failed with status ${response.status}. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2;
        } else {
          // Don't retry on other client errors (e.g., 400)
          throw new Error(`API call failed with status ${response.status}`);
        }
      } catch (error) {
        if (i === 4) { // Last attempt failed
          console.error('Error fetching from Gemini API:', error);
          setIsLoading(false);
          setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
          return;
        }
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2;
      }
    }

    if (!response || !response.ok) {
       console.error('API call failed after retries.');
       setIsLoading(false);
       setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I'm having trouble connecting right now. Please try again later." }]);
       return;
    }

    const result = await response.json();
    let botResponse = "Sorry, I couldn't generate a response.";
    
    try {
      botResponse = result.candidates[0].content.parts[0].text;
    } catch (e) {
      console.error('Error parsing Gemini response:', e, result);
    }
    
    // --- Check for JSON action ---
    try {
      const jsonResponse = JSON.parse(botResponse);
      if (jsonResponse.action === 'log_meal' && jsonResponse.meal) {
        addMeal(jsonResponse.meal);
        const confirmation = `Got it! I've logged "${jsonResponse.meal.name}" (${jsonResponse.meal.calories} kcal) for you. Anything else?`;
        setMessages(prev => [...prev, { role: 'bot', text: confirmation }]);
      } else {
        setMessages(prev => [...prev, { role: 'bot', text: botResponse }]);
      }
    } catch (e) {
      // Not a JSON response, so just add the text
      setMessages(prev => [...prev, { role: 'bot', text: botResponse }]);
    }

    setIsLoading(false);
  };
  
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    const newUserMessage = { role: 'user', text: userInput };
    const newChatHistory = [...messages, newUserMessage];
    
    setMessages(newChatHistory);
    setUserInput('');
    callGeminiAPI(newChatHistory.slice(-10)); // Send last 10 messages for context
  };

  // --- Web Speech API Functions ---
  const handleToggleListen = () => {
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        showNotification('Voice recognition is not supported in your browser.', 'error');
        return;
      }
      
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
      
      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setUserInput(transcript);
        
        // Automatically send the message
        const newUserMessage = { role: 'user', text: transcript };
        const newChatHistory = [...messages, newUserMessage];
        setMessages(newChatHistory);
        setUserInput('');
        callGeminiAPI(newChatHistory.slice(-10));
      };
      
      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };
      
      recognitionRef.current.start();
    }
  };

  const handleSpeak = (text) => {
    if (!window.speechSynthesis) {
      showNotification('Text-to-speech is not supported in your browser.', 'error');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };
  
  const handleSmartReply = (text) => {
    const newUserMessage = { role: 'user', text: text };
    const newChatHistory = [...messages, newUserMessage];
    
    setMessages(newChatHistory);
    callGeminiAPI(newChatHistory.slice(-10));
  };
  
  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)]">
      <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white lg:hidden">AI Coach</h2>
      <div className="flex-1 overflow-y-auto p-4 bg-white dark:bg-gray-800 rounded-lg shadow-inner space-y-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl ${msg.role === 'user' ? 'bg-blue-500 text-white rounded-br-lg' : 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-lg'}`}>
              <p>{msg.text}</p>
              {msg.role === 'bot' && (
                <button onClick={() => handleSpeak(msg.text)} className="mt-2 text-blue-500 dark:text-blue-400 opacity-70 hover:opacity-100">
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="p-3 rounded-2xl bg-gray-200 dark:bg-gray-700 rounded-bl-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce-fast"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce-medium"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce-slow"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="mt-4">
        <div className="flex gap-2 mb-2">
          <button onClick={() => handleSmartReply("What's my status for today?")} className="text-xs px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">Today's Status</button>
          <button onClick={() => handleSmartReply("Suggest a healthy snack.")} className="text-xs px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">Suggest Snack</button>
          <button onClick={() => handleSmartReply("What should I have for dinner?")} className="text-xs px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">Dinner Idea</button>
        </div>
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleListen}
            className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
          >
            <Mic className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Type your message or use mic..."
            className="flex-1 px-4 py-2 border rounded-full bg-white dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-blue-500 text-white hover:bg-blue-600 disabled:bg-gray-400"
            disabled={isLoading || !userInput.trim()}
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}

// --- 3. Dashboard Component ---
function Dashboard() {
  const { user, goals, meals, todayTotals } = useContext(AppContext);
  
  // Calculate BMR & TDEE (simplified Harris-Benedict)
  const calculateBMR = () => {
    // {* TODO: This logic should live on your backend *}
    const base = (10 * user.weight) + (6.25 * user.height) - (5 * user.age);
    const bmr = base + (user.gender === 'male' ? 5 : -161);
    return Math.round(bmr);
  };
  
  const getActivityMultiplier = () => {
    const levels = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
    return levels[user.activityLevel] || 1.55;
  };
  
  const bmr = calculateBMR();
  const tdee = Math.round(bmr * getActivityMultiplier());

  // Prepare chart data
  const macroData = [
    { name: 'Protein', value: todayTotals.protein, fill: '#3b82f6' },
    { name: 'Carbs', value: todayTotals.carbs, fill: '#10b981' },
    { name: 'Fat', value: todayTotals.fat, fill: '#f59e0b' },
  ];
  
  const macroGoalData = [
    { name: 'Protein', value: goals.protein, fill: '#3b82f6' },
    { name: 'Carbs', value: goals.carbs, fill: '#10b981' },
    { name: 'Fat', value: goals.fat, fill: '#f59e0b' },
  ];

  // Get last 7 days of data
  const weeklyData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
      const dayMeals = meals.filter(m => m.date === date);
      const totalCals = dayMeals.reduce((acc, m) => acc + m.calories, 0);
      data.push({
        name: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        calories: totalCals,
        goal: goals.calories,
      });
    }
    return data;
  }, [meals, goals.calories]);

  // Streak counter (dummy)
  // {* TODO: Calculate this on the backend *}
  const streak = 7;

  const healthTip = "Your fat intake was a bit high yesterday. Try incorporating more leafy greens or lean protein sources today!";

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white lg:hidden">Dashboard</h2>
      
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Calories Left"
          value={Math.round(goals.calories - todayTotals.calories)}
          goal={goals.calories}
          icon={Target} 
          color="blue"
        />
        <StatCard 
          title="Protein"
          value={Math.round(todayTotals.protein)}
          goal={goals.protein}
          unit="g"
          icon={Drumstick}
          color="green"
        />
        <StatCard 
          title="Carbs"
          value={Math.round(todayTotals.carbs)}
          goal={goals.carbs}
          unit="g"
          icon={Fish} // Using as 'fuel' icon
          color="yellow"
        />
        <StatCard 
          title="Fat"
          value={Math.round(todayTotals.fat)}
          goal={goals.fat}
          unit="g"
          icon={Droplet}
          color="red"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Chart */}
        <div className="lg:col-span-2 p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Weekly Calorie Trend</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="calories" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="goal" fill="#e5e7eb" dark="#4b5563" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Macro Pie Chart */}
        <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Today's Macros</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={macroData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                >
                  {macroData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Insights & Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <InsightCard
          title="Health Tip"
          icon={Leaf}
          color="green"
        >
          <p className="text-sm text-gray-600 dark:text-gray-300">{healthTip}</p>
          <p className="text-sm font-medium text-green-600 dark:text-green-400 mt-2">Try a salad for lunch!</p>
          {/* {* TODO: Implement predictive analytics & anomaly detection *} */}
        </InsightCard>
        
        <InsightCard
          title="Streak"
          icon={Zap}
          color="yellow"
        >
          <div className="flex items-center gap-3">
            <h3 className="text-5xl font-bold text-gray-900 dark:text-white">{streak}</h3>
            <p className="text-lg font-medium text-gray-600 dark:text-gray-300">days of<br/>consistent tracking!</p>
          </div>
          <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-2">Keep up the great work!</p>
        </InsightCard>

        <InsightCard
          title="My Stats"
          icon={BarChart2}
          color="blue"
        >
          <div className="text-sm space-y-2">
            <p className="flex justify-between"><strong>BMR:</strong> <span>{bmr} kcal</span></p>
            <p className="flex justify-between"><strong>TDEE (Goal):</strong> <span>{tdee} kcal</span></p>
            <p className="flex justify-between"><strong>Current Goal:</strong> <span className="capitalize">{user.goal}</span></p>
          </div>
           <button className="mt-4 w-full flex items-center justify-center gap-2 text-sm px-3 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
             <Download className="w-4 h-4" /> Download PDF Report
             {/* {* TODO: Implement PDF generation (e.g., jsPDF) *} */}
           </button>
        </InsightCard>
      </div>
    </div>
  );
}

// --- 4. MealTracker Component ---
function MealTracker() {
  const { meals, addMeal, deleteMeal, todayTotals, goals } = useContext(AppContext);
  const [form, setForm] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '', type: 'snack' });
  const [showForm, setShowForm] = useState(false);
  
  const today = new Date().toISOString().split('T')[0];
  const todayMeals = meals.filter(meal => meal.date === today);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    const newMeal = {
      name: form.name,
      calories: parseInt(form.calories) || 0,
      protein: parseInt(form.protein) || 0,
      carbs: parseInt(form.carbs) || 0,
      fat: parseInt(form.fat) || 0,
      type: form.type,
    };
    addMeal(newMeal);
    setForm({ name: '', calories: '', protein: '', carbs: '', fat: '', type: 'snack' });
    setShowForm(false);
  };
  
  const getMealsByType = (type) => {
    return todayMeals.filter(meal => meal.type === type);
  }
  
  const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white lg:hidden">Meal Tracker</h2>
      
      {/* Today's Summary Card */}
      <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">Today's Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
          <MacroSummary value={todayTotals.calories} goal={goals.calories} label="Calories" color="text-blue-500" />
          <MacroSummary value={todayTotals.protein} goal={goals.protein} label="Protein (g)" color="text-green-500" />
          <MacroSummary value={todayTotals.carbs} goal={goals.carbs} label="Carbs (g)" color="text-yellow-500" />
          <MacroSummary value={todayTotals.fat} goal={goals.fat} label="Fat (g)" color="text-red-500" />
        </div>
      </div>
      
      {/* Add Meal Button / Form */}
      {showForm ? (
        <form onSubmit={handleSubmit} className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Add New Meal</h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {/* {* TODO: Implement searchable food dropdown (autocomplete) *} */}
          {/* {* This would query your PostgreSQL nutritional dataset *} */}
          <input type="text" name="name" value={form.name} onChange={handleChange} placeholder="Food Name (e.g., '2 Eggs')" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" required />
          
          <div className="grid grid-cols-2 gap-4">
            <input type="number" name="calories" value={form.calories} onChange={handleChange} placeholder="Calories" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" required />
             <select name="type" value={form.type} onChange={handleChange} className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input type="number" name="protein" value={form.protein} onChange={handleChange} placeholder="Protein (g)" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
            <input type="number" name="carbs" value={form.carbs} onChange={handleChange} placeholder="Carbs (g)" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
            <input type="number" name="fat" value={form.fat} onChange={handleChange} placeholder="Fat (g)" className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          </div>
          
          {/* {* TODO: Implement image-based meal recognition *} */}
          {/* <button type="button" className="text-sm text-blue-500 flex items-center gap-2"><Camera className="w-4 h-4" /> Add with Photo</button> */}
          
          <button type="submit" className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">Add Meal</button>
        </form>
      ) : (
        <button onClick={() => setShowForm(true)} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 shadow">
          <Plus className="w-5 h-5" /> Add Meal
        </button>
      )}

      {/* Meal List */}
      <div className="space-y-4">
        {mealTypes.map(type => {
          const mealsOfType = getMealsByType(type);
          if (mealsOfType.length === 0) return null;
          return (
            <div key={type}>
              <h3 className="text-lg font-semibold capitalize mb-2 text-gray-900 dark:text-white">{type}</h3>
              <div className="space-y-2">
                {mealsOfType.map(meal => (
                  <MealCard key={meal.id} meal={meal} onDelete={() => deleteMeal(meal.id)} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- 5. LoginRegister Component ---
function LoginRegister() {
  const { handleLogin, handleRegister } = useContext(AppContext);
  const [isRegisterView, setIsRegisterView] = useState(false);
  const [form, setForm] = useState({
    email: '', password: '', name: '', age: '', height: '', weight: '',
    activityLevel: 'moderate', goal: 'maintain'
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  
  const handleSubmit = (e) => {
    e.preventDefault();
    // {* TODO: Add form validation *}
    if (isRegisterView) {
      handleRegister(form);
    } else {
      handleLogin(form.email, form.password);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
        <div className="flex justify-center">
          <Brain className="w-12 h-12 text-blue-500" />
        </div>
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white">
          {isRegisterView ? 'Create your Account' : 'Welcome to NutriPal AI'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegisterView && (
            <input type="text" name="name" onChange={handleChange} placeholder="Full Name" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          )}
          <input type="email" name="email" onChange={handleChange} placeholder="Email Address" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          <input type="password" name="password" onChange={handleChange} placeholder="Password" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
          
          {isRegisterView && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" name="age" onChange={handleChange} placeholder="Age" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
                <input type="number" name="height" onChange={handleChange} placeholder="Height (cm)" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
                <input type="number" name="weight" onChange={handleChange} placeholder="Weight (kg)" required className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <select name="activityLevel" onChange={handleChange} value={form.activityLevel} className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                <option value="sedentary">Sedentary</option>
                <option value="light">Light Activity</option>
                <option value="moderate">Moderate Activity</option>
                <option value="active">Active</option>
                <option value="very_active">Very Active</option>
              </select>
              <select name="goal" onChange={handleChange} value={form.goal} className="w-full p-3 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                <option value="lose">Lose Weight</option>
                <option value="maintain">Maintain Weight</option>
                <option value="gain">Gain Weight</option>
              </select>
            </>
          )}
          
          <button type="submit" className="w-full p-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">
            {isRegisterView ? 'Create Account' : 'Login'}
          </button>
          
          {!isRegisterView && (
             <div className="text-center text-sm">
              <a href="#" className="font-medium text-blue-500 hover:underline">Forgot password?</a>
              {/* {* TODO: Implement forgot password (email verification) flow *} */}
            </div>
          )}
        </form>
        
        <p className="text-center text-sm text-gray-600 dark:text-gray-400">
          {isRegisterView ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={() => setIsRegisterView(!isRegisterView)} className="font-medium text-blue-500 hover:underline ml-1">
            {isRegisterView ? 'Login' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}

// --- 6. Profile & Settings Component ---
// (Added to handle the Navbar dropdown)
function ProfileSettings() {
  const { user, goals, updateProfile, updateGoals, theme, setTheme } = useContext(AppContext);
  const [profile, setProfile] = useState(user);
  const [goalData, setGoalData] = useState(goals);

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handleGoalChange = (e) => {
    setGoalData({ ...goalData, [e.target.name]: e.target.value });
  };
  
  const handleProfileSave = () => {
    // {* TODO: Backend would recalculate TDEE/BMR *}
    updateProfile(profile);
  };
  
  const handleGoalSave = () => {
    updateGoals(goalData);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 lg:pb-0">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white lg:hidden">Profile & Settings</h2>
      
      {/* Profile Card */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">My Profile</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Name" name="name" value={profile.name} onChange={handleProfileChange} />
          <Input label="Email" name="email" value={profile.email} onChange={handleProfileChange} type="email" />
          <Input label="Age" name="age" value={profile.age} onChange={handleProfileChange} type="number" />
          <Input label="Height (cm)" name="height" value={profile.height} onChange={handleProfileChange} type="number" />
          <Input label="Weight (kg)" name="weight" value={profile.weight} onChange={handleProfileChange} type="number" />
          <Select label="Activity Level" name="activityLevel" value={profile.activityLevel} onChange={handleProfileChange}>
            <option value="sedentary">Sedentary</option>
            <option value="light">Light Activity</option>
            <option value="moderate">Moderate Activity</option>
            <option value="active">Active</option>
            <option value="very_active">Very Active</option>
          </Select>
        </div>
        <button onClick={handleProfileSave} className="mt-6 px-5 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">Save Profile</button>
      </div>
      
      {/* Goals Card */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">My Goals</h3>
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">You can manually adjust your nutrition goals here. Be careful, as these are normally auto-calculated.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input label="Calories (kcal)" name="calories" value={goalData.calories} onChange={handleGoalChange} type="number" />
          <Input label="Protein (g)" name="protein" value={goalData.protein} onChange={handleGoalChange} type="number" />
          <Input label="Carbs (g)" name="carbs" value={goalData.carbs} onChange={handleGoalChange} type="number" />
          <Input label="Fat (g)" name="fat" value={goalData.fat} onChange={handleGoalChange} type="number" />
        </div>
        <button onClick={handleGoalSave} className="mt-6 px-5 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600">Save Goals</button>
      </div>
      
      {/* Settings Card */}
      <div className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">App Settings</h3>
        <div className="flex items-center justify-between">
          <span className="text-gray-700 dark:text-gray-200">Dark Mode</span>
          <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} className="p-2 rounded-full bg-gray-200 dark:bg-gray-700">
            {theme === 'light' ? <Moon className="w-5 h-5 text-gray-700" /> : <Sun className="w-5 h-5 text-yellow-400" />}
          </button>
        </div>
      </div>
    </div>
  );
}


// --- Helper Components ---

function StatCard({ title, value, goal, unit = '', icon: Icon, color }) {
  const colors = {
    blue: { text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900' },
    green: { text: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900' },
    yellow: { text: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900' },
    red: { text: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900' },
  };
  const theme = colors[color] || colors.blue;
  const progress = (value / goal) * 100;
  
  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 flex items-center justify-center rounded-full ${theme.bg} ${theme.text}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <span className="text-sm text-gray-500 dark:text-gray-400">{title}</span>
          <p className="text-xl font-bold text-gray-900 dark:text-white">
            {value}<span className="text-sm font-normal text-gray-500">{unit}</span>
          </p>
        </div>
      </div>
      <div className="mt-3">
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
          <div className={`h-1.5 rounded-full ${theme.bg.replace('100', '500').replace('900', '500')}`} style={{ width: `${Math.min(progress, 100)}%` }}></div>
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 block">Goal: {goal}{unit}</span>
      </div>
    </div>
  );
}

function InsightCard({ title, icon: Icon, color, children }) {
  const colors = {
    green: 'text-green-500',
    yellow: 'text-yellow-500',
    blue: 'text-blue-500',
  };
  const themeColor = colors[color] || colors.blue;

  return (
    <div className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow h-full">
      <div className="flex items-center gap-2 mb-3">
        <Icon className={`w-5 h-5 ${themeColor}`} />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function MacroSummary({ value, goal, label, color }) {
  return (
    <div className="p-2 bg-gray-50 dark:bg-gray-700 rounded">
      <span className={`text-xl font-bold ${color}`}>{Math.round(value)}</span>
      <p className="text-xs text-gray-500 dark:text-gray-400">/ {goal}</p>
      <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{label}</p>
    </div>
  );
}

function MealCard({ meal, onDelete }) {
  return (
    <div className="flex items-center p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
      <div className="flex-1">
        <h4 className="font-semibold text-gray-800 dark:text-white">{meal.name}</h4>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {meal.calories} kcal &bull; {meal.protein}g P &bull; {meal.carbs}g C &bull; {meal.fat}g F
        </p>
      </div>
      <button onClick={onDelete} className="ml-4 text-gray-400 hover:text-red-500 dark:hover:text-red-400">
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}

function Input({ label, name, value, onChange, type = 'text' }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}

function Select({ label, name, value, onChange, children }) {
   return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <select
        name={name}
        value={value}
        onChange={onChange}
        className="w-full p-2 border rounded bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {children}
      </select>
    </div>
  );
}

function NotificationBanner({ message, type, onClose }) {
  const colors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  };
  const bgColor = colors[type] || 'bg-gray-900';
  
  return (
    <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white ${bgColor} flex items-center gap-3 animate-slide-in`}>
      <p>{message}</p>
      <button onClick={onClose}><X className="w-5 h-5" /></button>
    </div>
  );
}