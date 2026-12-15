require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const Product = require('./models/Product');
const Order = require('./models/Order');
const FootMeasurement = require('./models/FootMeasurement');
const User = require('./models/User');
const Faq = require('./models/Faq');
const jwt = require('jsonwebtoken');
const productController = require('./controllers/productController');
const ragController = require('./controllers/ragController');

const app = express();
const PORT = process.env.PORT || 9400;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nasneaker';

// Middleware
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Thư mục lưu trữ ảnh tải lên (apps/api/uploads)
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Phục vụ thư mục static uploads
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/api/uploads', express.static(UPLOADS_DIR));

// Cấu hình Multer lưu ảnh sản phẩm vào ổ cứng (apps/api/uploads)
const storageProduct = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const cleanBase = path.basename(file.originalname, ext)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e6);
    cb(null, `${cleanBase || 'sneaker'}-${unique}${ext}`);
  }
});

const uploadProductDisk = multer({
  storage: storageProduct,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|gif/;
    const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
    const mime = file.mimetype;
    if (allowed.test(ext) || allowed.test(mime)) {
      return cb(null, true);
    }
    cb(new Error('Chỉ chấp nhận file ảnh (.png, .jpg, .jpeg, .webp, .gif)'));
  }
});

// Multer in-memory storage for foot measurement image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

// Size chart reference table
const SIZE_CHART = [
  { size: 36, foot_length_cm: 22.5, insole_cm: 23.0 },
  { size: 37, foot_length_cm: 23.0, insole_cm: 23.5 },
  { size: 38, foot_length_cm: 23.8, insole_cm: 24.0 },
  { size: 39, foot_length_cm: 24.5, insole_cm: 25.0 },
  { size: 40, foot_length_cm: 25.0, insole_cm: 25.5 },
  { size: 41, foot_length_cm: 25.8, insole_cm: 26.0 },
  { size: 42, foot_length_cm: 26.5, insole_cm: 27.0 },
  { size: 43, foot_length_cm: 27.2, insole_cm: 27.5 },
  { size: 44, foot_length_cm: 28.0, insole_cm: 28.5 }
];

// Seed initial products if collection is empty
async function seedInitialProducts() {
  try {
    const count = await Product.countDocuments();
    if (count === 0) {
      const seedFile = path.join(__dirname, 'data', 'initialProducts.json');
      if (fs.existsSync(seedFile)) {
        const raw = fs.readFileSync(seedFile, 'utf8');
        const initialList = JSON.parse(raw);
        await Product.insertMany(initialList);
        console.log(`[MongoDB] Đã khởi tạo thành công ${initialList.length} sản phẩm mẫu vào database!`);
      }
    } else {
      console.log(`[MongoDB] Bộ sưu tập đã có ${count} sản phẩm sẵn sàng.`);
    }
  } catch (err) {
    console.error('[MongoDB] Lỗi kiểm tra / seed dữ liệu sản phẩm:', err.message);
  }
}

