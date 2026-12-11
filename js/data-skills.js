// ============ 15 SKILLS ============
// Each skill: id, name, icon(emoji), baseCooldown(s), energyCost, maxLevel, effect(level) => applied in engine.js,
// description, sfx key, upgrade cost formula.

const SKILL_TYPES = [
  { id:'sk_01', name:'Laser Siêu Cấp', icon:'⚡', baseCooldown:8, energyCost:30, maxLevel:10,
    desc:'Bắn 1 tia laser xuyên giáp theo trục dọc, sát thương lớn.',
    effect(lv){ return { kind:'beam', damage:40+lv*12, width:26+lv*1.5, duration:0.9 }; } },
  { id:'sk_02', name:'Tên Lửa Truy Đuổi', icon:'🚀', baseCooldown:6, energyCost:25, maxLevel:10,
    desc:'Phóng 3 tên lửa tự động truy đuổi kẻ địch gần nhất.',
    effect(lv){ return { kind:'homing', count:3+Math.floor(lv/4), damage:25+lv*6, speed:300 }; } },
  { id:'sk_03', name:'Bom Hạt Nhân', icon:'☢', baseCooldown:20, energyCost:60, maxLevel:8,
    desc:'Nổ diện rộng toàn màn hình, sát thương cực lớn, hồi chiêu dài.',
    effect(lv){ return { kind:'nuke', damage:120+lv*25, radius:9999 }; } },
  { id:'sk_04', name:'Lá Chắn Năng Lượng', icon:'🛡', baseCooldown:14, energyCost:35, maxLevel:10,
    desc:'Tạo khiên chịu được N đòn đánh trong 5 giây.',
    effect(lv){ return { kind:'shield', hits:3+Math.floor(lv/2), duration:5 }; } },
  { id:'sk_05', name:'Tia Sét Thiên Hà', icon:'🌩', baseCooldown:10, energyCost:30, maxLevel:10,
    desc:'Sét lan giữa tối đa 5 kẻ địch gần nhau.',
    effect(lv){ return { kind:'chainlightning', damage:22+lv*5, jumps:5+Math.floor(lv/3) }; } },
  { id:'sk_06', name:'Mưa Thiên Thạch', icon:'☄', baseCooldown:16, energyCost:45, maxLevel:8,
    desc:'Triệu hồi 8 thiên thạch rơi ngẫu nhiên gây sát thương diện rộng.',
    effect(lv){ return { kind:'meteor', count:8+lv, damage:35+lv*8 }; } },
  { id:'sk_07', name:'Đại Bác Plasma', icon:'🔵', baseCooldown:9, energyCost:28, maxLevel:10,
    desc:'Bắn 1 quả cầu plasma lớn xuyên thấu nhiều kẻ địch.',
    effect(lv){ return { kind:'plasmaball', damage:50+lv*10, pierce:99, radius:28+lv }; } },
  { id:'sk_08', name:'Pháo Laser Đa Hướng', icon:'✴', baseCooldown:11, energyCost:32, maxLevel:10,
    desc:'Bắn 8 tia laser tỏa tròn quanh tàu.',
    effect(lv){ return { kind:'radialburst', count:8, damage:18+lv*4 }; } },
  { id:'sk_09', name:'Tăng Tốc', icon:'💨', baseCooldown:12, energyCost:20, maxLevel:10,
    desc:'Tăng 60% tốc độ di chuyển và tốc độ bắn trong 6 giây.',
    effect(lv){ return { kind:'haste', moveMult:1.6, fireMult:1+0.5+lv*0.02, duration:6 }; } },
  { id:'sk_10', name:'Hồi Phục HP', icon:'💗', baseCooldown:18, energyCost:25, maxLevel:10,
    desc:'Hồi ngay lập tức một phần máu tối đa.',
    effect(lv){ return { kind:'heal', percent:0.25+lv*0.025 }; } },
  { id:'sk_11', name:'Drone Hỗ Trợ', icon:'🤖', baseCooldown:15, energyCost:30, maxLevel:8,
    desc:'Triệu hồi drone bắn phụ trợ trong 10 giây.',
    effect(lv){ return { kind:'dronecall', duration:10, damage:10+lv*3, fireRate:3 }; } },
  { id:'sk_12', name:'Máy Bay Đồng Hành', icon:'✈', baseCooldown:20, energyCost:35, maxLevel:8,
    desc:'Gọi 2 máy bay đồng hành bắn song song trong 12 giây.',
    effect(lv){ return { kind:'wingmen', count:2, duration:12, damage:14+lv*3 }; } },
  { id:'sk_13', name:'Tia Laser Xuyên Giáp', icon:'📏', baseCooldown:13, energyCost:30, maxLevel:10,
    desc:'Tia laser ngang bỏ qua toàn bộ giáp kẻ địch.',
    effect(lv){ return { kind:'piercelaser', damage:35+lv*8, ignoreArmor:true }; } },
  { id:'sk_14', name:'Khiên Phản Công', icon:'🔰', baseCooldown:16, energyCost:30, maxLevel:8,
    desc:'Khiên phản lại 100% sát thương nhận vào trong 3 giây.',
    effect(lv){ return { kind:'counter', duration:3, reflectPercent:1.0+lv*0.05 }; } },
  { id:'sk_15', name:'Tuyệt Kỹ Hủy Diệt', icon:'💀', baseCooldown:30, energyCost:80, maxLevel:5,
    desc:'Kỹ năng tối thượng: sát thương khổng lồ lên toàn bộ kẻ địch trên màn hình.',
    effect(lv){ return { kind:'ultimate', damage:200+lv*60 }; } },
];

function getSkillDef(id){ return SKILL_TYPES.find(s=>s.id===id); }
function skillUpgradeCost(skillId, currentLevel){
  const base = { sk_03:400, sk_06:380, sk_11:320, sk_12:340, sk_14:360, sk_15:900 };
  const b = base[skillId] || 180;
  return Math.round(b * Math.pow(1.22, currentLevel));
}
