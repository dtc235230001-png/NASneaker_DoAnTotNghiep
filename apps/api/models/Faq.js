const mongoose = require('mongoose');

const faqSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    category: { type: String, required: true, index: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    keywords: [{ type: String }]
  },
  {
    timestamps: true
  }
);

// Full-text search index for RAG retrieval
faqSchema.index(
  {
    question: 'text',
    keywords: 'text',
    answer: 'text'
  },
  {
    weights: {
      question: 10,
      keywords: 5,
      answer: 2
    },
    default_language: 'none'
  }
);

module.exports = mongoose.models.Faq || mongoose.model('Faq', faqSchema);

