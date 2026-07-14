import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import Dashboard from './pages/Dashboard';
import LogInteraction from './pages/LogInteraction';
import Auth from './pages/Auth';
import { authSuccess, logout } from './store/authSlice';
import { setCurrentPage } from './store/uiSlice';
import { initEditMode, clearForm } from './store/interactionSlice';
import { LogOut, Stethoscope, PlusCircle, LayoutDashboard } from 'lucide-react';

export default function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector(state => state.auth);
  const { currentPage, authView } = useSelector(state => state.ui);
  const { editInteraction } = useSelector(state => state.interaction);

  useEffect(() => {
    if (token) {
      fetch('http://localhost:8000/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      .then(res => {
        if (res.ok) return res.json();
        throw new Error('Session expired');
      })
      .then(data => {
        dispatch(authSuccess({ token, user: data }));
      })
      .catch(() => {
        dispatch(logout());
      });
    }
  }, [token, dispatch]);

  const handleLoginSuccess = (newToken, userData) => {
    dispatch(authSuccess({ token: newToken, user: userData }));
    dispatch(setCurrentPage('dashboard'));
  };

  const handleLogout = () => {
    dispatch(logout());
  };

  const handleEditInit = (item) => {
    dispatch(initEditMode(item));
    dispatch(setCurrentPage('log-interaction'));
  };

  const handleLogSuccess = () => {
    dispatch(clearForm());
    dispatch(setCurrentPage('dashboard'));
  };

  if (!user) {
    return (
      <Auth 
        view={authView} 
        onAuthSuccess={handleLoginSuccess} 
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-gray-900 flex flex-col font-sans">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="bg-blue-50 p-2 rounded-xl border border-blue-100">
            <Stethoscope className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold bg-gradient-to-r from-gray-950 to-blue-700 bg-clip-text text-transparent">
              HCP Interaction Portal
            </h1>
            <p className="text-[10px] text-gray-500 tracking-wider uppercase font-semibold">AI-Powered CRM</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl border border-gray-200">
          <button
            onClick={() => {
              dispatch(clearForm());
              dispatch(setCurrentPage('dashboard'));
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              currentPage === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </button>
          <button
            onClick={() => {
              dispatch(clearForm());
              dispatch(setCurrentPage('log-interaction'));
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              currentPage === 'log-interaction' && !editInteraction
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/10'
                : 'text-gray-600 hover:text-gray-900 hover:bg-white/60'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Log Interaction
          </button>
        </nav>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold text-gray-800">{user.username}</p>
            <p className="text-xs text-gray-500">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-all"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6 lg:p-8">
        {currentPage === 'dashboard' ? (
          <Dashboard 
            token={token} 
            onNavToLog={() => {
              dispatch(clearForm());
              dispatch(setCurrentPage('log-interaction'));
            }}
            onEditInteraction={handleEditInit}
          />
        ) : (
          <LogInteraction 
            token={token} 
            onLogSuccess={handleLogSuccess} 
          />
        )}
      </main>

      <footer className="py-4 text-center text-[10px] text-gray-400 bg-gray-50/50 mt-8 border-t border-gray-100">
        &copy; {new Date().getFullYear()} AI-First CRM. Active Workspace Session.
      </footer>
    </div>
  );
}
