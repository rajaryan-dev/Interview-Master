const { PDFParse } = require("pdf-parse")
const mammoth = require("mammoth")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")

async function extractResumeText(file) {
    if (file.mimetype === "application/pdf") {
        const parser = new PDFParse({ data: file.buffer })
        try {
            const result = await parser.getText()
            return result.text
        } finally {
            await parser.destroy()
        }
    }

    const result = await mammoth.extractRawText({ buffer: file.buffer })
    return result.value
}

async function generateInterviewReportController(req, res) {
    try {
        const { selfDescription = "", jobDescription = "" } = req.body
        if (!jobDescription.trim()) {
            return res.status(400).json({ message: "Job description is required." })
        }
        if (!req.file && !selfDescription.trim()) {
            return res.status(400).json({ message: "Upload a resume or provide a self description." })
        }

        let resume = ""
        if (req.file) {
            try {
                resume = await extractResumeText(req.file)
            } catch {
                return res.status(422).json({ message: "Unable to read the uploaded resume. Ensure it is a valid PDF or DOCX file." })
            }
        }

        const aiReport = await generateInterviewReport({
            resume,
            selfDescription,
            jobDescription
        })
        const title = typeof aiReport.title === "string" && aiReport.title.trim()
            ? aiReport.title.trim()
            : "Interview Preparation"

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume,
            selfDescription,
            jobDescription,
            ...aiReport,
            title
        })

        return res.status(201).json({
            message: "Interview report generated successfully",
            interviewReport
        })
    } catch (error) {
        return res.status(500).json({ message: error.message || "Unable to generate interview report." })
    }
}

async function getInterviewReportByIdController(req, res) {
    try {
        const interviewReport = await interviewReportModel.findOne({
            _id: req.params.interviewId,
            user: req.user.id
        })

        if (!interviewReport) {
            return res.status(404).json({ message: "Interview report not found." })
        }
        return res.status(200).json({
            message: "Interview report fetched successfully.",
            interviewReport
        })
    } catch (error) {
        return res.status(500).json({ message: "Unable to fetch interview report." })
    }
}

async function getAllInterviewReportsController(req, res) {
    try {
        const interviewReports = await interviewReportModel.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select("-resume -selfDescription -jobDescription -__v")

        return res.status(200).json({
            message: "Interview reports fetched successfully",
            interviewReports
        })
    } catch (error) {
        return res.status(500).json({ message: "Unable to fetch interview reports." })
    }
}

async function generateResumePdfController(req, res) {
    try {
        const interviewReport = await interviewReportModel.findOne({
            _id: req.params.interviewReportId,
            user: req.user.id
        })

        if (!interviewReport) {
            return res.status(404).json({ message: "Interview report not found." })
        }

        const pdfBuffer = await generateResumePdf({
            resume: interviewReport.resume,
            jobDescription: interviewReport.jobDescription,
            selfDescription: interviewReport.selfDescription
        })

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename="resume_${interviewReport._id}.pdf"`
        })
        return res.send(pdfBuffer)
    } catch (error) {
        return res.status(500).json({ message: error.message || "Unable to generate resume PDF." })
    }
}

module.exports = {
    generateInterviewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController
}