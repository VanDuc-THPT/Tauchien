// ============ SKINS, SHOP ITEMS, MISSIONS, ACHIEVEMENTS, GAME MODES ============

// ---- SKINS (change actual appearance - recolor + silhouette accent) ----
const SKIN_TYPES = [
  { id:'skin_default_01', name:'Mặc Định', priceGold:0, priceDiamond:0, unlockBy:'start', hull:null, accent:null, trail:null },
  { id:'skin_crimson', name:'Hồng Ngọc', priceGold:600, priceDiamond:0, unlockBy:'gold', hull:'#c9304a', accent:'#ff9db0', trail:'#ff5a7a' },
  { id:'skin_emerald', name:'Lục Bảo', priceGold:600, priceDiamond:0, unlockBy:'gold', hull:'#2a9c5c', accent:'#9dffc2', trail:'#52ff9d' },
  { id:'skin_azure', name:'Lam Ngọc', priceGold:600, priceDiamond:0, unlockBy:'gold', hull:'#2a6bc9', accent:'#9dd2ff', trail:'#4dd8ff' },
  { id:'skin_gold', name:'Hoàng Kim', priceGold:0, priceDiamond:250, unlockBy:'diamond', hull:'#c9971a', accent:'#ffe8a0', trail:'#ffcf4d' },
  { id:'skin_void', name:'Hư Không', priceGold:0, priceDiamond:300, unlockBy:'diamond', hull:'#1a1a2a', accent:'#8a4aff', trail:'#c06bff' },
  { id:'skin_ghost', name:'Bóng Ma', priceGold:0, priceDiamond:0, unlockBy:'ach_boss10', hull:'#c2c2d6', accent:'#ffffff', trail:'#d2d2ff' },
  { id:'skin_inferno', name:'Địa Ngục Hỏa', priceGold:0, priceDiamond:0, unlockBy:'ach_wave100', hull:'#5a1a1a', accent:'#ff6b2a', trail:'#ff9d4d' },
];
function getSkinDef(id){ return SKIN_TYPES.find(s=>s.id===id); }

// ---- SHOP: paint / bullet fx / engine fx / drones / boosters / bundles ----
const SHOP_PAINT = [
  { id:'paint_default', name:'Sơn Mặc Định', priceGold:0, unlockBy:'start' },
  { id:'paint_neon', name:'Sơn Neon', priceGold:450, unlockBy:'gold' },
  { id:'paint_camo', name:'Sơn Rằn Ri', priceGold:450, unlockBy:'gold' },
  { id:'paint_chrome', name:'Sơn Bạc Crom', priceGold:700, priceDiamond:0, unlockBy:'gold' },
];
const SHOP_BULLET_FX = [
  { id:'bfx_default', name:'Đạn Laser Thường', priceGold:0, unlockBy:'start', color:'#4dd8ff' },
  { id:'bfx_fire', name:'Đạn Lửa', priceGold:500, unlockBy:'gold', color:'#ff6b2a' },
  { id:'bfx_poison', name:'Đạn Độc', priceGold:500, unlockBy:'gold', color:'#52ff52' },
  { id:'bfx_void', name:'Đạn Hư Không', priceGold:0, priceDiamond:200, unlockBy:'diamond', color:'#8a4aff' },
];
const SHOP_ENGINE_FX = [
  { id:'efx_default', name:'Động Cơ Thường', priceGold:0, unlockBy:'start', color:'#4dd8ff' },
  { id:'efx_twin', name:'Động Cơ Song Song', priceGold:400, unlockBy:'gold', color:'#ffcf4d' },
  { id:'efx_rainbow', name:'Động Cơ Cầu Vồng', priceGold:0, priceDiamond:180, unlockBy:'diamond', color:'#ff5ad1' },
];
const SHOP_DRONES = [
  { id:'drone_gun', name:'Drone Súng Máy', priceGold:1200, priceDiamond:0, dmg:8, fireRate:3, unlockBy:'gold' },
  { id:'drone_shield', name:'Drone Khiên', priceGold:0, priceDiamond:220, shieldHits:2, unlockBy:'diamond' },
  { id:'drone_repair', name:'Drone Sửa Chữa', priceGold:1800, priceDiamond:0, healPerSec:0.5, unlockBy:'gold' },
];
const SHOP_BOOSTERS = [
  { id:'boost_gold2x', name:'Vàng x2 (1 trận)', priceGold:0, priceDiamond:40, kind:'gold2x', unlockBy:'diamond' },
  { id:'boost_revive', name:'Hồi Sinh Ngay (1 lần)', priceGold:0, priceDiamond:60, kind:'revive', unlockBy:'diamond' },
  { id:'boost_shieldstart', name:'Khiên Khởi Đầu', priceGold:300, priceDiamond:0, kind:'shieldstart', unlockBy:'gold' },
];
const SHOP_BUNDLES = [
  { id:'bundle_starter', name:'Gói Tân Binh', priceGold:0, priceDiamond:0, isIAPPlaceholder:true, contains:'500 Vàng + 20 Kim Cương', note:'Gói trả phí minh họa - không kết nối thanh toán thật trong bản offline này.' },
  { id:'bundle_warrior', name:'Gói Chiến Binh', priceGold:0, priceDiamond:0, isIAPPlaceholder:true, contains:'2500 Vàng + 120 Kim Cương', note:'Gói trả phí minh họa - không kết nối thanh toán thật trong bản offline này.' },
];

