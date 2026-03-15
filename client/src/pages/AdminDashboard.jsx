import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  LayoutDashboard, Users, Briefcase, FileText, Settings, LogOut, CheckCircle, 
  XCircle, Clock, Activity, MessageSquare, DollarSign, Coins, BarChart3, 
  ClipboardList, Image as ImageIcon, Folder, GraduationCap, Layers, Send, UserCheck,
  Bell, Upload, Trash2, Download, FileIcon, AlertTriangle, ChevronDown, Menu,
  Moon, Sun
} from 'lucide-react';
import { io } from 'socket.io-client';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [socket, setSocket] = useState(null);
  
  // Data State
  const [stats, setStats] = useState({
    totalClients: 0, totalProjects: 0, activeProjects: 0, completedProjects: 0, totalRevenue: 0
  });
  const [messages, setMessages] = useState([]);
  const [clients, setClients] = useState([]);
  const [requests, setRequests] = useState([]);
  const [team, setTeam] = useState([]);
  const [services, setServices] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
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
  const [performance, setPerformance] = useState([]);
  
  // Kanban State
  const [kanbanTasks, setKanbanTasks] = useState([]);
  const [selectedProjectForKanban, setSelectedProjectForKanban] = useState(null);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', status: 'todo', assignedTo: '', priority: 'medium', deadline: '' });
  
  // Notifications & Files
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [projectFiles, setProjectFiles] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [selectedProjectForFiles, setSelectedProjectForFiles] = useState(null);
  const notifRef = useRef(null);
  
  // Modals / Forms state
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [currentRequest, setCurrentRequest] = useState(null);
  const [requestForm, setRequestForm] = useState({ status: '', assignedTo: '', deadline: '', actualRevenue: '' });

  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [currentService, setCurrentService] = useState(null);
  const [serviceForm, setServiceForm] = useState({ title: '', description: '', startingPrice: '' });

  const [isPortfolioModalOpen, setIsPortfolioModalOpen] = useState(false);
  const [currentPortfolio, setCurrentPortfolio] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState({ title: '', description: '', imageUrl: '', imageFile: null, techStack: '', category: '' });

  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: '', email: '', password: '', role: 'DEVELOPER' });

  const [chatMessages, setChatMessages] = useState([]);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [selectedChatProject, setSelectedChatProject] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState({}); // { receiverId: true, projectId: true }
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({}); // { userId: count, projectId: count }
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
      if (user && user.role === 'DEVELOPER') {
        window.location.href = '/dev-dashboard';
        return;
      }
      setIsAuthenticated(true);
      
      // Setup Socket
      const newSocket = io('');
      newSocket.emit('join', user.id);
      setSocket(newSocket);

      if (activeTab === 'overview') {
        fetchStats();
        fetchRequests();
        fetchMessages();
      }
      if (activeTab === 'requests') fetchRequests();
      if (activeTab === 'clients') fetchClients();
      if (activeTab === 'team' && user.role === 'ADMIN') fetchTeam();
      if (activeTab === 'services') fetchServices();
      if (activeTab === 'portfolio') fetchPortfolio();
      if (activeTab === 'performance') fetchPerformance();
      if (selectedProjectForKanban) fetchTasks(selectedProjectForKanban.id);
      if (selectedProjectForFiles) {
        fetchProjectFiles(selectedProjectForFiles.id);
        fetchActivityLogs(selectedProjectForFiles.id);
      }
      
      // Close mobile menu on tab change
      setIsMobileMenuOpen(false);
      
      // Fetch notifications on every load
      fetchNotifications();
      
      return () => newSocket.close();
    }
  }, [token, activeTab, selectedProjectForKanban, selectedProjectForFiles]);

  useEffect(() => {
    if (socket && selectedChatProject) {
      socket.emit("joinProjectRoom", selectedChatProject.id);
      fetchChatHistory(false);
    } else if (socket && selectedChatUser) {
      fetchChatHistory(false);
    }
  }, [selectedChatProject, selectedChatUser, socket]);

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

      socket.on('newPrivateMessage', (msg) => {
        const isCurrent = selectedChatUser && (msg.senderId === selectedChatUser.id || msg.receiverId === selectedChatUser.id);
        if (isCurrent) {
          setChatMessages(prev => [...prev, msg]);
        }
        
        if (msg.senderId !== user.id) {
          const audio = new Audio('/notification.ogg');
          audio.volume = 0.5;
          audio.play().catch(e => console.warn('Audio error:', e));

          if (!isCurrent) {
             setUnreadCounts(prev => ({ ...prev, [`u_${msg.senderId}`]: (prev[`u_${msg.senderId}`] || 0) + 1 }));
          }
        }
      });

      socket.on('newProjectMessage', (msg) => {
        const isCurrent = selectedChatProject && msg.projectId === selectedChatProject.id;
        if (isCurrent) {
          setChatMessages(prev => [...prev, msg]);
        }
        
        if (msg.senderId !== user.id) {
          const audio = new Audio('/notification.ogg');
          audio.volume = 0.5;
          audio.play().catch(e => console.warn('Audio error:', e));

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

      socket.on('newNotification', (notif) => {
        setNotifications(prev => [notif, ...prev]);
      });

      socket.on('projectUpdated', () => {
        fetchRequests();
      });
    }
    return () => { 
      if (socket) { 
        ['userStatusChange', 'userTyping', 'userStopTyping', 'newPrivateMessage', 'newProjectMessage'].forEach(ev => socket.off(ev));
      } 
    };
  }, [socket, selectedChatUser, selectedChatProject]);

  const fetchChatHistory = async (loadMore = false) => {
    if (!selectedChatUser && !selectedChatProject) return;
    try {
      const currentOffset = loadMore ? chatOffset : 0;
      const url = selectedChatProject 
        ? `/api/chat/project/${selectedChatProject.id}?limit=50&offset=${currentOffset}`
        : `/api/chat/${selectedChatUser.id}?limit=50&offset=${currentOffset}`;
      const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
      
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

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    if (!socket) return;
    
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', {
        senderId: user.id,
        receiverId: selectedChatUser?.id,
        projectId: selectedChatProject?.id
      });
    }

    // Debounce stop typing
    clearTimeout(window.typingTimer);
    window.typingTimer = setTimeout(() => {
      setIsTyping(false);
      socket.emit('stopTyping', {
        senderId: user.id,
        receiverId: selectedChatUser?.id,
        projectId: selectedChatProject?.id
      });
    }, 2000);
  };

  const handleSendMessage = async (e, fileUrl = null) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() && !fileUrl) return;
    if (!socket) return;
    
    if (selectedChatProject) {
      socket.emit('sendProjectMessage', {
        senderId: user.id,
        projectId: selectedChatProject.id,
        message: newMessage,
        fileUrl
      });
    } else if (selectedChatUser) {
      socket.emit('sendPrivateMessage', {
        senderId: user.id,
        receiverId: selectedChatUser.id,
        message: newMessage,
        fileUrl
      });
    }
    setNewMessage('');
    setIsTyping(false);
    socket.emit('stopTyping', {
      senderId: user.id,
      receiverId: selectedChatUser?.id,
      projectId: selectedChatProject?.id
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

  const fetchTasks = async (projectId) => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/tasks`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setKanbanTasks(res.data);
    } catch (error) { console.error("Failed to fetch tasks", error); }
  };

  const handleTaskSubmit = async (e) => {
    if (e) e.preventDefault();
    try {
      const taskData = { ...taskForm, projectId: selectedProjectForKanban.id };
      if (currentTask) {
        await axios.patch(`/api/tasks/${currentTask.id}`, taskData, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post('/api/tasks', taskData, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      
      if (socket) {
        socket.emit("taskChange", { projectId: selectedProjectForKanban.id });
      }
      
      setIsTaskModalOpen(false);
      fetchTasks(selectedProjectForKanban.id);
      fetchRequests();
    } catch (error) { alert("Erreur lors de l'enregistrement de la tâche"); }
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

  const deleteTask = async (taskId) => {
    if (!window.confirm("Supprimer cette tâche ?")) return;
    try {
      await axios.delete(`/api/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (socket) {
        socket.emit("taskChange", { projectId: selectedProjectForKanban.id });
      }
      fetchTasks(selectedProjectForKanban.id);
      fetchRequests();
    } catch (error) { console.error("Failed to delete task", error); }
  };

  const handleOpenTaskModal = (task = null) => {
    if (task) {
      setCurrentTask(task);
      setTaskForm({
        title: task.title,
        description: task.description || '',
        status: task.status,
        assignedTo: task.assignedTo || '',
        priority: task.priority,
        deadline: task.deadline || ''
      });
    } else {
      setCurrentTask(null);
      setTaskForm({ title: '', description: '', status: 'todo', assignedTo: '', priority: 'medium', deadline: '' });
    }
    setIsTaskModalOpen(true);
  };

  const fetchPerformance = async () => {
    try {
      const res = await axios.get('/api/admin/performance', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPerformance(res.data);
    } catch (error) { console.error("Failed to fetch performance", error); }
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(res.data);
    } catch (error) { console.error("Failed to fetch notifications", error); }
  };

  const markNotificationRead = async (id) => {
    try {
      await axios.patch(`/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (error) { console.error("Failed to mark notification", error); }
  };

  const fetchProjectFiles = async (projectId) => {
    try {
      const res = await axios.get(`/api/projects/${projectId}/files`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjectFiles(res.data);
    } catch (error) { console.error("Failed to fetch files", error); }
  };

  const fetchActivityLogs = async (projectId) => {
    try {
      const res = await axios.get(`/api/activity-logs/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setActivityLogs(res.data);
    } catch (error) { console.error("Failed to fetch activity logs", error); }
  };

  const handleProjectFileUpload = async (e, projectId) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await axios.post(`/api/projects/${projectId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
      });
      fetchProjectFiles(projectId);
    } catch (error) { alert("Erreur lors de l'upload du fichier"); }
  };

  const deleteProjectFile = async (fileId, projectId) => {
    if (!window.confirm("Supprimer ce fichier ?")) return;
    try {
      await axios.delete(`/api/files/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchProjectFiles(projectId);
    } catch (error) { alert("Erreur lors de la suppression du fichier"); }
  };

  const handleTeamSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/admin/team', teamForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsTeamModalOpen(false);
      setTeamForm({ name: '', email: '', password: '', role: 'DEVELOPER' });
      fetchTeam();
    } catch (error) { alert("Erreur lors de la création du membre"); }
  };

  const fetchTeam = async () => {
    try {
      const res = await axios.get('/api/admin/team', { headers: { Authorization: `Bearer ${token}` } });
      setTeam(res.data);
    } catch (error) { console.error("Failed to fetch team", error); }
  };

  const fetchStats = async () => {
    try {
      const res = await axios.get('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      setStats(res.data);
    } catch (error) { console.error("Failed to fetch stats", error); }
  };

  const fetchMessages = async () => {
    try {
      const res = await axios.get('/api/admin/messages', { headers: { Authorization: `Bearer ${token}` } });
      setMessages(res.data);
    } catch (error) { setMessages([]); }
  };

  const fetchClients = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/admin/clients', { headers: { Authorization: `Bearer ${token}` } });
      setClients(res.data);
    } catch (error) { console.error("Failed to fetch clients", error); }
    finally { setIsLoading(false); }
  };

  const fetchRequests = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/admin/requests', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data);
    } catch (error) {
      console.error("Failed to fetch requests", error);
      if (error.response?.status === 401) handleLogout();
    } finally {
      setIsLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/services'); // Public route, no token needed to read
      setServices(res.data);
    } catch (error) {
      console.error("Failed to fetch services", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPortfolio = async () => {
    try {
      setIsLoading(true);
      const res = await axios.get('/api/portfolio'); // Public route
      setPortfolio(res.data);
    } catch (error) {
      console.error("Failed to fetch portfolio", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateRequestStatus = async (id, status) => {
    try {
      await axios.patch(`/api/admin/requests/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchRequests();
    } catch (error) {
      console.error("Failed to update status", error);
      alert("Failed to update status");
    }
  };

  // --- Request Handlers ---
  const handleOpenRequestModal = (request) => {
    setCurrentRequest(request);
    setRequestForm({
      status: request.status || 'pending',
      assignedTo: request.assignedTo || '',
      deadline: request.deadline || '',
      actualRevenue: request.actualRevenue || ''
    });
    setIsRequestModalOpen(true);
  };

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    try {
      // General update
      await axios.patch(`/api/admin/requests/${currentRequest.id}`, requestForm, {
        headers: { Authorization: `Bearer ${token}` }
      });



      setIsRequestModalOpen(false);
      fetchRequests();
    } catch (error) {
      console.error("Failed to update request", error);
      alert("Erreur lors de la mise à jour de la demande");
    }
  };

  // --- Services CRUD Handlers ---
  const handleOpenServiceModal = (service = null) => {
    if (service) {
      setCurrentService(service);
      setServiceForm({
        title: service.title,
        description: service.description,
        startingPrice: service.startingPrice
      });
    } else {
      setCurrentService(null);
      setServiceForm({ title: '', description: '', startingPrice: '' });
    }
    setIsServiceModalOpen(true);
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    try {
      if (currentService) {
        await axios.put(`/api/admin/services/${currentService.id}`, serviceForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post('/api/admin/services', serviceForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setIsServiceModalOpen(false);
      fetchServices();
    } catch (error) {
      console.error("Failed to save service", error);
      alert("Erreur lors de l'enregistrement du service");
    }
  };

  const handleDeleteService = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce service ?")) {
      try {
        await axios.delete(`/api/admin/services/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchServices();
      } catch (error) {
        console.error("Failed to delete service", error);
      }
    }
  };

  // --- Portfolio CRUD Handlers ---
  const handleOpenPortfolioModal = (portfolioItem = null) => {
    if (portfolioItem) {
      setCurrentPortfolio(portfolioItem);
      setPortfolioForm({
        title: portfolioItem.title,
        description: portfolioItem.description,
        imageUrl: portfolioItem.image, // Load existing URL
        imageFile: null,
        techStack: portfolioItem.techStack,
        category: portfolioItem.techStack.split(',')[0] || '' // MVP mapping
      });
    } else {
      setCurrentPortfolio(null);
      setPortfolioForm({ title: '', description: '', imageUrl: '', imageFile: null, techStack: '', category: '' });
    }
    setIsPortfolioModalOpen(true);
  };

  const handlePortfolioSubmit = async (e) => {
    e.preventDefault();
    
    // Use FormData for file upload
    const formData = new FormData();
    formData.append('title', portfolioForm.title);
    formData.append('description', portfolioForm.description);
    formData.append('techStack', portfolioForm.techStack);
    
    if (portfolioForm.imageUrl) {
      formData.append('imageUrl', portfolioForm.imageUrl);
    }
    if (portfolioForm.imageFile instanceof File) {
      formData.append('imageFile', portfolioForm.imageFile);
    }
    
    try {
      if (currentPortfolio) {
        await axios.put(`/api/admin/portfolio/${currentPortfolio.id}`, formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
      } else {
        await axios.post('/api/admin/portfolio', formData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });
      }
      setIsPortfolioModalOpen(false);
      fetchPortfolio();
    } catch (error) {
      console.error("Failed to save portfolio item", error);
      alert("Erreur lors de l'enregistrement du projet");
    }
  };

  const handleDeletePortfolio = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce projet ?")) {
      try {
        await axios.delete(`/api/admin/portfolio/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchPortfolio();
      } catch (error) {
        console.error("Failed to delete portfolio item", error);
      }
    }
  };

  const [loginError, setLoginError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await axios.post('/api/auth/login', loginForm);
      const { token, user } = res.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setToken(token);
      setUser(user);
      setIsAuthenticated(true);
    } catch (error) {
      const msg = error.response?.data?.error || "Invalid email or password. Please try again.";
      setLoginError(msg);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-32 pb-20 flex items-center justify-center bg-slate-50 dark:bg-dark-300 transition-colors duration-200">
        <div className="card w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold mb-2">Connexion Admin</h1>
            <p className="text-slate-500 text-sm">Connectez-vous pour gérer la plateforme YacineTech</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl flex items-center animate-shake">
                <XCircle size={18} className="mr-2 shrink-0" />
                {loginError}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-slate-300">Email</label>
              <input 
                type="email" 
                className="input" 
                value={loginForm.email}
                onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                placeholder="Ex: admin@yacinetech.com"
                required 
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 dark:text-slate-300">Mot de passe</label>
              <input 
                type="password" 
                className="input" 
                value={loginForm.password}
                onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                placeholder="Votre mot de passe"
                required 
              />
            </div>
            <button type="submit" className="btn w-full mt-4 flex items-center justify-center">
              <span>Connexion au Tableau de Bord</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-300 transition-colors duration-200">
      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-40 md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`w-64 bg-white dark:bg-dark-200 border-r border-slate-200 dark:border-slate-800/80 flex flex-col h-screen fixed left-0 top-0 z-50 transition-transform duration-300 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-6 pb-2 shrink-0">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-extrabold tracking-tighter bg-gradient-to-r from-primary to-indigo-500 bg-clip-text text-transparent">YacineTech</h2>
            <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 bg-primary/10 text-primary dark:bg-primary/20 rounded-md">PRO</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-6 scrollbar-hide">
          <nav className="space-y-1.5">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'overview' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <BarChart3 size={20} className="shrink-0" />
              <span className="text-sm text-left">Vue d'ensemble</span>
            </button>
            <button 
              onClick={() => setActiveTab('requests')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'requests' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <div className="flex items-center space-x-3 overflow-hidden pr-2">
                <ClipboardList size={20} className="shrink-0" />
                <span className="font-semibold text-sm whitespace-nowrap text-left truncate">Gestion des Projets</span>
              </div>
              {requests.filter(r => r.status === 'pending').length > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${activeTab === 'requests' ? 'bg-white text-primary' : 'bg-primary text-white'}`}>
                  {requests.filter(r => r.status === 'pending').length}
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('clients')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'clients' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <Users size={20} className="shrink-0" />
              <span className="text-sm text-left">Clients Uniques</span>
            </button>
            {user?.role === 'ADMIN' && (
              <>
                <button 
                  onClick={() => setActiveTab('team')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'team' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
                >
                  <UserCheck size={20} className="shrink-0" />
                  <span className="text-sm text-left">Gestion de l'Équipe</span>
                </button>
                <button 
                  onClick={() => setActiveTab('performance')}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'performance' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
                >
                  <BarChart3 size={20} className="shrink-0" />
                  <span className="text-sm text-left">Performance</span>
                </button>
              </>
            )}
            <button 
              onClick={() => setActiveTab('chat')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'chat' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <div className="flex items-center space-x-3 overflow-hidden pr-2">
                <MessageSquare size={20} className="shrink-0" />
                <span className="text-sm text-left truncate">Messagerie Interne</span>
              </div>
              {Object.values(unreadCounts).reduce((a, b) => a + b, 0) > 0 && activeTab !== 'chat' && (
                <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse shrink-0 ring-2 ring-white dark:ring-dark-200"></span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('tracking')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'tracking' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <Activity size={20} className="shrink-0" />
              <span className="text-sm text-left">Suivi de Projet</span>
            </button>
            <div className="pt-6 pb-2 select-none">
              <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 px-4 tracking-widest">Contenu du Site</p>
            </div>
            <button 
              onClick={() => setActiveTab('services')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'services' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <Layers size={20} className="shrink-0" />
              <span className="text-sm text-left">Gérer les Services</span>
            </button>
            <button 
              onClick={() => setActiveTab('portfolio')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'portfolio' ? 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light font-bold' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-dark-100 dark:hover:text-white font-medium'}`}
            >
              <ImageIcon size={20} className="shrink-0" />
              <span className="text-sm text-left">Portfolio Réalisations</span>
            </button>
          </nav>
        </div>
        <div className="mt-auto p-6 border-t border-slate-200 dark:border-slate-800 shrink-0">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors font-medium"
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="md:ml-64 p-6 md:p-8 relative min-h-screen flex flex-col">
        {/* Top Navbar Header */}
        <header className="mb-8 flex justify-between items-center glass rounded-2xl p-4 sticky top-6 z-30">
          <div className="flex items-center space-x-4">
            <button onClick={() => setIsMobileMenuOpen(true)} className="md:hidden p-2 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-dark-100 rounded-xl transition-all">
              <Menu size={24} />
            </button>
            <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent truncate flex-1 min-w-0 max-w-[200px] md:max-w-none">
              {activeTab === 'overview' && "Vue d'ensemble"}
              {activeTab === 'requests' && "Gestion des Projets"}
              {activeTab === 'clients' && "Liste des Clients"}
              {activeTab === 'team' && "Gestion de l'Équipe"}
              {activeTab === 'chat' && "Messagerie Interne"}
              {activeTab === 'performance' && "Leaderboard Performance"}
              {activeTab === 'kanban' && selectedProjectForKanban && `Kanban: ${selectedProjectForKanban.projectType}`}
              {activeTab === 'files' && selectedProjectForFiles && `Fichiers: ${selectedProjectForFiles.projectType}`}
              {activeTab === 'services' && "Gérer les Services"}
              {activeTab === 'portfolio' && "Projets du Portfolio"}
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            {activeTab === 'services' && (
              <button onClick={() => handleOpenServiceModal()} className="btn px-3 py-1.5 md:px-4 md:py-2 text-sm">
                <span className="hidden md:inline">Nouveau Service</span>
                <span className="md:hidden">+</span>
              </button>
            )}

            {activeTab === 'portfolio' && (
              <button onClick={() => handleOpenPortfolioModal()} className="btn px-3 py-1.5 md:px-4 md:py-2 text-sm">
                <span className="hidden md:inline">Nouveau Projet</span>
                <span className="md:hidden">+</span>
              </button>
            )}

            {activeTab === 'team' && (
              <button onClick={() => setIsTeamModalOpen(true)} className="btn px-3 py-1.5 md:px-4 md:py-2 text-sm">
                <span className="hidden md:inline">Ajouter Membre</span>
                <span className="md:hidden">+</span>
              </button>
            )}

            {/* Dark Mode Toggle */}
            <button 
              onClick={toggleDarkMode} 
              className="p-2 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-dark-100 dark:text-slate-400 dark:hover:text-primary rounded-xl transition-colors"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun size={22} /> : <Moon size={22} />}
            </button>

            {/* Notification Bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifications(p => !p)}
              className="relative p-2.5 text-slate-500 hover:text-primary hover:bg-slate-100 dark:hover:bg-dark-100 rounded-xl transition-all dark:text-slate-400 dark:hover:text-primary"
            >
              <Bell size={20} />
              {notifications.filter(n => !n.isRead).length > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-dark-200">
                  {notifications.filter(n => !n.isRead).length}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="absolute right-0 top-14 w-80 md:w-96 bg-white dark:bg-dark-200 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden animate-in slide-in-from-top-4 duration-200">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-bold text-slate-900 dark:text-white">Notifications</h3>
                  <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white"><XCircle size={18} /></button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-10 text-center text-slate-400 text-sm">Aucune notification</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`px-5 py-4 cursor-pointer border-b border-slate-50 dark:border-slate-800/50 last:border-0 flex items-start space-x-3 transition-colors hover:bg-slate-50 dark:hover:bg-dark-100 ${!n.isRead ? 'bg-primary/5' : ''}`}
                      >
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${!n.isRead ? 'bg-primary' : 'bg-slate-300'}`}></div>
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">{n.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* User Profile Dropdown Placeholder */}
          <div className="hidden sm:flex items-center space-x-3 pl-4 border-l border-slate-200 dark:border-slate-700">
             <div className="flex flex-col text-right">
                <span className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{user?.name || 'Administrateur'}</span>
                <span className="text-[10px] text-primary dark:text-primary-light font-medium uppercase tracking-wider">{user?.role || 'Admin'}</span>
             </div>
             <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-primary to-indigo-400 flex items-center justify-center text-white font-bold shadow-md ring-2 ring-white dark:ring-dark-300">
                {(user?.name || 'A')[0].toUpperCase()}
             </div>
          </div>
          
          </div>
        </header>

        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fadeInUp">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              
              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">Clients Uniques</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalClients}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <Users size={20} />
                  </div>
                </div>
                <div className="flex items-center text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full w-fit">
                  +12% <span className="text-slate-400 font-normal ml-1">récemment</span>
                </div>
              </div>

              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">Total Projets</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalProjects}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <FileText size={20} />
                  </div>
                </div>
                <div className="flex items-center text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full w-fit">
                  +3% <span className="text-slate-400 font-normal ml-1">récemment</span>
                </div>
              </div>

              <div className="card p-6 relative overflow-hidden group">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-1 line-clamp-1">Projets Actifs</p>
                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{stats.activeProjects}</h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shrink-0">
                    <Activity size={20} />
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-dark-100 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div className="bg-amber-500 h-1.5 rounded-full" style={{ width: '45%' }}></div>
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
                  <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '80%' }}></div>
                </div>
              </div>

              <div className="card p-6 relative overflow-hidden group border-2 border-primary/20 bg-primary/5 dark:bg-primary/5">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="text-primary-dark dark:text-primary-light text-sm font-medium mb-1 line-clamp-1">Revenus Totaux</p>
                    <h3 className="text-2xl lg:text-3xl font-extrabold text-primary">{stats.totalRevenue.toLocaleString()} <span className="text-sm font-medium">DH</span></h3>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-md shadow-primary/30 shrink-0">
                    <Coins size={20} />
                  </div>
                </div>
                <div className="absolute -bottom-4 -right-4 opacity-10 pointer-events-none">
                   <Coins size={100} />
                </div>
              </div>

            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Recent Requests */}
              <div className="lg:col-span-2 card">
                <h2 className="text-lg font-bold mb-4 flex items-center"><FileText size={20} className="mr-2 text-primary" /> Demandes Récentes</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700">
                        <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Client</th>
                        <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Projet</th>
                        <th className="py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests.slice(0, 5).map(req => (
                        <tr key={req.id} className="border-b border-slate-100 dark:border-slate-800/50">
                          <td className="py-3 px-4"><span className="font-medium text-slate-900 dark:text-white">{req.name}</span></td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{req.projectType}</td>
                          <td className="py-3 px-4">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${req.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-200/50 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : req.status === 'active' ? 'bg-blue-50 text-blue-600 border-blue-200/50 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'}`}>
                              {req.status === 'pending' ? 'En attente' : req.status === 'active' ? 'Actif' : 'Terminé'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              {/* Recent Messages */}
              <div className="card">
                <h2 className="text-lg font-bold mb-4 flex items-center"><MessageSquare size={20} className="mr-2 text-primary" /> Messages Récents</h2>
                <div className="space-y-4">
                  {messages.length === 0 ? (
                    <p className="text-slate-500 text-sm">Aucun message récent.</p>
                  ) : (
                    messages.slice(0, 5).map(msg => (
                      <div key={msg.id} className="p-3 bg-slate-50 dark:bg-dark-100 rounded-lg">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-medium text-sm text-slate-900 dark:text-white">{msg.name}</span>
                          <span className="text-xs text-slate-400">{new Date(msg.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs text-slate-500 truncate">{msg.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tracking' && (
          <div className="space-y-8 animate-fadeInUp">
            <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white flex items-center">
              <Activity className="mr-3 text-primary" size={28} />
              Suivi de Projet
            </h2>
            
            {requests.filter(req => req.status !== 'pending').length === 0 ? (
              <div className="card p-12 text-center text-slate-500 flex flex-col items-center justify-center border-dashed border-2 bg-transparent shadow-none border-slate-200 dark:border-slate-800">
                <Briefcase size={48} className="mb-4 text-slate-300 dark:text-slate-600" />
                <p>Aucun projet actif ou terminé à suivre pour le moment.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {requests.filter(req => req.status !== 'pending').map(project => (
                  <div key={project.id} className="card p-0 overflow-hidden border border-slate-200 dark:border-slate-800 transition-all hover:shadow-lg">
                    {/* Project Header */}
                    <div className="bg-slate-50 dark:bg-dark-200 p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between">
                      <div>
                        <div className="flex items-center space-x-3 text-sm mb-2">
                          <span className="text-primary font-bold uppercase tracking-widest text-[10px] px-2 py-0.5 bg-primary/10 rounded">#{project.id}</span>
                          <span className="text-slate-500 font-medium">{project.name}</span>
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">{project.projectType}</h3>
                      </div>
                      
                      <div className="mt-4 md:mt-0 flex flex-col items-start md:items-end">
                        <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 ${project.status === 'active' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                          {project.status === 'active' ? 'En cours' : 'Terminé'}
                        </span>
                        <div className="flex items-center text-xs text-slate-500 font-medium mb-3">
                          <Clock size={12} className="mr-1" />
                          Délai estimé: <span className="ml-1 text-slate-900 dark:text-white font-bold">{project.deadline}</span>
                        </div>
                        <button 
                          onClick={() => {
                            setSelectedProjectForKanban(project);
                            handleOpenTaskModal();
                          }}
                          className="btn text-xs px-3 py-1.5"
                        >
                          + Ajouter Tâche
                        </button>
                      </div>
                    </div>
                    
                    {/* Kanban Tasks Display */}
                    <div className="p-6">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        {['todo', 'in-progress', 'review', 'done'].map(statusKey => {
                          const statusTasks = project.tasks?.filter(t => t.status === statusKey) || [];
                          return (
                            <div key={statusKey} className="bg-slate-50/50 dark:bg-dark-100/30 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                              <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center justify-between">
                                 <span>{statusKey === 'todo' ? 'À Faire' : statusKey === 'in-progress' ? 'En Cours' : statusKey === 'review' ? 'Révision' : 'Terminé'}</span>
                                 <span className="bg-white dark:bg-dark-200 shadow-sm px-2 py-0.5 rounded-full text-slate-600 dark:text-slate-400">{statusTasks.length}</span>
                              </h4>
                              
                              <div className="space-y-3">
                                 {statusTasks.map(task => (
                                   <div key={task.id} className="bg-white dark:bg-dark-200 p-3 rounded-lg shadow-sm border border-slate-100 dark:border-slate-800/80">
                                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase mb-2 inline-block ${
                                        task.priority === 'high' ? 'bg-red-50 text-red-500' : 
                                        task.priority === 'medium' ? 'bg-yellow-50 text-yellow-600' : 'bg-green-50 text-green-500'
                                      }`}>
                                        {task.priority === 'high' ? 'Urgent' : task.priority === 'medium' ? 'Standard' : 'Basse'}
                                      </span>
                                      <h5 className="text-xs font-bold text-slate-800 dark:text-white mb-2">{task.title}</h5>
                                      <div className="flex items-center text-[10px] text-slate-400">
                                         <Clock size={10} className="mr-1" /> {task.deadline || 'Sans délai'}
                                      </div>
                                   </div>
                                 ))}
                                 {statusTasks.length === 0 && (
                                   <div className="py-6 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                                     <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Vide</p>
                                   </div>
                                 )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {activeTab === 'team' && (
          <div className="space-y-6 animate-fadeInUp">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {team.map(member => (
                <div key={member.id} className="card p-6 flex items-center space-x-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">
                    {member.name[0]}
                  </div>
                  <div>
                    <h3 className="font-bold">{member.name}</h3>
                    <p className="text-sm text-slate-500">{member.email}</p>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 bg-slate-100 dark:bg-dark-100 rounded-full mt-1 inline-block">
                      {member.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-250px)] animate-fadeInUp">
            {/* Sidebar Chat */}
            <div className="lg:col-span-1 card p-0 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-bold uppercase text-slate-400 tracking-wider">Messages Internes</h3>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                <div className="px-2 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Équipe</div>
                {team.map(member => (
                  <button 
                    key={member.id}
                    onClick={() => { 
                      setSelectedChatUser(member); 
                      setSelectedChatProject(null);
                      setUnreadCounts(prev => ({ ...prev, [`u_${member.id}`]: 0 }));
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${selectedChatUser?.id === member.id ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-dark-100 text-slate-600 dark:text-slate-400'}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300">
                          {member.name[0]}
                        </div>
                        {onlineUsers.includes(member.id) && (
                          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white dark:border-dark-200 rounded-full"></div>
                        )}
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold">{member.name}</p>
                        <p className="text-[10px] opacity-70">Développeur</p>
                      </div>
                    </div>
                    {unreadCounts[`u_${member.id}`] > 0 && (
                      <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {unreadCounts[`u_${member.id}`]}
                      </span>
                    )}
                  </button>
                ))}

                <div className="px-2 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-4">Projets Actifs</div>
                {requests.filter(r => r.status === 'active' || r.status === 'completed').map(project => (
                  <button 
                    key={project.id}
                    onClick={() => { 
                      setSelectedChatProject(project); 
                      setSelectedChatUser(null);
                      setUnreadCounts(prev => ({ ...prev, [`p_${project.id}`]: 0 }));
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${selectedChatProject?.id === project.id ? 'bg-primary/10 text-primary' : 'hover:bg-slate-50 dark:hover:bg-dark-100 text-slate-600 dark:text-slate-400'}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                        <Folder size={20} />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold truncate w-24">{project.projectType}</p>
                        <p className="text-[10px] opacity-70 truncate w-24">{project.name}</p>
                      </div>
                    </div>
                    {unreadCounts[`p_${project.id}`] > 0 && (
                      <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {unreadCounts[`p_${project.id}`]}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat Area */}
            <div className="lg:col-span-3 card flex flex-col p-0 overflow-hidden bg-slate-50 dark:bg-dark-200 shadow-inner">
              {selectedChatUser || selectedChatProject ? (
                <>
                  <div className="p-4 bg-white dark:bg-dark-100 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between z-10 shadow-sm">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                        {selectedChatUser ? selectedChatUser.name[0] : <Folder size={20} />}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">
                          {selectedChatUser ? selectedChatUser.name : `Espace Projet: ${selectedChatProject.projectType}`}
                        </h3>
                        {selectedChatUser && (
                          <div className={`text-[10px] flex items-center ${onlineUsers.includes(selectedChatUser.id) ? 'text-green-500' : 'text-slate-400'}`}>
                            <span className={`w-2 h-2 rounded-full mr-1.5 ${onlineUsers.includes(selectedChatUser.id) ? 'bg-green-500' : 'bg-slate-300'}`}></span>
                            {onlineUsers.includes(selectedChatUser.id) ? 'Connecté' : 'Hors ligne'}
                          </div>
                        )}
                        {selectedChatProject && <p className="text-[10px] text-slate-500">Discussion d'équipe sur ce projet</p>}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                       <button className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition-colors"><Activity size={18} /></button>
                       <button className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition-colors"><Settings size={18} /></button>
                    </div>
                  </div>
                  
                  <div 
                    ref={chatContainerRef}
                    onScroll={handleChatScroll}
                    className="flex-1 overflow-y-auto p-4 space-y-4"
                  >
                    {chatMessages.map((msg, idx) => {
                      const isMe = msg.senderId === user.id;
                      return (
                        <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%]`}>
                            {!isMe && <span className="text-[10px] text-slate-500 ml-2 mb-1">{msg.sender?.name}</span>}
                            <div className={`p-3 rounded-2xl shadow-sm ${isMe ? 'bg-primary text-white rounded-tr-none' : 'bg-white dark:bg-dark-100 text-slate-800 dark:text-white rounded-tl-none border border-slate-100 dark:border-slate-800'}`}>
                              {msg.fileUrl ? (
                                <div className="space-y-2">
                                  {msg.fileUrl.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                    <img src={msg.fileUrl} alt="Attached" className="max-w-full rounded-lg cursor-pointer" onClick={() => window.open(msg.fileUrl)} />
                                  ) : (
                                    <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center p-2 bg-slate-100 dark:bg-dark-200 rounded-lg text-primary hover:underline">
                                      <FileText size={18} className="mr-2" />
                                      <span className="text-xs truncate">Voir le document</span>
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
                    {typingUsers[selectedChatProject ? `p_${selectedChatProject.id}` : `u_${selectedChatUser?.id}`] && (
                       <div className="flex justify-start">
                          <div className="bg-white dark:bg-dark-100 p-3 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-800 flex items-center space-x-1">
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                            <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                          </div>
                       </div>
                    )}
                    <div ref={chatEndRef} />

                    {chatMessages.length === 0 && !typingUsers[selectedChatProject ? `p_${selectedChatProject.id}` : `u_${selectedChatUser?.id}`] && (
                       <div className="h-full flex flex-col items-center justify-center text-slate-400">
                         <div className="w-16 h-16 bg-white dark:bg-dark-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
                           <MessageSquare size={32} className="opacity-20" />
                         </div>
                         <p className="font-medium">Aucun message pour le moment</p>
                         <p className="text-xs">Soyez le premier à engager la conversation !</p>
                       </div>
                    )}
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
                        className={`p-2.5 rounded-xl transition-all ${newMessage.trim() ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-100 active:scale-95' : 'bg-slate-200 dark:bg-slate-700 text-slate-400 cursor-not-allowed'}`}
                      >
                        <Send size={20} />
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 animate-fadeInUp">
                  <div className="relative">
                    <MessageSquare size={80} className="opacity-10" />
                    <Activity size={32} className="absolute -top-2 -right-2 text-primary opacity-20" />
                  </div>
                  <p className="text-lg font-bold mt-6 text-slate-600 dark:text-slate-400 text-center">
                    Messagerie Collaborative <br />
                    <span className="text-sm font-normal text-slate-400">Sélectionnez un membre ou un projet pour discuter</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="card overflow-hidden animate-fadeInUp">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-max">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Infos Client</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Projet & Assigné à</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Budget / Revenu</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Deadline</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Statut</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="6" className="py-8 text-center text-slate-500">Chargement des demandes...</td></tr>
                  ) : requests.length === 0 ? (
                    <tr><td colSpan="6" className="py-8 text-center text-slate-500">Aucune demande trouvée.</td></tr>
                  ) : (
                    requests.map((req) => (
                      <tr key={req.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-dark-100/50 transition-colors">
                        <td className="py-4 px-6">
                          <div className="font-medium text-slate-900 dark:text-white">{req.name}</div>
                          <div className="text-sm text-slate-500">{req.email}</div>
                        </td>
                        <td className="py-4 px-6">
                           <div className="text-slate-700 dark:text-slate-300 font-medium">{req.projectType}</div>
                           <div className="text-xs text-slate-500 mt-1 flex items-center">
                             <Users size={12} className="mr-1" /> {req.assignedTo ? team.find(d => String(d.id) === String(req.assignedTo))?.name || 'Inconnu' : 'Non assigné'}
                           </div>
                        </td>
                        <td className="py-4 px-6">
                           <div className="text-slate-500 text-xs">Devis: {req.budget}</div>
                           <div className="text-green-600 font-medium text-sm mt-1">Gagné: {req.actualRevenue ? `${req.actualRevenue} DH` : '-'}</div>
                        </td>
                        <td className="py-4 px-6 text-slate-500 text-sm dark:text-slate-400">
                           <div className="flex items-center"><Clock size={14} className="mr-1" /> {req.deadline}</div>
                        </td>
                        <td className="py-4 px-6">
                          <select 
                            value={req.status} 
                            onChange={(e) => updateRequestStatus(req.id, e.target.value)}
                            className={`text-[10px] uppercase font-bold px-3 py-1.5 rounded-full outline-none cursor-pointer transition-colors border shadow-sm
                              ${req.status === 'pending' ? 'bg-amber-50 text-amber-600 border-amber-200/50 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : ''}
                              ${req.status === 'approved' ? 'bg-cyan-50 text-cyan-600 border-cyan-200/50 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/20' : ''}
                              ${req.status === 'active' ? 'bg-blue-50 text-blue-600 border-blue-200/50 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' : ''}
                              ${req.status === 'review' ? 'bg-purple-50 text-purple-600 border-purple-200/50 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20' : ''}
                              ${req.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : ''}
                              ${req.status === 'delivered' ? 'bg-emerald-50 text-emerald-600 border-emerald-200/50 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : ''}
                            `}
                          >
                            <option value="pending">En attente</option>
                            <option value="approved">Approuvé</option>
                            <option value="active">Actif</option>
                            <option value="review">Révision</option>
                            <option value="completed">Terminé</option>
                            <option value="delivered">Livré</option>
                          </select>
                        </td>
                        <td className="py-4 px-6 text-right">
                           <div className="flex flex-col items-end space-y-1">
                              <button onClick={() => { setSelectedProjectForKanban(req); setActiveTab('kanban'); }} className="text-xs font-medium text-indigo-600 hover:underline flex items-center"><Layers size={12} className="mr-1"/> Kanban</button>
                              <button onClick={() => { setSelectedProjectForFiles(req); setProjectFiles([]); setActivityLogs([]); setActiveTab('files'); }} className="text-xs font-medium text-emerald-600 hover:underline flex items-center"><Folder size={12} className="mr-1"/> Fichiers</button>
                              <button onClick={() => handleOpenRequestModal(req)} className="text-xs font-medium text-primary hover:underline flex items-center"><Settings size={12} className="mr-1"/> Gérer</button>
                           </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'kanban' && selectedProjectForKanban && (
          <div className="space-y-6 animate-fadeInUp h-full">
            <div className="flex justify-between items-center bg-white dark:bg-dark-100 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-4">
                <button onClick={() => { setActiveTab('requests'); setSelectedProjectForKanban(null); }} className="p-2 hover:bg-slate-50 dark:hover:bg-dark-200 rounded-xl transition-colors">
                  <XCircle size={20} className="text-slate-400" />
                </button>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">Tableau Kanban: {selectedProjectForKanban.projectType}</h2>
                  <p className="text-xs text-slate-500">Projet de {selectedProjectForKanban.name}</p>
                </div>
              </div>
              <button onClick={() => handleOpenTaskModal()} className="btn px-4 py-2 text-sm flex items-center space-x-2">
                <Layers size={16} />
                <span>Nouvelle Tâche</span>
              </button>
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
                      <div key={task.id} className="card p-4 hover:shadow-md transition-all cursor-pointer group" onClick={() => handleOpenTaskModal(task)}>
                        <div className="flex justify-between items-start mb-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${task.priority === 'high' ? 'bg-red-100 text-red-600' : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>
                            {task.priority.toUpperCase()}
                          </span>
                          <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={(e) => { e.stopPropagation(); handleOpenTaskModal(task); }} className="p-1 hover:text-primary"><Settings size={12} /></button>
                            <button onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }} className="p-1 hover:text-red-500"><XCircle size={12} /></button>
                          </div>
                        </div>
                        <h4 className="font-bold text-sm mb-1 text-slate-800 dark:text-white">{task.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{task.description}</p>
                        <div className="flex justify-between items-center pt-3 border-t border-slate-50 dark:border-slate-800/50">
                          <div className="flex items-center text-[10px] text-slate-400">
                             <Clock size={10} className="mr-1" /> {task.deadline || 'Sans délai'}
                          </div>
                          <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                            {team.find(m => m.id === task.assignedTo)?.name[0] || '?'}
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

        {activeTab === 'clients' && (
          <div className="card overflow-hidden animate-fadeInUp">
             <h2 className="text-xl font-bold mb-6 p-6 pb-0 px-8">Base de Clients Uniques</h2>
             <div className="overflow-x-auto px-4 pb-8">
              <table className="w-full text-left border-collapse min-w-max">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Nom du Client</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Email</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400 text-center">Interactions</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Historique</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Chargement...</td></tr>
                  ) : clients.length === 0 ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Aucun client trouvé.</td></tr>
                  ) : (
                    clients.map((client, idx) => (
                      <tr key={idx} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-dark-100/50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-900 dark:text-white flex items-center space-x-3">
                           <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                              {client.name[0]}
                           </div>
                           <span>{client.name}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-600 dark:text-slate-400">{client.email}</td>
                        <td className="py-4 px-6 text-center">
                           <span className="font-bold text-primary">{client.interactions}</span>
                        </td>
                        <td className="py-4 px-6">
                           <div className="flex flex-col space-y-1">
                              {client.projects && client.projects.map((p, i) => (
                                <div key={i} className="text-[10px] flex items-center bg-slate-100 dark:bg-dark-100 w-fit px-2 py-0.5 rounded-full">
                                  <Briefcase size={8} className="mr-1" /> {p.projectType} ({p.status})
                                </div>
                              ))}
                              {client.messages && client.messages.map((m, i) => (
                                <div key={i} className="text-[10px] flex items-center bg-yellow-50 dark:bg-yellow-900/10 text-yellow-700 w-fit px-2 py-0.5 rounded-full">
                                  <MessageSquare size={8} className="mr-1" /> Message: {new Date(m.createdAt).toLocaleDateString()}
                                </div>
                              ))}
                           </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
             </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="space-y-6 animate-fadeInUp">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="card p-6 bg-gradient-to-br from-primary/5 to-transparent">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Meilleur Performance</p>
                 <h3 className="text-2xl font-bold">{performance.sort((a,b) => b.completedTasks - a.completedTasks)[0]?.name || '-'}</h3>
              </div>
              <div className="card p-6">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Tâches Finies</p>
                 <h3 className="text-2xl font-bold">{performance.reduce((sum, p) => sum + p.completedTasks, 0)}</h3>
              </div>
              <div className="card p-6">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Revenue Total</p>
                 <h3 className="text-2xl font-bold">{performance.reduce((sum, p) => sum + p.revenueGenerated, 0)} DH</h3>
              </div>
              <div className="card p-6">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Projets Actifs</p>
                 <h3 className="text-2xl font-bold">{performance.reduce((sum, p) => sum + p.activeProjects, 0)}</h3>
              </div>
            </div>

            <div className="card overflow-hidden">
               <div className="overflow-x-auto">
                 <table className="w-full text-left">
                   <thead className="border-b border-slate-100 dark:border-slate-800">
                     <tr>
                       <th className="py-4 px-6 text-xs font-bold uppercase text-slate-400">Développeur</th>
                       <th className="py-4 px-6 text-xs font-bold uppercase text-slate-400">Tâches (Done/Total)</th>
                       <th className="py-4 px-6 text-xs font-bold uppercase text-slate-400">Projets (Actifs/Finis)</th>
                       <th className="py-4 px-6 text-xs font-bold uppercase text-slate-400">Revenue Généré</th>
                     </tr>
                   </thead>
                   <tbody>
                     {performance.map((p, idx) => (
                       <tr key={idx} className="border-b border-slate-50 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-dark-100/50 transition-colors">
                         <td className="py-4 px-6">
                            <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                            <div className="text-xs text-slate-500">{p.email}</div>
                         </td>
                         <td className="py-4 px-6">
                            <div className="flex items-center space-x-2">
                               <div className="w-24 h-2 bg-slate-100 dark:bg-dark-100 rounded-full overflow-hidden">
                                  <div className="bg-primary h-full transition-all duration-500" style={{ width: p.totalTasks > 0 ? `${(p.completedTasks / p.totalTasks) * 100}%` : '0%' }}></div>
                               </div>
                               <span className="text-xs font-bold">{p.completedTasks}/{p.totalTasks}</span>
                            </div>
                         </td>
                         <td className="py-4 px-6">
                            <div className="flex space-x-4">
                               <span className="text-xs"><span className="font-bold text-blue-600">{p.activeProjects}</span> Actifs</span>
                               <span className="text-xs"><span className="font-bold text-green-600">{p.completedProjects}</span> Finis</span>
                            </div>
                         </td>
                         <td className="py-4 px-6">
                            <div className="text-sm font-bold text-slate-900 dark:text-white">{p.revenueGenerated} DH</div>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        )}

        {activeTab === 'files' && selectedProjectForFiles && (
          <div className="space-y-6 animate-fadeInUp">
            <div className="flex items-center space-x-4">
              <button onClick={() => { setActiveTab('requests'); setSelectedProjectForFiles(null); }} className="p-2 hover:bg-slate-100 dark:hover:bg-dark-100 rounded-xl transition-colors">
                <XCircle size={20} className="text-slate-400" />
              </button>
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white">Fichiers: {selectedProjectForFiles.projectType}</h2>
                <p className="text-xs text-slate-500">Client: {selectedProjectForFiles.name}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="card p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2"><Folder size={20} className="text-primary" /><span>Fichiers du Projet</span></h3>
                  <label className="btn px-4 py-2 text-sm cursor-pointer flex items-center space-x-2">
                    <Upload size={16} /><span>Uploader</span>
                    <input type="file" className="hidden" onChange={(e) => handleProjectFileUpload(e, selectedProjectForFiles.id)} />
                  </label>
                </div>
                {projectFiles.length === 0 ? (
                  <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <Folder size={32} className="text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">Aucun fichier pour ce projet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {projectFiles.map(file => (
                      <div key={file.id} className="flex items-center justify-between bg-slate-50 dark:bg-dark-100/50 rounded-xl p-3">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center overflow-hidden">
                            {file.fileType?.includes('image') ? <img src={file.fileUrl} alt={file.fileName} className="w-9 h-9 object-cover" /> : <FileIcon size={18} className="text-primary" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[160px]">{file.fileName}</p>
                            <p className="text-[10px] text-slate-400">{new Date(file.createdAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <a href={file.fileUrl} target="_blank" rel="noreferrer" className="p-1.5 hover:text-primary text-slate-400"><Download size={14} /></a>
                          <button onClick={() => deleteProjectFile(file.id, selectedProjectForFiles.id)} className="p-1.5 hover:text-red-500 text-slate-400"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="card p-6">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center space-x-2 mb-6"><Activity size={20} className="text-primary" /><span>Journal d'Activité</span></h3>
                {activityLogs.length === 0 ? (
                  <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                    <Activity size={32} className="text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400">Aucune activité enregistrée</p>
                  </div>
                ) : (
                  <div className="relative pl-4 space-y-4">
                    <div className="absolute left-[7px] top-0 bottom-0 w-0.5 bg-slate-100 dark:bg-slate-800"></div>
                    {activityLogs.map(log => (
                      <div key={log.id} className="relative flex items-start space-x-3">
                        <div className={`w-3.5 h-3.5 rounded-full flex-shrink-0 mt-1 border-2 border-white dark:border-dark-200 ${log.action === 'STATUS_CHANGED' ? 'bg-blue-500' : log.action === 'FILE_UPLOADED' ? 'bg-green-500' : log.action === 'FILE_DELETED' ? 'bg-red-500' : log.action === 'ASSIGNED_DEV' ? 'bg-purple-500' : 'bg-slate-400'}`}></div>
                        <div className="bg-slate-50 dark:bg-dark-100/50 rounded-xl p-3 flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{log.action.replace(/_/g, ' ')}</span>
                            <span className="text-[10px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300">{log.details}</p>
                          {log.user && <p className="text-[10px] text-primary mt-1">Par {log.user.name}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="card overflow-hidden">
             <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-max">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Titre</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Description</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Prix de départ (DH)</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Chargement des services...</td></tr>
                  ) : services.length === 0 ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Aucun service trouvé.</td></tr>
                  ) : (
                    services.map((service) => (
                      <tr key={service.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-dark-100/50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-900 dark:text-white">{service.title}</td>
                        <td className="py-4 px-6 text-slate-500 text-sm max-w-xs truncate">{service.description}</td>
                        <td className="py-4 px-6 text-slate-700 dark:text-slate-300">{service.startingPrice} DH</td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button onClick={() => handleOpenServiceModal(service)} className="text-sm font-medium text-primary hover:underline px-2">Éditer</button>
                          <button onClick={() => handleDeleteService(service.id)} className="text-sm font-medium text-red-500 hover:underline px-2">Supprimer</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'portfolio' && (
           <div className="card overflow-hidden">
             <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-max">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Projet</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Description</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400">Technologies</th>
                    <th className="py-4 px-6 font-semibold text-slate-500 dark:text-slate-400 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Chargement des projets...</td></tr>
                  ) : portfolio.length === 0 ? (
                    <tr><td colSpan="4" className="py-8 text-center text-slate-500">Aucun projet trouvé.</td></tr>
                  ) : (
                    portfolio.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-dark-100/50 transition-colors">
                        <td className="py-4 px-6 font-medium text-slate-900 dark:text-white flex items-center space-x-3">
                          <img src={item.image} alt={item.title} className="w-10 h-10 rounded object-cover" />
                          <span>{item.title}</span>
                        </td>
                        <td className="py-4 px-6 text-slate-500 text-sm max-w-xs truncate">{item.description}</td>
                        <td className="py-4 px-6 text-slate-700 dark:text-slate-300 text-sm truncate max-w-[150px]">{item.techStack}</td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button onClick={() => handleOpenPortfolioModal(item)} className="text-sm font-medium text-primary hover:underline px-2">Éditer</button>
                          <button onClick={() => handleDeletePortfolio(item.id)} className="text-sm font-medium text-red-500 hover:underline px-2">Supprimer</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal App Overlay (Service) */}
        {isServiceModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-dark-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-fadeInUp">
              <button 
                onClick={() => setIsServiceModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XCircle size={24} />
              </button>
              <h2 className="text-2xl font-bold mb-6">{currentService ? 'Éditer le Service' : 'Nouveau Service'}</h2>
              
              <form onSubmit={handleServiceSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Titre du Service</label>
                  <input required type="text" className="input" value={serviceForm.title} onChange={e => setServiceForm({...serviceForm, title: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Prix de départ (DH)</label>
                  <input required type="number" className="input" value={serviceForm.startingPrice} onChange={e => setServiceForm({...serviceForm, startingPrice: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea required rows="4" className="input resize-none" value={serviceForm.description} onChange={e => setServiceForm({...serviceForm, description: e.target.value})}></textarea>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button type="button" onClick={() => setIsServiceModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
                  <button type="submit" className="btn px-6 py-2">Enregistrer</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal App Overlay (Portfolio) */}
        {isPortfolioModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-dark-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-fadeInUp max-h-screen overflow-y-auto">
              <button 
                onClick={() => setIsPortfolioModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XCircle size={24} />
              </button>
              <h2 className="text-2xl font-bold mb-6">{currentPortfolio ? 'Éditer le Projet' : 'Nouveau Projet'}</h2>
              
              <form onSubmit={handlePortfolioSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Titre du Projet</label>
                  <input required type="text" className="input" value={portfolioForm.title} onChange={e => setPortfolioForm({...portfolioForm, title: e.target.value})} />
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Image du Projet (PC Fichier)</label>
                    <input type="file" accept="image/*" className="input" onChange={e => {
                      if (e.target.files && e.target.files.length > 0) {
                        setPortfolioForm({...portfolioForm, imageFile: e.target.files[0], imageUrl: ''});
                      }
                    }} />
                  </div>
                  <div className="text-center text-sm font-bold text-slate-400">--- OU ---</div>
                  <div>
                    <label className="block text-sm font-medium mb-2">URL de l'image (Lien web)</label>
                    <input type="text" className="input" placeholder="https://..." value={portfolioForm.imageUrl} onChange={e => setPortfolioForm({...portfolioForm, imageUrl: e.target.value, imageFile: null})} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Technologies (séparées par des virgules)</label>
                  <input required type="text" className="input" placeholder="React, Node.js, MySQL..." value={portfolioForm.techStack} onChange={e => setPortfolioForm({...portfolioForm, techStack: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea required rows="4" className="input resize-none" value={portfolioForm.description} onChange={e => setPortfolioForm({...portfolioForm, description: e.target.value})}></textarea>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button type="button" onClick={() => setIsPortfolioModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
                  <button type="submit" className="btn px-6 py-2">Enregistrer</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal App Overlay (Project Request Edit) */}
        {isRequestModalOpen && currentRequest && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-dark-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-fadeInUp">
              <button 
                onClick={() => setIsRequestModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XCircle size={24} />
              </button>
              <h2 className="text-2xl font-bold mb-2">Gérer le Projet</h2>
              <p className="text-sm text-slate-500 mb-6 font-medium">Demande de {currentRequest.name} - {currentRequest.projectType}</p>
              
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Statut</label>
                    <select required className="input" value={requestForm.status} onChange={e => setRequestForm({...requestForm, status: e.target.value})}>
                      <option value="pending">En attente</option>
                      <option value="active">Actif</option>
                      <option value="completed">Terminé</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Deadline (Date limite)</label>
                    <input type="text" className="input" placeholder="ex: 15 Octobre" value={requestForm.deadline} onChange={e => setRequestForm({...requestForm, deadline: e.target.value})} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Assigner à (Développeur)</label>
                    <select 
                      className="input" 
                      value={requestForm.assignedTo} 
                      onChange={e => setRequestForm({...requestForm, assignedTo: e.target.value})}
                    >
                      <option value="">Non assigné</option>
                      {team.map(dev => (
                        <option key={dev.id} value={dev.id}>{dev.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Revenu Facturé (DH)</label>
                    <input type="number" className="input" placeholder="ex: 1500" value={requestForm.actualRevenue} onChange={e => setRequestForm({...requestForm, actualRevenue: e.target.value})} />
                  </div>
                </div>

                <div className="pt-4 flex justify-end space-x-3">
                  <button type="button" onClick={() => setIsRequestModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
                  <button type="submit" className="btn px-6 py-2">Mettre à jour</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal App Overlay (Team Member Invitation) */}
        {isTeamModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-dark-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-fadeInUp">
              <button 
                onClick={() => setIsTeamModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XCircle size={24} />
              </button>
              <h2 className="text-2xl font-bold mb-6">Ajouter un Membre à l'Équipe</h2>
              
              <form onSubmit={handleTeamSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Nom Complet</label>
                  <input required type="text" className="input" placeholder="Yassine ..." value={teamForm.name} onChange={e => setTeamForm({...teamForm, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Adresse Email</label>
                  <input required type="email" className="input" placeholder="dev@yacinetech.com" value={teamForm.email} onChange={e => setTeamForm({...teamForm, email: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Mot de passe temporaire</label>
                  <input required type="password" className="input" value={teamForm.password} onChange={e => setTeamForm({...teamForm, password: e.target.value})} />
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button type="button" onClick={() => setIsTeamModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
                  <button type="submit" className="btn px-6 py-2">Créer le compte</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal App Overlay (Kanban Task) */}
        {isTaskModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-dark-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative animate-fadeInUp">
              <button 
                onClick={() => setIsTaskModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <XCircle size={24} />
              </button>
              <h2 className="text-2xl font-bold mb-6">{currentTask ? 'Éditer la Tâche' : 'Nouvelle Tâche'}</h2>
              
              <form onSubmit={handleTaskSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Titre de la tâche</label>
                  <input required type="text" className="input" value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Statut</label>
                    <select className="input" value={taskForm.status} onChange={e => setTaskForm({...taskForm, status: e.target.value})}>
                      <option value="todo">À faire</option>
                      <option value="in-progress">En cours</option>
                      <option value="review">En révision</option>
                      <option value="done">Terminé</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Priorité</label>
                    <select className="input" value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}>
                      <option value="low">Basse</option>
                      <option value="medium">Moyenne</option>
                      <option value="high">Haute</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Assigner à</label>
                    <select className="input" value={taskForm.assignedTo} onChange={e => setTaskForm({...taskForm, assignedTo: e.target.value})}>
                      <option value="">Non assigné</option>
                      {team.map(dev => (
                        <option key={dev.id} value={dev.id}>{dev.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Deadline</label>
                    <input type="text" className="input" placeholder="ex: Demain 14h" value={taskForm.deadline} onChange={e => setTaskForm({...taskForm, deadline: e.target.value})} />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea rows="4" className="input resize-none" value={taskForm.description} onChange={e => setTaskForm({...taskForm, description: e.target.value})}></textarea>
                </div>

                <div className="pt-4 flex justify-end space-x-3">
                  <button type="button" onClick={() => setIsTaskModalOpen(false)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Annuler</button>
                  <button type="submit" className="btn px-6 py-2">Enregistrer</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
