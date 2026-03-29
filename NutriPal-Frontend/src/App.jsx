import React, { useState, useEffect, createContext, useContext, useMemo, useRef } from 'react';
import { 
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, 
  Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis,
  AreaChart, Area
} from 'recharts';
import { 
  Home, BarChart2, MessageSquare, Utensils, User, LogOut, Settings, 
  Bell, Mic, Volume2, Send, Droplet, Zap, Fish, Leaf, Drumstick, 
  Brain, Sun, Moon, Calendar, Download, Target, Plus, Trash2, X, 
  ChevronDown, CheckCircle, Search, Clock, PlusCircle, Lock, Mail, Flame,
  TrendingUp, Award, MoreHorizontal, Eye, EyeOff, Heart, ArrowRight, Chrome, Globe,
  Sparkles, Copy, Activity, KeyRound, Hash, AlertTriangle, Lightbulb, StopCircle, Edit, Camera
} from 'lucide-react';

// --- Global Context for State Management ---
const AppContext = createContext();

// --- Main App Component ---
export default function App() {
  const [auth, setAuth] = useState({ isLoggedIn: false, token: null });
  const [user, setUser] = useState(null); 
  const [goals, setGoals] = useState(null); 
  const [meals, setMeals] = useState([]); 
  const [waterIntake, setWaterIntake] = useState(0); 
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [theme, setTheme] = useState('light');
  const [notification, setNotification] = useState(null);
  const [isLoadingApp, setIsLoadingApp] = useState(false); 

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // --- Notification Helper ---
  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 2000);
  };

  // --- API Helper Function (YOUR BACKEND LOGIC) ---
  const api = async (url, method, body = null) => {
    const headers = new Headers({
      'Content-Type': 'application/json',
    });

    if (auth.token) {
      headers.append('Authorization', `Bearer ${auth.token}`);
    }
    
    const options = {
      method,
      headers,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }
    
    try {
      const response = await fetch(`http://localhost:3001${url}`, options);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'API call failed');
      }

  // ✅ Handle DELETE (204 No Content)
      if (response.status === 204) {
      return null;
      }

      return await response.json();

}     catch (error) {
      console.error('API Error:', error.message);
      showNotification(error.message, 'error');
      throw error; 
  }

  };

  // --- Auth & Data Functions ---
  
  const loadAppData = async (token) => {
    setAuth({ isLoggedIn: true, token: token });
    
    try {
      const headers = new Headers({
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      });
      const response = await fetch(`http://localhost:3001/api/me`, { headers });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'API call failed');
      }
      const data = await response.json();
      
      setUser(data.user);
      setGoals(data.goals);
      setMeals(data.meals);
      setWaterIntake(data.user.waterIntake || 0);
      
      setCurrentPage('dashboard');
      showNotification('Welcome back, ' + data.user.name + '!');
    } catch (error) {
      setAuth({ isLoggedIn: false, token: null });
    }
  };

  const handleLogin = async (email, password) => {
    try {
      const data = await api('/api/login', 'POST', { email, password });
      await loadAppData(data.token);
    } catch (error) {
      console.log('Login failed');
      throw error;
    }
  };

  const handleRegister = async (regData) => {
    try {
      const data = await api('/api/register', 'POST', regData);
      return data;
    } catch (error) {
      console.log('Registration failed');
      throw error;
    }
  };

  const handleLogout = () => {
    setAuth({ isLoggedIn: false, token: null });
    setUser(null);
    setGoals(null);
    setMeals([]);
    setCurrentPage('dashboard');
    showNotification('Logged out successfully.', 'info');
    localStorage.removeItem('nutripal_chat_history'); // Clear chat on logout
  };

  const handleForgotPassword = async (email) => {
    try {
      const data = await api('/api/forgot-password', 'POST', { email });
      return data; 
    } catch (error) {
      console.log('Forgot password request failed');
      throw error;
    }
  };

  const handleResetPassword = async (email, token, newPassword) => {
    try {
      const data = await api('/api/reset-password', 'POST', { email, token, newPassword });
      return data; 
    } catch (error) {
      console.log('Reset password request failed');
      throw error; 
    }
  };
  
  const addMeal = async (meal) => {
    try {
      const newMeal = await api('/api/meals', 'POST', { ...meal });
      setMeals(prevMeals => [...prevMeals, newMeal].sort((a, b) => new Date(b.date) - new Date(a.date)));
      showNotification('Meal added!');
    } catch (error) {
      console.log('Add meal failed');
    }
  };

  const handleUpdateMeal = async (mealId, mealData) => {
    try {
      const updatedMeal = await api(`/api/meals/${mealId}`, 'PUT', mealData);
      setMeals(prevMeals => 
        prevMeals.map(meal => 
          meal.id === mealId ? updatedMeal : meal
        ).sort((a, b) => new Date(b.date) - new Date(a.date))
      );
      showNotification('Meal updated!');
    } catch (error) {
      console.log('Update meal failed');
    }
  };

  const deleteMeal = async (id) => {
    try {
      await api(`/api/meals/${id}`, 'DELETE');
      setMeals(prevMeals => prevMeals.filter(meal => meal.id !== id));
      showNotification('Meal removed.', 'info');
    } catch (error) {
      console.log('Delete meal failed');
    }
  };

  const handleDeleteAccount = async () => {
      try {
        await api('/api/me', 'DELETE'); // Your API helper
        showNotification('Account deleted successfully.', 'info');
        handleLogout(); // Clears local user state
      } catch (error) {
        console.error('Delete account failed:', error);
        showNotification('Failed to delete account', 'error');
      }
    };


  const updateProfile = async (updatedUser) => {
    try {
      const data = await api('/api/profile', 'PUT', updatedUser);
      setUser(data);
      showNotification('Profile updated!');
    } catch(error) {
      console.log('Profile update failed');
    }
  };

  const updateGoals = async (updatedGoals) => {
    try {
      const data = await api('/api/goals', 'PUT', updatedGoals);
      setGoals(data);
      showNotification('Goals updated!');
    } catch(error) {
      console.log('Goal update failed');
    }
  };
  
  const updateWater = (amount) => {
      setWaterIntake(prev => Math.max(0, prev + amount));
  }

  const getTodayString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = (today.getMonth() + 1).toString().padStart(2, '0');
    const day = today.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const todayTotals = useMemo(() => {
    if (!meals) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    const today = getTodayString();
    return meals
      .filter(meal => meal.date.startsWith(today))
      .reduce((acc, meal) => {
        acc.calories += meal.calories;
        acc.protein += meal.protein;
        acc.carbs += meal.carbs;
        acc.fat += meal.fat;
        return acc;
      }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [meals]);

  const contextValue = {
    auth, user, goals, meals, todayTotals, waterIntake, theme, currentPage,
    handleLogin, handleRegister, handleLogout,
    addMeal, handleUpdateMeal, deleteMeal, handleDeleteAccount,
    updateProfile, updateGoals, updateWater,
    handleForgotPassword, handleResetPassword,
    setCurrentPage, setTheme, showNotification, getTodayString
  };

  // Show a loading spinner if logged in but data not loaded
  const isDataLoading = auth.isLoggedIn && (!user || !goals);

  return (
    <AppContext.Provider value={contextValue}>
      {/* GLOBAL STYLE TO REMOVE SPINNERS & HIDE SCROLLBARS */}
      <style>{`
        /* Chrome, Safari, Edge, Opera */
        input::-webkit-outer-spin-button,
        input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        /* Firefox */
        input[type=number] {
          -moz-appearance: textfield;
        }
        /* Hide scrollbar for Chrome, Safari and Opera */
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        /* Hide scrollbar for IE, Edge and Firefox */
        .scrollbar-hide {
            -ms-overflow-style: none;  /* IE and Edge */
            scrollbar-width: none;  /* Firefox */
        }
      `}</style>

      <div className={`relative min-h-screen ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900 text-white'} font-sans transition-colors duration-300`}>
        {!auth.isLoggedIn ? null : <BackgroundAnimation />}
        
        {notification && (
          <NotificationBanner 
            message={notification.message} 
            type={notification.type} 
            onClose={() => setNotification(null)} 
          />
        )}
        
        <div className="relative z-10">
          {!auth.isLoggedIn ? (
            <LoginRegister />
          ) : (
            isDataLoading ? (
              <div className="flex flex-col items-center justify-center min-h-screen">
                 <div className="relative">
                    <div className="w-24 h-24 bg-blue-600 rounded-3xl flex items-center justify-center animate-bounce shadow-xl shadow-blue-500/30">
                         <Brain className="w-12 h-12 text-white" />
                    </div>
                    <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 w-16 h-4 bg-black/20 blur-md rounded-full animate-pulse"></div>
                 </div>
                 <p className="text-lg font-medium text-gray-600 dark:text-gray-300 mt-8 animate-pulse tracking-wide">Loading NutriPal...</p>
              </div>
            ) : (
              <div className="flex h-screen overflow-hidden">
                <DesktopSidebar />
                <div className="flex-1 flex flex-col h-full overflow-hidden lg:ml-72">
                  <MobileHeader />
                  <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 lg:pb-6 scrollbar-hide">
                    {currentPage === 'dashboard' && <Dashboard />}
                    {currentPage === 'tracker' && <MealTracker />}
                    {currentPage === 'chatbot' && <Chatbot />}
                    {currentPage === 'profile' && <ProfileSettings />}
                  </main>
                  <MobileBottomNav />
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </AppContext.Provider>
  );
}

// --- 1. Navigation Components ---
function DesktopSidebar() {
  const { user, handleLogout, currentPage, setCurrentPage } = useContext(AppContext);

  const navItems = [
    { name: 'Dashboard', icon: Home, page: 'dashboard' },
    { name: 'Meal Tracker', icon: Utensils, page: 'tracker' },
    { name: 'AI Coach', icon: MessageSquare, page: 'chatbot' },
    { name: 'Profile', icon: User, page: 'profile' },
  ];

  return (
    <nav className="hidden lg:flex flex-col fixed top-0 left-0 w-72 h-full bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border-r dark:border-gray-700 shadow-2xl z-20">
      <div className="flex items-center h-24 px-8 border-b dark:border-gray-700">
        <div className="bg-gradient-to-tr from-blue-500 to-blue-600 p-2.5 rounded-xl mr-3 shadow-lg shadow-blue-500/30">
            <Brain className="text-white w-6 h-6" />
        </div>
        <div>
            <span className="text-xl font-bold text-gray-900 dark:text-white tracking-tight block leading-none">NutriPal</span>
            <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Premium</span>
        </div>
      </div>
      
      <div className="px-6 pt-6 pb-2">
         <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 p-4 rounded-2xl border border-orange-100 dark:border-orange-800/30 flex items-center justify-between mb-6">
            <div>
                <p className="text-xs font-semibold text-orange-600 dark:text-orange-300 uppercase tracking-wider">Daily Streak</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{user?.streak || 0} <span className="text-sm font-medium text-gray-500">days</span></p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-2 rounded-full shadow-sm">
                <Flame className="w-6 h-6 text-orange-500 fill-orange-500 animate-pulse" />
            </div>
         </div>
      </div>
      
      <div className="flex-1 px-4 space-y-2 overflow-y-auto scrollbar-hide">
        <p className="px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Menu</p>
        {navItems.map(item => (
          <button
            key={item.page}
            onClick={() => setCurrentPage(item.page)}
            className={`flex items-center w-full px-4 py-3.5 rounded-2xl text-sm font-semibold transition-all duration-300 group relative overflow-hidden ${
              currentPage === item.page 
                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' 
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
            }`}
          >
            <item.icon className={`w-5 h-5 mr-3 relative z-10 ${currentPage === item.page ? 'text-white' : 'text-gray-400 group-hover:text-blue-500 transition-colors'}`} />
            <span className="relative z-10">{item.name}</span>
            {currentPage === item.page && <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10 pointer-events-none"></div>}
          </button>
        ))}
      </div>
      
      <div className="p-6 border-t dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
        <div className="flex items-center gap-3 mb-4 group cursor-pointer">
            {user?.photo ? (
                <img src={user.photo} alt="Profile" className="w-10 h-10 rounded-full object-cover ring-2 ring-white dark:ring-gray-800" />
            ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white dark:ring-gray-800 group-hover:scale-105 transition-transform">
                    {user?.name?.charAt(0)}
                </div>
            )}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user?.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate flex items-center gap-1">
                    <Award className="w-3 h-3 text-yellow-500" /> {user?.points || 0} pts
                </p>
            </div>
            <Settings className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center w-full px-4 py-2.5 rounded-xl text-sm font-medium text-red-500 bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </button>
      </div>
    </nav>
  );
}

function MobileHeader() {
  const { user, currentPage } = useContext(AppContext);
  const userInitials = user?.name ? user.name.split(' ').map(n => n[0]).join('').substring(0,2) : 'U';

  const pageTitle = useMemo(() => {
    switch(currentPage) {
      case 'dashboard': return 'Dashboard';
      case 'tracker': return 'Meal Tracker';
      case 'chatbot': return 'AI Coach';
      case 'profile': return 'Profile & Settings';
      default: return 'NutriPal AI';
    }
  }, [currentPage]);

  return (
    <header className="lg:hidden sticky top-0 flex items-center justify-between h-16 px-4 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b dark:border-gray-700 z-30 shadow-sm">
      <div className="flex items-center gap-2">
         <div className="bg-blue-500 p-1.5 rounded-lg">
            <Brain className="w-5 h-5 text-white" />
         </div>
         <h1 className="text-lg font-bold text-gray-900 dark:text-white">{pageTitle}</h1>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 bg-orange-50 dark:bg-orange-900/20 px-2 py-1 rounded-full border border-orange-100 dark:border-orange-900/50">
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{user?.streak || 0}</span>
        </div>
        {user?.photo ? (
            <img src={user.photo} alt="Profile" className="w-8 h-8 rounded-full object-cover shadow-md" />
        ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 text-white flex items-center justify-center text-xs font-bold shadow-md">
                {userInitials}
            </div>
        )}
      </div>
    </header>
  );
}

function MobileBottomNav() {
  const { currentPage, setCurrentPage } = useContext(AppContext);
  const navItems = [
    { name: 'Home', icon: Home, page: 'dashboard' },
    { name: 'Track', icon: Utensils, page: 'tracker' },
    { name: 'Coach', icon: MessageSquare, page: 'chatbot' },
    { name: 'Profile', icon: User, page: 'profile' },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 w-full bg-white dark:bg-gray-900 border-t dark:border-gray-800 z-40 flex justify-around items-center h-20 pb-4 shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.1)]">
      {navItems.map(item => (
        <button
          key={item.page}
          onClick={() => setCurrentPage(item.page)}
          className={`flex flex-col items-center justify-center w-full h-full transition-all duration-300 ${
            currentPage === item.page ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600'
          }`}
        >
          <div className={`mb-1 transition-transform duration-300 ${currentPage === item.page ? '-translate-y-1' : ''}`}>
            <item.icon className={`w-6 h-6 ${currentPage === item.page ? 'fill-current' : ''}`} strokeWidth={currentPage === item.page ? 2.5 : 2} />
          </div>
          <span className={`text-[10px] font-medium transition-opacity duration-300 ${currentPage === item.page ? 'opacity-100' : 'opacity-70'}`}>{item.name}</span>
          {currentPage === item.page && <div className="absolute bottom-2 w-1 h-1 bg-blue-600 rounded-full"></div>}
        </button>
      ))}
    </nav>
  );
}

// --- 2. Chatbot Component (ENHANCED) ---
function Chatbot() {
  const { user, goals, todayTotals, addMeal, showNotification } = useContext(AppContext);
  
  // --- Persist Chat History ---
  const [messages, setMessages] = useState(() => {
      const saved = localStorage.getItem('nutripal_chat_history');
      return saved ? JSON.parse(saved) : [
        { role: 'bot', text: `Hi ${user?.name ? user.name.split(' ')[0] : 'friend'}! I'm NutriPal, your AI coach. What can I help you with today?` }
      ];
  });

  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);
  
  const [voices, setVoices] = useState([]);
  const [isSpeakingId, setIsSpeakingId] = useState(null);

  // Update local storage on message change
  useEffect(() => {
      localStorage.setItem('nutripal_chat_history', JSON.stringify(messages));
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);
  
  // --- Auto-Speak for AI Responses ---
  useEffect(() => {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage && lastMessage.role === 'bot' && !isLoading && lastMessage.text && messages.length > 1) {
          // Check if it was just added (avoid speaking on page load)
          // Simple heuristic: if we are not loading, and it's a bot message, speak it.
          // To prevent speaking history on load, we might need a ref to track "initial load done"
          // For simplicity in this snippet, we will speak only if the ID (index) matches a 'new' message flow
          // A better way is to call handleSpeak directly in the API response handler.
      }
  }, [messages, isLoading]);


  const systemPrompt = `You are 'NutriPal', a friendly, expert nutrition chatbot.
You are talking to ${user?.name || 'User'}, who is ${user?.age || 25} years old, ${user?.height || 170}cm tall, and weighs ${user?.weight || 70}kg.
Their goal is to ${user?.goal || 'maintain'} weight.
Their daily targets are: ${goals?.calories || 2000} kcal, ${goals?.protein || 150}g protein, ${goals?.carbs || 200}g carbs, and ${goals?.fat || 70}g fat.
Today, they have consumed: ${todayTotals.calories} kcal, ${todayTotals.protein}g protein, ${todayTotals.carbs}g carbs, and ${todayTotals.fat}g fat.

Your tasks:
1. Be Conversational & Encouraging.
2. Analyze User Goals.
3. Give Meal Suggestions.
4. Log Meals: If a user says "Log 2 eggs...", return JSON: {"action": "log_meal", "meal": {...}}.
5. Status/Progress: If asked "Where do I stand?", "Status", or "Progress", return JSON: 
   {"action": "show_status", "title": "Daily Summary", "data": [
      {"label": "Calories", "current": ${todayTotals.calories}, "target": ${goals?.calories || 2000}, "unit": "kcal", "color": "blue"},
      {"label": "Protein", "current": ${todayTotals.protein}, "target": ${goals?.protein || 150}, "unit": "g", "color": "emerald"},
      {"label": "Carbs", "current": ${todayTotals.carbs}, "target": ${goals?.carbs || 200}, "unit": "g", "color": "amber"},
      {"label": "Fat", "current": ${todayTotals.fat}, "target": ${goals?.fat || 70}, "unit": "g", "color": "rose"}
   ]}
6. DO NOT: Give medical advice.
7. **Formatting:** Use lists (- item) and headers (### Title) for recipes or steps. Use bold (**text**) for emphasis.`;

  useEffect(() => {
    const loadVoices = () => {
      const browserVoices = window.speechSynthesis.getVoices();
      setVoices(browserVoices);
    };
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices(); 
  }, []);


  // --- Helper: Parse Markdown Table, Lists, Headers to HTML ---
  const formatMessage = (text) => {
    if (!text) return '';
    
    let formatted = text;

    // Bold text
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900 dark:text-white">$1</strong>');
    
    // Headers (### Title)
    formatted = formatted.replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold text-gray-800 dark:text-white mt-4 mb-2">$1</h3>');
    formatted = formatted.replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold text-gray-800 dark:text-white mt-5 mb-2">$1</h2>');

    // Lists (- Item)
    // This is a simple regex for lists; specific libraries like 'marked' are better for full markdown support
    formatted = formatted.replace(/^\s*-\s+(.*)$/gim, '<li class="ml-4 list-disc text-gray-700 dark:text-gray-300">$1</li>');
    formatted = formatted.replace(/^\s*(\d+)\.\s+(.*)$/gim, '<li class="ml-4 list-decimal text-gray-700 dark:text-gray-300">$2</li>');
    
    // Line breaks (basic) - wrap non-html lines in <p> or just use newlines
    // For this simple implementation, we replace newlines that aren't inside tags
    formatted = formatted.replace(/\n/g, '<br />');
    
    return formatted;
  };

  const callGeminiAPI = async (chatHistory) => {
    setIsLoading(true);
    
    const payload = {
      chatHistory: chatHistory,
      systemPrompt: { parts: [{ text: systemPrompt }] },
    };
    
    let response;
    try {
      response = await fetch(`http://localhost:3001/api/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
         throw new Error(`API call failed with status ${response.status}`);
      }
      
    } catch (error) {
      console.error('Error fetching from /api/gemini:', error);
      setIsLoading(false);
      setMessages(prev => [...prev, { role: 'bot', text: "Sorry, I'm having trouble connecting to the server. Please make sure it's running." }]);
      return;
    }

    const result = await response.json();
    let botResponse = "Sorry, I couldn't generate a response.";
    let jsonResponseData = null;
    
    try {
      if (!result.candidates || result.candidates.length === 0) {
         botResponse = "Sorry, I received an empty response from the AI.";
      } else {
        botResponse = result.candidates[0].content.parts[0].text;
      }
    } catch (e) {
      console.error('Error parsing Gemini response:', e, result);
    }
    
    // Check for JSON actions
    try {
      const jsonResponse = JSON.parse(botResponse);
      jsonResponseData = jsonResponse; // Store for later use
      if (jsonResponse.action === 'log_meal' && jsonResponse.meal) {
        await addMeal({...jsonResponse.meal, date: new Date().toISOString()});
        const confirmText = `Got it! I've logged "**${jsonResponse.meal.name}**" (${jsonResponse.meal.calories} kcal) for you. Keep it up!`;
        setMessages(prev => [...prev, { role: 'bot', text: confirmText }]);
        handleSpeak(confirmText, messages.length + 1); // Auto speak confirmation
      } else if (jsonResponse.action === 'show_status' && jsonResponse.data) {
        setMessages(prev => [...prev, { role: 'bot', type: 'status', data: jsonResponse.data, title: jsonResponse.title, text: "Here is your daily progress:" }]);
        handleSpeak("Here is your daily progress report.", messages.length + 1);
      } else {
         // It was valid JSON but generic text
        setMessages(prev => [...prev, { role: 'bot', text: botResponse }]);
        handleSpeak(botResponse, messages.length + 1);
      }
    } catch (e) {
      // Not JSON, treat as text
      setMessages(prev => [...prev, { role: 'bot', text: botResponse }]);
      handleSpeak(botResponse, messages.length + 1); // Auto speak text response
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
    callGeminiAPI(newChatHistory.slice(-10));
  };

  const handleToggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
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
      recognitionRef.current.onstart = () => setIsListening(true);
      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setUserInput(transcript);
        // Auto send when speaking
        const newUserMessage = { role: 'user', text: transcript };
        const newChatHistory = [...messages, newUserMessage];
        setMessages(newChatHistory);
        setUserInput('');
        callGeminiAPI(newChatHistory.slice(-10));
      };
      recognitionRef.current.start();
    }
  };

  const handleSpeak = (text, id) => {
    if (!window.speechSynthesis || voices.length === 0) {
      return;
    }
    
    // Strip Markdown for speech
    const cleanText = text.replace(/[*#_]/g, '');

    if (isSpeakingId === id) {
      window.speechSynthesis.cancel();
      setIsSpeakingId(null);
      return;
    }

    if (isSpeakingId !== null) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-US';

    let selectedVoice = null;
    if (user?.gender === 'male') {
      selectedVoice = voices.find(v => v.lang === 'en-US' && (v.name.includes('Google US English Male') || v.name.includes('David')));
    } else {
      selectedVoice = voices.find(v => v.lang === 'en-US' && (v.name.includes('Google US English Female') || v.name.includes('Zira')));
    }
    if (!selectedVoice) selectedVoice = voices.find(v => v.lang === 'en-US');
    
    utterance.voice = selectedVoice;
    utterance.onstart = () => setIsSpeakingId(id);
    utterance.onend = () => setIsSpeakingId(null);
    utterance.onerror = () => setIsSpeakingId(null);

    window.speechSynthesis.speak(utterance);
  };

  const handleSmartReply = (text) => {
    const newUserMessage = { role: 'user', text: text };
    const newChatHistory = [...messages, newUserMessage];
    setMessages(newChatHistory);
    callGeminiAPI(newChatHistory.slice(-10));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] lg:h-[calc(100vh-6rem)] max-w-5xl mx-auto">
      <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-hide">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-in-up`}>
            <div className={`flex max-w-[95%] sm:max-w-[85%] md:max-w-[75%] gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                
                <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center shadow-md ring-2 ring-white dark:ring-gray-800 ${
                    msg.role === 'user' 
                    ? 'bg-gray-200 dark:bg-gray-700' 
                    : 'bg-gradient-to-tr from-blue-500 to-indigo-600 text-white'
                }`}>
                    {msg.role === 'user' ? <User className="w-5 h-5 text-gray-600 dark:text-gray-300" /> : <Sparkles className="w-5 h-5" />}
                </div>

                <div className={`relative p-5 rounded-2xl shadow-sm text-sm leading-relaxed transition-all hover:shadow-md w-full ${
                    msg.role === 'user' 
                    ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-tl-none border border-gray-100 dark:border-gray-700'
                }`}>
                   {msg.role === 'bot' && <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-white dark:bg-gray-800 text-[10px] font-bold text-blue-500 uppercase tracking-wider border border-gray-100 dark:border-gray-700 rounded-full shadow-sm">NutriPal</div>}
                   
                   {msg.type === 'status' ? (
                       <div className="mt-2 space-y-4">
                           <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                               <Activity className="w-4 h-4 text-blue-500" /> {msg.title}
                           </h4>
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                               {msg.data.map((item, i) => {
                                   const pct = Math.min((item.current / item.target) * 100, 100);
                                   const colorClass = item.color === 'blue' ? 'bg-blue-500' : item.color === 'emerald' ? 'bg-emerald-500' : item.color === 'amber' ? 'bg-amber-500' : 'bg-rose-500';
                                   return (
                                       <div key={i} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-600">
                                           <div className="flex justify-between text-xs mb-1.5">
                                               <span className="font-semibold text-gray-700 dark:text-gray-300">{item.label}</span>
                                               <span className="text-gray-500">{item.current} / {item.target}{item.unit}</span>
                                           </div>
                                           <div className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                                               <div className={`h-full rounded-full ${colorClass}`} style={{width: `${pct}%`}}></div>
                                           </div>
                                       </div>
                                   )
                               })}
                           </div>
                       </div>
                   ) : (
                       <div className={msg.role === 'user' ? 'text-blue-50' : ''} dangerouslySetInnerHTML={{ __html: formatMessage(msg.text) }} />
                   )}

                   {/* Speech Button */}
                   {msg.role === 'bot' && msg.type !== 'status' && (
                      <button onClick={() => handleSpeak(msg.text, index)} className="mt-3 text-blue-500 dark:text-blue-400 opacity-70 hover:opacity-100 transition-opacity p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                        {isSpeakingId === index ? <StopCircle className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                   )}
                </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start animate-fade-in">
            <div className="flex max-w-[75%] gap-4">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex-shrink-0 flex items-center justify-center shadow-md">
                    <Sparkles className="w-5 h-5 text-white animate-pulse" />
                </div>
                <div className="bg-white dark:bg-gray-800 px-5 py-4 rounded-2xl rounded-tl-none border border-gray-100 dark:border-gray-700 shadow-sm flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce delay-100"></div>
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce delay-200"></div>
                </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>
      
      <div className="p-4 bg-white dark:bg-gray-800 border-t dark:border-gray-700 rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)] z-10">
        {messages.length < 4 && (
            <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
            <PromptButton onClick={() => setUserInput("Log a chicken salad for lunch")} icon="🥗" text="Log Salad" color="blue" />
            <PromptButton onClick={() => setUserInput("How much protein do I have left?")} icon="🥩" text="Protein Status" color="purple" />
            <PromptButton onClick={() => setUserInput("Suggest a low carb dinner")} icon="🍽" text="Dinner Idea" color="green" />
            <PromptButton onClick={() => setUserInput("Why is hydration important?")} icon="💧" text="Hydration Tips" color="cyan" />
            </div>
        )}
        <form 
          onSubmit={handleSendMessage} 
          className="flex items-center gap-3 bg-gray-100 dark:bg-gray-700/50 p-2 rounded-full border border-transparent dark:border-gray-600 transition-all shadow-inner focus-within:ring-0 focus-within:outline-none focus-within:border-transparent"
        >
          <button
            type="button"
            onClick={handleToggleListen}
            className={`flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full transition-all ${
                isListening ? 'bg-red-500 text-white animate-pulse shadow-red-500/50' : 'text-gray-500 hover:bg-white dark:hover:bg-gray-600 shadow-sm'
            }`}
          >
            <Mic className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            placeholder="Message NutriPal..."
            className="flex-1 bg-transparent border-none focus:ring-0 focus:outline-none outline-none ring-0 text-sm sm:text-base text-gray-900 dark:text-white placeholder-gray-500"
          />
          <button
            type="submit"
            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95"
            disabled={isLoading || !userInput.trim()}
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>
      </div>
    </div>
  );
}

function PromptButton({ onClick, icon, text, color }) {
    const colors = {
        blue: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-300 border-blue-100 dark:border-blue-800/30',
        purple: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-300 border-purple-100 dark:border-purple-800/30',
        green: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-300 border-green-100 dark:border-green-800/30',
        cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-900/20 dark:text-cyan-300 border-cyan-100 dark:border-cyan-800/30',
    };
    
    return (
        <button onClick={onClick} className={`whitespace-nowrap flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl border hover:scale-105 transition-transform shadow-sm ${colors[color]}`}>
            <span>{icon}</span> {text}
        </button>
    )
}

// --- 3. Dashboard Component ---
function Dashboard() {
  const { user, goals, meals, todayTotals, setCurrentPage, theme, waterIntake, updateWater } = useContext(AppContext);
  
  // Add safety checks for goals and user
  const safeGoals = goals || { calories: 2000, protein: 150, carbs: 250, fat: 70, water: 8 };
  const safeUser = user || { name: 'User' };

  const calorieProgress = Math.min((todayTotals.calories / safeGoals.calories) * 100, 100);
  const caloriesLeft = Math.max(0, safeGoals.calories - todayTotals.calories);
  
  const calorieData = [{ name: 'Calories', value: calorieProgress, fill: '#3b82f6' }];

  const macroData = [
    { name: 'Protein', value: todayTotals.protein, goal: safeGoals.protein, icon: Drumstick, color: 'text-emerald-500', bg: 'bg-emerald-500', barBg: 'bg-emerald-100 dark:bg-emerald-900/30' },
    { name: 'Carbs', value: todayTotals.carbs, goal: safeGoals.carbs, icon: Leaf, color: 'text-amber-500', bg: 'bg-amber-500', barBg: 'bg-amber-100 dark:bg-amber-900/30' },
    { name: 'Fat', value: todayTotals.fat, goal: safeGoals.fat, icon: Droplet, color: 'text-rose-500', bg: 'bg-rose-500', barBg: 'bg-rose-100 dark:bg-rose-900/30' },
  ];

  const healthTip = "Based on your logs, you're hitting your protein goals well! Try boosting fiber at lunch.";

    // --- Weekly nutrition calculation ---
  const getWeeklyNutritionData = () => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);

    const dailyMeals = meals.filter(m => m.date.startsWith(dateStr));

    days.push({
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      calories: dailyMeals.reduce((a, m) => a + m.calories, 0),
      protein: dailyMeals.reduce((a, m) => a + m.protein, 0),
      carbs: dailyMeals.reduce((a, m) => a + m.carbs, 0),
      fat: dailyMeals.reduce((a, m) => a + m.fat, 0),
    });
  }
  return days;
};

  
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-fade-in">
        <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">Hello, {safeUser.name.split(' ')[0]}</h2>
            <p className="text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
        </div>
        <button onClick={() => setCurrentPage('tracker')} className="w-full md:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-semibold hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0">
            <PlusCircle className="w-5 h-5" />
            Log Meal
        </button>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Calorie Card */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 md:p-8 relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
           
           <div className="flex items-center justify-between mb-8 relative z-10">
             <div>
                 <h3 className="text-lg font-bold text-gray-900 dark:text-white">Calories Remaining</h3>
                 <p className="text-sm text-gray-500">Daily Budget: {safeGoals.calories} kcal</p>
             </div>
             <div className="flex gap-2">
                 {['B', 'L', 'D', 'S'].map((t, i) => (
                     <div key={i} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                         meals.some(m => m.type.startsWith(t.toLowerCase())) 
                         ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300' 
                         : 'bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500'
                     }`}>{t}</div>
                 ))}
             </div>
           </div>
           
           <div className="flex flex-col sm:flex-row items-center justify-around gap-8 relative z-10">
             <div className="w-56 h-56 relative">
               <ResponsiveContainer width="100%" height="100%">
                 <RadialBarChart 
                    cx="50%" cy="50%" innerRadius="75%" outerRadius="100%" 
                    barSize={15} data={calorieData} startAngle={90} endAngle={-270}
                 >
                   <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                   <RadialBar background={{ fill: theme === 'light' ? '#f3f4f6' : '#374151' }} dataKey="value" cornerRadius={30} fill="#3b82f6" />
                 </RadialBarChart>
               </ResponsiveContainer>
               <div className="absolute inset-0 flex flex-col items-center justify-center">
                   <span className="text-4xl font-black text-gray-900 dark:text-white">{caloriesLeft}</span>
                   <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Kcal Left</span>
               </div>
             </div>
             
             <div className="flex-1 w-full space-y-5">
               {macroData.map(macro => (
                 <MacroProgressCard key={macro.name} {...macro} />
               ))}
             </div>
           </div>
        </div>
        
        {/* Side Column */}
        <div className="space-y-6">
            {/* Water Tracker */}
            <div className="bg-cyan-50 dark:bg-cyan-900/10 rounded-3xl shadow-sm border border-cyan-100 dark:border-cyan-800/30 p-6 relative overflow-hidden">
                <div className="absolute -right-6 -top-6 text-cyan-200 dark:text-cyan-800/20 opacity-50">
                    <Droplet className="w-32 h-32" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 relative z-10">Hydration</h3>
                <div className="flex items-center justify-between relative z-10">
                    <div>
                        <span className="text-4xl font-black text-cyan-600 dark:text-cyan-400">{waterIntake}</span>
                        <span className="text-sm text-cyan-600/70 dark:text-cyan-400/70 ml-2 font-medium">/ {safeGoals.water} glasses</span>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => updateWater(-1)} className="w-10 h-10 rounded-xl bg-white dark:bg-cyan-900/40 text-cyan-600 dark:text-cyan-400 shadow-sm flex items-center justify-center hover:bg-cyan-100 transition-colors"><X className="w-4 h-4"/></button>
                        <button onClick={() => updateWater(1)} className="w-10 h-10 rounded-xl bg-cyan-500 text-white shadow-lg shadow-cyan-500/30 flex items-center justify-center hover:bg-cyan-600 transition-transform active:scale-95"><Plus className="w-5 h-5"/></button>
                    </div>
                </div>
                <div className="w-full bg-white/50 dark:bg-gray-700/30 h-2 rounded-full mt-4 overflow-hidden">
                    <div className="h-full bg-cyan-500 rounded-full transition-all duration-500" style={{ width: `${Math.min((waterIntake/safeGoals.water)*100, 100)}%` }}></div>
                </div>
            </div>

            {/* Daily Insight */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/10 rounded-3xl shadow-sm border border-emerald-100 dark:border-emerald-800/30 p-6">
                <div className="flex items-start gap-4">
                    <div className="bg-emerald-100 dark:bg-emerald-800/50 p-3 rounded-2xl flex-shrink-0">
                        <Leaf className="w-6 h-6 text-emerald-600 dark:text-emerald-300" />
                    </div>
                    <div>
                        <h4 className="font-bold text-emerald-900 dark:text-emerald-100 text-sm uppercase tracking-wide mb-1">Daily Tip</h4>
                        <p className="text-sm leading-relaxed text-emerald-800 dark:text-emerald-200/80">{healthTip}</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Weight Trend Chart */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
            <div className="flex items-center justify-between mb-6">
                 <div>
                     <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                         <TrendingUp className="w-5 h-5 text-blue-500" /> Weight Trend
                     </h3>
                 </div>
                 <div className="flex gap-2">
                     {['1W', '1M', '3M', '1Y'].map(range => (
                         <button key={range} className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${range === '1W' ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300' : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'}`}>{range}</button>
                     ))}
                 </div>
            </div>
            {/* Use Mock Weight Data or Real if available, kept mock for UI demo as standard backend usually doesn't track history in simple array yet */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[{ date: 'Mon', weight: 71.5 }, { date: 'Tue', weight: 71.2 }, { date: 'Wed', weight: 71.0 }, { date: 'Thu', weight: 70.8 }, { date: 'Fri', weight: 70.5 }, { date: 'Sat', weight: 70.2 }, { date: 'Sun', weight: 70.0 }]}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'light' ? '#f3f4f6' : '#374151'} />
                  <XAxis dataKey="date" fontSize={12} tickLine={false} axisLine={false} dy={10} stroke="#9ca3af" />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} fontSize={12} tickLine={false} axisLine={false} stroke="#9ca3af" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: theme === 'light' ? '#fff' : '#1f2937', borderColor: theme === 'light' ? '#e5e7eb' : '#374151', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Area type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
        </div>
        {/* Weekly Nutrition Trend */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 mt-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
            Weekly Nutrition Intake
          </h3>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={getWeeklyNutritionData()}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={theme === 'light' ? '#f3f4f6' : '#374151'}
                />
                <XAxis
                  dataKey="day"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  stroke="#9ca3af"
                />
                <YAxis
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  stroke="#9ca3af"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'light' ? '#fff' : '#1f2937',
                    borderColor: theme === 'light' ? '#e5e7eb' : '#374151',
                    borderRadius: '12px'
                  }}
                />
                <Legend />
                <Area type="monotone" dataKey="calories" stroke="#3b82f6" fillOpacity={0.15} fill="#3b82f6" />
                <Area type="monotone" dataKey="protein" stroke="#10b981" fillOpacity={0.15} fill="#10b981" />
                <Area type="monotone" dataKey="carbs" stroke="#f59e0b" fillOpacity={0.15} fill="#f59e0b" />
                <Area type="monotone" dataKey="fat" stroke="#ef4444" fillOpacity={0.15} fill="#ef4444" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}

