const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  itemType: {
    type: String,
    enum: ['ready_made', 'custom_hamper'],
    required: true,
    default: 'ready_made',
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: false,
  },
  name: {
    type: String,
    required: true,
  },
  image: {
    type: String,
    default: '',
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
  selectedVariants: {
    type: Map,
    of: String,
    default: {},
  },
  // Details specific to "Build Your Own Hamper"
  customHamperDetails: {
    occasion: { type: String },
    recipient: { type: String },
    budgetTier: { type: Number },
    giftBox: {
      id: { type: String },
      name: { type: String },
      price: { type: Number, default: 0 },
      color: { type: String },
      image: { type: String },
    },
    ribbon: {
      id: { type: String },
      name: { type: String },
      color: { type: String },
    },
    greetingCard: {
      id: { type: String },
      name: { type: String },
      price: { type: Number, default: 0 },
      cardMessage: { type: String },
    },
    selectedItems: [
      {
        productId: { type: String },
        name: { type: String },
        price: { type: Number },
        quantity: { type: Number, default: 1 },
        category: { type: String },
        image: { type: String },
      },
    ],
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    customer: {
      name: { type: String, required: [true, 'Customer name is required'] },
      phone: { type: String, required: [true, 'Customer phone number is required'] },
      email: { type: String, default: '' },
    },
    shippingAddress: {
      street: { type: String, required: [true, 'Address is required'] },
      city: { type: String, required: [true, 'City is required'] },
      state: { type: String, required: [true, 'State is required'] },
      pincode: { type: String, required: [true, 'PIN code is required'] },
      landmark: { type: String, default: '' },
    },
    isGift: {
      type: Boolean,
      default: false,
    },
    giftRecipient: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      address: { type: String, default: '' },
      giftMessage: { type: String, default: '' },
    },
    items: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    packagingFee: {
      type: Number,
      default: 0,
    },
    shippingFee: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['whatsapp', 'upi', 'razorpay', 'cod'],
      default: 'upi',
    },
    utrNumber: {
      type: String,
      default: '',
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'verified', 'failed'],
      default: 'pending',
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    orderStatus: {
      type: String,
      enum: ['Pending', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
    customerNotes: {
      type: String,
      default: '',
    },
    whatsappSent: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
