const Faq = require('../models/Faq');
const ChatMessage = require('../models/ChatMessage');
const Product = require('../models/Product');

const STORE_INFO = {
  name: 'NaSneaker',
  address: 'Tổ dân phố Hữu Nghi, phường Vân Hà, tỉnh Bắc Ninh',
  hotline: '0368961237',
  hours: '08:00 - 22:00',
  sizes: 'EU 36 đến 44',
  policy: '1 đổi 1 trong 7 ngày nếu không vừa size, ship COD toàn quốc kiểm tra xỏ thử chân trước khi thanh toán, freeship từ 2.000.000đ.'
};

/**
 * Tìm kiếm các câu hỏi - đáp liên quan nhất từ MongoDB Atlas
 */
async function retrieveFaqs(query, limit = 5) {
  if (!query || typeof query !== 'string') return [];
  const cleanQuery = query.trim();

  let faqs = [];

  // 1. Tìm kiếm bằng MongoDB Full-Text Search
  try {
    const textResults = await Faq.find(
      { $text: { $search: cleanQuery } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .limit(limit)
      .lean();

    if (textResults && textResults.length > 0) {
      faqs = textResults;
    }
  } catch (err) {
    console.warn('[RAG Retrieval] Text search gặp lỗi, chuyển sang keyword regex:', err.message);
  }

  // 2. Keyword & Regex bổ trợ
  if (faqs.length < limit) {
    const existingIds = new Set(faqs.map(f => f.id));
    const words = cleanQuery
      .toLowerCase()
      .replace(/[?!.,;:()]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2);

    const specialKeywords = [];
    const lowerQuery = cleanQuery.toLowerCase();
    
    if (lowerQuery.includes('air force') || lowerQuery.includes('af1')) specialKeywords.push('Air Force 1', 'AF1');
    if (lowerQuery.includes('jordan')) specialKeywords.push('Jordan 1', 'Jordan');
    if (lowerQuery.includes('dunk')) specialKeywords.push('Dunk Low', 'Dunk');
    if (lowerQuery.includes('yeezy')) specialKeywords.push('Yeezy 350', 'Yeezy');
    if (lowerQuery.includes('530') || lowerQuery.includes('new balance')) specialKeywords.push('New Balance 530', 'NB 530');
    if (lowerQuery.includes('forum')) specialKeywords.push('Forum Low', 'Adidas Forum');
    if (lowerQuery.includes('converse')) specialKeywords.push('Converse', 'Chuck 70s');
    if (lowerQuery.includes('vans')) specialKeywords.push('Vans', 'Old Skool');
    
    if (lowerQuery.includes('bè') || lowerQuery.includes('rộng') || lowerQuery.includes('100mm') || lowerQuery.includes('105mm')) specialKeywords.push('chân bè', 'bè ngang', '100mm');
    if (lowerQuery.includes('mu dày') || lowerQuery.includes('mu cao') || lowerQuery.includes('tức mu')) specialKeywords.push('mu bàn chân dày', 'mu dày');
    if (lowerQuery.includes('bẹt') || lowerQuery.includes('phẳng') || lowerQuery.includes('flat')) specialKeywords.push('bàn chân bẹt', 'chân phẳng');
    
    if (lowerQuery.includes('đổi') || lowerQuery.includes('trả') || lowerQuery.includes('7 ngày')) specialKeywords.push('đổi trả', '1 đổi 1', '7 ngày');
    if (lowerQuery.includes('thử') || lowerQuery.includes('kiểm tra') || lowerQuery.includes('đồng kiểm')) specialKeywords.push('thử chân', 'đồng kiểm', 'kiểm tra');
    if (lowerQuery.includes('địa chỉ') || lowerQuery.includes('ở đâu') || lowerQuery.includes('vân hà') || lowerQuery.includes('bắc ninh')) specialKeywords.push('địa chỉ', 'Hữu Nghi', 'Vân Hà', 'Bắc Ninh');
    if (lowerQuery.includes('hotline') || lowerQuery.includes('sđt') || lowerQuery.includes('số điện thoại') || lowerQuery.includes('liên hệ')) specialKeywords.push('hotline', '0368961237');
    if (lowerQuery.includes('cccd') || lowerQuery.includes('atm') || lowerQuery.includes('đo chân') || lowerQuery.includes('ai')) specialKeywords.push('thẻ cccd', 'đo size ai', 'computer vision');

    const searchTerms = Array.from(new Set([...specialKeywords, ...words.slice(0, 4)]));

    if (searchTerms.length > 0) {
      const regexQueries = searchTerms.map(term => ({
        $or: [
          { question: { $regex: term, $options: 'i' } },
          { keywords: { $in: [new RegExp(term, 'i')] } },
          { answer: { $regex: term, $options: 'i' } }
        ]
      }));

      const regexResults = await Faq.find({
        $and: [
          { id: { $nin: Array.from(existingIds) } },
          { $or: regexQueries }
        ]
      })
        .limit(limit - faqs.length)
        .lean();

      faqs = [...faqs, ...regexResults];
    }
  }

  return faqs.slice(0, limit);
}

/**
 * Gọi Google Gemini API với prompt cực kỳ ngắn gọn (2-3 câu, 40-50 từ)
 */
async function callGeminiApi(systemPrompt, userPrompt, apiKey) {
  const modelsToTry = [
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-2.5-flash'
  ];

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const payload = {
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 250 // Giới hạn token đầu ra ngắn gọn
        }
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000)
      });

      if (!res.ok) {
        const errorText = await res.text();
        console.warn(`[Gemini API] Model ${model} trả về lỗi HTTP ${res.status}:`, errorText);
        lastError = new Error(`Gemini ${model} HTTP ${res.status}: ${errorText}`);
        continue;
      }

      const data = await res.json();
      const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (candidateText && candidateText.trim().length > 0) {
        return candidateText.trim();
      }
    } catch (err) {
      console.warn(`[Gemini API] Thử model ${model} thất bại:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error('Không thể kết nối đến dịch vụ Gemini API');
}

/**
 * Bộ sinh câu trả lời RAG nội bộ (Fallback Engine):
 * Chuẩn văn phong nhân viên tư vấn: 2 - 3 câu ngắn gọn, súc tích (tối đa 40-50 từ),
 * KHÔNG chèn danh sách gạch đầu dòng cam kết/hotline/địa chỉ thừa thãi.
 */
function synthesizeLocalRagReply(userMessage, retrievedFaqs) {
  const lower = (userMessage || '').toLowerCase();

  // Khách hỏi về địa chỉ / vị trí
  if (lower.includes('địa chỉ') || lower.includes('ở đâu') || lower.includes('vân hà') || lower.includes('bắc ninh')) {
    return 'Dạ shop ở tổ dân phố Hữu Nghi, phường Vân Hà, tỉnh Bắc Ninh bạn nhé. Cửa hàng mở cửa từ 8h đến 22h hàng ngày, bạn có thể ghé thử giày trực tiếp hoặc gọi Hotline 0368961237 ạ!';
  }

  // Khách hỏi về hotline / số điện thoại liên hệ
  if (lower.includes('hotline') || lower.includes('số điện thoại') || lower.includes('sđt') || lower.includes('liên hệ')) {
    return 'Dạ Hotline và Zalo tư vấn 24/7 của NaSneaker là 0368961237 bạn nhé. Bạn cần shop hỗ trợ mẫu nào cứ nhắn qua Zalo shop gửi video chi tiết ngay ạ!';
  }

  // Khách hỏi về chính sách đổi trả / thử giày
  if (lower.includes('đổi') || lower.includes('trả') || lower.includes('7 ngày') || lower.includes('thử chân') || lower.includes('đồng kiểm')) {
    return 'Dạ NaSneaker hỗ trợ giao COD cho bạn mở hàng xỏ thử chân trước khi thanh toán, và hỗ trợ 1 đổi 1 trong vòng 7 ngày nếu không vừa size nhé. Bạn giữ giày sạch đế và nguyên hộp là đổi thoải mái ạ!';
  }

  // Khách hỏi về chân bè
  if (lower.includes('bè') || lower.includes('rộng') || lower.includes('100mm') || lower.includes('105mm')) {
    if (lower.includes('air force') || lower.includes('af1')) {
      return 'Dạ Air Force 1 mũi tròn khá rộng rãi nên chân bè đi rất thoải mái bạn nhé. Bạn đi đúng size theo chiều dài cm bàn chân hoặc tăng 0.5 size nếu bè nhiều là vừa vặn nhất ạ!';
    }
    return 'Với chân bè ngang, shop khuyên bạn nên chọn Nike Air Force 1 hoặc New Balance 530 vì mũi rất thoáng êm. Nếu bạn thích dòng ôm như Dunk Low hay Yeezy thì nên tăng lên 1 size nhé!';
  }

  // Khách hỏi về Yeezy 350
  if (lower.includes('yeezy')) {
    return 'Dạ dòng Yeezy 350 form mũi khá dốc và ôm sát nên bắt buộc phải tăng từ 0.5 đến 1 size bạn nhé. Ví dụ bình thường bạn đi size 41 thì mẫu này nên chọn size 42 đi sẽ rất êm ạ!';
  }

  // Khách hỏi về Air Force 1
  if (lower.includes('air force') || lower.includes('af1')) {
    return 'Dạ Nike Air Force 1 có form rộng rãi hơn các dòng khác bạn nhé. Nếu chân thon hoặc vừa bạn có thể lùi 0.5 size, còn chân bè ngang thì bạn cứ chọn đúng size chuẩn là vừa in ạ!';
  }

  // Nếu có câu hỏi FAQ khớp nhất, lấy nội dung cốt lõi của câu trả lời
  if (retrievedFaqs && retrievedFaqs.length > 0) {
    const rawAnswer = retrievedFaqs[0].answer;
    // Rút gọn thành tối đa 2-3 câu ngắn gọn
    const sentences = rawAnswer.split(/(?<=[.?!])\s+/).filter(s => s.trim().length > 0);
    const shortText = sentences.slice(0, 2).join(' ');
    return `Dạ ${shortText.charAt(0).toLowerCase() + shortText.slice(1)} Bạn cần tư vấn thêm mẫu giày hay kích cỡ nào cứ nhắn shop nhé!`;
  }

  return 'Dạ bạn cho shop biết cụ thể câu hỏi về chính sách, cách đo chân hoặc mẫu giày bạn đang quan tâm để NaSneaker kiểm tra chính xác giúp bạn nhé!';
}

/**
 * Nhận diện câu hỏi mang ý định tìm kiếm / lọc / hỏi giá tồn kho sản phẩm
 */
function isProductSearchQuery(message) {
  const lower = (message || '').toLowerCase();
  const productSignals = [
    'tìm', 'gợi ý', 'đề xuất', 'mẫu nào', 'đôi nào', 'giày nào', 'sản phẩm nào',
    'giá', 'bao nhiêu tiền', 'dưới', 'trên', 'khoảng', 'tầm', 'triệu',
    'còn hàng', 'còn size', 'tồn kho', 'có bán',
    'nike', 'adidas', 'jordan', 'new balance', 'converse', 'vans', 'asics', 'puma',
    'af1', 'air force', 'samba', 'dunk', '530', '550', 'old skool', 'chuck 70'
  ];
  return productSignals.some(kw => lower.includes(kw));
}

function extractFootMeasurements(body = {}) {
  const ctx = (body && typeof body.footContext === 'object' && body.footContext) || {};
  const rawLen = body.foot_length ?? ctx.foot_length ?? ctx.length_cm;
  const rawWidth = body.foot_width ?? ctx.foot_width ?? ctx.width_cm;
  const foot_length = rawLen !== undefined && rawLen !== null && rawLen !== '' && !Number.isNaN(Number(rawLen))
    ? Number(rawLen)
    : undefined;
  const foot_width = rawWidth !== undefined && rawWidth !== null && rawWidth !== '' && !Number.isNaN(Number(rawWidth))
    ? Number(rawWidth)
    : undefined;
  return { foot_length, foot_width, footContext: body.footContext };
}

/**
 * Trích xuất nhanh điều kiện lọc & truy vấn trực tiếp sản phẩm còn hàng từ MongoDB Atlas
 */
async function preQueryProductsFromMongo(message, footLength, limit = 3) {
  try {
    const lower = (message || '').toLowerCase();
    const query = {
      isDeleted: { $ne: true },
      isActive: { $ne: false },
      status: { $nin: ['paused', 'inactive'] },
      in_stock: { $ne: false }
    };

    const brandMap = {
      Nike: /\b(nike|air\s*force|af1|dunk|air\s*max|superstar)\b/i,
      Adidas: /\b(adidas|samba|spezial)\b/i,
      Jordan: /\b(jordan|jd1?|air\s*jordan)\b/i,
      'New Balance': /\b(new\s*balance|nb\s*530|nb\s*550|530|550)\b/i,
      Converse: /\b(converse|chuck\s*70|chuck)\b/i,
      Vans: /\b(vans|old\s*skool|knu)\b/i,
      ASICS: /\b(asics|kayano)\b/i,
      Puma: /\b(puma)\b/i
    };
    const matchedBrand = Object.keys(brandMap).find(b => brandMap[b].test(lower));
    if (matchedBrand) {
      query.$or = [
        { brand: new RegExp(matchedBrand, 'i') },
        { name: brandMap[matchedBrand] }
      ];
    }

    const underMatch = lower.match(/(?:dưới|không quá|tối đa|<=|<)\s*(\d+(?:[.,]\d+)?)\s*(triệu|trieu|tr|củ|k)/i);
    if (underMatch) {
      const num = parseFloat(underMatch[1].replace(',', '.'));
      const unit = underMatch[2].toLowerCase();
      query.price = { $lte: unit.startsWith('k') ? num * 1000 : num * 1000000 };
    }

    const docs = await Product.find(query).limit(limit * 3).lean();
    const sizeMatch = lower.match(/(?:size|cỡ|eu|số)\s*(\d{2})\b/i);
    let targetSize = sizeMatch ? Number(sizeMatch[1]) : null;
    if (targetSize === null && typeof footLength === 'number') {
      const thresholds = [[22.5, 36], [23.0, 37], [23.8, 38], [24.5, 39], [25.0, 40], [25.8, 41], [26.5, 42], [27.2, 43], [31.5, 44]];
      const hit = thresholds.find(([maxLen]) => footLength <= maxLen);
      targetSize = hit ? hit[1] : 44;
    }

    const matched = docs.filter(p => {
      if (targetSize === null) return true;
      const ss = p.size_stock || {};
      const stk = Number(ss[String(targetSize)] ?? ss[targetSize] ?? 0);
      if (stk > 0) return true;
      if (Array.isArray(p.sizes)) {
        return p.sizes.some(s => Number(typeof s === 'object' ? s.size : s) === targetSize && (typeof s !== 'object' || Number(s.stock ?? 1) > 0));
      }
      return false;
    });

    return matched.slice(0, limit);
  } catch (err) {
    console.warn('[RAG Mongo PreQuery] Lỗi:', err.message);
    return [];
  }
}

/**
 * Gọi ShoeAgent Microservice (Python RAG + Pre-query trên port 9405)
 */
async function callShoeAgentService(message, foot_length, foot_width, history, footContext) {
  const candidateUrls = [
    process.env.SHOE_AGENT_URL,
    'http://172.18.0.1:9405/consult',
    'http://127.0.0.1:9405/consult',
    'http://localhost:9405/consult'
  ].filter(Boolean);

  for (const url of candidateUrls) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, foot_length, foot_width, footContext, history }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && data.reply) {
          return {
            reply: data.reply,
            intent: data.intent || 'faq',
            retrieval_status: data.retrieval_status || 'skipped',
            filters_applied: data.filters_applied || {},
            filtered_products: data.filtered_products || [],
            tools_called: data.tools_called || [],
            rag_docs: data.rag_docs || [],
            source: 'shoe_agent_rag_tools'
          };
        }
      }
    } catch (err) {
      // try next url
    }
  }
  return null;
}

/**
 * Controller stream câu trả lời tư vấn qua SSE (POST /api/chat/stream)
 * Hỗ trợ phản hồi tức thì từng từ (chunk streaming) theo thời gian thực
 */
const handleChatStream = async (req, res) => {
  try {
    const { message, history, sessionId, customerName, customerEmail } = req.body || {};
    const { foot_length, foot_width, footContext } = extractFootMeasurements(req.body || {});

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp nội dung câu hỏi (field message)'
      });
    }

    const userMessage = message.trim();
    const finalSessionId = (sessionId || '').trim() || `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const finalCustomerName = (customerName || '').trim() || 'Khách vãng lai';
    const finalCustomerEmail = (customerEmail || '').trim() || '';

    console.log(`[RAG Stream] [Session: ${finalSessionId}] Khách "${finalCustomerName}" hỏi: "${userMessage}"`);

    // Thiết lập SSE Headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*'
    });

    const sendEvent = (data) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      }
    };

    let fullReply = '';
    let toolsCalled = [];
    let retrievedFaqs = [];
    let streamSuccess = false;

    const candidateStreamUrls = [
      process.env.SHOE_AGENT_STREAM_URL,
      process.env.SHOE_AGENT_URL ? process.env.SHOE_AGENT_URL.replace('/consult', '/consult_stream') : null,
      'http://172.18.0.1:9405/consult_stream',
      'http://127.0.0.1:9405/consult_stream',
      'http://localhost:9405/consult_stream'
    ].filter(Boolean);

    for (const url of candidateStreamUrls) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 45000);
        const agentRes = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: userMessage, foot_length, foot_width, footContext, history }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (agentRes.ok && agentRes.body) {
          const reader = agentRes.body.getReader();
          const decoder = new TextDecoder('utf-8');
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
              const cleanLine = line.trim();
              if (!cleanLine.startsWith('data:')) continue;
              const dataStr = cleanLine.slice(5).trim();
              if (!dataStr) continue;

              if (dataStr === '[DONE]') {
                streamSuccess = true;
                break;
              }

              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.type === 'content' && parsed.delta) {
                  fullReply += parsed.delta;
                  sendEvent({ type: 'content', delta: parsed.delta });
                } else if (parsed.type === 'tool_call') {
                  toolsCalled.push({ name: parsed.name, args: parsed.args });
                  sendEvent({ type: 'tool_call', name: parsed.name, args: parsed.args });
                } else if (parsed.type === 'meta') {
                  retrievedFaqs = parsed.rag_docs || [];
                  sendEvent({ type: 'meta', rag_docs_count: parsed.rag_docs_count });
                } else if (parsed.type === 'done') {
                  if (parsed.reply) fullReply = parsed.reply;
                  streamSuccess = true;
                  break;
                }
              } catch {
                // ignore
              }
            }
            if (streamSuccess) {
              try { reader.cancel(); } catch {}
              break;
            }
          }

          if (fullReply.trim().length > 0) {
            streamSuccess = true;
            break;
          }
        }
      } catch (err) {
        console.warn(`[RAG Stream] Kết nối ${url} thất bại:`, err.message);
      }
    }

    // Fallback RAG Stream chạy song song FAQ + pre-query MongoDB nếu Agent gặp sự cố
    if (!streamSuccess || !fullReply.trim()) {
      console.log('[RAG Stream] ShoeAgent không phản hồi, xử lý fallback song song...');
      const [faqList, mongoProducts] = await Promise.all([
        retrieveFaqs(userMessage, 3),
        isProductSearchQuery(userMessage)
          ? preQueryProductsFromMongo(userMessage, foot_length, 3)
          : Promise.resolve([])
      ]);
      retrievedFaqs = faqList;

      let fallbackText = '';
      if (isProductSearchQuery(userMessage)) {
        if (mongoProducts.length > 0) {
          const itemsStr = mongoProducts
            .map(p => `${p.name} (${Number(p.price).toLocaleString('vi-VN')}đ)`)
            .join(', ');
          fallbackText = `Dạ hiện tại hệ thống gợi ý các mẫu đang còn hàng khớp yêu cầu: ${itemsStr}. Bạn muốn xem chi tiết size đôi nào để shop kiểm tra thêm ạ?`;
        } else {
          fallbackText = 'Dạ hiện tại trong kho NaSneaker chưa có mẫu giày còn hàng khớp đúng điều kiện bạn vừa hỏi hoặc dịch vụ tìm kiếm ngữ nghĩa đang tạm bận. Bạn thử nới nhẹ mức giá hoặc đổi size giúp shop nhé!';
        }
      } else {
        fallbackText = synthesizeLocalRagReply(userMessage, retrievedFaqs);
      }
      fullReply = fallbackText;
      sendEvent({ type: 'content', delta: fallbackText });
    }

    // Gửi sự kiện done và kết thúc HTTP stream ngay lập tức (không chặn bởi DB write)
    sendEvent({
      type: 'done',
      reply: fullReply,
      sessionId: finalSessionId,
      tools_called: toolsCalled
    });
    res.end();

    // Lưu lịch sử tin nhắn vào MongoDB Atlas bất đồng bộ sau khi đã đóng stream
    ChatMessage.create({
      sessionId: finalSessionId,
      customerName: finalCustomerName,
      customerEmail: finalCustomerEmail,
      userMessage,
      botReply: fullReply,
      retrievedFaqs: (retrievedFaqs || []).map((f, i) => ({
        id: f.id || `rag_${i + 1}`,
        category: f.category || 'rag',
        question: f.question || f.title || ''
      })),
      createdAt: new Date()
    })
      .then(() => {
        console.log(`[ChatMessage] Đã lưu tin nhắn stream session ${finalSessionId} vào MongoDB.`);
      })
      .catch((saveErr) => {
        console.error('[ChatMessage] Lỗi lưu lịch sử tin nhắn:', saveErr.message);
      });
  } catch (error) {
    console.error('[RAG Stream] Lỗi xử lý stream:', error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: error.message });
    } else {
      res.end();
    }
  }
};

