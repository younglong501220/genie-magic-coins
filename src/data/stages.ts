import { StageConfig, TargetItem } from '../types/game';

export const STAGES: StageConfig[] = [
  {
    id: 1,
    name: '01. 經典奇蹟寶庫',
    subtitle: 'Classic Cave of Wonders',
    description: '原汁原味的 5×7 阿拉伯黃金寶庫陣列，由魔法飛毯交錯守護閃耀金幣。',
    maxEnergy: 5,
    buildTargets: (vWidth: number) => {
      const targets: TargetItem[] = [];
      const rows = 5;
      const cols = 7;
      const startX = 45;
      const startY = 85;
      const spacingX = (vWidth - 90) / (cols - 1);
      const spacingY = 44;
      let idCounter = 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacingX;
          const y = startY + r * spacingY;
          const isCarpet = r % 2 === 1 && (c === 1 || c === 3 || c === 5);

          if (isCarpet) {
            targets.push({
              id: idCounter++,
              type: 'carpet',
              x,
              y,
              baseX: x,
              width: 44,
              height: 22,
              hp: 2,
              maxHp: 2,
              rotation: 0,
              rotSpeed: 0,
              animPhase: Math.random() * Math.PI * 2,
            });
          } else {
            targets.push({
              id: idCounter++,
              type: 'coin',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: Math.random() * Math.PI,
              rotSpeed: 0.02 + Math.random() * 0.02,
              animPhase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      return targets;
    },
  },
  {
    id: 2,
    name: '02. 飛毯迷陣拱門',
    subtitle: 'Flying Carpet Archway',
    description: '雙層飛毯構築的皇室拱門，中央鑲嵌高價值沙漠紅寶石與魔力補充水晶。',
    maxEnergy: 5,
    buildTargets: (vWidth: number) => {
      const targets: TargetItem[] = [];
      const rows = 6;
      const cols = 7;
      const startX = 45;
      const startY = 78;
      const spacingX = (vWidth - 90) / (cols - 1);
      const spacingY = 42;
      let idCounter = 100;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacingX;
          const y = startY + r * spacingY;

          // Center bonus orb on row 2, col 3
          if (r === 2 && c === 3) {
            targets.push({
              id: idCounter++,
              type: 'orb_bonus',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: 0,
              rotSpeed: 0.03,
              animPhase: Math.random() * Math.PI * 2,
            });
            continue;
          }

          // Rubies in inner diamond
          if ((r === 1 && (c === 2 || c === 4)) || (r === 3 && (c === 2 || c === 4)) || (r === 0 && c === 3)) {
            targets.push({
              id: idCounter++,
              type: 'ruby',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: Math.random() * Math.PI,
              rotSpeed: 0.025,
              animPhase: Math.random() * Math.PI * 2,
            });
            continue;
          }

          // Carpets forming protective arch
          const isCarpet =
            (r === 4 && (c === 1 || c === 3 || c === 5)) ||
            (r === 2 && (c === 0 || c === 6));

          if (isCarpet) {
            targets.push({
              id: idCounter++,
              type: 'carpet',
              x,
              y,
              baseX: x,
              width: 44,
              height: 22,
              hp: 2,
              maxHp: 2,
              rotation: 0,
              rotSpeed: 0,
              animPhase: Math.random() * Math.PI * 2,
            });
          } else {
            targets.push({
              id: idCounter++,
              type: 'coin',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: Math.random() * Math.PI,
              rotSpeed: 0.02 + Math.random() * 0.02,
              animPhase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      return targets;
    },
  },
  {
    id: 3,
    name: '03. 蘇丹皇宮星陣',
    subtitle: "Sultan's Star Chamber",
    description: '巡弋飛毯在星夜中左右橫移，考驗預判反彈角度與精準切入時機。',
    maxEnergy: 6,
    buildTargets: (vWidth: number) => {
      const targets: TargetItem[] = [];
      const rows = 6;
      const cols = 7;
      const startX = 45;
      const startY = 76;
      const spacingX = (vWidth - 90) / (cols - 1);
      const spacingY = 42;
      let idCounter = 300;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = startX + c * spacingX;
          const y = startY + r * spacingY;

          if ((r === 0 || r === 5) && (c === 0 || c === 6)) continue;

          if (r === 2 && (c === 1 || c === 5)) {
            targets.push({
              id: idCounter++,
              type: 'orb_bonus',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: 0,
              rotSpeed: 0.03,
              animPhase: Math.random() * Math.PI * 2,
            });
            continue;
          }

          if (r === 5 && (c === 2 || c === 4)) {
            targets.push({
              id: idCounter++,
              type: 'carpet',
              x,
              y,
              baseX: x,
              width: 46,
              height: 22,
              hp: 2,
              maxHp: 2,
              rotation: 0,
              rotSpeed: 0,
              animPhase: c * 1.2,
              moveRange: 18,
              moveSpeed: 0.0022,
            });
            continue;
          }

          if (r === 3 && (c === 1 || c === 3 || c === 5)) {
            targets.push({
              id: idCounter++,
              type: 'carpet',
              x,
              y,
              baseX: x,
              width: 44,
              height: 22,
              hp: 2,
              maxHp: 2,
              rotation: 0,
              rotSpeed: 0,
              animPhase: c * 0.8,
              moveRange: 14,
              moveSpeed: 0.0018,
            });
            continue;
          }

          if (r === 1 && c >= 2 && c <= 4) {
            targets.push({
              id: idCounter++,
              type: 'ruby',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: Math.random() * Math.PI,
              rotSpeed: 0.028,
              animPhase: Math.random() * Math.PI * 2,
            });
          } else {
            targets.push({
              id: idCounter++,
              type: 'coin',
              x,
              y,
              baseX: x,
              radius: 15,
              hp: 1,
              maxHp: 1,
              rotation: Math.random() * Math.PI,
              rotSpeed: 0.02 + Math.random() * 0.02,
              animPhase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      return targets;
    },
  },
];