// Seed initial orders if collection is empty, and ensure NAS-446926 is synchronized
async function seedInitialOrders() {
  try {
    const count = await Order.countDocuments();
    if (count === 0) {
      const initialOrders = [
        {
          order_code: 'NAS-446926',
          customer_name: 'Ngoc anh Nguyen',
          phone: '0368961237',
          address: 'sn 189 tdp hữu nghị, Phường Suối Hoa, Thành phố Bắc Ninh, Bắc Ninh',
          note: 'Kèm số đo AI bàn chân: EU 37',
          payment_method: 'cod',
          status: 'confirmed',
          items: [
            {
              product_id: 'sp-puma-01',
              name: 'Puma ballet OG',
              brand: 'Puma',
              image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80',
              price: 2000000,
              size: 38,
              quantity: 1
            }
          ],
          total_amount: 2000000,
          createdAt: new Date('2026-11-09T10:34:00.000Z')
        },
        {
          order_code: 'NAS-613134',
          customer_name: 'Nguyễn Văn An',
          phone: '0912345678',
          address: 'Số 15 Lê Văn Lương, Trung Hòa, Cầu Giấy, Hà Nội',
          note: 'Giao giờ hành chính, gọi trước khi đến',
          payment_method: 'cod',
          status: 'confirmed',
          items: [
            {
              product_id: 'sp-01',
              name: "Nike Air Jordan 1 Retro High OG 'Chicago'",
              brand: 'Nike',
              image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=400&q=80',
              price: 4850000,
              size: 42,
              quantity: 1
            }
          ],
          total_amount: 4850000,
          createdAt: new Date(Date.now() - 3600000 * 2)
        },
        {
          order_code: 'NAS-892415',
          customer_name: 'Trần Thị Mai',
          phone: '0987654321',
          address: 'Toà Landmark 81, P.22, Bình Thạnh, TP. Hồ Chí Minh',
          note: 'Để lễ tân nhận hộ',
          payment_method: 'qr_transfer',
          status: 'shipping',
          items: [
            {
              product_id: 'sp-03',
              name: 'Nike Dunk Low Retro White Black Panda',
              brand: 'Nike',
              image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=400&q=80',
              price: 2950000,
              size: 38,
              quantity: 1
            }
          ],
          total_amount: 2950000,
          createdAt: new Date(Date.now() - 3600000 * 8)
        },
        {
          order_code: 'NAS-524102',
          customer_name: 'Lê Hoàng Nam',
          phone: '0903124567',
          address: '120 Nguyễn Thị Minh Khai, Hải Châu, Đà Nẵng',
          note: '',
          payment_method: 'qr_transfer',
          status: 'pending_payment',
          items: [
            {
              product_id: 'sp-02',
              name: 'Adidas Yeezy Boost 350 V2 Carbon',
              brand: 'Adidas',
              image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80',
              price: 5200000,
              size: 41,
              quantity: 1
            }
          ],
          total_amount: 5200000,
          createdAt: new Date(Date.now() - 3600000 * 24)
        }
      ];
      await Order.insertMany(initialOrders);
      console.log(`[MongoDB] Đã khởi tạo thành công ${initialOrders.length} đơn hàng ban đầu vào database!`);
    } else {
      const existing446926 = await Order.findOne({ order_code: 'NAS-446926' });
      if (!existing446926) {
        await Order.create({
          order_code: 'NAS-446926',
          customer_name: 'Ngoc anh Nguyen',
          phone: '0368961237',
          address: 'sn 189 tdp hữu nghị, Phường Suối Hoa, Thành phố Bắc Ninh, Bắc Ninh',
          note: 'Kèm số đo AI bàn chân: EU 37',
          payment_method: 'cod',
          status: 'confirmed',
          items: [
            {
              product_id: 'sp-puma-01',
              name: 'Puma ballet OG',
              brand: 'Puma',
              image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=400&q=80',
              price: 2000000,
              size: 38,
              quantity: 1
            }
          ],
          total_amount: 2000000,
          createdAt: new Date('2026-11-09T10:34:00.000Z')
        });
        console.log('[MongoDB] Đã đồng bộ đơn hàng NAS-446926 vào database.');
      }
      console.log(`[MongoDB] Bộ sưu tập đã có ${count} đơn hàng sẵn sàng.`);
    }
  } catch (err) {
    console.error('[MongoDB] Lỗi kiểm tra / seed dữ liệu đơn hàng:', err.message);
  }
}

// Connect to MongoDB with automatic fallback to container mongo-nasneaker
async function connectDatabase() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 2000 });
    await mongoose.connection.db.listCollections().toArray();
    console.log(`[MongoDB] Kết nối thành công đến database: ${MONGODB_URI}`);
    await seedInitialProducts();
    await seedInitialOrders();
  } catch (err) {
    if (err.message.includes('authentication') || err.message.includes('ECONNREFUSED')) {
      const fallbackUri = MONGODB_URI.replace('127.0.0.1', '127.0.0.2');
      if (fallbackUri !== MONGODB_URI) {
        console.warn(`[MongoDB] ${MONGODB_URI} yêu cầu xác thực hoặc bận, tự động kết nối container mongo-nasneaker tại ${fallbackUri}...`);
        try {
          await mongoose.disconnect();
          await mongoose.connect(fallbackUri);
          console.log(`[MongoDB] Kết nối container mongo-nasneaker thành công: ${fallbackUri}`);
          await seedInitialProducts();
          await seedInitialOrders();
          return;
        } catch (fbErr) {
          console.error('[MongoDB] Lỗi kết nối fallback:', fbErr.message);
        }
      }
    }
    console.error('[MongoDB] Lỗi kết nối MongoDB:', err.message);
    console.info('[MongoDB] Hệ thống sẽ tự động thử kết nối lại khi có yêu cầu...');
  }
}

connectDatabase();

mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Mất kết nối database. Đang chờ kết nối lại...');
});

// --- API ROUTES ---

// 1. Health check & MongoDB Status
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'NA SNEAKER API Engine',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting/disconnected',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb_state: mongoose.connection.readyState,
    mongodb_connected: mongoose.connection.readyState === 1
  });
});

// 2. GET /products & /api/products - Lấy danh sách sản phẩm (Product Controller)
const handleGetProducts = productController.getProducts;
app.get('/products', handleGetProducts);
app.get('/api/products', handleGetProducts);

// 3. GET /products/:id - Lấy chi tiết một sản phẩm
const handleGetProductById = productController.getProductById;
app.get('/products/:id', handleGetProductById);
app.get('/api/products/:id', handleGetProductById);

