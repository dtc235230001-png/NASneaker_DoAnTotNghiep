const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    google_id: { type: String, unique: true, sparse: true },
    email: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    picture: { type: String, default: '' },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('User', userSchema);

