require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const http = require("http");
const { Server } = require("socket.io");
const nodemailer = require("nodemailer");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const prisma = new PrismaClient();
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*", methods: ["GET", "POST"] } });

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey123";

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

// ── Auth Middleware ──────────────────────────────────────────────────────────
const authenticate = (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token provided." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(400).json({ error: "Invalid token." });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") return res.status(403).json({ error: "Admin only." });
  next();
};

// ── Socket.io ────────────────────────────────────────────────────────────────
const onlineUsers = new Map(); // userId → socketId

io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  socket.on("join", (userId) => {
    if (userId) {
      onlineUsers.set(Number(userId), socket.id);
      io.emit("userStatusChange", Array.from(onlineUsers.keys()));
    }
  });

  socket.on("joinProjectRoom", (projectId) => {
    socket.join(`project_${projectId}`);
  });

  socket.on("sendPrivateMessage", async (data) => {
    const { senderId, receiverId, message, fileUrl } = data;
    try {
      const saved = await prisma.chatMessage.create({
        data: { senderId, receiverId, message, fileUrl },
        include: { sender: { select: { id: true, name: true } } },
      });
      io.emit("newPrivateMessage", saved);
    } catch (e) { console.error(e); }
  });

  socket.on("sendProjectMessage", async (data) => {
    const { senderId, projectId, message, fileUrl } = data;
    try {
      const saved = await prisma.chatMessage.create({
        data: { senderId, projectId, message, fileUrl },
        include: { sender: { select: { id: true, name: true } } },
      });
      io.to(`project_${projectId}`).emit("newProjectMessage", saved);
    } catch (e) { console.error(e); }
  });

  socket.on("userTyping", (d) => socket.broadcast.emit("userTyping", d));
  socket.on("userStopTyping", (d) => socket.broadcast.emit("userStopTyping", d));
  socket.on("taskChange", (d) => io.emit("taskUpdated", d));

  socket.on("disconnect", () => {
    for (const [uid, sid] of onlineUsers.entries()) {
      if (sid === socket.id) { onlineUsers.delete(uid); break; }
    }
    io.emit("userStatusChange", Array.from(onlineUsers.keys()));
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// PUBLIC ROUTES
// ══════════════════════════════════════════════════════════════════════════════

// Login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email.trim() } });
    if (!user) return res.status(401).json({ error: "Invalid email or password." });
    const valid = await bcrypt.compare(password.trim(), user.password);
    if (!valid) return res.status(401).json({ error: "Invalid email or password." });
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { console.error(e); res.status(500).json({ error: "Login failed." }); }
});

// Public: Services
app.get("/api/services", async (req, res) => {
  try { res.json(await prisma.service.findMany({ orderBy: { createdAt: "asc" } })); }
  catch { res.status(500).json({ error: "Failed to fetch services" }); }
});

// Public: Portfolio
app.get("/api/portfolio", async (req, res) => {
  try { res.json(await prisma.portfolio.findMany({ orderBy: { createdAt: "desc" } })); }
  catch { res.status(500).json({ error: "Failed to fetch portfolio" }); }
});

// Public: Submit project request
app.post("/api/requests", async (req, res) => {
  try {
    const { name, email, projectType, budget, deadline, description } = req.body;
    const projectRequest = await prisma.projectRequest.create({
      data: { name, email, projectType, budget, deadline, description },
    });

    // Notify all admins
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
    for (const admin of admins) {
      const notif = await prisma.notification.create({
        data: {
          userId: admin.id,
          title: "Nouvelle demande de projet",
          message: `${name} a soumis une demande: ${projectType}`,
          type: "info",
          projectId: projectRequest.id,
        },
      });
      const sid = onlineUsers.get(admin.id);
      if (sid) io.to(sid).emit("newNotification", notif);
    }
    res.status(201).json(projectRequest);
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed to submit request" }); }
});


// Public: AI Chatbot
app.post("/api/chatbot", async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: "Gemini API key is missing. Integration not properly configured." });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ 
      model: "gemini-3.1-flash-lite-preview",
      systemInstruction: "Tu es YacineBot, l'assistant virtuel poli et bienveillant de l'équipe YacineTech. Tes réponses doivent être courtes et rédigées en français impeccable. YacineTech est une agence créative digitale proposant des services professionnels de Développement Web et Création de sites internet. Les tarifs de base sont d'environ 2500 DH pour la création logicielle/web, et de 1500 DH pour des travaux exclusifs de Web Design. N'énonce pas les prix si on ne te le demande pas. Si un client potentiel veut discuter d'un grand projet, ou est difficile, propose-lui poliment de contacter le fondateur directement via WhatsApp à ce lien : https://wa.me/212711276500."
    });

    const chat = model.startChat({
      history: history || [], // Format expected: [{role: 'user', parts: [{text: '..'}]}, {role: 'model', parts: [{text: '..'}]}]
    });

    const result = await chat.sendMessage(message);
    const responseText = result.response.text();

    res.json({ text: responseText });
  } catch (error) {
    console.error("Chatbot process error", error);
    res.status(500).json({ error: "Encountered an internal error processing the AI response." });
  }
});

