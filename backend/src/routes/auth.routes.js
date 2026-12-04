const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const authController = require("../controllers/auth.controller")

const authRouter = express.Router()

authRouter.post("/register", authController.register)
authRouter.post("/login", authController.login)
authRouter.post("/logout", authMiddleware.authUser, authController.logout)
authRouter.get("/getMe", authMiddleware.authUser, authController.getMe)

module.exports = authRouter