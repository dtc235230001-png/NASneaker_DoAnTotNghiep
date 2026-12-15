const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true
    },
    customerName: {
      type: String,
      default: 'Khách vãng lai'
    },
    customerEmail: {
      type: String,
      default: ''
    },
    userMessage: {
      type: String,
      required: true
    },
    botReply: {
      type: String,
      required: true
    },
    retrievedFaqs: [
      {
        id: String,
        category: String,
        question: String
      }
    ],
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// Index phục vụ sắp xếp thời gian và tìm kiếm
chatMessageSchema.index({ sessionId: 1, createdAt: 1 });
chatMessageSchema.index({ createdAt: -1 });

module.exports = mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema);

