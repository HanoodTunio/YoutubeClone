require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const fs = require('fs');

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const uploadOnCloudinary = async (filePath) => {
    try {
        if (!fs.existsSync(filePath)) {
            throw new Error('File does not exist at the specified path');
        }
        //upload the file to Cloudinary
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'auto' // Automatically detect the resource type (image, video, etc.)
        });

        console.log('File uploaded successfully:', result.url);
        return result;
    } catch (error) {
        fs.unlink(filePath)
        return null;
    }

}

module.exports = {
    uploadOnCloudinary
}
