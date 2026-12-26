/**
 * Cloudinary configuration helper (server-side only).
 * Never expose CLOUDINARY_API_KEY or CLOUDINARY_API_SECRET in frontend code.
 *
 * When ready for Phase 5/6 image uploads, install `cloudinary` and `multer` in `server/`
 * and populate CLOUDINARY_* keys in `server/.env`.
 */
const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const getCloudinaryStatus = () => ({
  configured: isCloudinaryConfigured(),
  cloudName: isCloudinaryConfigured() ? process.env.CLOUDINARY_CLOUD_NAME : null,
});

module.exports = {
  isCloudinaryConfigured,
  getCloudinaryStatus,
};