// 4. POST /products & /api/products - Thêm sản phẩm mới (Admin)
const handleCreateProduct = async (req, res) => {
  try {
    return await productController.createProduct(req, res);
  } catch (error) {
    console.error('Lỗi tạo sản phẩm:', error);
    return res.status(400).json({ message: error.message });
  }
};
app.post('/products', handleCreateProduct);
app.post('/api/products', handleCreateProduct);

// 4.1 PUT & PATCH /products/:id & /api/products/:id - Cập nhật sản phẩm & Trạng thái bán
const handleUpdateProduct = productController.updateProduct;
app.put('/products/:id', handleUpdateProduct);
app.put('/api/products/:id', handleUpdateProduct);
app.patch('/products/:id', handleUpdateProduct);
app.patch('/api/products/:id', handleUpdateProduct);

// 4.2 DELETE /products/:id & /api/products/:id - Xóa sản phẩm
const handleDeleteProduct = productController.deleteProduct;
app.delete('/products/:id', handleDeleteProduct);
app.delete('/api/products/:id', handleDeleteProduct);

// 4.3 POST /upload & /api/upload - Upload file ảnh sản phẩm vào apps/api/uploads
const uploadProductMiddleware = (req, res, next) => {
  uploadProductDisk.fields([{ name: 'image', maxCount: 1 }, { name: 'file', maxCount: 1 }])(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
    if (req.files) {
      if (req.files.image && req.files.image[0]) req.file = req.files.image[0];
      else if (req.files.file && req.files.file[0]) req.file = req.files.file[0];
    }
    next();
  });
};

const handleUploadImage = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Không tìm thấy file ảnh tải lên' });
    }

    const filename = req.file.filename;
    const relativeUrl = `/uploads/${filename}`;
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || 'nasneaker.naot.me';
    const fullUrl = `${protocol}://${host}${relativeUrl}`;

    console.log(`[Upload API] Đã lưu ảnh thành công: ${filename} (${(req.file.size / 1024).toFixed(1)} KB)`);

    return res.status(200).json({
      success: true,
      url: relativeUrl,
      fullUrl: fullUrl,
      imageUrl: relativeUrl,
      filename: filename,
      size: req.file.size,
      mimetype: req.file.mimetype
    });
  } catch (err) {
    console.error('[Upload API Error]', err);
    return res.status(500).json({ success: false, error: err.message || 'Lỗi khi lưu file ảnh' });
  }
};

app.post('/upload', uploadProductMiddleware, handleUploadImage);
app.post('/api/upload', uploadProductMiddleware, handleUploadImage);

// 5. POST /measure-foot - Tính năng Đo Size Chân AI (gọi dịch vụ foot: YOLOv8-seg + thẻ ID-1 làm thước)
const FOOT_SERVICE_URL = process.env.FOOT_SERVICE_URL || 'http://127.0.0.1:9404';

// Đổi chiều dài chân (cm) sang size: size nhỏ nhất có foot_length_cm >= chiều dài đo được
function sizeFromFootLength(lengthCm) {
  const matched = SIZE_CHART.find((c) => c.foot_length_cm >= lengthCm);
  return (matched || SIZE_CHART[SIZE_CHART.length - 1]).size;
}

/**
 * Quy đổi chiều dài & chiều rộng bàn chân sang hệ EU/UK/US, lót giày và khuyến nghị form/cận biên.
 */
