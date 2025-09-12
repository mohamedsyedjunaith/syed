// seedTimetable.js
import mongoose from "mongoose";

// ------------------- CONFIG -------------------
const MONGO_URI = "mongodb://localhost:27017/smartBellDB"; // ✅ Give DB a name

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
  time: String,
  subject: String,
  teacher: String,
  staffId: String,
  status: { type: String, default: "present" },
});

const Timetable = mongoose.model("Timetable", timetableSchema);

// ------------------- DEFAULT DATA -------------------
const defaultTimetable = [
  { period: 1, time: "08:45 - 09:40", subject: "Control System", teacher: "Dr.S.Usha", staffId: "T001" },
  { period: 2, time: "09:40 - 10:25", subject: "SIM", teacher: "Mr.S.Chandrasekar", staffId: "T002" },
  { period: 3, time: "10:45 - 11:30", subject: "Python", teacher: "Ms.J.Gowthami", staffId: "T003" },
  { period: 4, time: "11:30 - 12:15", subject: "TPDE", teacher: "Mr.B.Jeevanandan", staffId: "T004" },
  { period: 5, time: "13:15 - 14:00", subject: "MCI", teacher: "Dr.M.Karthik", staffId: "T005" },
  { period: 6, time: "14:00 - 14:45", subject: "PST", teacher: "Dr.P.Magudeshwaran", staffId: "T006" },
  { period: 7, time: "15:00 - 15:45", subject: "Coding Practice", teacher: "Dr.M.Sivachitra", staffId: "T007" },
  { period: 8, time: "15:45 - 16:30", subject: "Mentor", teacher: "Dr.N.Priyadharshini", staffId: "T008" },
];

// ------------------- SEED FUNCTION -------------------
async function seedTimetable() {
  try {
    const count = await Timetable.countDocuments();
    if (count === 0) {
      await Timetable.insertMany(defaultTimetable);
      console.log("✅ Timetable seeded successfully!");
    } else {
      console.log("⏩ Timetable already exists. No action taken.");
    }
  } catch (err) {
    console.error("❌ Seeding error:", err);
  } finally {
    mongoose.connection.close();
  }
}

seedTimetable();