// Public: Contact form
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    const msg = await prisma.contactMessage.create({ data: { name, email, message } });
    
    // Attempt to forward the email
    if (process.env.EMAIL_PASS) {
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER || "khouribechyassine14@gmail.com",
          to: "khouribechyassine14@gmail.com",
          subject: `Nouveau Message de Contact: ${name}`,
          html: `
            <h2>Nouveau Message depuis YacineTech</h2>
            <p><strong>Nom:</strong> ${name}</p>
            <p><strong>Email Email:</strong> ${email}</p>
            <hr />
            <p><strong>Message:</strong></p>
            <p>${message}</p>
          `
        });
      } catch (mailError) {
        console.error("Nodemailer forwarding failed:", mailError);
        // We do not throw the error here so the user still sees a success message
        // since the database save succeeded.
      }
    }

    res.status(201).json(msg);
  } catch { res.status(500).json({ error: "Failed to send message" }); }
});

// Chat file upload
app.post("/api/chat/upload", authenticate, upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ fileUrl: `http://localhost:${PORT}/uploads/${req.file.filename}` });
});

// ══════════════════════════════════════════════════════════════════════════════
// ADMIN DASHBOARD ROUTES
// ══════════════════════════════════════════════════════════════════════════════

// Stats (role-aware)
app.get("/api/admin/stats", authenticate, async (req, res) => {
  try {
    const isDev = req.user.role === "DEVELOPER";
    const baseWhere = isDev ? { assignments: { some: { developerId: req.user.id } } } : {};

    const [totalProjects, activeProjects, completedProjects] = await prisma.$transaction([
      prisma.projectRequest.count({ where: baseWhere }),
      prisma.projectRequest.count({ where: { ...baseWhere, status: "active" } }),
      prisma.projectRequest.count({ where: { ...baseWhere, status: "completed" } }),
    ]);

    let totalRevenue = 0, uniqueClientsCount = 0;
    if (!isDev) {
      const revenueAgg = await prisma.projectRequest.aggregate({ _sum: { actualRevenue: true } });
      totalRevenue = revenueAgg._sum.actualRevenue || 0;
      const emails = await prisma.projectRequest.findMany({ select: { email: true } });
      uniqueClientsCount = new Set(emails.map((e) => e.email)).size;
    }

    res.json({ totalClients: uniqueClientsCount, totalProjects, activeProjects, completedProjects, totalRevenue });
  } catch (e) { res.status(500).json({ error: "Failed to fetch stats" }); }
});

// Get all contact messages (admin only)
app.get("/api/admin/messages", authenticate, isAdmin, async (req, res) => {
  try {
    const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
    res.json(messages);
  } catch { res.status(500).json({ error: "Failed to fetch messages" }); }
});

// Get all project requests (role-aware)
app.get("/api/admin/requests", authenticate, async (req, res) => {
  try {
    const isDev = req.user.role === "DEVELOPER";
    const where = isDev ? { assignments: { some: { developerId: req.user.id } } } : {};
    const requests = await prisma.projectRequest.findMany({ 
      where, 
      include: { assignments: true, tasks: true },
      orderBy: { createdAt: "desc" } 
    });
    
    const formattedRequests = requests.map(req => {
      const assignedTo = req.assignments.length > 0 ? String(req.assignments[0].developerId) : '';
      return { ...req, assignedTo };
    });
    
    res.json(formattedRequests);
  } catch { res.status(500).json({ error: "Failed to fetch requests" }); }
});

