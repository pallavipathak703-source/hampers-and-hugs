const Order = require('../models/Order');
const Product = require('../models/Product');
const Setting = require('../models/Setting');

// Helper to generate a unique readable Order ID
const generateOrderId = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.floor(1000 + Math.random() * 9000);
  return `HNH-${dateStr}-${randomStr}`;
};

// @desc    Create a new order (with full server-side price validation)
// @route   POST /api/orders
// @access  Public
const createOrder = async (req, res, next) => {
  try {
    const {
      customer,
      shippingAddress,
      isGift,
      giftRecipient,
      items,
      paymentMethod = 'whatsapp',
      utrNumber = '',
      customerNotes = '',
    } = req.body;

    // Validation
    if (!customer || !customer.name || !customer.phone) {
      return res.status(400).json({
        success: false,
        message: 'Customer name and phone number are required',
      });
    }

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping address (street, city, state, pincode) is required',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order must contain at least one item',
      });
    }

    // Fetch store settings for shipping thresholds and packaging pricing
    const settings = await Setting.findOne() || {
      freeShippingThreshold: 1499,
      defaultShippingFee: 100,
      enableCod: false,
      enableRazorpay: false,
    };

    // Verify payment method permissions
    if (paymentMethod === 'cod' && !settings.enableCod) {
      return res.status(400).json({
        success: false,
        message: 'Cash on Delivery (COD) is currently disabled.',
      });
    }

    if (paymentMethod === 'razorpay') {
      const isRazorpayConfigured = Boolean(
        process.env.RAZORPAY_KEY_ID &&
        process.env.RAZORPAY_KEY_SECRET &&
        !process.env.RAZORPAY_KEY_ID.includes('placeholder')
      );
      if (!settings.enableRazorpay || !isRazorpayConfigured) {
        return res.status(400).json({
          success: false,
          message: 'Online payments via Razorpay are currently disabled until configured.',
        });
      }
    }

    let calculatedSubtotal = 0;
    let calculatedPackagingFee = 0;
    const validatedItems = [];

    // Server-side validation of each item, stock, and price
    for (const item of items) {
      const itemQuantity = Math.max(1, Number(item.quantity) || 1);

      if (item.itemType === 'custom_hamper') {
        // Custom hamper validation
        let customHamperSubtotal = 0;
        const validatedSelectedItems = [];

        // Validate individual items chosen in the hamper
        if (item.customHamperDetails && Array.isArray(item.customHamperDetails.selectedItems)) {
          for (const subItem of item.customHamperDetails.selectedItems) {
            let itemPrice = Number(subItem.price) || 0;
            let itemName = subItem.name;
            let itemImage = subItem.image || '';
            const subItemQty = Math.max(1, Number(subItem.quantity) || 1);

            // If a valid DB productId exists, verify the official price and stock in database
            if (subItem.productId && subItem.productId.match(/^[0-9a-fA-F]{24}$/)) {
              const dbProduct = await Product.findById(subItem.productId);
              if (dbProduct) {
                if (!dbProduct.isAvailable || dbProduct.stock < (subItemQty * itemQuantity)) {
                  return res.status(400).json({
                    success: false,
                    message: `Hamper item "${dbProduct.name}" is out of stock (only ${dbProduct.stock} left).`,
                  });
                }
                itemPrice = dbProduct.price;
                itemName = dbProduct.name;
                itemImage = dbProduct.images[0] || itemImage;
              }
            }

            customHamperSubtotal += itemPrice * subItemQty;

            validatedSelectedItems.push({
              productId: subItem.productId,
              name: itemName,
              price: itemPrice,
              quantity: subItemQty,
              category: subItem.category || 'Gift',
              image: itemImage,
            });
          }
        }

        const boxPrice = Number(item.customHamperDetails?.giftBox?.price) || 0;
        const cardPrice = Number(item.customHamperDetails?.greetingCard?.price) || 0;
        const packagingSubtotal = boxPrice + cardPrice;
        calculatedPackagingFee += packagingSubtotal * itemQuantity;

        const totalHamperPrice = customHamperSubtotal + packagingSubtotal;
        calculatedSubtotal += customHamperSubtotal * itemQuantity;

        validatedItems.push({
          itemType: 'custom_hamper',
          name: item.name || 'Bespoke Custom Hamper',
          price: totalHamperPrice,
          quantity: itemQuantity,
          customHamperDetails: {
            occasion: item.customHamperDetails?.occasion || 'Special Occasion',
            recipient: item.customHamperDetails?.recipient || 'Loved One',
            budgetTier: item.customHamperDetails?.budgetTier || 999,
            giftBox: item.customHamperDetails?.giftBox || { name: 'Signature Gift Box', price: 0 },
            ribbon: item.customHamperDetails?.ribbon || { name: 'Satin Ribbon', color: '#C5897A' },
            greetingCard: item.customHamperDetails?.greetingCard || { name: 'Complimentary Card', cardMessage: '' },
            selectedItems: validatedSelectedItems,
          },
        });
      } else {
        // Ready-made hamper validation
        let price = Number(item.price) || 0;
        let name = item.name;
        let image = item.image;

        if (item.productId && item.productId.match(/^[0-9a-fA-F]{24}$/)) {
          const dbProduct = await Product.findById(item.productId);
          if (dbProduct) {
            if (!dbProduct.isAvailable || dbProduct.stock < itemQuantity) {
              return res.status(400).json({
                success: false,
                message: `Hamper "${dbProduct.name}" is out of stock (only ${dbProduct.stock} left).`,
              });
            }
            price = dbProduct.price;
            name = dbProduct.name;
            image = dbProduct.images[0] || image;
          }
        }

        calculatedSubtotal += price * itemQuantity;

        validatedItems.push({
          itemType: 'ready_made',
          productId: item.productId,
          name,
          image,
          price,
          quantity: itemQuantity,
          selectedVariants: item.selectedVariants || {},
        });
      }
    }

    // Shipping rule:
    // - Ready-made hampers already include shipping in their price (₹0).
    // - Customised hampers apply the configured shipping charge once per order.
    const itemsTotal = calculatedSubtotal + calculatedPackagingFee;
    const hasCustomHamper = validatedItems.some((item) => item.itemType === 'custom_hamper');
    const configuredShippingFee = Number(settings.defaultShippingFee ?? 100);
    const shippingFee = hasCustomHamper ? configuredShippingFee : 0;
    const grandTotal = itemsTotal + shippingFee;

    const uniqueOrderId = generateOrderId();

    const order = await Order.create({
      orderId: uniqueOrderId,
      customer: {
        name: customer.name.trim(),
        phone: customer.phone.trim(),
        email: customer.email ? customer.email.trim() : '',
      },
      shippingAddress: {
        street: shippingAddress.street.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        pincode: shippingAddress.pincode.trim(),
        landmark: shippingAddress.landmark ? shippingAddress.landmark.trim() : '',
      },
      isGift: Boolean(isGift),
      giftRecipient: isGift ? {
        name: giftRecipient?.name?.trim() || '',
        phone: giftRecipient?.phone?.trim() || '',
        address: giftRecipient?.address?.trim() || '',
        giftMessage: giftRecipient?.giftMessage?.trim() || '',
      } : {},
      items: validatedItems,
      subtotal: calculatedSubtotal,
      packagingFee: calculatedPackagingFee,
      shippingFee,
      discount: 0,
      grandTotal,
      paymentMethod,
      utrNumber: typeof utrNumber === 'string' ? utrNumber.trim() : '',
      paymentStatus: 'pending',
      orderStatus: 'Pending',
      customerNotes: typeof customerNotes === 'string' ? customerNotes.trim() : '',
    });

    // Deduct stock for validated items in the order
    for (const valItem of validatedItems) {
      if (valItem.itemType === 'ready_made' && valItem.productId) {
        await Product.findByIdAndUpdate(valItem.productId, {
          $inc: { stock: -valItem.quantity },
        });
      } else if (valItem.itemType === 'custom_hamper' && valItem.customHamperDetails?.selectedItems) {
        for (const sub of valItem.customHamperDetails.selectedItems) {
          if (sub.productId) {
            await Product.findByIdAndUpdate(sub.productId, {
              $inc: { stock: -(sub.quantity * valItem.quantity) },
            });
          }
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order by OrderId or MongoDB ID
// @route   GET /api/orders/:identifier
// @access  Public
const getOrderById = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    let order;

    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findById(identifier);
    } else {
      order = await Order.findOne({ orderId: identifier.toUpperCase() });
    }

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (Admin only)
// @route   GET /api/orders
// @access  Private (Admin)
const getOrders = async (req, res, next) => {
  try {
    const { status, paymentStatus, search, page = 1, limit = 50 } = req.query;

    const query = {};

    if (status && status !== 'All') {
      query.orderStatus = status;
    }

    if (paymentStatus && paymentStatus !== 'All') {
      query.paymentStatus = paymentStatus;
    }

    if (search) {
      query.$or = [
        { orderId: { $regex: search, $options: 'i' } },
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.phone': { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: orders.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PATCH /api/orders/:id/status
// @access  Private (Admin)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus, customerNotes } = req.body;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    if (orderStatus) order.orderStatus = orderStatus;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (customerNotes !== undefined) order.customerNotes = customerNotes;

    await order.save();

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get order dashboard metrics
// @route   GET /api/orders/stats/summary
// @access  Private (Admin)
const getOrderStats = async (req, res, next) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ orderStatus: 'Pending' });
    const processingOrders = await Order.countDocuments({ orderStatus: 'Processing' });
    const packedOrders = await Order.countDocuments({ orderStatus: 'Packed' });
    const shippedOrders = await Order.countDocuments({ orderStatus: 'Shipped' });
    const deliveredOrders = await Order.countDocuments({ orderStatus: 'Delivered' });

    // Calculate revenue
    const revenueAgg = await Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' } } },
    ]);

    const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

    res.status(200).json({
      success: true,
      stats: {
        totalOrders,
        pendingOrders,
        processingOrders,
        packedOrders,
        shippedOrders,
        deliveredOrders,
        totalRevenue,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getOrders,
  updateOrderStatus,
  getOrderStats,
};
