const express = require('express');
const upload = require('../middlewares/multer.middleware.js');
const { registerUser } = require('../controllers/user.controller.js');

const router = express.Router();



router.route('/register').get(upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 }
]), registerUser);

module.exports = router;