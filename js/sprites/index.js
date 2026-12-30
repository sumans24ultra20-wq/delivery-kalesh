import { drawBuilding } from './buildings.js';
import { drawTree, drawLamp, drawBillboard, drawStall, drawFinishGate } from './props.js';
export { drawTraffic } from './vehicles.js';
export { drawPickup, drawParcel } from './items.js';
export { drawRacer } from './racers.js';

export function drawScenerySprite(ctx, sp, theme, time, city) {
  switch (sp.type) {
    case 'building':
      drawBuilding(ctx, sp, theme, city);
      break;
    case 'tree':
      drawTree(ctx, sp, theme);
      break;
    case 'lamp':
      drawLamp(ctx, sp, theme, time);
      break;
    case 'billboard':
      drawBillboard(ctx, sp, theme, time);
      break;
    case 'stall':
      drawStall(ctx, sp, theme, time);
      break;
    case 'finishGate':
      drawFinishGate(ctx, sp, theme, time);
      break;
    default:
      break;
  }
}
