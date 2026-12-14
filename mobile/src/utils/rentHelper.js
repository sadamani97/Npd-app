/**
 * Shared rent & late-fee calculation matching frontend/src/pages/UserDashboard.jsx
 * and frontend/src/pages/UserPaymentHistory.jsx.
 */
export function getSharingRentAmount(roomType, acStatus, isPremium, userRent) {
  if (userRent && Number(userRent) > 0) return Number(userRent);
  const typeStr = String(roomType || '').toUpperCase();
  const ac = String(acStatus || '').toUpperCase() === 'AC';
  const prem = Boolean(isPremium);

  if (typeStr.includes('1') || typeStr.includes('SINGLE')) {
    if (prem) return 19999;
    if (ac) return 10500;
    return 9500;
  }
  if (typeStr.includes('2') || typeStr.includes('DOUBLE')) {
    if (prem) return 14999;
    if (ac) return 7750;
    return 7000;
  }
  if (typeStr.includes('3') || typeStr.includes('TRIPLE')) {
    if (prem) return 9999;
    if (ac) return 7500;
    return 6750;
  }
  if (typeStr.includes('4') || typeStr.includes('FOUR')) {
    if (ac) return 7250;
    return 6500;
  }
  if (typeStr.includes('5') || typeStr.includes('FIVE')) return 6250;
  if (typeStr.includes('6') || typeStr.includes('SIX')) return 6000;

  return 6000;
}

export function calculateDues(profile) {
  const today = new Date();
  const currentDay = today.getDate();
  const isAfter10th = currentDay > 10;
  const penaltyDays = isAfter10th ? currentDay - 10 : 0;
  const lateFeePenalty = penaltyDays * 100;

  const baseRent = getSharingRentAmount(
    profile?.room_type || profile?.sharing_type,
    profile?.ac_status,
    profile?.is_premium,
    profile?.rent_amount || profile?.rent
  );
  const electricityCharges = Number(profile?.electricity_charges || 0);
  const totalPayable = baseRent + electricityCharges + lateFeePenalty;

  return {
    today,
    isAfter10th,
    penaltyDays,
    lateFeePenalty,
    baseRent,
    electricityCharges,
    totalPayable,
  };
}
