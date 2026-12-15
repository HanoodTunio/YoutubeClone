// src/utils/cloudinary.js
const cloudinary = require('cloudinary').v2;
const fs = require('fs').promises;
require('dotenv').config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (filePath) => {
    // If filePath is null or undefined, return null without attempting upload or deletion
    if (!filePath) {
        return null;
    }

    try {
        // Verify file exists
        await fs.access(filePath);
        console.log('File exists:', filePath);

        // Upload to Cloudinary
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'auto',
        });
        console.log('File uploaded successfully:', result.url);

        // Delete local file
        try {
            await fs.unlink(filePath);
            console.log('Local file deleted successfully:', filePath);
        } catch (err) {
            console.error('Failed to delete local file:', filePath, err.message);
            throw new Error(`Failed to delete local file: ${err.message}`);
        }

        return result;
    } catch (error) {
        // Clean up file on upload failure
        try {
            await fs.unlink(filePath);
            console.log('Cleaned up local file after upload failure:', filePath);
        } catch (err) {
            console.error('Failed to clean up local file:', filePath, err.message);
        }
        throw new Error(`Cloudinary upload failed: ${error.message}`);
    }
};

module.exports = {
    uploadOnCloudinary,
};