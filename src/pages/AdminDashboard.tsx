import { useState, useEffect } from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged, signOut, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { LayoutDashboard, BookOpen, Megaphone, Code, CreditCard, LogOut, Loader2, Lock } from 'lucide-react';
import ManageCourses from './admin/ManageCourses';
import ManageAnnouncements from './admin/ManageAnnouncements';
import ManageScripts from './admin/ManageScripts';
import ManagePayments from './admin/ManagePayments';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accessKey, setAccessKey] = useState('');
  const [keyValid, setKeyValid] = useState(false);
  const [authError, setAuthError] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if key was previously entered in this session
    if (sessionStorage.getItem('adminAccessKey') === 'Sitpaw509') {
      setKeyValid(true);
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setLoading(false);
        setIsAdmin(false);
        return;
      }
      
      if (user.email === 'germainprince49@gmail.com') {
        setIsAdmin(true);
        setKeyValid(true); // Auto valid if already logged in as super admin
        setLoading(false);
        return;
      }
      
      try {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (adminDoc.exists()) {
          setIsAdmin(true);
          setKeyValid(true);
        } else {
          setIsAdmin(false);
        }
      } catch (err) {
        setIsAdmin(false);
      }
      setLoading(false);
    });
    
    return () => unsubscribe();
  }, []);

  const handleKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (accessKey === 'Sitpaw509') {
      setKeyValid(true);
      sessionStorage.setItem('adminAccessKey', 'Sitpaw509');
      // Prompt Google Auth for Firebase rules permissions
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
      } catch (error) {
        console.error('Login error', error);
        setAuthError('Erreur de connexion avec Google.');
      }
    } else {
      setAuthError('Clé incorrecte');
    }
  };

  const handleLogout = async () => {
    sessionStorage.removeItem('adminAccessKey');
    await signOut(auth);
    navigate('/');
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>;
  }

  // If they are not admin OR haven't entered the key yet
  if (!isAdmin || !keyValid) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center px-4">
        <div className="bg-slate-900 border border-white/10 p-8 rounded-3xl w-full max-w-md shadow-2xl text-center">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-primary/20">
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Espace Restreint</h1>
          <p className="text-slate-400 mb-8">Veuillez entrer la clé d'accès pour administrer le site.</p>
          
          <form onSubmit={handleKeySubmit} className="flex flex-col gap-4">
            <input 
              type="password" 
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              placeholder="Clé d'accès..."
              className="w-full bg-slate-950 border border-white/10 rounded-xl p-4 text-white text-center focus:outline-none focus:border-primary transition"
            />
            {authError && <p className="text-red-400 text-sm">{authError}</p>}
            <button 
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 px-4 rounded-xl transition duration-200"
            >
              Accéder au Panneau
            </button>
          </form>
          
          <Link to="/" className="inline-block mt-6 text-sm text-primary hover:text-primary/80 transition">
            &larr; Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  const tabs = [
    { name: 'Formations', path: '/admin', icon: BookOpen },
    { name: 'Paiements', path: '/admin/paiements', icon: CreditCard },
    { name: 'Annonces', path: '/admin/annonces', icon: Megaphone },
    { name: 'Scripts', path: '/admin/scripts', icon: Code },
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 border-r border-white/10 shrink-0">
        <div className="p-6 border-b border-white/10 flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center font-bold text-white text-sm">N</div>
          <span className="text-lg font-bold text-white">Admin Panel</span>
        </div>
        <nav className="p-4 space-y-2">
          {tabs.map((tab) => {
            const isActive = location.pathname === tab.path || (tab.path !== '/admin' && location.pathname.startsWith(tab.path));
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition ${isActive ? 'bg-primary text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.name}</span>
              </Link>
            );
          })}
          
          <div className="pt-4 mt-4 border-t border-white/10">
            <button 
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition text-red-400 hover:bg-red-500/10 w-full text-left"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Déconnexion</span>
            </button>
            <Link to="/" className="block mt-4 text-center text-sm text-slate-500 hover:text-white">Retour au site</Link>
          </div>
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        <Routes>
          <Route path="/" element={<ManageCourses />} />
          <Route path="/paiements" element={<ManagePayments />} />
          <Route path="/annonces" element={<ManageAnnouncements />} />
          <Route path="/scripts" element={<ManageScripts />} />
        </Routes>
      </main>
    </div>
  );
}