function convertSizes(lengthCm, widthCm) {
  const parsedDelta = Number.parseFloat(process.env.SIZE_DELTA_CM);
  const deltaCm = Number.isFinite(parsedDelta) ? parsedDelta : 0.5;
  const parsedWideRatio = Number.parseFloat(process.env.WIDE_FOOT_RATIO);
  const wideRatio = Number.isFinite(parsedWideRatio) ? parsedWideRatio : 0.42;

  const len = Number(lengthCm);
  const wid = Number(widthCm);
  const eu = sizeFromFootLength(len);
  const matched = SIZE_CHART.find((c) => c.size === eu) || SIZE_CHART[SIZE_CHART.length - 1];
  const uk = Math.round((0.7874 * eu - 25) * 2) / 2;
  const us_men = Number((uk + 0.5).toFixed(1));
  const us_women = Number((us_men + 1.5).toFixed(1));
  const insole_cm = matched.insole_cm;

  const marginToThreshold = Number((matched.foot_length_cm - len).toFixed(4));
  const near_boundary = marginToThreshold < deltaCm;
  const maxEu = SIZE_CHART[SIZE_CHART.length - 1].size;
  const alt_size = near_boundary && eu < maxEu ? eu + 1 : null;

  const ratio_wl = len > 0 && Number.isFinite(wid) && wid > 0
    ? Number((wid / len).toFixed(4))
    : null;
  const wide_foot = ratio_wl !== null ? ratio_wl > wideRatio : false;

  const notes = [];
  if (near_boundary && alt_size !== null) {
    notes.push(`Chiều dài chân sát ngưỡng trên của size EU ${eu}; nếu thích đi thoải mái hoặc mang tất dày nên cân nhắc tăng lên EU ${alt_size}.`);
  } else if (near_boundary && eu === maxEu) {
    notes.push(`Chiều dài chân chạm/vượt ngưỡng tối đa của bảng size (EU ${eu}); nên ưu tiên mẫu form rộng hoặc kiểm tra chiều dài lót ${insole_cm}cm.`);
  } else {
    notes.push(`Chiều dài chân nằm gọn trong khoảng chuẩn của size EU ${eu} (chiều dài lót ${insole_cm}cm).`);
  }
  if (wide_foot) {
    notes.push(`Tỉ lệ rộng/dài (${ratio_wl}) vượt ngưỡng ${wideRatio} (bàn chân bè); nên ưu tiên form Wide/thoải mái hoặc cân nhắc tăng 0.5–1 size.`);
  }

  return {
    eu,
    uk,
    us_men,
    us_women,
    insole_cm,
    alt_size,
    near_boundary,
    ratio_wl,
    wide_foot,
    note: notes.join(' ')
  };
}

const handleMeasureFoot = async (req, res) => {
  // Lỗi đo (ảnh bị từ chối / dịch vụ không sẵn sàng) trả 200 + success:false để giao diện hiển thị lý do chụp lại
  const fail = (message) => res.json({ success: false, error: message, message });

  try {
    if (!req.file) {
      return fail('Chưa nhận được ảnh. Vui lòng chụp hoặc chọn ảnh bàn chân kèm thẻ CCCD/ATM.');
    }

    let measured;
    try {
      const form = new FormData();
      form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || 'foot.jpg');
      const r = await fetch(`${FOOT_SERVICE_URL}/measure`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(60000)
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      measured = await r.json();
    } catch (svcErr) {
      console.error('Lỗi gọi dịch vụ đo bàn chân:', svcErr.message);
      return fail('Dịch vụ đo size AI đang tạm thời không khả dụng. Vui lòng thử lại sau ít phút.');
    }

    if (!measured.ok) {
      return fail(measured.error || 'Không đo được bàn chân từ ảnh này. Vui lòng chụp lại.');
    }

    const footLength = Number(measured.length_cm);
    const footWidth = Number(measured.width_cm);

    // Kiểm tra tính hợp lệ sinh học bàn chân (chống chụp vật thể lạ, laptop, bàn ghế)
    const wlRatio = footLength > 0 ? footWidth / footLength : 0;
    if (
      !footLength || !footWidth ||
      footLength < 17.5 || footLength > 31.5 ||
      footWidth < 6.0 || footWidth > 13.5 ||
      wlRatio < 0.28 || wlRatio > 0.54
    ) {
      return fail(`Vật thể trong ảnh không phải là bàn chân người (kích thước đo được bất thường: Dài ${footLength}cm, Rộng ${footWidth}cm). Vui lòng chụp lại bàn chân thật đặt cạnh thẻ CCCD/ATM như ảnh mẫu.`);
    }

    if (measured.card_detected_by === 'OpenCV' && measured.foot_segmented_by === 'OpenCV') {
      return fail('Không phát hiện bàn chân người trong ảnh. Vui lòng chụp lại bàn chân thật đặt cạnh thẻ CCCD/ATM như ảnh mẫu.');
    }

    const sizeConversion = convertSizes(footLength, footWidth);
    const recommendedSize = sizeConversion.eu;

    // Lưu kết quả đo vào MongoDB (nếu có kết nối)
    try {
      if (mongoose.connection.readyState === 1) {
        await FootMeasurement.create({
          foot_length_cm: footLength,
          foot_width_cm: footWidth,
          recommended_size: recommendedSize,
          detection_method: 'HYBRID_OPENCV_YOLOV8'
        });
      }
    } catch (saveErr) {
      console.warn('Lỗi lưu log đo chân vào database:', saveErr.message);
    }

    let productRecommendations = null;
    try {
      if (mongoose.connection.readyState === 1) {
        productRecommendations = await productController.findProductsForMeasurement(measured.foot_shape, recommendedSize);
      }
    } catch (dbErr) {
      console.warn('Không thể truy vấn sản phẩm phù hợp:', dbErr.message);
    }

    res.json({
      success: true,
      foot_length_cm: footLength,
      foot_width_cm: footWidth,
      recommended_size: recommendedSize,
      eu: sizeConversion.eu,
      uk: sizeConversion.uk,
      us_men: sizeConversion.us_men,
      us_women: sizeConversion.us_women,
      insole_cm: sizeConversion.insole_cm,
      alt_size: sizeConversion.alt_size,
      near_boundary: sizeConversion.near_boundary,
      ratio_wl: sizeConversion.ratio_wl,
      wide_foot: sizeConversion.wide_foot,
      note: sizeConversion.note,
      size_system: 'EU / VN',
      confidence: 98,
      reference_detected: true,
      detection_method: 'HYBRID_OPENCV_YOLOV8',
      models_used: ['OpenCV Homography & PCA', 'YOLOv8 Segmentation Mask'],
      card_detected_by: measured.card_detected_by || 'YOLOv8/OpenCV',
      foot_segmented_by: measured.foot_segmented_by || 'YOLOv8/OpenCV',
      foot_shape: measured.foot_shape || 'Chuẩn Form',
      vis_image: measured.vis_image || null,
      distortion_error_pct: measured.distortion_error_pct || 0.5,
      heel_visible: measured.heel_visible !== false,
      heel_estimated: Boolean(measured.heel_estimated),
      warning: measured.warning || '',
      message: `Đã phân tích chuẩn xác bằng công nghệ OpenCV & YOLOv8: Chiều dài chân ${footLength}cm (${measured.foot_shape || 'Dáng chuẩn'}) tương ứng size EU ${recommendedSize}.`,
      matching_products_count: productRecommendations?.matchingProducts.length ?? 0,
      recommended_products: productRecommendations?.matchingProducts ?? [],
      unconfirmed_size_products: productRecommendations?.unconfirmedProducts ?? [],
      recommendations_available: productRecommendations !== null
    });
  } catch (err) {
    console.error('Lỗi đo size bàn chân:', err);
    res.status(500).json({ error: 'Lỗi trong quá trình xử lý ảnh đo size chân AI', details: err.message });
  }
};