// ---- MISSIONS ----
const DAILY_MISSION_TEMPLATES = [
  { id:'d_kill50', desc:'Tiêu diệt 50 kẻ địch', target:50, metric:'kills', rewardGold:150, rewardDiamond:0 },
  { id:'d_wave3', desc:'Hoàn thành 3 wave', target:3, metric:'wavesCleared', rewardGold:120, rewardDiamond:0 },
  { id:'d_boss1', desc:'Tiêu diệt 1 boss', target:1, metric:'bossKills', rewardGold:250, rewardDiamond:2 },
  { id:'d_gold', desc:'Thu thập 300 vàng trong trận', target:300, metric:'goldCollected', rewardGold:100, rewardDiamond:0 },
  { id:'d_skill', desc:'Sử dụng kỹ năng 10 lần', target:10, metric:'skillUses', rewardGold:100, rewardDiamond:1 },
];
const LONG_MISSION_TEMPLATES = [
  { id:'l_wave100', desc:'Hoàn thành 100 wave (tích lũy)', target:100, metric:'wavesClearedTotal', rewardGold:3000, rewardDiamond:30 },
  { id:'l_own5ships', desc:'Sở hữu 5 tàu chiến', target:5, metric:'shipsOwned', rewardGold:1500, rewardDiamond:15 },
  { id:'l_upg10', desc:'Nâng cấp 1 nhánh của 1 tàu lên cấp 10', target:10, metric:'maxBranchLevel', rewardGold:1200, rewardDiamond:12 },
  { id:'l_boss10', desc:'Tiêu diệt 10 boss (tích lũy)', target:10, metric:'bossKillsTotal', rewardGold:2000, rewardDiamond:20 },
  { id:'l_score50000', desc:'Đạt 50,000 điểm trong 1 trận', target:50000, metric:'bestScore', rewardGold:2500, rewardDiamond:25 },
];

