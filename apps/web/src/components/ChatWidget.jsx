import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles, Footprints, CheckCircle2, RotateCcw } from 'lucide-react';
import { streamChatConsultApi, sendChatConsultApi } from '../services/api';

function positiveNumber(value) {
  const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(number) && number > 0 ? number : null;
}

function getQuickPrompts(measuredSize, attachFootData) {
  let measurement;
  try {
    measurement = JSON.parse(localStorage.getItem('nas_foot_measure'));
  } catch {
    measurement = null;
  }

  const size = positiveNumber(measuredSize) ?? positiveNumber(measurement?.recommended_size);
  const rawShape = measurement?.foot_shape;
  const footShape = typeof rawShape === 'string' ? rawShape.replace(/\s*\([^)]*\)/g, '').trim() : '';
  const widthCm = positiveNumber(measurement?.foot_width_cm) ?? positiveNumber(measurement?.width_cm);
  const footParams = {
    foot_length: attachFootData
      ? positiveNumber(measurement?.foot_length_cm) ?? positiveNumber(measurement?.length_cm)
      : null,
    foot_width: attachFootData
      ? positiveNumber(measurement?.foot_width_mm) ?? (widthCm === null ? null : widthCm * 10)
      : null
  };

  return {
    footParams,
    prompts: [
      {
        id: 'fit',
        label: footShape ? `👟 Dáng ${footShape} hợp giày nào?` : '👟 Tư vấn giày theo dáng chân',
        query: footShape
          ? `Dáng chân ${footShape} hợp với hãng hoặc mẫu giày nào?`
          : 'Shop có thể tư vấn cách chọn hãng hoặc mẫu giày theo dáng chân không?'
      },
      {
        id: 'stock',
        label: size ? `📦 Size EU ${size}: tồn kho & ưu đãi?` : '📦 Mẫu còn hàng & ưu đãi?',
        query: size
          ? `Shop còn những mẫu giày nào size EU ${size} và có mẫu nào đang được giảm giá hoặc có ưu đãi không?`
          : 'Shop có những mẫu giày nào còn hàng và đang có ưu đãi hoặc giảm giá không?'
      },
      {
        id: 'cod',
        label: '🛡️ Xỏ thử khi nhận COD?',
        query: 'Nhận hàng có được xỏ thử trước khi trả tiền COD không?'
      }
    ]
  };
}

