
const express = require("express");

const router = express.Router();

// Import authentication middleware
const protect = require("../middleware/authMiddleware");

// Import controller functions
const {
    createSession,
    getSessions,
    getSessionById,
    updateSession,
    deleteSession,
    updateSessionStatus
} = require("../controllers/sessionController");

// All routes below require authentication

// Create a study session
router.post("/", protect, createSession);

// Get all study sessions
router.get("/", protect, getSessions);

// Get one study session
router.get("/:id", protect, getSessionById);

// Update a study session
router.put("/:id", protect, updateSession);

// Delete a study session
router.delete("/:id", protect, deleteSession);

// Update session status
router.patch("/:id/status", protect, updateSessionStatus);

module.exports = router;
