import Product from "../models/product.model.js";


export const getCartProducts = async (req, res) => {
  try {
    const products = await Product.find({ _id: {$in: req.user.CartItems} });

    //add quantity to each product
    const cartItems = products.map((product) => {
      const item = req.user.CartItems.find((item) => item.id === product._id.toString());
      return { ...product.toObject(), quantity: item.quantity };
    });

    res.json(cartItems);
  } catch (error) {
    console.log("Error fetching cart products:", error);
    res.status(500).json({ message: "Error fetching cart products" });
  }
}

export const addToCart = async (req, res) => {
  try {
    // Your logic here
    const {productId} = req.body;
    const user = req.user; // Assuming you have user authentication and the user ID is available in req.user
    // Assuming you have a Cart model and a method to add items to the cart
    const existingItem = user.CartItems.find(item => item.id === productId);
    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      user.CartItems.push({ id: productId, quantity: 1 });
    }

    await user.save(); // Save the updated user with the cart items
    res.json(user.CartItems); // Return the updated cart items
  } catch (error) {
    console.log("Error adding to cart:", error);
    res.status(500).json({ message: "Error adding to cart" });
  }
}

export const removeAllFromCart = async (req, res) => {
  try{
    const {productId} = req.body;
    const user = req.user; // Assuming you have user authentication and the user ID is available in req.user
    if(!productId){
      user.CartItems = [];
    }else{
      user.CartItems = user.CartItems.filter((item) => item.id !== productId);
    }
    await user.save();
    res.json(user.CartItems); // Return the updated cart items
  } catch (error) {
    console.log("Error removing from cart:", error);
    res.status(500).json({ message: "Error removing from cart" });
  }
}

export const updateQuantity = async (req, res) => {
  try{
    const {id:productId} = req.params;
    const {quantity} = req.body;
    const user = req.user;
    const existingItem = user.CartItems.find(item => item.id === productId);
    if (existingItem) {
      if(quantity === 0){
        user.CartItems = user.CartItems.filter((item) => item.id !== productId);
        await user.save();
        return res.json(user.CartItems); // Return the updated cart items
      } 
        existingItem.quantity = quantity;
        await user.save(); // Save the updated user with the cart items
        return res.json(user.CartItems); // Return the updated cart items
      
    }else{
      return res.status(404).json({ message: "Item not found in cart" });
    }
  }catch (error) {
    console.log("Error updating cart item quantity:", error);
    res.status(500).json({ message: "Error updating cart item quantity" });
  }
}
