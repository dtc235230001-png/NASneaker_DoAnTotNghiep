require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Faq = require('../models/Faq');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nasneaker';

function maskMongoUri(uri) {
  return uri.replace(/\/\/[^@/]+@/, '//<REDACTED>@');
}

async function seedFaq() {
  try {
    console.log(`[Seed FAQ] Đang kết nối tới MongoDB: ${maskMongoUri(MONGODB_URI)}`);
    await mongoose.connect(MONGODB_URI);
    console.log('[Seed FAQ] Kết nối MongoDB thành công.');

    const faqFilePath = path.join(__dirname, '..', 'data', 'faq_data.json');
    if (!fs.existsSync(faqFilePath)) {
      throw new Error(`Không tìm thấy file dữ liệu FAQ tại: ${faqFilePath}`);
    }

    const rawData = fs.readFileSync(faqFilePath, 'utf-8');
    const faqs = JSON.parse(rawData);

    if (!Array.isArray(faqs) || faqs.length === 0) {
      throw new Error('Dữ liệu faq_data.json rỗng hoặc không đúng định dạng mảng.');
    }

    console.log(`[Seed FAQ] Đã đọc ${faqs.length} câu hỏi - đáp từ ${faqFilePath}`);

    // Xóa collection faqs cũ để nạp mới toàn diện
    const deleteResult = await Faq.deleteMany({});
    console.log(`[Seed FAQ] Đã làm sạch collection faqs (${deleteResult.deletedCount} bản ghi cũ đã xóa).`);

    // Nạp dữ liệu mới
    const inserted = await Faq.insertMany(faqs);
    console.log(`[Seed FAQ] Nạp thành công ${inserted.length} câu hỏi - đáp vào collection 'faqs' trong MongoDB.`);

    // Thống kê theo từng danh mục
    const stats = await Faq.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    console.log('--- THỐNG KÊ DANH MỤC FAQ ĐÃ NẠP ---');
    stats.forEach(s => {
      console.log(`• Danh mục [${s._id}]: ${s.count} câu hỏi`);
    });

    const totalCount = await Faq.countDocuments();
    console.log(`========================================`);
    console.log(`TỔNG CỘNG TRONG MONGODB: ${totalCount} bản ghi FAQ.`);
    console.log(`========================================`);

    await mongoose.disconnect();
    console.log('[Seed FAQ] Đã đóng kết nối MongoDB an toàn.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed FAQ] Lỗi khi nạp dữ liệu FAQ:', error);
    process.exit(1);
  }
}

seedFaq();

