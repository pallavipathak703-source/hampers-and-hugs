export const formatPrice = (amount, options = {}) => {
  const { isPlaceholder = false } = options;
  if (amount === undefined || amount === null || isNaN(amount) || Number(amount) === 0) {
    return isPlaceholder ? 'Price TBA' : '₹0';
  }
  return '₹' + Number(amount).toLocaleString('en-IN');
};

export const calculateDiscountPercent = (price, originalPrice) => {
  if (!originalPrice || !price || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
};
