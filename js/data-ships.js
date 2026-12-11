// ============ 20 SHIPS (Hangar) across 5 rarity tiers ============
// Each ship has genuinely different stats and one unique passive special ability (id -> applied in engine.js).
// priceGold/priceDiamond: null means not purchasable with that currency.
// unlockBy: 'start' (owned from beginning), 'gold', 'diamond', or an achievement id string.

const RARITY_INFO = {
  common:  { label:'Thường',    color:'#9aa5c0', mult:1.00 },
  rare:    { label:'Hiếm',      color:'#4dd8ff', mult:1.18 },
  epic:    { label:'Sử Thi',    color:'#c06bff', mult:1.38 },
  legend:  { label:'Huyền Thoại',color:'#ffb84d', mult:1.62 },
  myth:    { label:'Thần Thoại', color:'#ff5a7a', mult:1.95 },
};

const SHIP_TYPES = [
  // ---- COMMON (5) ----
  { id:'sh_01', name:'Tàu Tiên Phong',      rarity:'common', hp:100, dmg:10, speed:260, fireRate:4.0, armor:0, energyMax:100,
    special:'none', specialDesc:'Không có khả năng đặc biệt - tàu khởi đầu cân bằng.',
    palette:{hull:'#5d7bb0', accent:'#aeccff', engine:'#4dd8ff'}, priceGold:0, priceDiamond:null, unlockBy:'start' },
  { id:'sh_02', name:'Tàu Tuần Tra',        rarity:'common', hp:120, dmg:8,  speed:230, fireRate:4.6, armor:0.02, energyMax:100,
    special:'none', specialDesc:'Giáp nhẹ, bền hơn nhưng sát thương thấp hơn.',
    palette:{hull:'#5d9c6b', accent:'#bfffcf', engine:'#52ff9d'}, priceGold:400, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_03', name:'Tàu Tốc Hành',        rarity:'common', hp:85,  dmg:9,  speed:330, fireRate:3.6, armor:0, energyMax:110,
    special:'none', specialDesc:'Di chuyển cực nhanh, né đạn dễ dàng hơn.',
    palette:{hull:'#c9a04a', accent:'#ffe8bd', engine:'#ffcf4d'}, priceGold:550, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_04', name:'Tàu Pháo Đài',        rarity:'common', hp:150, dmg:11, speed:190, fireRate:4.8, armor:0.05, energyMax:90,
    special:'none', specialDesc:'Máu dày, phù hợp phòng thủ, tốc độ chậm.',
    palette:{hull:'#8a7a6b', accent:'#e6d6c2', engine:'#ff9d4d'}, priceGold:650, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_05', name:'Tàu Dân Quân',        rarity:'common', hp:110, dmg:12, speed:245, fireRate:4.2, armor:0, energyMax:100,
    special:'none', specialDesc:'Chỉ số toàn diện, dễ sử dụng.',
    palette:{hull:'#6b6bb0', accent:'#cfcfff', engine:'#b980ff'}, priceGold:700, priceDiamond:null, unlockBy:'gold' },

  // ---- RARE (5) ----
  { id:'sh_06', name:'Tàu Thiên Lam',       rarity:'rare', hp:150, dmg:16, speed:255, fireRate:5.2, armor:0.05, energyMax:120,
    special:'rapid_regen', specialDesc:'Hồi 1% HP tối đa mỗi 3 giây ngoài combat.',
    palette:{hull:'#2f8fd6', accent:'#bfe6ff', engine:'#4dd8ff'}, priceGold:1800, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_07', name:'Tàu Bão Cát',         rarity:'rare', hp:140, dmg:15, speed:290, fireRate:5.0, armor:0.04, energyMax:120,
    special:'dash_evade', specialDesc:'Tốc độ né đạn +20% nhờ phản lực phụ.',
    palette:{hull:'#c98a4a', accent:'#ffe0bd', engine:'#ffcf4d'}, priceGold:1800, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_08', name:'Tàu Lôi Điện',        rarity:'rare', hp:135, dmg:17, speed:250, fireRate:5.6, armor:0.03, energyMax:130,
    special:'chain_spark', specialDesc:'10% cơ hội đạn lan sang kẻ địch gần đó.',
    palette:{hull:'#4a7ac9', accent:'#cfe8ff', engine:'#7dffea'}, priceGold:2000, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_09', name:'Tàu Giáp Ngọc',       rarity:'rare', hp:190, dmg:14, speed:210, fireRate:4.6, armor:0.08, energyMax:110,
    special:'thorn_armor', specialDesc:'Phản 5% sát thương va chạm về kẻ địch.',
    palette:{hull:'#2fa678', accent:'#bdfff0', engine:'#52ff9d'}, priceGold:2000, priceDiamond:null, unlockBy:'gold' },
  { id:'sh_10', name:'Tàu Hồng Vân',        rarity:'rare', hp:150, dmg:18, speed:260, fireRate:5.4, armor:0.04, energyMax:120,
    special:'crit_chance', specialDesc:'8% cơ hội chí mạng gây x2 sát thương.',
    palette:{hull:'#c94a8e', accent:'#ffcfe8', engine:'#ff5ad1'}, priceGold:2200, priceDiamond:null, unlockBy:'gold' },

  // ---- EPIC (5) ----
  { id:'sh_11', name:'Tàu Chiến Bóng Đêm',  rarity:'epic', hp:210, dmg:24, speed:270, fireRate:6.0, armor:0.08, energyMax:140,
    special:'stealth_pulse', specialDesc:'Mỗi 12 giây tàng hình 1.5s, né mọi đòn đánh.',
    palette:{hull:'#2a2a4a', accent:'#8a6bff', engine:'#c06bff'}, priceGold:5000, priceDiamond:150, unlockBy:'gold' },
  { id:'sh_12', name:'Tàu Thiên Hà',        rarity:'epic', hp:220, dmg:22, speed:250, fireRate:5.8, armor:0.09, energyMax:150,
    special:'energy_surge', specialDesc:'Hồi năng lượng kỹ năng nhanh hơn 25%.',
    palette:{hull:'#2a3f8f', accent:'#6b9dff', engine:'#4dd8ff'}, priceGold:5200, priceDiamond:160, unlockBy:'gold' },
  { id:'sh_13', name:'Tàu Plasma',          rarity:'epic', hp:200, dmg:26, speed:255, fireRate:6.2, armor:0.07, energyMax:140,
    special:'plasma_burn', specialDesc:'Đạn gây thêm sát thương cháy theo thời gian.',
    palette:{hull:'#8f2a6b', accent:'#ff6bd8', engine:'#ff5ad1'}, priceGold:5400, priceDiamond:170, unlockBy:'gold' },
  { id:'sh_14', name:'Tàu Hủy Diệt',        rarity:'epic', hp:260, dmg:28, speed:220, fireRate:5.6, armor:0.1, energyMax:130,
    special:'heavy_impact', specialDesc:'Sát thương +15% lên mục tiêu máu đầy.',
    palette:{hull:'#6b2a2a', accent:'#ff8a6b', engine:'#ff9d4d'}, priceGold:5600, priceDiamond:175, unlockBy:'gold' },
  { id:'sh_15', name:'Tàu Cuồng Phong',     rarity:'epic', hp:215, dmg:23, speed:310, fireRate:6.4, armor:0.06, energyMax:140,
    special:'momentum', specialDesc:'Tốc độ bắn +1% mỗi giây di chuyển liên tục (tối đa +20%).',
    palette:{hull:'#2a8f6b', accent:'#6bffcf', engine:'#52ff9d'}, priceGold:5800, priceDiamond:180, unlockBy:'gold' },

  // ---- LEGENDARY (3) ----
  { id:'sh_16', name:'Tàu Phượng Hoàng',    rarity:'legend', hp:300, dmg:32, speed:260, fireRate:6.8, armor:0.12, energyMax:160,
    special:'phoenix_rebirth', specialDesc:'Một lần mỗi trận: hồi sinh với 30% HP khi bị hạ gục.',
    palette:{hull:'#d6412a', accent:'#ffb84d', engine:'#ff6b2a'}, priceGold:12000, priceDiamond:400, unlockBy:'gold' },
  { id:'sh_17', name:'Tàu Thần Long',       rarity:'legend', hp:320, dmg:30, speed:235, fireRate:6.2, armor:0.14, energyMax:170,
    special:'dragon_breath', specialDesc:'Mỗi 8 giây tự động phun luồng lửa diện rộng.',
    palette:{hull:'#2a6b4a', accent:'#4dff9d', engine:'#52ff9d'}, priceGold:13000, priceDiamond:420, unlockBy:'gold' },
  { id:'sh_18', name:'Tàu Bão Tố',          rarity:'legend', hp:290, dmg:34, speed:280, fireRate:7.0, armor:0.1, energyMax:160,
    special:'storm_call', specialDesc:'10% cơ hội gọi sét đánh trúng 1 kẻ địch ngẫu nhiên mỗi giây.',
    palette:{hull:'#2a4a8f', accent:'#8ad6ff', engine:'#4dd8ff'}, priceGold:13500, priceDiamond:430, unlockBy:'gold' },

  // ---- MYTHIC (2) ----
  { id:'sh_19', name:'Tàu Tối Thượng',      rarity:'myth', hp:380, dmg:40, speed:270, fireRate:7.6, armor:0.16, energyMax:190,
    special:'omega_core', specialDesc:'Tất cả kỹ năng giảm 20% thời gian hồi chiêu.',
    palette:{hull:'#1a1a3a', accent:'#ff5a7a', engine:'#ff5ad1'}, priceGold:30000, priceDiamond:900, unlockBy:'diamond' },
  { id:'sh_20', name:'Tàu Vĩnh Hằng',       rarity:'myth', hp:400, dmg:42, speed:265, fireRate:7.8, armor:0.18, energyMax:200,
    special:'eternal_guard', specialDesc:'Giảm 10% toàn bộ sát thương phải chịu.',
    palette:{hull:'#3a1a3a', accent:'#ffd24d', engine:'#ffcf4d'}, priceGold:35000, priceDiamond:1100, unlockBy:'ach_wave100' },
];

function getShipDef(id){ return SHIP_TYPES.find(s=>s.id===id); }
