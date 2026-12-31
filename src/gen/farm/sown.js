import {strawYear} from '../../render/grass-year.js';

/** Is it sown anew each year, to stand in July? Of fields nobody names, those where even grass that nobody waters is green in July, as the
 *  satellites have it: there no land lies fallow for its water, and what is ploughed in the picture has been sown since. */
export const sownYearly=(crop,region)=>/^(soybean|cotton|vegetable|sorghum|corn|rice|sugarcane)$/.test(crop) || crop==='farmland' && !region?.arid && region?.lat!=null && (strawYear(region.lat,region.lon)?.[6] ?? 1)<.15;
