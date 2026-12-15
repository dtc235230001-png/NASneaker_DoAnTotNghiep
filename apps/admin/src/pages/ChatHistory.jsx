import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Search, 
  RefreshCw, 
  Clock, 
  User, 
  ChevronRight, 
  Bot, 
  CheckCircle,
  Inbox,
  Sparkles,
  ArrowRight,
  Trash2,
  Loader2
} from 'lucide-react';
import { 
  getAdminChatsApi, 
  getAdminChatSessionApi, 
  deleteAdminChatSessionApi, 
  deleteAdminChatMessageApi 
} from '../services/api';

export default function ChatHistory() {
  const [conversations, setConversations] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [selectedSessionMessages, setSelectedSessionMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingSessionId, setDeletingSessionId] = useState(null);
  const [deletingMessageId, setDeletingMessageId] = useState(null);

  const fetchConversations = async () => {
    setLoadingList(true);
    try {
      const res = await getAdminChatsApi({ search: searchQuery });
      if (res?.success && Array.isArray(res.conversations)) {
        setConversations(res.conversations);
        // Tự động chọn hội thoại đầu tiên nếu chưa chọn hoặc phiên đã chọn không còn tồn tại
        if (res.conversations.length > 0) {
          if (!selectedSessionId || !res.conversations.some(c => c.sessionId === selectedSessionId)) {
            setSelectedSessionId(res.conversations[0].sessionId);
          }
        } else {
          setSelectedSessionId(null);
          setSelectedSessionMessages([]);
        }
      }
    } catch (err) {
      console.error('Lỗi lấy danh sách chat:', err);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchSessionMessages = async (sessionId) => {
    if (!sessionId) {
      setSelectedSessionMessages([]);
      return;
    }
    setLoadingMessages(true);
    try {
      const res = await getAdminChatSessionApi(sessionId);
      if (res?.success && Array.isArray(res.messages)) {
        setSelectedSessionMessages(res.messages);
      } else {
        setSelectedSessionMessages([]);
      }
    } catch (err) {
      console.error('Lỗi nạp tin nhắn phiên:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [searchQuery]);

  useEffect(() => {
    if (selectedSessionId) {
      fetchSessionMessages(selectedSessionId);
    }
  }, [selectedSessionId]);

  // Xóa toàn bộ 1 cuộc hội thoại (phiên chat)
  const handleDeleteSession = async (sessionId, e) => {
    if (e) e.stopPropagation();
    if (!sessionId) return;

    const targetConv = conversations.find(c => c.sessionId === sessionId);
    const targetName = targetConv?.customerName || 'Khách vãng lai';

    if (!window.confirm(`Bạn có chắc chắn muốn xóa toàn bộ cuộc hội thoại của "${targetName}" (Phiên: ${sessionId})? Hành động này không thể hoàn tác.`)) {
      return;
    }

    setDeletingSessionId(sessionId);
    try {
      const res = await deleteAdminChatSessionApi(sessionId);
      if (res?.success) {
        setConversations(prev => {
          const next = prev.filter(c => c.sessionId !== sessionId);
          if (selectedSessionId === sessionId) {
            if (next.length > 0) {
              setSelectedSessionId(next[0].sessionId);
            } else {
              setSelectedSessionId(null);
              setSelectedSessionMessages([]);
            }
          }
          return next;
        });
      } else {
        alert(res?.error || 'Không thể xóa cuộc hội thoại. Vui lòng thử lại.');
      }
    } catch (err) {
      console.error('Lỗi khi xóa hội thoại:', err);
      alert('Đã xảy ra lỗi khi xóa hội thoại.');
    } finally {
      setDeletingSessionId(null);
    }
  };

  // Xóa 1 tin nhắn đơn lẻ
  const handleDeleteSingleMessage = async (messageId, e) => {
    if (e) e.stopPropagation();
    if (!messageId) return;

    if (!window.confirm('Bạn có chắc chắn muốn xóa tin nhắn này?')) {
      return;
    }

    setDeletingMessageId(messageId);
    try {
      const res = await deleteAdminChatMessageApi(messageId);
      if (res?.success) {
        setSelectedSessionMessages(prev => {
          const remaining = prev.filter(m => m._id !== messageId);
          // Nếu phiên này không còn tin nhắn nào sau khi xóa -> Xóa luôn phiên khỏi danh sách
          if (remaining.length === 0 && selectedSessionId) {
            setConversations(convPrev => {
              const nextConv = convPrev.filter(c => c.sessionId !== selectedSessionId);
              if (nextConv.length > 0) {
                setSelectedSessionId(nextConv[0].sessionId);
              } else {
                setSelectedSessionId(null);
              }
              return nextConv;
            });
          } else {
            // Giảm số lượng tin nhắn hiển thị ở danh sách bên trái
            setConversations(convPrev => convPrev.map(c => {
              if (c.sessionId === selectedSessionId) {
                return { ...c, messageCount: Math.max(0, (c.messageCount || 1) - 1) };
              }
              return c;
            }));
          }
          return remaining;
        });
      } else {
        alert(res?.error || 'Không thể xóa tin nhắn.');
      }
    } catch (err) {
      console.error('Lỗi khi xóa tin nhắn:', err);
      alert('Đã xảy ra lỗi khi xóa tin nhắn.');
    } finally {
      setDeletingMessageId(null);
    }
  };

  const activeConversation = conversations.find(c => c.sessionId === selectedSessionId);

  const formatTime = (isoString) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit'
    });
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner & Thống kê nhanh */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-600" />
            <span>Hội Thoại Tư Vấn Khách Hàng (Chatbot RAG)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Theo dõi trực tiếp các thắc mắc về size giày, phom chân và chính sách của khách hàng trên website
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">Tổng phiên chat</div>
            <div className="text-xl font-extrabold text-slate-900">{conversations.length} cuộc hội thoại</div>
          </div>
          <button
            type="button"
            onClick={fetchConversations}
            disabled={loadingList}
            className="p-2.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className={`w-4 h-4 ${loadingList ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Container: 2 Cột Master-Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[620px]">
        {/* CỘT TRÁI (5 cols): Danh sách các cuộc hội thoại */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col overflow-hidden">
          {/* Thanh tìm kiếm */}
          <div className="p-3.5 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên khách, session hoặc tin nhắn..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Danh sách scrollable */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[620px]">
            {loadingList && conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Đang tải danh sách hội thoại...
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-10 text-center text-slate-400 space-y-2">
                <Inbox className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs">Chưa có phiên chat nào được ghi nhận.</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.sessionId === selectedSessionId;
                const isDeleting = deletingSessionId === conv.sessionId;
                return (
                  <div
                    key={conv.sessionId}
                    onClick={() => setSelectedSessionId(conv.sessionId)}
                    className={`group relative w-full text-left p-3.5 transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100/90 border-l-4 border-slate-900'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Avatar Initials */}
                    <div className="w-9 h-9 rounded-full bg-slate-800 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {conv.customerName && conv.customerName !== 'Khách vãng lai'
                        ? conv.customerName.charAt(0).toUpperCase()
                        : 'K'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-xs text-slate-900 truncate">
                          {conv.customerName || 'Khách vãng lai'}
                        </span>
                        
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-slate-400">
                            {formatTime(conv.lastTime)}
                          </span>
                          
                          {/* Nút xóa cuộc hội thoại ở danh sách bên trái */}
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSession(conv.sessionId, e)}
                            disabled={isDeleting}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-all cursor-pointer"
                            title="Xóa cuộc hội thoại này"
                          >
                            {isDeleting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-red-500" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-1 mb-1">
                        <strong className="text-slate-700">Khách:</strong> {conv.lastUserMessage}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono text-[10px] truncate max-w-[150px]">
                          {conv.sessionId}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 font-semibold text-[10px]">
                          {conv.messageCount} tin
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CỘT PHẢI (7 cols): Chi tiết cuộc trò chuyện 2 chiều */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col overflow-hidden">
          {activeConversation ? (
            <>
              {/* Header chi tiết phiên chat */}
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {activeConversation.customerName && activeConversation.customerName !== 'Khách vãng lai'
                      ? activeConversation.customerName.charAt(0).toUpperCase()
                      : 'K'}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-slate-900 truncate">
                      {activeConversation.customerName || 'Khách vãng lai'}
                    </h3>
                    <p className="text-[11px] text-slate-500 flex items-center gap-2 truncate">
                      <span>Mã phiên: <strong className="font-mono text-slate-700">{activeConversation.sessionId}</strong></span>
                      {activeConversation.customerEmail && (
                        <span>• Email: {activeConversation.customerEmail}</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden sm:inline-block text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-medium">
                    Hội thoại 2 chiều
                  </span>

                  {/* Nút xóa toàn bộ hội thoại hiện tại */}
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(activeConversation.sessionId, e)}
                    disabled={deletingSessionId === activeConversation.sessionId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300 text-xs font-semibold transition-colors cursor-pointer shadow-2xs active:scale-95"
                    title="Xóa cuộc hội thoại này"
                  >
                    {deletingSessionId === activeConversation.sessionId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>Xóa hội thoại</span>
                  </button>
                </div>
              </div>

              {/* Vùng tin nhắn bong bóng chat 2 chiều */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/30 max-h-[520px]">
                {loadingMessages ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Đang nạp lịch sử tin nhắn...
                  </div>
                ) : selectedSessionMessages.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Chưa có tin nhắn nào trong phiên này.
                  </div>
                ) : (
                  selectedSessionMessages.map((msg, index) => {
                    const isDeletingMsg = deletingMessageId === msg._id;
                    return (
                      <div key={msg._id || index} className="space-y-3 group/msg relative">
                        {/* Thanh tác vụ nhỏ xuất hiện khi hover: Cho phép xóa tin nhắn này */}
                        {msg._id && (
                          <div className="flex justify-end pr-1 -mb-1">
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSingleMessage(msg._id, e)}
                              disabled={isDeletingMsg}
                              className="opacity-0 group-hover/msg:opacity-100 transition-opacity inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-red-600 bg-white hover:bg-red-50 px-2 py-0.5 rounded border border-slate-200 hover:border-red-200 cursor-pointer shadow-2xs"
                              title="Xóa tin nhắn này"
                            >
                              {isDeletingMsg ? (
                                <Loader2 className="w-3 h-3 animate-spin text-red-500" />
                              ) : (
                                <Trash2 className="w-3 h-3 text-red-500" />
                              )}
                              <span>Xóa tin nhắn này</span>
                            </button>
                          </div>
                        )}

                        {/* Tin nhắn từ Khách hàng */}
                        <div className="flex flex-col items-start space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                            <User className="w-3 h-3 text-slate-500" />
                            <span>{msg.customerName || 'Khách'}</span>
                            <span>•</span>
                            <span>{formatTime(msg.createdAt)}</span>
                          </div>
                          <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tl-xs bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm leading-relaxed shadow-2xs">
                            {msg.userMessage}
                          </div>
                        </div>

                        {/* Phản hồi từ Tư vấn viên NaSneaker */}
                        <div className="flex flex-col items-end space-y-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 px-1">
                            <span>{formatTime(msg.createdAt)}</span>
                            <span>•</span>
                            <span className="font-semibold text-slate-700">Tư vấn viên NaSneaker</span>
                            <Bot className="w-3 h-3 text-emerald-600" />
                          </div>
                          <div className="max-w-[85%] px-4 py-2.5 rounded-2xl rounded-tr-xs bg-slate-900 text-white text-xs sm:text-sm leading-relaxed shadow-2xs">
                            {msg.botReply}
                          </div>

                          {/* Tag câu hỏi FAQ đã đối chiếu (nếu có) */}
                          {Array.isArray(msg.retrievedFaqs) && msg.retrievedFaqs.length > 0 && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 px-1 pt-0.5">
                              <Sparkles className="w-3 h-3 text-emerald-500" />
                              <span>Đối chiếu FAQ: {msg.retrievedFaqs.map(f => f.id).join(', ')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400 space-y-3">
              <MessageSquare className="w-12 h-12 text-slate-300" />
              <div className="font-semibold text-slate-700 text-sm">Chưa chọn cuộc hội thoại nào</div>
              <p className="text-xs max-w-sm text-slate-400">
                Hãy nhấp vào một phiên chat từ danh sách bên trái để xem đầy đủ nội dung trao đổi giữa khách và tư vấn viên.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
