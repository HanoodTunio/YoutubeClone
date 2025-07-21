const asyncHandler = require('../utils/asyncHandler.js');
const apiError = require('../utils/apiError.js');
const apiResponse = require('../utils/apiResponse.js')
const { uploadOnCloudinary } = require('../utils/cloudinary.js')
const User = require('../models/user.model.js')


const registerUser = asyncHandler(async (req, res) => {
    //steps
    //1. get data from request body
    //2. validate data
    //3. check if user already exists
    //4. check for images , check for avatar 
    //5.  upload images to cloudinary, check for avatar
    //6. create user in database
    //7. send response to client

    const { fullname, email, username, password } = req.body;

    if (
        [fullname, email, username, password].some(field => field?.trim() === '')
    ) {
        return next(new apiError('All fields are required', 400));
    }

    const userExists = await User.findOne({
        $or: [
            { email },
            { username }
        ]
    })

    if (userExists) {
        return next(new apiError('User already exists with email or username: ', 400));
    }

    const avatarLocalPath = req.files?.avatar[0]?.path;
    const coverImageLocalPath = req.files?.coverImage[0]?.path;

    if (!avatarLocalPath) {
        return next(new apiError('Avatar image is required', 400));
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if (!avatar) {
        return next(new apiError('Failed to upload avatar image', 500));
    }

    const newUser = await User.create({
        fullname,
        email,
        username: username.toLowerCase(),
        password,
        avatar: avatar.url,
        coverImage: coverImage ? coverImage.url : null
    })

    const createdUser = await User.findById(newUser._id).select(
        "-password -refreshToken"
    );

    if (!createdUser) {
        return next(new apiError('Something went wrong while creating a user', 500));
    }

    return res.status(201).json(
        new apiResponse(201, 'User registered successfully', createdUser)
    )
})


module.exports = {
    registerUser
}