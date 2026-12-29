// ===================== MXH RIÊNG CỦA TỪNG TRUYỆN =====================
// Mỗi truyện có một bảng tin MXH riêng lưu ở story.socialPosts.
// Người chơi đăng bài (chữ, ảnh, check-in, tag nhân vật) -> CHỈ các nhân vật
// của truyện đó vào thả tim, bình luận và trả lời qua lại đúng tính cách.
// Tách biệt hoàn toàn với Chợ Nhà (mxh.js - NPC người mua nhà bên ngoài).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const S = () => window.state || {};
  const esc = (t) => (typeof escapeHtml === 'function' ? escapeHtml(String(t == null ? '' : t)) : String(t == null ? '' : t).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])));
  const now = () => (typeof nowTs === 'function' ? nowTs() : Date.now());
  const uid = (p) => p + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 10000).toString(36);
  const DEFAULT_AV = () => window.DEFAULT_LOGO || 'https://i.postimg.cc/MT2v8p4Y/Thiet-ke-chua-co-ten.png';

  const MAX_POSTS_PER_STORY = 80;
  const MOODS = [
    ['', 'Bình thường'],
    ['☕', 'Cà phê'],
    ['🍜', 'Ăn uống'],
    ['🌧️', 'Buổi tối'],
    ['📸', 'Check-in'],
    ['🏠', 'Ở nhà'],
    ['💼', 'Đi làm'],
    ['💭', 'Tâm sự'],
    ['🎉', 'Vui vẻ'],
    ['🌙', 'Khó ngủ']
  ];

  let activeStoryId = null;
  let draftMood = '';
  let draftImg = '';
  let draftTags = [];
  let draftText = '';
  let draftLoc = '';
  let replyingKey = null; // { postId, commentId, charId, charName }
  let busyPosts = {}; // postId -> true

  const getStory = (sid) => {
    const list = (S().stories || []).filter(Boolean);
    const id = sid || activeStoryId || S().activeStoryId;
    return list.find(s => s.id === id) || list[0] || null;
  };
  const ensurePosts = (story) => {
    if (!story) return [];
    if (!Array.isArray(story.socialPosts)) story.socialPosts = [];
    return story.socialPosts;
  };
  const getPersona = (story) => {
    try {
      if (story && typeof activeStoryPersona === 'function') {
        const p = activeStoryPersona(story);
        if (p) return p;
      }
    } catch (e) {}
    return S().persona || { name: 'Bạn', avatar: DEFAULT_AV() };
  };
  const saveStory = (story) => {
    if (story) story.updatedAt = Date.now();
    if (typeof saveStorage === 'function') saveStorage();
  };
  const timeAgo = (ts) => {
    const m = Math.max(0, Math.round((now() - (ts || now())) / 60000));
    if (m < 1) return 'vừa xong';
    if (m < 60) return m + 'p trước';
    const h = Math.round(m / 60);
    if (h < 24) return h + 'g trước';
    const d = Math.round(h / 24);
    return d < 30 ? d + ' ngày trước' : new Date(ts).toLocaleDateString('vi-VN');
  };
  const affOf = (charId) => {
    const map = S().affectionLevels || {};
    return map[charId] || { level: 1, points: 0 };
  };
  const findChar = (story, charId) => (story && story.characters || []).find(c => c && c.id === charId) || null;

  // ---------- CSS ----------
  (function injectStyle() {
    if ($('smxh-style')) return;
    const st = document.createElement('style');
    st.id = 'smxh-style';
    st.textContent = `
      .smxh-nav-btn{position:relative;padding:4px 9px!important;font-size:.75rem!important;white-space:nowrap}
      .smxh-dot{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#e53e3e;color:#fff;font-size:.6rem;font-weight:bold;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.3);pointer-events:none}
      .smxh-card{background:#fff;border:1.5px solid #e2e8f0;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 2px 8px rgba(0,0,0,.04);color:#2d3748}
      .smxh-comp-top{display:flex;gap:8px;align-items:flex-start}
      .smxh-av{width:36px;height:36px;border-radius:50%;object-fit:cover;border:1.5px solid #d0ebd8;background:#f7fafc;flex:0 0 auto}
      .smxh-av.sm{width:28px;height:28px}
      .smxh-av.xs{width:19px;height:19px;margin-left:-5px;border:1.5px solid #fff}
      .smxh-ta{width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:12px;padding:8px 10px;font-size:.86rem;resize:none;font-family:inherit;line-height:1.4;min-height:66px;color:#2d3748;background:#f8fafc}
      .smxh-ta:focus{outline:none;border-color:#d53f8c;background:#fff}
      .smxh-chips{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}
      .smxh-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:99px;border:1.5px solid #e2e8f0;background:#fff;color:#4a5568;font-size:.72rem;cursor:pointer;white-space:nowrap}
      .smxh-chip.on{border-color:#d53f8c;background:#fff5f7;color:#b83280;font-weight:bold}
      .smxh-chip img{width:17px;height:17px;border-radius:50%;object-fit:cover}
      .smxh-img-prev{position:relative;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;max-height:240px}
      .smxh-img-prev img{width:100%;max-height:240px;object-fit:cover;display:block}
      .smxh-img-del{position:absolute;top:6px;right:6px;width:26px;height:26px;border-radius:50%;border:none;background:rgba(0,0,0,.62);color:#fff;cursor:pointer;font-size:.8rem}
      .smxh-post-img{width:100%;max-height:300px;object-fit:cover;border-radius:12px;border:1px solid #edf2f7;display:block;cursor:pointer}
      .smxh-head{display:flex;align-items:center;gap:8px}
      .smxh-meta{font-size:.7rem;color:#718096;line-height:1.3}
      .smxh-body{font-size:.88rem;line-height:1.5;white-space:pre-wrap;word-break:break-word;color:#1a202c}
      .smxh-likes-row{display:flex;align-items:center;gap:6px;font-size:.73rem;color:#4a5568;padding:3px 0}
      .smxh-av-stack{display:flex;align-items:center;padding-left:5px}
      .smxh-actions{display:flex;gap:6px;flex-wrap:wrap;border-top:1px solid #edf2f7;border-bottom:1px solid #edf2f7;padding:6px 0}
      .smxh-act{flex:1;min-width:68px;background:#f7fafc;border:1px solid #edf2f7;border-radius:10px;padding:6px 6px;font-size:.74rem;color:#4a5568;cursor:pointer;font-weight:600;text-align:center}
      .smxh-act.liked{background:#fff5f7;color:#d53f8c;border-color:#fbb6ce}
      .smxh-cmts{display:flex;flex-direction:column;gap:7px}
      .smxh-cmt{display:flex;gap:7px;align-items:flex-start}
      .smxh-cmt.reply{margin-left:34px}
      .smxh-cmt-b{flex:1;min-width:0;background:#f7fafc;border:1px solid #edf2f7;border-radius:12px;padding:6px 10px;font-size:.8rem;line-height:1.4;word-break:break-word}
      .smxh-cmt-b.me{background:#e7f5ee;border-color:#c1ebd9;color:#1b4332}
      .smxh-cmt-foot{display:flex;gap:10px;align-items:center;font-size:.67rem;color:#718096;padding:2px 6px 0}
      .smxh-cmt-foot button{background:none;border:none;padding:0;color:#718096;font-size:.67rem;font-weight:bold;cursor:pointer}
      .smxh-cmt-foot button.on{color:#d53f8c}
      .smxh-add-cmt{display:flex;gap:6px;align-items:center;margin-top:2px}
      .smxh-add-cmt input{flex:1;min-width:0;padding:7px 11px;border-radius:99px;border:1.5px solid #cbd5e0;font-size:.8rem;background:#fff;color:#2d3748}
      .smxh-reply-banner{display:flex;justify-content:space-between;align-items:center;font-size:.7rem;color:#b83280;background:#fff5f7;border-radius:8px;padding:4px 8px}
      .smxh-zoom{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:16px}
      .smxh-zoom img{max-width:100%;max-height:100%;border-radius:10px;object-fit:contain}
    `;
    document.head.appendChild(st);
  })();

  // ---------- AI Helper ----------
  async function aiText(prompt) {
    try {
      if (typeof diaryAiText === 'function') {
        const res = await diaryAiText(prompt);
        if (res) return res;
      }
      const keys = (S().apiKeys || []).map(k => String(k).trim().replace(/^["']|["']$/g, '')).filter(Boolean);
      const model = String(S().currentModel || 'gemini-2.5-flash').trim().replace(/^models\//, '');
      for (const key of keys) {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.95 } })
        });
        if (!r.ok) continue;
        const d = await r.json().catch(() => ({}));
        const t = (((d.candidates || [])[0] || {}).content && d.candidates[0].content.parts || []).map(p => (p && p.text) || '').join('').trim();
        if (t) return t;
      }
    } catch (e) {}
    return '';
  }

  function parseJson(raw) {
    if (!raw) return null;
    const cleaned = String(raw).replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const a = cleaned.indexOf('{'), b = cleaned.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try { return JSON.parse(cleaned.slice(a, b + 1)); } catch (e) {}
    }
    try { return JSON.parse(cleaned); } catch (e) { return null; }
  }

  function recentChatContext(story) {
    const h = (S().chatHistories && S().chatHistories[story.id]) || [];
    return h.filter(m => m && m.text && !m.hidden).slice(-6).map(m =>
      `${m.sender === 'user' ? getPersona(story).name : m.sender === 'ai' ? 'Nhân vật' : 'Sự kiện'}: ${String(m.text).slice(0, 120)}`
    ).join('\n');
  }

  function charRosterText(story) {
    return (story.characters || []).filter(Boolean).map(c => {
      const aff = affOf(c.id);
      return `- ID: "${c.id}" | Tên: ${c.name} | Thân mật: Lv.${aff.level}${c.livesWith ? ' (đang sống chung nhà với người chơi)' : ''} | Tính cách & xưng hô: ${(c.personality || 'bình thường').slice(0, 220)}`;
    }).join('\n');
  }

  function fallbackCommentsForPost(story, post, targetIds) {
    const chars = (story.characters || []).filter(Boolean);
    if (!chars.length) return { likes: [], comments: [] };
    const picked = targetIds && targetIds.length
      ? chars.filter(c => targetIds.includes(c.id))
      : chars.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(3, chars.length));
    const likes = chars.filter(() => Math.random() < 0.75).map(c => c.id);
    picked.forEach(c => { if (!likes.includes(c.id)) likes.push(c.id); });
    const lines = [
      'Ủa đăng gì đó, nhìn hay ghê á.',
      'Đi đâu vui vậy mà không rủ mình hả?',
      'Coi chừng mình lưu lại bài này nha.',
      'Hôm nay tâm trạng tốt quá ta!',
      'Đọc xong thấy dễ thương thật đấy.'
    ];
    const comments = picked.map((c, i) => ({
      id: uid('sc'),
      authorType: 'char',
      charId: c.id,
      name: c.name,
      avatar: c.avatar || DEFAULT_AV(),
      text: lines[(i + Math.floor(Math.random() * lines.length)) % lines.length],
      ts: now() + i,
      likedByMe: false,
      unread: true
    }));
    return { likes, comments };
  }

  // ---------- Sinh bình luận của nhân vật trong truyện ----------
  async function generatePostComments(story, post, moreOnly) {
    const chars = (story.characters || []).filter(Boolean);
    if (!chars.length) return;
    const me = getPersona(story);
    const taggedNames = (post.taggedIds || []).map(id => { const c = findChar(story, id); return c ? c.name : ''; }).filter(Boolean);
    const existing = (post.comments || []).map(c => `${c.name}: ${c.text}`).join('\n');
    const ctx = recentChatContext(story);
    const moodTxt = post.moodEmoji ? `${post.moodEmoji} ${post.moodLabel || ''}`.trim() : '';

    const prompt = `Bạn đang mô phỏng phần thả tim & bình luận trên MẠNG XÃ HỘI RIÊNG của một câu chuyện.
CHỈ ĐƯỢC dùng các nhân vật có trong danh sách [NHÂN VẬT CỦA TRUYỆN] bên dưới. TUYỆT ĐỐI KHÔNG tự bịa thêm người lạ.

[BỐI CẢNH TRUYỆN]
Tên truyện: ${story.title || ''}
${story.setting ? 'Bối cảnh: ' + String(story.setting).slice(0, 260) : ''}

[NGƯỜI ĐĂNG BÀI]
Tên: ${me.name || 'Bạn'}${me.personality ? ' | Mô tả: ' + String(me.personality).slice(0, 150) : ''}

[NHÂN VẬT CỦA TRUYỆN]
${charRosterText(story)}

[DIỄN BIẾN GẦN ĐÂY TRONG CHAT]
${ctx || '(Chưa có)'}

[BÀI ĐĂNG TRÊN MXH]
${moodTxt ? '- Tâm trạng/Hoạt động: ' + moodTxt : ''}
${post.location ? '- Địa điểm: ' + post.location : ''}
${taggedNames.length ? '- Đã tag trực tiếp: ' + taggedNames.join(', ') : ''}
${post.image ? '- Có đính kèm 1 bức ảnh minh họa.' : ''}
- Nội dung: "${post.text || '(Chỉ đăng ảnh)'}"
${existing ? `\n[BÌNH LUẬN ĐÃ CÓ]\n${existing}` : ''}

Hãy trả về DUY NHẤT JSON hợp lệ (không thêm giải thích):
{
  "likes": ["charId1", "charId2"],
  "comments": [
    {"charId": "id chính xác từ danh sách", "text": "bình luận ngắn tự nhiên kiểu MXH (1-2 câu, đúng tính cách, đúng xưng hô và mức thân mật)"}
  ]
}
Quy tắc:
- ${moreOnly ? 'Chọn 1-2 nhân vật chưa bình luận (hoặc nói tiếp câu hài hước/tương tác với bình luận trước) để bình luận thêm.' : 'Chọn 1-3 nhân vật phù hợp (nếu có nhân vật được tag thì BẮT BUỘC phải có mặt).'}
- Có thể để nhân vật lạnh lùng thả tim thôi hoặc cmt ngắn cụt; nhân vật ấm áp/gần gũi cmt dài hơn; nhân vật thích trêu ghẹo thì khịa nhẹ.
- Không nhắc điểm số, hệ thống, hay từ "AI".`;

    const raw = await aiText(prompt);
    const data = parseJson(raw);
    let likes = [];
    let comments = [];

    if (data) {
      if (Array.isArray(data.likes)) {
        likes = data.likes.filter(id => !!findChar(story, id));
      }
      if (Array.isArray(data.comments)) {
        comments = data.comments.map((cm, idx) => {
          const ch = cm && findChar(story, cm.charId);
          if (!ch || !cm.text) return null;
          return {
            id: uid('sc'),
            authorType: 'char',
            charId: ch.id,
            name: ch.name,
            avatar: ch.avatar || DEFAULT_AV(),
            text: String(cm.text).trim().slice(0, 320),
            ts: now() + idx,
            likedByMe: false,
            unread: true
          };
        }).filter(Boolean).slice(0, 4);
      }
    }

    if (!comments.length) {
      const fb = fallbackCommentsForPost(story, post, post.taggedIds);
      if (!likes.length) likes = fb.likes;
      comments = fb.comments;
    }

    const likeSet = new Set([...(post.likedBy || []), ...likes]);
    comments.forEach(c => likeSet.add(c.charId));
    post.likedBy = Array.from(likeSet);
    post.comments = (post.comments || []).concat(comments);
    post.rewardedCharIds = Array.isArray(post.rewardedCharIds) ? post.rewardedCharIds : [];
    comments.forEach(c => {
      if (!post.rewardedCharIds.includes(c.charId)) {
        post.rewardedCharIds.push(c.charId);
        try { if (typeof addAffectionPoints === 'function') addAffectionPoints(c.charId, 1); } catch (e) {}
      }
    });
    saveStory(story);
  }

  // ---------- Sinh phản hồi của nhân vật khi bạn trả lời bình luận ----------
  async function generateReplyComment(story, post, targetChar, myText, parentCommentId) {
    const me = getPersona(story);
    const aff = affOf(targetChar.id);
    const threadLines = (post.comments || []).slice(-8).map(c => `${c.name}: ${c.text}`).join('\n');
    const prompt = `Bạn nhập vai nhân vật "${targetChar.name}" trả lời bình luận trên MXH RIÊNG của truyện "${story.title || ''}".
- Tính cách & xưng hô: ${targetChar.personality || 'bình thường'}
- Mức thân mật với ${me.name || 'người chơi'}: Lv.${aff.level}${targetChar.livesWith ? ' (đang sống chung nhà)' : ''}

[BÀI ĐĂNG GỐC CỦA ${me.name || 'Bạn'}]
"${post.text || '(Chỉ đăng ảnh)'}"${post.location ? ' · 📍 ' + post.location : ''}

[CÁC BÌNH LUẬN TRƯỚC]
${threadLines}

${me.name || 'Bạn'} vừa trả lời bạn: "${myText}"

Hãy trả lời NGẮN GỌN (1-2 câu tự nhiên kiểu comment MXH, đúng tính cách & xưng hô). Không dùng ngoặc kép bao ngoài, không nhắc điểm số hay hệ thống.`;

    let reply = await aiText(prompt);
    reply = String(reply || '').replace(/^["“”]+|["“”]+$/g, '').trim();
    if (!reply) {
      const fb = [
        'Nói vậy thì mình biết sao giờ đây.',
        'Rồi rồi, nhớ câu này nha!',
        'Haha cũng được đó, để xem sao.',
        'Lại nữa rồi đó nha.'
      ];
      reply = fb[Math.floor(Math.random() * fb.length)];
    }
    post.comments.push({
      id: uid('sc'),
      authorType: 'char',
      charId: targetChar.id,
      name: targetChar.name,
      avatar: targetChar.avatar || DEFAULT_AV(),
      text: reply.slice(0, 320),
      parentId: parentCommentId || null,
      replyToName: me.name || 'Bạn',
      ts: now(),
      likedByMe: false,
      unread: true
    });
    saveStory(story);
  }

  // ---------- Đếm bình luận chưa đọc của từng truyện ----------
  function unreadCount(storyId) {
    const st = getStory(storyId);
    if (!st || !Array.isArray(st.socialPosts)) return 0;
    let n = 0;
    st.socialPosts.forEach(p => (p.comments || []).forEach(c => { if (c.authorType === 'char' && c.unread) n++; }));
    return n;
  }

  function markAllRead(story) {
    let changed = false;
    ensurePosts(story).forEach(p => (p.comments || []).forEach(c => {
      if (c.unread) { c.unread = false; changed = true; }
    }));
    if (changed) saveStory(story);
  }

  function paintNavBadge() {
    const n = unreadCount(S().activeStoryId);
    document.querySelectorAll('.smxh-unread-badge').forEach(el => {
      if (n > 0) { el.textContent = n > 9 ? '9+' : String(n); el.style.display = 'flex'; }
      else el.style.display = 'none';
    });
  }

  // ---------- Nén ảnh upload ----------
  function handleImageInput(evt) {
    const f = evt && evt.target && evt.target.files && evt.target.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return alert('Vui lòng chọn file ảnh!');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 640;
          let w = img.width, h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
            else { w = Math.round(w * maxSide / h); h = maxSide; }
          }
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          draftImg = cv.toDataURL('image/jpeg', 0.72);
          render();
        } catch (e) { alert('Không xử lý được ảnh này.'); }
      };
      img.onerror = () => alert('Không đọc được ảnh này.');
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
    evt.target.value = '';
  }

  // ---------- Mở trang MXH truyện ----------
  function open(storyId) {
    const st = getStory(storyId || S().activeStoryId);
    if (!st) return alert('Chưa mở truyện nào!');
    if (activeStoryId !== st.id) {
      draftText = ''; draftImg = ''; draftMood = ''; draftLoc = ''; draftTags = [];
    }
    activeStoryId = st.id;
    replyingKey = null;
    markAllRead(st);
    paintNavBadge();
    if (typeof openFs === 'function') openFs('storyMxh');
    render();
  }

  function isOpen() {
    const el = $('fs-storyMxh');
    if (el && el.classList.contains('active')) return true;
    const mxh = $('fs-mxh');
    return !!(mxh && mxh.classList.contains('active') && $('smxh-embedded-root'));
  }
  let charPostBusy = false;

  // ---------- Đăng bài ----------
  async function publishPost() {
    const story = getStory();
    if (!story) return;
    const ta = $('smxh-composer-text');
    const locInp = $('smxh-loc-input');
    const text = String(ta ? ta.value : draftText).trim();
    const location = String(locInp ? locInp.value : draftLoc).trim();
    if (!text && !draftImg) return alert('Hãy viết vài dòng hoặc chọn một bức ảnh để đăng nhé!');
    const moodObj = MOODS.find(m => m[0] === draftMood) || MOODS[0];

    const post = {
      id: uid('sp'),
      text,
      image: draftImg || '',
      moodEmoji: moodObj[0],
      moodLabel: moodObj[0] ? moodObj[1] : '',
      location,
      taggedIds: draftTags.slice(),
      likedByMe: false,
      likedBy: [],
      comments: [],
      ts: now()
    };
    const posts = ensurePosts(story);
    posts.unshift(post);
    if (posts.length > MAX_POSTS_PER_STORY) posts.length = MAX_POSTS_PER_STORY;

    draftText = ''; draftImg = ''; draftMood = ''; draftLoc = ''; draftTags = [];
    busyPosts[post.id] = true;
    saveStory(story);
    render();

    try {
      await generatePostComments(story, post, false);
    } finally {
      delete busyPosts[post.id];
      if (isOpen()) { markAllRead(story); render(); }
      paintNavBadge();
    }
  }

  async function summonMore(postId) {
    const story = getStory();
    if (!story || busyPosts[postId]) return;
    const post = ensurePosts(story).find(p => p.id === postId);
    if (!post) return;
    busyPosts[postId] = true;
    render();
    try {
      await generatePostComments(story, post, true);
    } finally {
      delete busyPosts[postId];
      if (isOpen()) { markAllRead(story); render(); }
      paintNavBadge();
    }
  }

  async function submitComment(postId) {
    const story = getStory();
    if (!story || busyPosts[postId]) return;
    const post = ensurePosts(story).find(p => p.id === postId);
    if (!post) return;
    const inp = $('smxh-cmt-in-' + postId);
    const txt = String(inp ? inp.value : '').trim();
    if (!txt) return;
    if (inp) inp.value = '';

    const me = getPersona(story);
    const rep = replyingKey && replyingKey.postId === postId ? replyingKey : null;
    const parentId = rep ? (rep.parentId || rep.commentId) : null;
    post.comments = post.comments || [];
    post.comments.push({
      id: uid('sc'),
      authorType: 'me',
      name: me.name || 'Bạn',
      avatar: me.avatar || DEFAULT_AV(),
      text: txt,
      parentId,
      replyToName: rep ? rep.charName : '',
      ts: now(),
      likedByMe: false,
      unread: false
    });
    replyingKey = null;

    // Xác định nhân vật sẽ trả lời (ưu tiên người đang reply, sau đó @tag, cuối cùng là người từng cmt / random)
    let targetChar = rep ? findChar(story, rep.charId) : null;
    if (!targetChar) {
      const chars = (story.characters || []).filter(Boolean);
      const low = txt.toLowerCase();
      targetChar = chars.find(c => c.name && low.includes(c.name.toLowerCase()))
        || (post.comments.slice().reverse().map(c => c.authorType === 'char' && findChar(story, c.charId)).find(Boolean))
        || chars[0];
    }

    busyPosts[postId] = !!targetChar;
    saveStory(story);
    render();

    if (targetChar) {
      try {
        await generateReplyComment(story, post, targetChar, txt, parentId);
      } finally {
        delete busyPosts[postId];
        if (isOpen()) { markAllRead(story); render(); }
        paintNavBadge();
      }
    }
  }

  function bringToChat(postId) {
    const story = getStory();
    if (!story) return;
    const post = ensurePosts(story).find(p => p.id === postId);
    if (!post) return;
    const me = getPersona(story);
    const cmtSummary = (post.comments || []).slice(-4).map(c => `${c.name}: "${c.text}"`).join(' | ');
    if (typeof closeAllFs === 'function') closeAllFs();
    if (typeof openStoryDetail === 'function') openStoryDetail(story.id);
    window.__nextHint = `${me.name || 'Bạn'} nhắc lại bài đăng trên MXH của truyện ("${post.text || 'bài đăng ảnh'}")${cmtSummary ? ` và các bình luận vừa rồi: ${cmtSummary}` : ''}. Hãy tiếp nối câu chuyện tự nhiên theo tính cách.`;
    const msg = `[${me.name || 'Bạn'} nhắc tới bài đăng trên MXH: "${(post.text || 'bài đăng ảnh').slice(0, 120)}".]`;
    setTimeout(() => { if (typeof sendMessage === 'function') sendMessage(msg); }, 100);
  }

  // ---------- Render ----------
  function setStory(sid) {
    const st = (S().stories || []).find(s => s && s.id === sid);
    if (!st) return;
    activeStoryId = st.id;
    draftText = ''; draftImg = ''; draftMood = ''; draftLoc = ''; draftTags = [];
    replyingKey = null;
    markAllRead(st);
    paintNavBadge();
    render();
  }

  async function charPost() {
    if (charPostBusy) return;
    const story = getStory();
    if (!story) return alert('Chưa có truyện nào!');
    const chars = (story.characters || []).filter(Boolean);
    if (!chars.length) return alert('Truyện chưa có nhân vật nào. Hãy thêm nhân vật trong ⚙️ Cài Đặt trước nhé!');
    const c = chars[Math.floor(Math.random() * chars.length)];
    const me = getPersona(story);
    const ctx = recentChatContext(story);
    charPostBusy = true;
    render();
    try {
      const prompt = `Bạn đóng vai nhân vật ${c.name} đang tự đăng một status tự nhiên kiểu Facebook lên bảng tin của truyện "${story.title || ''}".
${story.setting ? 'Bối cảnh: ' + String(story.setting).slice(0, 220) : ''}
Tính cách & cách nói chuyện của ${c.name}: ${(c.personality || 'tự nhiên').slice(0, 220)}
Người chơi (bạn trên MXH): ${me.name || 'Bạn'}
Diễn biến gần đây:
${ctx || '(Chưa có)'}
Chỉ trả về JSON hợp lệ duy nhất:
{"text":"status 1-3 câu ngắn tự nhiên đúng tính cách, giống bài đăng đời thường trên Facebook","mood":"1 trong: Cà phê|Ăn uống|Buổi tối|Check-in|Ở nhà|Đi làm|Tâm sự|Vui vẻ|Khó ngủ|","location":"địa điểm ngắn hoặc chuỗi rỗng"}
Không nhắc từ AI, hệ thống, cấp độ.`;
      const raw = await aiText(prompt);
      const data = parseJson(raw);
      const fallbacks = [
        'Hôm nay tự nhiên thấy trời đẹp lạ, có ai rảnh đi dạo cùng không?',
        'Đang ngồi nghỉ chút sau một ngày dài. Nhớ ghé xem bài này nhé.',
        'Vừa nghĩ tới một chuyện vui nên đăng lên giữ làm kỷ niệm.',
        'Tối nay yên tĩnh quá, tự dưng muốn tâm sự vài câu.'
      ];
      const text = (data && data.text ? String(data.text).trim() : '') || fallbacks[Math.floor(Math.random() * fallbacks.length)];
      const moodPair = MOODS.find(m => m[1] && data && String(data.mood || '').includes(m[1])) || ['', ''];
      const post = {
        id: uid('sp'),
        authorType: 'char',
        authorCharId: c.id,
        authorName: c.name,
        authorAvatar: c.avatar || DEFAULT_AV(),
        text,
        image: '',
        moodEmoji: moodPair[0] || '',
        moodLabel: moodPair[1] || '',
        location: (data && data.location ? String(data.location).trim().slice(0, 60) : ''),
        taggedIds: [],
        likedBy: [],
        likedByMe: false,
        comments: [],
        ts: now()
      };
      const posts = ensurePosts(story);
      posts.unshift(post);
      if (posts.length > MAX_POSTS_PER_STORY) posts.length = MAX_POSTS_PER_STORY;
      saveStory(story);
      if (typeof generatePostComments === 'function' && chars.length > 1) {
        await generatePostComments(story, post, false);
      }
    } finally {
      charPostBusy = false;
      render();
      paintNavBadge();
    }
  }

  function buildFeedHtml(showStoryPicker) {
    const stories = (S().stories || []).filter(Boolean);
    const story = getStory();
    if (!story) {
      return '<div class="smxh-card" style="text-align:center;color:#718096;">Chưa có truyện nào. Tạo một truyện mới để bắt đầu đăng bài & tương tác với nhân vật nhé!</div>';
    }
    const me = getPersona(story);
    const chars = (story.characters || []).filter(Boolean);
    const posts = ensurePosts(story);

    const pickerHtml = showStoryPicker && stories.length > 0 ? `<div class="smxh-card" style="padding:8px 10px;flex-direction:row;align-items:center;gap:8px;">
      <span style="font-size:.76rem;color:#718096;white-space:nowrap;font-weight:bold;">📖 Truyện:</span>
      <select onchange="StoryMXH.setStory(this.value)" style="flex:1;min-width:0;padding:6px 9px;border-radius:10px;border:1.5px solid #e2e8f0;font-size:.82rem;background:#fff;color:#2d3748;font-weight:600;">
        ${stories.map(st => `<option value="${esc(st.id)}" ${st.id === story.id ? 'selected' : ''}>${esc(st.title || 'Truyện')}</option>`).join('')}
      </select>
    </div>` : '';

    const moodChips = MOODS.map(([em, lb]) =>
      `<button type="button" class="smxh-chip ${draftMood === em ? 'on' : ''}" onclick="StoryMXH._setMood('${em}')">${em ? em + ' ' : ''}${lb}</button>`
    ).join('');

    const tagChips = chars.length ? chars.map(c =>
      `<button type="button" class="smxh-chip ${draftTags.includes(c.id) ? 'on' : ''}" onclick="StoryMXH._toggleTag('${c.id}')"><img src="${esc(c.avatar || DEFAULT_AV())}" onerror="this.src='${DEFAULT_AV()}'">@${esc(c.name)}</button>`
    ).join('') : '';

    const composer = `<div class="smxh-card">
      <div class="smxh-comp-top">
        <img class="smxh-av" src="${esc(me.avatar || DEFAULT_AV())}" onerror="this.src='${DEFAULT_AV()}'">
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">
          <textarea id="smxh-composer-text" class="smxh-ta" placeholder="Bạn đang nghĩ gì thế, ${esc(me.name || 'Bạn')}?" oninput="StoryMXH._setDraftText(this.value)">${esc(draftText)}</textarea>
          ${draftImg ? `<div class="smxh-img-prev"><img src="${draftImg}" alt=""><button type="button" class="smxh-img-del" onclick="StoryMXH._clearImg()">✖</button></div>` : ''}
        </div>
      </div>
      <div class="smxh-chips">${moodChips}</div>
      ${tagChips ? `<div style="font-size:.7rem;color:#718096;">Gắn thẻ nhân vật (sẽ chắc chắn vào cmt):</div><div class="smxh-chips">${tagChips}</div>` : `<div style="font-size:.74rem;color:#c53030;background:#fff5f5;padding:6px 9px;border-radius:10px;">⚠️ Truyện chưa có nhân vật nào. Thêm nhân vật ở ⚙️ Cài Đặt → Nhân vật để mọi người vào bình luận!</div>`}
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <input id="smxh-loc-input" type="text" placeholder="📍 Check-in địa điểm (tuỳ chọn)" value="${esc(draftLoc)}" oninput="StoryMXH._setDraftLoc(this.value)" style="flex:1;min-width:140px;padding:6px 10px;border-radius:99px;border:1.5px solid #e2e8f0;font-size:.78rem;">
        <input type="file" id="smxh-img-file" accept="image/*" style="display:none" onchange="StoryMXH._onImg(event)">
        <button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:.76rem;" onclick="document.getElementById('smxh-img-file').click()">🖼️ Ảnh</button>
        <button type="button" class="btn btn-pink" style="padding:6px 14px;font-size:.78rem;" onclick="StoryMXH.publish()">📤 Đăng bài</button>
      </div>
      ${chars.length ? `<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:.75rem;border-style:dashed;color:#b83280;border-color:#fbb6ce;background:#fff5f7;" onclick="StoryMXH.charPost()" ${charPostBusy ? 'disabled' : ''}>${charPostBusy ? '⏳ Nhân vật đang soạn bài...' : '✨ Để nhân vật tự đăng bài lên bảng tin'}</button>` : ''}
    </div>`;

    const postCards = posts.length ? posts.map(p => renderPostCard(story, p)).join('')
      : `<div class="smxh-card" style="text-align:center;color:#718096;font-size:.84rem;line-height:1.6;">Bảng tin của <b>${esc(story.title || 'truyện này')}</b> còn trống.<br>Đăng trạng thái, ảnh, check-in hoặc để nhân vật tự đăng bài như Facebook nhé!</div>`;

    return pickerHtml + composer + postCards;
  }

  function render() {
    const story = getStory();
    const titleEl = $('smxh-title');
    if (titleEl) titleEl.textContent = story ? `📱 MXH · ${story.title || 'Truyện'}` : '📱 MXH Truyện';
    const root = $('smxh-root');
    if (root && $('fs-storyMxh') && $('fs-storyMxh').classList.contains('active')) {
      root.innerHTML = buildFeedHtml(false);
    }
    const emb = $('smxh-embedded-root');
    if (emb) {
      emb.innerHTML = buildFeedHtml(true);
    }
  }

  function renderPostCard(story, p) {
    const me = getPersona(story);
    const isCharPost = p.authorType === 'char';
    const authorChar = isCharPost ? findChar(story, p.authorCharId) : null;
    const authorName = isCharPost ? ((authorChar && authorChar.name) || p.authorName || 'Nhân vật') : (me.name || 'Bạn');
    const authorAv = isCharPost ? ((authorChar && authorChar.avatar) || p.authorAvatar || DEFAULT_AV()) : (me.avatar || DEFAULT_AV());
    const busy = !!busyPosts[p.id];
    const likedChars = (p.likedBy || []).map(id => findChar(story, id)).filter(Boolean);
    const likeNames = [];
    if (p.likedByMe) likeNames.push('Bạn');
    likedChars.forEach(c => likeNames.push(c.name));
    const taggedNames = (p.taggedIds || []).map(id => { const c = findChar(story, id); return c ? '@' + c.name : ''; }).filter(Boolean);
    const cmts = p.comments || [];

    const likeSummary = likeNames.length ? `<div class="smxh-likes-row">
      ${likedChars.length ? `<div class="smxh-av-stack">${likedChars.slice(0, 4).map(c => `<img class="smxh-av xs" src="${esc(c.avatar || DEFAULT_AV())}" onerror="this.src='${DEFAULT_AV()}'">`).join('')}</div>` : '<span>❤️</span>'}
      <span>${esc(likeNames.slice(0, 3).join(', '))}${likeNames.length > 3 ? ` và ${likeNames.length - 3} người khác` : ''} đã thích</span>
    </div>` : '';

    // Sắp xếp bình luận theo cha-con nhẹ nhàng
    const tops = cmts.filter(c => !c.parentId);
    const ordered = [];
    tops.forEach(t => {
      ordered.push({ c: t, isReply: false });
      cmts.filter(r => r.parentId === t.id).forEach(r => ordered.push({ c: r, isReply: true }));
    });
    cmts.filter(c => c.parentId && !tops.some(t => t.id === c.parentId)).forEach(c => ordered.push({ c, isReply: true }));

    const cmtsHtml = ordered.map(({ c, isReply }) => {
      const ch = c.authorType === 'char' ? findChar(story, c.charId) : null;
      const av = c.authorType === 'me' ? (me.avatar || DEFAULT_AV()) : ((ch && ch.avatar) || c.avatar || DEFAULT_AV());
      const nm = c.authorType === 'me' ? (me.name || 'Bạn') : ((ch && ch.name) || c.name);
      return `<div class="smxh-cmt ${isReply ? 'reply' : ''}">
        <img class="smxh-av sm" src="${esc(av)}" onerror="this.src='${DEFAULT_AV()}'">
        <div style="flex:1;min-width:0;">
          <div class="smxh-cmt-b ${c.authorType === 'me' ? 'me' : ''}">
            <b>${esc(nm)}</b>${c.replyToName && isReply ? ` <span style="font-size:.7rem;color:#718096;">↪ @${esc(c.replyToName)}</span>` : ''}<br>${esc(c.text)}
          </div>
          <div class="smxh-cmt-foot">
            <span>${timeAgo(c.ts)}</span>
            ${c.authorType === 'char' ? `<button class="${c.likedByMe ? 'on' : ''}" onclick="StoryMXH.likeCmt('${p.id}','${c.id}')">${c.likedByMe ? '❤️ Đã thích' : 'Thích'}</button>` : ''}
            ${c.authorType === 'char' ? `<button onclick="StoryMXH.startReply('${p.id}','${c.id}')">↩️ Trả lời</button>` : ''}
          </div>
        </div>
      </div>`;
    }).join('');

    const rep = replyingKey && replyingKey.postId === p.id ? replyingKey : null;

    return `<div class="smxh-card" id="smxh-post-${p.id}">
      <div class="smxh-head">
        <img class="smxh-av" src="${esc(authorAv)}" onerror="this.src='${DEFAULT_AV()}'">
        <div style="flex:1;min-width:0;">
          <div style="font-weight:bold;font-size:.88rem;">${esc(authorName)}${isCharPost ? ' <span style="font-size:.66rem;color:#b83280;background:#fff5f7;border:1px solid #fbb6ce;border-radius:99px;padding:1px 6px;font-weight:bold;">Nhân vật</span>' : ''}${p.moodEmoji ? ` <span style="font-weight:normal;font-size:.74rem;color:#718096;">— đang ${esc(p.moodEmoji + ' ' + p.moodLabel)}</span>` : ''}</div>
          <div class="smxh-meta">${timeAgo(p.ts)}${p.location ? ' · 📍 ' + esc(p.location) : ''}${taggedNames.length ? ' · cùng ' + esc(taggedNames.join(', ')) : ''}</div>
        </div>
        <button class="btn btn-outline" style="padding:3px 7px;font-size:.68rem;border-color:#fed7d7;color:#e53e3e;" onclick="StoryMXH.deletePost('${p.id}')">🗑️</button>
      </div>
      ${p.text ? `<div class="smxh-body">${esc(p.text)}</div>` : ''}
      ${p.image ? `<img class="smxh-post-img" src="${p.image}" alt="" onclick="StoryMXH.zoomImg('${p.id}')">` : ''}
      ${likeSummary}
      <div class="smxh-actions">
        <button class="smxh-act ${p.likedByMe ? 'liked' : ''}" onclick="StoryMXH.likePost('${p.id}')">${p.likedByMe ? '❤️ Đã thích' : '🤍 Thích'}</button>
        <button class="smxh-act" onclick="StoryMXH.summonMore('${p.id}')" ${busy ? 'disabled' : ''}>${busy ? '⏳ Đang gõ...' : '✨ Gọi thêm cmt'}</button>
        <button class="smxh-act" onclick="StoryMXH.bringToChat('${p.id}')">💬 Đưa vào chat</button>
      </div>
      ${busy && !cmts.length ? `<div style="font-size:.76rem;color:#d53f8c;background:#fff5f7;padding:7px 10px;border-radius:10px;">⏳ Các nhân vật trong truyện đang xem bài viết và gõ bình luận...</div>` : ''}
      <div class="smxh-cmts">${cmtsHtml}${busy && cmts.length ? `<div style="font-size:.72rem;color:#d53f8c;padding-left:34px;">💬 Đang có nhân vật gõ bình luận...</div>` : ''}</div>
      ${rep ? `<div class="smxh-reply-banner"><span>↩️ Đang trả lời <b>@${esc(rep.charName)}</b></span><button style="border:none;background:none;color:#b83280;font-weight:bold;cursor:pointer;" onclick="StoryMXH.cancelReply()">✖</button></div>` : ''}
      <div class="smxh-add-cmt">
        <input id="smxh-cmt-in-${p.id}" type="text" placeholder="${rep ? 'Trả lời @' + esc(rep.charName) + '...' : 'Viết bình luận (gõ @tên để gọi nhân vật)...'}" onkeypress="if(event.key==='Enter')StoryMXH.submitCmt('${p.id}')">
        <button class="btn btn-pink" style="padding:6px 12px;font-size:.76rem;" onclick="StoryMXH.submitCmt('${p.id}')" ${busy ? 'disabled' : ''}>Gửi</button>
      </div>
    </div>`;
  }

  // ---------- Hooks ----------
  function wrapOpenStory() {
    const orig = window.openStoryDetail;
    if (typeof orig === 'function' && !orig.__smxhWrapped) {
      const w = function () {
        const r = orig.apply(this, arguments);
        setTimeout(paintNavBadge, 40);
        return r;
      };
      w.__smxhWrapped = true;
      window.openStoryDetail = w;
    }
    setTimeout(paintNavBadge, 400);
    setInterval(() => { if (!document.hidden) paintNavBadge(); }, 6000);
  }

  window.StoryMXH = {
    open,
    render,
    setStory,
    charPost,
    buildFeedHtml,
    publish: publishPost,
    summonMore,
    submitCmt: submitComment,
    bringToChat,
    paintNavBadge,
    likePost: (postId) => {
      const st = getStory(); const p = st && ensurePosts(st).find(x => x.id === postId);
      if (!p) return;
      p.likedByMe = !p.likedByMe;
      saveStory(st); render();
    },
    likeCmt: (postId, cmtId) => {
      const st = getStory(); const p = st && ensurePosts(st).find(x => x.id === postId);
      const c = p && (p.comments || []).find(x => x.id === cmtId);
      if (!c) return;
      c.likedByMe = !c.likedByMe;
      saveStory(st); render();
    },
    startReply: (postId, cmtId) => {
      const st = getStory(); const p = st && ensurePosts(st).find(x => x.id === postId);
      const c = p && (p.comments || []).find(x => x.id === cmtId);
      if (!c) return;
      replyingKey = { postId, commentId: cmtId, parentId: c.parentId || c.id, charId: c.charId, charName: c.name };
      render();
      setTimeout(() => { const inp = $('smxh-cmt-in-' + postId); if (inp) inp.focus(); }, 30);
    },
    cancelReply: () => { replyingKey = null; render(); },
    deletePost: (postId) => {
      const st = getStory(); if (!st) return;
      if (!confirm('Xóa bài đăng này khỏi MXH của truyện?')) return;
      st.socialPosts = ensurePosts(st).filter(p => p.id !== postId);
      saveStory(st); render(); paintNavBadge();
    },
    zoomImg: (postId) => {
      const st = getStory(); const p = st && ensurePosts(st).find(x => x.id === postId);
      if (!p || !p.image) return;
      const ov = document.createElement('div');
      ov.className = 'smxh-zoom';
      ov.innerHTML = `<img src="${p.image}" alt="">`;
      ov.onclick = () => ov.remove();
      document.body.appendChild(ov);
    },
    _setMood: (em) => { draftMood = (draftMood === em ? '' : em); render(); },
    _toggleTag: (cid) => {
      const i = draftTags.indexOf(cid);
      if (i >= 0) draftTags.splice(i, 1); else draftTags.push(cid);
      render();
    },
    _setDraftText: (v) => { draftText = v; },
    _setDraftLoc: (v) => { draftLoc = v; },
    _onImg: handleImageInput,
    _clearImg: () => { draftImg = ''; render(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapOpenStory);
  else wrapOpenStory();
})();
