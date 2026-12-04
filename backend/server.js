const path = require("path")
const dns = require("node:dns")

if (dns.getServers().every((server) => server === "127.0.0.1" || server === "::1")) {
    dns.setServers(["8.8.8.8", "8.8.4.4"])
}

require("dotenv").config({ path: path.join(__dirname, ".env") })
const app = require("./src/app")
const connectToDB = require("./src/config/database")

connectToDB()
    .then(() => {
        app.listen(3000, () => {
            console.log("Server is running on port 3000")
        })
    })
    .catch((error) => {
        console.error("Server not started because database connection failed.")
        console.error(`MongoDB connection error: ${error.name}${error.code ? ` (${error.code})` : ""}`)
    })