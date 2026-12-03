/**
 * Motor katsayıları ve eşikleri. Buradaki değerler doğrulanmamış başlangıç değerleridir;
 * yayımlanmış menzil testleri ve gerçek yol kayıtlarıyla karşılaştırılıp güncellenecek.
 */
export const AERO_SHARE = 0.55;
export const REF_SPEED_KMH = 90;
export const COLD_BELOW_C = 20;
export const COLD_PER_C = 0.01;
export const HOT_ABOVE_C = 25;
export const HOT_PER_C = 0.008;
export const CLIMB_EFFICIENCY = 0.9;
export const REGEN_EFFICIENCY = 0.6;
export const RESERVE_UNVERIFIED = 20;
export const RESERVE_VERIFIED = 15;
export const MIN_FINAL_SOC = 10;
export const ROUTE_FLOOR_SOC = 5;
export const STOP_OVERHEAD_MIN = 5;
export const DETOUR_SPEED_KMH = 50;
export const SOC_STEP = 5;
