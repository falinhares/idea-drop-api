import express from "express";
import User from "../models/User.js";
import { jwtVerify } from "jose";
import { JWT_SECRET } from "../utils/getJwtSecret.js";
import { generateToken } from "../utils/generateToken.js";

const router = express.Router();

//@route POST api/auth/register
//@description register new user
//@access public

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      res.status(400);
      throw new Error("All fields are required");
    }
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400);
      throw new Error("User already exists with email ${email}");
    }
    const user = await User.create({ name, email, password });

    //create tokens
    const uid = user._id.toString();
    const payload = { userId: uid };
    const accessToken = await generateToken(payload, "1m");
    const refreshToken = await generateToken(payload, "30d");

    //set refresh token in http-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", //api está em servidor diferente do UI
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30days
    });

    res.status(201).json({
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.log(err);
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }
    //find user
    const user = await User.findOne({ email });
    if (!user) {
      res.status(401);
      throw new Error("Invalid Credentials");
    }
    //check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.status(401);
      throw new Error("Invalid Credentials");
    }
    //create tokens
    //create tokens
    const uid = user._id.toString();
    const payload = { userId: uid };
    const accessToken = await generateToken(payload, "1m");
    const refreshToken = await generateToken(payload, "30d");

    //set refresh token in http-only cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", //api está em servidor diferente do UI
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30days
    });

    res.status(201).json({
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.log(error);
    next(error);
  }
  res.status(200).json({ message: "Logged in successfully" });
});

router.post("/logout", (req, res) => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", //api está em servidor diferente do UI
  });
  res.status(200).json({ message: "Logged out successfully" });
});

router.post("/refresh", async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401);
      throw new Error("No refresh token");
    }
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const user = await User.findById(payload.userId);
    if (!user) {
      res.status(401);
      throw new Error("No user found");
    }
    const newAccessToken = await generateToken(
      { userId: user._id.toString() },
      "1m",
    );
    res.status(201).json({
      newAccessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(401);
    next(error);
  }
});

export default router;
