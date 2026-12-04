const mongoose = require("mongoose")



async function connectToDB(){
   try{

    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is not configured in the backend environment.")
    }

    await mongoose.connect(process.env.MONGO_URI)


    console.log("Connected to Database")

   }
   catch(err){
    const safeMessage = String(err.message || err).replace(
        /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi,
        "[REDACTED_MONGODB_URI]"
    )
    console.error(`MongoDB connection failed: ${safeMessage}`)
    throw err
   }
}



module.exports = connectToDB