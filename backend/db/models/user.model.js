const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const UserSchema = new Schema(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    password: { type: String, required: true },
    nonprofitPartner: String,
    programStartDate: Date,
    monthlyIncome: String,
    currentDebtLevel: String,
    homeownershipGoal: String,
    onboardingComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const UserModel = mongoose.model("users", UserSchema);
module.exports = UserModel;
