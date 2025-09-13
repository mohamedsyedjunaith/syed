// server.js
import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import cors from "cors";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import cron from "node-cron";

const app = express();
const PORT = 5500;
const MONGO_URI = "mongodb://localhost:27017/smartBellDB";
const JWT_SECRET = "superstrongrandomkey123!@#";

app.use(cors());
app.use(express.json());

// ------------------- MongoDB -------------------
mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// ------------------- Models -------------------
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  fullName: { type: String, required: true }, // full teacher name
  password: { type: String, required: true },
  role: { type: String, enum: ["admin","staff","student"], default: "student" },
  email: { type: String },
  subjects: { type: [String], default: [] },
  pastSuccessRate: { type: Number, default: 1 }
});
const User = mongoose.model("User", userSchema);

const timetableSchema = new mongoose.Schema({
  period: Number,
  time: String,
  subject: String,
  teacher: String,
  staffId: String,
  status: { type: String, default: "present" },
  assignments: { type: Number, default: 0 }
});
const Timetable = mongoose.model("Timetable", timetableSchema);

// ------------------- Default Timetable -------------------
const defaultTimetableData = [
  { period: 1, time: "08:45 - 09:40", subject: "Control System", teacher: "Dr.S.Usha", staffId: "T001" },
  { period: 2, time: "09:40 - 10:25", subject: "SIM", teacher: "Mr.S.Chandrasekar", staffId: "T002" },
  { period: 3, time: "10:45 - 11:30", subject: "Python", teacher: "Ms.J.Gowthami", staffId: "T003" },
  { period: 4, time: "11:30 - 12:15", subject: "TPDE", teacher: "Mr.B.Jeevanandan", staffId: "T004" },
  { period: 5, time: "13:15 - 14:00", subject: "MCI", teacher: "Dr.M.Karthik", staffId: "T005" },
  { period: 6, time: "14:00 - 14:45", subject: "PST", teacher: "Dr.P.Magudeshwaran", staffId: "T006" },
  { period: 7, time: "15:00 - 15:45", subject: "Coding Practice", teacher: "Dr.M.Sivachitra", staffId: "T007" },
  { period: 8, time: "15:45 - 16:30", subject: "Mentor", teacher: "Dr.N.Priyadharshini", staffId: "T008" },
];

async function seedTimetable() {
  const count = await Timetable.countDocuments();
  if (count === 0) {
    await Timetable.insertMany(defaultTimetableData.map(d => ({ ...d, status:"present", assignments:0 })));
    console.log("✅ Default timetable seeded!");
  }
}
seedTimetable();

// ------------------- Auth -------------------
app.post("/api/signup", async (req, res) => {
  try {
    const { username, fullName, password, role, email, subjects } = req.body;
    if(!username || !password || !role || !fullName) 
      return res.status(400).json({ success:false, message:"All fields required" });

    const existing = await User.findOne({ username });
    if(existing) return res.status(409).json({ success:false, message:"Username exists" });

    const hashed = await bcrypt.hash(password, 10);
    await new User({ username, fullName, password:hashed, role, email, subjects }).save();
    res.status(201).json({ success:true, message:"User created successfully" });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

app.post("/api/login", async (req,res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if(!user) return res.status(401).json({ success:false, message:"Invalid username or password" });

    const valid = await bcrypt.compare(password, user.password);
    if(!valid) return res.status(401).json({ success:false, message:"Invalid username or password" });

    const token = jwt.sign({ username:user.username, role:user.role }, JWT_SECRET, { expiresIn:"1h" });
    res.json({ success:true, token, role:user.role, fullName:user.fullName });
  } catch(err){ res.status(500).json({ success:false, message:err.message }); }
});

// ------------------- Nodemailer -------------------
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: { user: "syedjunaith143@gmail.com", pass: "YOUR_APP_PASSWORD" }
});
transporter.verify((err) => { if(err) console.error(err); else console.log("✅ Email ready"); });

async function sendEmail(to, subject, message) {
  const htmlContent = `<h3>${subject}</h3><p>${message}</p>`;
  await transporter.sendMail({ from:'Smart School Bell <syedjunaith143@gmail.com>', to, subject, text:message, html:htmlContent });
}

