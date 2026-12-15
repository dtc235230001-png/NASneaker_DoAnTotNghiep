const Product = require('../models/Product');
const mongoose = require('mongoose');

const publicProductFilter = {
  isDeleted: { $ne: true },
  isActive: true,
  status: 'active',
  in_stock: { $ne: false }
};

const supportedToeShapes = ['Ai Cập', 'Hy Lạp', 'La Mã'];

async function findProductsForMeasurement(footShape, eu) {
  const toeShape = (footShape || '').replace(/\s*\([^)]*\)/g, '').trim();
  const candidates = await Product.find(publicProductFilter)
    .select('id name brand image price sizes size_stock suitable_foot_shape suitable_toe_shapes')
    .sort({ createdAt: -1, _id: 1 })
    .lean();

  const matchingProducts = [];
  const unconfirmedProducts = [];

  for (const product of candidates) {
    const sizeStock = product.size_stock?.[eu];
    const hasStock = sizeStock !== undefined
      ? Number(sizeStock) > 0
      : product.sizes?.some((entry) =>
        typeof entry === 'object' && entry !== null
          ? Number(entry.size) === eu && Number(entry.stock ?? 1) > 0
          : Number(entry) === eu
      );
    if (!hasStock) continue;

    // The older field usually describes width. Only explicit toe shapes confirm a match.
    const declaredShapes = [
      ...(product.suitable_toe_shapes || []),
      product.suitable_foot_shape?.trim()
    ].filter((shape) => supportedToeShapes.includes(shape));

    const { id, brand, name, image, price } = product;
    const card = { id, brand, name, image, price, available_eu: eu };
    if (declaredShapes.includes(toeShape)) {
      matchingProducts.push(card);
    } else if (declaredShapes.length === 0) {
      unconfirmedProducts.push(card);
    }
  }

  return { matchingProducts, unconfirmedProducts };
}

/**
 * Gửi yêu cầu đồng bộ vector sản phẩm sang ShoeAgent Qdrant (không chặn response Admin CRUD)
 */
async function notifyProductVectorSync({ action = 'upsert', product = null, product_id = null }) {
  const baseFromEnv = process.env.SHOE_AGENT_URL
    ? process.env.SHOE_AGENT_URL.replace(/\/consult.*$/, '')
    : null;
  const candidateUrls = [
    process.env.SHOE_AGENT_SYNC_URL,
    baseFromEnv ? `${baseFromEnv}/sync_product` : null,
    'http://172.18.0.1:9405/sync_product',
    'http://127.0.0.1:9405/sync_product'
  ].filter(Boolean);

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, product, product_id }),
        signal: AbortSignal.timeout(8000)
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // thử URL tiếp theo
    }
  }
  console.warn(`[ProductSync] Không thể đồng bộ tức thì sản phẩm (${product_id || product?.id}) tới Qdrant ShoeAgent.`);
  return null;
}

/**
 * Lấy danh sách sản phẩm
 * - Phía client (khách xem / người xem): Lọc nghiêm ngặt chỉ lấy sản phẩm { isDeleted: { $ne: true }, isActive: true, status: 'active' }
 *   Ẩn hoàn toàn các sản phẩm đã xóa hoặc đang tạm dừng ('paused', 'inactive', isActive === false)
 * - Phía admin: Truyền all=true hoặc admin=true để lấy toàn bộ danh mục sản phẩm (loại bỏ isDeleted: true)
 */
