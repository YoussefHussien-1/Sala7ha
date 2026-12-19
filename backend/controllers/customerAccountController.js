const User = require("../models/User");

const {
  normalizeEgyptianPhone,
  normalizeGovernorate,
} = require("../utils/registrationValidation");

// Update Current Customer Account
const updateCustomerAccount = async (req, res) => {
  try {
    const { name, phone, area } = req.body || {};

    // Validate name
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required.",
      });
    }

    // Validate phone number
    const normalizedPhone = normalizeEgyptianPhone(phone);

    if (!normalizedPhone) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid Egyptian mobile number.",
      });
    }

    // Validate governorate
    const normalizedArea = normalizeGovernorate(area);

    if (!normalizedArea) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid governorate.",
      });
    }

    // Update the logged-in customer
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          name: name.trim(),
          phone: normalizedPhone,
          area: normalizedArea,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Account updated successfully.",
      user: updatedUser,
    });

  } catch (error) {
    console.error("[CUSTOMER ACCOUNT UPDATE]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update account.",
    });
  }
};

module.exports = {
  updateCustomerAccount,
};