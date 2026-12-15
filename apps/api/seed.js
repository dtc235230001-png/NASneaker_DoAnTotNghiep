require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Product = require('./models/Product');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nasneaker';

async function connectDB() {
  try {
    console.log(`[Seed] Đang kết nối MongoDB: ${MONGODB_URI}...`);
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    // Test collection access
    await mongoose.connection.db.listCollections().toArray();
    console.log('[Seed] Đã kết nối thành công!');
  } catch (err) {
    if (err.message.includes('authentication') || err.message.includes('ECONNREFUSED')) {
      const fallbackUri = MONGODB_URI.replace('127.0.0.1', '127.0.0.2');
      if (fallbackUri !== MONGODB_URI) {
        console.warn(`[Seed] 127.0.0.1:27017 bận/yêu cầu xác thực, tự động kết nối container mongo-nasneaker tại ${fallbackUri}...`);
        await mongoose.disconnect();
        await mongoose.connect(fallbackUri);
        console.log('[Seed] Đã kết nối container mongo-nasneaker thành công!');
        return;
      }
    }
    throw err;
  }
}

async function seedData() {
  try {
    await connectDB();

    const dataPath = path.join(__dirname, 'data', 'initialProducts.json');
    const rawData = fs.readFileSync(dataPath, 'utf8');
    const products = JSON.parse(rawData);

    // Xóa sản phẩm cũ và nạp lại toàn bộ
    await Product.deleteMany({});
    console.log('[Seed] Đã dọn dẹp collection Product.');

    const result = await Product.insertMany(products);
    console.log(`✅ [Seed] Đã nạp thành công ${result.length} mẫu sneaker vào MongoDB!`);

    await mongoose.disconnect();
    console.log('[Seed] Đã ngắt kết nối. Hoàn tất quá trình nạp dữ liệu.');
    process.exit(0);
  } catch (err) {
    console.error('❌ [Seed] Lỗi nạp dữ liệu vào MongoDB:', err);
    process.exit(1);
  }
}

seedData();
