import ugCleanerImg from '../assets/images/ug_cleaner.jpg';
import ugCookImg from '../assets/images/ug_cook.jpg';
import ugElectricianImg from '../assets/images/ug_electrician.jpg';
import ugGardenerImg from '../assets/images/ug_gardener.jpg';
import ugHandymanImg from '../assets/images/ug_handyman.jpg';
import ugLabourerImg from '../assets/images/ug_labourer.jpg';
import ugMaidImg from '../assets/images/ug_maid.jpg';
import ugNannyImg from '../assets/images/ug_nanny.jpg';
import ugPainterImg from '../assets/images/ug_painter.jpg';
import ugPlumberImg from '../assets/images/ug_plumber.jpg';
import ugTutorImg from '../assets/images/ug_tutor.jpg';
import type { TradeCategory } from '../types';

export const TRADE_IMAGE_MAP: Record<TradeCategory, string> = {
  electrician: ugElectricianImg,
  plumber: ugPlumberImg,
  painter: ugPainterImg,
  cook: ugCookImg,
  cleaner: ugCleanerImg,
  maid: ugMaidImg,
  nanny: ugNannyImg,
  gardener: ugGardenerImg,
  labourer: ugLabourerImg,
  handyman: ugHandymanImg,
  tutor: ugTutorImg,
};

export function getTradeImage(category: TradeCategory): string {
  return TRADE_IMAGE_MAP[category] || ugHandymanImg;
}
