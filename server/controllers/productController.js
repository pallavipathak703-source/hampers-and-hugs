const Product = require('../models/Product');

// Generate URL slug from name
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-') + '-' + Math.random().toString(36).substring(2, 6);
};

// @desc    Get all products (Ready-made hampers and/or Builder items)
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res, next) => {
  try {
    const {
      category,
      type, // 'ready_made' or 'builder' or 'all'
      builderCategory,
      minPrice,
      maxPrice,
      search,
      sort,
      isAvailable,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (category && category !== 'All') {
      query.category = category;
    }

    if (type === 'ready_made') {
      query.isReadyMadeHamper = true;
    } else if (type === 'builder') {
      query.isBuilderItem = true;
    }

    if (builderCategory && builderCategory !== 'All') {
      query.builderCategory = builderCategory;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
      ];
    }

    if (isAvailable !== undefined) {
      query.isAvailable = isAvailable === 'true';
    }

    // Sorting
    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') {
      sortOption = { price: 1 };
    } else if (sort === 'price_desc') {
      sortOption = { price: -1 };
    } else if (sort === 'rating') {
      sortOption = { rating: -1 };
    } else if (sort === 'newest') {
      sortOption = { createdAt: -1 };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product by ID or Slug
// @route   GET /api/products/:identifier
// @access  Public
const getProductByIdOrSlug = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    let product;

    if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
      product = await Product.findById(identifier);
    } else {
      product = await Product.findOne({ slug: identifier });
    }

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get catalog items grouped for Hamper Builder
// @route   GET /api/products/builder/catalog
// @access  Public
const getBuilderCatalog = async (req, res, next) => {
  try {
    const items = await Product.find({
      isBuilderItem: true,
      isAvailable: true,
      stock: { $gt: 0 },
    }).sort({ builderCategory: 1, price: 1 });

    res.status(200).json({
      success: true,
      count: items.length,
      items,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Admin)
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      originalPrice,
      category,
      isReadyMadeHamper,
      isBuilderItem,
      builderCategory,
      images,
      stock,
      variants,
      itemsIncluded,
      badge,
      isDemo,
      isAvailable,
    } = req.body;

    const slug = slugify(name);

    const product = await Product.create({
      name,
      slug,
      description,
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : Math.round(Number(price) * 1.25),
      category,
      group: req.body.group || 'Gift Hampers',
      isPlaceholderPrice: Boolean(req.body.isPlaceholderPrice),
      supportsPersonalisation: Boolean(req.body.supportsPersonalisation),
      personalisationNote: req.body.personalisationNote || '',
      isReadyMadeHamper: isReadyMadeHamper !== undefined ? isReadyMadeHamper : true,
      isBuilderItem: isBuilderItem !== undefined ? isBuilderItem : false,
      builderCategory: builderCategory || 'None',
      images: Array.isArray(images) ? images.filter(Boolean) : [],
      stock: stock !== undefined ? Number(stock) : 20,
      variants: variants || [],
      itemsIncluded: itemsIncluded || [],
      badge: badge || 'New',
      isDemo: isDemo !== undefined ? isDemo : false,
      isAvailable: isAvailable !== undefined ? isAvailable : true,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Admin)
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    let product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    const updated = await Product.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Admin)
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found',
      });
    }

    await Product.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductByIdOrSlug,
  getBuilderCatalog,
  createProduct,
  updateProduct,
  deleteProduct,
};
