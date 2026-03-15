
// Added missing React and hook imports to resolve errors on lines 8, 9, 10, 11, 13, 26, 28, 33, 47, and 78
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot, setDoc, collection, getDoc } from 'firebase/firestore';
import { auth, db, signInWithGoogle, logOut } from './firebase';
import { DailySummary } from './types';
import BMICalculator from './components/BMICalculator';
import CalorieTracker from './components/CalorieTracker';
import StatsDashboard from './components/StatsDashboard';
import { INITIAL_FOOD_DATABASE } from './constants';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'track' | 'stats' | 'bmi'>('track');
  const [isSaved, setIsSaved] = useState(true);
  const [lastSync, setLastSync] = useState<string>(new Date().toLocaleTimeString());
  
  const didMountRef = useRef(false);

  // Helper to get local YYYY-MM-DD date string
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [currentDate, setCurrentDate] = useState<string>(getTodayDateString());
  const [weight, setWeight] = useState<number>(70);
  const [history, setHistory] = useState<DailySummary[]>([]);

  // 1. Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Firestore Sync
  useEffect(() => {
    if (!user) {
      setHistory([]);
      setWeight(70);
      return;
    }

    // Sync Weight
    const weightDoc = doc(db, 'users', user.uid);
    const unsubWeight = onSnapshot(weightDoc, (docSnap) => {
      if (docSnap.exists()) {
        setWeight(docSnap.data().weight);
      } else {
        // Try to migrate from localStorage if first time
        const localWeight = localStorage.getItem('leanbulk_weight');
        if (localWeight) {
          const w = parseFloat(localWeight);
          setWeight(w);
          setDoc(weightDoc, { uid: user.uid, weight: w, updatedAt: new Date().toISOString() });
        }
      }
    });

    // Sync History (Summaries)
    const summariesCol = collection(db, 'users', user.uid, 'summaries');
    const unsubHistory = onSnapshot(summariesCol, (querySnap) => {
      const summaries: DailySummary[] = [];
      querySnap.forEach((doc) => {
        summaries.push(doc.data() as DailySummary);
      });
      
      if (summaries.length > 0) {
        setHistory(summaries);
      } else {
        // Try to migrate from localStorage if first time
        const localHistory = localStorage.getItem('leanbulk_history');
        if (localHistory) {
          try {
            const parsed = JSON.parse(localHistory);
            if (Array.isArray(parsed)) {
              setHistory(parsed);
              parsed.forEach(summary => {
                setDoc(doc(db, 'users', user.uid, 'summaries', summary.date), {
                  ...summary,
                  updatedAt: new Date().toISOString()
                });
              });
            }
          } catch (e) {
            console.error("Migration error", e);
          }
        }
      }
    });

    return () => {
      unsubWeight();
      unsubHistory();
    };
  }, [user]);

  const handleFirestoreError = (error: any, operation: string, path: string) => {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      },
      operationType: operation,
      path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  };

  const handleUpdateSummary = async (updatedSummary: DailySummary) => {
    if (!user) return;
    
    setIsSaved(false);
    const path = `users/${user.uid}/summaries/${updatedSummary.date}`;
    try {
      const summaryDoc = doc(db, 'users', user.uid, 'summaries', updatedSummary.date);
      await setDoc(summaryDoc, {
        ...updatedSummary,
        updatedAt: new Date().toISOString()
      });
      setLastSync(new Date().toLocaleTimeString());
      setIsSaved(true);
    } catch (e) {
      handleFirestoreError(e, 'write', path);
    }
  };

  const handleUpdateWeight = async (newWeight: number) => {
    setWeight(newWeight);
    if (!user) return;
    
    setIsSaved(false);
    const path = `users/${user.uid}`;
    try {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        weight: newWeight,
        updatedAt: new Date().toISOString()
      });
      setLastSync(new Date().toLocaleTimeString());
      setIsSaved(true);
    } catch (e) {
      handleFirestoreError(e, 'write', path);
    }
  };

  const currentSummary = useMemo((): DailySummary => {
    const found = history.find(h => h.date === currentDate);
    if (found) return found;
    return {
      date: currentDate,
      caloriesBurned: 0,
      logs: []
    };
  }, [history, currentDate]);

  const todayProtein = useMemo(() => {
    return currentSummary.logs.reduce((acc, l) => {
      const food = INITIAL_FOOD_DATABASE.find(f => f.id === l.foodId);
      return acc + (food ? food.protein * l.quantity : 0);
    }, 0);
  }, [currentSummary.logs]);

  const isBuildingMuscle = todayProtein >= weight;

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin text-4xl">🚀</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-8 text-center border border-gray-100">
          <div className="text-6xl mb-6">🚀</div>
          <h1 className="text-3xl font-black tracking-tighter mb-2">LEANBULK</h1>
          <p className="text-gray-500 mb-8 font-medium">Your personal calorie & workout tracker. Sign in to start your journey.</p>
          <button 
            onClick={signInWithGoogle}
            className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black uppercase tracking-wider hover:bg-indigo-700 transition-all shadow-lg flex items-center justify-center gap-3"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-6 h-6 bg-white rounded-full p-1" alt="Google" />
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 md:pb-8 bg-gray-50">
      <header className="bg-indigo-700 text-white pt-6 pb-16 px-6 shadow-lg relative z-0">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-black tracking-tighter flex items-center gap-2">
                  <span className="text-3xl">🚀</span> LEANBULK
                </h1>
                <button 
                  onClick={logOut}
                  className="text-[10px] bg-white/10 hover:bg-white/20 px-2 py-1 rounded-lg border border-white/20 font-bold uppercase tracking-widest"
                >
                  Sign Out
                </button>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-indigo-200 text-[10px] font-bold uppercase tracking-widest">
                  {user.displayName || 'User'}
                </p>
                <div className="flex items-center gap-1">
                  {isSaved ? (
                    <span className="text-[8px] bg-green-500/20 text-green-300 border border-green-500/30 px-1.5 py-0.5 rounded uppercase font-bold">
                      Cloud Synced • {lastSync}
                    </span>
                  ) : (
                    <span className="text-[8px] bg-orange-500/20 text-orange-300 border border-orange-500/30 px-1.5 py-0.5 rounded animate-pulse uppercase font-bold">
                      Syncing...
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex gap-2">
                <div className="flex flex-col items-end">
                   <span className="text-[9px] font-black text-indigo-300 uppercase">Weight</span>
                   <div className="flex items-center bg-indigo-800 rounded-lg px-2 py-1 border border-indigo-500">
                     <input 
                       type="number" 
                       value={weight} 
                       onChange={(e) => handleUpdateWeight(parseFloat(e.target.value) || 0)}
                       className="bg-transparent text-white w-10 font-bold text-sm outline-none text-right"
                     />
                     <span className="text-[10px] text-indigo-300 font-bold ml-1">kg</span>
                   </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[9px] font-black text-indigo-300 uppercase">Date</span>
                  <input
                    type="date"
                    value={currentDate}
                    onChange={(e) => setCurrentDate(e.target.value)}
                    className="bg-indigo-800 text-white border border-indigo-500 rounded-lg px-2 py-1 text-xs outline-none cursor-pointer font-bold h-[28px]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className={`mt-4 p-3 rounded-xl border flex items-center justify-between transition-all duration-500 ${isBuildingMuscle ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
            <div className="flex items-center gap-3">
              <span className="text-xl">{isBuildingMuscle ? '💪' : '⚠️'}</span>
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider ${isBuildingMuscle ? 'text-green-400' : 'text-red-400'}`}>
                  Goal: {weight}g Protein
                </p>
                <p className="font-bold text-sm leading-none mt-1">
                  {isBuildingMuscle ? 'Anabolic State' : 'Inadequate Protein'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-indigo-300 font-bold uppercase">Today's Intake</p>
              <p className={`text-lg font-black ${isBuildingMuscle ? 'text-green-400' : 'text-red-400'}`}>
                {todayProtein.toFixed(1)}g
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 -mt-8 relative z-10">
        <div className="bg-white p-1.5 rounded-2xl shadow-xl border border-gray-100 flex gap-1 mb-8">
          <button
            onClick={() => setActiveTab('track')}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'track' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            Daily Log
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'stats' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            Insights
          </button>
          <button
            onClick={() => setActiveTab('bmi')}
            className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all ${
              activeTab === 'bmi' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:bg-gray-50'
            }`}
          >
            Fitness
          </button>
        </div>

        <div className="min-h-[60vh]">
          {activeTab === 'track' && (
            <CalorieTracker
              currentDate={currentDate}
              summary={currentSummary}
              onUpdateSummary={handleUpdateSummary}
            />
          )}
          {activeTab === 'stats' && <StatsDashboard history={history} />}
          {activeTab === 'bmi' && <BMICalculator />}
        </div>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 md:hidden p-4 z-50">
        <div className="flex justify-around items-center">
            <button onClick={() => setActiveTab('track')} className={`flex flex-col items-center gap-1 ${activeTab === 'track' ? 'text-indigo-600' : 'text-gray-400'}`}>
                <span className="text-2xl">🍱</span>
                <span className="text-[10px] font-black uppercase tracking-tighter">Diary</span>
            </button>
            <button onClick={() => setActiveTab('stats')} className={`flex flex-col items-center gap-1 ${activeTab === 'stats' ? 'text-indigo-600' : 'text-gray-400'}`}>
                <span className="text-2xl">📈</span>
                <span className="text-[10px] font-black uppercase tracking-tighter">Stats</span>
            </button>
            <button onClick={() => setActiveTab('bmi')} className={`flex flex-col items-center gap-1 ${activeTab === 'bmi' ? 'text-indigo-600' : 'text-gray-400'}`}>
                <span className="text-2xl">💪</span>
                <span className="text-[10px] font-black uppercase tracking-tighter">Fitness</span>
            </button>
        </div>
      </footer>
    </div>
  );
};

export default App;
