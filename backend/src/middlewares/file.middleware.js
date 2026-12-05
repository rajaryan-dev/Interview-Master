const multer = require("multer")

const docxMimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

const uploadResumeFile = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter(req, file, callback) {
        const extension = file.originalname.toLowerCase().split(".").pop()
        const isPdf = extension === "pdf" && file.mimetype === "application/pdf"
        const isDocx = extension === "docx" && file.mimetype === docxMimeType

        if (!isPdf && !isDocx) {
            return callback(new Error("Only PDF or DOCX resumes are supported."))
        }
        callback(null, true)
    }
}).single("resume")

function handleResumeUpload(req, res, next) {
    uploadResumeFile(req, res, (error) => {
        if (!error) return next()

        const statusCode = error instanceof multer.MulterError
            ? error.code === "LIMIT_FILE_SIZE" ? 413 : 400
            : 415
        return res.status(statusCode).json({ message: error.message })
    })
}

module.exports = handleResumeUpload