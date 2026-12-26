const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      default: function () {
        return this.price ? Math.round(this.price * 1.25) : 0;
      },
    },
    group: {
      type: String,
      enum: ['Jewellery', 'Gift Hampers', 'Gift Accessories'],
      default: 'Gift Hampers',
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    isPlaceholderPrice: {
      type: Boolean,
      default: false,
    },
    supportsPersonalisation: {
      type: Boolean,
      default: false,
    },
    personalisationNote: {
      type: String,
      default: '',
    },
    // Distinguishes full ready-made hampers from individual items for the Hamper Builder
    isReadyMadeHamper: {
      type: Boolean,
      default: true,
    },
    isBuilderItem: {
      type: Boolean,
      default: false,
    },
    builderCategory: {
      type: String,
      enum: [
        'Earrings',
        'Rings',
        'Pendant necklaces',
        'Bracelets',
        'Scrunchies',
        'Kurtis and clothing',
        'Shirts and accessories',
        'Chocolates',
        'Greeting cards',
        'Other gifts',
        'None'
      ],
      default: 'None',
    },
    images: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      required: true,
      default: 25,
      min: [0, 'Stock cannot be negative'],
    },
    variants: [
      {
        name: { type: String }, // e.g. "Size", "Color", "Flavor"
        options: [{ type: String }], // e.g. ["Rose Gold", "Silver", "Gold"]
      },
    ],
    itemsIncluded: {
      type: [String],
      default: [],
    },
    badge: {
      type: String,
      default: 'Demo Product',
    },
    isDemo: {
      type: Boolean,
      default: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 1,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 24,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for formatted price
productSchema.virtual('formattedPrice').get(function () {
  return `₹${this.price.toLocaleString('en-IN')}`;
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
