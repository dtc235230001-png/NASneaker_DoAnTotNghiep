#!/bin/sh
set -e

# Nạp dữ liệu mẫu lần đầu nếu collection products còn trống
if [ "${AUTO_SEED:-true}" = "true" ]; then
  COUNT=$(node -e "
    const mongoose = require('mongoose');
    mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
      .then(() => mongoose.connection.db.collection('products').countDocuments())
      .then((n) => { console.log(n); process.exit(0); })
      .catch(() => { console.log('error'); process.exit(0); });
  ")
  if [ "$COUNT" = "0" ]; then
    echo "[Entrypoint] Collection products trống, đang chạy seed..."
    node seed.js
  fi
fi

exec "$@"
