const mongoose = require("mongoose");

// Give a helpful hint based on the MongoDB error
const getConnectionHint = (error) => {
  const message = String(error?.message || "").toLowerCase();
  const name = String(error?.name || "").toLowerCase();

  if (
    message.includes("bad auth") ||
    message.includes("authentication failed")
  ) {
    return "Check the MongoDB Database User username and password.";
  }

  if (
    message.includes("querysrv") ||
    message.includes("enotfound") ||
    message.includes("getaddrinfo")
  ) {
    return "Check the MongoDB cluster hostname, DNS, and internet connection.";
  }

  if (
    name.includes("serverselection") ||
    message.includes("timed out") ||
    message.includes("econnrefused")
  ) {
    return "Check MongoDB Atlas Network Access and add this computer's current public IP.";
  }

  if (message.includes("not authorized")) {
    return "Check that the Database User has readWrite permissions on the project database.";
  }

  return "Check MONGO_URI, Atlas cluster status, database credentials, and internet connection.";
};

// Connect to MongoDB Atlas
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    throw new Error(
      "MONGO_URI is missing. Check your backend/.env file."
    );
  }

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    console.log(
      `[MongoDB] Connected successfully to database "${connection.connection.name}".`
    );

    // Listen for connection errors after startup
    mongoose.connection.on("error", (error) => {
      console.error(
        "[MongoDB] Runtime connection error:",
        error.message
      );
    });

    mongoose.connection.on("disconnected", () => {
      console.warn(
        "[MongoDB] Connection lost. Check Atlas and internet connection."
      );
    });

    return connection;

  } catch (error) {
    throw new Error(
      `[MongoDB] Connection failed: ${error.message}\n[MongoDB] Possible solution: ${getConnectionHint(error)}`
    );
  }
};

module.exports = connectDB;