/**
 * Controller chính xử lý POST /api/chat/consult
 * Lưu toàn bộ lịch sử trò chuyện vào MongoDB collection chat_messages
 */
const handleChatConsult = async (req, res) => {
  try {
    if (req.query?.stream === 'true' || req.body?.stream === true || req.headers.accept?.includes('text/event-stream')) {
      return handleChatStream(req, res);
    }
    const { message, history, sessionId, customerName, customerEmail } = req.body;
    const { foot_length, foot_width, footContext } = extractFootMeasurements(req.body || {});

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Vui lòng cung cấp nội dung câu hỏi (field message)'
      });
    }

    const userMessage = message.trim();
    const finalSessionId = (sessionId || '').trim() || `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const finalCustomerName = (customerName || '').trim() || 'Khách vãng lai';
    const finalCustomerEmail = (customerEmail || '').trim() || '';

    console.log(`[RAG Chat] [Session: ${finalSessionId}] Khách "${finalCustomerName}" hỏi: "${userMessage}"`);

    let reply = '';
    let source = 'faq_knowledge_base';
    let retrievedFaqs = [];
    let productMeta = null;

    // 1. Ưu tiên gọi ShoeAgent (RAG Qdrant FAQ + RAG Qdrant Sản phẩm + lọc MongoDB trước LLM)
    const agentResult = await callShoeAgentService(userMessage, foot_length, foot_width, history, footContext);

    if (agentResult && agentResult.reply) {
      reply = agentResult.reply;
      source = agentResult.source;
      productMeta = {
        intent: agentResult.intent,
        retrieval_status: agentResult.retrieval_status,
        filters_applied: agentResult.filters_applied,
        filtered_products: agentResult.filtered_products
      };
      retrievedFaqs = (agentResult.rag_docs || []).map((d, i) => ({
        id: `rag_${i + 1}`,
        category: d.category || 'rag_knowledge',
        question: d.title || ''
      }));
      console.log(`[RAG Chat] Đã xử lý thành công qua ShoeAgent (intent=${agentResult.intent}, status=${agentResult.retrieval_status})`);
    } else if (isProductSearchQuery(userMessage)) {
      reply = 'Dạ hiện tại dịch vụ truy xuất và kiểm tra tồn kho sản phẩm (ShoeAgent/Qdrant) chưa kết nối được nên shop chưa thể xác nhận mẫu giày, giá bán và size còn hàng lúc này. Bạn vui lòng thử lại sau ít phút nhé!';
      source = 'product_retrieval_unavailable';
    } else {
      // 2. Fallback FAQ thuần: Retrieval từ MongoDB Atlas collection 'faqs' nếu agent chưa bật
      retrievedFaqs = await retrieveFaqs(userMessage, 4);
      const geminiApiKey = process.env.GEMINI_API_KEY;

      if (geminiApiKey && geminiApiKey.trim().length > 10) {
        try {
          const systemPrompt = (
            `Bạn là Tư vấn viên bán hàng của shop giày NaSneaker (Tổ dân phố Hữu Nghi, phường Vân Hà, tỉnh Bắc Ninh - Hotline: 0368961237).\n` +
            `QUY TẮC BẮT BUỘC:\n` +
            `1. Phản hồi CHỈ DÀI TỪ 2 ĐẾN 3 CÂU NGẮN GỌN (tối đa 40-50 từ), tự nhiên như tin nhắn Messenger/Zalo của người thật.\n` +
            `2. Đi thẳng vào vấn đề tư vấn size giày hoặc giải pháp cho khách.\n` +
            `3. TUYỆT ĐỐI KHÔNG tự động chèn danh sách gạch đầu dòng cam kết, hotline, địa chỉ hay chính sách đổi trả vào cuối câu (chỉ nhắc khi khách trực tiếp hỏi đến).\n` +
            `4. Xưng hô thân thiện: 'Shop' hoặc 'NaSneaker' và 'bạn'.\n` +
            `5. Dựa vào tri thức FAQ sau để trả lời chính xác:\n` +
            retrievedFaqs.map((f, i) => `[${i + 1}] ${f.question} -> ${f.answer}`).join('\n')
          );

          let userPrompt = userMessage;
          if (Array.isArray(history) && history.length > 0) {
            const recentHistory = history.slice(-3).map(h => `${h.role === 'user' ? 'Khách' : 'Shop'}: ${h.content}`).join('\n');
            userPrompt = `Lịch sử chat gần nhất:\n${recentHistory}\n\nKhách: ${userMessage}`;
          }

          reply = await callGeminiApi(systemPrompt, userPrompt, geminiApiKey.trim());
          source = 'gemini_rag';
        } catch (geminiError) {
          console.warn('[RAG Chat] Lỗi Gemini API, chuyển sang Fallback Engine:', geminiError.message);
          reply = synthesizeLocalRagReply(userMessage, retrievedFaqs);
          source = 'faq_fallback_synthesis';
        }
      } else {
        reply = synthesizeLocalRagReply(userMessage, retrievedFaqs);
        source = 'faq_knowledge_base';
      }
    }

    // 3. LƯU LỊCH SỬ TIN NHẮN VÀO MONGODB ATLAS (collection chat_messages)
    try {
      await ChatMessage.create({
        sessionId: finalSessionId,
        customerName: finalCustomerName,
        customerEmail: finalCustomerEmail,
        userMessage,
        botReply: reply,
        retrievedFaqs: retrievedFaqs.map(f => ({
          id: f.id,
          category: f.category,
          question: f.question
        })),
        createdAt: new Date()
      });
      console.log(`[ChatMessage] Đã lưu tin nhắn session ${finalSessionId} vào MongoDB.`);
    } catch (saveErr) {
      console.error('[ChatMessage] Lỗi lưu lịch sử tin nhắn:', saveErr.message);
    }

    return res.json({
      success: true,
      reply,
      sessionId: finalSessionId,
      retrieved_faqs: retrievedFaqs.map(f => ({
        id: f.id,
        category: f.category,
        question: f.question
      })),
      ...(productMeta || {}),
      source
    });
  } catch (error) {
    console.error('[RAG Chat] Lỗi xử lý tư vấn:', error);
    return res.status(500).json({
      success: false,
      error: 'Lỗi máy chủ trong quá trình xử lý câu hỏi tư vấn',
      details: error.message
    });
  }
};

/**
 * Controller Admin: Lấy danh sách lịch sử hội thoại (GET /api/admin/chats)
 * Hỗ trợ lấy theo sessionId hoặc lấy danh sách các phiên chat gần nhất (Group by sessionId)
 */
const getAdminChats = async (req, res) => {
  try {
    const { sessionId, page = 1, limit = 50, search = '' } = req.query;

    // 1. Nếu truyền sessionId -> trả về chi tiết toàn bộ tin nhắn 2 chiều của phiên đó
    if (sessionId) {
      const messages = await ChatMessage.find({ sessionId })
        .sort({ createdAt: 1 })
        .lean();

      return res.json({
        success: true,
        sessionId,
        total: messages.length,
        messages
      });
    }

    // 2. Nếu không truyền sessionId -> Nhóm theo sessionId để hiển thị danh sách hội thoại
    const matchFilter = {};
    if (search.trim()) {
      const rgx = new RegExp(search.trim(), 'i');
      matchFilter.$or = [
        { customerName: rgx },
        { customerEmail: rgx },
        { userMessage: rgx },
        { sessionId: rgx }
      ];
    }

    const conversations = await ChatMessage.aggregate([
      { $match: matchFilter },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$sessionId',
          customerName: { $first: '$customerName' },
          customerEmail: { $first: '$customerEmail' },
          lastUserMessage: { $first: '$userMessage' },
          lastBotReply: { $first: '$botReply' },
          lastTime: { $first: '$createdAt' },
          firstTime: { $last: '$createdAt' },
          messageCount: { $sum: 1 }
        }
      },
      { $sort: { lastTime: -1 } },
      { $skip: (Number(page) - 1) * Number(limit) },
      { $limit: Number(limit) }
    ]);

    const totalConversations = await ChatMessage.distinct('sessionId', matchFilter);

    return res.json({
      success: true,
      total: totalConversations.length,
      page: Number(page),
      limit: Number(limit),
      conversations: conversations.map(c => ({
        sessionId: c._id,
        customerName: c.customerName,
        customerEmail: c.customerEmail,
        lastUserMessage: c.lastUserMessage,
        lastBotReply: c.lastBotReply,
        lastTime: c.lastTime,
        firstTime: c.firstTime,
        messageCount: c.messageCount
      }))
    });
  } catch (err) {
    console.error('[Admin Chats] Lỗi lấy danh sách chat:', err);
    return res.status(500).json({
      success: false,
      error: 'Lỗi máy chủ khi lấy lịch sử tin nhắn',
      details: err.message
    });
  }
};

/**
 * Controller Admin: Xóa 1 phiên chat (DELETE /api/admin/chats/:sessionId)
 */
const deleteAdminChatSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    if (!sessionId) {
      return res.status(400).json({ error: 'Thiếu sessionId cần xóa' });
    }

    const result = await ChatMessage.deleteMany({ sessionId });
    res.json({
      success: true,
      message: `Đã xóa thành công ${result.deletedCount} tin nhắn của phiên ${sessionId}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi xóa phiên chat', details: err.message });
  }
};

