const express = require('express');
const router = express.Router();
const CustomRequest = require('../models/CustomRequest');
const { protectAdmin } = require('../middleware/authMiddleware');

// Public: submit a customisation or bulk gifting enquiry
router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone, subject, budget, quantity, message } = req.body;
    if (!name || !email || !phone || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, mobile number, and message are required.',
      });
    }
    const request = await CustomRequest.create({
      name,
      email,
      phone,
      subject: subject || 'Bespoke Inquiry',
      budget: budget || '',
      quantity: quantity || '',
      message,
    });
    res.status(201).json({
      success: true,
      message: 'Customisation request submitted successfully.',
      request,
    });
  } catch (error) {
    next(error);
  }
});

// Admin: list customisation requests
router.get('/', protectAdmin, async (req, res, next) => {
  try {
    const requests = await CustomRequest.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: requests.length, requests });
  } catch (error) {
    next(error);
  }
});

// Admin: update request status / notes
router.patch('/:id', protectAdmin, async (req, res, next) => {
  try {
    const updated = await CustomRequest.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, adminNotes: req.body.adminNotes },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Custom request not found' });
    }
    res.status(200).json({ success: true, request: updated });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