app.post('/measure-foot', upload.single('file'), handleMeasureFoot);
app.post('/api/measure-foot', upload.single('file'), handleMeasureFoot);

// 6. POST /orders & /api/orders - Tạo đơn hàng mới & Lưu vào MongoDB
const handleCreateOrder = async (req, res) => {
  try {
    const { customer_name, phone, address, note, notes, payment_method, items, order_code } = req.body;

    if (!customer_name || !phone || !address || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Vui lòng cung cấp đầy đủ thông tin nhận hàng và danh sách sản phẩm.' });
    }

    const totalAmount = items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
    const orderCode = order_code || `NAS-${Date.now().toString().slice(-6)}`;

    const bankInfo = {
      bank_name: 'MB Bank (Ngân hàng Quân Đội) - Chi nhánh Bắc Ninh',
      account_number: '0001953401157',
      account_holder: 'NGUYEN THI NGOC ANH',
      transfer_content: orderCode
    };

    const paymentQrUrl =
      payment_method === 'qr_transfer'
        ? `https://img.vietqr.io/image/MB-0001953401157-compact2.png?amount=${totalAmount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(bankInfo.account_holder)}`
        : null;

    const orderData = {
      order_code: orderCode,
      customer_name,
      phone,
      address,
      note: note || notes || '',
      payment_method: payment_method || 'cod',
      status: payment_method === 'qr_transfer' ? 'pending_payment' : 'confirmed',
      items: items.map((it) => ({
        product_id: it.id || it.product_id || it._id || 'sp-unk',
        name: it.name || it.product_name || it.title || 'Giày Sneaker Chính Hãng',
        brand: it.brand || '',
        image: it.image || '',
        price: Number(it.price) || 0,
        size: Number(it.size) || 40,
        quantity: Number(it.quantity) || 1
      })),
      total_amount: totalAmount,
      payment_qr_url: paymentQrUrl,
      bank_info: payment_method === 'qr_transfer' ? bankInfo : null
    };

    let savedOrder;
    if (mongoose.connection.readyState === 1) {
      savedOrder = await Order.create(orderData);
      console.log(`[MongoDB] Đã lưu đơn hàng mới: ${orderCode} - Khách: ${customer_name} - Tổng: ${totalAmount}đ`);
    } else {
      console.warn(`[MongoDB] Database chưa sẵn sàng, lưu tạm thời đơn ${orderCode}`);
    }

    res.status(201).json({
      order_id: savedOrder ? savedOrder._id : `ord_${Date.now()}`,
      order_code: orderCode,
      status: orderData.status,
      message:
        payment_method === 'qr_transfer'
          ? 'Đơn hàng đã được lưu vào hệ thống! Vui lòng quét mã VietQR để hoàn tất thanh toán.'
          : 'Đặt hàng thành công! NaSneaker sẽ liên hệ xác nhận và giao hàng COD sớm nhất.',
      total_amount: totalAmount,
      payment_method,
      created_at: savedOrder?.createdAt || new Date().toISOString(),
      payment_qr_url: paymentQrUrl,
      bank_info: payment_method === 'qr_transfer' ? bankInfo : null
    });
  } catch (err) {
    console.error('Lỗi tạo đơn hàng:', err);
    res.status(500).json({ error: 'Không thể tạo đơn hàng', details: err.message });
  }
};
app.post('/orders', handleCreateOrder);
app.post('/api/orders', handleCreateOrder);

