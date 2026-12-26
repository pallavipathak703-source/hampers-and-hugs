const Setting = require('../models/Setting');

// Default initial settings
const defaultSettings = {
  storeName: 'Hampers & Hugs',
  tagline: 'A little hamper, a lot of hugs.',
  whatsappNumber: process.env.WHATSAPP_PHONE || '',
  supportEmail: 'hello@hampersandhugs.com',
  currency: '₹',
  freeShippingThreshold: 1499,
  defaultShippingFee: 100,
  enableCod: false,
  enableRazorpay: false,
  packagingOptions: [
    {
      id: 'box-pink',
      name: 'Blush Zippered Travel Jewellery Box',
      description: 'Blush-pink zippered jewellery organiser box with 3 necklace hooks, ring rolls, and soft cream compartments.',
      price: 100,
      image: '/images/blush-jewellery-box-100.jpg',
      isDefault: true,
    },
    {
      id: 'box-cream',
      name: 'Ivory Cream Linen Box',
      description: 'Minimal cream rigid box ideal for jewellery and personalised notes.',
      price: 0,
      image: '',
      isDefault: false,
    },
    {
      id: 'box-burgundy',
      name: 'Burgundy Luxe Gift Box',
      description: 'Deep burgundy keepsake box suited for anniversaries and special occasions.',
      price: 0,
      image: '',
      isDefault: false,
    },
    {
      id: 'box-gold',
      name: 'Soft Gold Accent Box',
      description: 'Neutral gift box accented with soft gold detailing — price editable in Admin.',
      price: 0,
      image: '',
      isDefault: false,
    },
  ],
  ribbonOptions: [
    { id: 'ribbon-rosegold', name: 'Rose Gold Satin', colorHex: '#C5897A', isDefault: true },
    { id: 'ribbon-wine', name: 'Wine Velvet', colorHex: '#5E1224', isDefault: false },
    { id: 'ribbon-champagne', name: 'Champagne Silk', colorHex: '#E6D2B5', isDefault: false },
    { id: 'ribbon-blush', name: 'Blush Organza', colorHex: '#F7D2CC', isDefault: false },
  ],
};

// @desc    Get store settings
// @route   GET /api/settings
// @access  Public
const getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create(defaultSettings);
    }
    res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update store settings
// @route   PUT /api/settings
// @access  Private (Admin)
const updateSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({ ...defaultSettings, ...req.body });
    } else {
      settings = await Setting.findByIdAndUpdate(settings._id, req.body, {
        new: true,
        runValidators: true,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Store settings updated successfully',
      settings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
  defaultSettings,
};
