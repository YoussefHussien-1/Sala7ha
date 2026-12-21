const mongoose = require("mongoose");
const User = require("../models/User");

const {
  normalizeGovernorate,
} = require("../utils/registrationValidation");

// Validate address data
const validateAddress = (body) => {
  const { label, addressLine, governorate, landmark } = body || {};

  if (
    typeof label !== "string" ||
    label.trim().length < 2 ||
    label.trim().length > 30
  ) {
    return {
      error: "Label must be between 2 and 30 characters.",
    };
  }

  if (
    typeof addressLine !== "string" ||
    addressLine.trim().length < 5 ||
    addressLine.trim().length > 250
  ) {
    return {
      error: "Address must be between 5 and 250 characters.",
    };
  }

  const normalizedGovernorate = normalizeGovernorate(governorate);

  if (!normalizedGovernorate) {
    return {
      error: "Please select a valid governorate.",
    };
  }

  if (
    landmark !== undefined &&
    landmark !== null &&
    typeof landmark !== "string"
  ) {
    return {
      error: "Landmark must be a text value.",
    };
  }

  const normalizedLandmark = landmark
    ? landmark.trim()
    : "";

  if (normalizedLandmark.length > 100) {
    return {
      error: "Landmark cannot exceed 100 characters.",
    };
  }

  return {
    value: {
      label: label.trim(),
      addressLine: addressLine.trim(),
      governorate: normalizedGovernorate,
      landmark: normalizedLandmark,
    },
  };
};

// Get the authenticated customer
const getCustomerUser = async (req, res) => {
  if (!req.user || req.user.role !== "CUSTOMER") {
    res.status(403).json({
      success: false,
      message: "Only customers can manage saved addresses.",
    });

    return null;
  }

  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404).json({
      success: false,
      message: "User not found.",
    });

    return null;
  }

  return user;
};

// Get all saved addresses
const getSavedAddresses = async (req, res) => {
  try {
    const user = await getCustomerUser(req, res);

    if (!user) return;

    const addresses = [...user.savedAddresses].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault)
    );

    return res.status(200).json({
      success: true,
      count: addresses.length,
      addresses,
    });
  } catch (error) {
    console.error("[SAVED_ADDRESSES][GET]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve saved addresses.",
    });
  }
};

// Create a saved address
const createSavedAddress = async (req, res) => {
  try {
    const user = await getCustomerUser(req, res);

    if (!user) return;

    const validation = validateAddress(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const { isDefault } = req.body || {};

    if (
      isDefault !== undefined &&
      typeof isDefault !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isDefault must be a boolean value.",
      });
    }

    // Make the first address default automatically.
    const hasDefault = user.savedAddresses.some(
      (address) => address.isDefault
    );

    const shouldBeDefault = isDefault === true || !hasDefault;

    if (shouldBeDefault) {
      user.savedAddresses.forEach((address) => {
        address.isDefault = false;
      });
    }

    user.savedAddresses.push({
      ...validation.value,
      isDefault: shouldBeDefault,
    });

    await user.save();

    const newAddress =
      user.savedAddresses[user.savedAddresses.length - 1];

    return res.status(201).json({
      success: true,
      message: "Address added successfully.",
      address: newAddress,
    });
  } catch (error) {
    console.error("[SAVED_ADDRESSES][CREATE]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add saved address.",
    });
  }
};

// Update an existing saved address
const updateSavedAddress = async (req, res) => {
  try {
    const user = await getCustomerUser(req, res);

    if (!user) return;

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const validation = validateAddress(req.body);

    if (validation.error) {
      return res.status(400).json({
        success: false,
        message: validation.error,
      });
    }

    const address = user.savedAddresses.id(id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Saved address not found.",
      });
    }

    address.set(validation.value);

    // Keep a default address if none exists.
    if (
      !user.savedAddresses.some((item) => item.isDefault)
    ) {
      address.isDefault = true;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      address,
    });
  } catch (error) {
    console.error("[SAVED_ADDRESSES][UPDATE]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update saved address.",
    });
  }
};

// Delete a saved address
const deleteSavedAddress = async (req, res) => {
  try {
    const user = await getCustomerUser(req, res);

    if (!user) return;

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const addressIndex = user.savedAddresses.findIndex(
      (address) => String(address._id) === id
    );

    if (addressIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Saved address not found.",
      });
    }

    const wasDefault =
      user.savedAddresses[addressIndex].isDefault;

    user.savedAddresses.splice(addressIndex, 1);

    // Promote another address if the default was deleted.
    if (
      wasDefault ||
      !user.savedAddresses.some((address) => address.isDefault)
    ) {
      user.savedAddresses.forEach((address) => {
        address.isDefault = false;
      });

      if (user.savedAddresses.length > 0) {
        user.savedAddresses[0].isDefault = true;
      }
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address deleted successfully.",
      addresses: user.savedAddresses,
    });
  } catch (error) {
    console.error("[SAVED_ADDRESSES][DELETE]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete saved address.",
    });
  }
};

// Set a saved address as default
const setDefaultSavedAddress = async (req, res) => {
  try {
    const user = await getCustomerUser(req, res);

    if (!user) return;

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid address ID.",
      });
    }

    const address = user.savedAddresses.id(id);

    if (!address) {
      return res.status(404).json({
        success: false,
        message: "Saved address not found.",
      });
    }

    user.savedAddresses.forEach((item) => {
      item.isDefault = false;
    });

    address.isDefault = true;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Default address updated successfully.",
      addresses: user.savedAddresses,
    });
  } catch (error) {
    console.error("[SAVED_ADDRESSES][SET_DEFAULT]", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update default address.",
    });
  }
};

module.exports = {
  getSavedAddresses,
  createSavedAddress,
  updateSavedAddress,
  deleteSavedAddress,
  setDefaultSavedAddress,
};