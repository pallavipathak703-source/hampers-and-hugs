const mongoose = require('mongoose');

const customRequestSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
    },
    subject: {
      type: String,
      default: 'Bespoke Inquiry',
      trim: true,
    },
    budget: {
      type: String,
      default: '',
    },
    quantity: {
      type: String,
      default: '',
    },
    message: {
      type: String,
      required: [true, 'Enquiry message is required'],
    },
    status: {
      type: String,
      enum: ['New', 'In Review', 'Quoted', 'Confirmed', 'Closed'],
      default: 'New',
    },
    adminNotes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('CustomRequest', customRequestSchema);

