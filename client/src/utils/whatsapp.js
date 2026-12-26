/**
 * Helper to build direct WhatsApp links for general inquiries and order confirmations
 */

// Clean phone number (strip spaces, dashes, +, etc.)
export const cleanPhoneNumber = (phone) => {
  if (!phone) return '';
  return phone.toString().replace(/[^0-9]/g, '');
};

// Generate general inquiry WhatsApp link
export const getWhatsAppInquiryUrl = (phoneNumber = '', customMessage = '') => {
  const phone = cleanPhoneNumber(phoneNumber);
  const message = customMessage || "Hi Hampers & Hugs! 🌸 I would like to inquire about your bespoke gift hampers.";
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};

// Generate Order Placement WhatsApp link
export const getWhatsAppOrderUrl = (order, phoneNumber = '') => {
  const phone = cleanPhoneNumber(phoneNumber);

  let message = `*🌸 NEW ORDER REQUEST - HAMPERS & HUGS 🌸*\n\n`;
  message += `*Order Reference:* ${order.orderId || 'PENDING'}\n`;
  message += `*Status:* Awaiting Confirmation & Payment\n\n`;

  message += `*👤 Customer Details:*\n`;
  message += `• Name: ${order.customer?.name || 'Customer'}\n`;
  message += `• Phone: ${order.customer?.phone || 'N/A'}\n`;
  if (order.customer?.email) {
    message += `• Email: ${order.customer.email}\n`;
  }
  message += `\n*📍 Delivery Address:*\n`;
  message += `${order.shippingAddress?.street || ''}, ${order.shippingAddress?.city || ''}, ${order.shippingAddress?.state || ''} - ${order.shippingAddress?.pincode || ''}\n`;
  if (order.shippingAddress?.landmark) {
    message += `Landmark: ${order.shippingAddress.landmark}\n`;
  }

  if (order.isGift) {
    message += `\n*🎁 Gift Recipient:*\n`;
    message += `• Recipient Name: ${order.giftRecipient?.name || 'N/A'}\n`;
    if (order.giftRecipient?.phone) {
      message += `• Recipient Phone: ${order.giftRecipient.phone}\n`;
    }
    if (order.giftRecipient?.giftMessage) {
      message += `• Personal Card Note: "${order.giftRecipient.giftMessage}"\n`;
    }
  }

  message += `\n*🛍️ Order Items:*\n`;
  if (order.items && order.items.length > 0) {
    order.items.forEach((item, index) => {
      if (item.itemType === 'custom_hamper') {
        message += `${index + 1}. *Bespoke Custom Hamper* (Qty: ${item.quantity || 1}) - ₹${item.price}\n`;
        message += `   • Occasion: ${item.customHamperDetails?.occasion || 'Special'}\n`;
        message += `   • Recipient: ${item.customHamperDetails?.recipient || 'Loved One'}\n`;
        message += `   • Box: ${item.customHamperDetails?.giftBox?.name || 'Signature Box'}\n`;
        message += `   • Ribbon: ${item.customHamperDetails?.ribbon?.name || 'Satin Ribbon'}\n`;
        if (item.customHamperDetails?.greetingCard?.cardMessage) {
          message += `   • Card Message: "${item.customHamperDetails.greetingCard.cardMessage}"\n`;
        }
        message += `   • Items Inside:\n`;
        item.customHamperDetails?.selectedItems?.forEach((subItem) => {
          message += `     - ${subItem.name} (x${subItem.quantity || 1}) - ₹${subItem.price * (subItem.quantity || 1)}\n`;
        });
      } else {
        message += `${index + 1}. *${item.name}* (Qty: ${item.quantity}) - ₹${item.price * item.quantity}\n`;
      }
    });
  }

  message += `\n*💰 Payment Summary:*\n`;
  message += `• Items Subtotal: ₹${order.subtotal || 0}\n`;
  if (order.packagingFee > 0) {
    message += `• Packaging & Card: ₹${order.packagingFee}\n`;
  }
  message += `• Shipping: ${order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}\n`;
  message += `• *Grand Total: ₹${order.grandTotal || 0}*\n`;
  message += `• Payment Preference: ${order.paymentMethod?.toUpperCase() || 'WHATSAPP'}\n\n`;

  if (order.customerNotes) {
    message += `*📝 Customer Note:* ${order.customerNotes}\n\n`;
  }

  message += `_Please review and confirm order availability and payment details. Thank you!_`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};