// Update project request (admin only)
app.patch("/api/admin/requests/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { status, assignedTo, deadline, actualRevenue } = req.body;

    const existing = await prisma.projectRequest.findUnique({ where: { id: projectId } });
    if (!existing) return res.status(404).json({ error: "Not found" });

    const updateData = {};
    if (status !== undefined) updateData.status = status;
    if (deadline !== undefined) updateData.deadline = deadline;
    if (actualRevenue !== undefined) updateData.actualRevenue = parseInt(actualRevenue);

    const updated = await prisma.projectRequest.update({ where: { id: projectId }, data: updateData });

    // Log status change & notify assigned devs
    if (status && status !== existing.status) {
      await prisma.activityLog.create({
        data: { projectId, userId: req.user.id, action: "STATUS_CHANGED", details: `Status: ${existing.status} → ${status}` },
      });
      const assignments = await prisma.projectAssignment.findMany({ where: { projectId } });
      for (const a of assignments) {
        const notif = await prisma.notification.create({
          data: { userId: a.developerId, title: "Projet mis à jour", message: `${updated.name} → ${status}`, type: "project_update", projectId },
        });
        const sid = onlineUsers.get(a.developerId);
        if (sid) io.to(sid).emit("newNotification", notif);
      }
      io.to(`project_${projectId}`).emit("projectUpdated", updated);
    }

    // Assign developer
    if (assignedTo) {
      const devId = parseInt(assignedTo);
      // Avoid duplicate assignment
      const exists = await prisma.projectAssignment.findFirst({ where: { projectId, developerId: devId } });
      if (!exists) {
        await prisma.projectAssignment.create({ data: { projectId, developerId: devId, assignedByAdmin: req.user.email } });
        await prisma.activityLog.create({
          data: { projectId, userId: req.user.id, action: "ASSIGNED_DEV", details: `Developer ID ${devId} assigned` },
        });
        const notif = await prisma.notification.create({
          data: { userId: devId, title: "Nouveau projet assigné", message: `Vous avez été assigné à "${updated.name}"`, type: "info", projectId },
        });
        const sid = onlineUsers.get(devId);
        if (sid) io.to(sid).emit("newNotification", notif);
      }
    }

    res.json(updated);
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed to update request" }); }
});

// Team management
app.get("/api/admin/team", authenticate, async (req, res) => {
  try {
    const team = await prisma.user.findMany({
      where: { role: "DEVELOPER" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    res.json(team);
  } catch { res.status(500).json({ error: "Failed to fetch team" }); }
});

app.post("/api/admin/team", authenticate, isAdmin, async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: "Email already in use." });
    const hashed = await bcrypt.hash(password, 10);
    const dev = await prisma.user.create({ data: { name, email, password: hashed, role: "DEVELOPER" } });
    res.status(201).json({ id: dev.id, name: dev.name, email: dev.email, role: dev.role });
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed to add team member" }); }
});

app.delete("/api/admin/team/:id", authenticate, isAdmin, async (req, res) => {
  try {
    await prisma.user.deleteMany({ where: { id: parseInt(req.params.id), role: "DEVELOPER" } });
    res.status(204).send();
  } catch { res.status(500).json({ error: "Failed to delete team member" }); }
});

// Clients (grouped by email)
app.get("/api/admin/clients", authenticate, isAdmin, async (req, res) => {
  try {
    const projects = await prisma.projectRequest.findMany({ orderBy: { createdAt: "desc" } });
    const map = new Map();
    for (const p of projects) {
      if (!map.has(p.email)) map.set(p.email, { name: p.name, email: p.email, projects: [] });
      map.get(p.email).projects.push(p);
    }
    res.json(Array.from(map.values()));
  } catch { res.status(500).json({ error: "Failed to fetch clients" }); }
});

