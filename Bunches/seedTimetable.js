// seedTimetable.js
import mongoose from "mongoose";

// ------------------- CONFIG -------------------
const MONGO_URI = "mongodb://localhost:27017/smartBellDB";

// ------------------- MONGODB CONNECTION -------------------
mongoose
  .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err);
    process.exit(1);
  });

// ------------------- TIMETABLE MODEL -------------------
const timetableSchema = new mongoose.Schema({
  period: Number,
  startTime: String,   // HH:MM format
  endTime: String,     // HH:MM format
  subject: String,
  teacher: String,
  staffId: String,
  status: { type: String, default: "present" },
});

// Explicitly set collection name to match your backend
const Timetable = mongoose.model("Timetable", timetableSchema, "Timetable");

// ------------------- DEFAULT DATA -------------------
const defaultTimetable = [
  { period: 1, startTime: "08:45", endTime: "09:40", subject: "Control System", teacher: "Dr.S.Usha", staffId: "T001" },
  { period: 2, startTime: "09:40", endTime: "10:25", subject: "SIM", teacher: "Mr.S.Chandrasekar", staffId: "T002" },
  { period: 3, startTime: "10:45", endTime: "11:30", subject: "Python", teacher: "Ms.J.Gowthami", staffId: "T003" },
  { period: 4, startTime: "11:30", endTime: "12:15", subject: "TPDE", teacher: "Mr.B.Jeevanandan", staffId: "T004" },
  { period: 5, startTime: "13:15", endTime: "14:00", subject: "MCI", teacher: "Dr.M.Karthik", staffId: "T005" },
  { period: 6, startTime: "14:00", endTime: "14:45", subject: "PST", teacher: "Dr.P.Magudeshwaran", staffId: "T006" },
  { period: 7, startTime: "15:00", endTime: "15:45", subject: "Coding Practice", teacher: "Dr.M.Sivachitra", staffId: "T007" },
  { period: 8, startTime: "15:45", endTime: "16:30", subject: "Mentor", teacher: "Dr.N.Priyadharshini", staffId: "T008" },
];

// ------------------- SEED FUNCTION -------------------
async function seedTimetable() {
  try {
    console.log("⏳ Resetting timetable...");
    await Timetable.deleteMany({}); // clear existing data
    await Timetable.insertMany(defaultTimetable);
    console.log("✅ Timetable seeded successfully!");
  } catch (err) {
    console.error("❌ Seeding error:", err);
  } finally {
    mongoose.connection.close();
  }
}

seedTimetable();