// 7. GET /orders & /api/orders - Danh sách tất cả đơn hàng (cho Admin & popup Xem Đơn Hàng)
const handleGetOrders = async (req, res) => {
  try {
    const { phone } = req.query;
    const filter = {};
    if (phone) {
      filter.phone = phone;
    }

    if (mongoose.connection.readyState === 1) {
      const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
      return res.json(orders);
    }

    res.json([]);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi truy vấn đơn hàng', details: err.message });
  }
};
app.get('/orders', handleGetOrders);
app.get('/api/orders', handleGetOrders);

// 8. GET /orders/:code & /api/orders/:code - Tra cứu đơn hàng theo mã
const handleGetOrderByCode = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const order = await Order.findOne({ 
        $or: [{ order_code: req.params.code }, { _id: mongoose.isValidObjectId(req.params.code) ? req.params.code : null }] 
      }).lean();
      if (!order) {
        return res.status(404).json({ error: 'Không tìm thấy đơn hàng với mã này' });
      }
      return res.json(order);
    }
    res.status(503).json({ error: 'Cơ sở dữ liệu đang ngoại tuyến' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi tra cứu đơn hàng', details: err.message });
  }
};
app.get('/orders/:code', handleGetOrderByCode);
app.get('/api/orders/:code', handleGetOrderByCode);

// 8b. PATCH /orders/:code/status & /api/orders/:code/status - Cập nhật trạng thái đơn hàng (Admin)
const handleUpdateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const { code } = req.params;

    if (!status) {
      return res.status(400).json({ error: 'Vui lòng cung cấp trạng thái mới' });
    }

    if (mongoose.connection.readyState === 1) {
      const updated = await Order.findOneAndUpdate(
        { $or: [{ order_code: code }, { _id: mongoose.isValidObjectId(code) ? code : null }] },
        { status },
        { new: true }
      );
      if (!updated) {
        return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
      }
      console.log(`[MongoDB] Đã cập nhật đơn #${code} -> ${status}`);
      return res.json({ success: true, order: updated });
    }
    res.status(503).json({ error: 'Cơ sở dữ liệu ngoại tuyến' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi cập nhật trạng thái đơn hàng', details: err.message });
  }
};
app.patch('/orders/:code/status', handleUpdateOrderStatus);
app.patch('/api/orders/:code/status', handleUpdateOrderStatus);

// 8c. DELETE /orders/:code & /api/orders/:code - Xóa đơn hàng (Admin)
const handleDeleteOrder = async (req, res) => {
  try {
    const { code } = req.params;
    if (mongoose.connection.readyState === 1) {
      const deleted = await Order.findOneAndDelete({
        $or: [{ order_code: code }, { _id: mongoose.isValidObjectId(code) ? code : null }]
      });
      if (!deleted) {
        return res.status(404).json({ error: 'Không tìm thấy đơn hàng cần xóa' });
      }
      console.log(`[MongoDB] Đã xóa đơn hàng #${code}`);
      return res.json({ success: true, message: 'Đã xóa đơn hàng thành công', order_code: code });
    }
    res.status(503).json({ error: 'Cơ sở dữ liệu ngoại tuyến' });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi khi xóa đơn hàng', details: err.message });
  }
};
app.delete('/orders/:code', handleDeleteOrder);
app.delete('/api/orders/:code', handleDeleteOrder);

// 9. GOOGLE OAUTH 2.0 AUTHENTICATION ROUTES
const JWT_SECRET = process.env.JWT_SECRET || 'YOUR_JWT_SECRET';

