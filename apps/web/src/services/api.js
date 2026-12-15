import { MOCK_PRODUCTS } from '../data/mockData';

const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // When running in production browser on domain (e.g. nasneaker.naot.me), use relative path so Nginx proxies API endpoints
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return '';
  }
  return 'http://localhost:9400';
};

const API_BASE_URL = getApiBaseUrl();

export async function fetchProducts() {
  try {
    const res = await fetch(`${API_BASE_URL}/products?_t=${Date.now()}`, { 
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      },
      signal: AbortSignal.timeout(6000) 
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.info('Backend not active, using mock products:', err.message);
  }
  return MOCK_PRODUCTS;
}

export async function measureFootApi(imageFile) {
  const formData = new FormData();
  formData.append('file', imageFile);

  try {
    const res = await fetch(`${API_BASE_URL}/measure-foot`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(60000),
    });
    if (res.ok) {
      return await res.json();
    }
    return { success: false, error: 'Dịch vụ đo size đang tạm thời không khả dụng. Vui lòng thử lại.' };
  } catch (err) {
    if (err.name === 'TimeoutError') {
      // Đã gửi ảnh nhưng máy chủ xử lý quá lâu: báo lỗi thật, không giả lập kết quả
      return { success: false, error: 'Máy chủ xử lý ảnh quá lâu. Vui lòng thử lại.' };
    }
    return { success: false, error: 'Không thể kết nối dịch vụ đo size. Vui lòng thử lại.' };
  }
}

export async function submitOrderApi(orderPayload) {
  try {
    let res = await fetch(`${API_BASE_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
        signal: AbortSignal.timeout(8000),
      });
    }
    if (res.ok) {
      return await res.json();
    }
    const errText = await res.text();
    console.warn('[Order API] Server response not ok:', res.status, errText);
  } catch (err) {
    console.info('Backend API offline hoặc chưa phản hồi, chuyển sang fallback local:', err.message);
  }

  const totalAmount = orderPayload.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const orderCode = `NAS-${Date.now().toString().slice(-6)}`;

  const bankInfo = {
    bank_name: "MB Bank (Ngân hàng Quân Đội) - Chi nhánh Bắc Ninh",
    account_number: "0001953401157",
    account_holder: "NGUYEN THI NGOC ANH",
    transfer_content: orderCode
  };

  const paymentQrUrl = `https://img.vietqr.io/image/MB-0001953401157-compact2.png?amount=${totalAmount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(bankInfo.account_holder)}`;

  return {
    order_id: `ord_${Date.now()}`,
    order_code: orderCode,
    status: orderPayload.payment_method === 'qr_transfer' ? 'pending_payment' : 'confirmed',
    message: orderPayload.payment_method === 'qr_transfer' 
      ? 'Đơn hàng đã được tạo! Vui lòng quét mã VietQR để hoàn tất thanh toán.' 
      : 'Đặt hàng thành công! NaSneaker sẽ liên hệ xác nhận và giao hàng COD sớm nhất.',
    total_amount: totalAmount,
    payment_method: orderPayload.payment_method,
    created_at: new Date().toISOString(),
    payment_qr_url: orderPayload.payment_method === 'qr_transfer' ? paymentQrUrl : null,
    bank_info: orderPayload.payment_method === 'qr_transfer' ? bankInfo : null
  };
}

export async function fetchOrdersApi(phone = '') {
  try {
    const url = phone ? `${API_BASE_URL}/orders?phone=${encodeURIComponent(phone)}` : `${API_BASE_URL}/orders`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.info('Backend API offline hoặc chưa phản hồi:', err.message);
  }
  return null;
}

export async function streamChatConsultApi(messageOrPayload, onChunk, onDone, onError) {
  const payload = typeof messageOrPayload === 'object' && messageOrPayload !== null
    ? messageOrPayload
    : { message: messageOrPayload };

  let fullReply = '';
  let meta = {};

  try {
    let res = await fetch(`${API_BASE_URL}/api/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60000)
    });

    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(60000)
      });
    }

    if (!res.ok || !res.body) {
      throw new Error(`HTTP ${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        const clean = line.trim();
        if (!clean.startsWith('data:')) continue;
        const jsonStr = clean.slice(5).trim();
        if (!jsonStr) continue;

        try {
          const parsed = JSON.parse(jsonStr);
          if (parsed.type === 'content' && parsed.delta) {
            fullReply += parsed.delta;
            if (onChunk) onChunk(parsed.delta);
          } else if (parsed.type === 'tool_call') {
            meta.tools_called = meta.tools_called || [];
            meta.tools_called.push(parsed);
          } else if (parsed.type === 'meta') {
            meta.rag_docs_count = parsed.rag_docs_count;
          } else if (parsed.type === 'done') {
            if (parsed.reply) fullReply = parsed.reply;
            meta = { ...meta, ...parsed };
          }
        } catch {
          // ignore
        }
      }
    }

    if (onDone) onDone({ reply: fullReply, ...meta });
    return { success: true, reply: fullReply, ...meta };
  } catch (err) {
    console.warn('Lỗi stream chat API, chuyển sang fallback gọi JSON consult:', err.message);
    try {
      const fallbackRes = await sendChatConsultApi(payload);
      const rep = fallbackRes?.reply || 'Dạ shop có sẵn đủ size từ 36 đến 44. Bạn nhắn mẫu cần tìm để shop hỗ trợ nhé!';
      if (onChunk) onChunk(rep);
      if (onDone) onDone({ reply: rep, ...fallbackRes });
      return { success: true, reply: rep, ...fallbackRes };
    } catch (fbErr) {
      if (onError) onError(fbErr);
      return { success: false, error: fbErr.message };
    }
  }
}

export async function sendChatConsultApi(messageOrPayload, history = []) {
  try {
    const payload = typeof messageOrPayload === 'object' && messageOrPayload !== null
      ? messageOrPayload
      : { message: messageOrPayload, history };

    let res = await fetch(`${API_BASE_URL}/api/chat/consult`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(45000)
    });
    if (!res.ok) {
      res = await fetch(`${API_BASE_URL}/chat/consult`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000)
      });
    }
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Lỗi gọi chat consult API:', err.message);
  }
  return {
    success: false,
    reply: 'Dạ máy chủ tư vấn đang bận trong giây lát. Bạn vui lòng liên hệ Hotline/Zalo 0368961237 để shop hỗ trợ ngay nhé!'
  };
}
