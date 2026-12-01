import User from "../models/user.model.js";
import jwt from "jsonwebtoken";
import redis from "../lib/redis.js"


const generateTokens = (userId) => {
const accessToken = jwt.sign({userId}, process.env.ACCESS_TOKEN_SECRET, {
  expiresIn: "10m",

})
const refreshToken = jwt.sign({userId}, process.env.REFRESH_TOKEN_SECRET, {
  expiresIn: "6d",
})
  return{accessToken, refreshToken}
}

const storeRefreshToken = async (userId, refreshToken) => {
  await redis.set(`refresh_token:${userId}`, refreshToken, {ex: 7*24*60*60,}); // 7 days
}

const setCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, {
     httpOnly: true, // prevent xss attacks , cross site scripting attack
     secure:process.env.NODE_ENV === "production",
     sameSite:"strict", // prevents CSRF attacks , cross site request forgery attack
     maxAge:15 * 60 * 1000, // 15 minutes
  })
   res.cookie("refreshToken", refreshToken, {
     httpOnly: true, // prevent xss attacks , cross site scripting attack
     secure:process.env.NODE_ENV === "production",
     sameSite:"strict", // prevents CSRF attacks , cross site request forgery attack
     maxAge:7 * 24 * 60 * 60 * 1000, // 7 days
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
  const {accessToken, refreshToken} = generateTokens(user._id)
  await storeRefreshToken(user._id, refreshToken)

  setCookies(res, accessToken, refreshToken);

  res.status(201).json({
    user:{
     id: user._id, 
      name: user.name,
      email: user.email,
      role: user.role,
    }
    
    ,message: "user created successfully"});
  } catch (error) {
    res.status(500).json({message: error.message});
  }
}
export const login = async (req, res) => {
  try{
    console.log('here login 1 attempted');
    
    const {email, password} = req.body;
    const user = await User.findOne({email});

    console.log('here login 2 attempted');
    
    if(user && (await user.comparePassword(password))){
      const {accessToken, refreshToken} = generateTokens(user._id)
      await storeRefreshToken(user._id, refreshToken)
      setCookies(res, accessToken, refreshToken);
      res.json({
        user:{
          id: user._id, 
          name: user.name,
          email: user.email,
          role: user.role,
        },
        message: "login successful"
      })
    }
  } catch (error) {
    console.log("error in login", error.message);
    
    res.status(500).json({message: "server error", error: error.message});
  }
}
export const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if(refreshToken){
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      await redis.del(`refresh_token:${decoded.userId}`);
      res.clearCookie("accessToken");
      res.clearCookie("refreshToken");
      res.status(200).json({message: "logout successful"});
    }
  } catch (error) {
    console.log("error in logout", error.message);
    res.status(500).json({message: "server error", error: error.message});
  }
}

// this will refresh access token

export const refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if(!refreshToken){
      return res.status(401).json({message: "refresh token not provided"});
    }
  const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
  const storedToken = await redis.get(`refresh_token:${decoded.userId}`);
  if(!storedToken || storedToken !== refreshToken){
  return res.status(403).json({message: "invalid refresh token"});
    }
    const accessToken = jwt.sign({userId:decoded.userId}, process.env.ACCESS_TOKEN_SECRET, {expiresIn:"15m"});
    res.cookie("accessToken", accessToken,{
      httpOnly: true, // prevent xss attacks , cross site scripting attack
     secure:process.env.NODE_ENV === "production",
     sameSite:"strict", // prevents CSRF attacks , cross site request forgery attack
     maxAge:15 * 60 * 1000, // 15 minutes
    });

    res.json({message: "token refreshed successfully  "})
  } catch (error) {
    console.log("error in refresh token", error.message);
    res.status(500).json({message: "server error", error: error.message});
  }
}

//* To get profile
//export const getProfile = async (req, res) => {
