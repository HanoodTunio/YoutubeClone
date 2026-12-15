const asyncHandler = require('../utils/asyncHandler.js');
const apiError = require('../utils/apiError.js');
const apiResponse = require('../utils/apiResponse.js');
const bcrypt = require('bcrypt');
const { uploadOnCloudinary } = require('../utils/cloudinary.js');
const User = require('../models/user.model.js');
const fs = require('fs').promises;


const generateAccessAndRefreshTokens = async (userId) => {
    try {

        const user = await User.findById(userId);
        if (!user) {
            throw new apiError('User not found', 404);
        }

        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        // Save refresh token to user document
        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };


    } catch (error) {
        throw new apiError('Something went wrong while generating access and refresh tokens', 500);
    }
};

const registerUser = asyncHandler(async (req, res, next) => {
    const { fullname, email, username, password } = req.body;

    // Validate input fields
    if ([fullname, email, username, password].some(field => !field?.trim())) {
        return next(new apiError('All fields are required', 400));
    }

    // Check if user already exists
    const userExists = await User.findOne({
        $or: [{ email }, { username }],
    });

    if (userExists) {
        return next(new apiError('User already exists with email or username', 400));
    }

    // Get file paths and log for debugging
    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    let coverImageLocalPath = null;
    if (req.files?.coverImage?.length > 0) {
        coverImageLocalPath = req.files.coverImage[0].path;
    }
    console.log('Uploaded files:', req.files);
    console.log('Avatar path:', avatarLocalPath, 'Cover image path:', coverImageLocalPath);

    if (!avatarLocalPath) {
        return next(new apiError('Avatar image is required', 400));
    }

    try {
        // Upload files to Cloudinary
        const avatar = await uploadOnCloudinary(avatarLocalPath);
        if (!avatar) {
            throw new apiError('Failed to upload avatar image: Invalid or inaccessible file', 500);
        }

        const coverImage = coverImageLocalPath ? await uploadOnCloudinary(coverImageLocalPath) : null;

        // Create user in database
        const newUser = await User.create({
            fullname,
            email,
            username: username.toLowerCase(),
            password,
            avatar: avatar.url,
            coverImage: coverImage?.url || null,
        });

        const createdUser = await User.findById(newUser._id).select('-password -refreshToken');

        if (!createdUser) {
            throw new apiError('Something went wrong while creating a user', 500);
        }

        return res.status(201).json(
            new apiResponse(201, 'User registered successfully', createdUser)
        );
    } catch (error) {
        // Clean up local files on error
        const cleanupFiles = [avatarLocalPath, coverImageLocalPath].filter(Boolean);
        for (const filePath of cleanupFiles) {
            try {
                await fs.unlink(filePath);
                console.log('Cleaned up local file:', filePath);
            } catch (err) {
                console.error('Failed to clean up local file:', filePath, err.message);
            }
        }
        return next(new apiError(error.message, 500));
    }
});


const loginUser = asyncHandler(async (req, res, next) => {
    const { email, username, password } = req.body;

    //login step
    // step 01: req.body
    // step 02: check for empty field
    // step 03: check whether a user exist ?
    //         step 04: check password or username correct
    // step 05: access token 
    // step 06: refresh token 
    // step 07 save the tokens
    // step 08 send into cookies

    // Validate input fields
    if (!email || !username) {
        return next(new apiError('Email and username are required', 400));
    }

    // Check if user exists
    const user = await User.findOne({ $or: [{ email }, { username }] });
    if (!user) {
        return next(new apiError('User not found', 404));
    }

    // Validate password
    const isPasswordValid = await user.isPasswordCorrect(password);
    if (!isPasswordValid) {
        return next(new apiError('Invalid password', 401));
    }
    // Generate tokens
    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id)

    const loggedInUser = await User.findById(user._id).select('-password -refreshToken');

    const option = {
        httpOnly: true,
        secure: true,
    };

    return res
        .status(200)
        .cookie('accessToken', accessToken, option)
        .cookie('refreshToken', refreshToken, option)
        .json(new apiResponse(200, 'User logged in successfully', {
            user: loggedInUser,
            accessToken,
            refreshToken
        }));

});

const logoutUser = asyncHandler(async (req, res, next) => {
    const userId = req.user._id;

    // Find user and clear refresh token
    const user = await User.findById(userId);
    if (!user) {
        return next(new apiError('User not found', 404));
    }

    user.refreshToken = null;
    await user.save({ validateBeforeSave: false });

    // Clear cookies
    const option = {
        httpOnly: true,
        secure: true,
    };
    res.clearCookie('accessToken', option);
    res.clearCookie('refreshToken', option);

    return res.status(200).json(new apiResponse(200, {}, 'User logged out successfully'));
})




module.exports = {
    registerUser,
    loginUser,
    logoutUser
};