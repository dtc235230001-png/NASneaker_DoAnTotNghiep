const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    brand: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    original_price: { type: Number, default: 0 },
    image: { type: String, required: true },
    images: [{ type: String }],
    sizes: [{ type: mongoose.Schema.Types.Mixed }],
    description: { type: String, default: '' },
    tag: { type: String, default: '' },
    rating: { type: Number, default: 5.0 },
    review_count: { type: Number, default: 0 },
    in_stock: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true, index: true },
    isDeleted: { type: Boolean, default: false, index: true },
    status: { type: String, default: 'active', enum: ['active', 'paused', 'inactive'], index: true },
    fit_type: { type: String, default: 'True to size' },
    suitable_foot_shape: { type: String, default: 'Chân thon / Chuẩn' },
    suitable_toe_shapes: [{ type: String, enum: ['Ai Cập', 'Hy Lạp', 'La Mã'] }],
    size_stock: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Product', productSchema);
