
const StudySession = require("../models/StudySession");

// 1. CREATE a new study session
const createSession = async (req, res) => {
    try {
        const {
            subject,
            topic,
            studyDate,
            duration,
            reminderTime
        } = req.body;

        // Validate required fields
        if (
            !subject ||
            !topic ||
            !studyDate ||
            duration === undefined ||
            duration === null ||
            !reminderTime
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Validate duration
        if (Number(duration) <= 0 || !Number.isFinite(Number(duration))) {
            return res.status(400).json({
                message: "Duration must be greater than zero"
            });
        }

        // Create session and connect it to logged-in user
        const session = await StudySession.create({
            subject,
            topic,
            studyDate,
            duration,
            reminderTime,
            user: req.user
        });

        res.status(201).json({
            message: "Study session created successfully",
            session
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to create study session"
        });
    }
};


// 2. READ all study sessions of logged-in user
const getSessions = async (req, res) => {
    try {
        const sessions = await StudySession.find({
            user: req.user
        }).sort({ studyDate: 1 });

        res.status(200).json({
            count: sessions.length,
            sessions
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve study sessions"
        });
    }
};


// 3. READ one particular study session
const getSessionById = async (req, res) => {
    try {
        const session = await StudySession.findOne({
            _id: req.params.id,
            user: req.user
        });

        if (!session) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            session
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid study session ID"
            });
        }

        res.status(500).json({
            message: "Failed to retrieve study session"
        });
    }
};


// 4. UPDATE an existing study session
const updateSession = async (req, res) => {
    try {
        const allowedFields = [
            "subject",
            "topic",
            "studyDate",
            "duration",
            "reminderTime"
        ];

        const updates = {};

        // Accept only permitted fields
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Provide at least one valid field to update"
            });
        }

        if (
            updates.duration !== undefined &&
            (!Number.isFinite(Number(updates.duration)) ||
             Number(updates.duration) <= 0)
        ) {
            return res.status(400).json({
                message: "Duration must be greater than zero"
            });
        }

        const session = await StudySession.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user
            },
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!session) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            message: "Study session updated successfully",
            session
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid study session ID or field value"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid study session data",
                errors: Object.values(error.errors).map(err => err.message)
            });
        }

        res.status(500).json({
            message: "Failed to update study session"
        });
    }
};


// 5. DELETE a study session
const deleteSession = async (req, res) => {
    try {
        const session = await StudySession.findOneAndDelete({
            _id: req.params.id,
            user: req.user
        });

        if (!session) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            message: "Study session deleted successfully"
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid study session ID"
            });
        }

        res.status(500).json({
            message: "Failed to delete study session"
        });
    }
};


// 6. UPDATE session status
const updateSessionStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Pending", "Completed"].includes(status)) {
            return res.status(400).json({
                message: "Status must be Pending or Completed"
            });
        }

        const session = await StudySession.findOneAndUpdate(
            {
                _id: req.params.id,
                user: req.user
            },
            { status },
            {
                new: true,
                runValidators: true
            }
        );

        if (!session) {
            return res.status(404).json({
                message: "Study session not found"
            });
        }

        res.status(200).json({
            message: "Session status updated successfully",
            session
        });

    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid study session ID"
            });
        }

        res.status(500).json({
            message: "Failed to update session status"
        });
    }
};


// Export all controller functions
module.exports = {
    createSession,
    getSessions,
    getSessionById,
    updateSession,
    deleteSession,
    updateSessionStatus
};