// --- 4. MealTracker Component ---
function MealTracker() {
  const { meals, deleteMeal, handleUpdateMeal, getTodayString } = useContext(AppContext);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [editingMeal, setEditingMeal] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayString());

  const filteredMeals = meals.filter(meal => meal.date.startsWith(selectedDate));
  const getMealsByType = (type) => filteredMeals.filter(meal => meal.type === type);
  const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
  const totals = filteredMeals.reduce((acc, meal) => {
        acc.calories += meal.calories; acc.protein += meal.protein;
        acc.carbs += meal.carbs; acc.fat += meal.fat;
        return acc;
      }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const openEditModal = (meal) => {
      setModalMode('edit');
      setEditingMeal(meal);
      setShowModal(true);
  }

  const openAddModal = () => {
      setModalMode('add');
      setEditingMeal(null);
      setShowModal(true);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 rounded-3xl shadow-lg text-white flex flex-col sm:flex-row justify-between items-center gap-4">
         <div>
            <h2 className="text-2xl font-bold">Meal Log</h2>
            <p className="text-blue-100 opacity-90 text-sm">Keep track of what you eat to stay on track.</p>
         </div>
         <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20">
            <div className="relative">
                <input 
                    type="date" value={selectedDate} 
                    onChange={(e) => setSelectedDate(e.target.value)} 
                    className="pl-10 pr-4 py-2 bg-transparent text-white border-none text-sm font-medium focus:ring-0 placeholder-white/70 outline-none"
                />
                <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-white/80" />
            </div>
            <button onClick={openAddModal} className="p-2.5 bg-white text-blue-600 rounded-xl hover:bg-blue-50 shadow-md transition-transform active:scale-95">
                <Plus className="w-5 h-5" />
            </button>
         </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
         <StatStripCard label="Calories" value={totals.calories} unit="kcal" color="text-blue-600 dark:text-blue-400" bg="bg-blue-50 dark:bg-blue-900/20" border="border-blue-100 dark:border-blue-800/30" />
         <StatStripCard label="Protein" value={totals.protein} unit="g" color="text-emerald-600 dark:text-emerald-400" bg="bg-emerald-50 dark:bg-emerald-900/20" border="border-emerald-100 dark:border-emerald-800/30" />
         <StatStripCard label="Carbs" value={totals.carbs} unit="g" color="text-amber-600 dark:text-amber-400" bg="bg-amber-50 dark:bg-amber-900/20" border="border-amber-100 dark:border-amber-800/30" />
         <StatStripCard label="Fat" value={totals.fat} unit="g" color="text-rose-600 dark:text-rose-400" bg="bg-rose-50 dark:bg-rose-900/20" border="border-rose-100 dark:border-rose-800/30" />
      </div>

      <div className="space-y-8">
        {mealTypes.map(type => {
          const mealsOfType = getMealsByType(type);
          return (
            <div key={type} className="animate-fade-in-up">
              <div className="flex items-center gap-3 mb-4 px-1">
                 <div className={`p-2 rounded-xl ${
                     type === 'breakfast' ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' :
                     type === 'lunch' ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' :
                     type === 'dinner' ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' :
                     'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                 }`}>
                     {type === 'breakfast' ? <Sun className="w-5 h-5" /> :
                      type === 'lunch' ? <Utensils className="w-5 h-5" /> :
                      type === 'dinner' ? <Moon className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
                 </div>
                 <h3 className="text-lg font-bold capitalize text-gray-800 dark:text-white">{type}</h3>
                 <div className="flex-1 h-px bg-gray-100 dark:bg-gray-800"></div>
                 <span className="text-xs font-bold bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full text-gray-500">
                    {mealsOfType.reduce((s, m) => s + m.calories, 0)} kcal
                 </span>
              </div>
              
              {mealsOfType.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3">
                    {mealsOfType.map(meal => (
                      <MealCard key={meal.id} meal={meal} onDelete={() => deleteMeal(meal.id)} onEdit={() => openEditModal(meal)} />
                    ))}
                  </div>
              ) : (
                  <div onClick={openAddModal} className="border-2 border-dashed border-gray-200 dark:border-gray-700/50 rounded-2xl p-6 text-center cursor-pointer hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all group">
                      <p className="text-sm text-gray-400 group-hover:text-blue-500 transition-colors font-medium">No {type} logged yet. Tap to add.</p>
                  </div>
              )}
            </div>
          );
        })}
      </div>
      {showModal && (
          <AddMealModal 
            onClose={() => setShowModal(false)} 
            selectedDate={selectedDate} 
            mode={modalMode} 
            mealData={editingMeal}
          />
      )}
    </div>
  );
}

