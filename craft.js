// ===================== THỦ CÔNG MỸ NGHỆ (BÀN 9x12, GỘP 5 CHỦ ĐỀ) =====================
    const CRAFTS = {
      cake: { label: '🎂 Bánh', chain: [['🌾', 'Bột mì'], ['🥚', 'Trứng gà'], ['🍞', 'Bột nhào'], ['🥐', 'Bánh ra lò'], ['🧁', 'Cupcake'], ['🍰', 'Bánh kem'], ['🎂', 'Bánh sinh nhật'], ['🍮', 'Flan caramel'], ['🥧', 'Tart hoa quả'], ['🥞', 'Bánh ngàn lớp'], ['🍓', 'Bánh dâu hoàng gia'], ['🍯', 'Bánh mật ong thượng hạng'], ['💒', 'Bánh cưới ba tầng'], ['🏆', 'Bánh quán quân'], ['🎆', 'Bánh hoàng gia kim tuyến']] },
      flower: { label: '🌷 Hoa', chain: [['🌱', 'Hạt giống'], ['🌿', 'Mầm non'], ['🍀', 'Cây con'], ['🌷', 'Nụ hoa'], ['🌻', 'Hoa nở'], ['🌹', 'Hoa hồng'], ['💐', 'Bó hoa'], ['🌸', 'Cành anh đào'], ['🪷', 'Sen hồng'], ['🌺', 'Giỏ hoa nhiệt đới'], ['🏵️', 'Vòng hoa rực rỡ'], ['🪻', 'Vườn oải hương'], ['🌼', 'Cánh đồng hoa'], ['🦋', 'Vườn hoa bướm'], ['🌈', 'Vườn hoa cầu vồng']] },
      necklace: { label: '📿 Dây chuyền', chain: [['🪨', 'Đá thô'], ['🔹', 'Hạt cườm'], ['📿', 'Chuỗi hạt'], ['🔗', 'Dây xích'], ['🦪', 'Ngọc trai'], ['💎', 'Kim cương'], ['💫', 'Dây chuyền lấp lánh'], ['🌟', 'Mặt dây ngôi sao'], ['💠', 'Mặt dây đá quý'], ['🔮', 'Lục bảo huyền bí'], ['💖', 'Mặt dây trái tim'], ['🪙', 'Vòng cổ vàng khối'], ['💍', 'Bộ trang sức đôi'], ['👸', 'Vòng cổ công chúa'], ['👑', 'Dây chuyền hoàng hậu']] },
      lego: { label: '🧱 Lego (đồ ghép)', chain: [['🧱', 'Viên gạch'], ['🟦', 'Khối ghép'], ['🚗', 'Xe nhỏ'], ['🏠', 'Ngôi nhà'], ['🏰', 'Lâu đài'], ['🚀', 'Tên lửa'], ['🌆', 'Thành phố mô hình'], ['🚢', 'Tàu thủy'], ['✈️', 'Máy bay'], ['🎡', 'Công viên giải trí'], ['🏟️', 'Sân vận động'], ['🛰️', 'Trạm vũ trụ'], ['🌉', 'Cây cầu khổng lồ'], ['🗼', 'Tháp mô hình'], ['🌍', 'Thế giới thu nhỏ']] },
      teddy: { label: '🧸 Gấu len', chain: [['🧶', 'Cuộn len'], ['🧵', 'Sợi len se'], ['🧣', 'Khăn len'], ['🧦', 'Tất len'], ['🐥', 'Thú len nhỏ'], ['🧸', 'Gấu bông'], ['🎀', 'Gấu bông nơ'], ['🐰', 'Thỏ len'], ['🐻', 'Gấu len cỡ lớn'], ['🪆', 'Búp bê len'], ['🎠', 'Ngựa len'], ['🐘', 'Voi len khổng lồ'], ['🦄', 'Kỳ lân len'], ['🐉', 'Rồng len'], ['🌠', 'Gấu bông ngôi sao']] }
    };
    const THEMES = Object.keys(CRAFTS);
    const THEME_HUE = { cake: 28, flower: 335, necklace: 200, lego: 130, teddy: 265 };
    const CRAFT_COLS = 9, CRAFT_ROWS = 12, CRAFT_CELLS = 108;
    // Các số cân bằng game: chỉnh ở đây nếu thấy quá dễ / quá khó
    // Lượt mua nguyên liệu dùng chung mọi ván: tối đa 8, hồi 1 lượt sau mỗi 90 phút
    const BUY_REGEN_MS = 90 * 60000;
    function buyTokens() {
      const st = window.state, now = nowTs(), MAX = CRAFT_CFG.maxBuys;
      let b = st.craftBuys;
      if (!b || typeof b.n !== 'number' || typeof b.ts !== 'number') b = st.craftBuys = { n: MAX, ts: now };
      if (b.n >= MAX) { b.n = MAX; b.ts = now; }
      else {
        const k = Math.floor((now - b.ts) / BUY_REGEN_MS);
        if (k > 0) { b.n = Math.min(MAX, b.n + k); b.ts = b.n >= MAX ? now : b.ts + k * BUY_REGEN_MS; }
      }
      return b;
    }
    // Box miễn phí từ hoạt động khác (điểm danh, Sudoku...): tối đa 3 box ngẫu nhiên mỗi ngày (điểm danh mốc thưởng thì luôn được)
    const FREE_BOX_DAILY = 3;
    function grantFreeBox(chance, opt) {
      opt = opt || {};
      const st = window.state, today = new Date(nowTs() + 7 * 3600000).toISOString().slice(0, 10);
      if (!st.freeBox || st.freeBox.d !== today) st.freeBox = { d: today, n: 0 };
      if (!opt.force) { if (st.freeBox.n >= FREE_BOX_DAILY || Math.random() >= chance) return ''; }
      const r = Math.random(), tier = opt.tier || (r < 0.7 ? 'normal' : r < 0.95 ? 'silver' : 'gold');
      addBox(BOX_MIX, tier, 1);
      if (!opt.force) st.freeBox.n++;
      return boxLabelText(tier);
    }
    function buyNextMs() { const b = buyTokens(); return b.n >= CRAFT_CFG.maxBuys ? 0 : Math.max(0, b.ts + BUY_REGEN_MS - nowTs()); }
    const CRAFT_CFG = { startPieces: 40, buyPieces: 18, maxBuys: 8, orderSlots: 3, dailyRuns: 3,
      growEvery: 8, growCount: 1, stoneChance: 0.45, stoneMax: 10, stoneClean: 120000 };
    // Tiền công mỗi lần ghép (tính theo cấp tạo ra) — chơi càng nhiều càng có tiền, không cần đợi bán món Lv10
    const craftWage = (lv) => Math.round(1000 * Math.pow(1.45, lv - 1) / 100) * 100;
    // Chuỗi ghép liên tiếp cùng chủ đề trong 10 giây: mỗi nhịp +10% công, tối đa ×1.8
    const COMBO_WINDOW_MS = 10000, COMBO_MAX = 9;
    // Việc hôm nay: 3 mục tiêu, mỗi ngày làm lại từ đầu, thưởng tiền + box
    const CRAFT_DAILY_GOALS = [
      { id: 'merges', need: 40, money: 300000, tier: 'normal', label: 'Gộp 40 lần' },
      { id: 'orders', need: 3, money: 500000, tier: 'silver', label: 'Giao 3 đơn hàng' },
      { id: 'best', need: 8, money: 900000, tier: 'gold', label: 'Tạo 1 món Lv.8 trở lên' }
    ];
    // Đơn gấp: chỉ 1 đơn, hết 15 phút thì đổi đơn khác — phải vào game mới bắt được, thưởng ×2.5
    const RUSH_MS = 15 * 60000;

    // Đá rác: ô đặc biệt không ghép được, chỉ dọn bằng tiện ích (viên đầu mỗi ván miễn phí)
    const STONE = 9900, isStone = (c) => c === STONE;
    const stoneCount = (s) => s.board.filter(isStone).length;
    const BOX_MIX = 'mix';
    const BOX_TIERS = {
      normal: { label: 'thường', icon: '📦', pieces: 12 },
      silver: { label: 'bạc', icon: '🥈', pieces: 10 },
      gold: { label: 'vàng', icon: '🥇', pieces: 8 }
    };
    function boxLabelText(tier) {
      const bt = BOX_TIERS[tier] || { icon: '🎁', label: tier };
      return `${bt.icon} Box ${bt.label} (nhiều chủ đề)`;
    }
    // Đồ cũ (Lv1-7) còn trong túi vẫn giữ giá cũ. Đồ mới chỉ bán được từ Lv10.
    const CRAFT_PRICE_OLD = [0, 10000, 30000, 80000, 200000, 500000, 1200000, 3000000];
    const CRAFT_PRICE_HI = { 10: 4000000, 11: 7000000, 12: 12000000, 13: 21000000, 14: 37000000, 15: 65000000 };
    const CRAFT_MAX = 15;
    const CRAFT_SELL_MIN = 10;

    // Mỗi ô bàn lưu 1 số: chủ đề * 100 + cấp (0 = ô trống)
    const ccode = (t, lv) => t * 100 + lv;
    const cTheme = (c) => Math.floor(c / 100);
    const cLv = (c) => c % 100;

    // Thời giá: mỗi ngày mỗi loại có hệ số 0.7 - 1.4
    function craftMarketMult(type) {
      const s = new Date(nowTs()).toDateString() + type;
      let h = 0;
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      return 0.7 + (h % 71) / 100;
    }
    function craftPrice(type, level, giftOnly) {
      let base;
      if (level >= CRAFT_SELL_MIN) base = CRAFT_PRICE_HI[level] || 0;
      else if (giftOnly) return 0;
      else base = CRAFT_PRICE_OLD[level] || 0;
      return Math.round(base * craftMarketMult(type) / 1000) * 1000;
    }
    function craftSellable(it) { return it.level >= CRAFT_SELL_MIN || !it.giftOnly; }

    // ---------- Việc hôm nay & tiến độ trong ngày ----------
    function craftDayKey() { return new Date(nowTs() + 7 * 3600000).toISOString().slice(0, 10); }
    function craftDaily() {
      const st = window.state, d = craftDayKey();
      let x = st.craftDaily;
      if (!x || x.d !== d || typeof x.merges !== 'number') x = st.craftDaily = { d, merges: 0, orders: 0, best: 0, claimed: {} };
      return x;
    }
    function craftBump(key, v) {
      const d = craftDaily();
      if (key === 'best') d.best = Math.max(d.best || 0, v || 0);
      else d[key] = (d[key] || 0) + (v || 1);
    }
    function claimCraftDaily(id) {
      const g = CRAFT_DAILY_GOALS.find(x => x.id === id), d = craftDaily();
      if (!g || (d.claimed || {})[id]) return;
      const cur = g.id === 'best' ? (d.best || 0) : (d[id] || 0);
      if (cur < g.need) return craftToast('Chưa đạt mục tiêu này');
      d.claimed = d.claimed || {};
      d.claimed[id] = true;
      window.state.walletBalance = (window.state.walletBalance || 0) + g.money;
      addBox(BOX_MIX, g.tier, 1);
      mtrack('craftDaily', 1);
      saveStorage();
      renderCraftBoard();
      renderCraftSheet('orders');
      refreshWalletDisplay();
      craftToast(`✅ Xong việc: +${g.money.toLocaleString('vi-VN')}đ + ${boxLabelText(g.tier)}`);
    }
    function refreshWalletDisplay() {
      const el = document.getElementById('life-wallet-display');
      if (el) el.innerText = (window.state.walletBalance || 0).toLocaleString('vi-VN') + ' VNĐ';
    }

    function craftBagButtons(obj) {
      const price = craftPrice(obj.craftType, obj.level, obj.giftOnly);
      let h = '';
      if (craftSellable(obj)) {
        h += `<button class="action-text-btn" onclick="sellCraftItem('${obj.uniqueId}')">Bán ~${price.toLocaleString('vi-VN')}</button> `;
        if ((obj.qty || 1) > 1) h += `<button class="action-text-btn" onclick="sellCraftItem('${obj.uniqueId}', true)">Bán hết</button> `;
      } else {
        h += `<span style="font-size:0.7rem;color:#718096;">Chỉ để tặng</span> `;
      }
      h += `<button class="action-text-btn" onclick="openSelectCharGiftModal('${obj.uniqueId}')">Tặng</button>`;
      return h;
    }

    function updateCraftPreview() {
      const box = document.getElementById('craft-chain-preview');
      if (!box) return;
      box.innerHTML = THEMES.map(t => `<div style="margin:2px 0;"><b style="font-size:0.75rem;">${CRAFTS[t].label}</b><div style="font-size:1.05rem;line-height:1.3;word-break:break-all;">${CRAFTS[t].chain.map(x => x[0]).join('')}</div></div>`).join('');
      const info = document.getElementById('craft-market-info');
      if (info) {
        info.innerHTML = '<b>Thời giá hôm nay:</b> ' + THEMES.map(k => `${CRAFTS[k].label.split(' ')[0]} ×${craftMarketMult(k).toFixed(2)}`).join(' | ') +
          `<br>Giá bán gốc (chỉ từ Lv10): ` + [10, 11, 12, 13, 14, 15].map(l => `Lv${l} ${(CRAFT_PRICE_HI[l]).toLocaleString('vi-VN')}`).join(' | ') +
          `<br>Có tối đa ${CRAFT_CFG.maxBuys} lượt mua nguyên liệu (tốn tiền), hồi 1 lượt sau mỗi 90 phút. Thêm nguyên liệu bằng box từ tab Nhiệm Vụ. Cứ ${CRAFT_CFG.growEvery} lần ghép bàn mọc thêm ${CRAFT_CFG.growCount} miếng và đôi khi có đá 🪨 (dọn trong 🧰 Tiện ích). Mỗi lần ghép có tiền công, ghép liên tiếp cùng chủ đề trong 10 giây được nhân thưởng 🔥. Tối đa ${CRAFT_CFG.dailyRuns} ván mỗi ngày: đã chơi ${window.state.dailyCraftCount || 0}/${CRAFT_CFG.dailyRuns}.`;
      }
      const btn = document.getElementById('craft-start-btn');
      if (btn) btn.innerText = window.state.craftSession ? '▶ Tiếp tục ván đang làm' : '🛠 Bắt Đầu Ván Mới';
    }

    function renderCraftBag() {
      const box = document.getElementById('craft-bag-container');
      if (!box) return;
      const items = (window.state.inventory || []).filter(i => i.kind === 'craft');
      if (items.length === 0) { box.innerHTML = '<div style="font-size:0.8rem;color:#888;text-align:center;">Chưa có đồ thủ công nào.</div>'; return; }
      box.innerHTML = '';
      items.forEach(obj => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;background:#fff;border:1px solid #90d4b8;border-radius:8px;padding:6px 8px;font-size:0.8rem;flex-wrap:wrap;';
        row.innerHTML = `<span>${obj.name}</span><span style="display:flex;gap:4px;flex-shrink:0;align-items:center;flex-wrap:wrap;">${craftBagButtons(obj)}</span>`;
        box.appendChild(row);
      });
    }

    function setCraftQty(it, q) {
      const base = it.name.replace(/\s*\(x\d+\)$/, '');
      it.qty = q;
      it.name = q > 1 ? `${base} (x${q})` : base;
    }

    function addCraftToBag(type, lvl, giftOnly) {
      if (!window.state.inventory) window.state.inventory = [];
      const inv = window.state.inventory;
      const ex = inv.find(i => i.kind === 'craft' && i.craftType === type && i.level === lvl && !!i.giftOnly === !!giftOnly);
      if (ex) { setCraftQty(ex, (ex.qty || 1) + 1); return; }
      const info = CRAFTS[type].chain[lvl - 1];
      const baseName = `${info[0]} ${info[1]} (Lv.${lvl})`;
      inv.push({
        id: 'craft-' + type + '-' + lvl,
        kind: 'craft',
        craftType: type,
        level: lvl,
        giftOnly: !!giftOnly,
        name: baseName,
        singleName: baseName + ' tự làm',
        qty: 1,
        tag: 'handmade',
        desc: `Đồ thủ công tự làm cấp ${lvl}` + (giftOnly ? ' (chỉ để tặng)' : ''),
        uniqueId: 'inv-' + Date.now() + Math.random()
      });
    }

    function sellCraftItem(uniqueId, all) {
      const inv = window.state.inventory || [];
      const idx = inv.findIndex(i => i.uniqueId === uniqueId);
      if (idx === -1) return;
      const it = inv[idx];
      if (!craftSellable(it)) return alert('Món này chỉ để tặng, không bán được (chỉ bán từ Lv10 trở lên).');
      const have = it.qty || 1;
      const qty = all ? have : 1;
      const unit = craftPrice(it.craftType, it.level, it.giftOnly);
      const total = unit * qty;
      const nm = it.name.replace(/\s*\(x\d+\)$/, '');
      if (!confirm(`Bán ${qty}x "${nm}" với giá ${total.toLocaleString('vi-VN')} VNĐ (thời giá hôm nay ×${craftMarketMult(it.craftType).toFixed(2)})?`)) return;
      if (qty >= have) inv.splice(idx, 1); else setCraftQty(it, have - qty);
      window.state.walletBalance = (window.state.walletBalance || 0) + total;
      mtrack('sells', qty);
      saveStorage();
      renderLifeModeUI();
      alert(`💰 Đã bán, nhận ${total.toLocaleString('vi-VN')} VNĐ.`);
    }

    // ---------- Box nguyên liệu (ngẫu nhiên nhiều chủ đề) ----------
    function addBox(theme, tier, n) {
      if (!window.state.boxes) window.state.boxes = {};
      const k = BOX_MIX + '_' + tier;
      window.state.boxes[k] = (window.state.boxes[k] || 0) + (n || 1);
    }
    function boxTierTotal(tier) {
      const bs = window.state.boxes || {};
      let n = bs[BOX_MIX + '_' + tier] || 0;
      THEMES.forEach(t => { n += bs[t + '_' + tier] || 0; });
      return n;
    }
    function boxCount(theme, tier) {
      if (theme === BOX_MIX) return boxTierTotal(tier);
      return (window.state.boxes && window.state.boxes[theme + '_' + tier]) || 0;
    }
    function consumeBox(tier) {
      const bs = window.state.boxes;
      if (!bs) return false;
      const mixKey = BOX_MIX + '_' + tier;
      if ((bs[mixKey] || 0) > 0) { bs[mixKey]--; return true; }
      for (const t of THEMES) {
        const k = t + '_' + tier;
        if ((bs[k] || 0) > 0) { bs[k]--; return true; }
      }
      return false;
    }
    function totalBoxes() {
      let n = 0;
      Object.values(window.state.boxes || {}).forEach(v => { n += v || 0; });
      return n;
    }

    // ---------- Sinh nguyên liệu ----------
    // Tỉ lệ ra cấp cao phụ thuộc số món cấp cao CỦA CÙNG CHỦ ĐỀ đang có trên bàn
    function themeStats(board, tIdx) {
      let n3 = 0, n5 = 0, n7 = 0;
      for (const c of board) {
        if (c && cTheme(c) === tIdx) {
          const l = cLv(c);
          if (l >= 3) n3++;
          if (l >= 5) n5++;
          if (l >= 7) n7++;
        }
      }
      return { n3, n5, n7 };
    }
    function spawnLevel(board, tIdx) {
      const st = themeStats(board, tIdx);
      const p4 = Math.min(0.08, 0.01 * st.n7);
      const p3 = Math.min(0.22, 0.02 * st.n5);
      const p2 = Math.min(0.40, 0.04 * st.n3);
      const r = Math.random();
      if (r < p4) return 4;
      if (r < p4 + p3) return 3;
      if (r < p4 + p3 + p2) return 2;
      return 1;
    }
    function boxLevel(tier, board, tIdx) {
      const r = Math.random() * 100;
      if (tier === 'silver') return r < 55 ? 2 : (r < 90 ? 3 : 4);
      if (tier === 'gold') return r < 50 ? 3 : (r < 85 ? 4 : 5);
      return spawnLevel(board, tIdx);
    }
    function placePieces(s, tIdx, n, tier) {
      const free = [];
      s.board.forEach((v, i) => { if (!v) free.push(i); });
      jgShuffle(free);
      const take = free.slice(0, n);
      take.forEach(i => { s.board[i] = ccode(tIdx, boxLevel(tier || 'normal', s.board, tIdx)); });
      recalcBest(s);
      return take.length;
    }
    // Mở 1 box ra nhiều chủ đề ngẫu nhiên (tối thiểu 2 chủ đề khác nhau)
    function placeMixedPieces(s, n, tier) {
      const free = [];
      s.board.forEach((v, i) => { if (!v) free.push(i); });
      jgShuffle(free);
      const take = free.slice(0, n);
      const drops = {};
      if (!take.length) return drops;
      const maxT = Math.min(THEMES.length, take.length);
      const k = maxT >= 2 ? jgRand(2, maxT) : 1;
      const pool = jgShuffle(THEMES.map((_, i) => i)).slice(0, k);
      take.forEach((cellIdx, idx) => {
        const ti = idx < pool.length ? pool[idx] : pool[Math.floor(Math.random() * pool.length)];
        s.board[cellIdx] = ccode(ti, boxLevel(tier || 'normal', s.board, ti));
        const th = THEMES[ti];
        drops[th] = (drops[th] || 0) + 1;
      });
      recalcBest(s);
      return drops;
    }
    function recalcBest(s) {
      if (!s.best) s.best = {};
      THEMES.forEach(t => { if (typeof s.best[t] !== 'number') s.best[t] = 0; });
      s.board.forEach(c => {
        if (!c || isStone(c)) return;
        const t = THEMES[cTheme(c)];
        if (cLv(c) > s.best[t]) s.best[t] = cLv(c);
      });
    }
    function freeCells(s) { return s.board.filter(v => !v).length; }
    // Mua ngẫu nhiên: giá mỗi miếng = trung bình giá 5 chủ đề (theo cấp cao nhất đã làm), tính theo số miếng thực nhận
    function buyCost(s, n) {
      const avg = THEMES.reduce((a, t) => a + 8000 + 3000 * Math.max(1, s.best[t] || 1), 0) / THEMES.length;
      return Math.round(avg * Math.min(n, CRAFT_CFG.buyPieces) / 12 / 100) * 100;
    }

    // ---------- Đơn hàng (tùy chọn) ----------
    const orderUnit = (lv) => Math.round(7000 * Math.pow(1.8, lv - 2) / 100) * 100;
    function randOrderLv() {
      // Cấp ngẫu nhiên hoàn toàn, trộn dễ-vừa-khó chứ không tăng dần cố định theo cấp cao nhất
      const r = Math.random();
      if (r < 0.48) return jgRand(2, 4);
      if (r < 0.80) return jgRand(5, 6);
      if (r < 0.94) return jgRand(7, 8);
      return 9;
    }
    function genOrderNeed() {
      const count = Math.random() < 0.65 ? 2 : 3;
      const ts = jgShuffle(THEMES.slice()).slice(0, count);
      return ts.map(t => ({ t, lv: randOrderLv(), n: 1 }));
    }
    function genOrder(s) {
      const need = genOrderNeed();
      const maxLv = Math.max(...need.map(x => x.lv));
      const money = Math.round(need.reduce((a, x) => a + orderUnit(x.lv) * x.n, 0) * 1.6 / 100) * 100;
      const o = { id: 'o' + Date.now() + Math.floor(Math.random() * 1e5), need, money };
      if (Math.random() < 0.4) o.box = { theme: BOX_MIX, tier: maxLv >= 7 ? 'silver' : 'normal' };
      return o;
    }
    // Trả về danh sách ô sẽ bị lấy (dùng món đúng cấp hoặc cao hơn, ưu tiên cấp thấp), hoặc null nếu chưa đủ
    function orderPick(s, o) {
      const used = new Set();
      const picks = [];
      for (const nd of o.need) {
        const ti = THEMES.indexOf(nd.t);
        const cand = [];
        s.board.forEach((c, i) => { if (c && cTheme(c) === ti && cLv(c) >= nd.lv && !used.has(i)) cand.push(i); });
        cand.sort((a, b) => s.board[a] - s.board[b]);
        if (cand.length < nd.n) return null;
        cand.slice(0, nd.n).forEach(i => { used.add(i); picks.push(i); });
      }
      return picks;
    }
    function skipOrder(id) {
      const s = window.state.craftSession;
      if (!s) return;
      const k = s.orders.findIndex(o => o.id === id);
      if (k < 0) return;
      s.orders[k] = genOrder(s);
      craftPersist(true);
      renderCraftSheet('orders');
      craftToast('🔄 Đã bỏ qua, roll đơn mới');
    }
    function deliverOrder(id) {
      const s = window.state.craftSession;
      if (!s) return;
      const k = s.orders.findIndex(o => o.id === id);
      if (k < 0) return;
      const o = s.orders[k];
      const picks = orderPick(s, o);
      if (!picks) return craftToast('Chưa đủ nguyên liệu cho đơn này!');
      picks.forEach(i => { s.board[i] = 0; });
      window.state.walletBalance = (window.state.walletBalance || 0) + o.money;
      if (o.box) addBox(BOX_MIX, o.box.tier, 1);
      s.orders[k] = genOrder(s);
      craftBump('orders', 1);
      mtrack('orders', 1);
      craftSel = -1;
      craftPersist(true);
      renderCraftBoard();
      renderCraftSheet('orders');
      refreshWalletDisplay();
      craftToast(`✅ Giao đơn xong! +${o.money.toLocaleString('vi-VN')}đ${o.box ? ' + ' + boxLabelText(o.box.tier) : ''}`);
    }

    // Đơn gấp: 1 đơn duy nhất, kết hợp nhiều mảng + cấp ngẫu nhiên, làm trong 15 phút, thưởng ×2.5 kèm box bạc
    function genRushOrder(s) {
      const need = genOrderNeed();
      const money = Math.round(need.reduce((a, x) => a + orderUnit(x.lv) * x.n, 0) * 2.5 / 100) * 100;
      return { id: 'r' + Date.now() + Math.floor(Math.random() * 1e5), need, money, exp: nowTs() + RUSH_MS };
    }
    function rushNeed(r) {
      if (r && Array.isArray(r.need) && r.need.length) return r.need;
      return r && r.t && r.lv ? [{ t: r.t, lv: r.lv, n: 1 }] : [];
    }
    function rushNow(s) {
      if (!s.rush || !s.rush.exp || s.rush.exp <= nowTs()) s.rush = genRushOrder(s);
      return s.rush;
    }
    function rushPick(s, r) {
      const need = rushNeed(r);
      return need.length ? orderPick(s, { need }) : null;
    }
    function skipRush() {
      const s = window.state.craftSession;
      if (!s) return;
      s.rush = genRushOrder(s);
      craftPersist(true);
      renderCraftSheet('orders');
      craftToast('🔄 Đã bỏ qua, roll đơn gấp mới');
    }
    function deliverRush() {
      const s = window.state.craftSession;
      if (!s) return;
      const r = rushNow(s);
      const picks = rushPick(s, r);
      if (!picks) return craftToast('Chưa đủ nguyên liệu cho đơn gấp!');
      picks.forEach(i => { s.board[i] = 0; });
      window.state.walletBalance = (window.state.walletBalance || 0) + r.money;
      addBox(BOX_MIX, 'silver', 1);
      craftBump('orders', 1);
      mtrack('orders', 1);
      s.rush = genRushOrder(s);
      craftSel = -1;
      craftPersist(true);
      renderCraftBoard();
      renderCraftSheet('orders');
      refreshWalletDisplay();
      craftToast(`⏱ Giao đơn gấp xong! +${r.money.toLocaleString('vi-VN')}đ + ${boxLabelText('silver')}`);
    }

    // ---------- Ván chơi ----------
    let craftSel = -1, craftPop = -1, craftSaveTimer = null, craftSheetKind = null, craftBound = false, craftDrag = null, craftToastTimer = null;

    function newCraftSession() {
      const s = { v: 2, autoUsed: false, board: Array(CRAFT_CELLS).fill(0), buys: 0, spent: 0, merges: 0, best: {}, orders: [], wage: 0, combo: null, rush: null };
      THEMES.forEach(t => { s.best[t] = 0; });
      const cells = jgShuffle(Array.from({ length: CRAFT_CELLS }, (_, i) => i)).slice(0, CRAFT_CFG.startPieces);
      cells.forEach((i, k) => { s.board[i] = ccode(k % THEMES.length, 1); });
      recalcBest(s);
      for (let k = 0; k < CRAFT_CFG.orderSlots; k++) s.orders.push(genOrder(s));
      craftDaily();
      s.rush = genRushOrder(s);
      return s;
    }

    function craftPersist(now) {
      if (craftSaveTimer) { clearTimeout(craftSaveTimer); craftSaveTimer = null; }
      if (now) { saveStorage(); return; }
      craftSaveTimer = setTimeout(() => { craftSaveTimer = null; saveStorage(); }, 1200);
    }

    function craftToast(msg) {
      const el = document.getElementById('craft-toast');
      if (!el) return;
      el.innerText = msg;
      el.style.display = 'block';
      if (craftToastTimer) clearTimeout(craftToastTimer);
      craftToastTimer = setTimeout(() => { el.style.display = 'none'; }, 1800);
    }

    function startCraftGame() {
      checkDailyReset();
      if (!window.state.craftSession) {
        if ((window.state.dailyCraftCount || 0) >= CRAFT_CFG.dailyRuns) {
          return alert(`Bạn đã hết ${CRAFT_CFG.dailyRuns} ván thủ công trong ngày hôm nay! Hãy quay lại vào ngày mai.`);
        }
        window.state.dailyCraftCount = (window.state.dailyCraftCount || 0) + 1;
        window.state.craftSession = newCraftSession();
        saveStorage();
        renderLifeModeUI();
      }
      craftSel = -1;
      bindCraftBoard();
      document.getElementById('craft-screen').classList.add('active');
      renderCraftSheet(null);
      requestAnimationFrame(() => { fitCraftBoard(); renderCraftBoard(); });
    }

    function fitCraftBoard() {
      const wrap = document.getElementById('craft-board-wrap');
      const el = document.getElementById('craft-board');
      if (!wrap || !el) return;
      const w = wrap.clientWidth - 8, h = wrap.clientHeight - 8;
      const size = Math.max(200, Math.floor(Math.min(w, h * CRAFT_COLS / CRAFT_ROWS)));
      el.style.width = size + 'px';
      el.style.height = Math.floor(size * CRAFT_ROWS / CRAFT_COLS) + 'px';
      el.style.fontSize = Math.floor(size / CRAFT_COLS * 0.58) + 'px';
    }
    window.addEventListener('resize', () => {
      const sc = document.getElementById('craft-screen');
      if (sc && sc.classList.contains('active')) fitCraftBoard();
    });

    function renderCraftBoard() {
      const s = window.state.craftSession;
      if (!s) return;
      const pop = craftPop; craftPop = -1;
      const el = document.getElementById('craft-board');
      el.innerHTML = s.board.map((c, i) => {
        if (!c) return `<div class="craft-cell" data-i="${i}"></div>`;
        if (isStone(c)) return `<div class="craft-cell stone${craftSel === i ? ' sel' : ''}" data-i="${i}">🪨</div>`;
        const th = THEMES[cTheme(c)], lv = cLv(c), info = CRAFTS[th].chain[lv - 1];
        const hue = THEME_HUE[th];
        const hi = lv >= CRAFT_SELL_MIN;
        const bg = hi ? 'linear-gradient(135deg,#fff3b0,#ffd166)' : `hsl(${hue},75%,${93 - Math.min(lv, 9) * 2.5}%)`;
        const bd = hi ? '#d69e2e' : `hsl(${hue},55%,62%)`;
        return `<div class="craft-cell${craftSel === i ? ' sel' : ''}${pop === i ? ' pop' : ''}" data-i="${i}" style="background:${bg};border-color:${bd};">${info[0]}<span class="craft-lv">${lv}</span></div>`;
      }).join('');
      updateCraftHud();
    }

    function updateCraftHud() {
      const s = window.state.craftSession;
      if (!s) return;
      const m = document.getElementById('craft-hud-money');
      if (m) m.innerText = '💲 ' + (window.state.walletBalance || 0).toLocaleString('vi-VN');
      const cb = document.getElementById('craft-hud-combo');
      if (cb) {
        const c = s.combo, fresh = c && nowTs() - c.at <= COMBO_WINDOW_MS && c.n > 1;
        if (fresh) { cb.innerText = '🔥 ×' + (1 + 0.1 * (c.n - 1)).toFixed(1); cb.style.display = ''; }
        else cb.style.display = 'none';
      }
      const ch = document.getElementById('craft-chips');
      if (ch) {
        ch.innerHTML = THEMES.map(t => {
          const lv = s.best[t] || 0;
          const info = lv ? CRAFTS[t].chain[lv - 1] : CRAFTS[t].chain[0];
          return `<span style="background:hsl(${THEME_HUE[t]},75%,92%);border:1px solid hsl(${THEME_HUE[t]},55%,62%);border-radius:10px;padding:1px 6px;">${info[0]} ${lv ? 'Lv' + lv : '-'}</span>`;
        }).join('');
      }
      const left = buyTokens().n;
      const bb = document.getElementById('craft-btn-buy'); if (bb) bb.innerText = `🛒 Mua (${left})`;
      const xb = document.getElementById('craft-btn-box'); if (xb) xb.innerText = `🎁 Box (${totalBoxes()})`;
      const tb = document.getElementById('craft-btn-tools'); if (tb) { const sc = stoneCount(s); tb.innerText = sc ? `🧰 Tiện ích 🪨${sc}` : '🧰 Tiện ích'; }
      const ob = document.getElementById('craft-btn-orders');
      if (ob) {
        const dl = craftDaily();
        const ready = CRAFT_DAILY_GOALS.filter(g => { const cur = g.id === 'best' ? (dl.best || 0) : (g.id === 'merges' ? dl.merges : dl.orders); return cur >= g.need && !(dl.claimed || {})[g.id]; }).length;
        ob.innerText = `📋 Đơn (${s.orders.length})${ready ? ' 🎯' + ready : ''}`;
      }
    }

    // ---------- Thao tác: chạm 2 ô hoặc kéo thả ----------
    function craftAct(from, to, isAuto) {
      const s = window.state.craftSession;
      const b = s.board;
      if (from === to || !b[from]) return false;
      if (!b[to]) return false;
      if (isStone(b[from]) || isStone(b[to])) return false;
      if (b[from] === b[to] && cLv(b[to]) < CRAFT_MAX) {
        b[to] = b[to] + 1;
        b[from] = 0;
        s.merges = (s.merges || 0) + 1;
        const th = THEMES[cTheme(b[to])], lv = cLv(b[to]);
        if (lv > (s.best[th] || 0)) s.best[th] = lv;
        craftPop = to;
        // Tiền công theo cấp tạo ra, chuỗi ghép cùng chủ đề trong 10 giây được cộng dồn
        let mult = 1;
        if (isAuto) s.combo = null;
        else {
          const c = s.combo, now = nowTs();
          const n = (c && c.t === th && now - c.at <= COMBO_WINDOW_MS) ? Math.min(COMBO_MAX, c.n + 1) : 1;
          s.combo = { t: th, n, at: now };
          mult = 1 + 0.1 * (n - 1);
        }
        const wage = Math.round(craftWage(lv) * mult);
        window.state.walletBalance = (window.state.walletBalance || 0) + wage;
        s.wage = (s.wage || 0) + wage;
        craftBump('merges', 1);
        craftBump('best', lv);
        showCraftGain(wage, mult);
        try { if (window.Sound) window.Sound.play('merge'); } catch (e) {}
        mtrack('merges', 1);
        mtrack('craftBest', lv, 'max');
        return 'merge';
      }
      return false;
    }

    let craftGainTimer = null, craftComboTimer = null;
    function showCraftGain(wage, mult) {
      const el = document.getElementById('craft-hud-gain');
      if (!el) return;
      el.innerText = '+' + wage.toLocaleString('vi-VN') + 'đ';
      el.style.display = '';
      if (craftGainTimer) clearTimeout(craftGainTimer);
      craftGainTimer = setTimeout(() => { el.style.display = 'none'; }, 1300);
      if (craftComboTimer) clearTimeout(craftComboTimer);
      craftComboTimer = setTimeout(() => updateCraftHud(), COMBO_WINDOW_MS + 80);
    }

    // Sắp xếp: gom cùng chủ đề thành cụm, trong cụm xếp theo cấp, không tốn lượt
    function craftSortBoard() {
      const s = window.state.craftSession; if (!s) return;
      // Đá đứng yên đúng ô cũ; chỉ xếp lại các món, lấp vào các ô không có đá
      const items = s.board.filter(v => v && !isStone(v)).sort((a, b) => cTheme(a) - cTheme(b) || cLv(a) - cLv(b));
      const nb = s.board.map(v => (v && isStone(v)) ? v : 0);
      let k = 0;
      for (let i = 0; i < nb.length && k < items.length; i++) { if (!nb[i]) nb[i] = items[k++]; }
      s.board = nb;
      craftSel = -1; craftPersist(); renderCraftBoard(); craftToast('🧹 Đã sắp xếp');
    }
    // Tự gộp: 1 lần mỗi ván, gộp mọi cặp giống nhau đang có trên bàn (1 vòng)
    function craftAutoMerge() {
      const s = window.state.craftSession; if (!s || s.autoUsed) return;
      const groups = {};
      s.board.forEach((v, i) => { if (v && !isStone(v) && cLv(v) < CRAFT_MAX) (groups[v] = groups[v] || []).push(i); });
      const pairs = [];
      Object.values(groups).forEach(g => { for (let k = 0; k + 1 < g.length; k += 2) pairs.push([g[k], g[k + 1]]); });
      if (!pairs.length) return craftToast('Chưa có cặp nào để gộp');
      pairs.forEach(([a, b]) => craftAct(a, b, true));
      s.autoUsed = true;
      craftSel = -1; craftPersist(true);
      craftToast(`⚡ Đã gộp ${pairs.length} cặp`);
      craftAfterAct('merge');
    }

    // Miếng tự mọc: cứ mỗi growEvery lần ghép, bàn mọc thêm growCount miếng ngẫu nhiên, đôi khi kèm 1 viên đá
    function craftGrow(s) {
      const E = CRAFT_CFG.growEvery;
      if (typeof s.growAt !== 'number') s.growAt = (Math.floor((s.merges || 0) / E) + 1) * E;
      let ev = 0, added = 0, stoned = 0;
      while ((s.merges || 0) >= s.growAt && ev < 3) {
        s.growAt += E; ev++;
        for (let k = 0; k < CRAFT_CFG.growCount; k++) if (freeCells(s) > 0) added += placePieces(s, Math.floor(Math.random() * THEMES.length), 1);
        if (Math.random() < CRAFT_CFG.stoneChance && stoneCount(s) < CRAFT_CFG.stoneMax) {
          const free = []; s.board.forEach((v, i) => { if (!v) free.push(i); });
          if (free.length) { s.board[free[Math.floor(Math.random() * free.length)]] = STONE; stoned++; }
        }
      }
      if ((s.merges || 0) >= s.growAt) s.growAt = (Math.floor((s.merges || 0) / E) + 1) * E;
      if (added || stoned) craftToast(`🌱 Mọc thêm ${added} miếng${stoned ? ' và 1 viên đá 🪨' : ''}`);
    }
    function craftCleanStone(all) {
      const s = window.state.craftSession; if (!s) return;
      const idx = []; s.board.forEach((v, i) => { if (isStone(v)) idx.push(i); });
      if (!idx.length) return craftToast('Bàn không có viên đá nào');
      const targets = all ? idx : [(craftSel >= 0 && isStone(s.board[craftSel])) ? craftSel : idx[Math.floor(Math.random() * idx.length)]];
      const cost = Math.max(0, (targets.length - (s.cleanUsed ? 0 : 1)) * CRAFT_CFG.stoneClean);
      if ((window.state.walletBalance || 0) < cost) return craftToast(`Không đủ tiền! Cần ${cost.toLocaleString('vi-VN')}đ`);
      window.state.walletBalance -= cost; s.spent = (s.spent || 0) + cost; s.cleanUsed = true;
      targets.forEach(i => { s.board[i] = 0; });
      craftSel = -1; craftPersist(true); renderCraftBoard(); renderCraftSheet('tools'); refreshWalletDisplay();
      craftToast(`🧹 Đã dọn ${targets.length} viên đá${cost ? ' (-' + cost.toLocaleString('vi-VN') + 'đ)' : ' (miễn phí)'}`);
    }
    function craftAfterAct(r) {
      if (r === 'merge') craftGrow(window.state.craftSession);
      if (r) { craftSel = -1; craftPersist(); }
      renderCraftBoard();
      if (r === 'merge') checkCraftStuck();
    }

    function tapCraftCell(i) {
      const s = window.state.craftSession;
      if (!s) return;
      const b = s.board;
      if (craftSel === -1) { if (b[i]) craftSel = i; renderCraftBoard(); return; }
      if (craftSel === i) { craftSel = -1; renderCraftBoard(); return; }
      const r = craftAct(craftSel, i);
      if (r) { craftAfterAct(r); return; }
      craftSel = b[i] ? i : -1;
      renderCraftBoard();
    }

    function bindCraftBoard() {
      if (craftBound) return;
      craftBound = true;
      const el = document.getElementById('craft-board');
      el.addEventListener('pointerdown', (e) => {
        const c = e.target.closest('[data-i]');
        const s = window.state.craftSession;
        if (!c || !s) return;
        const i = parseInt(c.dataset.i, 10);
        craftDrag = { i, x: e.clientX, y: e.clientY, moved: false, ghost: null, has: !!s.board[i] };
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      });
      el.addEventListener('pointermove', (e) => {
        const d = craftDrag;
        if (!d || !d.has) return;
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) {
          d.moved = true;
          const src = el.querySelector(`[data-i="${d.i}"]`);
          if (src) {
            src.classList.add('dragging');
            const g = src.cloneNode(true);
            g.className = 'craft-cell craft-ghost';
            g.style.width = src.offsetWidth + 'px';
            g.style.height = src.offsetHeight + 'px';
            g.style.fontSize = getComputedStyle(src).fontSize;
            document.body.appendChild(g);
            d.ghost = g;
          }
        }
        if (d.ghost) { d.ghost.style.left = e.clientX + 'px'; d.ghost.style.top = e.clientY + 'px'; }
      });
      const end = (e, cancel) => {
        const d = craftDrag;
        craftDrag = null;
        if (!d) return;
        if (d.ghost) d.ghost.remove();
        if (cancel) { renderCraftBoard(); return; }
        if (d.moved) {
          const t = document.elementFromPoint(e.clientX, e.clientY);
          const cell = t && t.closest ? t.closest('#craft-board [data-i]') : null;
          if (cell) { craftAfterAct(craftAct(d.i, parseInt(cell.dataset.i, 10))); return; }
          renderCraftBoard();
          return;
        }
        tapCraftCell(d.i);
      };
      el.addEventListener('pointerup', (e) => end(e, false));
      el.addEventListener('pointercancel', (e) => end(e, true));
    }

    // Bàn đầy và không còn cặp nào ghép được (cũng không giao đơn được) thì tự kết thúc
    function checkCraftStuck() {
      const s = window.state.craftSession;
      if (!s) return;
      if (s.board.some(v => !v)) return;
      const seen = {};
      const sc = stoneCount(s);
      if (sc && (!s.cleanUsed || (window.state.walletBalance || 0) >= CRAFT_CFG.stoneClean)) return; // còn dọn được đá thì chưa kẹt
      for (const v of s.board) {
        if (isStone(v)) continue;
        if (cLv(v) < CRAFT_MAX) {
          if (seen[v]) return;
          seen[v] = 1;
        }
      }
      if (s.orders.some(o => orderPick(s, o)) || rushPick(s, rushNow(s))) return;
      setTimeout(() => {
        alert('🧩 Bàn đã kẹt, không ghép được nữa! Ván tự động kết thúc.');
        finishCraft(true);
      }, 200);
    }

    // ---------- Bảng chọn phía dưới: mua / box / đơn hàng ----------
    function renderCraftSheet(kind) {
      const sh = document.getElementById('craft-sheet');
      const s = window.state.craftSession;
      if (!sh) return;
      if (!kind || !s) {
        craftSheetKind = null;
        sh.classList.remove('active');
        sh.innerHTML = '';
        sh.dataset.kind = '';
        return;
      }
      craftSheetKind = kind;
      sh.dataset.kind = kind;
      const titles = { buy: '🛒 Mua nguyên liệu', box: '🎁 Mở box nguyên liệu', orders: '📋 Đơn hàng & việc hôm nay', tools: '🧰 Tiện ích' };
      let html = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:var(--app-dark-green);">${titles[kind]}</b><button class="btn btn-outline" onclick="renderCraftSheet(null)">✖</button></div>`;
      const free = freeCells(s);

      if (kind === 'buy') {
        const left = buyTokens().n;
        html += `<div style="font-size:0.8rem;color:#718096;margin-bottom:6px;">Còn <b>${left}/${CRAFT_CFG.maxBuys}</b> lượt mua (hồi 1 lượt mỗi 90 phút${buyNextMs() ? ', lượt kế tiếp sau ' + Math.ceil(buyNextMs() / 60000) + ' phút' : ''}). Mỗi lượt nhận ${CRAFT_CFG.buyPieces} miếng thuộc các chủ đề NGẪU NHIÊN (cấp có thể cao hơn nếu bàn đã có món cao của chủ đề đó). Bàn còn ${free} ô trống.</div>`;
        const n = Math.min(free, CRAFT_CFG.buyPieces), cost = buyCost(s, n), dis = left <= 0 || free <= 0;
        html += `<div class="shop-item-row" style="margin-bottom:6px;"><div><b>🎲 Mua ngẫu nhiên</b><div style="font-size:0.75rem;color:#718096;">${n} miếng, chủ đề ngẫu nhiên</div></div><button class="btn btn-pink" ${dis ? 'disabled style="opacity:.5"' : ''} onclick="buyCraftMaterials()">-${cost.toLocaleString('vi-VN')}đ · +${n}</button></div>`;
      } else if (kind === 'tools') {
        const sc = stoneCount(s), row = (t, d, btn) => `<div class="shop-item-row" style="margin-bottom:6px;"><div><b>${t}</b><div style="font-size:0.75rem;color:#718096;">${d}</div></div>${btn}</div>`;
        const c1 = s.cleanUsed ? CRAFT_CFG.stoneClean : 0, call = Math.max(0, (sc - (s.cleanUsed ? 0 : 1)) * CRAFT_CFG.stoneClean);
        html += row('🧹 Xếp bàn', 'Gom cùng chủ đề thành cụm, miễn phí', `<button class="btn btn-outline" onclick="craftSortBoard();renderCraftSheet(null)">Xếp</button>`);
        html += row('⚡ Gộp tự động', 'Gộp mọi cặp giống nhau (1 lần mỗi ván)', `<button class="btn btn-outline" ${s.autoUsed ? 'disabled style="opacity:.5"' : ''} onclick="craftAutoMerge();renderCraftSheet(null)">${s.autoUsed ? 'Đã dùng' : 'Gộp'}</button>`);
        html += row(`🪨 Dọn 1 viên (bàn có ${sc})`, 'Chạm viên đá trên bàn để chọn, không chọn thì dọn ngẫu nhiên. Viên đầu mỗi ván miễn phí', `<button class="btn btn-pink" ${sc ? '' : 'disabled style="opacity:.5"'} onclick="craftCleanStone(false)">${c1 ? '-' + c1.toLocaleString('vi-VN') + 'đ' : 'Miễn phí'}</button>`);
        if (sc > 1) html += row('🪨 Dọn hết đá', `Dọn cả ${sc} viên một lần`, `<button class="btn btn-pink" onclick="craftCleanStone(true)">${call ? '-' + call.toLocaleString('vi-VN') + 'đ' : 'Miễn phí'}</button>`);
      } else if (kind === 'box') {
        let any = false;
        Object.keys(BOX_TIERS).forEach(tier => {
          const c = boxTierTotal(tier);
          if (c <= 0) return;
          any = true;
          const bt = BOX_TIERS[tier];
          html += `<div class="shop-item-row" style="margin-bottom:6px;"><div><b>${bt.icon} Box ${bt.label} · nhiều chủ đề</b><div style="font-size:0.75rem;color:#718096;">Có ${c} · mở ra ${bt.pieces} miếng ngẫu nhiên nhiều chủ đề${tier === 'silver' ? ' (Lv2-4)' : (tier === 'gold' ? ' (Lv3-5)' : '')}</div></div><button class="btn btn-pink" onclick="openCraftBox('${tier}')">Mở</button></div>`;
        });
        if (!any) html += '<div style="font-size:0.85rem;color:#888;text-align:center;padding:10px;">Chưa có box nào. Làm nhiệm vụ ở tab Nhiệm Vụ để nhận box nhé!</div>';
        else html += `<div style="font-size:0.75rem;color:#718096;">Bàn còn ${free} ô trống (cần đủ chỗ để mở). Mỗi box trộn ngẫu nhiên từ 2 chủ đề trở lên.</div>`;
      } else if (kind === 'orders') {
        html += '<div style="font-size:0.8rem;color:#718096;margin-bottom:6px;">Đủ món thì bấm <b>Giao</b>, không thích thì bấm <b>Bỏ qua</b> để roll đơn mới. Mỗi đơn kết hợp nhiều chủ đề và cấp ngẫu nhiên.</div>';
        const r = rushNow(s), rList = rushNeed(r), okR = !!rushPick(s, r);
        const rNeedTxt = rList.map(n => { const info = CRAFTS[n.t].chain[n.lv - 1]; return `${info[0]} ${info[1]} (Lv.${n.lv}+)`; }).join(' + ');
        const mins = Math.max(1, Math.ceil((r.exp - nowTs()) / 60000));
        html += `<div class="shop-item-row" style="margin-bottom:8px;border:2px solid #ed8936;border-radius:10px;padding:8px;background:#fffaf0;flex-direction:column;align-items:stretch;gap:6px;">
          <div style="min-width:0;">
            <div style="font-size:0.84rem;font-weight:bold;color:#c05621;">⏱ Đơn gấp · còn ${mins} phút${okR ? ' · Đủ món' : ''}</div>
            <div style="font-size:0.82rem;margin-top:2px;color:#2d3748;">${rNeedTxt}</div>
            <div style="font-size:0.75rem;color:#2c7a7b;margin-top:2px;">💲 ${r.money.toLocaleString('vi-VN')} + ${boxLabelText('silver')}</div>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="btn ${okR ? 'btn-pink' : 'btn-outline'}" style="flex:1;padding:6px 10px;font-size:0.8rem;${okR ? '' : 'opacity:.5;'}" ${okR ? '' : 'disabled'} onclick="deliverRush()">Giao</button>
            <button class="btn btn-outline" style="padding:6px 10px;font-size:0.8rem;" onclick="skipRush()">Bỏ qua</button>
          </div></div>`;
        s.orders.forEach(o => {
          const ok = !!orderPick(s, o);
          const needTxt = o.need.map(n => { const info = CRAFTS[n.t].chain[n.lv - 1]; return `${info[0]} ${info[1]} (Lv.${n.lv}+)`; }).join(' + ');
          const reward = `💲 ${o.money.toLocaleString('vi-VN')}` + (o.box ? ` + ${boxLabelText(o.box.tier)}` : '');
          const badge = ok ? '<span style="font-size:0.7rem;color:#2f855a;font-weight:bold;">✨ Đủ món · </span>' : '';
          html += `<div class="shop-item-row" style="margin-bottom:6px;flex-direction:column;align-items:stretch;gap:6px;${ok ? 'border:2px solid var(--app-green);' : ''}">
            <div style="min-width:0;">
              <div style="font-size:0.84rem;font-weight:bold;">${badge}${needTxt}</div>
              <div style="font-size:0.75rem;color:#2c7a7b;margin-top:2px;">${reward}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn ${ok ? 'btn-pink' : 'btn-outline'}" style="flex:1;padding:6px 10px;font-size:0.8rem;${ok ? '' : 'opacity:.5;'}" ${ok ? '' : 'disabled'} onclick="deliverOrder('${o.id}')">Giao</button>
              <button class="btn btn-outline" style="padding:6px 10px;font-size:0.8rem;" onclick="skipOrder('${o.id}')">Bỏ qua</button>
            </div></div>`;
        });
        const dl = craftDaily();
        html += '<div style="margin:10px 0 6px;font-weight:bold;color:var(--app-dark-green);">🎯 Việc hôm nay</div>';
        CRAFT_DAILY_GOALS.forEach(g => {
          const cur = g.id === 'best' ? (dl.best || 0) : (dl[g.id] || 0);
          const done = cur >= g.need, got = !!(dl.claimed || {})[g.id];
          const reward = `💲 ${g.money.toLocaleString('vi-VN')} + ${boxLabelText(g.tier)}`;
          html += `<div class="shop-item-row" style="margin-bottom:6px;"><div style="min-width:0;">
            <div style="font-size:0.85rem;font-weight:bold;">${g.label} <span style="color:#718096;font-weight:normal;">(${Math.min(cur, g.need)}/${g.need})</span></div>
            <div style="font-size:0.75rem;color:#2c7a7b;">${reward}</div></div>
            <button class="btn ${done && !got ? 'btn-pink' : 'btn-outline'}" ${done && !got ? '' : 'disabled style="opacity:.5"'} onclick="claimCraftDaily('${g.id}')">${got ? 'Đã nhận' : 'Nhận'}</button></div>`;
        });
      }
      sh.innerHTML = html;
      sh.classList.add('active');
    }
    function toggleCraftSheet(kind) {
      if (craftSheetKind === kind) renderCraftSheet(null);
      else renderCraftSheet(kind);
    }

    function buyCraftMaterials() {
      const s = window.state.craftSession;
      if (!s) return;
      if (buyTokens().n <= 0) return craftToast(`Hết lượt mua! Lượt kế tiếp hồi sau ${Math.ceil(buyNextMs() / 60000)} phút.`);
      const free = freeCells(s);
      if (free <= 0) return craftToast('Bàn đã đầy! Hãy ghép bớt trước.');
      const n = Math.min(free, CRAFT_CFG.buyPieces);
      const cost = buyCost(s, n);
      if ((window.state.walletBalance || 0) < cost) return craftToast(`Không đủ tiền! Cần ${cost.toLocaleString('vi-VN')}đ`);
      window.state.walletBalance -= cost;
      s.spent = (s.spent || 0) + cost;
      s.buys++; buyTokens().n--;
      const cnt = THEMES.map(() => 0);
      for (let i = 0; i < n; i++) cnt[Math.floor(Math.random() * THEMES.length)]++;
      cnt.forEach((c, ti) => { if (c > 0) placePieces(s, ti, c); });
      craftPersist(true);
      renderCraftBoard();
      renderCraftSheet('buy');
      refreshWalletDisplay();
    }

    function openCraftBox(a, b) {
      const tier = b || a;
      const s = window.state.craftSession;
      if (!s || !BOX_TIERS[tier] || boxTierTotal(tier) <= 0) return;
      const need = BOX_TIERS[tier].pieces;
      if (freeCells(s) < need) return craftToast(`Cần ít nhất ${need} ô trống để mở box này!`);
      if (!consumeBox(tier)) return;
      const drops = placeMixedPieces(s, need, tier);
      craftPersist(true);
      renderCraftBoard();
      renderCraftSheet('box');
      const txt = Object.keys(drops).map(t => `${CRAFTS[t].label.split(' ')[0]}×${drops[t]}`).join(' ');
      craftToast(`🎁 Mở box: ${txt}`);
    }

    function closeCraft() {
      craftPersist(true);
      renderCraftSheet(null);
      document.getElementById('craft-screen').classList.remove('active');
      renderLifeModeUI();
    }

    function requestFinishCraft() {
      const s = window.state.craftSession;
      if (!s) { closeCraft(); return; }
      const hi = s.board.filter(c => c && cLv(c) >= CRAFT_SELL_MIN).length;
      const msg = hi > 0
        ? `Kết thúc ván? Bạn có ${hi} món từ Lv10 trở lên sẽ vào túi để bán/tặng. Các món dưới Lv10 và đơn hàng chưa giao sẽ bị bỏ.`
        : 'Kết thúc ván? Chưa có món nào từ Lv10, chỉ món cao nhất được giữ lại để TẶNG (không bán được). Các món còn lại bị bỏ.';
      if (confirm(msg)) finishCraft(false);
    }

    function finishCraft(auto) {
      const s = window.state.craftSession;
      if (!s) return;
      if (craftSaveTimer) { clearTimeout(craftSaveTimer); craftSaveTimer = null; }

      const counts = {};
      s.board.forEach(c => { if (c && cLv(c) >= CRAFT_SELL_MIN) counts[c] = (counts[c] || 0) + 1; });
      const keys = Object.keys(counts).map(Number).sort((a, b) => cLv(b) - cLv(a));
      let summary = '', est = 0;

      if (keys.length > 0) {
        keys.forEach(code => {
          const th = THEMES[cTheme(code)], lv = cLv(code);
          for (let k = 0; k < counts[code]; k++) addCraftToBag(th, lv, false);
          est += craftPrice(th, lv) * counts[code];
          const info = CRAFTS[th].chain[lv - 1];
          summary += `${counts[code]}x ${info[0]} ${info[1]} (Lv.${lv})\n`;
        });
        summary = `Thu về:\n${summary}Giá bán ước tính hôm nay: ~${est.toLocaleString('vi-VN')} VNĐ.`;
      } else {
        let bestC = 0;
        s.board.forEach(c => { if (c && cLv(c) > cLv(bestC)) bestC = c; });
        if (bestC) {
          const th = THEMES[cTheme(bestC)], lv = cLv(bestC);
          addCraftToBag(th, lv, true);
          const info = CRAFTS[th].chain[lv - 1];
          summary = `Chưa có món nào từ Lv10 nên không có gì để bán.\nBạn giữ lại 1 món để tặng: ${info[0]} ${info[1]} (Lv.${lv}).`;
        } else {
          summary = 'Bàn trống, không có gì để giữ lại.';
        }
      }

      const spent = s.spent || 0, wage = s.wage || 0;
      window.state.craftSession = null;
      craftSel = -1;
      renderCraftSheet(null);
      document.getElementById('craft-screen').classList.remove('active');
      saveStorage();
      renderLifeModeUI();
      alert(`${auto ? '' : '✅ '}Kết thúc ván!\n${summary}\nTiền công ghép trong ván: ${wage.toLocaleString('vi-VN')} VNĐ.\nĐã chi nguyên liệu: ${spent.toLocaleString('vi-VN')} VNĐ.`);
    }

    // Ván cũ (bàn 12x12 một chủ đề) tự kết thúc khi vào bản mới
    function migrateOldCraft() {
      const old = window.state.craftSession;
      if (!old || old.v) return;
      const type = CRAFTS[old.type] ? old.type : 'cake';
      let best = 1;
      const counts = {};
      (old.board || []).forEach(v => { if (v > best) best = v; if (v >= CRAFT_SELL_MIN) counts[v] = (counts[v] || 0) + 1; });
      const lvls = Object.keys(counts);
      if (lvls.length) lvls.forEach(l => { for (let k = 0; k < counts[l]; k++) addCraftToBag(type, parseInt(l, 10), false); });
      else if (best > 1) addCraftToBag(type, Math.min(best, CRAFT_MAX), true);
      window.state.craftSession = null;
      saveStorage();
      setTimeout(() => alert('🧶 Ván thủ công cũ (bàn 12×12) đã tự kết thúc, đồ đã được đưa vào túi thủ công. Bàn mới 9×12 gộp 5 chủ đề đã sẵn sàng!'), 600);
    }