// Helper: Điều hướng tới trang xác thực Google (hoặc trả về OAuth URL)
const handleGoogleAuthRedirect = (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || process.env.GOOGLE_CALLBACK_URL || 'https://nasneaker.naot.me/api/auth/google/callback';

  if (!clientId || clientId.includes('your_google_client_id')) {
    if (req.query.format === 'json') {
      return res.status(400).json({
        error: 'GOOGLE_CLIENT_ID chưa được cấu hình',
        message: 'Vui lòng cung cấp GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET hợp lệ trong apps/api/.env'
      });
    }
    return res.redirect('/admin/?error=missing_google_client_id');
  }

  // Truyền giá trị req.query.from vào tham số state của Google OAuth URL
  const state = req.query.from || req.query.state || '';
  const stateQuery = state ? `&state=${encodeURIComponent(state)}` : '';

  const scope = encodeURIComponent('openid email profile');
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=consent${stateQuery}`;

  if (req.query.format === 'json') {
    return res.json({ url: googleAuthUrl });
  }

  res.redirect(googleAuthUrl);
};

app.get('/auth/google', handleGoogleAuthRedirect);
app.get('/api/auth/google', handleGoogleAuthRedirect);

// Callback: Tiếp nhận authorization code từ Google, lấy email/name và tạo JWT Token
const handleGoogleCallback = async (req, res) => {
  try {
    const code = req.query.code || req.body?.code;
    const errorParam = req.query.error || req.body?.error;

    if (errorParam) {
      console.error('[Google OAuth] Nhận lỗi từ Google:', errorParam);
      return res.status(400).json({
        error: 'Xác thực Google bị từ chối hoặc phát sinh lỗi',
        details: errorParam
      });
    }

    if (!code) {
      return res.status(400).json({
        error: 'Thiếu mã code xác thực từ Google callback'
      });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || process.env.GOOGLE_CALLBACK_URL || 'https://nasneaker.naot.me/api/auth/google/callback';

    // 1. Gửi code lên Google Token Endpoint để đổi lấy Access Token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      }).toString()
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error) {
      console.error('[Google OAuth] Lỗi đổi mã token:', tokenData);
      return res.status(400).json({
        error: 'Không thể xác thực mã code với Google',
        details: tokenData.error_description || tokenData.error
      });
    }

    // 2. Gọi Google UserInfo API để lấy thông tin người dùng (email, name, picture)
    const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`
      }
    });

    const googleUser = await userinfoResponse.json();

    if (!googleUser.email) {
      return res.status(400).json({
        error: 'Không thể lấy thông tin email từ Google'
      });
    }

    // Đọc lại req.query.state
    const state = req.query.state || req.body?.state || req.query.from || '';
    const isAdmin = state === 'admin';

    // Thắt chặt bảo mật: CHỈ DUY NHẤT 1 TÀI KHOẢN GOOGLE (ntnanh0505@gmail.com) MỚI ĐƯỢC PHÉP ĐĂNG NHẬP VÀO ADMIN
    const adminEmail = (process.env.ADMIN_EMAIL || 'ntnanh0505@gmail.com').trim().toLowerCase();
    const userEmail = (googleUser.email || '').trim().toLowerCase();

    if (isAdmin) {
      if (userEmail !== adminEmail) {
        console.warn(`[Google OAuth Security] TỪ CHỐI TRUY CẬP: Email ${userEmail} không khớp tài khoản quản trị (${adminEmail})`);

        if (
          req.method === 'POST' ||
          req.query.format === 'json' ||
          req.xhr ||
          (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html'))
        ) {
          return res.status(403).json({
            success: false,
            error: 'forbidden',
            message: 'Tài khoản Google này không có quyền quản trị hệ thống!'
          });
        }

        const adminForbiddenRedirect = (state === 'admin_domain' || req.headers.referer?.includes('nasneaker.naot.me') || req.get('host')?.includes('nasneaker.naot.me'))
          ? 'https://nasneaker.naot.me/admin/?error=forbidden'
          : 'http://localhost:9401/admin/?error=forbidden';

        return res.redirect(adminForbiddenRedirect);
      }
    }

    // 3. Đồng bộ hoặc tạo mới người dùng trong MongoDB
    let dbUser = null;
    if (mongoose.connection.readyState === 1) {
      try {
        dbUser = await User.findOne({ email: googleUser.email });
        if (!dbUser) {
          dbUser = await User.create({
            google_id: googleUser.sub,
            email: googleUser.email,
            name: googleUser.name || (isAdmin ? 'Nguyễn Thị Ngọc Ánh' : googleUser.email.split('@')[0]),
            picture: googleUser.picture || '',
            role: isAdmin ? 'admin' : 'customer'
          });
          console.log(`[Google OAuth] Đã tạo người dùng mới: ${dbUser.email} (role: ${dbUser.role})`);
        } else {
          dbUser.name = googleUser.name || dbUser.name || (isAdmin ? 'Nguyễn Thị Ngọc Ánh' : 'Quản trị viên');
          dbUser.picture = googleUser.picture || dbUser.picture;
          if (!dbUser.google_id) dbUser.google_id = googleUser.sub;
          if (isAdmin) {
            dbUser.role = 'admin';
          }
          await dbUser.save();
        }
      } catch (dbErr) {
        console.warn('[Google OAuth] Lỗi thao tác MongoDB User:', dbErr.message);
      }
    }

    // 4. Ký mã JWT Token cho phiên người dùng
    const userRole = isAdmin ? 'admin' : (dbUser?.role || 'customer');
    const userPayload = {
      id: dbUser ? dbUser._id : googleUser.sub,
      google_id: googleUser.sub,
      email: googleUser.email,
      name: googleUser.name || (dbUser ? dbUser.name : (isAdmin ? 'Nguyễn Thị Ngọc Ánh' : googleUser.email.split('@')[0])),
      picture: googleUser.picture || '',
      role: userRole
    };

    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '7d' });

    const adminBase = (state === 'admin_domain' || req.headers.referer?.includes('nasneaker.naot.me') || req.get('host')?.includes('nasneaker.naot.me'))
      ? 'https://nasneaker.naot.me/admin/'
      : 'http://localhost:9401/admin/';

    const adminRedirectUrl = `${adminBase}?token=${encodeURIComponent(token)}&email=${encodeURIComponent(userPayload.email)}&name=${encodeURIComponent(userPayload.name)}`;

    // Trả về JSON nếu là request từ API/Fetch hoặc có format=json
    if (
      req.method === 'POST' ||
      req.query.format === 'json' ||
      req.xhr ||
      (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html'))
    ) {
      return res.json({
        success: true,
        message: 'Xác thực Google thành công',
        token,
        user: userPayload,
        redirectUrl: isAdmin ? adminRedirectUrl : 'https://nasneaker.naot.me/'
      });
    }

    // Nếu state === 'admin' và đúng email quản trị, điều hướng vào Dashboard
    if (isAdmin) {
      return res.redirect(adminRedirectUrl);
    } else {
      return res.redirect('https://nasneaker.naot.me/');
    }
  } catch (err) {
    console.error('[Google OAuth] Lỗi xử lý callback:', err);
    res.status(500).json({
      error: 'Lỗi máy chủ trong quá trình xác thực Google',
      details: err.message
    });
  }
};