function StatStripCard({ label, value, unit, color, bg, border }) {
    return (
        <div className={`${bg} ${border} border p-4 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden`}>
            <span className={`text-2xl font-black ${color} z-10 relative`}>{Math.round(value)}</span>
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wide z-10 relative">{label}</span>
        </div>
    )
}

// --- 5. LoginRegister Component ---
function LoginRegister() {
  const { handleLogin, handleRegister, handleForgotPassword, handleResetPassword, showNotification } = useContext(AppContext);
  const [view, setView] = useState('login');
  const [form, setForm] = useState({
    email: '', password: '', name: '', age: '', height: '', weight: '',
    activityLevel: 'moderate', goal: 'maintain',
    gender: 'female', // <-- ADDED GENDER
    token: '', newPassword: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (view === 'register') {
        // Calls the backend API register function
        await handleRegister({ ...form });
        showNotification('Account created! Please log in.', 'success');
        setView('login');
        // Clear sensitive/register-specific fields, keep email
        setForm(prev => ({ ...prev, password: '', name: '', age: '', height: '', weight: '', activityLevel: 'moderate', goal: 'maintain', gender: 'female' }));
        setIsLoading(false); // Stop loading
      } else if (view === 'login') {
        await handleLogin(form.email, form.password);
      } else if (view === 'forgot') {
         const res = await handleForgotPassword(form.email);
         showNotification(res.message, 'success');
         setView('reset'); 
      } else if (view === 'reset') {
         const res = await handleResetPassword(form.email, form.token, form.newPassword);
         showNotification(res.message, 'success');
         setView('login');
      }
    } catch (error) { 
        console.error("Auth failed"); 
    } finally { 
        setIsLoading(false); 
    }
  };

  const getHeaderContent = () => {
      if (view === 'login') return { title: 'Welcome Back', subtitle: 'Enter your details to access your dashboard.' };
      if (view === 'register') return { title: 'Create Account', subtitle: 'Start your personalized health journey today.' };
      if (view === 'forgot') return { title: 'Forgot Password', subtitle: 'Enter your email to receive a reset code.' };
      if (view === 'reset') return { title: 'Reset Password', subtitle: 'Enter the code and your new password.' };
      return { title: '', subtitle: '' };
  }
  
  const { title, subtitle } = getHeaderContent();

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gray-50 dark:bg-gray-900 relative overflow-hidden transition-colors duration-500">
       {/* Background Elements */}
       <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-500/10 dark:bg-blue-500/20 rounded-full blur-[100px] animate-pulse" />
       <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-purple-500/10 dark:bg-purple-500/20 rounded-full blur-[100px] animate-pulse delay-700" />

       <div className="w-full max-w-5xl bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl overflow-hidden grid md:grid-cols-2 relative z-10 min-h-[600px] animate-scale-up border border-gray-100 dark:border-gray-700/50">
          
          {/* Left Side - Visual / Brand */}
          <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-blue-600 to-indigo-700 text-white relative overflow-hidden">
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.1),_transparent)] opacity-40"></div>
             <div className="relative z-10">
                <div className="flex items-center gap-3 mb-8">
                   <div className="bg-white/20 backdrop-blur-md p-2.5 rounded-xl border border-white/10 shadow-lg">
                      <Brain className="w-8 h-8 text-white" />
                   </div>
                   <span className="text-2xl font-bold tracking-tight text-white">NutriPal AI</span>
                </div>
                <h2 className="text-5xl font-bold leading-[1.1] mb-6 tracking-tight">
                   {view === 'login' ? "Welcome back to your journey." : "Your new life starts here."}
                </h2>
                <p className="text-blue-100 text-lg font-medium leading-relaxed opacity-90 max-w-md">
                   {view === 'login' 
                     ? "Continue tracking your meals, analyzing macros, and achieving your goals with AI." 
                     : "Join thousands of users who are transforming their health with personalized AI coaching."}
                </p>
             </div>
             
             {/* Abstract Stats Visual - UPDATED to AI Insight */}
             <div className="relative z-10 mt-10 bg-white/10 backdrop-blur-xl rounded-3xl p-6 border border-white/10 shadow-2xl transform transition-all hover:scale-[1.02] duration-500">
                 <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center shadow-lg shrink-0">
                        <Sparkles className="w-6 h-6 text-white" />
                    </div>
                    <div>
                       <p className="text-xs font-bold text-purple-200 uppercase tracking-wider mb-1 flex items-center gap-1">
                           AI Insight <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                       </p>
                       <p className="text-sm font-medium text-white leading-snug opacity-95">
                           "You're consistently hitting your protein goals this week. Keep up the momentum!"
                       </p>
                    </div>
                 </div>
             </div>
             
             <div className="relative z-10 mt-8 flex items-center gap-2 text-xs font-medium text-blue-200/60">
                <Lock className="w-3 h-3" />
                Secure & Encrypted
             </div>
          </div>

          {/* Right Side - Form */}
          <div className="p-8 md:p-12 flex flex-col justify-center bg-white dark:bg-gray-800 relative">
             <div className="md:hidden mb-8 text-center">
                <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg shadow-blue-500/30"><Brain className="w-7 h-7 text-white" /></div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">NutriPal AI</h2>
             </div>

             <div className="max-w-sm mx-auto w-full">
                <div className="mb-8">
                    <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">{title}</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                    {subtitle}
                    </p>
                </div>

                {/* Form Fields */}
                <form onSubmit={handleSubmit} className="space-y-5">
                   {view === 'register' && <AppInput label="Full Name" name="name" icon={<User className="w-4 h-4" />} onChange={handleChange} value={form.name} required />}
                   
                   {view !== 'reset' && <AppInput label="Email Address" name="email" icon={<Mail className="w-4 h-4" />} onChange={handleChange} value={form.email} type="email" required />}
                   
                   {view === 'reset' && (
                       <AppInput label="Reset Code" name="token" icon={<KeyRound className="w-4 h-4" />} onChange={handleChange} value={form.token} placeholder="123456" required />
                   )}

                   {(view === 'login' || view === 'register' || view === 'reset') && (
                       <AppInput 
                            label={view === 'reset' ? 'New Password' : 'Password'} 
                            name={view === 'reset' ? 'newPassword' : 'password'} 
                            icon={<Lock className="w-4 h-4" />} 
                            onChange={handleChange} 
                            value={view === 'reset' ? form.newPassword : form.password} 
                            type={showPassword ? "text" : "password"} 
                            required 
                            rightElement={
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-gray-400 hover:text-blue-600 transition-colors focus:outline-none p-1">
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            }
                       />
                   )}
                   
                   {view === 'login' && (
                       <div className="flex justify-end">
                           <button type="button" onClick={() => setView('forgot')} className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                               Forgot Password?
                           </button>
                       </div>
                   )}
                   
                   {view === 'register' && (
                    <div className="animate-fade-in space-y-5">
                        <div className="grid grid-cols-3 gap-3">
                            <AppInput label="Age" name="age" onChange={handleChange} value={form.age} type="number" required noIcon />
                            <AppInput label="Ht (cm)" name="height" onChange={handleChange} value={form.height} type="number" required noIcon />
                            <AppInput label="Wt (kg)" name="weight" onChange={handleChange} value={form.weight} type="number" required noIcon />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <AppSelect label="Gender" name="gender" value={form.gender} onChange={handleChange}>
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="other">Other</option>
                            </AppSelect>
                            <AppSelect label="Diet Preference" name="diet" value={form.diet} onChange={handleChange}>
                                <option value="none">None</option>
                                <option value="vegan">Vegan</option>
                                <option value="keto">Keto</option>
                                <option value="paleo">Paleo</option>
                            </AppSelect>
                        </div>
                    </div>
                   )}

                   <button type="submit" disabled={isLoading} className="w-full p-3.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all transform active:scale-[0.98] disabled:opacity-70 flex justify-center items-center group mt-2 text-sm">
                    {isLoading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : (
                        <span className="flex items-center gap-2">
                            {view === 'login' ? 'Sign In' : view === 'register' ? 'Get Started' : view === 'forgot' ? 'Send Code' : 'Reset Password'} 
                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </span>
                    )}
                   </button>
                </form>
                
                {/* Social Logins Mockup */}
                {view === 'login' && (
                    <div className="mt-6">
                        <div className="relative mb-6">
                            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200 dark:border-gray-700"></div></div>
                            <div className="relative flex justify-center text-sm"><span className="px-2 bg-white dark:bg-gray-800 text-gray-500">Or continue with</span></div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <button className="flex items-center justify-center px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm font-medium text-gray-700 dark:text-gray-300 w-full">
                                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                </svg>
                                Google
                            </button>
                             <button className="flex items-center justify-center px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm font-medium text-gray-700 dark:text-gray-300 w-full">
                                <svg className="w-4 h-4 mr-2 text-black dark:text-white" viewBox="0 0 384 512" fill="currentColor">
                                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5c0 66.2 23.9 122.2 70.7 191.5 18.8 29.8 49.7 67.5 82.7 67.5 24.7 0 39.2-15.2 76.8-15.2 37.6 0 46.9 15.2 76.8 15.2 28 0 53.5-32.8 76.8-67.5 13.4-19.9 28.3-49.1 28.3-49.1-66.2-28.6-66.2-92.2-66.2-92.2zM220.3 83c27.8-29.8 49.9-61.1 45.5-92.5-25.3 1.1-60.5 19.3-86.6 51.2-22.5 26.2-44.5 64.2-37.5 95.7 32.1 2.4 57.5-21.2 78.6-54.4z" />
                                </svg>
                                Apple
                            </button>
                        </div>
                    </div>
                )}

                {/* Footer Switch */}
                <div className="mt-8 text-center">
                   <p className="text-sm text-gray-500 dark:text-gray-400">
                      {view === 'login' ? "New to NutriPal?" : 
                       view === 'register' ? "Already a member?" : 
                       "Remember your password?"}
                      <button onClick={() => setView(view === 'login' ? 'register' : 'login')} className="ml-2 font-bold text-blue-600 dark:text-blue-400 hover:underline focus:outline-none">
                         {view === 'login' ? "Create account" : "Log in"}
                      </button>
                   </p>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
}