const getProducts = async (req, res) => {
  try {
    const { brand, all, admin } = req.query;
    const q = (req.query.q || req.query.search || '').trim();
    const filter = {};
    const andConditions = [];

    // 1. Phân quyền xem: Khách hàng vs Quản trị
    if (all !== 'true' && admin !== 'true') {
      andConditions.push(publicProductFilter);
    } else {
      // Admin: Xem cả hàng đang bán và tạm dừng bán, nhưng ẩn các sản phẩm đã xóa
      andConditions.push({ isDeleted: { $ne: true } });
    }

    // 2. Lọc theo thương hiệu
    if (brand && brand !== 'all') {
      andConditions.push({ brand: new RegExp(`^${brand}$`, 'i') });
    }

    // 3. Lọc theo từ khóa tìm kiếm
    if (q) {
      andConditions.push({
        $or: [
          { name: new RegExp(q, 'i') },
          { brand: new RegExp(q, 'i') },
          { description: new RegExp(q, 'i') }
        ]
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();
    res.json(products);
  } catch (err) {
    console.error('Lỗi lấy danh sách sản phẩm:', err);
    res.status(500).json({ error: 'Lỗi máy chủ khi lấy danh mục sản phẩm', details: err.message });
  }
};

/**
 * Lấy thông tin chi tiết một sản phẩm theo id
 */
const getProductById = async (req, res) => {
  try {
    const product = await Product.findOne({ id: req.params.id, isDeleted: { $ne: true } }).lean();
    if (!product) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm' });
    }
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi máy chủ', details: err.message });
  }
};

/**
 * Thêm sản phẩm mới (Admin)
 */
const createProduct = async (req, res) => {
  try {
    const payload = { ...req.body };
    if (!payload.id) {
      payload.id = `sp-${Date.now().toString().slice(-4)}`;
    }

    // 1. Chuẩn hóa price và originalPrice sang Number
    if (payload.price !== undefined) {
      payload.price = Number(payload.price);
    }
    if (payload.originalPrice !== undefined) {
      payload.original_price = Number(payload.originalPrice);
      payload.originalPrice = Number(payload.originalPrice);
    } else if (payload.original_price !== undefined) {
      payload.original_price = Number(payload.original_price);
      payload.originalPrice = Number(payload.original_price);
    } else if (payload.price !== undefined) {
      payload.original_price = Number(payload.price);
      payload.originalPrice = Number(payload.price);
    }

    // 2. Đảm bảo mảng tồn kho sizes luôn được khởi tạo giá trị mặc định hợp lệ, không rỗng hoặc NaN
    if (Array.isArray(payload.sizes)) {
      payload.sizes = payload.sizes.map(s => {
        if (typeof s === 'object' && s !== null) {
          const sz = Number(s.size);
          const st = Number(s.stock);
          return {
            size: !isNaN(sz) && sz > 0 ? sz : 38,
            stock: !isNaN(st) && st >= 0 ? st : 10
          };
        }
        const szNum = Number(s);
        return {
          size: !isNaN(szNum) && szNum > 0 ? szNum : 38,
          stock: 10
        };
      }).filter(s => !isNaN(s.size));
    }
    if (!Array.isArray(payload.sizes) || payload.sizes.length === 0) {
      payload.sizes = [
        { size: 36, stock: 10 },
        { size: 37, stock: 10 },
        { size: 38, stock: 10 },
        { size: 39, stock: 10 },
        { size: 40, stock: 12 },
        { size: 41, stock: 12 },
        { size: 42, stock: 12 },
        { size: 43, stock: 10 },
        { size: 44, stock: 10 }
      ];
    }

    // 3. Chuẩn hóa link ảnh thumbnail (chỉ nhận đường dẫn URL, không lưu chuỗi base64 khổng lồ)
    if (payload.image && payload.image.startsWith('data:image/')) {
      console.warn('[Warning] Nhận chuỗi base64 cho ảnh sản phẩm, nên dùng đường dẫn /uploads/...');
    }

    const activeBool = payload.isActive !== undefined ? Boolean(payload.isActive) : (payload.in_stock !== false);
    payload.isActive = activeBool;
    payload.in_stock = activeBool;
    payload.status = activeBool ? 'active' : 'paused';
    payload.isDeleted = false;

    const newProduct = await Product.create(payload);
    console.log(`[MongoDB] Admin đã thêm sản phẩm mới thành công: ${newProduct.name} (${newProduct.id})`);
    notifyProductVectorSync({ action: 'upsert', product: newProduct.toObject() }).catch(() => {});
    return res.status(201).json({ message: 'Tạo sản phẩm thành công', product: newProduct });
  } catch (error) {
    console.error('Lỗi tạo sản phẩm:', error);
    return res.status(400).json({ message: error.message });
  }
};

/**
 * Cập nhật sản phẩm & trạng thái bán (Admin)
 */
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    // Đồng bộ chặt chẽ cả 3 trường trạng thái: isActive, in_stock, status
    if (updateData.isActive !== undefined) {
      const activeBool = Boolean(updateData.isActive);
      updateData.isActive = activeBool;
      updateData.in_stock = activeBool;
      updateData.status = activeBool ? 'active' : 'paused';
    } else if (updateData.status !== undefined) {
      const activeBool = updateData.status === 'active';
      updateData.isActive = activeBool;
      updateData.in_stock = activeBool;
      updateData.status = updateData.status;
    } else if (updateData.in_stock !== undefined) {
      const activeBool = Boolean(updateData.in_stock);
      updateData.in_stock = activeBool;
      updateData.isActive = activeBool;
      updateData.status = activeBool ? 'active' : 'paused';
    }

    // Chuẩn hóa price nếu có
    if (updateData.price !== undefined) {
      updateData.price = Number(updateData.price);
    }
    if (updateData.originalPrice !== undefined) {
      updateData.original_price = Number(updateData.originalPrice);
      updateData.originalPrice = Number(updateData.originalPrice);
    } else if (updateData.original_price !== undefined) {
      updateData.original_price = Number(updateData.original_price);
      updateData.originalPrice = Number(updateData.original_price);
    }

    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ id }, { _id: id }] }
      : { id };

    const updated = await Product.findOneAndUpdate(
      query,
      { $set: updateData },
      { returnDocument: 'after', new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm cần cập nhật' });
    }
    console.log(`[MongoDB] Đã cập nhật sản phẩm ${updated.name} (${id}) - Trạng thái: ${updated.status} / isActive: ${updated.isActive}`);
    notifyProductVectorSync({ action: 'upsert', product: updated.toObject() }).catch(() => {});
    res.json({ message: 'Cập nhật sản phẩm thành công', product: updated });
  } catch (err) {
    res.status(400).json({ error: 'Lỗi cập nhật sản phẩm', details: err.message });
  }
};

