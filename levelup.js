// ===================== MỐC THÂN MẬT: BUỔI HẸN RIÊNG, ẢNH CHUYỂN ĐỘNG & QUÀ =====================
// Mỗi khi nhân vật tăng cấp thân mật (Lv.2, Lv.3, ...):
// - Xếp hàng sự kiện mốc Lv (banner gọn trong chat / trang chính)
// - Mở màn hình kỷ niệm toàn màn hình có chuyển động (Ken Burns / floating portrait + hiệu ứng hạt)
// - Hỗ trợ tạo ảnh cảnh riêng từ ảnh nhân vật bằng AI (dùng lại themeRequestArt trong themes.js)
// - Viết đoạn mở đầu buổi hẹn gắn với bối cảnh cốt truyện & tính cách nhân vật (có mẫu dự phòng khi offline)
// - Tặng quà theo mốc cấp (tiền + box nhiều chủ đề + quà kỷ niệm ở các mốc đặc biệt)
(function () {
  'use strict';

  const S = () => window.state || {};
  const esc = (t) => (typeof escapeHtml === 'function'
    ? escapeHtml(String(t == null ? '' : t))
    : String(t == null ? '' : t).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[m])));
  const DEFAULT_AV = () => window.DEFAULT_LOGO || 'https://i.postimg.cc/MT2v8p4Y/Thiet-ke-chua-co-ten.png';

  const LV_THEMES = {
    2: { title: 'Gặp gỡ thân thiết hơn', icon: '☕', fx: 'petals', scene: 'a cozy corner cafe in warm afternoon sunlight, two cups on a wooden table' },
    3: { title: 'Buổi hẹn chiều muộn', icon: '🌅', fx: 'petals', scene: 'a peaceful park walkway at golden sunset with drifting blossom petals' },
    4: { title: 'Bữa tối riêng tư', icon: '🍜', fx: 'sparks', scene: 'a softly lit intimate restaurant balcony at dusk overlooking city lights' },
    5: { title: 'Tâm sự dưới ánh đèn', icon: '🌙', fx: 'stars', scene: 'a quiet rooftop terrace under warm string lights and a starry night sky' },
    6: { title: 'Cuối tuần đáng nhớ', icon: '🎡', fx: 'petals', scene: 'a dreamy twilight promenade near a glowing ferris wheel' },
    7: { title: 'Trú mưa cùng nhau', icon: '🌧️', fx: 'stars', scene: 'inside a warm window-side nook watching soft rain and glowing street reflections' },
    8: { title: 'Khoảnh khắc đặc biệt', icon: '📸', fx: 'sparks', scene: 'a scenic riverside bridge lit by soft evening lanterns' },
    9: { title: 'Lời chưa kịp nói', icon: '💌', fx: 'petals', scene: 'a flower-filled garden path glowing under soft twilight mist' },
    10: { title: 'Hẹn ước mốc 10', icon: '🎆', fx: 'fireworks', scene: 'a breathtaking night skyline with gentle fireworks reflecting on water' }
  };

  const EXTRA_POOL = [
    { title: 'Kỷ niệm riêng hai người', icon: '✨', fx: 'stars', scene: 'a tranquil lantern-lit garden at twilight with soft bokeh lights' },
    { title: 'Buổi hẹn hoàng hôn', icon: '🌇', fx: 'petals', scene: 'a quiet seaside pier bathed in warm sunset glow and gentle breeze' },
    { title: 'Đêm nhạc dịu êm', icon: '🎶', fx: 'sparks', scene: 'an intimate candlelit lounge with warm golden ambient lighting' },
    { title: 'Dạo phố về khuya', icon: '🌃', fx: 'stars', scene: 'a softly glowing quiet alley lined with cozy cafes and warm lanterns' },
    { title: 'Pháo hoa kỷ niệm', icon: '🎆', fx: 'fireworks', scene: 'a grand night overlook with sparkling fireworks blooming in the sky' }
  ];

  function lvTheme(lv) {
    if (LV_THEMES[lv]) return LV_THEMES[lv];
    if (lv % 5 === 0) return EXTRA_POOL[4];
    return EXTRA_POOL[lv % (EXTRA_POOL.length - 1)];
  }

  function ensureStore() {
    const st = S();
    if (!Array.isArray(st.pendingLvUps)) st.pendingLvUps = [];
    if (!st.claimedLvUps || typeof st.claimedLvUps !== 'object') st.claimedLvUps = {};
    return st;
  }

  function findCharAndStory(charId, storyId) {
    const stories = S().stories || [];
    if (storyId) {
      const s = stories.find(x => x && x.id === storyId);
      const c = s && (s.characters || []).find(x => x && x.id === charId);
      if (s && c) return { story: s, char: c };
    }
    for (const s of stories) {
      const c = s && (s.characters || []).find(x => x && x.id === charId);
      if (c) return { story: s, char: c };
    }
    return { story: null, char: null };
  }

  function getPersona(story) {
    try {
      if (story && typeof activeStoryPersona === 'function') {
        const p = activeStoryPersona(story);
        if (p) return p;
      }
    } catch (e) {}
    return S().persona || { name: 'Bạn', avatar: DEFAULT_AV() };
  }

  function ensureMemories(story) {
    if (!story) return {};
    if (!story.lvMemories || typeof story.lvMemories !== 'object') story.lvMemories = {};
    return story.lvMemories;
  }

  function rewardSpec(lv) {
    const money = Math.max(100000, lv * 50000);
    const boxTier = lv >= 10 ? 'gold' : (lv >= 5 ? 'silver' : 'normal');
    const bonusGift = lv >= 3 && (lv === 3 || lv === 7 || lv % 5 === 0);
    return { money, boxTier, bonusGift };
  }

  function rewardLabelList(lv) {
    const r = rewardSpec(lv);
    const out = [`💲 ${r.money.toLocaleString('vi-VN')}đ`];
    if (typeof boxLabelText === 'function') out.push(boxLabelText(r.boxTier));
    else out.push(r.boxTier === 'gold' ? '🥇 Box vàng (nhiều chủ đề)' : r.boxTier === 'silver' ? '🥈 Box bạc (nhiều chủ đề)' : '📦 Box thường (nhiều chủ đề)');
    if (r.bonusGift) out.push('🎁 1 món quà kỷ niệm');
    return out;
  }

  // ---------- CSS ----------
  (function injectStyle() {
    if (document.getElementById('lvup-style')) return;
    const st = document.createElement('style');
    st.id = 'lvup-style';
    st.textContent = `
      .lvup-banner{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 12px;background:linear-gradient(90deg,#fff0f6,#fff8e6);border-bottom:1.5px solid #fbb6ce;color:#97266d;font-size:.78rem;font-weight:bold;cursor:pointer;flex:0 0 auto}
      .lvup-banner:active{filter:brightness(.97)}
      .lvup-banner-btn{background:#d53f8c;color:#fff;border:none;border-radius:99px;padding:4px 10px;font-size:.72rem;font-weight:bold;cursor:pointer;white-space:nowrap}
      .lvup-ov{position:fixed;inset:0;z-index:100020;background:#120d1d;color:#fff;display:flex;flex-direction:column;overflow:hidden}
      .lvup-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;animation:lvupDrift 18s ease-in-out infinite alternate}
      .lvup-bg-blur{position:absolute;inset:-24px;background-size:cover;background-position:center;filter:blur(26px) saturate(1.3) brightness(.52);transform:scale(1.1);z-index:0}
      .lvup-shade{position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(12,8,22,.68) 0%,rgba(12,8,22,.22) 28%,rgba(12,8,22,.56) 62%,rgba(12,8,22,.94) 100%);pointer-events:none}
      .lvup-fx{position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden}
      .lvup-fx i{position:absolute;font-style:normal;opacity:0}
      .lvup-fx i.heart{bottom:-24px;font-size:1.1rem;animation:lvupFloat 7s ease-in infinite}
      .lvup-fx i.petal{top:-18px;width:11px;height:11px;border-radius:80% 0 80% 0;background:linear-gradient(135deg,#ffd6e7,#ff85b3);animation:fx-fall 6s linear infinite}
      .lvup-fx i.star{width:4px;height:4px;border-radius:50%;background:#fff3c4;box-shadow:0 0 10px #ffd166;animation:fx-twinkle 2.8s ease-in-out infinite}
      .lvup-fx i.burst{width:12px;height:12px;border-radius:50%;box-shadow:0 -26px #ffd166,22px -12px #ff85b3,22px 14px #90f1ef,0 26px #ffe5ec,-22px 14px #ffd166,-22px -12px #c77dff;animation:fx-burst 3.2s ease-out infinite}
      .lvup-top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;padding-top:max(12px,env(safe-area-inset-top))}
      .lvup-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:99px;background:rgba(213,63,140,.86);color:#fff;font-size:.78rem;font-weight:bold;box-shadow:0 4px 16px rgba(213,63,140,.45)}
      .lvup-close{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.32);border-radius:99px;width:34px;height:34px;font-size:1rem;cursor:pointer}
      .lvup-portrait-wrap{position:relative;z-index:2;flex:1;min-height:140px;display:flex;align-items:center;justify-content:center;padding:8px 16px}
      .lvup-portrait{width:min(210px,52vw);height:min(210px,52vw);border-radius:50%;object-fit:cover;border:4px solid rgba(255,255,255,.85);box-shadow:0 0 42px rgba(255,133,179,.55),0 18px 36px rgba(0,0,0,.45);animation:lvupBob 4s ease-in-out infinite}
      .lvup-sheet{position:relative;z-index:2;background:rgba(18,13,29,.84);backdrop-filter:blur(10px);border-top:1px solid rgba(255,255,255,.18);border-radius:22px 22px 0 0;padding:14px 16px max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:9px;max-height:58vh;overflow-y:auto}
      .lvup-title{font-size:1.12rem;font-weight:bold;color:#fff}
      .lvup-sub{font-size:.78rem;color:#fbb6ce;font-weight:600}
      .lvup-story{font-size:.86rem;line-height:1.55;color:#f7fafc;white-space:pre-wrap;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:10px 12px}
      .lvup-gift{font-size:.78rem;color:#fefcbf;background:rgba(236,201,75,.16);border:1px solid rgba(236,201,75,.4);border-radius:12px;padding:7px 10px;line-height:1.45}
      .lvup-actions{display:flex;gap:8px;flex-wrap:wrap}
      .lvup-actions .btn{flex:1;min-width:120px;font-size:.8rem;padding:9px 10px}
      @keyframes lvupDrift{0%{transform:scale(1.02) translate(0,0)}100%{transform:scale(1.13) translate(-2%,-2%)}}
      @keyframes lvupBob{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-8px) scale(1.025)}}
      @keyframes lvupFloat{0%{transform:translateY(0) scale(.7) rotate(-8deg);opacity:0}15%{opacity:.85}85%{opacity:.6}100%{transform:translateY(-102vh) scale(1.2) rotate(12deg);opacity:0}}
    `;
    document.head.appendChild(st);
  })();

  function fxHtml(kind) {
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += `<i class="heart" style="left:${(i * 17 + 8) % 94}%;animation-delay:${i * 1.1}s;animation-duration:${6 + (i % 3)}s">${i % 2 ? '💕' : '💗'}</i>`;
    }
    if (kind === 'fireworks') {
      for (let i = 0; i < 3; i++) out += `<i class="burst" style="left:${20 + i * 28}%;top:${16 + (i % 2) * 14}%;animation-delay:${i * 1.05}s"></i>`;
    } else if (kind === 'stars') {
      for (let i = 0; i < 14; i++) out += `<i class="star" style="left:${(i * 7 + 4) % 96}%;top:${(i * 13) % 62}%;animation-delay:${(i % 6) * 0.45}s"></i>`;
    } else {
      for (let i = 0; i < 10; i++) out += `<i class="petal" style="left:${(i * 10 + 4) % 96}%;animation-delay:${(i % 5) * 0.85}s;animation-duration:${5 + (i % 4)}s"></i>`;
    }
    return `<div class="lvup-fx" aria-hidden="true">${out}</div>`;
  }

  // ---------- AI Text Helper ----------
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
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9 } })
        });
        if (!r.ok) continue;
        const d = await r.json().catch(() => ({}));
        const t = (((d.candidates || [])[0] || {}).content && d.candidates[0].content.parts || []).map(p => (p && p.text) || '').join('').trim();
        if (t) return t;
      }
    } catch (e) {}
    return '';
  }

  function fallbackScene(story, char, lv) {
    const me = getPersona(story);
    const th = lvTheme(lv);
    return `Khi mối quan hệ với ${me.name || 'bạn'} chạm mốc Lv.${lv}, ${char.name} bỗng dừng lại một nhịp giữa câu chuyện trong "${story.title || 'thế giới này'}".\n"${me.name || 'Này'}... hôm nay rảnh không? Đi với tôi một lúc nhé, tôi muốn dành riêng buổi ${th.title.toLowerCase()} này cho bạn."`;
  }

  // ---------- Queue & Banner ----------
  function onCharLevelUp(charId, oldLv, newLv) {
    const st = ensureStore();
    const { story, char } = findCharAndStory(charId);
    if (!story || !char) return;
    let added = false;
    for (let lv = Math.max(2, (oldLv || 1) + 1); lv <= newLv; lv++) {
      const key = `${charId}_${lv}`;
      if (st.claimedLvUps[key]) continue;
      if (st.pendingLvUps.some(x => x && x.charId === charId && x.lv === lv)) continue;
      st.pendingLvUps.push({ charId, storyId: story.id, lv, ts: Date.now() });
      added = true;
    }
    if (added) {
      if (typeof saveStorage === 'function') saveStorage();
      setTimeout(renderBanner, 80);
    }
  }

  function getActivePending() {
    const st = ensureStore();
    const sid = st.activeStoryId;
    const match = st.pendingLvUps.find(x => x && x.storyId === sid);
    return match || st.pendingLvUps[0] || null;
  }

  function renderBanner() {
    const chatBox = document.getElementById('subview-chat');
    if (!chatBox) return;
    let bar = document.getElementById('lvup-chat-banner');
    const item = getActivePending();
    if (!item) {
      if (bar) bar.remove();
      return;
    }
    const { char } = findCharAndStory(item.charId, item.storyId);
    if (!char) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'lvup-chat-banner';
      bar.className = 'lvup-banner';
      const anchor = document.getElementById('chat-history');
      if (anchor) chatBox.insertBefore(bar, anchor);
      else chatBox.prepend(bar);
    }
    const th = lvTheme(item.lv);
    bar.innerHTML = `<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${th.icon} ${esc(char.name)} lên <b>Lv.${item.lv}</b>! Có buổi hẹn riêng & quà</span>
      <button type="button" class="lvup-banner-btn">Mở ngay</button>`;
    bar.onclick = () => open(item.charId, item.lv, item.storyId);
  }

  // ---------- Modal State ----------
  let current = null; // { charId, storyId, lv, artBusy, storyBusy }

  function close() {
    current = null;
    const el = document.getElementById('lvup-overlay');
    if (el) el.remove();
    renderBanner();
  }

  function grantReward(charId, storyId, lv) {
    const st = ensureStore();
    const key = `${charId}_${lv}`;
    if (st.claimedLvUps[key]) return '';
    const r = rewardSpec(lv);
    st.walletBalance = (st.walletBalance || 0) + r.money;
    if (typeof addBox === 'function') addBox('mix', r.boxTier, 1);
    let giftName = '';
    if (r.bonusGift && typeof themeGrantGiftFallback === 'function') {
      const g = themeGrantGiftFallback();
      if (g) giftName = g.singleName || g.name || '';
    }
    st.claimedLvUps[key] = true;
    st.pendingLvUps = st.pendingLvUps.filter(x => !(x && x.charId === charId && x.lv === lv));
    const { story } = findCharAndStory(charId, storyId);
    const giftText = [`💲 +${r.money.toLocaleString('vi-VN')}đ`, (typeof boxLabelText === 'function' ? boxLabelText(r.boxTier) : '🎁 1 box')].concat(giftName ? [`🎁 ${giftName}`] : []).join(' · ');
    if (story) {
      const mems = ensureMemories(story);
      mems[key] = Object.assign({}, mems[key] || {}, { lv, giftText, claimedAt: Date.now() });
    }
    if (typeof saveStorage === 'function') saveStorage();
    if (typeof renderLifeModeUI === 'function') { try { renderLifeModeUI(); } catch (e) {} }
    renderBanner();
    return giftText;
  }

  function renderModal() {
    if (!current) return;
    const { story, char } = findCharAndStory(current.charId, current.storyId);
    if (!story || !char) { close(); return; }
    const lv = current.lv;
    const key = `${char.id}_${lv}`;
    const th = lvTheme(lv);
    const mems = ensureMemories(story);
    if (!mems[key]) mems[key] = { lv, title: th.title, storyText: fallbackScene(story, char, lv), artUrl: '', at: Date.now() };
    const mem = mems[key];
    const claimed = !!ensureStore().claimedLvUps[key];
    const hasKey = (S().apiKeys || []).some(k => String(k || '').trim());
    const canArt = hasKey && typeof themeRequestArt === 'function';
    const av = char.avatar || DEFAULT_AV();

    let el = document.getElementById('lvup-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'lvup-overlay';
      el.className = 'lvup-ov';
      document.body.appendChild(el);
    }

    const bgHtml = mem.artUrl
      ? `<img class="lvup-bg" src="${esc(mem.artUrl)}" alt="">`
      : `<div class="lvup-bg-blur" style="background-image:url('${esc(av)}')"></div>`;

    const portraitHtml = mem.artUrl
      ? `<div class="lvup-portrait-wrap"></div>`
      : `<div class="lvup-portrait-wrap"><img class="lvup-portrait" src="${esc(av)}" onerror="this.src='${DEFAULT_AV()}'" alt="${esc(char.name)}"></div>`;

    el.innerHTML = `
      ${bgHtml}
      <div class="lvup-shade"></div>
      ${fxHtml(th.fx)}
      <div class="lvup-top">
        <span class="lvup-badge">${th.icon} Mốc thân mật Lv.${lv}</span>
        <button type="button" class="lvup-close" onclick="LevelUp.close()">✖</button>
      </div>
      ${portraitHtml}
      <div class="lvup-sheet">
        <div>
          <div class="lvup-sub">${esc(story.title || 'Truyện')} · ${esc(char.name)}</div>
          <div class="lvup-title">${th.icon} ${esc(mem.title || th.title)}</div>
        </div>
        <div class="lvup-story">${current.storyBusy ? '⏳ Đang viết cảnh buổi hẹn gắn với cốt truyện...' : esc(mem.storyText || fallbackScene(story, char, lv))}</div>
        <div class="lvup-gift">${claimed ? `✅ Đã nhận quà: ${esc(mem.giftText || rewardLabelList(lv).join(' · '))}` : `🎁 <b>Quà mốc Lv.${lv}:</b> ${rewardLabelList(lv).join(' · ')}`}</div>
        <div class="lvup-actions">
          ${canArt ? `<button type="button" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4);background:rgba(255,255,255,.1);" ${current.artBusy ? 'disabled' : ''} onclick="LevelUp.genArt()">${current.artBusy ? '⏳ Đang vẽ...' : (mem.artUrl ? '✨ Vẽ lại ảnh' : '✨ Tạo ảnh cảnh AI')}</button>` : ''}
          ${hasKey ? `<button type="button" class="btn btn-outline" style="color:#fff;border-color:rgba(255,255,255,.4);background:rgba(255,255,255,.1);" ${current.storyBusy ? 'disabled' : ''} onclick="LevelUp.genStory()">${current.storyBusy ? '⏳ Đang viết...' : '↻ Viết lại cảnh'}</button>` : ''}
        </div>
        <div class="lvup-actions">
          ${claimed ? '' : `<button type="button" class="btn btn-outline" style="color:#fefcbf;border-color:rgba(236,201,75,.6);background:rgba(236,201,75,.16);" onclick="LevelUp.claim()">🎁 Nhận quà</button>`}
          <button type="button" class="btn btn-pink" onclick="LevelUp.enterDate()">💬 Vào buổi hẹn trong chat</button>
        </div>
      </div>
    `;
  }

  async function genStory() {
    if (!current || current.storyBusy) return;
    const { story, char } = findCharAndStory(current.charId, current.storyId);
    if (!story || !char) return;
    const lv = current.lv;
    const th = lvTheme(lv);
    const me = getPersona(story);
    const hist = ((S().chatHistories && S().chatHistories[story.id]) || [])
      .filter(m => m && m.text && !m.hidden).slice(-6)
      .map(m => `${m.sender === 'user' ? (me.name || 'Bạn') : 'Nhân vật'}: ${String(m.text).slice(0, 120)}`).join('\n');
    const prompt = `Viết đoạn mở đầu ngắn (3-4 câu tiếng Việt tự nhiên, giàu cảm xúc) cho một buổi hẹn riêng đặc biệt khi nhân vật ${char.name} lên cấp thân mật Lv.${lv} với ${me.name || 'bạn'}.
