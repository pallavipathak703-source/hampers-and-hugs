const express = require('express');
const router = express.Router();
const Category = require('../models/Category');
const { protectAdmin } = require('../middleware/authMiddleware');

const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');

// Public: list categories
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.group) filter.group = req.query.group;
    const categories = await Category.find(filter).sort({ group: 1, sortOrder: 1, name: 1 });
    res.status(200).json({ success: true, count: categories.length, categories });
  } catch (error) {
    next(error);
  }
});

// Admin: create category
router.post('/', protectAdmin, async (req, res, next) => {
  try {
    const { name, group, description, image, sortOrder } = req.body;
    const category = await Category.create({
      name,
      slug: slugify(name),
      group,
      description: description || '',
      image: image || '',
      sortOrder: Number(sortOrder) || 0,
    });
    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
});

// Admin: delete category
router.delete('/:id', protectAdmin, async (req, res, next) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.status(200).json({ success: true, message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

