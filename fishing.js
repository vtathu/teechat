// ===================== CÂU CÁ HOẠT HÌNH: NHÂN VẬT THẬT · TỦ ĐỒ · VẬT LÝ MƯỢT =====================
// Tách riêng khỏi play.js để giữ mã gọn gàng. Mọi dữ liệu người chơi vẫn lưu ở window.state.fishing.
(function () {
  const money = (n) => Math.round(n || 0).toLocaleString('vi-VN') + 'đ';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------- BẢNG CÁ (giữ nguyên màu c để tương thích PET.addFishToTank) ----------
  const FISH_DATA = [
    {
      id: 'bach-kim', c: 'Trắng', v: 12000, p: 0.620, pp: 0.420, name: 'Cá Bạch Kim',
      tier: 'Thường', body: '#e9f2f7', belly: '#ffffff', fin: '#a8cbe0', stripe: '#98bdd4',
      minCm: 14, maxCm: 28, agility: 0.62, speed: 0.48, jump: 0.22,
      desc: 'Loài cá sông vảy bạc lấp lánh, hiền lành và dễ kéo.'
    },
    {
      id: 'tro', c: 'Xám', v: 25000, p: 0.240, pp: 0.300, name: 'Cá Tro',
      tier: 'Khá', body: '#8fa3b5', belly: '#dce6ee', fin: '#5b7287', stripe: '#526577',
      minCm: 20, maxCm: 38, agility: 0.85, speed: 0.62, jump: 0.32,
      desc: 'Sống gần cọc gỗ, kéo hơi lì và thích lặn xuống đáy.'
    },
    {
      id: 'dong', c: 'Nâu', v: 55000, p: 0.090, pp: 0.160, name: 'Cá Đồng',
      tier: 'Hiếm', body: '#c4834b', belly: '#f4d8b3', fin: '#8a5228', stripe: '#7a4520',
      minCm: 26, maxCm: 48, agility: 1.08, speed: 0.74, jump: 0.45,
      desc: 'Thân tròn màu đồng óng, giật khỏe và hay bứt tốc bất ngờ.'
    },
    {
      id: 'hac-long', c: 'Đen', v: 140000, p: 0.035, pp: 0.080, name: 'Cá Hắc Long',
      tier: 'Rất hiếm', body: '#363d4a', belly: '#9ba6b8', fin: '#1d222b', stripe: '#5e6b82',
      minCm: 42, maxCm: 76, agility: 1.32, speed: 0.9, jump: 0.62,
      desc: 'Kẻ săn mồi bóng đêm, vây lưng sắc và rất hay nhảy khỏi mặt nước.'
    },
    {
      id: 'hoang-kim', c: 'Vàng', v: 380000, p: 0.012, pp: 0.032, name: 'Cá Hoàng Kim',
      tier: 'Quý', body: '#f5b83d', belly: '#fff1b8', fin: '#e57b25', stripe: '#cf6f17',
      minCm: 46, maxCm: 84, agility: 1.48, speed: 1.02, jump: 0.72,
      desc: 'Vảy vàng rực như nắng chiều, mang lại may mắn và rất giá trị.'
    },
    {
      id: 'rong-vang', c: 'Vàng', v: 900000, p: 0.003, pp: 0.008, name: 'Cá Rồng Vàng',
      tier: 'Truyền thuyết', rare: true, body: '#ffca44', belly: '#fff6c9', fin: '#dc4f24', stripe: '#a93b12',
      minCm: 68, maxCm: 118, agility: 1.66, speed: 1.15, jump: 0.88,
      desc: 'Huyền thoại bến sông với râu dài và vảy vàng ánh kim.'
    }
  ];
  const FISH_BY_ID = {};
  FISH_DATA.forEach(f => { FISH_BY_ID[f.id] = f; });

  function findFishByMeta(p) {
    if (!p) return FISH_DATA[0];
    if (p.id && FISH_BY_ID[p.id]) return FISH_BY_ID[p.id];
    return FISH_DATA.find(f => f.name === p.name) || FISH_DATA.find(f => f.c === p.c) || FISH_DATA[0];
  }

  // ---------- TỦ ĐỒ CẦN THỦ ----------
  const SKINS = [
    { id: 0, name: 'Trắng sáng', base: '#ffe2c9', shade: '#e8bc9b', cheek: 'rgba(240,126,134,.42)' },
    { id: 1, name: 'Hồng ấm', base: '#f7d1b2', shade: '#daa683', cheek: 'rgba(232,115,120,.38)' },
    { id: 2, name: 'Bánh mật', base: '#e2b28a', shade: '#c28a62', cheek: 'rgba(210,100,90,.32)' },
    { id: 3, name: 'Nâu khỏe', base: '#b98258', shade: '#8f5d3b', cheek: 'rgba(190,90,75,.28)' }
  ];
  const HAIR_COLORS = [
    { id: '#2e2422', name: 'Đen tuyền' },
    { id: '#593728', name: 'Nâu hạt dẻ' },
    { id: '#8c532c', name: 'Nâu mật' },
    { id: '#c89b54', name: 'Vàng rơm' },
    { id: '#d8dee9', name: 'Bạch kim' },
    { id: '#7a2c38', name: 'Đỏ rượu' }
  ];
  const TOP_COLORS = [
    { id: '#4f8577', name: 'Xanh rêu' },
    { id: '#4379b5', name: 'Xanh biển' },
    { id: '#d6a249', name: 'Vàng cát' },
    { id: '#c95c55', name: 'Đỏ gạch' },
    { id: '#e38ca6', name: 'Hồng phấn' },
    { id: '#f0ece1', name: 'Trắng kem' },
    { id: '#353c48', name: 'Đen than' },
    { id: '#cf7948', name: 'Cam đất' }
  ];
  const BOTTOM_COLORS = [
    { id: '#3c5268', name: 'Xanh denim' },
    { id: '#5c5548', name: 'Kaki nâu' },
    { id: '#343840', name: 'Đen xám' },
    { id: '#4e6353', name: 'Rêu đậm' },
    { id: '#8e6246', name: 'Nâu da' },
    { id: '#c4b89f', name: 'Be nhạt' }
  ];
  const HAIRS = [
    { id: 'ponytail', name: 'Đuôi ngựa', price: 0 },
    { id: 'long', name: 'Tóc dài', price: 0 },
    { id: 'short', name: 'Tóc ngắn', price: 0 },
    { id: 'bob', name: 'Tóc bob', price: 0 },
    { id: 'bun', name: 'Tóc búi', price: 0 },
    { id: 'wavy', name: 'Xoăn nhẹ', price: 0 }
  ];
  const HATS = [
    { id: 'none', name: 'Không đội', price: 0 },
    { id: 'nonla', name: 'Nón lá', price: 0 },
    { id: 'bucket', name: 'Tai bèo', price: 0 },
    { id: 'cap', name: 'Lưỡi trai', price: 0 },
    { id: 'straw', name: 'Mũ rơm', price: 0 },
    { id: 'captain', name: 'Thuyền trưởng', price: 120000 }
  ];
  const TOPS = [
    { id: 'vest', name: 'Gile câu cá', price: 0 },
    { id: 'tee', name: 'Áo thun', price: 0 },
    { id: 'baba', name: 'Áo bà ba', price: 0 },
    { id: 'jacket', name: 'Khoác gió', price: 0 },
    { id: 'hoodie', name: 'Hoodie ấm', price: 0 },
    { id: 'hawaii', name: 'Sơ mi biển', price: 0 },
    { id: 'pro', name: 'Giáp hoàng kim', price: 180000 }
  ];
  const BOTTOMS = [
    { id: 'waders', name: 'Yếm ủng câu', price: 0 },
    { id: 'cargo', name: 'Quần túi hộp', price: 0 },
    { id: 'jeans', name: 'Quần jean', price: 0 },
    { id: 'shorts', name: 'Quần short', price: 0 },
    { id: 'skirt', name: 'Váy xếp ly', price: 0 }
  ];
  const RODS = [
    { id: 'bamboo', name: 'Cần trúc mộc', price: 0, barBonus: 0, shaft: '#c8a566', accent: '#7c5c2e', reel: '#b9c0c8' },
    { id: 'fiberglass', name: 'Cần thủy tinh', price: 80000, barBonus: 0.04, shaft: '#46a6b8', accent: '#1d5466', reel: '#e4eef2' },
    { id: 'carbon', name: 'Carbon Pro', price: 250000, barBonus: 0.08, shaft: '#2d333d', accent: '#e04f4f', reel: '#d4dce6' },
    { id: 'gold', name: 'Cần Hoàng Kim', price: 650000, barBonus: 0.12, shaft: '#f5be49', accent: '#b83b1c', reel: '#fff0b3' }
  ];
  const ROD_BY_ID = {};
  RODS.forEach(r => { ROD_BY_ID[r.id] = r; });

  const DEFAULT_OUTFIT = {
    body: 'female',
    skin: 0,
    hair: 'ponytail',
    hairColor: '#593728',
    hat: 'nonla',
    top: 'vest',
    topColor: '#4f8577',
    bottom: 'waders',
    bottomColor: '#3c5268',
    rod: 'bamboo'
  };

  function ensureOutfit(fState) {
    if (!fState.outfit || typeof fState.outfit !== 'object') fState.outfit = Object.assign({}, DEFAULT_OUTFIT);
    const o = fState.outfit;
    if (o.body !== 'male' && o.body !== 'female') o.body = 'female';
    if (typeof o.skin !== 'number' || !SKINS[o.skin]) o.skin = 0;
    if (!HAIRS.some(x => x.id === o.hair)) o.hair = 'ponytail';
    if (!o.hairColor) o.hairColor = '#593728';
    if (!HATS.some(x => x.id === o.hat)) o.hat = 'nonla';
    if (!TOPS.some(x => x.id === o.top)) o.top = 'vest';
    if (!o.topColor) o.topColor = '#4f8577';
    if (!BOTTOMS.some(x => x.id === o.bottom)) o.bottom = 'waders';
    if (!o.bottomColor) o.bottomColor = '#3c5268';
    if (!ROD_BY_ID[o.rod]) o.rod = 'bamboo';
    if (!Array.isArray(fState.owned)) fState.owned = ['bamboo'];
    if (!fState.scene) fState.scene = 'auto';
    if (!fState.collection || typeof fState.collection !== 'object') fState.collection = {};
    if (typeof fState.totalCaught !== 'number') fState.totalCaught = 0;
    return o;
  }

  function isOwned(fState, item) {
    if (!item || !item.price) return true;
    return (fState.owned || []).indexOf(item.id) !== -1;
  }

  // ---------- TIỆN ÍCH MÀU ----------
  function shadeHex(hex, amt) {
    const h = String(hex || '#888888').replace('#', '');
    if (h.length !== 6) return hex;
    const n = parseInt(h, 16);
    const r = clamp(((n >> 16) & 255) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // ---------- VẼ CÁ CHI TIẾT (dùng chung cho sông, tay cầm, kết quả & sổ cá) ----------
  function drawFishSprite(ctx, fish, cx, cy, size, opts) {
    opts = opts || {};
    const time = opts.time || 0;
    const wag = opts.wag !== undefined ? opts.wag : Math.sin(time * 9) * 0.28;
    const angle = opts.angle || 0;
    const silhouette = !!opts.silhouette;
    const flip = !!opts.flip;
    const glow = !!opts.glow || (fish.rare && !silhouette);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    if (flip) ctx.scale(-1, 1);
    const s = size / 40;
    ctx.scale(s, s);

    if (glow && !silhouette) {
      const gr = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      gr.addColorStop(0, fish.rare ? 'rgba(255,220,90,.55)' : 'rgba(255,214,102,.32)');
      gr.addColorStop(1, 'rgba(255,214,102,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    }

    const bodyCol = silhouette ? 'rgba(12, 42, 62, 0.34)' : fish.body;
    const finCol = silhouette ? 'rgba(12, 42, 62, 0.28)' : fish.fin;
    const tailWag = wag * 10;

    // Đuôi
    ctx.save();
    ctx.translate(-17, 0);
    ctx.rotate(wag * 0.6);
    ctx.fillStyle = finCol;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-11, -13 - tailWag * 0.15, -17, -14);
    ctx.quadraticCurveTo(-11, 0, -17, 14);
    ctx.quadraticCurveTo(-11, 13 + tailWag * 0.15, 0, 0);
    ctx.closePath();
    ctx.fill();
    if (!silhouette) {
      ctx.strokeStyle = 'rgba(0,0,0,.2)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Vây lưng
    ctx.fillStyle = finCol;
    ctx.beginPath();
    if (fish.id === 'hac-long') {
      ctx.moveTo(-6, -8); ctx.quadraticCurveTo(-2, -22, 6, -12); ctx.lineTo(8, -7);
    } else if (fish.id === 'rong-vang') {
      ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-4, -20, 6, -13); ctx.quadraticCurveTo(10, -14, 12, -7);
    } else {
      ctx.moveTo(-10, -7); ctx.quadraticCurveTo(-2, -17, 7, -8);
    }
    ctx.closePath();
    ctx.fill();

    // Vây bụng
    ctx.beginPath();
    ctx.moveTo(-6, 7); ctx.quadraticCurveTo(-2, 15, 4, 8); ctx.closePath(); ctx.fill();

    // Thân cá
    const bh = fish.id === 'dong' ? 12.5 : (fish.id === 'rong-vang' ? 9.5 : 10.5);
    const bl = fish.id === 'rong-vang' ? 23 : (fish.id === 'hac-long' ? 22 : 19);
    const bg = silhouette ? bodyCol : ctx.createLinearGradient(0, -bh, 0, bh);
    if (!silhouette) {
      bg.addColorStop(0, fish.body);
      bg.addColorStop(0.62, fish.body);
      bg.addColorStop(1, fish.belly);
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(bl, 0);
    ctx.bezierCurveTo(bl * 0.55, -bh * 1.15, -bl * 0.55, -bh * 1.05, -18, 0);
    ctx.bezierCurveTo(-bl * 0.55, bh * 1.05, bl * 0.55, bh * 1.15, bl, 0);
    ctx.closePath();
    ctx.fill();

    if (!silhouette) {
      // Vằn / vảy ánh
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = fish.stripe;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.6;
      if (fish.id === 'rong-vang' || fish.id === 'hoang-kim') {
        for (let sx = -10; sx <= 10; sx += 5.5) {
          for (let sy = -5; sy <= 5; sy += 5) {
            ctx.beginPath(); ctx.arc(sx, sy, 3.2, -0.9, 0.9); ctx.stroke();
          }
        }
      } else {
        for (let sx = -8; sx <= 8; sx += 6) {
          ctx.beginPath(); ctx.moveTo(sx, -bh); ctx.quadraticCurveTo(sx - 3, 0, sx + 1, bh); ctx.stroke();
        }
      }
      // Viền bụng sáng
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(2, -bh * 0.45, bl * 0.55, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(20, 28, 36, 0.28)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(bl, 0);
      ctx.bezierCurveTo(bl * 0.55, -bh * 1.15, -bl * 0.55, -bh * 1.05, -18, 0);
      ctx.bezierCurveTo(-bl * 0.55, bh * 1.05, bl * 0.55, bh * 1.15, bl, 0);
      ctx.closePath();
      ctx.stroke();

      // Mang
      ctx.strokeStyle = 'rgba(20, 28, 36, 0.32)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(7, 1, 5.5, 2.1, 4.15); ctx.stroke();

      // Vây ngực nhỏ
      ctx.fillStyle = fish.fin;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(4, 3); ctx.quadraticCurveTo(-5, 9 + Math.sin(time * 8) * 1.5, -2, 1);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;

      // Râu cá rồng vàng / cá hắc long
      if (fish.id === 'rong-vang' || fish.id === 'hac-long') {
        ctx.strokeStyle = fish.id === 'rong-vang' ? '#f06324' : '#68768c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bl - 1, 1); ctx.quadraticCurveTo(bl + 6, 4 + Math.sin(time * 6) * 2, bl + 8, 9);
        ctx.moveTo(bl - 2, 3); ctx.quadraticCurveTo(bl + 3, 7, bl + 4, 11);
        ctx.stroke();
      }

      // Mắt long lanh
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bl - 7.5, -2.6, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fish.rare ? '#9e1c14' : '#1b2430';
      ctx.beginPath(); ctx.arc(bl - 6.8, -2.6, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(bl - 7.4, -3.5, 0.8, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // ---------- VẼ NHÂN VẬT CÂU CÁ CÓ XƯƠNG CHUYỂN ĐỘNG ----------
  // Trả về toạ độ đầu cần câu { tipX, tipY, reelX, reelY, holdX, holdY } trong hệ toạ độ canvas!
  function drawAngler(ctx, x, footY, scale, outfit, pose) {
    const skin = SKINS[outfit.skin] || SKINS[0];
    const rodDef = ROD_BY_ID[outfit.rod] || RODS[0];
    const isFemale = outfit.body === 'female';
    const hairCol = outfit.hairColor || '#593728';
    const hairDark = shadeHex(hairCol, -36);
    const topCol = outfit.topColor || '#4f8577';
    const topDark = shadeHex(topCol, -32);
    const topLight = shadeHex(topCol, 34);
    const botCol = outfit.bottomColor || '#3c5268';
    const botDark = shadeHex(botCol, -30);

    const t = pose.time || 0;
    const breath = Math.sin(t * 2.5) * 1.4;
    const lean = pose.lean || 0;           // nghiêng người (-0.28..0.28 rad)
    const bob = pose.hipY || 0;            // nhún người
    const headTilt = pose.headTilt || 0;
    const sway = pose.hairSway || Math.sin(t * 1.9) * 3;
    const expr = pose.expr || 'idle';
    const blink = !!pose.blink;
    const rodAngle = pose.rodAngle !== undefined ? pose.rodAngle : -0.45;
    const rodBend = clamp(pose.rodBend || 0, 0, 1.15);
    const reelAngle = pose.reelAngle || 0;
    const celebrate = expr === 'happy';
    const showRod = pose.showRod !== false;

    const toWorld = (lx, ly) => {
      // Quy đổi từ local sau khi transform (x, footY, scale)
      return { x: x + lx * scale, y: footY + ly * scale };
    };

    ctx.save();
    ctx.translate(x, footY);
    ctx.scale(scale, scale);

    // Bóng chân dưới mặt cầu gỗ
    ctx.fillStyle = 'rgba(28, 18, 10, 0.28)';
    ctx.beginPath(); ctx.ellipse(0, 1, 20, 4.8, 0, 0, Math.PI * 2); ctx.fill();

    // --- CHÂN & GIÀY (cố định trên mặt cầu để không trượt) ---
    const kneeShift = lean * 10;
    const backFootX = -7;
    const frontFootX = 8;
    const hipLocalY = -36 + bob;
    const hipLocalX = lean * 8;

    function drawLeg(hipX, hipY, fx, isBack) {
      const dark = isBack ? shadeHex(botCol, -38) : botCol;
      const skinL = isBack ? skin.shade : skin.base;
      const isShorts = outfit.bottom === 'shorts' || outfit.bottom === 'skirt';
      const isBoot = outfit.bottom === 'waders' || outfit.bottom === 'cargo';
      const kneeX = (hipX + fx) * 0.5 + 3 + kneeShift * 0.4;
      const kneeY = -18 + bob * 0.4;

      // Bắp chân da nếu mặc short/váy
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (isShorts) {
        ctx.strokeStyle = skinL;
        ctx.lineWidth = 8.5;
        ctx.beginPath(); ctx.moveTo(kneeX, kneeY - 2); ctx.lineTo(fx, -4); ctx.stroke();
        // Ống quần trên
        if (outfit.bottom === 'shorts') {
          ctx.strokeStyle = dark;
          ctx.lineWidth = 10.5;
          ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(lerp(hipX, kneeX, 0.85), lerp(hipY, kneeY, 0.85)); ctx.stroke();
        }
      } else {
        // Quần dài / yếm
        ctx.strokeStyle = dark;
        ctx.lineWidth = outfit.bottom === 'waders' ? 11.5 : 10;
        ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.lineTo(fx, -5); ctx.stroke();
        // Đường highlight quần
        if (!isBack) {
          ctx.strokeStyle = 'rgba(255,255,255,.14)';
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(hipX + 2, hipY + 3); ctx.lineTo(kneeX + 2, kneeY); ctx.stroke();
        }
      }
      // Ủng / giày
      const shoeCol = isBoot ? (outfit.bottom === 'waders' ? '#263442' : '#4a3525') : (outfit.bottom === 'skirt' ? '#4a302b' : (isBack ? '#d4d8df' : '#f4f6f9'));
      if (isBoot) {
        ctx.fillStyle = shoeCol;
        ctx.beginPath();
        ctx.roundRect(fx - 5.5, -13, 11, 10, 3);
        ctx.fill();
      }
      ctx.fillStyle = shoeCol;
      ctx.beginPath();
      ctx.ellipse(fx + 3.5, -2.5, 8.2, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Đế giày
      ctx.fillStyle = 'rgba(20,20,24,.38)';
      ctx.fillRect(fx - 4, -0.5, 14, 2);
    }

    drawLeg(hipLocalX - 3, hipLocalY, backFootX, true);
    drawLeg(hipLocalX + 4, hipLocalY, frontFootX, false);

    // Chuyển hệ toạ độ sang hông để thân trên nghiêng theo lực kéo
    ctx.save();
    ctx.translate(hipLocalX, hipLocalY);
    ctx.rotate(lean);

    const torsoW = isFemale ? 18 : 21;
    const shoulderY = -27 + breath;

    // --- TÓC PHÍA SAU (trước khi vẽ thân) ---
    if (outfit.hair === 'long' || outfit.hair === 'wavy') {
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.moveTo(-6, shoulderY - 12);
      ctx.bezierCurveTo(-18 - sway * 0.4, shoulderY - 2, -20 - sway, shoulderY + 14, -12 - sway * 0.9, shoulderY + 23);
      ctx.quadraticCurveTo(-4 - sway * 0.5, shoulderY + 26, 1, shoulderY + 15);
      ctx.lineTo(0, shoulderY - 8);
      ctx.closePath();
      ctx.fill();
    } else if (outfit.hair === 'ponytail') {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.moveTo(-9, shoulderY - 17);
      ctx.bezierCurveTo(-20 - sway * 0.4, shoulderY - 14, -24 - sway * 1.1, shoulderY + 1, -15 - sway * 1.1, shoulderY + 10);
      ctx.quadraticCurveTo(-12 - sway * 0.6, shoulderY + 1, -7, shoulderY - 11);
      ctx.closePath();
      ctx.fill();
      // Dây cột tóc
      ctx.fillStyle = topCol;
      ctx.beginPath(); ctx.ellipse(-9, shoulderY - 15, 3.2, 4.2, -0.4, 0, Math.PI * 2); ctx.fill();
    } else if (outfit.hair === 'bun') {
      ctx.fillStyle = hairCol;
      ctx.beginPath(); ctx.arc(-11, shoulderY - 22, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = topCol;
      ctx.beginPath(); ctx.ellipse(-8, shoulderY - 19, 2.8, 5, -0.7, 0, Math.PI * 2); ctx.fill();
    }

    // --- VÁY / YẾM / CẠP QUẦN ---
    if (outfit.bottom === 'skirt') {
      ctx.fillStyle = botCol;
      ctx.beginPath();
      ctx.moveTo(-torsoW * 0.48, -2);
      ctx.lineTo(-torsoW * 0.72, 16);
      ctx.quadraticCurveTo(0, 20, torsoW * 0.72, 16);
      ctx.lineTo(torsoW * 0.48, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = botDark;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Nếp gấp váy
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.lineTo(-6, 17);
      ctx.moveTo(4, 0); ctx.lineTo(6, 17);
      ctx.stroke();
    }

    // --- TAY SAU (giữ máy câu hoặc vẫy khi mừng) ---
    const frontShoulderX = 3;
    const frontShoulderY = shoulderY + 4;
    const backShoulderX = -2;
    const backShoulderY = shoulderY + 3;

    // Tính vị trí cầm cần
    const rodHoldLocalX = celebrate ? 14 : (pose.castHoldX !== undefined ? pose.castHoldX : 19);
    const rodHoldLocalY = celebrate ? shoulderY - 26 : (pose.castHoldY !== undefined ? pose.castHoldY : shoulderY + 14);
    const crankX = rodHoldLocalX + Math.cos(rodAngle) * 14 + Math.cos(reelAngle) * 3.5;
    const crankY = rodHoldLocalY + Math.sin(rodAngle) * 14 + Math.sin(reelAngle) * 3.5;

    function drawArm(sx, sy, hx, hy, isBack) {
      const sleeveCol = isBack ? topDark : topCol;
      const handCol = isBack ? skin.shade : skin.base;
      const ex = (sx + hx) * 0.5 + (isBack ? -2 : -3);
      const ey = (sy + hy) * 0.5 + 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Tay áo ngắn hay dài tuỳ áo
      const longSleeve = outfit.top === 'jacket' || outfit.top === 'hoodie' || outfit.top === 'baba' || outfit.top === 'pro';
      if (longSleeve) {
        ctx.strokeStyle = sleeveCol;
        ctx.lineWidth = 7.4;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
        if (outfit.top === 'pro' && !isBack) {
          ctx.strokeStyle = '#ffd666'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(sx + 1, sy + 1); ctx.lineTo(ex + 1, ey - 1); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = handCol;
        ctx.lineWidth = 6.2;
        ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.strokeStyle = outfit.top === 'vest' ? '#f2efe7' : sleeveCol;
        ctx.lineWidth = 7.8;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      }
      // Bàn tay
      ctx.fillStyle = handCol;
      ctx.beginPath(); ctx.arc(hx, hy, 4.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)';
      ctx.lineWidth = 0.8; ctx.stroke();
    }

    // Tay sau: khi quay máy câu thì chạm tay quay, khi ăn mừng giơ lên
    const backHandX = celebrate ? -14 : (showRod ? crankX : -11);
    const backHandY = celebrate ? shoulderY - 24 + Math.sin(t * 10) * 3 : (showRod ? crankY : shoulderY + 19);
    drawArm(backShoulderX, backShoulderY, backHandX, backHandY, true);

    // --- THÂN ÁO ---
    const isHoodie = outfit.top === 'hoodie';
    const baseTop = outfit.top === 'pro' ? '#2c3e50' : (outfit.top === 'vest' ? '#f4f1ea' : topCol);
    ctx.fillStyle = baseTop;
    ctx.beginPath();
    ctx.moveTo(-torsoW * 0.48, shoulderY);
    ctx.quadraticCurveTo(0, shoulderY - 3, torsoW * 0.48, shoulderY);
    ctx.lineTo(torsoW * 0.56, 2);
    ctx.quadraticCurveTo(0, 5, -torsoW * 0.52, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,20,28,.26)';
    ctx.lineWidth = 1.2; ctx.stroke();

    // Chi tiết từng kiểu áo
    if (outfit.top === 'vest') {
      // Áo gile câu cá nhiều túi
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.roundRect(-torsoW * 0.48, shoulderY + 1, torsoW * 0.96, 25, 4);
      ctx.fill();
      // Đường cổ chữ V lộ áo thun trắng
      ctx.fillStyle = '#f4f1ea';
      ctx.beginPath(); ctx.moveTo(-4, shoulderY); ctx.lineTo(4, shoulderY); ctx.lineTo(1, shoulderY + 10); ctx.closePath(); ctx.fill();
      // Túi ngực & túi hông
      ctx.fillStyle = topDark;
      ctx.fillRect(-7, shoulderY + 11, 5.5, 4.5);
      ctx.fillRect(2, shoulderY + 11, 5.5, 4.5);
      ctx.fillRect(-6.5, shoulderY + 18, 6, 5);
      ctx.fillRect(2, shoulderY + 18, 6, 5);
      ctx.strokeStyle = topLight; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, shoulderY + 10); ctx.lineTo(0, 0); ctx.stroke();
    } else if (outfit.top === 'baba') {
      // Áo bà ba nút thắt cổ tròn
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(-torsoW * 0.48, shoulderY);
      ctx.lineTo(torsoW * 0.48, shoulderY);
      ctx.lineTo(torsoW * 0.62, 10);
      ctx.quadraticCurveTo(0, 14, -torsoW * 0.6, 10);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = topDark; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#fff5df';
      for (let bi = 0; bi < 4; bi++) {
        ctx.beginPath(); ctx.arc(1.5, shoulderY + 5 + bi * 6, 1.3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (outfit.top === 'jacket') {
      ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(2, shoulderY + 2); ctx.lineTo(2, 1); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = topDark;
      ctx.beginPath(); ctx.roundRect(-torsoW * 0.46, shoulderY - 2, torsoW * 0.92, 6, 3); ctx.fill();
    } else if (isHoodie) {
      // Mũ trùm phía sau cổ + dây áo + túi bụng
      ctx.fillStyle = topDark;
      ctx.beginPath(); ctx.ellipse(-7, shoulderY + 1, 7, 5, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff6ea'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, shoulderY + 2); ctx.lineTo(-1, shoulderY + 11);
      ctx.moveTo(4, shoulderY + 2); ctx.lineTo(5, shoulderY + 10);
      ctx.stroke();
      ctx.fillStyle = topDark;
      ctx.beginPath(); ctx.roundRect(-6, -9, 13, 8, 3); ctx.fill();
    } else if (outfit.top === 'hawaii') {
      ctx.fillStyle = 'rgba(255,248,215,.72)';
      const dots = [[-5, -18], [4, -15], [-2, -8], [6, -4], [-6, -2]];
      dots.forEach(d => {
        ctx.beginPath(); ctx.arc(d[0], d[1], 2.5, 0, Math.PI * 2); ctx.fill();
      });
    } else if (outfit.top === 'pro') {
      // Áo giáp câu cá hoàng kim
      const pg = ctx.createLinearGradient(-10, shoulderY, 10, 0);
      pg.addColorStop(0, '#3a4f66'); pg.addColorStop(1, '#1d2938');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.roundRect(-torsoW * 0.5, shoulderY, torsoW, 28, 4); ctx.fill();
      ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-torsoW * 0.45, shoulderY + 2); ctx.lineTo(0, shoulderY + 12); ctx.lineTo(torsoW * 0.45, shoulderY + 2); ctx.stroke();
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.arc(3, shoulderY + 15, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Dây yếm chống nước phủ lên áo
    if (outfit.bottom === 'waders') {
      ctx.fillStyle = botCol;
      ctx.beginPath(); ctx.roundRect(-torsoW * 0.48, -14, torsoW * 0.96, 17, 3); ctx.fill();
      ctx.fillRect(-6.5, shoulderY + 1, 3.6, 16);
      ctx.fillRect(3.5, shoulderY + 1, 3.6, 16);
      ctx.fillStyle = '#d9b56c';
      ctx.fillRect(-7, -14, 4.5, 2.5);
      ctx.fillRect(3, -14, 4.5, 2.5);
    }

    // --- CỔ & ĐẦU (phong cách chibi 3D Life Together) ---
    ctx.fillStyle = skin.shade;
    ctx.fillRect(-3.8, shoulderY - 7, 7.6, 9);

    ctx.save();
    ctx.translate(1, shoulderY - 20);
    ctx.rotate(headTilt);

    // Tai
    ctx.fillStyle = skin.shade;
    ctx.beginPath(); ctx.ellipse(-12.2, 1.5, 3, 4.1, 0, 0, Math.PI * 2); ctx.fill();

    // Khuôn mặt tròn bầu bĩnh với ánh sáng 3D
    const headGrad = ctx.createRadialGradient(2.5, -5, 3, 0, 0, 17);
    headGrad.addColorStop(0, skin.base);
    headGrad.addColorStop(0.76, skin.base);
    headGrad.addColorStop(1, skin.shade);
    ctx.fillStyle = headGrad;
    ctx.beginPath(); ctx.ellipse(0, 0, 13.6, 13.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(85,48,30,.22)';
    ctx.lineWidth = 1.1; ctx.stroke();

    // Má hồng mềm mịn
    ctx.fillStyle = skin.cheek;
    ctx.beginPath(); ctx.ellipse(8.2, 4.0, 3.2, 1.9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3.2, 4.2, 2.8, 1.7, 0, 0, Math.PI * 2); ctx.fill();

    // Mũi nhỏ xinh
    ctx.fillStyle = skin.shade;
    ctx.beginPath(); ctx.arc(5.4, 2.2, 1.0, 0, Math.PI * 2); ctx.fill();

    // Mắt to long lanh (nghiêng góc 3/4 nhìn ra sông)
    const eyeY = -0.8;
    if (blink || expr === 'happy') {
      ctx.strokeStyle = '#2d1f1d';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (expr === 'happy') {
        ctx.arc(0.3, eyeY + 1.2, 2.6, Math.PI * 1.08, Math.PI * 1.92);
        ctx.moveTo(6.6, eyeY + 1.2);
        ctx.arc(8.9, eyeY + 1.2, 2.4, Math.PI * 1.08, Math.PI * 1.92);
      } else {
        ctx.moveTo(-2.2, eyeY); ctx.lineTo(2.8, eyeY);
        ctx.moveTo(6.5, eyeY); ctx.lineTo(10.8, eyeY);
      }
      ctx.stroke();
    } else {
      // Mắt trái & phải to tròn với 2 đốm sáng
      [[0.2, 3.2], [8.8, 2.8]].forEach(([ex, rx]) => {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(ex, eyeY, rx, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#241b1a';
        ctx.beginPath(); ctx.ellipse(ex + 0.5, eyeY + 0.2, rx * 0.72, 2.7, 0, 0, Math.PI * 2); ctx.fill();
        // Đốm sáng lớn + nhỏ
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ex - 0.1, eyeY - 1.1, 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex + 1.1, eyeY + 0.8, 0.55, 0, Math.PI * 2); ctx.fill();
        if (isFemale) {
          ctx.strokeStyle = '#241b1a'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(ex - rx, eyeY - 1.8); ctx.quadraticCurveTo(ex, eyeY - 4.3, ex + rx, eyeY - 1.9); ctx.stroke();
        }
      });
    }

    // Lông mày theo cảm xúc
    ctx.strokeStyle = hairDark;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (expr === 'fight' || expr === 'charge') {
      ctx.moveTo(-2, eyeY - 5); ctx.lineTo(2.8, eyeY - 3.6);
      ctx.moveTo(6.2, eyeY - 3.6); ctx.lineTo(10.5, eyeY - 5.2);
    } else if (expr === 'bite') {
      ctx.moveTo(-2, eyeY - 6); ctx.lineTo(2.8, eyeY - 6.6);
      ctx.moveTo(6.2, eyeY - 6.6); ctx.lineTo(10.5, eyeY - 6);
    } else if (expr === 'sad') {
      ctx.moveTo(-2, eyeY - 4); ctx.lineTo(2.8, eyeY - 5.5);
      ctx.moveTo(6.2, eyeY - 5.5); ctx.lineTo(10.5, eyeY - 4);
    } else {
      ctx.moveTo(-1.8, eyeY - 4.8); ctx.lineTo(2.5, eyeY - 5.2);
      ctx.moveTo(6.4, eyeY - 5.2); ctx.lineTo(10.2, eyeY - 4.6);
    }
    ctx.stroke();

    // Miệng
    ctx.strokeStyle = '#8b463d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (expr === 'happy') {
      ctx.fillStyle = '#d9696b';
      ctx.arc(4.8, 5.4, 3.2, 0, Math.PI);
      ctx.fill();
    } else if (expr === 'bite') {
      ctx.fillStyle = '#a3484a';
      ctx.ellipse(5.2, 6.2, 2.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    } else if (expr === 'fight') {
      ctx.moveTo(2.5, 6.4); ctx.lineTo(7.4, 5.8); ctx.stroke();
    } else if (expr === 'sad') {
      ctx.arc(5, 8.6, 2.8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else {
      ctx.arc(4.8, 4.8, 2.9, 0.2, Math.PI - 0.35); ctx.stroke();
    }

    // --- TÓC TRƯỚC / MÁI ---
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.arc(-0.5, -2.2, 13.1, Math.PI * 0.92, Math.PI * 2.02);
    ctx.lineTo(12, -3);
    ctx.quadraticCurveTo(6.5, -7.8, 3.5, -3.5);
    ctx.quadraticCurveTo(-1, -7.6, -4.2, -2.8);
    ctx.quadraticCurveTo(-8.5, -6, -11, 2);
    ctx.quadraticCurveTo(-13.5, 0, -13, -3);
    ctx.closePath();
    ctx.fill();
    // Highlight tóc bóng mượt
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-0.5, -2.8, 9.8, Math.PI * 1.18, Math.PI * 1.72); ctx.stroke();

    if (outfit.hair === 'bob') {
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.moveTo(-12.5, -2);
      ctx.quadraticCurveTo(-14.5, 10, -8, 12.5);
      ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
    }

    // --- NÓN / MŨ ---
    if (outfit.hat === 'nonla') {
      // Quai nón lá Việt Nam
      ctx.strokeStyle = '#d97a98'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-9.5, -4); ctx.quadraticCurveTo(1, 13, 8.5, 2); ctx.stroke();
      const ng = ctx.createLinearGradient(-22, -4, 20, -19);
      ng.addColorStop(0, '#f3dfa7'); ng.addColorStop(0.55, '#e8cb84'); ng.addColorStop(1, '#c89f53');
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.moveTo(-25, -4.5);
      ctx.quadraticCurveTo(0, -10, 24, -4.5);
      ctx.lineTo(-0.5, -25);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9c7834'; ctx.lineWidth = 1.1; ctx.stroke();
      // Vòng tre nón lá
      ctx.strokeStyle = 'rgba(130,96,35,.32)'; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-16, -9.5); ctx.quadraticCurveTo(0, -13, 15, -9.5);
      ctx.moveTo(-9, -15.5); ctx.quadraticCurveTo(0, -18, 8, -15.5);
      ctx.stroke();
    } else if (outfit.hat === 'bucket') {
      ctx.fillStyle = topCol === '#353c48' ? '#495262' : '#c9b48a';
      ctx.beginPath(); ctx.ellipse(0, -7, 17, 4.6, -0.05, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-11.5, -18, 23, 12, [9, 9, 2, 2]); ctx.fill();
      ctx.fillStyle = '#3f6d60';
      ctx.fillRect(-11.5, -10, 23, 3.2);
      ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1; ctx.strokeRect(-11.5, -10, 23, 3.2);
    } else if (outfit.hat === 'cap') {
      ctx.fillStyle = topCol;
      ctx.beginPath(); ctx.arc(0, -6, 12.6, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = topDark;
      ctx.beginPath(); ctx.ellipse(9.5, -6, 10.5, 3.2, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, -18, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (outfit.hat === 'straw') {
      ctx.fillStyle = '#edd188';
      ctx.beginPath(); ctx.ellipse(0, -7, 21.5, 4.8, -0.04, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b99345'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-11.5, -17, 23, 11, [7, 7, 1, 1]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d9646d';
      ctx.fillRect(-11.5, -10.5, 23, 3.5);
    } else if (outfit.hat === 'captain') {
      ctx.fillStyle = '#f8f9fc';
      ctx.beginPath(); ctx.roundRect(-13.5, -20, 27, 12, [6, 6, 2, 2]); ctx.fill();
      ctx.strokeStyle = '#202b3c'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#1f2d42';
      ctx.fillRect(-13, -10.5, 26, 4.2);
      ctx.beginPath(); ctx.ellipse(8, -6.2, 10.5, 3.2, 0.08, 0, Math.PI * 2); ctx.fill();
      // Huy hiệu vàng
      ctx.fillStyle = '#f5c542';
      ctx.beginPath(); ctx.arc(1, -13.5, 3, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore(); // end head

    // --- CẦN CÂU & DÂY (gắn vào tay trước) ---
    let tipLocalX = rodHoldLocalX + 60, tipLocalY = rodHoldLocalY - 30;
    let reelLocalX = rodHoldLocalX + 14, reelLocalY = rodHoldLocalY + 2;

    if (showRod) {
      const rodLen = 84;
      const dx = Math.cos(rodAngle);
      const dy = Math.sin(rodAngle);
      const px = -dy;
      const py = dx;
      const endX = rodHoldLocalX + dx * rodLen;
      const endY = rodHoldLocalY + dy * rodLen;
      const bendPx = rodBend * 36;
      // Đầu cần cong về phía sông (+x, +y)
      tipLocalX = endX + px * bendPx * 0.2 + rodBend * 14;
      tipLocalY = endY + py * bendPx * 0.1 + bendPx;
      const ctrlX = rodHoldLocalX + dx * (rodLen * 0.56);
      const ctrlY = rodHoldLocalY + dy * (rodLen * 0.56);

      // Cán gỗ/xốp sau tay
      ctx.strokeStyle = '#4e3727';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rodHoldLocalX - dx * 12, rodHoldLocalY - dy * 12);
      ctx.lineTo(rodHoldLocalX + dx * 12, rodHoldLocalY + dy * 12);
      ctx.stroke();

      // Thân cần cong mượt
      ctx.strokeStyle = rodDef.shaft;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(rodHoldLocalX + dx * 6, rodHoldLocalY + dy * 6);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipLocalX, tipLocalY);
      ctx.stroke();

      // Điểm nhấn khoen / đốt cần
      ctx.strokeStyle = rodDef.accent;
      ctx.lineWidth = 1.6;
      for (const f of [0.28, 0.52, 0.76]) {
        const rx = (1 - f) * (1 - f) * (rodHoldLocalX + dx * 6) + 2 * (1 - f) * f * ctrlX + f * f * tipLocalX;
        const ry = (1 - f) * (1 - f) * (rodHoldLocalY + dy * 6) + 2 * (1 - f) * f * ctrlY + f * f * tipLocalY;
        ctx.beginPath(); ctx.arc(rx, ry, 2, 0, Math.PI * 2); ctx.stroke();
      }
      // Ánh kim cho cần Hoàng Kim
      if (rodDef.id === 'gold') {
        ctx.strokeStyle = 'rgba(255,248,195,.75)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(rodHoldLocalX + dx * 10, rodHoldLocalY + dy * 10);
        ctx.quadraticCurveTo(ctrlX, ctrlY, tipLocalX, tipLocalY);
        ctx.stroke();
      }

      // Máy câu (Reel)
      reelLocalX = rodHoldLocalX + dx * 14 + py * 3;
      reelLocalY = rodHoldLocalY + dy * 14 - px * 3 + 5;
      ctx.fillStyle = rodDef.reel;
      ctx.strokeStyle = '#33404f';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(reelLocalX, reelLocalY, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Tay quay
      ctx.strokeStyle = '#2c3644';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(reelLocalX, reelLocalY);
      ctx.lineTo(reelLocalX + Math.cos(reelAngle) * 6, reelLocalY + Math.sin(reelAngle) * 6);
      ctx.stroke();
    }

    // --- TAY TRƯỚC ---
    drawArm(frontShoulderX, frontShoulderY, rodHoldLocalX, rodHoldLocalY, false);

    ctx.restore(); // end torso lean
    ctx.restore(); // end character root

    // Chuyển tipLocal sang world coords (tính cả hipLocal + lean!)
    const cosL = Math.cos(lean), sinL = Math.sin(lean);
    const tx = hipLocalX + tipLocalX * cosL - tipLocalY * sinL;
    const ty = hipLocalY + tipLocalX * sinL + tipLocalY * cosL;
    const rx = hipLocalX + rodHoldLocalX * cosL - rodHoldLocalY * sinL;
    const ry = hipLocalY + rodHoldLocalX * sinL + rodHoldLocalY * cosL;
    const tip = toWorld(tx, ty);
    const hold = toWorld(rx, ry);
    return { tipX: tip.x, tipY: tip.y, holdX: hold.x, holdY: hold.y };
  }

  // ---------- CHỌN CÁ THEO XÁC SUẤT ----------
  function rollFish(perfect) {
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < FISH_DATA.length; i++) {
      acc += perfect ? FISH_DATA[i].pp : FISH_DATA[i].p;
      if (r < acc) return FISH_DATA[i];
    }
    return FISH_DATA[FISH_DATA.length - 1];
  }
  function makeCatchMeta(fish, perfect) {
    const sizeRatio = 0.25 + Math.pow(Math.random(), 1.2) * 0.75;
    const cm = Math.round(lerp(fish.minCm, fish.maxCm, sizeRatio) * 10) / 10;
    const kg = Math.max(0.2, Math.round(Math.pow(cm / 22, 2.55) * 100) / 100);
    const bonus = perfect ? 1.15 : 1;
    const val = Math.round((fish.v * bonus) / 1000) * 1000;
    return {
      id: fish.id,
      c: fish.c,
      v: val,
      baseV: fish.v,
      name: fish.name,
      tier: fish.tier,
      emoji: fish.rare ? '🐉' : (fish.c === 'Vàng' ? '🐠' : '🐟'),
      rare: !!fish.rare,
      perfect: !!perfect,
      cm: cm,
      kg: kg
    };
  }

  // ---------- PHÁT ÂM THANH AN TOÀN ----------
  const sfx = (n) => { try { if (window.Sound) window.Sound.play(n); } catch (e) {} };
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // ---------- TRẠNG THÁI GAME ----------
  let active = null; // instance hiện tại đang mount

  function resolveScene(pref) {
    if (pref === 'day' || pref === 'sunset' || pref === 'night') return pref;
    const h = new Date().getHours();
    if (h >= 18 || h < 6) return 'night';
    if (h >= 16 || h === 6) return 'sunset';
    return 'day';
  }

  function createEngine(container, cb) {
    const canvas = container.querySelector('#fish-canvas');
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const eng = {
      alive: true,
      raf: 0,
      lastT: performance.now(),
      time: 0,
      w: 360,
      h: 300,
      dpr: 1,
      phase: 'idle', // idle | charging | casting | waiting | bite | fighting | catching | missed | pending
      phaseT: 0,
      power: 0.62,
      powerDir: 1,
      holding: false,
      pointerDownOnCanvas: false,
      // pose lerp
      lean: 0,
      hipY: 0,
      rodAngle: -0.42,
      rodBend: 0,
      headTilt: 0,
      reelAngle: 0,
      castHoldX: 19,
      castHoldY: -13,
      expr: 'idle',
      blink: false,
      blinkT: 2.8,
      // phao & cá đang câu
      bobber: { x: 0, y: 0, startX: 0, startY: 0, targetX: 0, targetY: 0, sink: 0, splash: 0 },
      waitDur: 2.0,
      nibblesLeft: 1,
      nibbleT: 1.0,
      biteWindow: 2.6,
      hookedFish: null,
      fight: {
        fishPos: 0.5, fishVel: 0, fishTarget: 0.5, fishAiT: 0.6,
        barPos: 0.5, barVel: 0, barW: 0.28,
        progress: 0.36, inZoneTime: 0, totalTime: 0,
        leapT: 1.5, leaping: 0, leapH: 0, lastReelSfx: 0
      },
      caughtArc: { x: 0, y: 0, sx: 0, sy: 0, fish: null },
      missText: '',
      // thế giới nền
      ripples: [],
      particles: [],
      ambientFish: [],
      birds: [],
      fireflies: [],
      lanterns: [],
      clouds: [],
      stars: [],
      bucketHop: 0,
      rivalCastT: 2.2,
      lastTip: { x: 140, y: 120 },
      mode: 'daily'
    };

    // Tạo đối tượng nền
    for (let i = 0; i < 6; i++) {
      const f = i < 2 ? FISH_DATA[0] : (i < 4 ? FISH_DATA[1] : (i === 4 ? FISH_DATA[2] : FISH_DATA[rand(0, 1) > 0.55 ? 4 : 3]));
      eng.ambientFish.push({
        x: Math.random(),
        depth: 0.18 + Math.random() * 0.65,
        dir: Math.random() < 0.5 ? 1 : -1,
        speed: 0.03 + Math.random() * 0.045,
        scale: 0.52 + Math.random() * 0.36,
        fish: f,
        seed: Math.random() * 10
      });
    }
    for (let i = 0; i < 4; i++) {
      eng.clouds.push({ x: Math.random(), y: 0.1 + Math.random() * 0.2, w: 46 + Math.random() * 44, speed: 0.008 + Math.random() * 0.008 });
    }
    for (let i = 0; i < 3; i++) {
      eng.birds.push({ x: Math.random(), y: 0.12 + Math.random() * 0.18, speed: 0.025 + Math.random() * 0.015, flap: Math.random() * 6 });
    }
    for (let i = 0; i < 16; i++) {
      eng.fireflies.push({ x: Math.random(), y: 0.3 + Math.random() * 0.45, phase: Math.random() * 6.28, r: 1.5 + Math.random() * 1.4 });
    }
    for (let i = 0; i < 4; i++) {
      eng.lanterns.push({ x: 0.44 + i * 0.16 + Math.random() * 0.03, speed: 0.004 + Math.random() * 0.0025, bob: Math.random() * 6 });
    }
    for (let i = 0; i < 34; i++) {
      eng.stars.push({ x: Math.random(), y: 0.04 + Math.random() * 0.34, s: 0.7 + Math.random() * 1.5, p: Math.random() * 6.28 });
    }

    // Nếu đang có cá vừa câu chờ bán/thả
    const fState = cb.getState();
    ensureOutfit(fState);
    if (fState.pending) {
      eng.phase = 'pending';
      eng.caughtArc.fish = findFishByMeta(fState.pending);
    }

    function waterLineY() { return eng.h * 0.56; }
    function pierY() { return eng.h * 0.51; }
    function pierEndX() { return Math.min(eng.w * 0.33, 138); }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const nw = Math.max(260, Math.round(rect.width || container.clientWidth || 340));
      const nh = Math.max(250, Math.round(rect.height || 295));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(nw * dpr) || canvas.height !== Math.round(nh * dpr)) {
        canvas.width = Math.round(nw * dpr);
        canvas.height = Math.round(nh * dpr);
      }
      eng.w = nw; eng.h = nh; eng.dpr = dpr;
    }
    resize();

    function spawnRipple(x, y, maxR, alpha) {
      eng.ripples.push({ x, y, r: 4, maxR: maxR || 34, a: alpha || 0.7 });
    }
    function spawnSplash(x, y, count, speedMul) {
      const n = count || 10;
      const sm = speedMul || 1;
      for (let i = 0; i < n; i++) {
        eng.particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 95 * sm,
          vy: -(45 + Math.random() * 95) * sm,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          r: 2 + Math.random() * 2.6,
          col: Math.random() < 0.35 ? '#ffffff' : '#d6f2ff',
          g: 270
        });
      }
    }
    function spawnSparkles(x, y, count) {
      const cols = ['#ffe885', '#ffffff', '#9fead0', '#ffb5c9'];
      for (let i = 0; i < (count || 16); i++) {
        const ang = (Math.PI * 2 * i) / (count || 16) + Math.random() * 0.3;
        const sp = 42 + Math.random() * 75;
        eng.particles.push({
          x, y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 28,
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
          r: 2.2 + Math.random() * 2.4,
          col: cols[i % cols.length],
          g: 90,
          star: true
        });
      }
    }

    // ---------- CẬP NHẬT HUD DOM NHẸ (không re-render cả trang!) ----------
    function syncHud() {
      const btn = container.querySelector('#fsh-action-btn');
      const hint = container.querySelector('#fsh-hint');
      const fightHud = container.querySelector('#fsh-fight-hud');
      const chargeHud = container.querySelector('#fsh-charge-hud');
      const biteBadge = container.querySelector('#fsh-bite-pill');

      if (fightHud) fightHud.style.display = eng.phase === 'fighting' ? 'flex' : 'none';
      if (chargeHud) chargeHud.style.display = eng.phase === 'charging' ? 'flex' : 'none';
      if (biteBadge) biteBadge.style.display = eng.phase === 'bite' ? 'flex' : 'none';

      if (eng.phase === 'charging' && chargeHud) {
        const fill = chargeHud.querySelector('.fsh-chg-fill');
        const txt = chargeHud.querySelector('.fsh-chg-val');
        if (fill) fill.style.width = Math.round(eng.power * 100) + '%';
        if (txt) txt.textContent = Math.round(eng.power * 100) + '%';
      }

      if (eng.phase === 'fighting' && fightHud) {
        const ft = eng.fight;
        const zone = fightHud.querySelector('#fsh-zone');
        const icon = fightHud.querySelector('#fsh-fish-dot');
        const prog = fightHud.querySelector('#fsh-prog-fill');
        const bar = fightHud.querySelector('#fsh-track');
        if (zone) {
          zone.style.left = ((ft.barPos - ft.barW / 2) * 100) + '%';
          zone.style.width = (ft.barW * 100) + '%';
          const inZone = Math.abs(ft.fishPos - ft.barPos) <= ft.barW / 2 + 0.025;
          zone.classList.toggle('hit', inZone);
          if (bar) bar.classList.toggle('hit', inZone);
        }
        if (icon) icon.style.left = (ft.fishPos * 100) + '%';
        if (prog) {
          prog.style.width = Math.round(ft.progress * 100) + '%';
          prog.classList.toggle('low', ft.progress < 0.25);
        }
      }

      if (!btn) return;
      const baitTxt = money(cb.baitCost);
      if (eng.phase === 'idle') {
        btn.className = 'fsh-act-btn cast';
        btn.innerHTML = '<span>🎣</span><b>Thả cần</b><small>Giữ chỉnh lực · ' + baitTxt + '</small>';
        btn.disabled = false;
        if (hint) hint.textContent = 'Chạm nhanh hoặc giữ nút để canh lực ném xa hơn.';
      } else if (eng.phase === 'charging') {
        btn.className = 'fsh-act-btn charging';
        btn.innerHTML = '<span>💪</span><b>Thả ra để ném!</b><small>Lực ' + Math.round(eng.power * 100) + '%</small>';
        btn.disabled = false;
        if (hint) hint.textContent = 'Thả tay đúng lực để quăng phao ra vùng nước sâu!';
      } else if (eng.phase === 'casting') {
        btn.className = 'fsh-act-btn wait';
        btn.innerHTML = '<span>🌊</span><b>Đang quăng cần...</b><small>Chờ phao chạm nước</small>';
        btn.disabled = true;
        if (hint) hint.textContent = 'Phao đang bay qua mặt sông...';
      } else if (eng.phase === 'waiting') {
        btn.className = 'fsh-act-btn wait';
        btn.innerHTML = '<span>⏳</span><b>Chờ cá cắn mồi...</b><small>Đừng giật vội!</small>';
        btn.disabled = false;
        if (hint) hint.textContent = 'Quan sát phao nhấp nhô & bóng cá bơi lại gần.';
      } else if (eng.phase === 'bite') {
        btn.className = 'fsh-act-btn bite';
        btn.innerHTML = '<span>❗</span><b>GIẬT NGAY!</b><small>Cá đã cắn câu!</small>';
        btn.disabled = false;
        if (hint) hint.textContent = 'Bấm ngay trước khi cá nhả mồi!';
      } else if (eng.phase === 'fighting') {
        btn.className = eng.holding ? 'fsh-act-btn reel on' : 'fsh-act-btn reel';
        btn.innerHTML = '<span>🧵</span><b>' + (eng.holding ? 'Đang kéo...' : 'GIỮ để kéo') + '</b><small>Giữ cá nằm trong vùng xanh</small>';
        btn.disabled = false;
        if (hint) hint.textContent = 'Giữ nút/màn hình đẩy vùng xanh sang phải, thả để trượt về trái.';
      } else if (eng.phase === 'catching') {
        btn.className = 'fsh-act-btn wait';
        btn.innerHTML = '<span>✨</span><b>Bắt được rồi!</b><small>Đang kéo lên bờ</small>';
        btn.disabled = true;
        if (hint) hint.textContent = 'Tuyệt vời!';
      } else if (eng.phase === 'missed') {
        btn.className = 'fsh-act-btn wait';
        btn.innerHTML = '<span>💨</span><b>' + (eng.missText || 'Cá chạy mất rồi') + '</b><small>Chuẩn bị lượt tiếp</small>';
        btn.disabled = true;
        if (hint) hint.textContent = 'Thử lại lần sau nhé!';
      } else if (eng.phase === 'pending') {
        btn.className = 'fsh-act-btn wait';
        btn.innerHTML = '<span>🐟</span><b>Đang giữ cá</b><small>Bán hoặc thả vào bể</small>';
        btn.disabled = true;
        if (hint) hint.textContent = 'Chọn Bán hoặc Thả vào bể ở khung bên dưới.';
      }
    }

    // ---------- ĐIỀU KHIỂN GAMEPLAY ----------
    function beginChargeOrCast() {
      const f = cb.getState();
      if (f.pending) return cb.toast('Bán hoặc thả cá đang giữ trước đã.');
      if (!cb.canCast()) return;
      eng.phase = 'charging';
      eng.phaseT = 0;
      eng.power = 0.25;
      eng.powerDir = 1;
      eng.holding = true;
      sfx('click');
      syncHud();
    }

    function launchCast() {
      if (eng.phase !== 'charging') return;
      if (!cb.consumeCast()) {
        eng.phase = 'idle'; eng.holding = false; syncHud();
        return;
      }
      eng.mode = cb.isContest() ? 'contest' : 'daily';
      // Chạm rất nhanh thì mặc định lực đẹp ~0.62
      const p = eng.phaseT < 0.16 ? 0.62 : clamp(eng.power, 0.28, 1);
      eng.power = p;
      eng.holding = false;
      eng.phase = 'casting';
      eng.phaseT = 0;

      const minX = pierEndX() + 36;
      const maxX = Math.max(minX + 24, eng.w - 46);
      eng.bobber.startX = eng.lastTip.x;
      eng.bobber.startY = eng.lastTip.y;
      eng.bobber.targetX = clamp(lerp(minX, maxX, p), minX, maxX);
      eng.bobber.targetY = clamp(waterLineY() + 20 + (1 - p) * 24 + rand(-5, 8), waterLineY() + 16, eng.h - 50);
      eng.bobber.x = eng.bobber.startX;
      eng.bobber.y = eng.bobber.startY;
      eng.bobber.sink = 0;
      sfx('cast');
      syncHud();
      cb.onStateChange && cb.onStateChange();
    }

    function triggerMiss(msg) {
      eng.phase = 'missed';
      eng.phaseT = 0;
      eng.holding = false;
      eng.missText = msg;
      eng.hookedFish = null;
      sfx('snap');
      buzz(40);
      cb.toast(msg);
      cb.onMiss && cb.onMiss();
      syncHud();
    }

    function startFight() {
      const fState = cb.getState();
      const rodDef = ROD_BY_ID[fState.outfit.rod] || RODS[0];
      const fish = rollFish(eng.power > 0.72);
      eng.hookedFish = fish;
      eng.phase = 'fighting';
      eng.phaseT = 0;
      eng.holding = false;
      const ft = eng.fight;
      ft.fishPos = 0.52;
      ft.fishVel = (Math.random() < 0.5 ? -1 : 1) * 0.18;
      ft.fishTarget = 0.2 + Math.random() * 0.6;
      ft.fishAiT = 0.5 + Math.random() * 0.5;
      ft.barPos = 0.5;
      ft.barVel = 0;
      ft.barW = clamp(0.27 + rodDef.barBonus - (fish.rare ? 0.03 : 0), 0.22, 0.42);
      ft.progress = 0.36;
      ft.inZoneTime = 0;
      ft.totalTime = 0;
      ft.leapT = 0.8 + Math.random() * 0.8;
      ft.leaping = 0;
      ft.leapH = 0;
      ft.lastReelSfx = 0;
      spawnSplash(eng.bobber.x, eng.bobber.y, 16, 1.15);
      spawnRipple(eng.bobber.x, eng.bobber.y, 54, 0.9);
      sfx('splash');
      buzz([35, 30, 50]);
      syncHud();
    }

    function finishCatch() {
      const fish = eng.hookedFish || FISH_DATA[0];
      const acc = eng.fight.totalTime > 0 ? eng.fight.inZoneTime / eng.fight.totalTime : 0.6;
      const perfect = acc >= 0.72;
      eng.phase = 'catching';
      eng.phaseT = 0;
      eng.holding = false;
      eng.caughtArc = {
        sx: eng.bobber.x,
        sy: eng.bobber.y,
        x: eng.bobber.x,
        y: eng.bobber.y,
        fish: fish,
        meta: makeCatchMeta(fish, perfect)
      };
      eng.bucketHop = 1;
      spawnSplash(eng.bobber.x, eng.bobber.y, 18, 1.25);
      spawnSparkles(eng.bobber.x, eng.bobber.y - 24, 18);
      sfx('catch');
      buzz([30, 20, 60]);
      syncHud();
    }

    function actionDown(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (eng.phase === 'idle') {
        beginChargeOrCast();
      } else if (eng.phase === 'waiting') {
        triggerMiss('Giật sớm quá, cá sợ chạy mất!');
      } else if (eng.phase === 'bite') {
        startFight();
      } else if (eng.phase === 'fighting') {
        eng.holding = true;
        syncHud();
      }
    }

    function actionUp(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (eng.phase === 'charging') {
        launchCast();
      } else if (eng.phase === 'fighting') {
        eng.holding = false;
        syncHud();
      }
    }

    // ---------- CẬP NHẬT MÔ PHỎNG ----------
    function update(dt) {
      eng.time += dt;
      eng.phaseT += dt;
      if (eng.bucketHop > 0) eng.bucketHop = Math.max(0, eng.bucketHop - dt * 2.4);

      // Nhấp nháy mắt
      eng.blinkT -= dt;
      if (eng.blinkT <= 0) {
        if (!eng.blink) { eng.blink = true; eng.blinkT = 0.13; }
        else { eng.blink = false; eng.blinkT = 2.4 + Math.random() * 2.8; }
      }

      // Mây, chim, đèn hoa đăng
      eng.clouds.forEach(c => { c.x += c.speed * dt; if (c.x > 1.22) c.x = -0.22; });
      eng.birds.forEach(b => { b.x += b.speed * dt; b.flap += dt * 7; if (b.x > 1.15) { b.x = -0.15; b.y = 0.1 + Math.random() * 0.2; } });
      eng.lanterns.forEach(l => { l.x -= l.speed * dt; if (l.x < 0.36) l.x = 1.08; });

      // Cá nền dưới nước
      const attracted = eng.phase === 'waiting' && eng.phaseT > 0.25;
      eng.ambientFish.forEach((af, i) => {
        if (attracted && i === 0) {
          // Con cá đầu tiên bơi tới gần phao!
          const tx = clamp(eng.bobber.targetX / Math.max(1, eng.w), 0.35, 0.92);
          const diff = tx - af.x;
          if (Math.abs(diff) > 0.03) {
            af.dir = diff > 0 ? 1 : -1;
            af.x += af.dir * 0.14 * dt;
          } else {
            af.x += Math.sin(eng.time * 4) * 0.008 * dt;
          }
          af.depth = damp(af.depth, 0.16, 2.5, dt);
        } else {
          af.x += af.dir * af.speed * dt;
          if (af.x > 1.08) af.dir = -1;
          if (af.x < 0.22) af.dir = 1;
        }
      });

      // Ripple & Particle
      for (let i = eng.ripples.length - 1; i >= 0; i--) {
        const rp = eng.ripples[i];
        rp.r += 32 * dt;
        rp.a -= 0.72 * dt;
        if (rp.a <= 0 || rp.r >= rp.maxR) eng.ripples.splice(i, 1);
      }
      for (let i = eng.particles.length - 1; i >= 0; i--) {
        const pt = eng.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += (pt.g || 200) * dt;
        pt.life -= dt;
        if (pt.life <= 0) eng.particles.splice(i, 1);
      }

      // Rival angler casting timer (khi có giải đấu)
      eng.rivalCastT -= dt;
      if (eng.rivalCastT < -2.4) eng.rivalCastT = 2.5 + Math.random() * 2;

      // Pose mục tiêu theo trạng thái
      let tLean = 0, tHipY = 0, tRodA = -0.44, tBend = 0, tHead = 0.06, tHoldX = 19, tHoldY = -13;
      let tExpr = 'idle';

      if (eng.phase === 'idle') {
        tLean = 0.02 + Math.sin(eng.time * 1.4) * 0.015;
        tRodA = -0.45 + Math.sin(eng.time * 1.7) * 0.03;
      } else if (eng.phase === 'charging') {
        eng.power += eng.powerDir * 1.08 * dt;
        if (eng.power >= 1) { eng.power = 1; eng.powerDir = -1; }
        if (eng.power <= 0.22) { eng.power = 0.22; eng.powerDir = 1; }
        tLean = -0.18 * eng.power;
        tHipY = 3.5 * eng.power;
        tRodA = lerp(-0.85, -1.92, eng.power);
        tBend = 0.08 * eng.power;
        tHoldX = 14 - eng.power * 6;
        tHoldY = -20 - eng.power * 8;
        tHead = -0.08;
        tExpr = 'charge';
        syncHud();
      } else if (eng.phase === 'casting') {
        const dur = 0.48;
        const u = clamp(eng.phaseT / dur, 0, 1);
        const arc = Math.sin(u * Math.PI);
        tLean = lerp(-0.18, 0.22, Math.min(1, u * 1.8));
        tRodA = lerp(-1.7, -0.12, Math.pow(u, 0.55));
        tBend = arc * 0.28;
        tHoldX = lerp(12, 23, u);
        tHoldY = lerp(-24, -12, u);
        tExpr = 'charge';
        eng.bobber.x = lerp(eng.bobber.startX, eng.bobber.targetX, u);
        eng.bobber.y = lerp(eng.bobber.startY, eng.bobber.targetY, u) - arc * (68 + eng.power * 34);
        if (u >= 1) {
          eng.phase = 'waiting';
          eng.phaseT = 0;
          eng.waitDur = 1.4 + Math.random() * 1.8;
          eng.nibblesLeft = Math.random() < 0.72 ? rand(1, 2) : 0;
          eng.nibbleT = 0.55 + Math.random() * 0.55;
          spawnSplash(eng.bobber.x, eng.bobber.y, 12, 0.9);
          spawnRipple(eng.bobber.x, eng.bobber.y, 40, 0.85);
          sfx('splash');
          syncHud();
        }
      } else if (eng.phase === 'waiting') {
        tLean = 0.05;
        tRodA = -0.34 + Math.sin(eng.time * 1.8) * 0.025;
        tHead = 0.14;
        tExpr = 'wait';
        eng.bobber.sink = damp(eng.bobber.sink, 0, 6, dt);
        if (eng.phaseT >= eng.nibbleT && eng.nibblesLeft > 0) {
          eng.nibblesLeft--;
          eng.nibbleT = eng.phaseT + 0.65 + Math.random() * 0.55;
          eng.bobber.sink = 7.5;
          tBend = 0.18;
          spawnRipple(eng.bobber.x, eng.bobber.y, 26, 0.7);
          spawnSplash(eng.bobber.x, eng.bobber.y, 4, 0.45);
          sfx('nibble');
        }
        if (eng.phaseT >= eng.waitDur && eng.nibblesLeft <= 0) {
          eng.phase = 'bite';
          eng.phaseT = 0;
          eng.bobber.sink = 14;
          spawnSplash(eng.bobber.x, eng.bobber.y, 14, 1.05);
          spawnRipple(eng.bobber.x, eng.bobber.y, 48, 0.95);
          sfx('bite');
          buzz([45, 30, 45]);
          syncHud();
        }
      } else if (eng.phase === 'bite') {
        tLean = 0.08;
        tHipY = -2;
        tRodA = -0.25 + Math.sin(eng.time * 28) * 0.05;
        tBend = 0.55 + Math.sin(eng.time * 32) * 0.14;
        tHead = 0.16;
        tExpr = 'bite';
        eng.bobber.sink = 12 + Math.sin(eng.time * 26) * 4;
        if (Math.random() < dt * 7) spawnRipple(eng.bobber.x, eng.bobber.y, 34, 0.65);
        if (eng.phaseT >= eng.biteWindow) {
          triggerMiss('Chậm tay rồi, cá nhả mồi mất!');
        }
      } else if (eng.phase === 'fighting') {
        const ft = eng.fight;
        const fish = eng.hookedFish || FISH_DATA[0];
        ft.totalTime += dt;

        // AI di chuyển cá
        ft.fishAiT -= dt;
        if (ft.fishAiT <= 0) {
          ft.fishTarget = clamp(Math.random(), 0.06, 0.94);
          ft.fishAiT = (0.45 + Math.random() * 0.95) / Math.max(0.65, fish.agility * 0.8);
          if (fish.rare || Math.random() < 0.35) {
            // Đột ngột giật mạnh
            ft.fishVel += (ft.fishTarget > ft.fishPos ? 1 : -1) * 0.35 * fish.agility;
          }
        }
        const accel = (ft.fishTarget - ft.fishPos) * (2.6 + fish.agility * 1.9);
        ft.fishVel += accel * dt;
        ft.fishVel *= Math.exp(-3.4 * dt);
        const maxSpd = 0.56 * fish.speed + 0.16;
        ft.fishVel = clamp(ft.fishVel, -maxSpd, maxSpd);
        ft.fishPos += ft.fishVel * dt;
        if (ft.fishPos < 0.04) { ft.fishPos = 0.04; ft.fishVel = Math.abs(ft.fishVel) * 0.6; }
        if (ft.fishPos > 0.96) { ft.fishPos = 0.96; ft.fishVel = -Math.abs(ft.fishVel) * 0.6; }

        // Vật lý thanh kéo xanh (giữ -> sang phải, thả -> sang trái)
        const barForce = eng.holding ? 1.85 : -1.55;
        ft.barVel += barForce * dt;
        ft.barVel *= Math.exp(-4.2 * dt);
        ft.barVel = clamp(ft.barVel, -0.82, 0.82);
        ft.barPos += ft.barVel * dt;
        const half = ft.barW / 2;
        if (ft.barPos < half) { ft.barPos = half; ft.barVel = Math.abs(ft.barVel) * 0.2; }
        if (ft.barPos > 1 - half) { ft.barPos = 1 - half; ft.barVel = -Math.abs(ft.barVel) * 0.2; }

        const inZone = Math.abs(ft.fishPos - ft.barPos) <= half + 0.025;
        if (inZone) {
          ft.inZoneTime += dt;
          ft.progress = clamp(ft.progress + dt * 0.28, 0, 1);
          if (eng.time - ft.lastReelSfx > 0.12) { ft.lastReelSfx = eng.time; sfx('reel'); }
        } else {
          ft.progress = clamp(ft.progress - dt * (0.13 + fish.agility * 0.03), 0, 1);
        }

        // Chuyển động cá & phao trên sông
        const minX = pierEndX() + 34;
        const maxX = eng.w - 30;
        const bobX = lerp(minX, Math.max(minX + 40, maxX), 0.15 + ft.fishPos * 0.82);
        eng.bobber.x = damp(eng.bobber.x, bobX, 8, dt);
        eng.bobber.y = waterLineY() + 26 + Math.sin(eng.time * 16) * 4;
        if (Math.random() < dt * 11) spawnRipple(eng.bobber.x, eng.bobber.y, 28, 0.72);
        if (Math.random() < dt * 8) spawnSplash(eng.bobber.x, eng.bobber.y, 1, 0.5);

        // Cá nhảy lên khỏi mặt nước!
        if (ft.leaping > 0) {
          ft.leaping = Math.max(0, ft.leaping - dt * 1.85);
          ft.leapH = Math.sin(ft.leaping * Math.PI) * (36 + fish.jump * 28);
          if (ft.leaping === 0) {
            spawnSplash(eng.bobber.x, eng.bobber.y, 10, 0.85);
            sfx('splash');
          }
        } else {
          ft.leapT -= dt;
          if (ft.leapT <= 0) {
            ft.leapT = 1.6 + Math.random() * 1.8;
            if (Math.random() < fish.jump + 0.25) {
              ft.leaping = 1;
              spawnSplash(eng.bobber.x, eng.bobber.y, 8, 0.7);
            }
          }
        }

        // Pose nhân vật kéo mạnh, cần cong theo lực
        tLean = (eng.holding ? -0.24 : -0.11) + Math.sin(eng.time * 15) * 0.025;
        tHipY = eng.holding ? 3 : 1;
        tRodA = (eng.holding ? -0.82 : -0.58) + Math.sin(eng.time * 22) * 0.035;
        tBend = 0.65 + (inZone ? 0.28 : 0.14) + Math.sin(eng.time * 24) * 0.08;
        tHoldX = eng.holding ? 14 : 18;
        tHoldY = -14;
        tHead = 0.1;
        tExpr = 'fight';
        eng.reelAngle += dt * (eng.holding ? 18 : 6);

        syncHud();
        if (ft.progress >= 1) finishCatch();
        else if (ft.progress <= 0) triggerMiss('Dây bị chùng, cá tuột mất rồi!');
      } else if (eng.phase === 'catching') {
        const dur = 0.88;
        const u = clamp(eng.phaseT / dur, 0, 1);
        const destX = pierEndX() - 42;
        const destY = pierY() - 88;
        eng.caughtArc.x = lerp(eng.caughtArc.sx, destX, u);
        eng.caughtArc.y = lerp(eng.caughtArc.sy, destY, u) - Math.sin(u * Math.PI) * 72;
        tLean = lerp(-0.2, 0, u);
        tHipY = -Math.abs(Math.sin(u * Math.PI * 2)) * 8;
        tExpr = 'happy';
        if (u >= 1) {
          const meta = eng.caughtArc.meta;
          eng.phase = 'pending';
          eng.phaseT = 0;
          cb.onCatch && cb.onCatch(meta);
          syncHud();
        }
      } else if (eng.phase === 'pending') {
        tHipY = Math.sin(eng.time * 4) * -1.8;
        tExpr = 'happy';
      } else if (eng.phase === 'missed') {
        tLean = 0.08;
        tHead = 0.22;
        tRodA = -0.22;
        tExpr = 'sad';
        if (eng.phaseT >= 1.25) {
          eng.phase = 'idle';
          eng.phaseT = 0;
          syncHud();
        }
      }

      // Nội suy mượt
      eng.lean = damp(eng.lean, tLean, 9, dt);
      eng.hipY = damp(eng.hipY, tHipY, 10, dt);
      eng.rodAngle = damp(eng.rodAngle, tRodA, 11, dt);
      eng.rodBend = damp(eng.rodBend, tBend, 12, dt);
      eng.headTilt = damp(eng.headTilt, tHead, 8, dt);
      eng.castHoldX = damp(eng.castHoldX, tHoldX, 11, dt);
      eng.castHoldY = damp(eng.castHoldY, tHoldY, 11, dt);
      eng.expr = tExpr;
    }

    // ---------- VẼ CẢNH ----------
    function drawScene() {
      const w = eng.w, h = eng.h;
      const wl = waterLineY();
      const py = pierY();
      const px = pierEndX();
      const fState = cb.getState();
      const scene = resolveScene(fState.scene);
      const isNight = scene === 'night';
      const isSunset = scene === 'sunset';

      ctx.save();
      ctx.setTransform(eng.dpr, 0, 0, eng.dpr, 0, 0);

      // 1. BẦU TRỜI
      const sky = ctx.createLinearGradient(0, 0, 0, wl);
      if (isNight) {
        sky.addColorStop(0, '#131d3a'); sky.addColorStop(0.55, '#24355e'); sky.addColorStop(1, '#404c75');
      } else if (isSunset) {
        sky.addColorStop(0, '#5a63a0'); sky.addColorStop(0.45, '#d48486'); sky.addColorStop(0.8, '#f5b07a'); sky.addColorStop(1, '#fde0a6');
      } else {
        sky.addColorStop(0, '#72c2ee'); sky.addColorStop(0.58, '#b5e3f8'); sky.addColorStop(1, '#e6f6f2');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, wl + 2);

      // Sao đêm
      if (isNight) {
        eng.stars.forEach(st => {
          const a = 0.4 + 0.6 * Math.abs(Math.sin(eng.time * 1.4 + st.p));
          ctx.fillStyle = 'rgba(255,250,224,' + a.toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(st.x * w, st.y * h, st.s, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Mặt trời / Mặt trăng
      const sunX = w * 0.74;
      const sunY = isSunset ? wl - 26 : h * 0.19;
      const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, isSunset ? 72 : 52);
      if (isNight) {
        halo.addColorStop(0, 'rgba(235,242,255,.5)'); halo.addColorStop(1, 'rgba(235,242,255,0)');
      } else if (isSunset) {
        halo.addColorStop(0, 'rgba(255,230,150,.7)'); halo.addColorStop(1, 'rgba(255,150,95,0)');
      } else {
        halo.addColorStop(0, 'rgba(255,248,195,.75)'); halo.addColorStop(1, 'rgba(255,248,195,0)');
      }
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(sunX, sunY, isSunset ? 72 : 52, 0, Math.PI * 2); ctx.fill();

      if (isNight) {
        if (!eng.moonCv) {
          const mc = document.createElement('canvas');
          mc.width = 48; mc.height = 48;
          const mctx = mc.getContext('2d');
          mctx.fillStyle = '#fdf9e4';
          mctx.beginPath(); mctx.arc(24, 24, 16, 0, Math.PI * 2); mctx.fill();
          mctx.globalCompositeOperation = 'destination-out';
          mctx.beginPath(); mctx.arc(31, 19, 13.5, 0, Math.PI * 2); mctx.fill();
          eng.moonCv = mc;
        }
        ctx.drawImage(eng.moonCv, sunX - 24, sunY - 24);
      } else {
        ctx.fillStyle = isSunset ? '#ffe59c' : '#fff8d4';
        ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.fill();
      }

      // Mây trôi
      eng.clouds.forEach(cl => {
        const cx = cl.x * w, cy = cl.y * h;
        ctx.fillStyle = isNight ? 'rgba(130,150,200,.18)' : (isSunset ? 'rgba(255,212,185,.58)' : 'rgba(255,255,255,.78)');
        ctx.beginPath();
        ctx.ellipse(cx, cy, cl.w * 0.5, 10, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - cl.w * 0.24, cy + 2, cl.w * 0.28, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + cl.w * 0.26, cy + 2, cl.w * 0.28, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Chim bay xa
      if (!isNight) {
        ctx.strokeStyle = isSunset ? 'rgba(92,50,60,.55)' : 'rgba(42,88,122,.48)';
        ctx.lineWidth = 1.4;
        eng.birds.forEach(b => {
          const bx = b.x * w, by = b.y * h;
          const fl = Math.sin(b.flap) * 3.5;
          ctx.beginPath();
          ctx.moveTo(bx - 6, by + fl); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
          ctx.quadraticCurveTo(bx + 3, by - 3, bx + 6, by + fl);
          ctx.stroke();
        });
      }

      // 2. NÚI XA & BỜ ĐỐI DIỆN
      ctx.fillStyle = isNight ? '#1c2b48' : (isSunset ? '#9e7080' : '#85b9cf');
      ctx.beginPath();
      ctx.moveTo(0, wl);
      ctx.quadraticCurveTo(w * 0.16, wl - 48, w * 0.34, wl - 18);
      ctx.quadraticCurveTo(w * 0.58, wl - 62, w * 0.8, wl - 24);
      ctx.quadraticCurveTo(w * 0.92, wl - 42, w, wl - 12);
      ctx.lineTo(w, wl); ctx.closePath(); ctx.fill();

      // Rặng cây bờ xa
      ctx.fillStyle = isNight ? '#162734' : (isSunset ? '#5e4a4c' : '#589c7f');
      ctx.beginPath();
      ctx.moveTo(0, wl);
      for (let tx = 0; tx <= w + 24; tx += 22) {
        const th = 12 + Math.sin(tx * 0.08) * 7 + Math.cos(tx * 0.19) * 4;
        ctx.quadraticCurveTo(tx - 10, wl - th - 5, tx, wl - th * 0.65);
      }
      ctx.lineTo(w, wl); ctx.closePath(); ctx.fill();

      // Thuyền nan xa & đối thủ khi thi đấu
      const boatX = w * 0.82 + Math.sin(eng.time * 0.8) * 3;
      const boatY = wl + 2 + Math.sin(eng.time * 1.9) * 1.4;
      ctx.fillStyle = isNight ? '#212633' : '#5a412e';
      ctx.beginPath();
      ctx.moveTo(boatX - 24, boatY - 2);
      ctx.quadraticCurveTo(boatX, boatY + 9, boatX + 26, boatY - 3);
      ctx.quadraticCurveTo(boatX, boatY + 2, boatX - 24, boatY - 2);
      ctx.fill();
      if (cb.isContest()) {
        // Đối thủ câu cá bên kia bờ
        ctx.fillStyle = isNight ? '#1b2030' : '#3a4254';
        ctx.beginPath(); ctx.arc(boatX - 2, boatY - 19, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(boatX - 7, boatY - 14, 10, 12, 3); ctx.fill();
        ctx.strokeStyle = '#d4b37a'; ctx.lineWidth = 1.2;
        const rSwing = eng.rivalCastT < 0 ? -0.2 : -0.7;
        ctx.beginPath(); ctx.moveTo(boatX - 5, boatY - 10); ctx.lineTo(boatX - 30, boatY - 22 + rSwing * 8); ctx.stroke();
      }

      // 3. MẶT SÔNG & PHẢN CHIẾU
      const water = ctx.createLinearGradient(0, wl, 0, h);
      if (isNight) {
        water.addColorStop(0, '#1f4263'); water.addColorStop(0.42, '#16334d'); water.addColorStop(1, '#0d2033');
      } else if (isSunset) {
        water.addColorStop(0, '#d89b79'); water.addColorStop(0.28, '#5484a3'); water.addColorStop(1, '#264f70');
      } else {
        water.addColorStop(0, '#72c5df'); water.addColorStop(0.32, '#3d99c7'); water.addColorStop(1, '#1c6391');
      }
      ctx.fillStyle = water;
      ctx.fillRect(0, wl, w, h - wl);

      // Dải nắng/trăng phản chiếu
      for (let i = 0; i < 14; i++) {
        const ry = wl + 6 + i * ((h - wl - 16) / 14);
        const rw = 26 + i * 5 + Math.sin(eng.time * 2.2 + i * 1.1) * 10;
        const rx = sunX + Math.sin(eng.time * 1.6 + i) * 7;
        ctx.fillStyle = isNight
          ? 'rgba(235,244,255,' + (0.18 - i * 0.01).toFixed(3) + ')'
          : (isSunset ? 'rgba(255,222,135,' + (0.36 - i * 0.018).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.28 - i * 0.014).toFixed(3) + ')');
        ctx.fillRect(rx - rw / 2, ry, rw, 2.2);
      }

      // Gợn sóng nhẹ
      ctx.strokeStyle = isNight ? 'rgba(170,215,245,.12)' : 'rgba(255,255,255,.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 10; i++) {
        const wy = wl + 14 + (i * 15) % (h - wl - 24);
        const wx = ((i * 83 + eng.time * (14 + (i % 3) * 6)) % (w + 60)) - 30;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 14, wy - 2.2, wx + 28, wy); ctx.stroke();
      }

      // Hoa đăng ban đêm
      if (isNight) {
        eng.lanterns.forEach(lt => {
          const lx = lt.x * w, ly = wl + 10 + Math.sin(eng.time * 1.6 + lt.bob) * 1.5;
          const lg = ctx.createRadialGradient(lx, ly - 2, 1, lx, ly - 2, 14);
          lg.addColorStop(0, 'rgba(255,220,120,.65)'); lg.addColorStop(1, 'rgba(255,180,80,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly - 2, 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff1b8'; ctx.fillRect(lx - 3, ly - 4, 6, 4);
          ctx.fillStyle = '#e88b9f'; ctx.beginPath(); ctx.ellipse(lx, ly + 1, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
        });
      }

      // 4. BÓNG CÁ BƠI DƯỚI NƯỚC
      eng.ambientFish.forEach(af => {
        const fx = af.x * w;
        const fy = wl + 14 + af.depth * (h - wl - 34);
        drawFishSprite(ctx, af.fish, fx, fy, 30 * af.scale, {
          time: eng.time + af.seed,
          silhouette: true,
          flip: af.dir < 0
        });
      });

      // Vòng gợn sóng trên nước (ripples)
      eng.ripples.forEach(rp => {
        ctx.strokeStyle = 'rgba(255,255,255,' + clamp(rp.a, 0, 1).toFixed(2) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Lá sen gần bờ
      const lotX = px + 16, lotY = h - 34;
      ctx.fillStyle = isNight ? '#1b4739' : '#4a9e67';
      ctx.beginPath();
      ctx.ellipse(lotX, lotY, 17, 6.5, 0, 0.25, Math.PI * 2 - 0.15);
      ctx.lineTo(lotX, lotY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f9a8c4';
      ctx.beginPath(); ctx.ellipse(lotX - 4, lotY - 4, 5, 3.2, -0.3, 0, Math.PI * 2);
      ctx.ellipse(lotX + 3, lotY - 4, 5, 3.2, 0.3, 0, Math.PI * 2); ctx.fill();

      // 5. BẾN CẦU GỖ (Pier)
      // Cột gỗ cắm dưới nước
      const pilings = [18, px - 54, px - 12];
      pilings.forEach(plx => {
        // Phản chiếu nước tối
        ctx.fillStyle = 'rgba(10,25,38,.28)';
        ctx.fillRect(plx - 5, wl + 2, 10, h - wl);
        const pg = ctx.createLinearGradient(plx - 6, 0, plx + 6, 0);
        pg.addColorStop(0, '#5a3d27'); pg.addColorStop(0.5, '#865f3f'); pg.addColorStop(1, '#472f1d');
        ctx.fillStyle = pg;
        ctx.fillRect(plx - 6, py + 4, 12, h - py);
        // Bọt nước quanh cọc
        ctx.strokeStyle = isNight ? 'rgba(195,228,255,.22)' : 'rgba(255,255,255,.30)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(plx, wl + 18 + Math.sin(eng.time * 2 + plx) * 1.4, 10.5, 3, 0, 0, Math.PI * 2); ctx.stroke();
      });

      // Ván gỗ ngang & dầm
      ctx.fillStyle = '#4e3522';
      ctx.fillRect(0, py + 7, px + 4, 8);
      const plankGrad = ctx.createLinearGradient(0, py - 5, 0, py + 8);
      plankGrad.addColorStop(0, isNight ? '#7a5d47' : '#bc9264');
      plankGrad.addColorStop(1, isNight ? '#4d3726' : '#855f3b');
      ctx.fillStyle = plankGrad;
      ctx.beginPath(); ctx.roundRect(-6, py - 4, px + 10, 12, [0, 5, 4, 0]); ctx.fill();
      ctx.strokeStyle = 'rgba(40,24,12,.38)';
      ctx.lineWidth = 1;
      for (let gx = 10; gx < px; gx += 18) {
        ctx.beginPath(); ctx.moveTo(gx, py - 4); ctx.lineTo(gx, py + 8); ctx.stroke();
      }

      // Đèn lồng treo trên cột cầu
      const lpX = 18;
      ctx.fillStyle = '#5c412c';
      ctx.fillRect(lpX - 4, py - 84, 8, 82);
      ctx.fillRect(lpX - 2, py - 84, 24, 5);
      const lantX = lpX + 18, lantY = py - 68 + Math.sin(eng.time * 1.8) * 1.2;
      if (isNight || isSunset) {
        const lGlow = ctx.createRadialGradient(lantX, lantY, 4, lantX, lantY, isNight ? 58 : 34);
        lGlow.addColorStop(0, isNight ? 'rgba(255,214,120,.55)' : 'rgba(255,210,120,.28)');
        lGlow.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = lGlow;
        ctx.beginPath(); ctx.arc(lantX, lantY, isNight ? 58 : 34, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(lantX, py - 80); ctx.lineTo(lantX, lantY - 8); ctx.stroke();
      ctx.fillStyle = isNight || isSunset ? '#ffe594' : '#e6d8c0';
      ctx.beginPath(); ctx.roundRect(lantX - 6, lantY - 7, 12, 14, 4); ctx.fill();
      ctx.strokeStyle = '#4a3525'; ctx.lineWidth = 1.4; ctx.stroke();

      // Xô đựng cá bên cạnh nhân vật
      const bkX = px - 86, bkY = py - 2 - Math.sin(eng.bucketHop * Math.PI) * 9;
      ctx.fillStyle = '#5a99a8';
      ctx.beginPath();
      ctx.moveTo(bkX - 9, bkY - 17); ctx.lineTo(bkX + 9, bkY - 17);
      ctx.lineTo(bkX + 7, bkY); ctx.lineTo(bkX - 7, bkY); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2d5762'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#7ec4d4';
      ctx.beginPath(); ctx.ellipse(bkX, bkY - 17, 9, 3, 0, 0, Math.PI * 2); ctx.fill();

      // 6. VẼ NHÂN VẬT CÂU CÁ (thực thụ!)
      const charX = px - 42;
      const charFootY = py - 2;
      const charScale = clamp(h / 292, 0.88, 1.12);
      const showHoldFish = eng.phase === 'pending' && eng.caughtArc.fish;
      const anchors = drawAngler(ctx, charX, charFootY, charScale, fState.outfit, {
        time: eng.time,
        lean: eng.lean,
        hipY: eng.hipY,
        rodAngle: eng.rodAngle,
        rodBend: eng.rodBend,
        headTilt: eng.headTilt,
        reelAngle: eng.reelAngle,
        castHoldX: eng.castHoldX,
        castHoldY: eng.castHoldY,
        expr: eng.expr,
        blink: eng.blink,
        showRod: !showHoldFish
      });
      eng.lastTip = { x: anchors.tipX, y: anchors.tipY };

      // Nếu đang giữ cá khoe!
      if (showHoldFish) {
        const fy = charFootY - 94 * charScale + Math.sin(eng.time * 5) * 3;
        drawFishSprite(ctx, eng.caughtArc.fish, charX + 12 * charScale, fy, 46 * charScale, { time: eng.time, glow: true });
      }

      // 7. DÂY CÂU & PHAO
      const lineActive = eng.phase === 'casting' || eng.phase === 'waiting' || eng.phase === 'bite' || eng.phase === 'fighting';
      if (lineActive) {
        const bx = eng.bobber.x;
        const by = eng.bobber.y + (eng.phase === 'waiting' || eng.phase === 'bite' ? Math.sin(eng.time * 3.4) * 2.2 + eng.bobber.sink : 0);
        const taut = eng.phase === 'fighting' || eng.phase === 'bite';

        ctx.strokeStyle = eng.phase === 'fighting'
          ? (eng.holding ? 'rgba(205, 255, 232, .95)' : 'rgba(255, 218, 140, .92)')
          : 'rgba(255, 255, 255, .82)';
        ctx.lineWidth = taut ? 1.8 : 1.25;
        ctx.beginPath();
        ctx.moveTo(anchors.tipX, anchors.tipY);
        if (taut) {
          ctx.lineTo(bx, by);
        } else {
          const midX = (anchors.tipX + bx) * 0.5;
          const midY = Math.max(anchors.tipY, by) + (eng.phase === 'waiting' ? 22 : 12);
          ctx.quadraticCurveTo(midX, midY, bx, by);
        }
        ctx.stroke();

        // Cá đang nhảy lên mặt nước lúc giằng co
        if (eng.phase === 'fighting' && eng.fight.leaping > 0 && eng.hookedFish) {
          const lf = eng.hookedFish;
          drawFishSprite(ctx, lf, bx, eng.bobber.y - eng.fight.leapH, 40, {
            time: eng.time * 2,
            angle: -Math.PI * 0.35 + (1 - eng.fight.leaping) * Math.PI * 0.7,
            glow: lf.rare
          });
        }

        // Phao câu (trắng đỏ)
        const bobVis = by;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bx, bobVis, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e53e3e';
        ctx.beginPath(); ctx.arc(bx, bobVis - 0.5, 5.2, Math.PI, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe58f';
        ctx.fillRect(bx - 1, bobVis - 10, 2, 6);
      }

      // Cá đang bay lên tay khi bắt được
      if (eng.phase === 'catching' && eng.caughtArc.fish) {
        drawFishSprite(ctx, eng.caughtArc.fish, eng.caughtArc.x, eng.caughtArc.y, 44, {
          time: eng.time * 2.2,
          angle: -0.4,
          glow: true
        });
      }

      // Dấu "!" khi cá cắn câu
      if (eng.phase === 'bite') {
        const pop = Math.min(1, eng.phaseT * 9);
        const ax = charX + 18, ay = charFootY - 96 * charScale - Math.abs(Math.sin(eng.time * 12)) * 6;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.scale(pop, pop);
        ctx.fillStyle = '#ffdf4d';
        ctx.strokeStyle = '#9e2a2b';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9e2a2b';
        ctx.font = '900 18px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 1);
        ctx.restore();
      }

      // Bong bóng "..." khi hụt cá
      if (eng.phase === 'missed') {
        const ax = charX + 16, ay = charFootY - 92 * charScale;
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.beginPath(); ctx.roundRect(ax - 16, ay - 10, 32, 18, 9); ctx.fill();
        ctx.fillStyle = '#5a667a';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('...', ax, ay - 1);
      }

      // Hạt nước & lấp lánh
      eng.particles.forEach(pt => {
        const a = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.col;
        if (pt.star) {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(eng.time * 6);
          ctx.fillRect(-pt.r, -pt.r * 0.35, pt.r * 2, pt.r * 0.7);
          ctx.fillRect(-pt.r * 0.35, -pt.r, pt.r * 0.7, pt.r * 2);
        } else {
          ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });

      // Đom đóm ban đêm
      if (isNight) {
        eng.fireflies.forEach(ff => {
          const fx = ff.x * w + Math.sin(eng.time * 0.9 + ff.phase) * 14;
          const fy = ff.y * h + Math.cos(eng.time * 1.1 + ff.phase) * 9;
          const fa = 0.25 + 0.75 * Math.abs(Math.sin(eng.time * 1.7 + ff.phase));
          ctx.fillStyle = 'rgba(255, 240, 130, ' + fa.toFixed(2) + ')';
          ctx.beginPath(); ctx.arc(fx, fy, ff.r, 0, Math.PI * 2); ctx.fill();
        });
      }

      // Cỏ lau góc trái tiền cảnh
      ctx.strokeStyle = isNight ? '#1b3a2e' : (isSunset ? '#49423a' : '#2f7a4d');
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const rx = 6 + i * 7;
        const swayR = Math.sin(eng.time * 2 + i) * 5;
        ctx.beginPath(); ctx.moveTo(rx, h); ctx.quadraticCurveTo(rx + swayR, h - 22, rx + swayR * 1.6 + 3, h - 38 - (i % 2) * 12); ctx.stroke();
      }

      ctx.restore();
    }

    function loop(t) {
      if (!eng.alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (t - eng.lastT) / 1000));
      eng.lastT = t;
      update(dt);
      drawScene();
      eng.raf = requestAnimationFrame(loop);
    }

    // Lắng nghe tương tác chuột/cảm ứng/bàn phím
    const btn = container.querySelector('#fsh-action-btn');
    const stageEl = container.querySelector('.fsh-canvas-wrap');
    const onDownBtn = (e) => actionDown(e);
    const onUpBtn = (e) => actionUp(e);
    const onDownStage = (e) => {
      if (e.target.closest('button')) return;
      eng.pointerDownOnCanvas = true;
      actionDown(e);
    };
    const onUpStage = (e) => {
      if (!eng.pointerDownOnCanvas) return;
      eng.pointerDownOnCanvas = false;
      actionUp(e);
    };
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        if (document.getElementById('modal-fish-wardrobe')?.classList.contains('active')) return;
        e.preventDefault();
        actionDown();
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space') actionUp();
    };
    const onResize = () => resize();

    if (btn) {
      btn.addEventListener('pointerdown', onDownBtn);
      window.addEventListener('pointerup', onUpBtn);
      window.addEventListener('pointercancel', onUpBtn);
    }
    if (stageEl) {
      stageEl.addEventListener('pointerdown', onDownStage);
      window.addEventListener('pointerup', onUpStage);
      window.addEventListener('pointercancel', onUpStage);
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    eng.destroy = () => {
      eng.alive = false;
      if (eng.raf) cancelAnimationFrame(eng.raf);
      if (btn) btn.removeEventListener('pointerdown', onDownBtn);
      if (stageEl) stageEl.removeEventListener('pointerdown', onDownStage);
      window.removeEventListener('pointerup', onUpBtn);
      window.removeEventListener('pointercancel', onUpBtn);
      window.removeEventListener('pointerup', onUpStage);
      window.removeEventListener('pointercancel', onUpStage);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
    };

    syncHud();
    eng.raf = requestAnimationFrame(loop);
    return eng;
  }

  // ---------- LIVE PREVIEW TRONG TỦ ĐỒ ----------
  let previewRaf = 0;
  function startWardrobePreview(canvas, getOutfit) {
    stopWardrobePreview();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let t0 = performance.now();
    let bounce = 0;
    const bump = () => { bounce = 1; };
    canvas._bump = bump;
    function frame(t) {
      if (!canvas.isConnected) { previewRaf = 0; return; }
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      const w = canvas.clientWidth || 160, h = canvas.clientHeight || 150;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      if (bounce > 0) bounce = Math.max(0, bounce - dt * 3);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Nền bến sông nhỏ xinh
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#bfe8fb'); bg.addColorStop(0.66, '#7ec4e8'); bg.addColorStop(1, '#3b8fb8');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Cầu gỗ
      ctx.fillStyle = '#a4794c';
      ctx.fillRect(0, h - 22, w, 22);
      ctx.fillStyle = '#755331';
      ctx.fillRect(0, h - 22, w, 4);

      const outfit = getOutfit();
      drawAngler(ctx, w * 0.43, h - 18, Math.min(w / 145, h / 128), outfit, {
        time: t / 1000,
        lean: 0.02,
        hipY: -Math.sin(bounce * Math.PI) * 9,
        rodAngle: -0.58 + Math.sin(t / 700) * 0.04,
        rodBend: 0.06,
        expr: bounce > 0.1 ? 'happy' : 'idle',
        blink: Math.floor(t / 3200) % 2 === 0 && (t % 3200) < 130,
        showRod: true
      });
      previewRaf = requestAnimationFrame(frame);
    }
    previewRaf = requestAnimationFrame(frame);
  }
  function stopWardrobePreview() {
    if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
  }

  // ---------- RENDER CÁC THUMBNAIL CÁ (Result + Codex) ----------
  function paintFishCanvas(canvas, fishMeta, opts) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const fish = typeof fishMeta === 'string' ? (FISH_BY_ID[fishMeta] || FISH_DATA[0]) : findFishByMeta(fishMeta);
    const w = canvas.clientWidth || canvas.width || 64;
    const h = canvas.clientHeight || canvas.height || 64;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawFishSprite(ctx, fish, w / 2, h / 2, Math.min(w, h) * 0.72, opts || { time: 0.4 });
  }

  // ---------- UI TỦ ĐỒ (MODAL) ----------
  let wardrobeTab = 'top';
  let currentCallbacks = null;

  function ensureModal(id, title, bodyHtml) {
    let m = document.getElementById(id);
    if (!m) {
      m = document.createElement('div');
      m.id = id;
      m.className = 'modal';
      m.style.zIndex = '160';
      m.innerHTML = '<div class="modal-content fsh-modal"><div class="modal-header"><h3>' + title + '</h3><button class="btn btn-outline" onclick="FishGame.closeModal(\'' + id + '\')">✖</button></div><div class="fsh-modal-body">' + bodyHtml + '</div></div>';
      m.addEventListener('click', (e) => { if (e.target === m) closeModal(id); });
      document.body.appendChild(m);
    } else {
      m.querySelector('h3').textContent = title;
      m.querySelector('.fsh-modal-body').innerHTML = bodyHtml;
    }
    return m;
  }

  function closeModal(id) {
    if (id === 'modal-fish-wardrobe') stopWardrobePreview();
    const m = document.getElementById(id);
    if (m) m.classList.remove('active');
    if (typeof window.closeModal === 'function') {
      try { window.closeModal(id); } catch (e) {}
    }
    if (currentCallbacks && currentCallbacks.onRefresh) currentCallbacks.onRefresh();
  }

  function openWardrobe(cb) {
    currentCallbacks = cb || currentCallbacks;
    if (!currentCallbacks) return;
    renderWardrobeModal();
    const m = document.getElementById('modal-fish-wardrobe');
    if (m) m.classList.add('active');
    sfx('click');
  }

  function renderWardrobeModal() {
    const fState = currentCallbacks.getState();
    const o = ensureOutfit(fState);
    const tabs = [
      ['base', 'Dáng'],
      ['hair', 'Tóc'],
      ['hat', 'Nón'],
      ['top', 'Áo'],
      ['bottom', 'Quần'],
      ['rod', 'Cần câu']
    ];
    let gridHtml = '';
    const swatchRow = (label, list, curVal, key) =>
      '<div class="fsh-sw-row"><span>' + label + '</span><div class="fsh-swatches">'
      + list.map(c => '<button class="fsh-sw' + (curVal === c.id ? ' on' : '') + '" title="' + c.name + '" style="background:' + (c.base || c.id) + ';" onclick="FishGame.pick(\'' + key + '\',' + JSON.stringify(c.id).replace(/"/g, '&quot;') + ')"></button>').join('')
      + '</div></div>';

    const itemCards = (list, key, extraFn) =>
      '<div class="fsh-item-grid">' + list.map(it => {
        const owned = isOwned(fState, it);
        const eq = o[key] === it.id;
        return '<button class="fsh-item' + (eq ? ' on' : '') + (owned ? '' : ' lock') + '" onclick="FishGame.pickItem(\'' + key + '\',\'' + it.id + '\')">'
          + '<b>' + it.name + '</b>'
          + (extraFn ? '<span class="sub">' + extraFn(it) + '</span>' : '')
          + '<i class="tag">' + (eq ? 'Đang mặc' : (owned ? 'Miễn phí' : money(it.price))) + '</i>'
          + '</button>';
      }).join('') + '</div>';

    if (wardrobeTab === 'base') {
      gridHtml = '<div class="fsh-item-grid" style="grid-template-columns:1fr 1fr;">'
        + '<button class="fsh-item' + (o.body === 'female' ? ' on' : '') + '" onclick="FishGame.pick(\'body\',\'female\')"><b>👧 Dáng nữ</b><i class="tag">' + (o.body === 'female' ? 'Đang chọn' : 'Chọn') + '</i></button>'
        + '<button class="fsh-item' + (o.body === 'male' ? ' on' : '') + '" onclick="FishGame.pick(\'body\',\'male\')"><b>👦 Dáng nam</b><i class="tag">' + (o.body === 'male' ? 'Đang chọn' : 'Chọn') + '</i></button>'
        + '</div>'
        + swatchRow('Tông da', SKINS, o.skin, 'skin');
    } else if (wardrobeTab === 'hair') {
      gridHtml = itemCards(HAIRS, 'hair') + swatchRow('Màu tóc', HAIR_COLORS, o.hairColor, 'hairColor');
    } else if (wardrobeTab === 'hat') {
      gridHtml = itemCards(HATS, 'hat');
    } else if (wardrobeTab === 'top') {
      gridHtml = itemCards(TOPS, 'top') + swatchRow('Màu áo', TOP_COLORS, o.topColor, 'topColor');
    } else if (wardrobeTab === 'bottom') {
      gridHtml = itemCards(BOTTOMS, 'bottom') + swatchRow('Màu quần', BOTTOM_COLORS, o.bottomColor, 'bottomColor');
    } else if (wardrobeTab === 'rod') {
      gridHtml = itemCards(RODS, 'rod', (r) => r.barBonus > 0 ? ('Vùng kéo +' + Math.round(r.barBonus * 100) + '%') : 'Cần cơ bản');
    }

    const html = '<div class="fsh-ward-top">'
      + '<canvas id="fsh-ward-preview" class="fsh-ward-preview"></canvas>'
      + '<div class="fsh-ward-info">'
      + '<b>Trang phục câu cá</b>'
      + '<span>Chạm vào từng món để mặc thử ngay trên nhân vật!</span>'
      + '<div class="fsh-wallet-chip">Ví: ' + money(currentCallbacks.getWallet()) + '</div>'
      + '</div></div>'
      + '<div class="fsh-w-tabs">' + tabs.map(t => '<button class="fsh-w-tab' + (wardrobeTab === t[0] ? ' on' : '') + '" onclick="FishGame.setWTab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>'
      + '<div class="fsh-w-content">' + gridHtml + '</div>';

    ensureModal('modal-fish-wardrobe', '👕 Tủ đồ cần thủ', html);
    startWardrobePreview(document.getElementById('fsh-ward-preview'), () => ensureOutfit(currentCallbacks.getState()));
  }

  function pick(key, val) {
    if (!currentCallbacks) return;
    const fState = currentCallbacks.getState();
    const o = ensureOutfit(fState);
    o[key] = val;
    currentCallbacks.save();
    sfx('equip');
    renderWardrobeModal();
    const pv = document.getElementById('fsh-ward-preview');
    if (pv && pv._bump) pv._bump();
  }

  function pickItem(key, id) {
    if (!currentCallbacks) return;
    const listMap = { hair: HAIRS, hat: HATS, top: TOPS, bottom: BOTTOMS, rod: RODS };
    const list = listMap[key] || [];
    const it = list.find(x => x.id === id);
    if (!it) return;
    const fState = currentCallbacks.getState();
    ensureOutfit(fState);
    if (!isOwned(fState, it)) {
      if (!currentCallbacks.pay(it.price)) return;
      fState.owned.push(it.id);
      currentCallbacks.toast('🎉 Đã mua ' + it.name + '!');
      sfx('buy');
    } else {
      sfx('equip');
    }
    fState.outfit[key] = it.id;
    currentCallbacks.save();
    renderWardrobeModal();
    const pv = document.getElementById('fsh-ward-preview');
    if (pv && pv._bump) pv._bump();
  }

  // ---------- UI SỔ CÁ (CODEX) ----------
  function openCodex(cb) {
    currentCallbacks = cb || currentCallbacks;
    if (!currentCallbacks) return;
    const fState = currentCallbacks.getState();
    const col = fState.collection || {};
    const caughtCount = FISH_DATA.filter(f => col[f.id] && col[f.id].n > 0).length;
    const html = '<div class="p-sub" style="margin-bottom:8px;">Đã sưu tầm <b>' + caughtCount + '/' + FISH_DATA.length + '</b> loài · Tổng số cá câu được: <b>' + (fState.totalCaught || 0) + '</b></div>'
      + '<div class="fsh-codex-grid">' + FISH_DATA.map(f => {
        const rec = col[f.id];
        const unlocked = rec && rec.n > 0;
        return '<div class="fsh-cx-card' + (unlocked ? '' : ' locked') + '">'
          + '<canvas class="fsh-cx-cv" data-fish="' + f.id + '" data-sil="' + (unlocked ? '0' : '1') + '" width="96" height="58"></canvas>'
          + '<b>' + (unlocked ? f.name : '???') + '</b>'
          + '<span class="tier">' + f.tier + ' · ' + money(f.v) + '</span>'
          + (unlocked
            ? '<span class="meta">Đã bắt: ' + rec.n + ' · Kỷ lục: ' + rec.bestCm + 'cm</span>'
            : '<span class="meta">Chưa câu được</span>')
          + '</div>';
      }).join('') + '</div>';
    ensureModal('modal-fish-codex', '📖 Sổ cá bến sông', html);
    const m = document.getElementById('modal-fish-codex');
    m.classList.add('active');
    m.querySelectorAll('.fsh-cx-cv').forEach(cv => {
      paintFishCanvas(cv, cv.getAttribute('data-fish'), { time: 0.4, silhouette: cv.getAttribute('data-sil') === '1' });
    });
    sfx('click');
  }

  // ---------- ĐÁNH DẤU SCENE & BUILD MARKUP ----------
  const SCENE_CYCLE = ['auto', 'day', 'sunset', 'night'];
  const SCENE_LABEL = { auto: '🕒 Tự động', day: '☀️ Sáng', sunset: '🌅 Hoàng hôn', night: '🌙 Đêm' };

  function buildStageHtml(fState) {
    ensureOutfit(fState);
    const sc = fState.scene || 'auto';
    return '<div class="fsh-stage-shell">'
      + '<div class="fsh-canvas-wrap">'
      + '<canvas id="fish-canvas" class="fsh-canvas"></canvas>'
      + '<div class="fsh-top-bar">'
      + '<button class="fsh-pill" onclick="FishGame.openWardrobe()">👕 Trang phục</button>'
      + '<button class="fsh-pill" onclick="FishGame.openCodex()">📖 Sổ cá</button>'
      + '<button class="fsh-pill" onclick="FishGame.cycleScene()">' + (SCENE_LABEL[sc] || '🕒 Tự động') + '</button>'
      + '</div>'
      + '<div id="fsh-bite-pill" class="fsh-bite-pill" style="display:none;">❗ CÁ CẮN CÂU!</div>'
      + '<div id="fsh-charge-hud" class="fsh-charge-hud" style="display:none;">'
      + '<span class="fsh-chg-lab">LỰC NÉM</span>'
      + '<div class="fsh-chg-bar"><div class="fsh-chg-fill"></div></div>'
      + '<b class="fsh-chg-val">60%</b>'
      + '</div>'
      + '<div id="fsh-fight-hud" class="fsh-fight-hud" style="display:none;">'
      + '<div class="fsh-track" id="fsh-track">'
      + '<div class="fsh-zone" id="fsh-zone"></div>'
      + '<div class="fsh-fish-dot" id="fsh-fish-dot">🐟</div>'
      + '</div>'
      + '<div class="fsh-prog-wrap"><div class="fsh-prog-fill" id="fsh-prog-fill"></div></div>'
      + '</div>'
      + '</div>'
      + '<div class="fsh-controls">'
      + '<button id="fsh-action-btn" class="fsh-act-btn cast" type="button"><span>🎣</span><b>Thả cần</b></button>'
      + '<div id="fsh-hint" class="fsh-hint">Chạm nhanh hoặc giữ nút để canh lực ném xa hơn.</div>'
      + '</div>'
      + '</div>';
  }

  window.FishGame = {
    FISH_DATA,
    buildStageHtml,
    ensureOutfit,
    paintFishCanvas,
    mount: (container, cb) => {
      if (active) { active.destroy(); active = null; }
      currentCallbacks = cb;
      active = createEngine(container, cb);
      // Vẽ lại thumbnail cá trong result card nếu có
      container.querySelectorAll('.fsh-result-cv').forEach(cv => {
        paintFishCanvas(cv, cv.getAttribute('data-fish'), { time: 0.5, glow: true });
      });
    },
    unmount: () => {
      if (active) { active.destroy(); active = null; }
      stopWardrobePreview();
    },
    openWardrobe: () => openWardrobe(currentCallbacks),
    openCodex: () => openCodex(currentCallbacks),
    closeModal,
    setWTab: (t) => { wardrobeTab = t; renderWardrobeModal(); },
    pick,
    pickItem,
    cycleScene: () => {
      if (!currentCallbacks) return;
      const fState = currentCallbacks.getState();
      const idx = SCENE_CYCLE.indexOf(fState.scene || 'auto');
      fState.scene = SCENE_CYCLE[(idx + 1) % SCENE_CYCLE.length];
      currentCallbacks.save();
      sfx('click');
      const btn = document.querySelectorAll('.fsh-top-bar .fsh-pill')[2];
      if (btn) btn.textContent = SCENE_LABEL[fState.scene];
    }
  };
})();
