
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

// Register API
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed",
            error: error.message
        });
    }
};

// Login API
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed",
            error: error.message
        });
    }
};

// Forgot Password API
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await User.findOne({
            email: normalizedEmail
        });

        // Use the same response whether the account exists or not.
        if (!user) {
            return res.status(200).json({
                message: "If the account exists, a reset email will be sent."
            });
        }

        // Generate a secure random reset token.
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store only the hashed token in MongoDB.
        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Token expires after 15 minutes.
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const resetLink =
            `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

        try {
            const emailResponse = await fetch(
                "https://api.resend.com/emails",
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${process.env.EMAIL_API_KEY}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        from: process.env.EMAIL_FROM,
                        to: [normalizedEmail],
                        subject: "Reset Your Smart Study Planner Password",
                        html: `
                            <div style="font-family: Arial, sans-serif; padding: 20px;">
                                <h2>Password Reset Request</h2>
                                <p>Hello ${user.name},</p>
                                <p>Click the button below to reset your password.</p>
                                <a href="${resetLink}"
                                   style="background:#16a34a;color:white;
                                   padding:12px 20px;text-decoration:none;
                                   border-radius:6px;display:inline-block;">
                                    Reset Password
                                </a>
                                <p>This link expires in 15 minutes.</p>
                                <p>If you did not request this, ignore this email.</p>
                            </div>
                        `
                    })
                }
            );

            if (!emailResponse.ok) {
                throw new Error("Email provider rejected the request.");
            }

        } catch (emailError) {
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;
            await user.save();

            console.error("Password reset email could not be sent.");

            return res.status(500).json({
                message: "Unable to send reset email. Please try again."
            });
        }

        res.status(200).json({
            message: "If the account exists, a reset email will be sent."
        });

    } catch (error) {
        res.status(500).json({
            message: "Forgot password request failed."
        });
    }
};

// Reset Password API
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Reset link is invalid or has expired."
            });
        }

        user.password = await bcrypt.hash(password, 10);

        // Invalidate the reset token after successful use.
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        res.status(200).json({
            message: "Password reset successful. Please log in."
        });

    } catch (error) {
        res.status(500).json({
            message: "Password reset failed."
        });
    }
};

module.exports = {
    registerUser,
    loginUser,
    forgotPassword,
    resetPassword
};
