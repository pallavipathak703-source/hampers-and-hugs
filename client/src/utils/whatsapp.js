/**
 * Helper to build direct WhatsApp links for general inquiries and order confirmations
 */

export const DEFAULT_WHATSAPP_NUMBER = '918591530378';
export const DEFAULT_WHATSAPP_DISPLAY = '+91 8591530378';

// Clean phone number (strip spaces, dashes, +, etc.) and normalize 10-digit Indian numbers
export const cleanPhoneNumber = (phone) => {
  if (!phone) return '';
  const digits = phone.toString().replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

// Resolve business WhatsApp number, always falling back to the store number
export const resolveWhatsAppNumber = (phoneNumber = '') => {
  return cleanPhoneNumber(phoneNumber) || DEFAULT_WHATSAPP_NUMBER;
};

// Derive readable order type from order items
export const getOrderTypeLabel = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return 'Order';
  const hasCustom = items.some((item) => item.itemType === 'custom_hamper');
  const hasReadyMade = items.some((item) => item.itemType !== 'custom_hamper');
  if (hasCustom && hasReadyMade) return 'Mixed (Ready-Made + Customised Hamper)';
  if (hasCustom) return 'Customised Hamper';
  return 'Ready-Made Hamper';
};

// Generate general inquiry WhatsApp link
export const getWhatsAppInquiryUrl = (phoneNumber = '', customMessage = '') => {
  const phone = resolveWhatsAppNumber(phoneNumber);
  const message =
    customMessage ||
    'Hi Hampers & Hugs! 🌸 I would like to inquire about your gift hampers.';
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};

// Generate Order Placement WhatsApp link
export const getWhatsAppOrderUrl = (order, phoneNumber = '') => {
  const phone = resolveWhatsAppNumber(phoneNumber);
  const orderType = getOrderTypeLabel(order.items);
  const shippingFee = Number(order.shippingFee) || 0;

  let message = `*🌸 NEW ORDER - HAMPERS & HUGS 🌸*\n\n`;
  message += `*Order Reference:* ${order.orderId || 'PENDING'}\n`;
  message += `*Order Type:* ${orderType}\n`;
  message += `*Status:* Awaiting Confirmation\n\n`;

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
    message += `\n*🎁 Gift Details:*\n`;
    if (order.giftRecipient?.name) {
      message += `• Recipient Name: ${order.giftRecipient.name}\n`;
    }
    if (order.giftRecipient?.phone) {
      message += `• Recipient Phone: ${order.giftRecipient.phone}\n`;
    }
    if (order.giftRecipient?.giftMessage) {
      message += `• Personal Card Note: "${order.giftRecipient.giftMessage}"\n`;
    }
  }

  message += `\n*🛍️ Ordered Products:*\n`;
  if (order.items && order.items.length > 0) {
    order.items.forEach((item, index) => {
      const qty = Number(item.quantity) || 1;
      if (item.itemType === 'custom_hamper') {
        message += `${index + 1}. *${item.name || 'Customised Hamper'}* [Customised] (Qty: ${qty}) - ₹${item.price * qty}\n`;
        message += `   • Occasion: ${item.customHamperDetails?.occasion || 'Special'}\n`;
        message += `   • Recipient: ${item.customHamperDetails?.recipient || 'Loved One'}\n`;
        message += `   • Box: ${item.customHamperDetails?.giftBox?.name || 'Signature Box'}\n`;
        message += `   • Ribbon: ${item.customHamperDetails?.ribbon?.name || 'Satin Ribbon'}\n`;
        if (item.customHamperDetails?.greetingCard?.cardMessage) {
          message += `   • Card Message: "${item.customHamperDetails.greetingCard.cardMessage}"\n`;
        }
        message += `   • Items Inside:\n`;
        item.customHamperDetails?.selectedItems?.forEach((subItem) => {
          const subQty = Number(subItem.quantity) || 1;
          message += `     - ${subItem.name} (x${subQty}) - ₹${subItem.price * subQty}\n`;
        });
      } else {
        message += `${index + 1}. *${item.name}* [Ready-Made] (Qty: ${qty}) - ₹${item.price * qty}\n`;
      }
    });
  }

  message += `\n*💰 Payment Summary:*\n`;
  message += `• Items Subtotal: ₹${order.subtotal || 0}\n`;
  if (order.packagingFee > 0) {
    message += `• Packaging & Card: ₹${order.packagingFee}\n`;
  }
  message += `• Shipping: ${shippingFee === 0 ? '₹0 (Included)' : `₹${shippingFee}`}\n`;
  message += `• *Grand Total: ₹${order.grandTotal || 0}*\n`;
  message += `• Payment Method: ${order.paymentMethod?.toUpperCase() || 'WHATSAPP'}\n`;
  if (order.utrNumber) {
    message += `• UTR / Ref: ${order.utrNumber}\n`;
  }

  if (order.customerNotes) {
    message += `\n*📝 Customer Note:* ${order.customerNotes}\n`;
  }

  message += `\n_Please review and confirm my order details. Thank you!_`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};