// Developer performance
app.get("/api/admin/performance", authenticate, isAdmin, async (req, res) => {
  try {
    const developers = await prisma.user.findMany({ where: { role: "DEVELOPER" }, select: { id: true, name: true, email: true } });
    const performance = await Promise.all(
      developers.map(async (dev) => {
        const [completedTasks, totalTasks, assignments] = await prisma.$transaction([
          prisma.projectTask.count({ where: { assignedTo: dev.id, status: "done" } }),
          prisma.projectTask.count({ where: { assignedTo: dev.id } }),
          prisma.projectAssignment.findMany({ where: { developerId: dev.id }, include: { project: true } }),
        ]);
        const activeProjects = assignments.filter((a) => a.project.status === "active").length;
        const completedProjects = assignments.filter((a) => a.project.status === "completed").length;
        const revenueGenerated = assignments.reduce((s, a) => s + (a.project.actualRevenue || 0), 0);
        return { ...dev, completedTasks, totalTasks, activeProjects, completedProjects, revenueGenerated };
      })
    );
    res.json(performance);
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed to fetch performance" }); }
});

// Services CRUD
app.post("/api/admin/services", authenticate, isAdmin, async (req, res) => {
  try {
    const { title, description, startingPrice } = req.body;
    res.status(201).json(await prisma.service.create({ data: { title, description, startingPrice: parseInt(startingPrice) } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});
app.put("/api/admin/services/:id", authenticate, isAdmin, async (req, res) => {
  try {
    const { title, description, startingPrice } = req.body;
    res.json(await prisma.service.update({ where: { id: parseInt(req.params.id) }, data: { title, description, startingPrice: parseInt(startingPrice) } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});
app.delete("/api/admin/services/:id", authenticate, isAdmin, async (req, res) => {
  try { await prisma.service.delete({ where: { id: parseInt(req.params.id) } }); res.status(204).send(); }
  catch { res.status(500).json({ error: "Failed" }); }
});

// Portfolio CRUD
app.post("/api/admin/portfolio", authenticate, isAdmin, upload.single("image"), async (req, res) => {
  try {
    const { title, description, techStack, imageUrl } = req.body;
    const image = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : imageUrl;
    res.status(201).json(await prisma.portfolio.create({ data: { title, description, image, techStack } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});
app.put("/api/admin/portfolio/:id", authenticate, isAdmin, upload.single("image"), async (req, res) => {
  try {
    const { title, description, techStack, imageUrl } = req.body;
    const image = req.file ? `http://localhost:${PORT}/uploads/${req.file.filename}` : imageUrl;
    res.json(await prisma.portfolio.update({ where: { id: parseInt(req.params.id) }, data: { title, description, image, techStack } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});
app.delete("/api/admin/portfolio/:id", authenticate, isAdmin, async (req, res) => {
  try { await prisma.portfolio.delete({ where: { id: parseInt(req.params.id) } }); res.status(204).send(); }
  catch { res.status(500).json({ error: "Failed" }); }
});

// ── CHAT ──────────────────────────────────────────────────────────────────────
app.get("/api/chat/:targetId", authenticate, async (req, res) => {
  try {
    const uid = req.user.id, tid = parseInt(req.params.targetId);
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const messages = await prisma.chatMessage.findMany({
      where: { OR: [{ senderId: uid, receiverId: tid }, { senderId: tid, receiverId: uid }], projectId: null },
      include: { sender: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" }, // Descending to fetch latest first
      take: limit,
      skip: offset,
    });
    res.json(messages.reverse());
  } catch { res.status(500).json({ error: "Failed to fetch chat" }); }
});

app.get("/api/chat/project/:projectId", authenticate, async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    
    // Strict Security Authorization
    if (req.user.role !== 'ADMIN') {
      const assignment = await prisma.projectAssignment.findFirst({
        where: { projectId, developerId: req.user.id }
      });
      if (!assignment) return res.status(403).json({ error: "Non autorisé: non assigné à ce projet." });
    }

    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const messages = await prisma.chatMessage.findMany({
      where: { projectId },
      include: { sender: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    });
    res.json(messages.reverse());
  } catch { res.status(500).json({ error: "Failed to fetch chat" }); }
});

// ── TASKS ─────────────────────────────────────────────────────────────────────
app.get("/api/projects/:projectId/tasks", authenticate, async (req, res) => {
  try {
    res.json(await prisma.projectTask.findMany({ where: { projectId: parseInt(req.params.projectId) }, orderBy: { createdAt: "asc" } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});

app.post("/api/tasks", authenticate, isAdmin, async (req, res) => {
  try {
    const { title, description, status, assignedTo, priority, deadline, projectId } = req.body;
    const task = await prisma.projectTask.create({
      data: { projectId: parseInt(projectId), title, description, status: status || "todo", assignedTo: assignedTo ? parseInt(assignedTo) : null, priority: priority || "medium", deadline },
    });
    await prisma.activityLog.create({ data: { projectId: parseInt(projectId), userId: req.user.id, action: "TASK_CREATED", details: `Task created: ${title}` } });
    res.status(201).json(task);
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed" }); }
});

app.patch("/api/tasks/:id", authenticate, async (req, res) => {
  try {
    const { title, description, status, assignedTo, priority, deadline } = req.body;
    const task = await prisma.projectTask.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!task) return res.status(404).json({ error: "Not found" });
    const updated = await prisma.projectTask.update({
      where: { id: task.id },
      data: {
        title: title ?? task.title,
        description: description ?? task.description,
        status: status ?? task.status,
        assignedTo: assignedTo !== undefined ? (assignedTo ? parseInt(assignedTo) : null) : task.assignedTo,
        priority: priority ?? task.priority,
        deadline: deadline ?? task.deadline,
      },
    });
    io.emit("taskUpdated", updated);
    res.json(updated);
  } catch { res.status(500).json({ error: "Failed" }); }
});

app.delete("/api/tasks/:id", authenticate, isAdmin, async (req, res) => {
  try { await prisma.projectTask.delete({ where: { id: parseInt(req.params.id) } }); res.status(204).send(); }
  catch { res.status(500).json({ error: "Failed" }); }
});

// ── NOTIFICATIONS ─────────────────────────────────────────────────────────────
app.get("/api/notifications", authenticate, async (req, res) => {
  try {
    res.json(await prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: "desc" }, take: 50 }));
  } catch { res.status(500).json({ error: "Failed" }); }
});

app.patch("/api/notifications/:id/read", authenticate, async (req, res) => {
  try {
    await prisma.notification.updateMany({ where: { id: parseInt(req.params.id), userId: req.user.id }, data: { isRead: true } });
    res.json({ ok: true });
  } catch { res.status(500).json({ error: "Failed" }); }
});

app.patch("/api/notifications/read-all", authenticate, async (req, res) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.user.id, isRead: false }, data: { isRead: true } });
    res.json({ ok: true });
  } catch { res.status(500).json({ error: "Failed" }); }
});

// ── FILES ─────────────────────────────────────────────────────────────────────
app.get("/api/projects/:id/files", authenticate, async (req, res) => {
  try {
    res.json(await prisma.projectFile.findMany({ where: { projectId: parseInt(req.params.id) }, orderBy: { createdAt: "desc" } }));
  } catch { res.status(500).json({ error: "Failed" }); }
});

app.post("/api/projects/:id/files", authenticate, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const projectId = parseInt(req.params.id);
    const fileUrl = `http://localhost:${PORT}/uploads/${req.file.filename}`;
    const pf = await prisma.projectFile.create({
      data: { projectId, fileName: req.file.originalname, fileUrl, fileType: req.file.mimetype, uploadedBy: req.user.id },
    });
    await prisma.activityLog.create({ data: { projectId, userId: req.user.id, action: "FILE_UPLOADED", details: `Uploaded: ${req.file.originalname}` } });
    res.status(201).json(pf);
  } catch (e) { console.error(e); res.status(500).json({ error: "Failed to upload file" }); }
});

app.delete("/api/files/:id", authenticate, async (req, res) => {
  try {
    const file = await prisma.projectFile.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!file) return res.status(404).json({ error: "Not found" });
    if (req.user.role !== "ADMIN" && req.user.id !== file.uploadedBy) return res.status(403).json({ error: "Forbidden" });
    await prisma.projectFile.delete({ where: { id: file.id } });
    await prisma.activityLog.create({ data: { projectId: file.projectId, userId: req.user.id, action: "FILE_DELETED", details: `Deleted: ${file.fileName}` } });
    res.status(204).send();
  } catch { res.status(500).json({ error: "Failed" }); }
});

// ── ACTIVITY LOGS ─────────────────────────────────────────────────────────────
app.get("/api/activity-logs/:projectId", authenticate, async (req, res) => {
  try {
    const logs = await prisma.activityLog.findMany({
      where: { projectId: parseInt(req.params.projectId) },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(logs);
  } catch { res.status(500).json({ error: "Failed" }); }
});

// ── STATIC FRONTEND SERVING (PRODUCTION) ──────────────────────────────────────
const clientDistPath = path.join(__dirname, "../client/dist");
app.use(express.static(clientDistPath));

app.get("*", (req, res) => {
  res.sendFile(path.join(clientDistPath, "index.html"));
});

// ─────────────────────────────────────────────────────────────────────────────
server.listen(PORT, () => console.log(`🚀 YacineTech Server running on port ${PORT}`));