// --- 6. Profile & Settings Component ---
function ProfileSettings() {
  const { user, goals, updateProfile, updateGoals, theme, setTheme, handleDeleteAccount } = useContext(AppContext);
  const [profile, setProfile] = useState(user);
  const [goalData, setGoalData] = useState(goals);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(user?.photo || null);

  // Sync state if user prop changes
  useEffect(() => {
    if(user) {
        setProfile(user);
        setPhotoPreview(user.photo);
    }
    if(goals) setGoalData(goals);
  }, [user, goals]);

  const handleProfileChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handlePhotoChange = (e) => {
      const file = e.target.files[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              setPhotoPreview(reader.result);
              setProfile({ ...profile, photo: reader.result }); // Simulate photo update
          };
          reader.readAsDataURL(file);
      }
  };

  const handleGoalChange = (e) => {
    setGoalData({ ...goalData, [e.target.name]: e.target.value });
  };
  
  const handleProfileSave = () => {
    updateProfile(profile);
  };
  
  const handleGoalSave = () => {
    updateGoals(goalData);
  };

  const onConfirmDelete = async () => {
    try {
      await handleDeleteAccount();
      setShowDeleteModal(false);
    } catch (err) {
      console.error('Failed to delete account', err);
    }
  };


  return (
    <>
      <div className="max-w-4xl mx-auto space-y-8 pb-16 lg:pb-0">
        
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 transition-shadow hover:shadow-lg">
          <div className="flex items-center justify-between mb-6">
             <h3 className="text-3xl font-semibold tracking-tight text-gray-900 dark:text-white">My Profile</h3>
             <div className="relative group">
                 {photoPreview ? (
                     <img src={photoPreview} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-blue-500" />
                 ) : (
                     <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-2xl">
                         {profile?.name?.charAt(0) || 'U'}
                     </div>
                 )}
                 <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-1 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-sm">
                     <Camera className="w-3 h-3" />
                     <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                 </label>
             </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AppInput label="Name" name="name" value={profile.name} onChange={handleProfileChange} noIcon={true} />
            <AppInput label="Email" name="email" value={profile.email} onChange={handleProfileChange} type="email" noIcon={true} />
            <AppInput label="Age" name="age" value={profile.age} onChange={handleProfileChange} type="number" noIcon={true} />
            <AppInput label="Height (cm)" name="height" value={profile.height} onChange={handleProfileChange} type="number" noIcon={true} />
            <AppInput label="Weight (kg)" name="weight" value={profile.weight} onChange={handleProfileChange} type="number" noIcon={true} />
            <AppSelect label="Gender" name="gender" value={profile.gender || 'female'} onChange={handleProfileChange}>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other / Prefer not to say</option>
            </AppSelect>
            <AppSelect label="Activity Level" name="activityLevel" value={profile.activityLevel} onChange={handleProfileChange}>
              <option value="sedentary">Sedentary</option>
              <option value="light">Light Activity</option>
              <option value="moderate">Moderate Activity</option>
              <option value="active">Active</option>
              <option value="very_active">Very Active</option>
            </AppSelect>
          </div>
          <button onClick={handleProfileSave} className="mt-8 px-5 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-blue-700 shadow-md transition-all duration-300 transform hover:-translate-y-0.5">Save Profile</button>
        </div>
        
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 transition-shadow hover:shadow-lg">
          <h3 className="text-3xl font-semibold tracking-tight mb-4 text-gray-900 dark:text-white">My Goals</h3>
          <p className="text-sm text-gray-500 dark:text-gray-300 mb-6">You can manually adjust your nutrition goals here. Be careful, as these are normally auto-calculated.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <AppInput label="Calories (kcal)" name="calories" value={goalData.calories} onChange={handleGoalChange} type="number" noIcon={true} />
            <AppInput label="Protein (g)" name="protein" value={goalData.protein} onChange={handleGoalChange} type="number" noIcon={true} />
            <AppInput label="Carbs (g)" name="carbs" value={goalData.carbs} onChange={handleGoalChange} type="number" noIcon={true} />
            <AppInput label="Fat (g)" name="fat" value={goalData.fat} onChange={handleGoalChange} type="number" noIcon={true} />
          </div>
          <button onClick={handleGoalSave} className="mt-8 px-5 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-blue-700 shadow-md transition-all duration-3AF transform hover:-translate-y-0.5">Save Goals</button>
        </div>
        
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 transition-shadow hover:shadow-lg">
          <h3 className="text-3xl font-semibold tracking-tight mb-6 text-gray-900 dark:text-white">App Settings</h3>
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-700 dark:text-gray-200">Dark Mode</span>
            <button 
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} 
              className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${theme === 'dark' ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`}
            >
              <span
                className={`inline-block w-4 h-4 transform transition-transform bg-white rounded-full ${theme === 'dark' ? 'translate-x-6' : 'translate-x-1'}`}
              />
            </button>
          </div>
        </div>

        {/* --- NEW: Danger Zone --- */}
        <div className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-md border border-red-300 dark:border-red-700 transition-shadow hover:shadow-lg">
          <h3 className="text-3xl font-semibold tracking-tight mb-4 text-red-600 dark:text-red-500">Danger Zone</h3>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">This action is permanent and cannot be undone. All your meal data, goals, and profile information will be deleted.</p>
          <button 
            onClick={() => setShowDeleteModal(true)}
            className="px-5 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 shadow-md transition-all duration-300 transform hover:-translate-y-0.5"
          >
            Delete My Account
          </button>
        </div>
      </div>
      
      {showDeleteModal && (
        <ConfirmationModal
          title="Delete Account"
          message="Are you sure you want to delete your account? This action is permanent and all your data will be lost."
          onConfirm={onConfirmDelete}
          onCancel={() => setShowDeleteModal(false)}
        />
      )}
    </>
  );
}

// --- Helper Components ---
function BackgroundAnimation() {
  const { theme } = useContext(AppContext);
  return (
    <div className={`fixed inset-0 w-full h-full -z-10 overflow-hidden ${theme === 'light' ? 'bg-gray-50' : 'bg-gray-900'}`}>
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-300/20 dark:bg-blue-900/20 blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-purple-300/20 dark:bg-purple-900/20 blur-[120px] animate-pulse delay-1000"></div>
    </div>
  );
}

function AppInput({ label, name, value, onChange, type = 'text', placeholder = '', required = false, icon, noIcon = false, rightElement = null }) {
  return (
    <div>
      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide ml-1">{label}</label>
      <div className="relative group">
        {!noIcon && <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-blue-600 transition-colors">{icon}</div>}
        <input
          type={type} name={name} value={value} onChange={onChange} placeholder={placeholder} required={required}
          className={`w-full py-3 ${noIcon ? 'px-4' : 'pl-10'} ${rightElement ? 'pr-10' : 'pr-4'} bg-white dark:bg-gray-800/50 border border-gray-300 dark:border-gray-600 rounded-xl text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all shadow-sm`}
        />
        {rightElement && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                {rightElement}
            </div>
        )}
      </div>
    </div>
  );
}

function AppSelect({ label, name, value, onChange, children }) {
   return (
    <div>
      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wide ml-1">{label}</label>
      <div className="relative">
          <select name={name} value={value} onChange={onChange} className="w-full py-3 pl-4 pr-10 bg-white dark:bg-gray-800/50 border border-gray-300 dark:border-gray-600 rounded-xl text-sm text-gray-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all shadow-sm appearance-none">
            {children}
          </select>
          <ChevronDown className="absolute right-4 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}

function GoalInput({ label, name, value, onChange, unit, color = 'blue' }) {
    const colors = {
        blue: 'focus:ring-blue-500 bg-blue-50 text-blue-700',
        emerald: 'focus:ring-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300',
        amber: 'focus:ring-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300',
        rose: 'focus:ring-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-300',
    };
    return (
        <div>
           <label className={`block text-xs font-bold uppercase mb-2 ${color === 'blue' ? 'text-gray-500' : `text-${color}-600 dark:text-${color}-400`}`}>{label}</label>
           <div className="relative">
               <input type="number" name={name} value={value} onChange={onChange} className={`w-full p-4 rounded-2xl border-none focus:ring-2 font-mono text-xl ${colors[color] || colors.blue}`} />
               <span className="absolute right-4 top-5 text-xs font-bold opacity-50">{unit}</span>
           </div>
        </div>
    )
}

function MacroProgressCard({ name, value, goal, icon: Icon, color, bg, barBg }) {
  const progress = Math.min((value / goal) * 100, 100);
  return (
    <div className="group bg-gray-50 dark:bg-gray-700/30 p-4 rounded-2xl border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition-all">
      <div className="flex justify-between items-end mb-3">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${barBg}`}><Icon className={`w-4 h-4 ${color}`} /></div>
          <span className="font-bold text-gray-700 dark:text-gray-200 text-sm">{name}</span>
        </div>
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
            <span className={`text-sm font-black ${color}`}>{Math.round(value)}</span> / {goal}g
        </div>
      </div>
      <div className={`w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden`}>
        <div className={`h-full rounded-full ${bg} transition-all duration-1000 ease-out group-hover:opacity-80`} style={{ width: `${progress}%` }}></div>
      </div>
    </div>
  );
}