/**
 * Xóa sản phẩm khỏi hệ thống (Admin)
 * Thực hiện xóa bản ghi khỏi MongoDB và hỗ trợ soft-delete
 */
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { $or: [{ id }, { _id: id }] }
      : { id };

    // 1. Thử xóa hoàn toàn khỏi MongoDB
    let deleted = await Product.findOneAndDelete(query);
    if (!deleted && mongoose.Types.ObjectId.isValid(id)) {
      deleted = await Product.findByIdAndDelete(id);
    }

    // 2. Dự phòng: Đánh dấu soft-delete isDeleted = true, isActive = false
    if (!deleted) {
      await Product.updateMany(query, {
        $set: {
          isDeleted: true,
          isActive: false,
          in_stock: false,
          status: 'inactive'
        }
      });
    }

    console.log(`[MongoDB] Đã xóa sản phẩm (${id}) khỏi cơ sở dữ liệu`);
    notifyProductVectorSync({ action: 'delete', product_id: deleted?.id || id }).catch(() => {});
    res.json({ message: 'Đã xóa sản phẩm khỏi cơ sở dữ liệu', id, success: true });
  } catch (err) {
    console.error('Lỗi xóa sản phẩm:', err);
    res.status(400).json({ error: 'Lỗi xóa sản phẩm', details: err.message });
  }
};

module.exports = {
  findProductsForMeasurement,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct
};
