const asyncHandler = require("../utils/asyncHandler");
const apiError = require("../utils/apiError");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model.js");


export const verifyJWT = asyncHandler(async (req, _, next) => {
    try {
        const token = req.cookies?.accessToken || req.headers("Authorization")?.replace("Bearer ", "");

        if (!token) {
            return next(new apiError("unAuthorized request", 401));
        }

        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)

        const user = User.findById(decodedToken?._id).select("-password -refreshToken")
        if (!user) {
            return next(new apiError("User not found", 404));
        }

        req.user = user;
        next();
    } catch (error) {
        return next(new apiError("Invalid token", 401));

    }
})