function MealCard({ meal, onDelete, onEdit }) {
  return (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 hover:border-blue-200 dark:hover:border-blue-800 transition-all group hover:shadow-md">
      <div className="flex items-center gap-4">
          <div className="bg-blue-50 dark:bg-gray-700 p-2.5 rounded-xl text-blue-500 dark:text-gray-400 group-hover:bg-blue-500 group-hover:text-white transition-colors">
             {meal.type === 'breakfast' ? <Sun className="w-5 h-5" /> :
              meal.type === 'lunch' ? <Utensils className="w-5 h-5" /> :
              meal.type === 'dinner' ? <Moon className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="font-bold text-gray-900 dark:text-white text-sm">{meal.name}</h4>
            <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                <span className="font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded-md">{meal.calories} kcal</span>
                <span>P: {meal.protein}g</span>
                <span className="hidden sm:inline">C: {meal.carbs}g</span>
            </div>
          </div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={onEdit} className="p-2 text-gray-300 hover:text-blue-500 hover:bg-blue-100 dark:hover:text-blue-400 dark:hover:bg-gray-700 transition-colors" aria-label="Edit meal">
            <Edit className="w-4 h-4" />
        </button>
        <button onClick={onDelete} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-100 dark:hover:text-red-400 dark:hover:bg-gray-700 transition-colors" aria-label="Delete meal">
            <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function AddMealModal({ onClose, selectedDate, mode, mealData }) {
  const { addMeal, handleUpdateMeal } = useContext(AppContext);
  const [form, setForm] = useState({ 
      name: mealData?.name || '', 
      calories: mealData?.calories || '', 
      protein: mealData?.protein || '', 
      carbs: mealData?.carbs || '', 
      fat: mealData?.fat || '', 
      type: mealData?.type || 'snack' 
  });
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Create date as UTC by appending 'T00:00:00Z' to match backend expectation
    const utcDate = new Date(selectedDate + 'T00:00:00Z');
    
    const newMeal = { 
        name: form.name, 
        calories: parseInt(form.calories) || 0, 
        protein: parseInt(form.protein) || 0, 
        carbs: parseInt(form.carbs) || 0, 
        fat: parseInt(form.fat) || 0, 
        type: form.type, 
        date: utcDate.toISOString() 
    };
    
    if (mode === 'edit' && mealData) {
        await handleUpdateMeal(mealData.id, newMeal);
    } else {
        await addMeal(newMeal);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-[2rem] shadow-2xl w-full max-w-md p-6 space-y-6 animate-scale-up border border-gray-100 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center border-b dark:border-gray-700 pb-4">
          <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">{mode === 'edit' ? 'Edit Meal' : 'Add Meal'}</h3>
          <button onClick={onClose} className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <AppInput label="Food Name" name="name" value={form.name} onChange={handleChange} placeholder="e.g., Avocado Toast" required />
          <div className="grid grid-cols-2 gap-4">
            <AppInput label="Calories" name="calories" value={form.calories} onChange={handleChange} placeholder="350" type="number" required />
            <AppSelect label="Meal Type" name="type" value={form.type} onChange={handleChange}>
              <option value="breakfast">Breakfast</option><option value="lunch">Lunch</option><option value="dinner">Dinner</option><option value="snack">Snack</option>
            </AppSelect>
          </div>
          <div className="p-5 bg-gray-50 dark:bg-gray-700/30 rounded-2xl border border-gray-100 dark:border-gray-700/50">
              <p className="text-xs font-bold text-gray-400 uppercase mb-3 tracking-wider">Macros (Optional)</p>
              <div className="grid grid-cols-3 gap-3">
                {['Protein', 'Carbs', 'Fat'].map(macro => (
                    <div key={macro} className="text-center">
                        <input type="number" name={macro.toLowerCase()} value={form[macro.toLowerCase()]} onChange={handleChange} placeholder="0" className="w-full p-2.5 text-center text-sm font-bold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500" />
                        <span className="text-[10px] font-bold text-gray-400 mt-1.5 block uppercase">{macro} (g)</span>
                    </div>
                ))}
              </div>
          </div>
          <button type="submit" className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-500/20 transition-all active:scale-95">{mode === 'edit' ? 'Save Changes' : 'Add Entry'}</button>
        </form>
      </div>
    </div>
  );
}

// --- NEW: Confirmation Modal ---
function ConfirmationModal({ title, message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/30 dark:bg-black/50 z-50 flex items-center justify-center p-4" onClick={onCancel}>
      <div
        className="bg-white dark:bg-gray-800 rounded-xl shadow-lg w-full max-w-md animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h3>
            </div>
          </div>
          <p className="text-gray-600 dark:text-gray-300 mt-4">{message}</p>
        </div>
        <div className="p-4 flex justify-end gap-3 bg-gray-50 dark:bg-gray-800/50 rounded-b-xl">
           <button 
             onClick={onCancel} 
             className="px-5 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
           >
             Cancel
           </button>
           <button 
             onClick={onConfirm} 
             className="px-5 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 shadow transition-colors"
           >
             Delete
           </button>
        </div>
      </div>
    </div>
  );
}

function NotificationBanner({ message, type, onClose }) {
  const styles = {
    success: 'bg-emerald-500 text-white shadow-emerald-500/30',
    error: 'bg-red-500 text-white shadow-red-500/30',
    info: 'bg-blue-500 text-white shadow-blue-500/30',
  };
  return (
    <div className={`fixed top-6 right-6 z-[100] px-6 py-4 rounded-2xl shadow-xl flex items-center gap-4 animate-slide-in-right ${styles[type] || styles.info}`}>
      <div className="bg-white/20 p-1.5 rounded-full">{type === 'success' ? <CheckCircle className="w-5 h-5" /> : type === 'error' ? <X className="w-5 h-5" /> : <Bell className="w-5 h-5" />}</div>
      <p className="font-bold text-sm tracking-wide">{message}</p>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
    </div>
  );
}