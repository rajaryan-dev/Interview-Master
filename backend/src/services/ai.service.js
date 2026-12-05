const { GoogleGenAI, Type } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
const puppeteer = require("puppeteer")

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY ||
        process.env.GOOGLE_GENAI_API_KEY ||
        process.env.GOOGLE_GENAI_Api_Key ||
        process.env.Google_GENAI_Api_Key
})

const retryableAiStatuses = new Set([ 429, 500, 502, 503, 504 ])

async function generateContentWithRetry(request) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            return await ai.models.generateContent(request)
        } catch (error) {
            const status = error.statusCode || error.status
            if (!retryableAiStatuses.has(status)) {
                throw error
            }

            if (attempt === 2) {
                const unavailableError = new Error("The AI service is temporarily busy. Please try again in a minute.")
                unavailableError.statusCode = status
                throw unavailableError
            }

            await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)))
        }
    }
}


const interviewReportSchema = z.object({
    matchScore: z.number().min(0).max(100),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).min(1),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).min(1),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).min(1),
    title: z.string().trim().min(1),
})

const questionResponseSchema = {
    type: Type.OBJECT,
    properties: {
        question: { type: Type.STRING, description: "A question that can be asked in the interview." },
        intention: { type: Type.STRING, description: "The interviewer's intention behind asking this question." },
        answer: { type: Type.STRING, description: "Key points and approach for answering this question." }
    },
    required: [ "question", "intention", "answer" ],
    propertyOrdering: [ "question", "intention", "answer" ]
}

const interviewReportResponseSchema = {
    type: Type.OBJECT,
    properties: {
        matchScore: { type: Type.NUMBER, description: "A score from 0 to 100 for the candidate's match to the role.", minimum: 0, maximum: 100 },
        technicalQuestions: { type: Type.ARRAY, items: questionResponseSchema, minItems: "1" },
        behavioralQuestions: { type: Type.ARRAY, items: questionResponseSchema, minItems: "1" },
        skillGaps: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    skill: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: [ "low", "medium", "high" ] }
                },
                required: [ "skill", "severity" ],
                propertyOrdering: [ "skill", "severity" ]
            }
        },
        preparationPlan: {
            type: Type.ARRAY,
            minItems: "1",
            items: {
                type: Type.OBJECT,
                properties: {
                    day: { type: Type.INTEGER },
                    focus: { type: Type.STRING },
                    tasks: { type: Type.ARRAY, items: { type: Type.STRING }, minItems: "1" }
                },
                required: [ "day", "focus", "tasks" ],
                propertyOrdering: [ "day", "focus", "tasks" ]
            }
        },
        title: { type: Type.STRING, description: "The job title for this interview report." }
    },
    required: [ "matchScore", "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan", "title" ],
    propertyOrdering: [ "matchScore", "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan", "title" ]
}

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
    const prompt = `Generate a complete interview report as JSON. Include a job title, a match score from 0 to 100, at least 5 technical questions, at least 5 behavioral questions, any relevant skill gaps, and a 7-day preparation plan with tasks for each day.

Candidate resume:
${resume || "Not provided"}

Candidate self-description:
${selfDescription || "Not provided"}

Job description:
${jobDescription}
`

    const response = await generateContentWithRetry({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: interviewReportResponseSchema
        }
    })

    let result
    try {
        result = JSON.parse(response.text)
    } catch {
        const error = new Error("The AI returned an invalid interview plan. Please try again.")
        error.statusCode = 502
        throw error
    }

    const parsedReport = interviewReportSchema.safeParse(result)
    if (!parsedReport.success) {
        const error = new Error("The AI returned an incomplete interview plan. Please try again.")
        error.statusCode = 502
        throw error
    }

    return parsedReport.data
}

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch({
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox"]
    })
    try {
        const page = await browser.newPage()
        await page.setContent(htmlContent, { waitUntil: "networkidle0" })
        return await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "15mm",
                bottom: "15mm",
                left: "15mm",
                right: "15mm"
            }
        })
    } finally {
        await browser.close()
    }
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const resumePdfSchema = z.object({
        html: z.string().describe("A complete professional HTML document for the resume")
    })

    const prompt = `Generate a resume PDF for a candidate with the following details:
                    Resume:${resume}
                    Self Description:${selfDescription}
                    Job Description:${jobDescription}
                    the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job descriptio
                        `

    const response = await generateContentWithRetry({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(resumePdfSchema)
        }
    })

    const jsonContent = JSON.parse(response.text)
    return generatePdfFromHtml(jsonContent.html)
}

module.exports = { generateInterviewReport, generateResumePdf }