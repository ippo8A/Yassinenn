import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, Briefcase, FileText, Settings, LogOut, CheckCircle, 
  Clock, Activity, MessageSquare, Folder, Send, Image as ImageIcon, Menu, XCircle, Moon, Sun
} from 'lucide-react';
import { io } from 'socket.io-client';

const DeveloperDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [socket, setSocket] = useState(null);
  
  // Data State
  const [stats, setStats] = useState({ totalProjects: 0, activeProjects: 0, completedProjects: 0 });
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.body.classList.add('dark');
      setIsDark(true);
    }
  }, []);

  const toggleDarkMode = () => {
    if (isDark) {
      document.body.classList.remove('dark');
      localStorage.theme = 'light';
      setIsDark(false);
    } else {
      document.body.classList.add('dark');
      localStorage.theme = 'dark';
      setIsDark(true);
    }
  };

  // Kanban State
  const [kanbanTasks, setKanbanTasks] = useState([]);
  const [selectedProjectForKanban, setSelectedProjectForKanban] = useState(null);
  
  // Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [selectedChatProject, setSelectedChatProject] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [chatOffset, setChatOffset] = useState(0);
  const [hasMoreChat, setHasMoreChat] = useState(true);

  const chatEndRef = React.useRef(null);
  const chatContainerRef = React.useRef(null);
  const fileInputRef = React.useRef(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, typingUsers]);

  useEffect(() => {
    if (token) {
      if (user?.role !== 'DEVELOPER') {
        window.location.href = '/admin'; // Basic redirect if not dev
        return;
      }
      setIsAuthenticated(true);
      fetchStats();
      fetchRequests();

      const newSocket = io('');
      newSocket.emit('join', user.id);
      setSocket(newSocket);
      
      return () => newSocket.close();
    } else {
        window.location.href = '/admin'; // Redirect to login
    }
  }, [token]);

  useEffect(() => {
    if (activeTab === 'requests') fetchRequests();
    if (selectedProjectForKanban) fetchTasks(selectedProjectForKanban.id);
  }, [activeTab, selectedProjectForKanban]);

  useEffect(() => {
    if (selectedChatProject) {
      if (socket) socket.emit("joinProjectRoom", selectedChatProject.id);
      fetchChatHistory(false);
    }
  }, [selectedChatProject, socket]);

  useEffect(() => {
    if (socket) {
      socket.on('userStatusChange', (users) => setOnlineUsers(users));

      socket.on('userTyping', (data) => {
        setTypingUsers(prev => ({ 
          ...prev, 
          [data.projectId ? `p_${data.projectId}` : `u_${data.userId}`]: true 
        }));
      });

      socket.on('userStopTyping', (data) => {
        setTypingUsers(prev => {
          const newState = { ...prev };
          delete newState[data.projectId ? `p_${data.projectId}` : `u_${data.userId}`];
          return newState;
        });
      });

      socket.on('newProjectMessage', (msg) => {
        const isCurrent = selectedChatProject && msg.projectId === selectedChatProject.id;
        if (isCurrent) {
          setChatMessages(prev => [...prev, msg]);
        } 
        
        if (msg.senderId !== user.id) {
          const audio = new Audio('/notification.ogg');
          audio.volume = 0.5;
          audio.play().catch(e => console.warn('Audio play failed:', e));

          if (!isCurrent) {
            setUnreadCounts(prev => ({ ...prev, [`p_${msg.projectId}`]: (prev[`p_${msg.projectId}`] || 0) + 1 }));
          }
        }
      });

      socket.on('taskUpdated', (data) => {
        if (selectedProjectForKanban && data.projectId === selectedProjectForKanban.id) {
          fetchTasks(selectedProjectForKanban.id);
        }
      });

      socket.on('newPrivateMessage', (msg) => {
        // Handle admin direct messages if needed
      });
    }
    return () => {
      if (socket) {
        ['userStatusChange', 'userTyping', 'userStopTyping', 'newProjectMessage', 'newPrivateMessage'].forEach(ev => socket.off(ev));
      }
    };
  }, [socket, selectedChatProject]);

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      setStats(res.data);
    } catch (error) { console.error("Failed to fetch stats", error); }
  };

  const fetchRequests = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/admin/requests', { headers: { Authorization: `Bearer ${token}` } });
      setRequests(res.data);
    } catch (error) { console.error("Failed to fetch projects", error); }
    finally { setIsLoading(false); }
  };

  const fetchChatHistory = async (loadMore = false) => {
    if (!selectedChatProject) return;
    try {
      const currentOffset = loadMore ? chatOffset : 0;
      const res = await axios.get(`/api/chat/project/${selectedChatProject.id}?limit=50&offset=${currentOffset}`, { headers: { Authorization: `Bearer ${token}` } });
      
      setHasMoreChat(res.data.length === 50);

      if (loadMore) {
        setChatMessages(prev => [...res.data, ...prev]);
        setChatOffset(prev => prev + 50);
      } else {
        setChatMessages(res.data);
        setChatOffset(50);
      }
    } catch (error) { console.error("Failed to fetch chat", error); }
  };

  const handleChatScroll = (e) => {
    if (e.target.scrollTop === 0 && hasMoreChat) {
      const oldScrollHeight = e.target.scrollHeight;
      fetchChatHistory(true).then(() => {
        setTimeout(() => {
          if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight - oldScrollHeight;
          }
        }, 0);
      });
    }
  };

  const fetchTasks = async (projectId) => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setKanbanTasks(res.data);
    } catch (error) { console.error("Failed to fetch tasks", error); }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      await axios.patch(`/api/tasks/${taskId}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (socket) {
        socket.emit("taskChange", { projectId: selectedProjectForKanban.id });
      }
      fetchTasks(selectedProjectForKanban.id);
    } catch (error) { console.error("Failed to update task status", error); }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!socket || !selectedChatProject) return;
    
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', {
        senderId: user.id,
        projectId: selectedChatProject.id
      });
    }

    clearTimeout(window.typingTimer);
    window.typingTimer = setTimeout(() => {
      setIsTyping(false);
      socket.emit('stopTyping', {
        senderId: user.id,
        projectId: selectedChatProject.id
      });
    }, 2000);
  };

  const handleSendMessage = async (e, fileUrl = null) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() && !fileUrl) return;
    if (!socket || !selectedChatProject) return;
    
    socket.emit('sendProjectMessage', {
      senderId: user.id,
      projectId: selectedChatProject.id,
      message: newMessage,
      fileUrl
    });
    setNewMessage('');
    setIsTyping(false);
    socket.emit('stopTyping', {
      senderId: user.id,
      projectId: selectedChatProject.id
    });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await axios.post('/api/chat/upload', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });
      handleSendMessage(null, res.data.fileUrl);
    } catch (error) {
      console.error("File upload failed", error);
      alert("Erreur lors de l'envoi du fichier");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/admin';
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-300 transition-colors duration-200">
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      <aside className={`w-64 bg-white dark:bg-dark-200 border-r border-slate-200 dark:border-slate-800/80 flex flex-col h-screen fixed left-0 top-0 z-50 transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-6 pb-2 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-extrabold tracking-tighter bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">YacineTech</h2>
            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 bg-slate-100 text-slate-500 dark:bg-dark-100 rounded-md">DEV</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-6 scrollbar-hide">
          <nav className="space-y-1.5">
            <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'overview' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}>
              <LayoutDashboard size={20} className="shrink-0" /> <span className="text-sm">Tableau de bord</span>
            </button>
            <button onClick={() => setActiveTab('requests')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'requests' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}>
              <Briefcase size={20} className="shrink-0" /> <span className="text-sm">Mes Projets</span>
            </button>
            <button 
              onClick={() => setActiveTab('chat')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'chat' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <div className="flex items-center space-x-3 overflow-hidden pr-2">
                <MessageSquare size={20} className="shrink-0" />
                <span className="text-sm truncate">Discussions Projet</span>
              </div>
              {Object.values(unreadCounts).reduce((a, b) => a + b, 0) > 0 && activeTab !== 'chat' && (
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse shrink-0 ring-2 ring-white dark:ring-dark-200"></span>
              )}
            </button>
          </nav>
        </div>
        <div className="mt-auto p-6 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button onClick={handleLogout} className="w-full flex items-center space-x-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-lg transition-colors font-medium">
            <LogOut size={20} /> <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <main className="md:ml-64 p-6 md:p-8 relative min-h-screen flex flex-col">
        {/* Top Navbar Header */}
        <header className="mb-8 flex justify-between items-center glass rounded-2xl p-4 sticky top-6 z-30">
          <div className="flex items-center space-x-4">
            <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-dark-100 rounded-xl transition-all">
              <Menu size={24} />
            </button>
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent truncate flex-1 min-w-0 max-w-[200px] md:max-w-none">
              {activeTab === 'overview' && "Vue d'ensemble"}
              {activeTab === 'requests' && "Mes Projets Assignés"}
              {activeTab === 'chat' && "Messagerie Projets"}
              {activeTab === 'kanban' && selectedProjectForKanban && `Kanban: ${selectedProjectForKanban.projectType}`}
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleDarkMode} 
              className="p-2.5 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-dark-100 dark:text-slate-400 dark:hover:text-primary rounded-xl transition-all"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            
            {/* User Profile Dropdown Placeholder */}
            <div className="hidden sm:flex items-center space-x-3 pl-4 border-l border-slate-200 dark:border-slate-700">
               <div className="flex flex-col text-right">
                  <span className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{user?.name || 'Développeur'}</span>
                  <span className="text-[10px] text-primary dark:text-primary-light font-medium uppercase tracking-wider">{user?.role || 'DEV'}</span>
               </div>
               <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-500 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white dark:ring-dark-300">
                  {(user?.name || 'D')[0].toUpperCase()}
               </div>
            </div>
          </div>
        </header>

        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">Total Projets</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalProjects}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <Briefcase size={20} />
                  </div>
                </div>
                <div className="flex items-center text-[10px] font-bold text-slate-500 bg-slate-100 dark:bg-dark-100 px-2 py-0.5 rounded-full w-fit">
                  Assignés à vous
                </div>
              </div>

              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">En Cours</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.activeProjects}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <Activity size={20} />
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-dark-100 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '65%' }}></div>
                </div>
              </div>

              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">Terminés</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.completedProjects}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <CheckCircle size={20} />
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-dark-100 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '100%' }}></div>
                </div>
              </div>
              
            </div>
            
            <div className="card">
              <h2 className="text-lg font-bold mb-4 flex items-center"><Clock size={20} className="mr-2 text-primary" /> Projets Récents</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type de Projet</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Délai</th>
                      <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.slice(0, 5).map(req => (
                      <tr key={req.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-dark-100/50 transition-colors">
                        <td className="py-4 px-4 font-medium text-slate-900 dark:text-white">{req.projectType}</td>
                        <td className="py-4 px-4 text-slate-500 text-sm">{req.deadline}</td>
                        <td className="py-4 px-4 text-right">
                          <button onClick={() => { setSelectedProjectForKanban(req); setActiveTab('kanban'); }} className="text-primary hover:text-indigo-700 dark:text-primary-light dark:hover:text-white transition-colors font-semibold text-sm inline-flex items-center justify-end"><Folder size={16} className="mr-1.5" /> Ouvrir Kanban</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
           </div>
         )}

         {activeTab === 'kanban' && selectedProjectForKanban && (
          <div className="space-y-6 animate-fadeInUp h-full">
            <div className="flex justify-between items-center bg-white dark:bg-dark-100 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-4">
                <button onClick={() => { setActiveTab('requests'); setSelectedProjectForKanban(null); }} className="p-2 hover:bg-slate-50 dark:hover:bg-dark-200 rounded-xl transition-colors">
                  <Activity size={20} className="text-slate-400" />
                </button>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">Tableau Kanban: {selectedProjectForKanban.projectType}</h2>
                  <p className="text-xs text-slate-500">Gérez vos tâches assignées</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 min-h-[500px]">
              {['todo', 'in-progress', 'review', 'done'].map((status) => (
                <div key={status} className="bg-slate-100/50 dark:bg-dark-100/30 rounded-2xl p-4 border border-slate-200/50 dark:border-slate-800/50">
                  <div className="flex items-center justify-between mb-4 px-2">
                    <h3 className="font-bold text-xs uppercase tracking-widest text-slate-500 flex items-center">
                      <div className={`w-2 h-2 rounded-full mr-2 ${status === 'todo' ? 'bg-slate-400' : status === 'in-progress' ? 'bg-blue-500' : status === 'review' ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
                      {status === 'todo' ? 'À faire' : status === 'in-progress' ? 'En cours' : status === 'review' ? 'Révision' : 'Terminé'}
                    </h3>
                    <span className="text-[10px] font-bold bg-white dark:bg-dark-100 px-2 py-0.5 rounded-full shadow-sm border border-slate-100 dark:border-slate-800">
                      {kanbanTasks.filter(t => t.status === status).length}
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    {kanbanTasks.filter(t => t.status === status).map(task => (
                      <div key={task.id} className="card p-4 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-600 transition-all duration-300 cursor-pointer group">
                        <div className="flex justify-between items-start mb-3">
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${task.priority === 'high' ? 'bg-red-50 text-red-600 border-red-200/50 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : task.priority === 'medium' ? 'bg-amber-50 text-amber-600 border-amber-200/50 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'}`}>
                            {task.priority === 'high' ? 'Urgent' : task.priority === 'medium' ? 'Standard' : 'Basse'}
                          </span>
                          <select 
                            value={task.status} 
                            onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                            className="text-[10px] bg-slate-50 dark:bg-dark-200 border-none outline-none cursor-pointer rounded px-1"
                          >
                            <option value="todo">À faire</option>
                            <option value="in-progress">En cours</option>
                            <option value="review">Revision</option>
                            <option value="done">Terminé</option>
                          </select>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800 dark:text-white">{task.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                        <div className="flex justify-between items-center pt-3 border-t border-slate-50 dark:border-slate-800/50">
                          <div className="flex items-center text-[10px] text-slate-400">
                             <Clock size={10} className="mr-1" /> {task.deadline || 'Sans délai'}
                          </div>
                        </div>
                      </div>
                    ))}
                    {kanbanTasks.filter(t => t.status === status).length === 0 && (
                      <div className="py-8 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vide</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {requests.map(req => (
              <div key={req.id} className="card p-6 border-l-4 border-primary">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold">{req.projectType}</h3>
                    <p className="text-slate-500 text-sm italic">Client: {req.name}</p>
                  </div>
                  <span className="text-xs font-bold text-primary uppercase">{req.status}</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 line-clamp-3">{req.description}</p>
                <div className="flex justify-between items-center text-xs text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-4">
                  <span>Date limite: <span className="font-bold">{req.deadline}</span></span>
                  <div className="flex space-x-4">
                    <button onClick={() => { setSelectedProjectForKanban(req); setActiveTab('kanban'); }} className="text-indigo-600 font-bold hover:underline">Tâches</button>
                    <button onClick={() => { setSelectedChatProject(req); setActiveTab('chat'); }} className="text-primary font-bold hover:underline">Ouvrir Chat</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-250px)] animate-fadeInUp">
             <div className="lg:col-span-1 card p-0 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">Mes Projets</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {requests.map(p => (
                    <button 
                      key={p.id} 
                      onClick={() => {
                        setSelectedChatProject(p);
                        setUnreadCounts(prev => ({ ...prev, [`p_${p.id}`]: 0 }));
                      }} 
                      className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${selectedChatProject?.id === p.id ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-dark-100 text-slate-600 dark:text-slate-400'}`}
                    >
                      <div className="flex items-center space-x-3">
                         <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                           <Folder size={16} />
                         </div>
                         <p className="text-sm font-bold truncate w-24">{p.projectType}</p>
                      </div>
                      {unreadCounts[`p_${p.id}`] > 0 && (
                        <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {unreadCounts[`p_${p.id}`]}
                        </span>
                      )}
                    </button>
                  ))}
                  {requests.length === 0 && <p className="p-4 text-xs text-slate-400 text-center">Aucun projet assigné.</p>}
                </div>
             </div>

             <div className="lg:col-span-3 card flex flex-col p-0 overflow-hidden bg-slate-50 dark:bg-dark-200 shadow-inner">
                {selectedChatProject ? (
                  <>
                    <div className="p-4 bg-white dark:bg-dark-100 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between z-10 shadow-sm">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                          <Folder size={20} />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 dark:text-white">Discussion: {selectedChatProject.projectType}</h3>
                          <div className={`text-[10px] flex items-center ${onlineUsers.some(uid => uid !== user.id) ? 'text-green-500' : 'text-slate-400'}`}>
                            <span className={`w-2 h-2 rounded-full mr-1.5 ${onlineUsers.some(uid => uid !== user.id) ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                            {onlineUsers.some(uid => uid !== user.id) ? 'Admin Connecté' : 'Admin Hors ligne'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div 
                      ref={chatContainerRef}
                      onScroll={handleChatScroll}
                      className="flex-1 overflow-y-auto p-4 space-y-4"
                    >
                      {chatMessages.length === 0 && !isTyping && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400">
                          <MessageSquare size={40} className="mb-2 opacity-50" />
                          <p>Aucun message. Commencez la discussion !</p>
                        </div>
                      )}
                      {chatMessages.map((msg, idx) => {
                        const isMe = msg.senderId === user.id;
                        return (
                          <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%]`}>
                              {!isMe && <span className="text-[10px] text-slate-500 ml-2 mb-1">{msg.sender?.name || 'Admin'}</span>}
                              <div className={`p-3 rounded-2xl shadow-sm ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-white dark:bg-dark-100 text-slate-800 dark:text-white rounded-tl-none border border-slate-100 dark:border-slate-800'}`}>
                                {msg.fileUrl ? (
                                  <div className="space-y-2">
                                    {msg.fileUrl.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                      <img src={msg.fileUrl} alt="Attached" className="max-w-full rounded-lg cursor-pointer" onClick={() => window.open(msg.fileUrl)} />
                                    ) : (
                                      <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center p-2 bg-slate-100 dark:bg-dark-200 rounded-lg text-primary hover:underline">
                                        <FileText size={18} className="mr-2" />
                                        <span className="text-xs truncate text-primary dark:text-primary">Fichier joint</span>
                                      </a>
                                    )}
                                    {msg.message && <p className="text-sm">{msg.message}</p>}
                                  </div>
                                ) : (
                                  <p className="text-sm leading-relaxed">{msg.message}</p>
                                )}
                                <span className={`text-[9px] mt-1 block ${isMe ? 'text-white/70' : 'text-slate-400 text-right'}`}>
                                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          </div>
                        )
                      })}

                      {/* Typing Indicator */}
                      {typingUsers[`p_${selectedChatProject.id}`] && (
                         <div className="flex justify-start">
                            <div className="bg-white dark:bg-dark-100 p-3 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-800 flex items-center space-x-1">
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                              <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                            </div>
                         </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    <div className="p-4 bg-white dark:bg-dark-100 border-t border-slate-100 dark:border-slate-800 relative z-10">
                      <form onSubmit={handleSendMessage} className="flex items-end space-x-2 bg-slate-50 dark:bg-dark-200 border border-slate-200 dark:border-slate-700 rounded-2xl p-1.5 focus-within:ring-2 ring-primary/20 transition-all">
                        <button 
                          type="button" 
                          onClick={() => fileInputRef.current.click()}
                          className="p-2.5 text-slate-500 hover:text-primary hover:bg-white dark:hover:bg-dark-100 rounded-xl transition-all"
                        >
                          <ImageIcon size={20} />
                        </button>
                        <input 
                          type="file" 
                          className="hidden" 
                          ref={fileInputRef} 
                          onChange={handleFileUpload}
                        />
                        <textarea 
                          className="flex-1 bg-transparent border-none focus:ring-0 p-2 text-sm max-h-32 min-h-[40px] resize-none text-slate-900 dark:text-white placeholder:text-slate-400" 
                          placeholder="Écrivez votre message..." 
                          rows="1"
                          value={newMessage}
                          onChange={handleTyping}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage(e);
                            }
                          }}
                        />
                        <button 
                          type="submit" 
                          disabled={!newMessage.trim()}
                          className={`p-2.5 rounded-xl transition-all ${newMessage.trim() ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-100' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'}`}
                        >
                          <Send size={20} />
                        </button>
                      </form>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 italic p-8 text-center">
                    <MessageSquare size={64} className="opacity-10 mb-4" />
                    <p>Sélectionnez un projet pour commencer à discuter avec l'administration.</p>
                  </div>
                )}
             </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default DeveloperDashboard;