Chủ đề mốc: ${th.title}.
Tên truyện: ${story.title || ''}.
${story.setting ? 'Bối cảnh: ' + String(story.setting).slice(0, 240) : ''}
Tính cách & xưng hô của ${char.name}: ${(char.personality || 'tự nhiên').slice(0, 240)}.
Diễn biến gần đây:
${hist || '(Chưa có)'}
Yêu cầu: bám sát cốt truyện, kết thúc bằng 1 lời mời/câu nói để người chơi đáp lại trong chat. Không nhắc từ "Lv", "hệ thống", "AI".`;
    current.storyBusy = true;
    renderModal();
    try {
      const txt = await aiText(prompt);
      const mems = ensureMemories(story);
      const key = `${char.id}_${lv}`;
      mems[key] = Object.assign({}, mems[key] || {}, { lv, title: th.title, storyText: txt || fallbackScene(story, char, lv), at: Date.now() });
      if (typeof saveStorage === 'function') saveStorage();
    } finally {
      if (current) { current.storyBusy = false; renderModal(); }
    }
  }

  async function genArt() {
    if (!current || current.artBusy) return;
    if (typeof themeRequestArt !== 'function') return alert('Chưa sẵn sàng bộ tạo ảnh AI.');
    const { story, char } = findCharAndStory(current.charId, current.storyId);
    if (!story || !char) return;
    const keys = (S().apiKeys || []).map(k => String(k).trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    if (!keys.length) return alert('Chưa có API key để tạo ảnh. Thêm key trong ⚙️ Cài Đặt.');
    const th = lvTheme(current.lv);
    current.artBusy = true;
    renderModal();
    try {
      const refImg = typeof themeImageInline === 'function' ? await themeImageInline(char.avatar) : null;
      const prompt = `Vertical 9:16 romantic anime/webtoon illustration of the character ${char.name} (${(char.personality || '').slice(0, 140)}), inspired by the reference portrait, keeping exact face, hair and style. Scene: ${th.scene}. Story mood: ${(story.title || '')} ${(story.setting || '').slice(0, 120)}. Soft cinematic lighting, expressive warm gaze looking toward the viewer, high detail, no text, no watermark, no speech bubbles.`;
      let result = null, lastErr = null;
      for (const key of keys) {
        try {
          result = await themeRequestArt(key, prompt, refImg);
          if (result) break;
        } catch (e) { lastErr = e; }
      }
      if (!result) throw lastErr || new Error('Không tạo được ảnh');
      const finalUrl = typeof themeFitArt === 'function' ? await themeFitArt(result.dataUrl) : result.dataUrl;
      const mems = ensureMemories(story);
      const key = `${char.id}_${current.lv}`;
      mems[key] = Object.assign({}, mems[key] || {}, { lv: current.lv, title: th.title, artUrl: finalUrl, at: Date.now() });
      if (typeof saveStorage === 'function') saveStorage();
    } catch (e) {
      alert('Không tạo được ảnh: ' + String((e && e.message) || e).slice(0, 180));
    } finally {
      if (current) { current.artBusy = false; renderModal(); }
    }
  }

  function claim() {
    if (!current) return;
    const giftText = grantReward(current.charId, current.storyId, current.lv);
    renderModal();
    if (giftText) alert('🎉 Đã nhận quà mốc Lv.' + current.lv + '!\n' + giftText);
  }

  function enterDate() {
    if (!current) return;
    const { story, char } = findCharAndStory(current.charId, current.storyId);
    if (!story || !char) { close(); return; }
    const lv = current.lv;
    const key = `${char.id}_${lv}`;
    const giftText = grantReward(char.id, story.id, lv);
    const mem = ensureMemories(story)[key] || {};
    const th = lvTheme(lv);
    const me = getPersona(story);
    const sceneText = mem.storyText || fallbackScene(story, char, lv);
    close();
    if (typeof closeAllFs === 'function') closeAllFs();
    if (typeof openStoryDetail === 'function') openStoryDetail(story.id);
    window.__nextHint = `Đây là buổi hẹn riêng đặc biệt kỷ niệm mốc thân mật Lv.${lv} ("${th.title}") giữa ${char.name} và ${me.name || 'bạn'}. Cảnh mở đầu: ${sceneText}. Hãy diễn tiếp buổi hẹn thật tự nhiên, đúng tính cách và bối cảnh truyện.`;
    const msg = `[${th.icon} Buổi hẹn đặc biệt mốc Lv.${lv}: ${th.title}]\n${sceneText}${giftText ? `\n(Đã nhận quà: ${giftText})` : ''}`;
    setTimeout(() => { if (typeof sendMessage === 'function') sendMessage(msg); }, 120);
  }

  function open(charId, lv, storyId) {
    const { story, char } = findCharAndStory(charId, storyId);
    if (!story || !char) return;
    const targetLv = lv || (((S().affectionLevels || {})[charId] || { level: 1 }).level);
    current = { charId, storyId: story.id, lv: Math.max(2, targetLv), artBusy: false, storyBusy: false };
    renderModal();
    const key = `${char.id}_${current.lv}`;
    const hasKey = (S().apiKeys || []).some(k => String(k || '').trim());
    const mem = ensureMemories(story)[key];
    if (hasKey && (!mem || !mem.aiGenerated)) {
      if (mem) mem.aiGenerated = true;
      genStory();
    }
  }

  function watch() {
    const orig = window.openStoryDetail;
    if (typeof orig === 'function' && !orig.__lvupWrapped) {
      const w = function () {
        const r = orig.apply(this, arguments);
        setTimeout(renderBanner, 80);
        return r;
      };
      w.__lvupWrapped = true;
      window.openStoryDetail = w;
    }
    setTimeout(renderBanner, 500);
    setInterval(() => { if (!document.hidden) renderBanner(); }, 4000);
  }

  window.onCharLevelUp = onCharLevelUp;
  window.LevelUp = { open, close, claim, enterDate, genArt, genStory, renderBanner };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();
