const mongoose = require('mongoose');

const footMeasurementSchema = new mongoose.Schema(
  {
    foot_length_cm: { type: Number, required: true },
    foot_width_cm: { type: Number, required: true },
    recommended_size: { type: Number, required: true },
    confidence: { type: Number, default: 95.0 },
    detection_method: { type: String, default: 'A4_REFERENCE_CONTOUR_ANALYSIS' },
    user_phone: { type: String, default: null }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('FootMeasurement', footMeasurementSchema);
