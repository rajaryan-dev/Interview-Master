const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const userModel = require("../models/user.model")
const tokenBlacklistModel = require("../models/blacklist.model")

function createToken(user) {
    return jwt.sign(
        { id: user._id.toString(), email: user.email, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    )
}

function authCookieOptions() {
    const sameSite = process.env.COOKIE_SAME_SITE || "lax"
    return {
        httpOnly: true,
        sameSite,
        secure: process.env.NODE_ENV === "production" || sameSite === "none",
        path: "/"
    }
}

function setAuthCookie(res, token) {
    res.cookie("token", token, {
        ...authCookieOptions(),
        maxAge: 7 * 24 * 60 * 60 * 1000
    })
}

async function register(req, res) {
    try {
        const { username, email, password } = req.body
        if (!username || !email || !password) {
            return res.status(400).json({ message: "Username, email, and password are required." })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const existingUser = await userModel.findOne({
            $or: [{ email: normalizedEmail }, { username: username.trim() }]
        })
        if (existingUser) {
            return res.status(409).json({ message: "An account with those details already exists." })
        }

        const hashedPassword = await bcrypt.hash(password, 10)
        const user = await userModel.create({
            username: username.trim(),
            email: normalizedEmail,
            password: hashedPassword
        })

        const token = createToken(user)
        setAuthCookie(res, token)
        return res.status(201).json({
            message: "Registration successful.",
            user: { id: user._id, username: user.username, email: user.email }
        })
    } catch (error) {
        return res.status(500).json({ message: "Unable to register account." })
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." })
        }

        const user = await userModel.findOne({ email: email.trim().toLowerCase() })
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." })
        }

        const matches = await bcrypt.compare(password, user.password)
        if (!matches) {
            return res.status(401).json({ message: "Invalid email or password." })
        }

        const token = createToken(user)
        setAuthCookie(res, token)
        return res.status(200).json({
            message: "Login successful.",
            user: { id: user._id, username: user.username, email: user.email }
        })
    } catch (error) {
        return res.status(500).json({ message: "Unable to log in." })
    }
}

async function logout(req, res) {
    const token = req.cookies?.token
    if (token) {
        const decoded = jwt.decode(token)
        await tokenBlacklistModel.findOneAndUpdate(
            { token },
            {
                token,
                expiresAt: decoded?.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            },
            { upsert: true, setDefaultsOnInsert: true }
        )
    }

    res.clearCookie("token", authCookieOptions())
    return res.status(200).json({ message: "Logout successful." })
}

async function getMe(req, res) {
    try {
        const user = await userModel.findById(req.user.id).select("-password")
        if (!user) {
            return res.status(404).json({ message: "User not found." })
        }
        return res.status(200).json({
            user: { id: user._id, username: user.username, email: user.email }
        })
    } catch (error) {
        return res.status(500).json({ message: "Unable to fetch user." })
    }
}

module.exports = { register, login, logout, getMe }