export default function ChatWidget({ measuredSize, onOpenScanner }) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  // Lưu thông tin số đo chân từ tính năng Scan AI
  const [footData, setFootData] = useState(null);
  const [attachFootData, setAttachFootData] = useState(true);
  const quickPrompts = isOpen ? getQuickPrompts(measuredSize, attachFootData) : null;

  // Đọc dữ liệu đo chân từ localStorage hoặc prop
  useEffect(() => {
    try {
      const raw = localStorage.getItem('nas_foot_measure');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.foot_length_cm || parsed.length_cm)) {
          setFootData({
            length_cm: parsed.foot_length_cm || parsed.length_cm,
            width_mm: parsed.foot_width_mm || (parsed.foot_width_cm ? parsed.foot_width_cm * 10 : (parsed.width_cm ? parsed.width_cm * 10 : 100)),
            size: parsed.recommended_size || measuredSize
          });
        }
      } else if (measuredSize) {
        setFootData({
          length_cm: null,
          width_mm: null,
          size: measuredSize
        });
      }
    } catch {
      // ignore
    }
  }, [measuredSize, isOpen]);

  // Lấy hoặc sinh mã phiên sessionId lưu vào localStorage
  const getSessionId = () => {
    if (typeof window === 'undefined') return 'sess_default';
    let sid = localStorage.getItem('nas_chat_session_id');
    if (!sid) {
      sid = `nas_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem('nas_chat_session_id', sid);
    }
    return sid;
  };

  // Lấy thông tin khách hàng nếu đã đăng nhập
  const getCustomerInfo = () => {
    if (typeof window === 'undefined') return { name: 'Khách vãng lai', email: '' };
    try {
      const saved = localStorage.getItem('user') || localStorage.getItem('nas_user') || localStorage.getItem('nas_admin_user');
      if (saved) {
        const u = JSON.parse(saved);
        return {
          name: u.name || u.displayName || 'Khách vãng lai',
          email: u.email || ''
        };
      }
    } catch {
      // ignore
    }
    return { name: 'Khách vãng lai', email: '' };
  };

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Dạ NaSneaker xin chào bạn! Mình là chuyên viên tư vấn giày & CSKH của shop.\nBạn cần tư vấn size theo phom chân bè/thon, kiểm tra tồn kho thời gian thực hay tìm hiểu chính sách đồng kiểm xỏ thử khi nhận hàng COD cứ nhắn shop nhé!',
      time: 'Vừa xong'
    }
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages, loading]);

  const handleSendMessage = async (textToSend, customFootParams = null) => {
    const query = (textToSend || inputText).trim();
    if (!query || loading) return;

    setInputText('');

    const userMsg = {
      role: 'user',
      content: query,
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    const assistantPlaceholder = {
      role: 'assistant',
      content: '',
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      isStreaming: true
    };

    const newMessages = [...messages, userMsg, assistantPlaceholder];
    setMessages(newMessages);
    setLoading(true);

    try {
      const historyPayload = messages.slice(-4).map(m => ({
        role: m.role,
        content: m.content
      }));

      const customer = getCustomerInfo();

      // Xác định thông số bàn chân gửi kèm (nếu bật attachFootData)
      let sendFootLength = null;
      let sendFootWidth = null;

      if (customFootParams) {
        sendFootLength = customFootParams.foot_length;
        sendFootWidth = customFootParams.foot_width;
      } else if (attachFootData && footData) {
        sendFootLength = footData.length_cm;
        sendFootWidth = footData.width_mm;
      }

      await streamChatConsultApi(
        {
          message: query,
          foot_length: sendFootLength,
          foot_width: sendFootWidth,
          history: historyPayload,
          sessionId: getSessionId(),
          customerName: customer.name,
          customerEmail: customer.email
        },
        // Callback từng chunk ký tự đổ về theo SSE
        (delta) => {
          setMessages(prev => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                content: (last.content || '') + delta,
                isStreaming: true
              };
            }
            return copy;
          });
        },
        // Callback khi hoàn tất sinh text
        (meta) => {
          setMessages(prev => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                content: meta?.reply || last.content || 'Dạ NaSneaker sẵn sàng hỗ trợ bạn ạ!',
                isStreaming: false,
                tools_called: meta?.tools_called
              };
            }
            return copy;
          });
          setLoading(false);
        },
        // Callback khi có lỗi kết nối
        (err) => {
          console.warn('[ChatWidget] Lỗi stream tư vấn:', err);
          setMessages(prev => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = {
                ...last,
                content: last.content || 'Dạ kết nối mạng đang gián đoạn một chút. Bạn có thể gọi hoặc nhắn Zalo 0368961237 để shop hỗ trợ ngay nhé!',
                isStreaming: false
              };
            }
            return copy;
          });
          setLoading(false);
        }
      );
    } catch {
      setMessages(prev => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.role === 'assistant') {
          copy[copy.length - 1] = {
            ...last,
            content: last.content || 'Dạ kết nối mạng đang gián đoạn một chút. Bạn có thể gọi hoặc nhắn Zalo 0368961237 để shop hỗ trợ ngay nhé!',
            isStreaming: false
          };
        }
        return copy;
      });
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Render text có hỗ trợ markdown đơn giản
  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split('\n');

    return lines.map((line, lIdx) => {
      // Header ###
      if (line.startsWith('### ')) {
        return (
          <h4 key={lIdx} className="font-bold text-slate-900 text-xs sm:text-sm mt-2 mb-1">
            {line.replace('### ', '')}
          </h4>
        );
      }

      // Gạch đầu dòng
      const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ');
      const cleanLine = isBullet ? line.trim().slice(2) : line;

      // Xử lý **bold**
      const parts = cleanLine.split(/(\*\*.*?\*\*)/g);
      const parsedLine = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-bold text-slate-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return part;
      });

      if (isBullet) {
        return (
          <div key={lIdx} className="flex items-start gap-1.5 my-0.5 ml-1">
            <span className="text-slate-400 select-none">•</span>
            <span className="flex-1">{parsedLine}</span>
          </div>
        );
      }

      return (
        <span key={lIdx} className="block min-h-[1.15em] my-0.5">
          {parsedLine}
        </span>
      );
    });
  };

  return (
    <>
      {/* CỬA SỔ CHAT POPUP (fixed bottom-[88px] right-4 sm:right-6 z-[9999]) */}
      {isOpen && (
        <div
          className="fixed bottom-[84px] right-4 sm:right-6 z-[9999] w-[calc(100vw-32px)] sm:w-[410px] max-h-[82vh] h-[580px] bg-white rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
          role="dialog"
          aria-label="Cửa sổ tư vấn NaSneaker"
        >
          {/* HEADER CHAT */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-black text-sm shadow-sm">
                  NA
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-slate-900 rounded-full"></span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm tracking-tight text-white">Tư vấn viên NaSneaker</h3>
                </div>
                <p className="text-[11px] text-slate-300 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Đang hoạt động • Phản hồi ngay
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
              title="Thu nhỏ khung chat"
              aria-label="Đóng cửa sổ chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* DẢI LIÊN KẾT SỐ ĐO BÀN CHÂN TỰ ĐỘNG NẾU ĐÃ ĐO AI */}
          {footData ? (
            <div className="px-3.5 py-2 bg-amber-50/90 border-b border-amber-200/60 flex items-center justify-between text-xs text-amber-900">
              <div className="flex items-center gap-2 overflow-hidden">
                <Footprints className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="truncate">
                  Đã kết nối số đo: <strong>{footData.length_cm ? `${footData.length_cm}cm` : `EU ${footData.size}`}</strong>
                  {footData.width_mm && ` • Bề ngang ${Math.round(Number(footData.width_mm) * 10) / 10}mm`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAttachFootData(!attachFootData)}
                className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                  attachFootData
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-200 text-slate-600'
                }`}
                title={attachFootData ? 'Đang gửi kèm khi hỏi' : 'Tạm tắt gửi kèm số đo'}
              >
                {attachFootData ? 'Đang bật' : 'Tắt'}
              </button>
            </div>
          ) : onOpenScanner && (
            <div className="px-3.5 py-2 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-200/60 flex items-center justify-between text-xs text-orange-950">
              <div className="flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                <span className="truncate font-medium">Chưa có số đo? Đo AI để chọn size chuẩn:</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenScanner();
                }}
                className="shrink-0 ml-2 px-2.5 py-1 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 text-white font-bold text-[10px] shadow-xs cursor-pointer active:scale-95 transition-all"
              >
                Đo ngay
              </button>
            </div>
          )}

          {/* DANH SÁCH TIN NHẮN */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/50 text-slate-800">
            {messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const isStreamingThis = !isUser && msg.isStreaming;

              return (
                <div
                  key={index}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[88%] px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-2xl rounded-br-xs shadow-xs'
                        : 'bg-white text-slate-800 rounded-2xl rounded-bl-xs border border-slate-200/70 shadow-xs'
                    }`}
                  >
                    {!isUser && !msg.content && isStreamingThis ? (
                      <div className="flex items-center gap-2 py-0.5 text-slate-500 text-xs">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                        <span>NaSneaker đang tư vấn...</span>
                        <span className="flex gap-1 ml-0.5">
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                          <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                        </span>
                      </div>
                    ) : (
                      <>
                        {renderFormattedText(msg.content)}
                        {isStreamingThis && (
                          <span className="inline-block w-1.5 h-3.5 ml-1 bg-amber-500 animate-pulse rounded-full align-middle" />
                        )}
                      </>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 px-1">
                    {msg.time}
                  </span>
                </div>
              );
            })}

            <div ref={messagesEndRef} />
          </div>

          {/* Gợi ý câu hỏi nhanh */}
          <div className="px-3 py-2 bg-slate-50 border-t border-slate-200/70 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.prompts.map((prompt) => (
              <button
                key={prompt.id}
                type="button"
                disabled={loading}
                onClick={() => handleSendMessage(prompt.query, quickPrompts.footParams)}
                className="whitespace-nowrap px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-slate-100 active:bg-slate-200 text-slate-700 rounded-full border border-slate-200 shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              >
                {prompt.label}
              </button>
            ))}
          </div>

          {/* Ô NHẬP TIN NHẮN */}
          <div className="p-3 bg-white border-t border-slate-200/80 flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder="Hỏi size, tồn kho hoặc chính sách shop..."
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm bg-slate-100 hover:bg-slate-100/90 focus:bg-white border border-transparent focus:border-slate-300 rounded-xl focus:outline-none transition-all placeholder:text-slate-400 disabled:opacity-60"
            />
            <button
              type="button"
              disabled={!inputText.trim() || loading}
              onClick={() => handleSendMessage()}
              className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs active:scale-95"
              title="Gửi tin nhắn"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* NÚT CHAT NỔI (FLOATING ACTION BUTTON) TẠI bottom: 24px, right: 24px, z-index: 9999 */}
      <div className="fixed bottom-[24px] right-[24px] z-[9999] flex items-center gap-2 select-none">
        
        {/* Nhãn gợi ý nổi bật kèm hiệu ứng rung nhẹ (pulse/bounce) khi đóng */}
        {!isOpen && (
          <div
            onClick={() => setIsOpen(true)}
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-sm text-slate-800 text-xs font-bold border border-slate-200/90 shadow-xl cursor-pointer hover:bg-white transition-all hover:scale-105 active:scale-95"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>Tư vấn chọn size & Kiểm tra hàng</span>
          </div>
        )}

        {/* Nút bấm tròn nổi chính */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="relative group flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-tr from-slate-900 via-slate-800 to-slate-900 hover:from-slate-800 hover:to-slate-900 active:scale-95 text-white shadow-2xl border-2 border-white/20 transition-all duration-300 cursor-pointer"
          aria-label="Mở cửa sổ tư vấn NaSneaker"
          title="Tư vấn chọn size & Kiểm tra hàng"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-white transition-transform duration-200 rotate-90" />
          ) : (
            <div className="relative flex items-center justify-center">
              <MessageSquare className="w-7 h-7 text-white group-hover:scale-110 transition-transform animate-pulse" />
              {/* Hiệu ứng rung nhẹ phát sáng xanh */}
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full animate-ping"></span>
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full"></span>
            </div>
          )}
        </button>
      </div>
    </>
  );
}
