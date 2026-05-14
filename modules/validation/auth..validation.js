// modules/auth/validators.js
const Joi = require("joi");

// -----------------------------
// LOGIN VALIDATION
// -----------------------------
const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(128).required()
});

// -----------------------------
// REGISTRATION VALIDATION
// -----------------------------
const registerSchema = Joi.object({
  code: Joi.string().trim().min(4).max(64).required(),
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(8).max(128).required()
});

// -----------------------------
// INVITE CREATION VALIDATION
// -----------------------------
const inviteSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  role: Joi.string().valid("staff", "admin").required()
});

// -----------------------------
// GENERIC VALIDATION WRAPPER
// -----------------------------
function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        error: "Validation failed",
        details: error.details.map(d => d.message)
      });
    }

    req.validated = value;
    next();
  };
}

module.exports = {
  validateLogin: validate(loginSchema),
  validateRegister: validate(registerSchema),
  validateInvite: validate(inviteSchema)
};