/**
 * Controller Admin: Xóa 1 tin nhắn đơn lẻ theo ID (DELETE /api/admin/chats/message/:messageId)
 */
const deleteAdminChatMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    if (!messageId) {
      return res.status(400).json({ error: 'Thiếu messageId cần xóa' });
    }

    const result = await ChatMessage.findByIdAndDelete(messageId);
    if (!result) {
      return res.status(404).json({ error: 'Không tìm thấy tin nhắn cần xóa' });
    }
    res.json({
      success: true,
      message: 'Đã xóa tin nhắn thành công'
    });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi xóa tin nhắn', details: err.message });
  }
};

/**
 * Controller Admin: Xóa toàn bộ lịch sử tin nhắn tư vấn (DELETE /api/admin/chats)
 */
const deleteAllAdminChats = async (req, res) => {
  try {
    const result = await ChatMessage.deleteMany({});
    res.json({
      success: true,
      message: `Đã xóa toàn bộ ${result.deletedCount} tin nhắn`
    });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi xóa toàn bộ tin nhắn', details: err.message });
  }
};

module.exports = {
  retrieveFaqs,
  handleChatConsult,
  handleChatStream,
  getAdminChats,
  deleteAdminChatSession,
  deleteAdminChatMessage,
  deleteAllAdminChats
};
