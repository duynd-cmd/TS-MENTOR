import React, { useState, useEffect, useRef } from 'react';
import { useMemory } from '../contexts/MemoryContext';
import { Search, UserPlus, Users, Share2, Check, X, Mail, Crown, Book, FileText, Brain, MessageCircle, Send } from 'lucide-react';
import { UserProfile, ViewState } from '../types';
import ReactMarkdown from 'react-markdown';

export const Connect: React.FC = () => {
  const { memory, searchUsers, sendFriendRequest, acceptFriendRequest, rejectFriendRequest, refreshSocialData, setView, setActivePlan, addNote, addChatSession, sendDirectMessage, currentUserEmail } = useMemory();
  const [activeTab, setActiveTab] = useState<'find' | 'requests' | 'friends' | 'shared' | 'messages'>('find');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserProfile[]>([]);
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());
  
  // Chat State
  const [selectedFriendEmail, setSelectedFriendEmail] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Poll for updates every 3 seconds to simulate real-time chat
  useEffect(() => {
    const interval = setInterval(() => {
      refreshSocialData();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (activeTab === 'messages' && selectedFriendEmail) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [memory.directMessages, activeTab, selectedFriendEmail]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const results = searchUsers(searchQuery);
    setSearchResults(results);
  };

  const handleSendRequest = (email: string) => {
    const success = sendFriendRequest(email);
    if (success) {
      setSentRequests(prev => new Set(prev).add(email));
      alert('Đã gửi lời mời kết bạn!');
    } else {
      alert('Không thể gửi lời mời (Đã kết bạn hoặc đã gửi trước đó).');
    }
  };

  const handleStartChat = (email: string) => {
    setActiveTab('messages');
    setSelectedFriendEmail(email);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriendEmail || !messageInput.trim()) return;
    
    sendDirectMessage(selectedFriendEmail, messageInput);
    setMessageInput('');
  };

  const importSharedItem = (item: any) => {
    if (item.type === 'plan') {
      if (confirm('Bạn có muốn áp dụng lộ trình học này không? Lộ trình hiện tại sẽ bị thay thế.')) {
        // Create new ID to avoid conflict
        const newPlan = { ...item.content, id: Date.now().toString() };
        setActivePlan(newPlan);
        setView(ViewState.PLANNER);
      }
    } else if (item.type === 'note') {
      if (confirm('Bạn có muốn lưu ghi chú này vào sổ tay của mình không?')) {
        const newNote = { ...item.content, id: Date.now().toString(), title: `(Shared) ${item.content.title}` };
        addNote(newNote);
        setView(ViewState.NOTES);
      }
    } else if (item.type === 'scriba') {
       if (confirm('Bạn có muốn mở phiên thảo luận này trong Scriba không?')) {
         const newSession = { ...item.content, id: Date.now().toString(), title: `(Shared) ${item.content.title}` };
         addChatSession(newSession);
         setView(ViewState.SCRIBA);
       }
    }
  };

  const renderIcon = (type: string) => {
    switch (type) {
      case 'plan': return <Book className="text-blue-500" />;
      case 'note': return <FileText className="text-orange-500" />;
      case 'scriba': return <Brain className="text-purple-500" />;
      default: return <Share2 />;
    }
  };

  // Filter messages for current conversation
  const currentConversation = memory.directMessages?.filter(m => 
    (m.fromEmail === currentUserEmail && m.toEmail === selectedFriendEmail) ||
    (m.fromEmail === selectedFriendEmail && m.toEmail === currentUserEmail)
  ).sort((a, b) => a.timestamp - b.timestamp) || [];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in h-[calc(100vh-8rem)] flex flex-col">
      <div>
        <h2 className="font-serif text-3xl font-bold text-slate-900 mb-2">Cộng đồng học tập</h2>
        <p className="text-slate-500">Kết nối, chia sẻ và cùng nhau tiến bộ.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-cream-100 rounded-2xl w-fit flex-shrink-0">
        {[
          { id: 'find', label: 'Tìm bạn', icon: Search },
          { id: 'requests', label: `Lời mời (${memory.friendRequests?.length || 0})`, icon: Mail },
          { id: 'friends', label: `Bạn bè (${memory.friends?.length || 0})`, icon: Users },
          { id: 'shared', label: 'Được chia sẻ', icon: Share2 },
          { id: 'messages', label: 'Tin nhắn', icon: MessageCircle },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-white text-slate-900 shadow-sm' 
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* FIND USERS */}
        {activeTab === 'find' && (
          <div className="space-y-6 p-1">
            <form onSubmit={handleSearch} className="relative max-w-lg">
              <input 
                type="text" 
                placeholder="Nhập tên hoặc email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-4 rounded-2xl border border-cream-300 bg-white shadow-sm focus:ring-2 focus:ring-slate-800 focus:outline-none"
              />
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-6 h-6" />
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {searchResults.map(user => (
                <div key={user.email} className="bg-white p-6 rounded-2xl border border-cream-200 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-800 text-cream-50 rounded-full flex items-center justify-center font-bold text-lg">
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{user.name}</h4>
                      <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                        <span className="bg-cream-100 px-2 py-0.5 rounded">{user.grade}</span>
                        <span className="flex items-center gap-1 text-yellow-600"><Crown size={12} /> LV.{user.level}</span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleSendRequest(user.email)}
                    disabled={sentRequests.has(user.email) || memory.friends?.includes(user.email)}
                    className="p-2 bg-sage-100 text-sage-700 rounded-xl hover:bg-sage-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sentRequests.has(user.email) ? <Check size={20} /> : <UserPlus size={20} />}
                  </button>
                </div>
              ))}
              {searchResults.length === 0 && searchQuery && (
                <p className="text-slate-500 col-span-full text-center py-10">Không tìm thấy kết quả phù hợp.</p>
              )}
            </div>
          </div>
        )}

        {/* FRIEND REQUESTS */}
        {activeTab === 'requests' && (
          <div className="space-y-4 p-1">
            {memory.friendRequests?.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                <Mail className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>Không có lời mời kết bạn nào.</p>
              </div>
            )}
            {memory.friendRequests?.map(req => (
              <div key={req.id} className="bg-white p-6 rounded-2xl border border-cream-200 flex items-center justify-between shadow-sm">
                 <div>
                   <p className="text-sm text-slate-500 mb-1">Lời mời từ</p>
                   <h4 className="font-bold text-lg text-slate-900">{req.fromName}</h4>
                   <p className="text-xs text-slate-400">{req.fromEmail}</p>
                 </div>
                 <div className="flex gap-3">
                   <button 
                     onClick={() => acceptFriendRequest(req.id)}
                     className="px-4 py-2 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-colors"
                   >
                     Chấp nhận
                   </button>
                   <button 
                     onClick={() => rejectFriendRequest(req.id)}
                     className="px-4 py-2 bg-cream-100 text-slate-600 rounded-xl font-bold hover:bg-cream-200 transition-colors"
                   >
                     Từ chối
                   </button>
                 </div>
              </div>
            ))}
          </div>
        )}

        {/* FRIENDS LIST */}
        {activeTab === 'friends' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-1">
             {memory.friends?.length === 0 && (
              <div className="col-span-full text-center py-20 text-slate-400">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>Bạn chưa có người bạn nào. Hãy tìm kiếm và kết bạn nhé!</p>
              </div>
            )}
            {memory.friends?.map(email => (
              <div key={email} className="bg-white p-6 rounded-2xl border border-cream-200 hover:shadow-md transition-shadow">
                 <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-sage-200 text-sage-800 rounded-full flex items-center justify-center font-bold">
                      {email.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 truncate max-w-[150px]">{email}</h4>
                      <p className="text-xs text-green-600 font-medium">Bạn bè</p>
                    </div>
                 </div>
                 <button 
                   onClick={() => handleStartChat(email)}
                   className="w-full py-2 bg-cream-50 text-slate-600 rounded-xl text-sm font-bold hover:bg-cream-100 transition-colors flex items-center justify-center gap-2"
                 >
                   <MessageCircle size={16} /> Nhắn tin
                 </button>
              </div>
            ))}
          </div>
        )}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && (
          <div className="flex h-full gap-4">
            {/* Sidebar Friends List */}
            <div className="w-1/3 bg-white rounded-2xl border border-cream-200 overflow-hidden flex flex-col">
              <div className="p-4 bg-cream-50 border-b border-cream-100 font-bold text-slate-700">
                Trò chuyện
              </div>
              <div className="flex-1 overflow-y-auto">
                {memory.friends?.length === 0 ? (
                  <p className="text-center text-slate-400 p-4 text-sm">Chưa có bạn bè.</p>
                ) : (
                  memory.friends?.map(email => (
                    <div 
                      key={email}
                      onClick={() => setSelectedFriendEmail(email)}
                      className={`p-4 border-b border-cream-50 cursor-pointer transition-colors flex items-center gap-3
                        ${selectedFriendEmail === email ? 'bg-sage-50' : 'hover:bg-cream-50'}
                      `}
                    >
                      <div className="w-10 h-10 bg-sage-200 text-sage-800 rounded-full flex items-center justify-center font-bold shrink-0">
                         {email.charAt(0).toUpperCase()}
                      </div>
                      <div className="overflow-hidden">
                        <p className="font-bold text-slate-800 truncate">{email}</p>
                        <p className="text-xs text-slate-400 truncate">Nhấn để chat...</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Chat Window */}
            <div className="w-2/3 bg-white rounded-2xl border border-cream-200 overflow-hidden flex flex-col">
               {selectedFriendEmail ? (
                 <>
                   <div className="p-4 border-b border-cream-100 bg-cream-50 flex items-center gap-3">
                      <div className="w-8 h-8 bg-slate-800 text-white rounded-full flex items-center justify-center font-bold text-sm">
                         {selectedFriendEmail.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-bold text-slate-800">{selectedFriendEmail}</span>
                   </div>
                   
                   <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                      {currentConversation.length === 0 && (
                        <div className="text-center text-slate-400 py-10 text-sm">
                          Bắt đầu cuộc trò chuyện với {selectedFriendEmail}
                        </div>
                      )}
                      {currentConversation.map(msg => (
                        <div key={msg.id} className={`flex ${msg.fromEmail === currentUserEmail ? 'justify-end' : 'justify-start'}`}>
                          <div className={`
                            max-w-[70%] p-3 rounded-2xl text-sm
                            ${msg.fromEmail === currentUserEmail 
                              ? 'bg-slate-800 text-white rounded-br-none' 
                              : 'bg-white text-slate-800 border border-cream-200 rounded-bl-none'}
                          `}>
                            {msg.content}
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                   </div>

                   <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-cream-100 flex gap-2">
                     <input
                       type="text"
                       value={messageInput}
                       onChange={(e) => setMessageInput(e.target.value)}
                       placeholder="Nhập tin nhắn..."
                       className="flex-1 px-4 py-3 bg-cream-50 border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-800 transition-all"
                     />
                     <button 
                       type="submit"
                       disabled={!messageInput.trim()}
                       className="p-3 bg-slate-800 text-white rounded-xl hover:bg-slate-700 disabled:opacity-50 transition-colors"
                     >
                       <Send size={20} />
                     </button>
                   </form>
                 </>
               ) : (
                 <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
                   <MessageCircle className="w-16 h-16 mb-4 opacity-20" />
                   <p>Chọn một người bạn để bắt đầu trò chuyện.</p>
                 </div>
               )}
            </div>
          </div>
        )}

        {/* SHARED CONTENT */}
        {activeTab === 'shared' && (
          <div className="space-y-4 p-1">
            {memory.sharedWithMe?.length === 0 && (
              <div className="text-center py-20 text-slate-400">
                <Share2 className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>Chưa có nội dung nào được chia sẻ với bạn.</p>
              </div>
            )}
            {memory.sharedWithMe?.map(item => (
              <div key={item.id} className="bg-white p-6 rounded-2xl border border-cream-200 shadow-sm hover:border-sage-300 transition-colors group">
                 <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                       <div className="p-3 bg-cream-50 rounded-xl group-hover:bg-cream-100 transition-colors">
                         {renderIcon(item.type)}
                       </div>
                       <div>
                         <h4 className="font-bold text-slate-900 text-lg">{item.title}</h4>
                         <p className="text-xs text-slate-500">
                           Chia sẻ bởi <span className="font-bold text-slate-700">{item.sharedByName}</span> • {new Date(item.sharedAt).toLocaleDateString()}
                         </p>
                       </div>
                    </div>
                    <span className="px-3 py-1 bg-cream-100 text-slate-600 rounded-lg text-xs font-bold uppercase tracking-wider">
                      {item.type.toUpperCase()}
                    </span>
                 </div>
                 
                 {/* Content Preview (Simplified) */}
                 <div className="bg-cream-50/50 p-4 rounded-xl mb-4 text-sm text-slate-600 line-clamp-3">
                   {item.type === 'note' ? item.content.content.substring(0, 150) + '...' : 
                    item.type === 'plan' ? `Lộ trình: ${item.content.subject} (${item.content.duration})` :
                    'Tài liệu PDF và đoạn chat...'}
                 </div>

                 <button 
                   onClick={() => importSharedItem(item)}
                   className="w-full py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-colors shadow-lg shadow-slate-800/10 flex items-center justify-center gap-2"
                 >
                   <Share2 size={16} /> Nhập vào tài khoản
                 </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};