const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")


const app = express()

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())

app.use(express.json())
app.use(cors({
    origin: allowedOrigins,
    credentials:true
}))
app.use(cookieParser())

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


app.use("/api/auth",authRouter)
app.use("/api/interview",interviewRouter)

app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" })
})

module.exports = app