// ------------------- JWT Middleware -------------------
function authenticateJWT(req,res,next){
  const authHeader = req.headers.authorization;
  if(!authHeader) return res.status(401).json({ success:false, message:"Missing token" });
  const token = authHeader.split(" ")[1];
  jwt.verify(token, JWT_SECRET, (err, user)=>{
    if(err) return res.status(403).json({ success:false, message:"Invalid token" });
    req.user = user;
    next();
  });
}

function authorizeAdmin(req,res,next){
  if(req.user.role !== "admin") return res.status(403).json({ success:false, message:"Admin access required" });
  next();
}

// ------------------- Timetable -------------------
app.get("/timetable", async (req,res)=>{
  try{
    const timetable = await Timetable.find().sort({ period:1 });
    res.json({ success:true, data:timetable });
  } catch(err){ res.status(500).json({ success:false, message:err.message }); }
});

// ------------------- Smart Auto-Substitute -------------------
async function smartAssignSubstitute(absentStaffId, period) {
  const absentPeriod = await Timetable.findOne({ staffId: absentStaffId, period });
  if(!absentPeriod) return;

  const allStaff = await User.find({ role:"staff", username: { $ne: absentStaffId } });

  const candidates = [];
  for(const staff of allStaff){
    const busy = await Timetable.findOne({ period, staffId: staff.username });
    if(!busy) {
      const expertise = staff.subjects.includes(absentPeriod.subject) ? 2 : 1;
      const score = expertise * (staff.pastSuccessRate || 1);
      candidates.push({ staff, score });
    }
  }

  if(candidates.length === 0) return;

  candidates.sort((a,b)=>b.score-a.score);
  const best = candidates[0];

  await Timetable.updateOne(
    { period },
    { teacher: best.staff.fullName, staffId: best.staff.username, status:"substitute", $inc: { assignments:1 } }
  );

  if(best.staff.email)
    await sendEmail(best.staff.email, "Smart Substitute Assigned", `You have been assigned as a substitute for period ${period}`);
  
  console.log(`✅ Smart substitute assigned: ${best.staff.fullName} for period ${period}`);
}

// ------------------- Mark Leave -------------------
app.post("/mark-leave", authenticateJWT, async (req,res)=>{
  try {
    const { staffId } = req.body;
    if(!staffId) return res.status(400).json({ success:false, message:"staffId required" });

    await Timetable.updateMany({ staffId, status:"present" }, { status:"leave" });
    sendEmail("admin@example.com", "Leave Marked", `Leave marked for staff ID: ${staffId}`);

    const leavePeriods = await Timetable.find({ staffId, status:"leave" });
    for(const p of leavePeriods){
      await smartAssignSubstitute(staffId, p.period);
    }

    res.json({ success:true, message:"Leave marked and smart substitute assigned." });
  } catch(err){ res.status(500).json({ success:false, message:err.message }); }
});

// ------------------- Manual Substitute -------------------
app.post("/assign-substitute", authenticateJWT, async (req,res)=>{
  try {
    const { period, newStaffId } = req.body;
    if(!period || !newStaffId) return res.status(400).json({ success:false, message:"All fields required" });

    const staff = await User.findOne({ username: newStaffId });
    if(!staff) return res.status(404).json({ success:false, message:"Staff not found" });

    await Timetable.updateOne(
      { period },
      { teacher: staff.fullName, staffId: staff.username, status:"substitute", $inc: { assignments:1 } }
    );

    res.json({ success:true, message:`Substitute assigned: ${staff.fullName}` });
  } catch(err){ res.status(500).json({ success:false, message:err.message }); }
});

// ------------------- Reset Timetable -------------------
app.post("/reset-timetable", authenticateJWT, authorizeAdmin, async (req,res)=>{
  try {
    await Timetable.deleteMany({});
    await Timetable.insertMany(defaultTimetableData.map(d=>({ ...d, status:"present", assignments:0 })));
    res.json({ success:true, message:"Timetable reset successfully." });
  } catch(err){ res.status(500).json({ success:false, message:err.message }); }
});

// ------------------- Cron Reset -------------------
cron.schedule("0 0 * * *", async ()=>{
  await Timetable.deleteMany({});
  await Timetable.insertMany(defaultTimetableData.map(d=>({ ...d, status:"present", assignments:0 })));
  console.log("✅ Timetable reset via cron");
});

// ------------------- Start Server -------------------
app.listen(PORT, ()=>console.log(`🚀 Server running at http://localhost:${PORT}`));
