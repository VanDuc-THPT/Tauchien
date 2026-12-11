// ============ UPGRADE TREE (9 branches, 20 levels each, per-ship) ============
const UPGRADE_BRANCHES = [
  { id:'atk',    name:'Sức Mạnh Tấn Công',   icon:'⚔',  statLabel:'Sát thương',      perLevel:0.04,  baseCost:120, costGrowth:1.16, maxLevel:20 },
  { id:'firerate',name:'Tốc Độ Bắn',         icon:'🔫',  statLabel:'Tốc độ bắn',      perLevel:0.03,  baseCost:130, costGrowth:1.16, maxLevel:20 },
  { id:'hp',     name:'Máu Tối Đa',          icon:'❤',  statLabel:'HP tối đa',       perLevel:0.05,  baseCost:110, costGrowth:1.15, maxLevel:20 },
  { id:'armor',  name:'Giáp',                icon:'🛡',  statLabel:'Giảm sát thương', perLevel:0.008, baseCost:150, costGrowth:1.18, maxLevel:20 },
  { id:'moveSpd',name:'Tốc Độ Di Chuyển',    icon:'💨',  statLabel:'Tốc độ',          perLevel:0.025, baseCost:100, costGrowth:1.14, maxLevel:20 },
  { id:'energy', name:'Năng Lượng Kỹ Năng',  icon:'🔋',  statLabel:'Năng lượng tối đa',perLevel:0.04, baseCost:140, costGrowth:1.16, maxLevel:20 },
  { id:'laser',  name:'Sức Mạnh Laser',      icon:'🔆',  statLabel:'Sát thương kỹ năng',perLevel:0.035,baseCost:160, costGrowth:1.17, maxLevel:20 },
  { id:'item',   name:'Hiệu Quả Vật Phẩm',   icon:'📦',  statLabel:'Hiệu quả vật phẩm',perLevel:0.03, baseCost:120, costGrowth:1.15, maxLevel:20 },
  { id:'bounty', name:'Tăng Tiền Thưởng',    icon:'💰',  statLabel:'Vàng rơi ra',     perLevel:0.03,  baseCost:130, costGrowth:1.15, maxLevel:20 },
];

function getUpgradeBranch(id){ return UPGRADE_BRANCHES.find(b=>b.id===id); }

function upgradeCostAt(branch, currentLevel){
  if (currentLevel >= branch.maxLevel) return null;
  return Math.round(branch.baseCost * Math.pow(branch.costGrowth, currentLevel));
}

function getShipUpgradeLevel(save, shipId, branchId){
  return (save.shipUpgrades[shipId] && save.shipUpgrades[shipId][branchId]) || 0;
}

function getShipUpgradeMultiplier(save, shipId, branchId){
  const branch = getUpgradeBranch(branchId);
  const lv = getShipUpgradeLevel(save, shipId, branchId);
  return 1 + branch.perLevel * lv;
}
