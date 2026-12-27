const mongoose = require('mongoose');

const adminSetupLockSchema = new mongoose.Schema(
  {
    lockKey: {
      type: String,
      required: true,
      unique: true,
      default: 'one-time-admin-setup',
    },
    usedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    createdAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    collection: 'admin_setup_locks',
    timestamps: false,
  }
);

const AdminSetupLock = mongoose.model('AdminSetupLock', adminSetupLockSchema);

module.exports = AdminSetupLock;
