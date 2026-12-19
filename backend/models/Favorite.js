const mongoose = require("mongoose");

// A customer's saved technician. Favorites live in their own collection so
// the database itself can reject duplicates through the unique index below.
const favoriteSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    technicianId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TechnicianProfile",
      required: true,
    },
  },
  { timestamps: true }
);

// One favorite per customer and technician. The index also serves the
// "list my favorites" query, which filters by customerId.
favoriteSchema.index({ customerId: 1, technicianId: 1 }, { unique: true });

module.exports = mongoose.model("Favorite", favoriteSchema);