// ---- ACHIEVEMENTS ----
const ACHIEVEMENT_TYPES = [
  { id:'ach_firstblood', name:'Phát Súng Đầu Tiên', desc:'Tiêu diệt kẻ địch đầu tiên', metric:'totalKills', target:1, rewardGold:50 },
  { id:'ach_kill100', name:'Sát Thủ Không Gian', desc:'Tiêu diệt 100 kẻ địch', metric:'totalKills', target:100, rewardGold:200 },
  { id:'ach_kill1000', name:'Tàn Sát Thiên Hà', desc:'Tiêu diệt 1000 kẻ địch', metric:'totalKills', target:1000, rewardGold:1000, rewardDiamond:10 },
  { id:'ach_wave10', name:'Khởi Đầu Hành Trình', desc:'Đạt wave 10', metric:'highestWave', target:10, rewardGold:150 },
  { id:'ach_wave50', name:'Chinh Phục Nửa Chặng', desc:'Đạt wave 50', metric:'highestWave', target:50, rewardGold:800, rewardDiamond:8 },
  { id:'ach_wave100', name:'Bá Chủ Ngân Hà', desc:'Đạt wave 100', metric:'highestWave', target:100, rewardGold:5000, rewardDiamond:100, unlocksSkin:'skin_inferno', unlocksShip:'sh_20' },
  { id:'ach_boss1', name:'Thợ Săn Boss', desc:'Hạ gục 1 boss', metric:'totalBossKills', target:1, rewardGold:200 },
  { id:'ach_boss10', name:'Khắc Tinh Của Boss', desc:'Hạ gục 10 boss', metric:'totalBossKills', target:10, rewardGold:1000, rewardDiamond:12, unlocksSkin:'skin_ghost' },
  { id:'ach_boss15all', name:'Huyền Thoại Diệt Boss', desc:'Hạ gục đủ 15 loại boss khác nhau', metric:'uniqueBossKills', target:15, rewardGold:2500, rewardDiamond:30 },
  { id:'ach_score10000', name:'Điểm Số Ấn Tượng', desc:'Đạt 10,000 điểm trong 1 trận', metric:'highScore', target:10000, rewardGold:400 },
  { id:'ach_ships5', name:'Nhà Sưu Tập', desc:'Sở hữu 5 tàu chiến', metric:'shipsOwnedCount', target:5, rewardGold:500 },
  { id:'ach_ships20', name:'Hạm Đội Hoàn Chỉnh', desc:'Sở hữu toàn bộ 20 tàu chiến', metric:'shipsOwnedCount', target:20, rewardGold:3000, rewardDiamond:50 },
];
function getAchievementDef(id){ return ACHIEVEMENT_TYPES.find(a=>a.id===id); }

// ---- GAME MODES ----
const GAME_MODES = [
  { id:'campaign', name:'Chiến Dịch', desc:'Vượt qua lần lượt các wave từ 1 đến 100, đối đầu 15 boss huyền thoại.', icon:'🎯' },
  { id:'survival', name:'Sinh Tồn', desc:'Sống sót càng lâu càng tốt trước làn sóng địch tăng dần không giới hạn.', icon:'⏱' },
  { id:'bossrush', name:'Đấu Boss', desc:'Đối đầu trực tiếp liên tiếp với các boss, không có địch thường.', icon:'👹' },
  { id:'endless', name:'Vô Tận', desc:'Wave liên tục tăng độ khó vĩnh viễn, điểm số càng cao càng tốt.', icon:'♾' },
  { id:'challenge', name:'Thử Thách', desc:'Điều kiện đặc biệt mỗi lần chơi: máu giảm dần, giáp nặng hơn hoặc thiếu kỹ năng.', icon:'🎲' },
  { id:'defense', name:'Phòng Thủ Thiên Hà', desc:'Bảo vệ căn cứ trung tâm khỏi làn sóng tấn công, mất căn cứ là thua.', icon:'🏰' },
  { id:'hard', name:'Chế Độ Khó', desc:'Kẻ địch mạnh hơn 50%, phần thưởng x1.8.', icon:'🔥' },
  { id:'timeattack', name:'Thử Thách Thời Gian', desc:'Hoàn thành càng nhiều wave càng tốt trong 5 phút.', icon:'⏳' },
];
function getModeDef(id){ return GAME_MODES.find(m=>m.id===id); }
