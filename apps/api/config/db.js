const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nasneaker';
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    await mongoose.connection.db.listCollections().toArray();
    console.log(`[MongoDB] Kết nối thành công đến: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    if (err.message.includes('authentication') || err.message.includes('ECONNREFUSED')) {
      const fallbackUri = uri.replace('127.0.0.1', '127.0.0.2');
      if (fallbackUri !== uri) {
        console.warn(`[MongoDB] ${uri} yêu cầu xác thực hoặc bận, tự động kết nối container mongo-nasneaker tại ${fallbackUri}...`);
        try {
          await mongoose.disconnect();
          const conn = await mongoose.connect(fallbackUri);
          console.log(`[MongoDB] Kết nối container mongo-nasneaker thành công: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
          return conn;
        } catch (fbErr) {
          console.error(`[MongoDB] Lỗi kết nối fallback: ${fbErr.message}`);
        }
      }
    }
    console.error(`[MongoDB] Lỗi kết nối MongoDB: ${err.message}`);
    console.info(`[MongoDB] Hệ thống sẽ tiếp tục thử kết nối lại khi có yêu cầu truy vấn.`);
  }
};

module.exports = connectDB;
