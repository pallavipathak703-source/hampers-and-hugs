const crypto = require('crypto');
const Order = require('../models/Order');

// @desc    Get Payment Configuration / Status
// @route   GET /api/payment/config
// @access  Public
const getPaymentConfig = (req, res) => {
  const isRazorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET &&
    !process.env.RAZORPAY_KEY_ID.includes('placeholder')
  );

  const enableRazorpay = process.env.ENABLE_RAZORPAY === 'true' && isRazorpayConfigured;
  const enableCod = process.env.ENABLE_COD === 'true';
  const upiId = (process.env.UPI_ID || '').trim();
  const upiPayeeName = (process.env.UPI_PAYEE_NAME || '').trim();
  const upiQrImageUrl = (process.env.UPI_QR_IMAGE_URL || '').trim();
  const enableUpi = process.env.ENABLE_UPI === 'true' && Boolean(upiId);
  const businessPhone = (process.env.WHATSAPP_PHONE || '').trim();

  res.status(200).json({
    success: true,
    upi: {
      enabled: enableUpi,
      payeeName: enableUpi ? upiPayeeName : '',
      upiId: enableUpi ? upiId : '',
      qrImageUrl: enableUpi ? upiQrImageUrl : '',
      isConfigured: Boolean(upiId),
    },
    razorpay: {
      enabled: enableRazorpay,
      keyId: enableRazorpay ? process.env.RAZORPAY_KEY_ID : null,
      isConfigured: isRazorpayConfigured,
    },
    cod: {
      enabled: enableCod,
    },
    whatsapp: {
      enabled: Boolean(businessPhone),
      businessPhone,
    },
  });
};

// @desc    Create Razorpay Order in Test Mode
// @route   POST /api/payment/razorpay/create-order
// @access  Public
const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const isRazorpayConfigured = Boolean(
      process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      !process.env.RAZORPAY_KEY_ID.includes('placeholder')
    );

    if (!isRazorpayConfigured) {
      return res.status(400).json({
        success: false,
        message: 'Online payments are currently disabled until Razorpay credentials are configured in server/.env.',
      });
    }

    // Amount in paise (1 INR = 100 paise)
    const amountInPaise = Math.round(order.grandTotal * 100);

    // In a live integration, call Razorpay SDK:
    // const instance = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
    // const rzpOrder = await instance.orders.create({ amount, currency: 'INR', receipt: order.orderId });

    // For test mode scaffolding:
    const mockRazorpayOrderId = `order_${crypto.randomBytes(8).toString('hex')}`;
    order.razorpayOrderId = mockRazorpayOrderId;
    await order.save();

    res.status(200).json({
      success: true,
      razorpayOrderId: mockRazorpayOrderId,
      amount: amountInPaise,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Razorpay Payment Signature
// @route   POST /api/payment/razorpay/verify
// @access  Public
const verifyPayment = async (req, res, next) => {
  try {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret || secret.includes('placeholder')) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay secret not configured',
      });
    }

    // Backend verification via HMAC SHA256
    const body = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpaySignature;

    if (isAuthentic) {
      order.paymentStatus = 'verified';
      order.orderStatus = 'Processing';
      order.razorpayPaymentId = razorpayPaymentId;
      order.razorpaySignature = razorpaySignature;
      await order.save();

      return res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
        order,
      });
    } else {
      order.paymentStatus = 'failed';
      await order.save();

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed',
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPaymentConfig,
  createRazorpayOrder,
  verifyPayment,
};