// Đăng ký cả hai tiền tố đường dẫn callback (với và không có /api) hỗ trợ GET & POST
app.get('/auth/google/callback', handleGoogleCallback);
app.get('/api/auth/google/callback', handleGoogleCallback);
app.post('/auth/google/callback', handleGoogleCallback);
app.post('/api/auth/google/callback', handleGoogleCallback);

// 10. GET /auth/me - Xác thực JWT Token và trả về thông tin user
const handleAuthMe = (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Chưa đăng nhập (Thiếu Bearer token)' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, user: decoded });
  } catch (err) {
    res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn', details: err.message });
  }
};
app.get('/auth/me', handleAuthMe);
app.get('/api/auth/me', handleAuthMe);

// 11. POST /api/chat/consult & /api/chat/stream - RAG Tư vấn size giày & giải đáp thắc mắc thông minh (Hỗ trợ Stream SSE)
app.post('/api/chat/consult', ragController.handleChatConsult);
app.post('/chat/consult', ragController.handleChatConsult);
app.post('/api/chat/stream', ragController.handleChatStream);
app.post('/chat/stream', ragController.handleChatStream);

// GET /api/faqs - Tra cứu danh sách FAQs & tìm kiếm theo từ khóa
app.get('/api/faqs', async (req, res) => {
  try {
    const { category, q, limit = 50 } = req.query;
    if (q) {
      const results = await ragController.retrieveFaqs(q, Number(limit) || 10);
      return res.json({ total: results.length, faqs: results });
    }
    const filter = {};
    if (category) filter.category = category;
    const faqs = await Faq.find(filter).limit(Number(limit) || 100).lean();
    const count = await Faq.countDocuments(filter);
    res.json({ total: count, returned: faqs.length, faqs });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi tra cứu FAQ', details: err.message });
  }
});

// 12. GET & DELETE /api/admin/chats - Quản lý Lịch sử Tin nhắn Tư vấn (Admin)
app.get('/api/admin/chats', ragController.getAdminChats);
app.get('/admin/chats', ragController.getAdminChats);
app.delete('/api/admin/chats/message/:messageId', ragController.deleteAdminChatMessage);
app.delete('/admin/chats/message/:messageId', ragController.deleteAdminChatMessage);
app.delete('/api/admin/chats/:sessionId', ragController.deleteAdminChatSession);
app.delete('/admin/chats/:sessionId', ragController.deleteAdminChatSession);
app.delete('/api/admin/chats', ragController.deleteAllAdminChats);
app.delete('/admin/chats', ragController.deleteAllAdminChats);

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 NA SNEAKER Backend đang chạy tại http://localhost:${PORT}`);
  console.log(`📦 Kết nối MongoDB: ${MONGODB_URI}`);
});
