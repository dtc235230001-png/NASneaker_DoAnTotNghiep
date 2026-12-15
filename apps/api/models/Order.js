const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product_id: { type: String, required: true },
  name: { type: String, required: true },
  brand: { type: String, default: '' },
  image: { type: String, default: '' },
  price: { type: Number, required: true },
  size: { type: Number, required: true },
  quantity: { type: Number, required: true, default: 1 }
});

const orderSchema = new mongoose.Schema(
  {
    order_code: { type: String, required: true, unique: true, index: true },
    customer_name: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    note: { type: String, default: '' },
    payment_method: { type: String, enum: ['qr_transfer', 'cod'], default: 'cod' },
    status: { 
      type: String, 
      enum: ['pending_payment', 'confirmed', 'shipping', 'completed', 'cancelled'],
      default: 'confirmed'
    },
    items: [orderItemSchema],
    total_amount: { type: Number, required: true },
    payment_qr_url: { type: String, default: null },
    bank_info: {
      bank_name: { type: String, default: null },
      account_number: { type: String, default: null },
      account_holder: { type: String, default: null },
      transfer_content: { type: String, default: null }
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Order', orderSchema);
