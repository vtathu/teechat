// ===================== MXH CHỢ NHÀ & LỄ SANG TÊN =====================
// 1) Rao bán nhà: nếu có nhân vật đang ở chung -> nhảy vào chat bàn chuyện trước.
// 2) Mục MXH (fs-mxh): đăng tin rao bán, NPC người mua NGOÀI ĐỜI (AI tự tạo,
//    tách biệt hoàn toàn với nhân vật trong truyện) bình luận và nhắn tin trả giá.
// 3) Lễ sang tên khi tặng nhà: soạn Sổ hồng -> đóng mộc đỏ -> trao chìa khóa ->
//    gửi sự kiện vào chat & ghi nhật ký (hỗ trợ Đứng tên chung hoặc Tặng hẳn).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const S = () => window.state || {};
  const esc = (t) => (typeof escapeHtml === 'function' ? escapeHtml(String(t == null ? '' : t)) : String(t == null ? '' : t).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])));
  const short = (n) => (typeof moneyShort === 'function' ? moneyShort(Math.round(n || 0)) : Math.round(n || 0).toLocaleString('vi-VN') + 'đ');
  const fmtMoney = (n) => Math.max(0, Math.round(n || 0)).toLocaleString('vi-VN') + ' VNĐ';
  const now = () => (typeof nowTs === 'function' ? nowTs() : Date.now());
  const round1m = (n) => Math.max(1000000, Math.round((Number(n) || 0) / 1000000) * 1000000);
  const uid = (p) => p + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 10000).toString(36);

  const stories = () => (S().stories || []).filter(Boolean);
  const allChars = () => {
    const out = [];
    stories().forEach(s => (s.characters || []).forEach(c => { if (c) out.push({ c, s }); }));
    return out;
  };
  const charInfoById = (cid) => allChars().find(x => x.c.id === cid) || null;
  const estates = () => (S().inventory || []).filter(it => it && typeof isEstateObj === 'function' && isEstateObj(it));
  const estateByUid = (id) => estates().find(x => x.uniqueId === id) || null;
  const estateBase = (it) => (it && (it.singleName || it.name || '').replace(/\s*\(x\d+\).*/, '')) || 'Căn nhà';
  const estateTitleClean = (it) => estateBase(it).replace(/^\S+\s+/, '').trim() || estateBase(it);
  const estateLoc = (it) => { const m = /Vị trí:\s*([^|]+)/.exec((it && it.name) || ''); return m ? m[1].trim() : ''; };
  const estateThumb = (it) => {
    const slug = it && window.HOUSE_ART && window.HOUSE_ART[it.id];
    return slug ? `img/houses/${slug}_out.jpg` : '';
  };
  const estateVarsText = (it) => {
    const v = it && it.variants;
    if (!v || typeof v !== 'object') return '';
    return Object.entries(v).map(([, val]) => val).filter(Boolean).join(' · ');
  };
  const singleBaseCost = (it) => {
    if (!it) return 500000000;
    const qty = Math.max(1, it.qty || 1);
    if (it.paid) return it.paid;
    if (it.rentBase) return Math.round(it.rentBase / qty);
    const cat = (typeof SHOP_CATALOG !== 'undefined' ? SHOP_CATALOG : []).find(x => x.id === it.id);
    return (cat && cat.price) || 500000000;
  };
  const marketDeltaToday = (it) => {
    const d = new Date(now());
    const seed = String(d.getFullYear()) + '-' + (d.getMonth() + 1) + '-' + d.getDate() + '|' + (it.uniqueId || it.id || '');
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((Math.abs(h) % 21) - 10) / 100; // -10% .. +10%
  };
  const marketPriceOf = (it) => round1m(singleBaseCost(it) * (1 + marketDeltaToday(it)));
  const save = () => { if (typeof saveStorage === 'function') saveStorage(); };
  const refreshAll = () => {
    try { if (typeof renderLifeModeUI === 'function') renderLifeModeUI(); } catch (e) {}
    try { paintBadges(); } catch (e) {}
    try { renderPendingBanner(); } catch (e) {}
  };
  const meName = (story) => {
    try {
      if (story && typeof activeStoryPersona === 'function') {
        const p = activeStoryPersona(story);
        if (p && p.name) return p.name;
      }
      const g = S().persona;
      if (g && g.name) return g.name;
    } catch (e) {}
    return 'Chủ nhà';
  };
  const storyCharNames = () => allChars().map(x => x.c.name).filter(Boolean);

  function ensureMxh() {
    const st = S();
    if (!st.mxh || typeof st.mxh !== 'object') st.mxh = { posts: [], certs: [] };
    if (!Array.isArray(st.mxh.posts)) st.mxh.posts = [];
    if (!Array.isArray(st.mxh.certs)) st.mxh.certs = [];
    return st.mxh;
  }

  function timeAgoShort(ts) {
    const m = Math.max(0, Math.round((now() - (ts || now())) / 60000));
    if (m < 1) return 'vừa xong';
    if (m < 60) return m + 'p trước';
    const h = Math.round(m / 60);
    if (h < 24) return h + 'g trước';
    const d = Math.round(h / 24);
    return d < 30 ? d + ' ngày trước' : new Date(ts).toLocaleDateString('vi-VN');
  }

  // ---------- CSS ----------
  (function injectStyle() {
    if ($('mxh-style')) return;
    const st = document.createElement('style');
    st.id = 'mxh-style';
    st.textContent = `
      .mxh-badge{position:absolute;top:-4px;right:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:#e53e3e;color:#fff;font-size:.62rem;font-weight:bold;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.3);pointer-events:none}
      .rail-btn,.scene-ic{position:relative}
      .mxh-tabs{display:flex;gap:6px;padding:8px 12px 0;background:transparent;flex:0 0 auto}
      .mxh-tab{flex:1;padding:8px 6px;border-radius:12px 12px 0 0;border:1.5px solid #e2e8f0;border-bottom:none;background:#f7fafc;color:#4a5568;font-size:.78rem;font-weight:bold;cursor:pointer;position:relative}
      .mxh-tab.on{background:#fff;color:#d53f8c;border-color:#fbb6ce}
      .mxh-post{background:#fff;border:1.5px solid #edf2f7;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 2px 8px rgba(0,0,0,.04);color:#2d3748}
      .mxh-post-head{display:flex;align-items:center;gap:8px}
      .mxh-av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#ffd6e7,#c3f0df);display:flex;align-items:center;justify-content:center;font-size:1.1rem;flex:0 0 auto}
      .mxh-status{font-size:.66rem;font-weight:bold;padding:3px 8px;border-radius:99px;white-space:nowrap}
      .mxh-status.active{background:#e6fffa;color:#2c7a7b;border:1px solid #81e6d9}
      .mxh-status.sold{background:#fed7d7;color:#c53030;border:1px solid #feb2b2}
      .mxh-status.closed{background:#edf2f7;color:#718096;border:1px solid #cbd5e0}
      .mxh-price-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;background:#fff5f7;border:1px solid #fed7e2;border-radius:10px;padding:7px 10px}
      .mxh-price{font-size:1rem;font-weight:bold;color:#d53f8c}
      .mxh-mkt{font-size:.7rem;padding:2px 6px;border-radius:99px;background:#fff;border:1px solid #e2e8f0;color:#4a5568}
      .mxh-img{width:100%;height:150px;object-fit:cover;border-radius:12px;border:1px solid #edf2f7;display:block}
      .mxh-cmts{background:#f7fafc;border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:6px}
      .mxh-cmt{font-size:.78rem;line-height:1.35;display:flex;gap:6px;align-items:flex-start}
      .mxh-cmt .b{background:#fff;border-radius:10px;padding:5px 8px;border:1px solid #edf2f7;flex:1;min-width:0}
      .mxh-thread{background:#fff;border:1.5px solid #edf2f7;border-radius:14px;padding:10px;display:flex;gap:10px;align-items:center;cursor:pointer;color:#2d3748}
      .mxh-thread.unread{border-color:#fbb6ce;background:#fff9fb}
      .mxh-dm-wrap{display:flex;flex-direction:column;flex:1;min-height:0;overflow:hidden;background:#f8fafc}
      .mxh-dm-head{display:flex;align-items:center;gap:8px;padding:8px 10px;background:#fff;border-bottom:1.5px solid #e2e8f0;flex:0 0 auto;color:#2d3748}
      .mxh-dm-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
      .mxh-bub{max-width:82%;padding:8px 11px;border-radius:14px;font-size:.84rem;line-height:1.4;word-break:break-word}
      .mxh-bub.npc{align-self:flex-start;background:#fff;color:#2d3748;border:1px solid #e2e8f0;border-bottom-left-radius:4px}
      .mxh-bub.me{align-self:flex-end;background:linear-gradient(135deg,#c1ebd9,#a3e4c9);color:#1b4332;border-bottom-right-radius:4px}
      .mxh-bub.sys{align-self:center;background:#edf2f7;color:#4a5568;font-size:.72rem;border-radius:99px;padding:4px 10px;text-align:center}
      .mxh-dm-chips{display:flex;gap:6px;overflow-x:auto;padding:6px 10px 0;background:#fff;border-top:1px solid #edf2f7;flex:0 0 auto}
      .mxh-chip{flex:0 0 auto;font-size:.72rem;padding:5px 9px;border-radius:99px;border:1px solid #fbb6ce;background:#fff5f7;color:#b83280;cursor:pointer;white-space:nowrap}
      .mxh-dm-bar{display:flex;gap:6px;padding:8px 10px;background:#fff;flex:0 0 auto}
      .mxh-dm-bar input{flex:1;min-width:0;padding:8px 11px;border-radius:99px;border:1.5px solid #cbd5e0;font-size:.85rem}
      .pending-sale-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;background:linear-gradient(90deg,#fff5f7,#fffaf0);border-bottom:1.5px solid #f6ad55;font-size:.76rem;color:#7b341e;flex:0 0 auto}
      .pending-sale-bar .btns{display:flex;gap:5px;flex-wrap:wrap}
      .pending-sale-bar button{padding:4px 8px;font-size:.7rem;border-radius:8px;cursor:pointer;font-weight:bold;border:1px solid #e2e8f0;background:#fff;color:#4a5568}
      .pending-sale-bar button.sell{background:#d53f8c;color:#fff;border-color:#d53f8c}
      .pending-sale-bar button.deed{background:#2f855a;color:#fff;border-color:#2f855a}
      .deed-ov{position:fixed;inset:0;z-index:99999;background:rgba(28,12,24,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;overflow-y:auto}
      .deed-card{width:100%;max-width:390px;background:linear-gradient(160deg,#fff5f7 0%,#fff9ec 55%,#ffe4e9 100%);border:4px double #b83280;border-radius:18px;padding:16px 15px;color:#4a1c31;box-shadow:0 16px 40px rgba(0,0,0,.45);position:relative;overflow:hidden}
      .deed-card.sell{background:linear-gradient(160deg,#f0fff4 0%,#fffff0 60%,#e6fffa 100%);border-color:#2c7a7b;color:#1b4332}
      .deed-title{text-align:center;font-weight:bold;font-size:.96rem;letter-spacing:.4px;color:#b83280;border-bottom:1.5px dashed #f687b3;padding-bottom:8px;margin-bottom:10px}
      .deed-card.sell .deed-title{color:#2c7a7b;border-color:#81e6d9}
      .deed-row{font-size:.8rem;line-height:1.45;margin-bottom:5px;display:flex;justify-content:space-between;gap:8px}
      .deed-row b{text-align:right;word-break:break-word}
      .deed-note{margin:8px 0;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.78);border:1px dashed #d69e2e;font-size:.8rem;font-style:italic;text-align:center}
      .deed-stamp{position:absolute;right:14px;bottom:68px;border:3px solid #e53e3e;color:#e53e3e;font-weight:900;font-size:.85rem;padding:6px 10px;border-radius:10px;transform:rotate(-16deg) scale(2.4);opacity:0;pointer-events:none;background:rgba(255,255,255,.65);letter-spacing:1px}
      .deed-stamp.on{animation:deedStamp .38s cubic-bezier(.18,1.5,.38,1) forwards}
      @keyframes deedStamp{0%{transform:rotate(-16deg) scale(2.6);opacity:0}70%{transform:rotate(-16deg) scale(.92);opacity:1}100%{transform:rotate(-16deg) scale(1);opacity:.95}}
      @keyframes deedConf{to{transform:translateY(110vh) rotate(560deg)}}
      .deed-conf{position:fixed;top:-28px;pointer-events:none;z-index:100000;animation:deedConf linear forwards}
      .cert-mini{background:linear-gradient(135deg,#fff5f7,#fffaf0);border:1.5px solid #fbb6ce;border-radius:12px;padding:10px;color:#4a1c31;font-size:.78rem;line-height:1.45}
      .cert-mini.sell{background:linear-gradient(135deg,#f0fff4,#fffff0);border-color:#81e6d9;color:#1b4332}
      .mxh-pick-row{display:flex;gap:8px;align-items:center;padding:8px;border:1.5px solid #e2e8f0;border-radius:12px;background:#fff;cursor:pointer;color:#2d3748}
      .mxh-pick-row.on{border-color:#d53f8c;background:#fff5f7}
    `;
    document.head.appendChild(st);
  })();

  // ---------- AI Helper (Gemini, tách biệt nhân vật trong truyện) ----------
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
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    if (firstObj >= 0 && lastObj > firstObj) {
      try { return JSON.parse(cleaned.slice(firstObj, lastObj + 1)); } catch (e) {}
    }
    try { return JSON.parse(cleaned); } catch (e) { return null; }
  }

  // ---------- Offline Fallbacks cho NPC người mua ----------
  const FALLBACK_NAMES = [
    ['Anh Tuấn BĐS', '🕴️', 'Môi giới nhà đất', 'lanh lợi, thích ép giá nhưng chốt rất nhanh nếu thấy kèo thơm'],
    ['Chị Hà & Anh Minh', '👨‍👩‍👧', 'Vợ chồng trẻ', 'tìm tổ ấm lâu dài, thích nhà sáng thoáng và xin bớt chút lộc'],
    ['Chú Hùng Đầu Tư', '🧑‍💼', 'Nhà đầu tư BĐS', 'ít nói, tính toán kỹ, mua nhanh nếu giá hợp lý'],
    ['Bé Linh Mê Nhà', '👩‍💻', 'Nhân viên văn phòng', 'nhiệt tình, hỏi kỹ nội thất và hàng xóm, dễ thương'],
    ['Cô Mai Phong Thủy', '🧓', 'Khách mua ở thực', 'kỹ tính hướng nhà, thích thương lượng lấy hên'],
    ['Anh Khoa Đại Gia', '😎', 'Chủ doanh nghiệp', 'thoáng tay, thích chốt lẹ, không thích kỳ kèo lâu'],
    ['Bạn Nam Xem Dạo', '🧢', 'Khách hỏi thăm', 'vui tính, thích mặc cả hài hước']
  ];
  const FALLBACK_CMTS = [
    ['Anh Long Môi Giới', '🕵️', 'Nhà đẹp quá chủ thớt ơi, có thương lượng thêm không ạ?'],
    ['Chị Thảo', '🙋‍♀️', 'Khu này ở thích lắm nè, chúc chủ nhà mau chốt đơn!'],
    ['Chú Bảy Hàng Xóm', '👴', 'Mặt tiền thoáng ghê, giá này ai nhanh tay là hốt được.'],
    ['Khánh Nhi', '💁‍♀️', 'Ước gì đủ lúa để chốt luôn căn này 😭'],
    ['Minh Quân BĐS', '📊', 'Inbox em giá nét nhất nhé, bên em có khách đang tìm đúng khu này!']
  ];

  function fallbackBuyers(post, count) {
    const pool = FALLBACK_NAMES.slice().sort(() => Math.random() - 0.5).slice(0, count || 3);
    const ask = post.askPrice || post.marketPrice;
    const mkt = post.marketPrice || ask;
    return pool.map(([name, avatar, job, personality], idx) => {
      const ratio = idx === 0 ? 0.78 : idx === 1 ? 0.88 : 0.94;
      const offer = round1m(Math.min(ask, mkt * (ratio + Math.random() * 0.08)));
      const maxBudget = round1m(Math.max(offer, mkt * (0.9 + Math.random() * 0.16)));
      const openers = [
        `Chào bạn, mình thấy bài rao căn "${post.title}". Nhà còn không? Mình gửi ${short(offer)} chốt sớm nhé!`,
        `Mình là ${name} (${job}). Đọc bài thấy nhà khá ổn, cho mình trả ${short(offer)} có được không bạn?`,
        `Alo chủ nhà ơi, căn ở ${post.loc || 'khu này'} còn bán không? Mình thiện chí mua thật, giá ${short(offer)} ok không?`
      ];
      return {
        id: uid('t'),
        buyerName: name,
        avatar,
        job,
        personality,
        offer,
        maxBudget,
        status: 'chatting',
        unread: true,
        messages: [{ sender: 'npc', text: openers[idx % openers.length], offer, ts: now() + idx }]
      };
    });
  }

  function fallbackComments() {
    return FALLBACK_CMTS.slice().sort(() => Math.random() - 0.5).slice(0, 3).map(([name, avatar, text], i) => ({
      id: uid('c'), name, avatar, text, ts: now() + i
    }));
  }

  // ---------- Sinh NPC người mua & bình luận bằng AI ----------
  async function generateListingActivity(post, isBump) {
    const forbidden = storyCharNames();
    const ask = post.askPrice, mkt = post.marketPrice;
    const diffPct = Math.round(((ask - mkt) / Math.max(1, mkt)) * 100);
    const existingBuyers = (post.threads || []).map(t => t.buyerName).join(', ');
    const prompt = `Bạn tạo dữ liệu giả lập cho một mạng xã hội chợ mua bán nhà đất Việt Nam.
TẤT CẢ người bình luận và khách nhắn tin mua nhà PHẢI LÀ NGƯỜI LẠ BÊN NGOÀI (dân mua nhà, môi giới, vợ chồng trẻ, nhà đầu tư...), TUYỆT ĐỐI KHÔNG PHẢI nhân vật trong truyện.
${forbidden.length ? `TUYỆT ĐỐI KHÔNG dùng các tên sau: ${forbidden.join(', ')}.` : ''}
${existingBuyers ? `Không lặp lại tên đã có: ${existingBuyers}.` : ''}

[BÀI ĐĂNG RAO BÁN]
- Tên nhà: ${post.title}
- Khu vực: ${post.loc || 'Trung tâm thành phố'}
- Đặc điểm: ${post.variants || 'Nhà đẹp, sẵn sàng bàn giao'}
- Lời rao: ${post.caption || 'Cần bán nhà chính chủ'}
- Giá chủ nhà rao: ${fmtMoney(ask)} (${diffPct > 0 ? 'cao hơn thị trường ' + diffPct + '%' : diffPct < 0 ? 'rẻ hơn thị trường ' + Math.abs(diffPct) + '%' : 'ngang giá thị trường'})
- Giá thị trường ước tính: ${fmtMoney(mkt)}

Trả về DUY NHẤT JSON hợp lệ (không giải thích thêm):
{
  "comments": [
    {"name":"tên người Việt đời thường","avatar":"1 emoji","text":"bình luận tự nhiên dưới bài đăng"}
  ],
  "buyers": [
    {
      "name":"tên khách mua Việt Nam","avatar":"1 emoji","job":"nghề nghiệp ngắn","personality":"tính cách mua nhà 1 câu ngắn",
      "offer": ${round1m(mkt * 0.85)},
      "maxBudget": ${round1m(mkt * 1.02)},
      "firstMsg":"tin nhắn DM mở đầu hỏi mua và trả giá tự nhiên kiểu người Việt nhắn online"
    }
  ]
}
Yêu cầu: ${isBump ? '1-2 comments và 2 buyers mới (đa dạng tính cách: ép giá/thiện chí/hài hước).' : '3 comments và 3 buyers đa dạng (1 cò đất ép giá, 1 người mua ở thật thiện chí, 1 khách thú vị/hài hước hoặc sộp).'}
offer và maxBudget là số nguyên VNĐ hợp lý quanh mức giá thị trường (không vượt quá ${fmtMoney(Math.round(ask * 1.1))}).`;

    const raw = await aiText(prompt);
    const data = parseJson(raw);
    const forbiddenLo = forbidden.map(n => n.toLowerCase());
    const badName = (n) => !n || forbiddenLo.some(f => f && String(n).toLowerCase().includes(f));

    let cmts = [];
    if (data && Array.isArray(data.comments)) {
      cmts = data.comments.filter(c => c && c.text && !badName(c.name)).slice(0, 4).map(c => ({
        id: uid('c'),
        name: String(c.name).slice(0, 40),
        avatar: String(c.avatar || '🙂').slice(0, 4),
        text: String(c.text).slice(0, 260),
        ts: now()
      }));
    }
    if (!cmts.length && !isBump) cmts = fallbackComments();

    let buyers = [];
    if (data && Array.isArray(data.buyers)) {
      buyers = data.buyers.filter(b => b && b.firstMsg && !badName(b.name)).slice(0, 4).map(b => {
        const off = round1m(Math.max(mkt * 0.55, Math.min(ask * 1.1, Number(b.offer) || mkt * 0.85)));
        const maxB = round1m(Math.max(off, Math.min(ask * 1.15, Number(b.maxBudget) || mkt * 1.02)));
        return {
          id: uid('t'),
          buyerName: String(b.name).slice(0, 40),
          avatar: String(b.avatar || '🧑').slice(0, 4),
          job: String(b.job || 'Khách mua nhà').slice(0, 40),
          personality: String(b.personality || 'thiện chí, thích thương lượng').slice(0, 120),
          offer: off,
          maxBudget: maxB,
          status: 'chatting',
          unread: true,
          messages: [{ sender: 'npc', text: String(b.firstMsg).slice(0, 320), offer: off, ts: now() }]
        };
      });
    }
    if (!buyers.length) buyers = fallbackBuyers(post, isBump ? 2 : 3);

    post.comments = (post.comments || []).concat(cmts);
    post.threads = (post.threads || []).concat(buyers);
    post.likes = (post.likes || 0) + Math.floor(Math.random() * 14) + 5;
    save();
    paintBadges();
    if (isMxhOpen()) renderMxh();
  }

  async function replyAsBuyer(post, thread, userMsg) {
    const history = (thread.messages || []).slice(-10).map(m =>
      m.sender === 'me' ? `Chủ nhà: ${m.text}` : m.sender === 'npc' ? `${thread.buyerName}: ${m.text}${m.offer ? ' (trả giá ' + fmtMoney(m.offer) + ')' : ''}` : ''
    ).filter(Boolean).join('\n');

    const prompt = `Bạn nhập vai một KHÁCH MUA NHÀ NGOÀI ĐỜI (người lạ trên mạng xã hội chợ nhà đất Việt Nam, KHÔNG PHẢI nhân vật trong truyện).
- Tên: ${thread.buyerName} (${thread.job})
- Tính cách: ${thread.personality}
- Ngân sách tối đa thực sự có thể trả: ${fmtMoney(thread.maxBudget)}
- Giá đang trả hiện tại: ${fmtMoney(thread.offer)}
- Nhà đang xem: "${post.title}" tại ${post.loc || 'trung tâm'} (${post.variants || 'đầy đủ'})
- Giá chủ nhà rao: ${fmtMoney(post.askPrice)}
- Giá thị trường ước tính: ${fmtMoney(post.marketPrice)}

[LỊCH SỬ CHAT]
${history}
Chủ nhà: ${userMsg}

Hãy phản hồi tự nhiên, ngắn gọn (1-3 câu kiểu nhắn tin DM Việt Nam) và quyết định giá mới.
Trả về DUY NHẤT JSON hợp lệ:
{
  "reply": "lời nhắn của bạn",
  "offer": số nguyên VNĐ (bằng hoặc thay đổi so với giá hiện tại, KHÔNG vượt quá ${thread.maxBudget}),
  "status": "chatting" | "accepted" | "walked"
}
Quy tắc:
- Nếu chủ nhà đồng ý giá hiện tại hoặc đưa mức <= maxBudget hợp lý -> set "status":"accepted" và offer là mức chốt.
- Nếu chủ nhà quá cứng rắn/chửi bới/đòi cao hơn nhiều so với maxBudget -> có thể "status":"walked" (rút lui lịch sự hoặc hơi hụt hẫng).
- Còn lại -> "status":"chatting", có thể nhích giá lên chút nếu chủ nhà thuyết phục khéo.`;

    const raw = await aiText(prompt);
    const data = parseJson(raw);
    if (data && data.reply) {
      let nextOffer = round1m(Number(data.offer) || thread.offer);
      nextOffer = Math.max(round1m(post.marketPrice * 0.5), Math.min(round1m(thread.maxBudget * 1.05), nextOffer));
      const status = ['chatting', 'accepted', 'walked'].includes(data.status) ? data.status : 'chatting';
      return { reply: String(data.reply).slice(0, 360), offer: nextOffer, status };
    }

    // Fallback offline nếu không có API key
    const numMatch = userMsg.toLowerCase().match(/(\d+(?:[.,]\d+)?)\s*(ty|tỷ|t|trieu|triệu|tr)?/);
    const low = userMsg.toLowerCase();
    let parsedPrice = 0;
    if (numMatch) {
      const val = parseFloat(numMatch[1].replace(',', '.'));
      const unit = numMatch[2] || '';
      if (/^t/.test(unit) && !/tr/.test(unit)) parsedPrice = val * 1e9;
      else if (/tr/.test(unit)) parsedPrice = val * 1e6;
      else if (val >= 1000) parsedPrice = val * 1e6;
    }
    if (/ok|chốt|đồng ý|bán luôn|được/.test(low) && !parsedPrice) {
      return { reply: `Tuyệt quá! Mình chốt ${short(thread.offer)} luôn nha. Chủ nhà bấm nút Chốt bán để mình chuyển tiền liền!`, offer: thread.offer, status: 'accepted' };
    }
    if (/không bán|biến|thôi|hủy|đắt/.test(low) && /không|thôi|biến|hủy/.test(low)) {
      return { reply: 'Dạ vậy thôi ạ, chúc chủ nhà sớm tìm được khách khác nha!', offer: thread.offer, status: 'walked' };
    }
    if (parsedPrice > 0) {
      const want = round1m(parsedPrice);
      if (want <= thread.maxBudget) {
        return { reply: `Ok bạn thiện chí quá, mình chốt giá ${short(want)} luôn nhé! Bấm Chốt bán đi bạn.`, offer: want, status: 'accepted' };
      }
      const mid = round1m(Math.min(thread.maxBudget, (thread.offer + want) / 2));
      if (mid > thread.offer) {
        return { reply: `${short(want)} hơi căng với mình chút 😅 Mình cố thêm lên ${short(mid)} nha, chốt được không bạn?`, offer: mid, status: 'chatting' };
      }
      return { reply: `Giá ${short(want)} vượt túi tiền mình mất rồi, mình chỉ lên tối đa được ${short(thread.maxBudget)} thôi à.`, offer: thread.maxBudget, status: 'chatting' };
    }
    const bump = thread.offer < thread.maxBudget ? round1m(Math.min(thread.maxBudget, thread.offer * 1.04)) : thread.offer;
    if (bump > thread.offer) {
      return { reply: `Nghe bạn nói cũng có lý đó. Mình nhích lên ${short(bump)} nhé, bạn xem ok chưa?`, offer: bump, status: 'chatting' };
    }
    return { reply: `Mình thích căn này thật mà ${short(thread.offer)} là kịch trần của mình rồi. Nếu bạn chốt được thì bấm Chốt bán nha!`, offer: thread.offer, status: 'chatting' };
  }

  // ---------- Badge chưa đọc ----------
  function unreadCount() {
    const m = ensureMxh();
    let n = 0;
    m.posts.forEach(p => {
      if (p.status !== 'active') return;
      (p.threads || []).forEach(t => { if (t.unread && t.status !== 'walked') n++; });
    });
    return n;
  }

  function paintBadges() {
    const n = unreadCount();
    document.querySelectorAll('.mxh-unread-badge').forEach(el => {
      if (n > 0) { el.textContent = n > 9 ? '9+' : String(n); el.style.display = 'flex'; }
      else el.style.display = 'none';
    });
    const tabDot = $('mxh-tab-inbox-badge');
    if (tabDot) tabDot.textContent = n > 0 ? ` (${n})` : '';
  }

  // ---------- Helper thu tiền thuê & xóa/cập nhật nhà ----------
  function collectHouseRentIfAny(it) {
    if (!it || !it.rented) return 0;
    let p = 0;
    try { p = typeof rentOf === 'function' ? rentOf(it) : 0; } catch (e) {}
    if (p > 0) S().walletBalance = (S().walletBalance || 0) + p;
    it.rented = false; it.rentLast = null;
    return p;
  }

  function removeOneHouseUnit(it) {
    const inv = S().inventory || [];
    const idx = inv.findIndex(x => x.uniqueId === it.uniqueId);
    if (idx < 0) return { removedAll: true, rentCollected: 0 };
    const rentCollected = collectHouseRentIfAny(it);
    const have = it.qty || 1;
    let removedAll = false;
    if (have > 1) {
      const unitBase = singleBaseCost(it);
      it.qty = have - 1;
      it.rentBase = unitBase * it.qty;
      it.name = `${estateBase(it)} (x${it.qty})${estateLoc(it) ? ' | Vị trí: ' + estateLoc(it) : ''}`;
      delete it.listedPostId;
    } else {
      inv.splice(idx, 1);
      removedAll = true;
      if (S().mainHouseUid === it.uniqueId) {
        const next = estates()[0];
        S().mainHouseUid = next ? next.uniqueId : null;
      }
    }
    if (S().pendingHouseSale && S().pendingHouseSale.houseUid === it.uniqueId) {
      S().pendingHouseSale = null;
    }
    return { removedAll, rentCollected };
  }

  function closeListingForHouse(houseUid, reason) {
    const m = ensureMxh();
    m.posts.forEach(p => {
      if (p.houseUid === houseUid && p.status === 'active') {
        p.status = 'closed';
        p.closeReason = reason || 'Đã ngừng bán';
        (p.threads || []).forEach(t => { if (t.status === 'chatting') { t.status = 'walked'; t.unread = false; } });
      }
    });
  }

  // ---------- Confetti ----------
  function burstConfetti(emojis) {
    const list = emojis || ['🎉', '✨', '💖', '🎊', '⭐'];
    for (let i = 0; i < 30; i++) {
      const el = document.createElement('span');
      el.className = 'deed-conf';
      el.textContent = list[i % list.length];
      el.style.left = (Math.random() * 100) + '%';
      el.style.fontSize = (16 + Math.random() * 16) + 'px';
      el.style.animationDuration = (2 + Math.random() * 2) + 's';
      el.style.animationDelay = (Math.random() * 0.5) + 's';
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 4600);
    }
  }

  // ---------- Banner bàn chuyện bán nhà trong chat ----------
  function renderPendingBanner() {
    const subChat = $('subview-chat');
    if (!subChat) return;
    let bar = $('pending-house-sale-bar');
    const pend = S().pendingHouseSale;
    const ok = pend && pend.storyId === S().activeStoryId && estateByUid(pend.houseUid);
    if (!ok) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'pending-house-sale-bar';
      bar.className = 'pending-sale-bar';
      const anchor = $('chat-history');
      if (anchor) subChat.insertBefore(bar, anchor);
      else subChat.prepend(bar);
    }
    bar.innerHTML = `<div style="min-width:0;flex:1;">🏠 Đang bàn chuyện bán <b>${esc(pend.houseName)}</b></div>
      <div class="btns">
        <button onclick="MXH.cancelPendingSale()">Giữ nhà</button>
        <button class="deed" onclick="MXH.openDeedFromPending()">🎁 Sang tên</button>
        <button class="sell" onclick="MXH.proceedListFromPending()">📣 Rao bán MXH</button>
      </div>`;
  }

  function startSellHouse(houseUid) {
    const it = estateByUid(houseUid);
    if (!it) return;
    const m = ensureMxh();
    const activePost = m.posts.find(p => p.houseUid === houseUid && p.status === 'active');
    if (activePost) {
      openMxhPost(activePost.id);
      return;
    }
    const resInfos = (it.residents || []).map(charInfoById).filter(Boolean);
    if (!resInfos.length) {
      openListModal(houseUid);
      return;
    }
    // Gom nhân vật đang ở theo truyện
    const byStory = {};
    resInfos.forEach(({ c, s }) => {
      if (!byStory[s.id]) byStory[s.id] = { story: s, chars: [] };
      byStory[s.id].chars.push(c);
    });
    const groups = Object.values(byStory);
    if (groups.length === 1) {
      jumpToChatForSale(it, groups[0].story, groups[0].chars);
    } else {
      ensureModal('mxh-pick-story-sale', '🏠 Bàn chuyện bán nhà ở truyện nào?', (body) => {
        body.innerHTML = groups.map((g, i) => `
          <button class="btn btn-outline" style="justify-content:space-between;padding:10px 12px;text-align:left;" onclick="MXH._pickSaleStory(${i})">
            <span>${esc(g.story.title || 'Truyện')}</span>
            <small>${g.chars.map(c => esc(c.name)).join(', ')}</small>
          </button>`).join('');
        window.__mxhSaleGroups = { it, groups };
      });
    }
  }

  function jumpToChatForSale(it, story, chars) {
    const mkt = marketPriceOf(it);
    const names = chars.map(c => c.name).join(', ');
    const me = meName(story);
    S().pendingHouseSale = {
      houseUid: it.uniqueId,
      storyId: story.id,
      houseName: estateTitleClean(it),
      residentIds: chars.map(c => c.id),
      marketPrice: mkt
    };
    save();
    if (typeof closeAllFs === 'function') closeAllFs();
    if (typeof openStoryDetail === 'function') openStoryDetail(story.id);
    renderPendingBanner();
    const locTxt = estateLoc(it) ? ` ở ${estateLoc(it)}` : '';
    window.__nextHint = `${me} đang cân nhắc rao bán căn "${estateTitleClean(it)}"${locTxt} (giá thị trường ước tính ${fmtMoney(mkt)}) — cũng là nơi ${names} đang sống chung. Hãy để ${names} phản ứng tự nhiên theo tính cách (bất ngờ, tiếc nuối, cản lại, đòi góp tiền/giữ nhà, hỏi lý do hoặc ủng hộ đổi nhà mới). Không nhắc đến điểm số hay nút bấm.`;
    const msg = `[${me} ngồi xuống ngập ngừng nói với ${names} về ý định rao bán căn "${estateTitleClean(it)}"${locTxt}.]`;
    setTimeout(() => {
      if (typeof sendMessage === 'function') sendMessage(msg);
    }, 120);
  }

  // ---------- Modal Helper ----------
  function ensureModal(id, title, buildFn) {
    let m = $(id);
    if (!m) {
      m = document.createElement('div');
      m.id = id;
      m.className = 'modal';
      m.innerHTML = `<div class="modal-content" style="max-height:88vh;overflow-y:auto;">
        <div class="modal-header"><h3 class="mxh-mtitle" style="font-size:.98rem;color:var(--app-dark-green);"></h3><button class="btn btn-outline" onclick="closeModal('${id}')">✖</button></div>
        <div class="mxh-mbody" style="display:flex;flex-direction:column;gap:8px;"></div>
      </div>`;
      document.body.appendChild(m);
    }
    m.querySelector('.mxh-mtitle').textContent = title;
    const body = m.querySelector('.mxh-mbody');
    body.innerHTML = '';
    buildFn(body, m);
    if (typeof openModal === 'function') openModal(id); else m.classList.add('active');
  }

  // ---------- Modal Đăng tin rao bán lên MXH ----------
  let listDraft = null;
  function openListModal(houseUid) {
    const it = estateByUid(houseUid);
    if (!it) return;
    const mkt = marketPriceOf(it);
    const delta = Math.round(marketDeltaToday(it) * 100);
    const res = (it.residents || []).map(charInfoById).filter(Boolean).map(x => x.c.name);
    const isMain = S().mainHouseUid === it.uniqueId;
    const thumb = estateThumb(it);
    listDraft = { houseUid, askPrice: mkt, marketPrice: mkt };

    ensureModal('mxh-list-modal', '📣 Rao bán nhà lên MXH', (body) => {
      body.innerHTML = `
        ${thumb ? `<img src="${thumb}" class="mxh-img" alt="">` : ''}
        <div style="font-weight:bold;font-size:.92rem;color:#2d3748;">${esc(estateBase(it))}</div>
        <div style="font-size:.76rem;color:#718096;">${estateLoc(it) ? '📍 ' + esc(estateLoc(it)) + ' · ' : ''}${esc(estateVarsText(it) || 'Sẵn sàng bàn giao')}</div>
        <div style="background:#f0fff4;border:1px solid #9ae6b4;border-radius:10px;padding:7px 10px;font-size:.78rem;color:#22543d;">
          📊 Giá thị trường hôm nay: <b>${fmtMoney(mkt)}</b> (${delta > 0 ? '🔥 đang sốt +' + delta + '%' : delta < 0 ? '❄️ trầm lắng ' + delta + '%' : 'ổn định'})
        </div>
        ${res.length ? `<div style="background:#fff5f5;border:1px solid #feb2b2;border-radius:10px;padding:7px 10px;font-size:.76rem;color:#9b2c2c;">⚠️ Đăng bán sẽ tạm đưa <b>${esc(res.join(', '))}</b> ra khỏi căn nhà này.</div>` : ''}
        ${it.rented ? `<div style="background:#fffaf0;border:1px solid #fbd38d;border-radius:10px;padding:7px 10px;font-size:.76rem;color:#975a16;">🏷️ Nhà đang cho thuê — khi chốt bán sẽ tự thu nốt tiền thuê còn dồn.</div>` : ''}
        ${isMain ? `<div style="background:#ebf8ff;border:1px solid #90cdf4;border-radius:10px;padding:7px 10px;font-size:.76rem;color:#2b6cb0;">⭐ Đây đang là nhà chính — bán xong app sẽ tự chọn nhà khác (nếu còn).</div>` : ''}
        <div class="form-group">
          <label style="font-size:.82rem;">💰 Giá rao bán (VNĐ):</label>
          <input type="number" id="mxh-ask-input" value="${mkt}" step="10000000" oninput="MXH._updateListHint()">
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px;">
            <button type="button" class="mxh-chip" onclick="MXH._setAskMult(0.9)">-10% bay nhanh</button>
            <button type="button" class="mxh-chip" onclick="MXH._setAskMult(1)">Đúng thị trường</button>
            <button type="button" class="mxh-chip" onclick="MXH._setAskMult(1.1)">+10% thương lượng</button>
            <button type="button" class="mxh-chip" onclick="MXH._setAskMult(1.2)">+20% thách giá</button>
          </div>
          <div id="mxh-ask-hint" style="font-size:.74rem;color:#d53f8c;margin-top:3px;"></div>
        </div>
        <div class="form-group">
          <label style="font-size:.82rem;">📝 Lời rao trên MXH:</label>
          <textarea id="mxh-caption-input" rows="3" placeholder="Mô tả điểm cộng của căn nhà..." style="width:100%;box-sizing:border-box;padding:8px;border-radius:10px;border:1.5px solid #cbd5e0;font-size:.84rem;">Chính chủ cần bán gấp căn này, nhà đẹp sáng thoáng, dọn vào ở ngay. Có thương lượng nhẹ cho khách thiện chí!</textarea>
        </div>
        <button class="btn btn-pink" style="width:100%;padding:10px;" onclick="MXH.publishListing()">🚀 Đăng tin lên MXH & Đợi khách nhắn</button>`;
      updateListHint();
    });
  }

  function setAskMult(mult) {
    if (!listDraft) return;
    const inp = $('mxh-ask-input');
    if (inp) inp.value = round1m(listDraft.marketPrice * mult);
    updateListHint();
  }

  function updateListHint() {
    if (!listDraft) return;
    const inp = $('mxh-ask-input'), hint = $('mxh-ask-hint');
    if (!inp || !hint) return;
    const ask = Math.max(1000000, Number(inp.value) || 0);
    const pct = Math.round(((ask - listDraft.marketPrice) / Math.max(1, listDraft.marketPrice)) * 100);
    hint.textContent = pct <= -8 ? `Giá mềm (${pct}%) — rất dễ hút khách chốt lẹ!` : pct >= 15 ? `Hơi chát (+${pct}%) — khách dễ ép giá hoặc lướt qua.` : `Mức giá ${short(ask)} (${pct >= 0 ? '+' : ''}${pct}% so với thị trường).`;
  }

  async function publishListing() {
    if (!listDraft) return;
    const it = estateByUid(listDraft.houseUid);
    if (!it) return;
    const ask = round1m(Number(($('mxh-ask-input') || {}).value) || listDraft.marketPrice);
    const caption = String(($('mxh-caption-input') || {}).value || '').trim() || 'Chính chủ bán nhà đẹp, giá thương lượng!';
    const hadResidents = (it.residents || []).length > 0;
    if (hadResidents) it.residents = [];
    if (S().pendingHouseSale && S().pendingHouseSale.houseUid === it.uniqueId) S().pendingHouseSale = null;

    const post = {
      id: uid('p'),
      houseUid: it.uniqueId,
      houseId: it.id,
      title: estateBase(it),
      loc: estateLoc(it),
      variants: estateVarsText(it),
      thumb: estateThumb(it),
      askPrice: ask,
      marketPrice: listDraft.marketPrice,
      caption,
      status: 'active',
      soldPrice: 0,
      buyerName: '',
      createdAt: now(),
      soldAt: 0,
      likes: Math.floor(Math.random() * 10) + 3,
      liked: false,
      comments: [],
      threads: [],
      loading: true
    };
    const m = ensureMxh();
    m.posts.unshift(post);
    it.listedPostId = post.id;
    save();
    if (typeof closeModal === 'function') closeModal('mxh-list-modal');
    mxhTab = 'feed';
    mxhActiveThread = null;
    if (typeof openFs === 'function') openFs('mxh');
    refreshAll();

    try {
      await generateListingActivity(post, false);
    } finally {
      post.loading = false;
      save();
      paintBadges();
      if (isMxhOpen()) renderMxh();
    }
  }

  // ---------- MXH UI (fs-mxh) ----------
  let mxhTab = 'social'; // 'social' | 'feed' | 'inbox' | 'certs'
  let mxhActiveThread = null; // { postId, threadId }
  let mxhSending = false;

  const isMxhOpen = () => {
    const el = $('fs-mxh');
    return !!(el && el.classList.contains('active'));
  };

  function openMxhPost(postId) {
    mxhTab = 'feed';
    mxhActiveThread = null;
    if (typeof openFs === 'function') openFs('mxh');
    renderMxh();
    setTimeout(() => {
      const card = $('mxh-post-' + postId);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }

  function openMxhThread(postId, threadId) {
    const m = ensureMxh();
    const post = m.posts.find(p => p.id === postId);
    const th = post && (post.threads || []).find(t => t.id === threadId);
    if (!th) return;
    th.unread = false;
    mxhTab = 'inbox';
    mxhActiveThread = { postId, threadId };
    save();
    paintBadges();
    renderMxh();
    setTimeout(() => {
      const box = $('mxh-dm-msgs');
      if (box) box.scrollTop = box.scrollHeight;
    }, 40);
  }

  function renderMxh() {
    const root = $('mxh-root');
    if (!root) return;
    paintBadges();
    const m = ensureMxh();

    if (mxhTab === 'inbox' && mxhActiveThread) {
      const post = m.posts.find(p => p.id === mxhActiveThread.postId);
      const th = post && (post.threads || []).find(t => t.id === mxhActiveThread.threadId);
      if (post && th) {
        renderDmView(root, post, th);
        return;
      }
      mxhActiveThread = null;
    }

    const tabsHtml = `<div class="mxh-tabs">
      <button class="mxh-tab ${mxhTab === 'social' ? 'on' : ''}" onclick="MXH.tab('social')">📰 Bảng tin</button>
      <button class="mxh-tab ${mxhTab === 'feed' ? 'on' : ''}" onclick="MXH.tab('feed')">🏘️ Chợ Nhà</button>
      <button class="mxh-tab ${mxhTab === 'inbox' ? 'on' : ''}" onclick="MXH.tab('inbox')">💬 Khách mua<span id="mxh-tab-inbox-badge">${unreadCount() ? ' (' + unreadCount() + ')' : ''}</span></button>
      <button class="mxh-tab ${mxhTab === 'certs' ? 'on' : ''}" onclick="MXH.tab('certs')">📜 Sổ</button>
    </div>`;

    let bodyHtml = '';
    if (mxhTab === 'social') {
      const feedHtml = (window.StoryMXH && typeof window.StoryMXH.buildFeedHtml === 'function')
        ? window.StoryMXH.buildFeedHtml(true)
        : '<div class="life-card" style="text-align:center;color:#718096;">Đang tải bảng tin...</div>';
      bodyHtml = `<div id="smxh-embedded-root" style="display:flex;flex-direction:column;gap:12px;">${feedHtml}</div>`;
    } else if (mxhTab === 'feed') bodyHtml = renderFeedHtml(m);
    else if (mxhTab === 'inbox') bodyHtml = renderInboxHtml(m);
    else bodyHtml = renderCertsHtml(m);

    root.innerHTML = tabsHtml + `<div class="fs-body" style="padding:12px;gap:12px;">${bodyHtml}</div>`;
  }

  function renderFeedHtml(m) {
    const avail = estates().filter(it => !m.posts.some(p => p.houseUid === it.uniqueId && p.status === 'active'));
    const topCta = `<div class="life-card" style="gap:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-weight:bold;font-size:.9rem;color:var(--app-dark-green);">🏘️ Chợ Nhà TeeFeed</div>
          <div style="font-size:.73rem;color:#718096;">Rao bán để NPC người mua bên ngoài vào bình luận & trả giá.</div>
        </div>
        ${avail.length ? `<button class="btn btn-pink" style="padding:6px 10px;font-size:.74rem;white-space:nowrap;" onclick="MXH.openPickHouseToSell()">+ Đăng tin</button>` : ''}
      </div>
    </div>`;

    if (!m.posts.length) {
      return topCta + `<div class="life-card" style="text-align:center;color:#718096;font-size:.84rem;line-height:1.6;">
        Chưa có bài rao bán nào.<br>${avail.length ? 'Bấm <b>+ Đăng tin</b> hoặc vào <b>Cuộc Sống → Nhà</b> chọn căn muốn rao bán!' : 'Hãy mua một căn nhà ở Teemall trước nhé.'}
      </div>`;
    }

    const cards = m.posts.map(p => {
      const threads = p.threads || [];
      const unr = threads.filter(t => t.unread && t.status !== 'walked').length;
      const pct = Math.round(((p.askPrice - p.marketPrice) / Math.max(1, p.marketPrice)) * 100);
      const statusBadge = p.status === 'sold'
        ? `<span class="mxh-status sold">ĐÃ BÁN · ${short(p.soldPrice)}</span>`
        : p.status === 'closed'
          ? `<span class="mxh-status closed">Đã gỡ</span>`
          : `<span class="mxh-status active">Đang rao</span>`;
      const cmtsHtml = (p.comments || []).map(c => `
        <div class="mxh-cmt">
          <div class="mxh-av" style="width:26px;height:26px;font-size:.85rem;">${esc(c.avatar || '🙂')}</div>
          <div class="b"><b>${esc(c.name)}</b> <span style="color:#a0aec0;font-size:.66rem;">· người xem</span><br>${esc(c.text)}</div>
        </div>`).join('');
      return `<div class="mxh-post" id="mxh-post-${p.id}">
        <div class="mxh-post-head">
          <div class="mxh-av">🏠</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:bold;font-size:.86rem;">Bạn (Chính chủ)</div>
            <div style="font-size:.7rem;color:#a0aec0;">${timeAgoShort(p.createdAt)}${p.loc ? ' · 📍 ' + esc(p.loc) : ''}</div>
          </div>
          ${statusBadge}
        </div>
        <div style="font-size:.84rem;line-height:1.45;">${esc(p.caption)}</div>
        ${p.thumb ? `<img src="${p.thumb}" class="mxh-img" alt="">` : ''}
        <div style="font-weight:bold;font-size:.9rem;">${esc(p.title)}</div>
        ${p.variants ? `<div style="font-size:.74rem;color:#718096;margin-top:-4px;">${esc(p.variants)}</div>` : ''}
        <div class="mxh-price-row">
          <span class="mxh-price">${short(p.askPrice)}</span>
          <span class="mxh-mkt">${pct > 0 ? '+' + pct + '% thị trường' : pct < 0 ? pct + '% thị trường' : 'ngang thị trường'}</span>
          ${p.status === 'sold' && p.buyerName ? `<span style="font-size:.72rem;color:#2c7a7b;">· Bán cho <b>${esc(p.buyerName)}</b></span>` : ''}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button class="btn btn-outline" style="padding:5px 10px;font-size:.74rem;" onclick="MXH.toggleLike('${p.id}')">${p.liked ? '❤️' : '🤍'} ${p.likes || 0}</button>
          <button class="btn btn-pink" style="padding:5px 10px;font-size:.74rem;" onclick="MXH.openPostInbox('${p.id}')">💬 Tin nhắn (${threads.length}${unr ? ' · ' + unr + ' mới' : ''})</button>
          ${p.status === 'active' ? `
            <button class="btn btn-outline" style="padding:5px 10px;font-size:.74rem;" onclick="MXH.bumpPost('${p.id}')" ${p.loading ? 'disabled' : ''}>${p.loading ? '⏳ Đang chờ...' : '📣 Đẩy bài'}</button>
            <button class="btn btn-outline" style="padding:5px 10px;font-size:.74rem;" onclick="MXH.quickSellPost('${p.id}')">⚡ Bán gấp</button>
            <button class="btn btn-outline" style="padding:5px 10px;font-size:.74rem;color:#e53e3e;border-color:#feb2b2;" onclick="MXH.removePost('${p.id}')">Gỡ tin</button>
          ` : ''}
        </div>
        ${p.loading ? `<div style="font-size:.76rem;color:#d53f8c;background:#fff5f7;border-radius:10px;padding:7px 10px;">⏳ Khách mua trên MXH đang đọc bài và nhắn tin hỏi mua...</div>` : ''}
        ${cmtsHtml ? `<div class="mxh-cmts"><div style="font-size:.7rem;color:#718096;font-weight:bold;">Bình luận trên bài (${(p.comments || []).length})</div>${cmtsHtml}</div>` : ''}
      </div>`;
    }).join('');
    return topCta + cards;
  }

  function renderInboxHtml(m) {
    const rows = [];
    m.posts.forEach(p => {
      (p.threads || []).forEach(t => {
        const last = (t.messages || [])[t.messages.length - 1];
        rows.push({ p, t, lastTs: (last && last.ts) || p.createdAt });
      });
    });
    rows.sort((a, b) => (b.t.unread - a.t.unread) || (b.lastTs - a.lastTs));
    if (!rows.length) {
      return `<div class="life-card" style="text-align:center;color:#718096;font-size:.84rem;line-height:1.6;">
        Chưa có khách mua nào nhắn tin.<br>Hãy đăng tin rao bán một căn nhà ở tab <b>Bảng tin</b> nhé!
      </div>`;
    }
    return rows.map(({ p, t }) => {
      const last = (t.messages || [])[t.messages.length - 1];
      const stTxt = t.status === 'sold' ? '✅ Đã chốt bán' : t.status === 'accepted' ? '🤝 Sẵn sàng chốt' : t.status === 'walked' ? 'Đã rút lui' : `Trả ${short(t.offer)}`;
      const stCol = t.status === 'sold' || t.status === 'accepted' ? '#2c7a7b' : t.status === 'walked' ? '#a0aec0' : '#d53f8c';
      return `<div class="mxh-thread ${t.unread ? 'unread' : ''}" onclick="MXH.openThread('${p.id}','${t.id}')">
        <div class="mxh-av">${esc(t.avatar || '🧑')}</div>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">
            <b style="font-size:.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(t.buyerName)}</b>
            <span style="font-size:.68rem;font-weight:bold;color:${stCol};white-space:nowrap;">${stTxt}</span>
          </div>
          <div style="font-size:.7rem;color:#718096;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(t.job)} · ${esc(p.title)}</div>
          <div style="font-size:.76rem;color:#4a5568;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px;">${t.unread ? '🔴 ' : ''}${esc((last && last.text) || '')}</div>
        </div>
      </div>`;
    }).join('');
  }

  function renderDmView(root, post, th) {
    const canDeal = post.status === 'active' && th.status !== 'walked' && th.status !== 'sold';
    const bubbles = (th.messages || []).map(msg => {
      if (msg.sender === 'system') return `<div class="mxh-bub sys">${esc(msg.text)}</div>`;
      return `<div class="mxh-bub ${msg.sender === 'me' ? 'me' : 'npc'}">${esc(msg.text)}${msg.sender === 'npc' && msg.offer ? `<div style="font-size:.68rem;color:#d53f8c;font-weight:bold;margin-top:3px;">💰 Giá đang trả: ${short(msg.offer)}</div>` : ''}</div>`;
    }).join('');
    root.innerHTML = `<div class="mxh-dm-wrap">
      <div class="mxh-dm-head">
        <button class="btn btn-outline" style="padding:4px 8px;font-size:.76rem;" onclick="MXH.closeThread()">⬅</button>
        <div class="mxh-av" style="width:32px;height:32px;font-size:1rem;">${esc(th.avatar || '🧑')}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-weight:bold;font-size:.84rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(th.buyerName)} <span style="font-weight:normal;font-size:.68rem;color:#718096;">· ${esc(th.job)}</span></div>
          <div style="font-size:.68rem;color:#718096;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(post.title)} · Rao ${short(post.askPrice)}</div>
        </div>
        ${canDeal ? `<button class="btn btn-pink" style="padding:5px 9px;font-size:.72rem;white-space:nowrap;" onclick="MXH.acceptOffer('${post.id}','${th.id}')">✅ Chốt ${short(th.offer)}</button>` : `<span class="mxh-status ${post.status === 'sold' ? 'sold' : 'closed'}">${post.status === 'sold' ? 'Đã bán' : 'Đã đóng'}</span>`}
      </div>
      <div class="mxh-dm-msgs" id="mxh-dm-msgs">${bubbles}${mxhSending ? '<div class="mxh-bub npc" style="opacity:.7;">💬 Đang gõ...</div>' : ''}</div>
      ${canDeal ? `
        <div class="mxh-dm-chips">
          <button class="mxh-chip" onclick="MXH.quickReply('Bớt chút lộc thôi nha, nhà đẹp hướng thoáng lắm!')">Khen nhà giữ giá</button>
          <button class="mxh-chip" onclick="MXH.quickReply('Mình để giá hữu nghị ${short(Math.round((post.askPrice + th.offer) / 2))} chốt luôn nhé?')">Trả giá giữa</button>
          <button class="mxh-chip" onclick="MXH.quickReply('Đúng ${short(post.askPrice)} mình mới bán được bạn ơi.')">Giữ nguyên giá rao</button>
          <button class="mxh-chip" onclick="MXH.quickReply('Ok chốt ${short(th.offer)} luôn bạn nhé!')">Đồng ý chốt</button>
        </div>
        <div class="mxh-dm-bar">
          <input id="mxh-dm-input" type="text" placeholder="Nhắn trả giá với khách mua..." onkeypress="if(event.key==='Enter')MXH.sendDm()">
          <button class="btn btn-pink" style="padding:7px 13px;font-size:.82rem;" onclick="MXH.sendDm()" ${mxhSending ? 'disabled' : ''}>Gửi</button>
        </div>` : `<div style="padding:10px;text-align:center;font-size:.78rem;color:#718096;background:#fff;border-top:1px solid #edf2f7;">${th.status === 'sold' ? '🎉 Bạn đã bán căn nhà này cho ' + esc(th.buyerName) + '!' : post.status === 'sold' ? 'Căn nhà này đã bán cho khách khác.' : 'Cuộc thương lượng đã kết thúc.'}</div>`}
    </div>`;
    setTimeout(() => { const b = $('mxh-dm-msgs'); if (b) b.scrollTop = b.scrollHeight; }, 20);
  }

  function renderCertsHtml(m) {
    if (!m.certs.length) {
      return `<div class="life-card" style="text-align:center;color:#718096;font-size:.84rem;line-height:1.6;">
        Chưa có sổ hồng hay giấy bàn giao nào.<br>Khi <b>tặng nhà (lễ sang tên)</b> hoặc <b>chốt bán nhà</b>, giấy tờ sẽ lưu ở đây làm kỷ niệm!
      </div>`;
    }
    return m.certs.map(c => {
      const isSell = c.type === 'sell';
      return `<div class="cert-mini ${isSell ? 'sell' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <b>${isSell ? '📄 Giấy bàn giao bán nhà' : '📕 Sổ hồng sang tên'}${c.coOwn ? ' (Đứng tên chung)' : ''}</b>
          <span style="font-size:.66rem;opacity:.75;">${esc(c.code)}</span>
        </div>
        <div><b>${esc(c.houseName)}</b>${c.loc ? ' · 📍 ' + esc(c.loc) : ''}</div>
        <div>${esc(c.fromName)} → <b>${esc(c.toName)}</b>${isSell && c.price ? ' · 💰 ' + short(c.price) : ''}</div>
        ${c.note ? `<div style="font-style:italic;margin-top:3px;opacity:.9;">"${esc(c.note)}"</div>` : ''}
        <div style="font-size:.66rem;opacity:.65;margin-top:4px;">${new Date(c.ts).toLocaleString('vi-VN')}</div>
      </div>`;
    }).join('');
  }

  async function sendDm(overrideText) {
    if (mxhSending || !mxhActiveThread) return;
    const m = ensureMxh();
    const post = m.posts.find(p => p.id === mxhActiveThread.postId);
    const th = post && (post.threads || []).find(t => t.id === mxhActiveThread.threadId);
    if (!post || !th || post.status !== 'active') return;
    const inp = $('mxh-dm-input');
    const txt = String(overrideText != null ? overrideText : (inp ? inp.value : '')).trim();
    if (!txt) return;
    if (inp) inp.value = '';
    th.messages.push({ sender: 'me', text: txt, ts: now() });
    mxhSending = true;
    save();
    renderMxh();

    try {
      const res = await replyAsBuyer(post, th, txt);
      th.offer = res.offer;
      th.status = res.status;
      th.messages.push({ sender: 'npc', text: res.reply, offer: res.offer, ts: now() });
      if (res.status === 'accepted') th.messages.push({ sender: 'system', text: `🤝 Khách đã đồng ý mức ${short(res.offer)}! Bấm nút "Chốt" ở góc trên để hoàn tất.`, ts: now() });
      if (res.status === 'walked') th.messages.push({ sender: 'system', text: 'Khách đã rời khỏi cuộc trò chuyện.', ts: now() });
    } finally {
      mxhSending = false;
      save();
      paintBadges();
      if (isMxhOpen()) renderMxh();
    }
  }

  function acceptOffer(postId, threadId) {
    const m = ensureMxh();
    const post = m.posts.find(p => p.id === postId);
    const th = post && (post.threads || []).find(t => t.id === threadId);
    if (!post || !th || post.status !== 'active') return;
    const it = estateByUid(post.houseUid);
    if (!it) return alert('Căn nhà này không còn trong danh sách nhà của bạn.');
    if (!confirm(`Chốt bán "${post.title}" cho ${th.buyerName} với giá ${fmtMoney(th.offer)}?`)) return;

    finalizeSale(post, th.buyerName, th.offer, th);
  }

  function quickSellPost(postId) {
    const m = ensureMxh();
    const post = m.posts.find(p => p.id === postId);
    if (!post || post.status !== 'active') return;
    const it = estateByUid(post.houseUid);
    if (!it) return alert('Căn nhà này không còn trong danh sách nhà của bạn.');
    const quickPrice = round1m(post.marketPrice * 0.78);
    if (!confirm(`Bán gấp "${post.title}" cho công ty thu mua BĐS với giá ${fmtMoney(quickPrice)} (78% giá thị trường)?`)) return;
    finalizeSale(post, 'Công ty BĐS TeeLand', quickPrice, null);
  }

  function finalizeSale(post, buyerName, price, thread) {
    const it = estateByUid(post.houseUid);
    if (!it) return;
    const { rentCollected } = removeOneHouseUnit(it);
    S().walletBalance = (S().walletBalance || 0) + price;
    post.status = 'sold';
    post.soldPrice = price;
    post.buyerName = buyerName;
    post.soldAt = now();
    (post.threads || []).forEach(t => {
      t.unread = false;
      if (thread && t.id === thread.id) {
        t.status = 'sold';
        t.messages.push({ sender: 'system', text: `🎉 Đã chốt bán với giá ${fmtMoney(price)}! Tiền đã vào ví.`, ts: now() });
      } else if (t.status === 'chatting' || t.status === 'accepted') {
        t.status = 'walked';
      }
    });
    const code = 'BG-' + new Date().getFullYear() + '-' + (1000 + Math.floor(Math.random() * 9000));
    const cert = {
      id: uid('cert'), code, type: 'sell',
      houseName: post.title, loc: post.loc,
      fromName: meName(), toName: buyerName,
      price, note: rentCollected > 0 ? `Đã thu kèm tiền thuê tồn đọng: ${fmtMoney(rentCollected)}` : 'Bàn giao chìa khóa & giấy tờ đầy đủ.',
      ts: now()
    };
    ensureMxh().certs.unshift(cert);
    try { if (typeof mtrack === 'function') mtrack('sells', 1); } catch (e) {}
    save();
    refreshAll();
    if (isMxhOpen()) renderMxh();
    showSellReceipt(cert, rentCollected);
  }

  function showSellReceipt(cert, rentCollected) {
    burstConfetti(['💰', '🎉', '✨', '🏠', '🎊']);
    const ov = document.createElement('div');
    ov.className = 'deed-ov';
    ov.innerHTML = `<div class="deed-card sell">
      <div class="deed-title">📄 GIẤY BÀN GIAO NHÀ ĐÃ BÁN</div>
      <div class="deed-row"><span>Mã hồ sơ:</span><b>${esc(cert.code)}</b></div>
      <div class="deed-row"><span>Tài sản:</span><b>${esc(cert.houseName)}</b></div>
      ${cert.loc ? `<div class="deed-row"><span>Địa chỉ:</span><b>${esc(cert.loc)}</b></div>` : ''}
      <div class="deed-row"><span>Bên bán:</span><b>${esc(cert.fromName)}</b></div>
      <div class="deed-row"><span>Bên mua:</span><b>${esc(cert.toName)}</b></div>
      <div class="deed-row"><span>Giá chốt:</span><b style="color:#2c7a7b;font-size:.95rem;">+${fmtMoney(cert.price)}</b></div>
      ${rentCollected > 0 ? `<div class="deed-row"><span>Thu nốt tiền thuê:</span><b>+${fmtMoney(rentCollected)}</b></div>` : ''}
      <div class="deed-stamp on" style="border-color:#2c7a7b;color:#2c7a7b;">ĐÃ BÀN GIAO</div>
      <button class="btn" style="width:100%;margin-top:12px;background:#2c7a7b;" onclick="this.closest('.deed-ov').remove()">Hoàn tất</button>
    </div>`;
    document.body.appendChild(ov);
  }

  async function bumpPost(postId) {
    const post = ensureMxh().posts.find(p => p.id === postId);
    if (!post || post.status !== 'active' || post.loading) return;
    post.loading = true;
    renderMxh();
    try { await generateListingActivity(post, true); }
    finally { post.loading = false; save(); paintBadges(); if (isMxhOpen()) renderMxh(); }
  }

  function removePost(postId) {
    const post = ensureMxh().posts.find(p => p.id === postId);
    if (!post || post.status !== 'active') return;
    if (!confirm('Gỡ bài rao bán này? Các cuộc trò chuyện trả giá sẽ được đóng lại.')) return;
    post.status = 'closed';
    const it = estateByUid(post.houseUid);
    if (it && it.listedPostId === postId) delete it.listedPostId;
    (post.threads || []).forEach(t => { if (t.status === 'chatting' || t.status === 'accepted') { t.status = 'walked'; t.unread = false; } });
    save();
    refreshAll();
    if (isMxhOpen()) renderMxh();
  }

  function openPickHouseToSell() {
    const m = ensureMxh();
    const avail = estates().filter(it => !m.posts.some(p => p.houseUid === it.uniqueId && p.status === 'active'));
    if (!avail.length) return alert('Không còn căn nhà nào chưa rao bán.');
    ensureModal('mxh-pick-house-modal', '🏠 Chọn căn nhà muốn rao bán', (body) => {
      body.innerHTML = avail.map(it => {
        const resN = (it.residents || []).filter(cid => !!charInfoById(cid)).length;
        return `<div class="mxh-pick-row" onclick="closeModal('mxh-pick-house-modal');MXH.sellHouse('${it.uniqueId}')">
          <div class="mxh-av">🏠</div>
          <div style="flex:1;min-width:0;">
            <div style="font-weight:bold;font-size:.84rem;">${esc(estateBase(it))}</div>
            <div style="font-size:.72rem;color:#718096;">${estateLoc(it) ? '📍 ' + esc(estateLoc(it)) + ' · ' : ''}Thị trường ~${short(marketPriceOf(it))}${resN ? ' · 👥 ' + resN + ' người ở' : ''}</div>
          </div>
        </div>`;
      }).join('');
    });
  }

  // ---------- LỄ SANG TÊN (TẶNG NHÀ) ----------
  const DEED_STYLES = {
    romantic: {
      label: '💖 Lãng mạn',
      conf: ['💖', '🌹', '✨', '💕', '🌸'],
      presets: [
        'Từ nay chìa khóa nhà này cũng là chìa khóa tim mình.',
        'Muốn cùng bạn đón mọi buổi sáng ở căn nhà này.',
        'Một căn nhà nhỏ, nhưng tên người thương phải nằm trên sổ.'
      ]
    },
    formal: {
      label: '🏛️ Trang trọng',
      conf: ['🎉', '✨', '🏆', '🎊', '⭐'],
      presets: [
        'Chính thức bàn giao quyền sở hữu và trọn bộ chìa khóa.',
        'Chúc chủ nhân mới an khang, phát tài và luôn bình an.',
        'Lễ trao sổ hồng hoàn tất, có giá trị tình cảm trọn đời.'
      ]
    },
    funny: {
      label: '🤣 Hài hước',
      conf: ['😂', '🎉', '💸', '🔑', '🧨'],
      presets: [
        'Tặng nhà kèm chủ cũ, không hỗ trợ đổi trả hay hoàn tiền!',
        'Điều khoản: giận nhau cũng cấm khóa cửa đuổi ra sofa.',
        'Sang tên xong nhớ nấu cơm ngon mỗi ngày để trả phí!'
      ]
    }
  };

  let deedDraft = null;
  function openDeedCeremony(houseUid, preCharId, preStoryId) {
    const it = estateByUid(houseUid);
    if (!it) return;
    const chars = allChars();
    if (!chars.length) return alert('Chưa có nhân vật nào trong truyện để sang tên nhà!');
    const pick = (preCharId && chars.find(x => x.c.id === preCharId))
      || (preStoryId && chars.find(x => x.s.id === preStoryId))
      || chars.find(x => x.s.id === S().activeStoryId)
      || chars[0];
    deedDraft = {
      houseUid,
      charId: pick.c.id,
      storyId: pick.s.id,
      coOwn: true,
      style: 'romantic',
      note: DEED_STYLES.romantic.presets[0]
    };
    renderDeedSetup();
  }

  function renderDeedSetup() {
    const it = estateByUid(deedDraft.houseUid);
    if (!it) return;
    const chars = allChars();
    const st = DEED_STYLES[deedDraft.style] || DEED_STYLES.romantic;
    const thumb = estateThumb(it);
    ensureModal('mxh-deed-modal', '📕 Chuẩn bị Lễ Sang Tên', (body) => {
      body.innerHTML = `
        ${thumb ? `<img src="${thumb}" class="mxh-img" style="height:115px;" alt="">` : ''}
        <div style="font-weight:bold;font-size:.9rem;color:#4a1c31;">${esc(estateBase(it))}</div>
        ${estateLoc(it) ? `<div style="font-size:.74rem;color:#718096;margin-top:-4px;">📍 ${esc(estateLoc(it))}</div>` : ''}
        <div class="form-group">
          <label style="font-size:.8rem;">👤 Người nhận sổ hồng:</label>
          <select id="deed-char-sel" onchange="MXH._setDeedChar(this.value)" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e0;">
            ${chars.map(x => `<option value="${x.c.id}" ${x.c.id === deedDraft.charId ? 'selected' : ''}>${esc(x.c.name)} (${esc(x.s.title || 'Truyện')})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label style="font-size:.8rem;">📜 Hình thức sang tên:</label>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn ${deedDraft.coOwn ? 'btn-pink' : 'btn-outline'}" style="flex:1;padding:7px 6px;font-size:.75rem;" onclick="MXH._setDeedMode(true)">🤝 Đứng tên chung</button>
            <button type="button" class="btn ${!deedDraft.coOwn ? 'btn-pink' : 'btn-outline'}" style="flex:1;padding:7px 6px;font-size:.75rem;" onclick="MXH._setDeedMode(false)">🗝️ Tặng hẳn</button>
          </div>
          <div style="font-size:.72rem;color:#718096;margin-top:3px;">${deedDraft.coOwn ? 'Nhà vẫn ở mục Nhà của bạn để ở chung & giữ hình nền, có gắn nhãn đứng tên chung.' : 'Chuyển quyền sở hữu hoàn toàn cho nhân vật (nhà sẽ rời khỏi danh sách của bạn).'}</div>
        </div>
        <div class="form-group">
          <label style="font-size:.8rem;">🎉 Phong cách buổi lễ:</label>
          <div style="display:flex;gap:6px;">
            ${Object.entries(DEED_STYLES).map(([k, v]) => `<button type="button" class="btn ${deedDraft.style === k ? 'btn-pink' : 'btn-outline'}" style="flex:1;padding:6px 4px;font-size:.73rem;" onclick="MXH._setDeedStyle('${k}')">${v.label}</button>`).join('')}
          </div>
        </div>
        <div class="form-group">
          <label style="font-size:.8rem;">✍️ Lời nhắn / điều khoản ghi trên sổ:</label>
          <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:5px;">
            ${st.presets.map((p, i) => `<button type="button" class="mxh-chip" style="text-align:left;white-space:normal;border-radius:10px;" onclick="MXH._setDeedNote(${i})">${esc(p)}</button>`).join('')}
          </div>
          <textarea id="deed-note-input" rows="2" style="width:100%;box-sizing:border-box;padding:8px;border-radius:10px;border:1.5px solid #cbd5e0;font-size:.82rem;">${esc(deedDraft.note)}</textarea>
        </div>
        <button class="btn btn-pink" style="width:100%;padding:10px;" onclick="MXH.launchDeedCeremony()">✨ Bắt đầu Lễ Sang Tên</button>`;
    });
  }

  function launchDeedCeremony() {
    if (!deedDraft) return;
    const it = estateByUid(deedDraft.houseUid);
    const info = charInfoById(deedDraft.charId);
    if (!it || !info) return;
    const note = String(($('deed-note-input') || {}).value || deedDraft.note || '').trim();
    deedDraft.note = note;
    if (typeof closeModal === 'function') closeModal('mxh-deed-modal');

    const code = 'TC-' + new Date().getFullYear() + '-' + (1000 + Math.floor(Math.random() * 9000));
    const fromName = meName(info.s);
    const toName = info.c.name;
    const st = DEED_STYLES[deedDraft.style] || DEED_STYLES.romantic;
    const ov = document.createElement('div');
    ov.className = 'deed-ov';
    let step = 0;

    ov.innerHTML = `<div class="deed-card">
      <div class="deed-title">📕 GIẤY CHỨNG NHẬN QUYỀN SỞ HỮU<br><small style="font-weight:normal;font-size:.7rem;">${deedDraft.coOwn ? 'ĐỒNG SỞ HỮU — ĐỨNG TÊN CHUNG' : 'CHUYỂN NHƯỢNG TOÀN BỘ QUYỀN SỞ HỮU'}</small></div>
      <div class="deed-row"><span>Số sổ:</span><b>${esc(code)}</b></div>
      <div class="deed-row"><span>Căn nhà:</span><b>${esc(estateTitleClean(it))}</b></div>
      ${estateLoc(it) ? `<div class="deed-row"><span>Địa chỉ:</span><b>${esc(estateLoc(it))}</b></div>` : ''}
      ${estateVarsText(it) ? `<div class="deed-row"><span>Đặc điểm:</span><b>${esc(estateVarsText(it))}</b></div>` : ''}
      <div class="deed-row"><span>Chủ cũ:</span><b>${esc(fromName)}</b></div>
      <div class="deed-row"><span>Chủ mới:</span><b style="color:#b83280;">${deedDraft.coOwn ? esc(fromName) + ' & ' + esc(toName) : esc(toName)}</b></div>
      <div class="deed-row"><span>Ngày cấp:</span><b>${new Date(now()).toLocaleDateString('vi-VN')}</b></div>
      ${note ? `<div class="deed-note">"${esc(note)}"</div>` : ''}
      <div class="deed-stamp" id="deed-stamp-el">${deedDraft.coOwn ? 'ĐỒNG SỞ HỮU' : 'ĐÃ SANG TÊN'}</div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">
        <button class="btn btn-pink" id="deed-act-btn" style="width:100%;padding:11px;font-size:.9rem;">🔴 Đóng mộc đỏ xác nhận</button>
        <button class="btn btn-outline" id="deed-cancel-btn" style="width:100%;padding:6px;font-size:.75rem;">Hủy lễ</button>
      </div>
    </div>`;
    document.body.appendChild(ov);

    ov.querySelector('#deed-cancel-btn').onclick = () => ov.remove();
    ov.querySelector('#deed-act-btn').onclick = () => {
      const btn = ov.querySelector('#deed-act-btn');
      if (step === 0) {
        step = 1;
        ov.querySelector('#deed-stamp-el').classList.add('on');
        burstConfetti(st.conf);
        try { if (navigator.vibrate) navigator.vibrate([40, 30, 80]); } catch (e) {}
        btn.textContent = '🗝️ Trao chìa khóa & Gửi vào chat';
        btn.style.background = '#d69e2e';
        btn.style.borderColor = '#d69e2e';
      } else {
        ov.remove();
        completeDeedCeremony(it, info.s, info.c, deedDraft.coOwn, deedDraft.style, note, code);
      }
    };
  }

  function completeDeedCeremony(it, story, char, coOwn, styleKey, note, code) {
    const fromName = meName(story);
    const houseName = estateTitleClean(it);
    const loc = estateLoc(it);
    const m = ensureMxh();

    if (coOwn) {
      it.coOwners = Array.isArray(it.coOwners) ? it.coOwners : [];
      if (!it.coOwners.includes(char.id)) it.coOwners.push(char.id);
      if (S().pendingHouseSale && S().pendingHouseSale.houseUid === it.uniqueId) S().pendingHouseSale = null;
    } else {
      closeListingForHouse(it.uniqueId, 'Đã sang tên tặng ' + char.name);
      removeOneHouseUnit(it);
    }

    m.certs.unshift({
      id: uid('cert'), code, type: 'gift',
      houseName, loc, fromName, toName: char.name,
      coOwn: !!coOwn, style: styleKey, note, ts: now()
    });

    // Cộng thân mật (shop.js nhân đôi điểm dương)
    try { if (typeof addAffectionPoints === 'function') addAffectionPoints(char.id, coOwn ? 6 : 10); } catch (e) {}
    try { if (typeof mtrack === 'function') mtrack('gifts', 1); } catch (e) {}

    // Ghi nhật ký đặc biệt
    try {
      if (typeof diaryAddGroup === 'function') {
        const p1 = coOwn
          ? `Hôm nay ${fromName} làm cả một lễ sang tên để đưa tên mình lên sổ hồng căn "${houseName}" cùng đứng tên chung. Lúc con dấu đỏ đóng xuống mình hơi sững người.`
          : `Hôm nay ${fromName} tổ chức lễ sang tên rồi trao hẳn chìa khóa căn "${houseName}" cho mình. Mình cầm cuốn sổ hồng mà tay vẫn còn run nhẹ.`;
        const p2 = note
          ? `Trên sổ còn ghi: "${note}". Chắc mình sẽ cất cuốn sổ này ở nơi quan trọng nhất.`
          : `Mình cứ nhìn mãi dòng tên mình trên sổ. Chuyện hôm nay chắc cả đời không quên được.`;
        const entries = diaryAddGroup(story, 'gift', char, [p1, p2]);
        if (entries && entries.length && typeof diaryRewriteGroup === 'function') {
          diaryRewriteGroup(story, entries, `Bạn viết nhật ký ngôi thứ nhất ("mình") cho nhân vật ${char.name} (${char.personality || 'bình thường'}). Hôm nay ${fromName} vừa làm lễ sang tên ${coOwn ? 'đồng sở hữu (đứng tên chung)' : 'tặng hẳn'} căn nhà "${houseName}"${loc ? ' ở ' + loc : ''} cho ${char.name}${note ? ', kèm điều khoản/lời nhắn: "' + note + '"' : ''}. Viết 2 đoạn ngắn đời thường, cảm xúc thật, không tiêu đề, không nhắc điểm số.`);
        }
      }
    } catch (e) {}

    save();
    refreshAll();
    if (typeof closeAllFs === 'function') closeAllFs();
    if (typeof openStoryDetail === 'function') openStoryDetail(story.id);

    const styleDesc = styleKey === 'romantic' ? 'lãng mạn dưới cơn mưa hoa' : styleKey === 'funny' ? 'hài hước kiểu loa phường' : 'trang trọng';
    const actVerb = coOwn ? `thêm tên ${char.name} vào sổ hồng (Đứng tên chung)` : `chính thức sang tên tặng hẳn`;
    window.__nextHint = `${fromName} vừa tổ chức một lễ sang tên ${styleDesc} để ${actVerb} căn nhà "${houseName}"${loc ? ' ở ' + loc : ''} (số sổ ${code})${note ? `. Lời nhắn/điều khoản trên sổ: "${note}"` : ''}. Hãy để ${char.name} phản ứng thật ấn tượng và đúng tính cách trước món quà quá lớn và nghi thức đáng yêu này. Không nhắc điểm số.`;
    const chatMsg = `[${fromName} tổ chức lễ sang tên ${styleDesc}, đóng mộc đỏ "${coOwn ? 'ĐỒNG SỞ HỮU' : 'ĐÃ SANG TÊN'}" (${code}) và trao chìa khóa căn "${houseName}"${loc ? ' ở ' + loc : ''} cho ${char.name}${note ? ` — "${note}"` : ''}.]`;
    setTimeout(() => {
      if (typeof sendMessage === 'function') sendMessage(chatMsg);
    }, 120);
  }

  // ---------- Gắn hook render banner trong chat ----------
  function watchChatBanner() {
    const origOpen = window.openStoryDetail;
    if (typeof origOpen === 'function' && !origOpen.__mxhWrapped) {
      const w = function () {
        const r = origOpen.apply(this, arguments);
        setTimeout(renderPendingBanner, 30);
        return r;
      };
      w.__mxhWrapped = true;
      window.openStoryDetail = w;
    }
    const origSwitch = window.switchStoryTab;
    if (typeof origSwitch === 'function' && !origSwitch.__mxhWrapped) {
      const w = function () {
        const r = origSwitch.apply(this, arguments);
        setTimeout(renderPendingBanner, 30);
        return r;
      };
      w.__mxhWrapped = true;
      window.switchStoryTab = w;
    }
    setTimeout(() => { paintBadges(); renderPendingBanner(); }, 400);
    setInterval(() => { if (!document.hidden) paintBadges(); }, 5000);
  }

  // ---------- Public API ----------
  window.MXH = {
    render: renderMxh,
    paintBadges,
    renderPendingBanner,
    sellHouse: startSellHouse,
    openListModal,
    publishListing,
    openPickHouseToSell,
    openPost: openMxhPost,
    openThread: openMxhThread,
    openPostInbox: (postId) => {
      const p = ensureMxh().posts.find(x => x.id === postId);
      if (p && p.threads && p.threads.length === 1) return openMxhThread(postId, p.threads[0].id);
      mxhTab = 'inbox'; mxhActiveThread = null; renderMxh();
    },
    closeThread: () => { mxhActiveThread = null; renderMxh(); },
    tab: (t) => { mxhTab = t; mxhActiveThread = null; renderMxh(); },
    toggleLike: (postId) => {
      const p = ensureMxh().posts.find(x => x.id === postId);
      if (!p) return;
      p.liked = !p.liked;
      p.likes = Math.max(0, (p.likes || 0) + (p.liked ? 1 : -1));
      save(); renderMxh();
    },
    bumpPost,
    removePost,
    quickSellPost,
    sendDm,
    quickReply: (t) => sendDm(t),
    acceptOffer,
    openDeedCeremony,
    launchDeedCeremony,
    cancelPendingSale: () => {
      S().pendingHouseSale = null;
      save();
      renderPendingBanner();
      refreshAll();
    },
    proceedListFromPending: () => {
      const p = S().pendingHouseSale;
      if (!p) return;
      openListModal(p.houseUid);
    },
    openDeedFromPending: () => {
      const p = S().pendingHouseSale;
      if (!p) return;
      const cid = (p.residentIds && p.residentIds[0]) || null;
      openDeedCeremony(p.houseUid, cid, p.storyId);
    },
    houseStatusBadge: (it) => {
      if (!it) return '';
      const out = [];
      const co = (it.coOwners || []).map(charInfoById).filter(Boolean).map(x => x.c.name);
      if (co.length) out.push(`<span style="display:inline-block;font-size:.68rem;background:#fff5f7;color:#b83280;border:1px solid #fbb6ce;padding:2px 7px;border-radius:99px;">🤝 Đứng tên chung: ${esc(co.join(', '))}</span>`);
      const post = ensureMxh().posts.find(p => p.houseUid === it.uniqueId && p.status === 'active');
      if (post) out.push(`<span style="display:inline-block;font-size:.68rem;background:#e6fffa;color:#2c7a7b;border:1px solid #81e6d9;padding:2px 7px;border-radius:99px;cursor:pointer;" onclick="MXH.openPost('${post.id}')">📣 Đang rao ${short(post.askPrice)}</span>`);
      return out.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;">${out.join('')}</div>` : '';
    },
    _pickSaleStory: (i) => {
      const g = window.__mxhSaleGroups;
      if (!g || !g.groups[i]) return;
      if (typeof closeModal === 'function') closeModal('mxh-pick-story-sale');
      jumpToChatForSale(g.it, g.groups[i].story, g.groups[i].chars);
    },
    _setAskMult: setAskMult,
    _updateListHint: updateListHint,
    _setDeedChar: (cid) => {
      const info = charInfoById(cid);
      if (deedDraft && info) { deedDraft.charId = cid; deedDraft.storyId = info.s.id; }
    },
    _setDeedMode: (co) => {
      if (!deedDraft) return;
      const inp = $('deed-note-input'); if (inp) deedDraft.note = inp.value;
      deedDraft.coOwn = !!co;
      renderDeedSetup();
    },
    _setDeedStyle: (sk) => {
      if (!deedDraft || !DEED_STYLES[sk]) return;
      deedDraft.style = sk;
      deedDraft.note = DEED_STYLES[sk].presets[0];
      renderDeedSetup();
    },
    _setDeedNote: (i) => {
      const st = DEED_STYLES[deedDraft.style] || DEED_STYLES.romantic;
      const t = st.presets[i] || '';
      deedDraft.note = t;
      const inp = $('deed-note-input'); if (inp) inp.value = t;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchChatBanner);
  else watchChatBanner();
})();
