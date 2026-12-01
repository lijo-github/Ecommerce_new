import Product from "../models/product.model.js";
import cloudinary from "../lib/cloudinary.js";

export const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find({}); //* Fetch all products from the database
    res.json({products});
  } catch (error) {
    console.error("Error in getAllProducts: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
};

export const getFeaturedProducts = async (req, res) => {
  try{
    let featuredProducts = await redis.get("featured_products");
    if(featuredProducts){
      console.log("Featured products fetched from Redis cache");
      return res.json({products: JSON.parse(featuredProducts)});
    }
      // if not found in cache, fetch from database
    // .lean() is used to return plain JavaScript objects instead of Mongoose documents, which can improve performance.
    featuredProducts = await Product.find({isFeatured: true}).lean();
    if(!featuredProducts){
      return res.status(404).json({message: "No featured products found"});
    }

    // Store the featured products in Redis cache for 1 hour (3600 seconds)
    await redis.set("featured_products", JSON.stringify(featuredProducts), "EX", 3600);
    console.log("Featured products stored in Redis cache");
    res.json({products: featuredProducts});
  } catch (error) {
    console.error("Error in getFeaturedProducts: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
}

export const createProduct = async (req, res) => {
  try{
    const { name, description, price, isFeatured , image , category} = req.body;
    let cloudinaryImageUrl = null;
    if(image){
      cloudinaryImageUrl = await cloudinary.uploader.upload(image, {
        folder: "products"});
    }
    const product = await Product.create({
          name,
          description,
          price,
          isFeatured,
          image: cloudinaryImageUrl.secure_url ? cloudinaryImageUrl.secure_url : "",
          category
        });
        res.status(201).json({message: "Product created successfully", product});
  
  } catch (error) {
    console.error("Error in createProduct: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
}

export const deleteProduct = async (req, res) => {
  try{
    const product = await Product.findById(req.params._id);
    if(!product){
      return res.status(404).json({message: "Product not found"});
    }
    if(product.image){
      const publicId = product.image.split("/").pop().split(".")[0]; // Extract the public ID from the imagte URL
      try{
        await cloudinary.uploader.destroy(`products/${publicId}`);
        console.log('deleted image from cloudinary');
        
        res.json({message: "Product deleted successfully"});
      }catch (error) {
        console.error("Error deleting image from Cloudinary:", error);
        res.status(500).json({ message:"Internal server error", error: error.message });
      }
    }

    await product.findByIdAndDelete(req.params._id);
    res.json({message: "Product deleted successfully"});

  } catch (error) {
    console.error("Error in deleteProduct: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
}

export const getRecommendedProducts = async (req, res) => {
  try{
    const products = await Product.aggregate([
      { $sample: { size: 5 } }, // Randomly select 5 products
      { $project: { _id: 1, name: 1, description: 1, price: 1, image: 1, category: 1 }}
    ]);
    res.json({products}); 
  } catch (error) {
    console.error("Error in getRecommendedProducts: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
}

export const getProductsByCategory = async (req, res) => {
  const { category } = req.params;
  try{
    const products = await Product.find({ category });
    res.json({products});
  } catch (error) {
    console.error("Error in getProductsByCategory: in product controller", error);
    res.status(500).json({ message:"Internal server error", error: error.message });
  }
}

export const toggleFeaturedProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params._id);
    if (product) {
      product.isFeatured = !product.isFeatured;
    const updatedProduct = await product.save();
    await updateFeaturedProductsCache();
    res.json({ message: "Product featured status updated successfully", updatedProduct });
    }else {
      return res.status(404).json({ message: "Product not found" });
    }
    
  } catch (error) {
    console.log("Error in toggleFeaturedProduct: in product controller", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

async function updateFeaturedProductsCache() {
  try {

    // the lean() method is used to return plain JavaScript objects instead of Mongoose documents, which can improve performance.
    const featuredProducts = await Product.find({ isFeatured: true }).lean();
    await redis.set("featured_products", JSON.stringify(featuredProducts), "EX", 3600);
    console.log("Featured products cache updated successfully");
  } catch (error) {
    console.log("Error updating featured products cache:", error);
    console.error("Error updating featured products cache:", error);
  }
}