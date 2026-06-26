// 🎲 Thuật toán xúc xắc Bầu Cua Tôm Cá
// Symbols: 0=Bầu, 1=Cua, 2=Tôm, 3=Cá, 4=Gà, 5=Nai

export const SYMBOLS = ['🎃', '🦀', '🦐', '🐟', '🐓', '🦌'];
export const SYMBOL_NAMES = ['Bầu', 'Cua', 'Tôm', 'Cá', 'Gà', 'Nai'];

const randomDice = () => Math.floor(Math.random() * 6);

// Tạo xúc xắc có thể bị bịp
export const rollDiceWithRig = (players) => {
  // Phân loại người chơi
  const vips = players.filter(p => p.rigLevel === 1 && Object.keys(p.bets || {}).length > 0);
  const suckers = players.filter(p => p.rigLevel === 3 && Object.keys(p.bets || {}).length > 0);
  const normal = players.filter(p => p.rigLevel === 2 || !p.rigLevel);

  let dice = [randomDice(), randomDice(), randomDice()];

  // Xử lý VIP (mức 1 - luôn thắng)
  if (vips.length > 0) {
    // Chọn 1 VIP ngẫu nhiên nếu nhiều VIP cược chéo
    const luckyVip = vips[Math.floor(Math.random() * vips.length)];
    const vipBetSymbols = Object.keys(luckyVip.bets).map(Number);

    if (vipBetSymbols.length > 0) {
      // Đảm bảo ít nhất 1 xúc xắc trúng cửa VIP đã cược
      const targetSymbol = vipBetSymbols[Math.floor(Math.random() * vipBetSymbols.length)];
      const slotToFix = Math.floor(Math.random() * 3);
      dice[slotToFix] = targetSymbol;
    }
  }

  // Xử lý hút máu (mức 3 - thua 75%)
  if (suckers.length > 0 && Math.random() < 0.75) {
    // Lấy tất cả cửa mà suckers đã cược
    const allSuckerBets = new Set();
    suckers.forEach(p => Object.keys(p.bets).forEach(k => allSuckerBets.add(Number(k))));

    // Tạo kết quả không trúng bất kỳ cửa nào của suckers
    let attempts = 0;
    let newDice = [randomDice(), randomDice(), randomDice()];
    while (attempts < 20) {
      const hits = newDice.filter(d => allSuckerBets.has(d)).length;
      if (hits === 0) { dice = newDice; break; }
      newDice = [randomDice(), randomDice(), randomDice()];
      attempts++;
    }
    // Nếu không tìm được sau 20 lần → giữ nguyên (tránh sập logic)
  }

  return dice;
};

// Tính toán thắng/thua sau khi có kết quả xúc xắc
export const calculateResults = (players, dice) => {
  return players.map(player => {
    const bets = player.bets || {};
    let totalWin = 0;
    let totalBet = 0;

    Object.entries(bets).forEach(([symbol, amount]) => {
      totalBet += amount;
      const hits = dice.filter(d => d === Number(symbol)).length;
      if (hits > 0) {
        totalWin += amount * hits; // Thắng x1, x2, x3 tùy số xúc xắc trúng
      } else {
        totalWin -= amount; // Thua tiền cược
      }
    });

    return {
      ...player,
      netChange: totalWin,
      totalBet
    };
  });
};
