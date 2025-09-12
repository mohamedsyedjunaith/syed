import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import cors from "cors";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

const app = express();
const PORT = 5500;

// ------------------- CONFIG -------------------
const MONGO_URI = "mongodb+srv://Mohamed:syed1201@cluster0.ydvxf5q.mongodb.net/smartBellDB?retryWrites=true&w=majority";
const JWT_SECRET = "superstrongrandomkey123!@#";

// Middleware
app.use(cors());
app.use(express.json());

// ------------------- MONGODB -------------------
mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch(err => console.error("❌ MongoDB connection error:", err));

// ------------------- MODELS -------------------
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin","staff","student"], default: "student" }
});
const User = mongoose.model("User", userSchema);

const timetableSchema = new mongoose.Schema({
  period: Number,
  time: String,
  subject: String,
  teacher: String,
  staffId: String,
  status: { type: String, default: "present" } // present, leave, substitute
});
const Timetable = mongoose.model("Timetable", timetableSchema);

// ------------------- AUTH -------------------
// Signup
app.post("/api/signup", async (req, res) => {
  try {
    const { username, password, role } = req.body;
    if(!username || !password || !role)
      return res.status(400).json({ success:false, message:"All fields required" });

    const existing = await User.findOne({ username });
    if(existing) return res.status(409).json({ success:false, message:"Username exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ username, password:hashed, role });
    await user.save();

    res.status(201).json({ success:true, message:"User created successfully" });
  } catch(err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// Login returns token + role
app.post("/api/login", async (req,res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if(!user) return res.status(401).json({ success:false, message:"Invalid username or password" });

    const valid = await bcrypt.compare(password, user.password);
    if(!valid) return res.status(401).json({ success:false, message:"Invalid username or password" });

    const token = jwt.sign({ username:user.username, role:user.role }, JWT_SECRET, { expiresIn:"1h" });
    res.json({ success:true, token, role:user.role });
  } catch(err){
    res.status(500).json({ success:false, message:err.message });
  }
});

// Token middleware
function authenticateToken(req,res,next){
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if(!token) return res.status(401).json({ success:false, message:"No token provided" });

  jwt.verify(token, JWT_SECRET, (err,user)=>{
    if(err) return res.status(403).json({ success:false, message:"Invalid token" });
    req.user = user;
    next();
  });
}

// ------------------- TIMETABLE -------------------
// Get timetable
app.get("/timetable", async (req,res)=>{
  try{
    const timetable = await Timetable.find().sort({ period:1 });
    res.json({ success:true, data:timetable });
  }catch(err){
    res.status(500).json({ success:false, message:err.message });
  }
});

// Mark leave (staff/admin)
app.post("/mark-leave", authenticateToken, async (req,res)=>{
  const { staffId } = req.body;
  if(!staffId) return res.status(400).json({ success:false, message:"staffId required" });
  await Timetable.updateMany({ staffId, status:"present" }, { status:"leave" });
  res.json({ success:true, message:"Leave marked successfully" });
});

// Assign substitute (admin)
app.post("/assign-substitute", authenticateToken, async (req,res)=>{
  if(req.user.role!=="admin") return res.status(403).json({ success:false, message:"Only admin allowed" });

  const { period, newTeacher, newStaffId } = req.body;
  if(!period || !newTeacher || !newStaffId) return res.status(400).json({ success:false, message:"All fields required" });

  await Timetable.updateOne({ period }, { teacher:newTeacher, staffId:newStaffId, status:"substitute" });
  res.json({ success:true, message:"Substitute assigned successfully" });
});

// Update period (admin)
app.post("/update-period", authenticateToken, async (req,res)=>{
  if(req.user.role!=="admin") return res.status(403).json({ success:false, message:"Only admin allowed" });

  const { period, time, subject, teacher, staffId } = req.body;
  if(!period||!time||!subject||!teacher||!staffId)
    return res.status(400).json({ success:false, message:"All fields required" });

  await Timetable.updateOne({ period }, { time, subject, teacher, staffId });
  res.json({ success:true, message:"Period updated successfully" });
});

// ------------------- NODemailer (Contact Form) -------------------
const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: "syedjunaith143@gmail.com",
    pass: 'hehq sqry qqkg decx' // App password
  }
});

// Verify transporter
transporter.verify((error, success) => {
  if (error) console.error("Email transporter error:", error);
  else console.log("✅ Email transporter ready.");
});

// POST endpoint to send contact message
app.post("/send-message", async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message)
    return res.status(400).json({ success: false, message: "All fields are required." });

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email))
    return res.status(400).json({ success: false, message: "Invalid email address." });

  const mailOptions = {
    from: `"${name}" <${email}>`,
    to: "syedjunaith455@gmail.com",
    subject: `New Contact Form Message from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
  };

  try {
    await transporter.sendMail(mailOptions);
    res.status(200).json({ success: true, message: "Message sent successfully!" });
  } catch (err) {
    console.error("Error sending email:", err);
    res.status(500).json({ success: false, message: "Failed to send message. Try again later." });
  }
});

// ------------------- START SERVER -------------------
app.listen(PORT, ()=>console.log(`🚀 Server running at http://localhost:${PORT}`));
