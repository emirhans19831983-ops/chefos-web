/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import iskenderImg from '../../assets/images/qr_iskender_kebap_1798292473536.jpg';
import adanaImg from '../../assets/images/qr_adana_kebap_1798292473948.jpg';
import antrikotImg from '../../assets/images/qr_dana_antrikot_1798292474102.jpg';
import pideImg from '../../assets/images/qr_kavurmali_pide_1798292473947.jpg';
import kunefeImg from '../../assets/images/qr_hatay_kunefe_1798292475235.jpg';
import humusImg from '../../assets/images/qr_sicak_humus_1798292476837.jpg';

const MENU_IMAGE_MAP: Record<string, string> = {
  'mn-iskender': iskenderImg,
  'mn-beyti': iskenderImg,
  'mn-adana': adanaImg,
  'mn-karisik': adanaImg,
  'mn-kasarli-kofte': adanaImg,
  'mn-antrikot': antrikotImg,
  'mn-burger': antrikotImg,
  'mn-pide': pideImg,
  'mn-kunefe': kunefeImg,
  'mn-sutlac': kunefeImg,
  'mn-humus': humusImg,
  'mn-corba': humusImg,
  'mn-iclikofte': humusImg,
  'mn-patates': pideImg,
};

export function getMenuItemImage(menuItemId: string): string | undefined {
  return MENU_IMAGE_MAP[menuItemId];
}
