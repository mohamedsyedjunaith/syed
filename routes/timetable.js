const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware to verify JWT
function verifyToken(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ success: false, message: "No token provided" });

  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ success: false, message: "Invalid token" });
  }
}

// Get timetable for a class
router.get('/:classId', verifyToken, async (req, res) => {
  const { classId } = req.params;
  const tt = await Timetable.findOne({ classId });
  if (!tt) return res.json([]);
  res.json(tt.timetable);
});

// Get all classes
router.get('/', verifyToken, async (req, res) => {
  const classes = await Timetable.find({}, 'classId -_id');
  res.json(classes.map(c => c.classId));
});

// Mark teacher leave (affects all classes)
router.post('/mark-leave', verifyToken, async (req, res) => {
  const { staffId } = req.body;
  await Timetable.updateMany(
    { "timetable.staffId": staffId },
    { $set: { "timetable.$[elem].status": "leave" } },
    { arrayFilters: [{ "elem.staffId": staffId }] }
  );
  res.json({ success: true, message: `Staff ${staffId} marked as leave.` });
});

// Assign substitute
router.post('/assign-substitute', verifyToken, async (req, res) => {
  const { classId, period, newTeacher, newStaffId } = req.body;
  await Timetable.updateOne(
    { classId, "timetable.period": period },
    { 
      $set: { 
        "timetable.$.teacher": newTeacher,
        "timetable.$.staffId": newStaffId,
        "timetable.$.status": "substitute"
      }
    }
  );
  res.json({ success: true, message: `Substitute assigned for period ${period} in class ${classId}` });
});

// Update period
router.post('/update-period', verifyToken, async (req, res) => {
  const { classId, period, time, subject, teacher, staffId } = req.body;
  await Timetable.updateOne(
    { classId, "timetable.period": period },
    { 
      $set: { 
        "timetable.$.time": time,
        "timetable.$.subject": subject,
        "timetable.$.teacher": teacher,
        "timetable.$.staffId": staffId,
        "timetable.$.status": "active"
      }
    }
  );
  res.json({ success: true, message: `Period ${period} updated in class ${classId}` });
});

module.exports = router;
