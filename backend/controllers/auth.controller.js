import User from "../models/user.model.js";
import jwt from "jsonwebtoken";



const generateToken = (userId) => {
const accessToken = jwt.sign({userId}, process.env.ACCESS_TOKEN_SECRET, {
  expiresIn: "10m",

})
const refreshToken = jwt.sign({userId}, process.env.REFRESH_TOKEN_SECRET, {
  expiresIn: "6d",
})
  return{accessToken, refreshToken}
}

const storeRfreshToken = async (userId, refreshToken) => {
  await redis.set(`refresh_token:${userId}`, refreshToken, "EX", 7*24*60*60); // 7 days
}

const setCookies = async (res, assessToken, refreshToken) => {
  res.cookie("accessToken", assessToken, {
     httpOnly: true, // prevent xss attacks , cross site scripting attack
     secure:process.env.NODE_ENF === "production",
     sameSite:"strict", // prevents CSRF attacks , cross site request forgery attack
     maxAge:15 * 60 * 1000, // 15 minutes
  })
   res.cookie("refreshToken", refreshToken, {
     httpOnly: true, // prevent xss attacks , cross site scripting attack
     secure:process.env.NODE_ENF === "production",
     sameSite:"strict", // prevents CSRF attacks , cross site request forgery attack
     maxAge:7 * 24 * 60 * 60 * 1000, // 15 minutes
  })
}

export const signup = async (req, res) => {
  const {email, password, name} = req.body
  // res.send("sign up route called");
  try {
    const userExist = await User.findOne({email});

  if(userExist){
    return res.status(400).json({message: "user already exist"})
  }
  const user = await User.create({name, email, password})

  //authenticate
  const {accessToken, refreshToken} = generatesToken(user._id)
  await storeRfreshToken(user._id, refreshToken)

  setCookies(res, accessToken, refreshToken);

  res.status(201).json({user,message: "user created successfully"});
  } catch (error) {
    res.status(500).json({message: error.message});
  }
}
export const login = async (req, res) => {
  res.send("login route called");
}
export const logout = async (req, res) => {
  res.send("logout route called");
}