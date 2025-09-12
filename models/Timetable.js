const mongoose = require('mongoose');

const periodSchema = new mongoose.Schema({
  period: Number,
  time: String,
  subject: String,
  teacher: String,
  staffId: String,
  status: { type: String, default: "active" } // active / leave / substitute
});

const timetableSchema = new mongoose.Schema({
  classId: String,
  timetable: [periodSchema]
});

module.exports = mongoose.model('Timetable', timetableSchema);
