const mongoose = require('mongoose');

const InteractionSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['note', 'sale', 'visit', 'followup'],   // ⭐ FIXED
    required: true
  },

  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },

  campaign: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Campaign',
    default: null
  },

  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  status: {
    type: String,
    enum: ['pending', 'in-progress', 'completed', 'cancelled'],
    default: 'pending'
  },

  notes: {
    type: String,
    default: ''
  },

  dueDate: {
    type: Date,
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports =
  mongoose.models.Interaction || mongoose.model('Interaction', InteractionSchema);
