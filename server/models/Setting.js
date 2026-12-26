const mongoose = require('mongoose');

const packagingOptionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, default: 0 },
  image: { type: String },
  isDefault: { type: Boolean, default: false },
});

const ribbonOptionSchema = new mongoose.Schema({
  id: { type: String, required: true },
  name: { type: String, required: true },
  colorHex: { type: String },
  isDefault: { type: Boolean, default: false },
});

const settingSchema = new mongoose.Schema(
  {
    storeName: {
      type: String,
      default: 'Hampers & Hugs',
    },
    tagline: {
      type: String,
      default: 'A little hamper, a lot of hugs.',
    },
    whatsappNumber: {
      type: String,
      default: '',
    },
    supportEmail: {
      type: String,
      default: 'hello@hampersandhugs.com',
    },
    currency: {
      type: String,
      default: '₹',
    },
    freeShippingThreshold: {
      type: Number,
      default: 1499,
    },
    defaultShippingFee: {
      type: Number,
      default: 100,
    },
    enableCod: {
      type: Boolean,
      default: false,
    },
    enableRazorpay: {
      type: Boolean,
      default: false,
    },
    packagingOptions: [packagingOptionSchema],
    ribbonOptions: [ribbonOptionSchema],
  },
  {
    timestamps: true,
  }
);

const Setting = mongoose.model('Setting', settingSchema);

module.exports = Setting;
